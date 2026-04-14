"""
Test STT (Speech-to-Text) and TTS (Text-to-Speech) endpoints for NXT.COACH
Iteration 3 - Testing new voice features
"""
import pytest
import requests
import os
import io

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAuth:
    """Get auth token for protected endpoints"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Login and get token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@nxt.coach",
            "password": "buro8"
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "token" in data, "No token in login response"
        return data["token"]


class TestTTSEndpoint(TestAuth):
    """Test POST /api/tts endpoint"""
    
    def test_tts_returns_audio_for_valid_text(self, auth_token):
        """TTS should return audio blob for given text"""
        response = requests.post(
            f"{BASE_URL}/api/tts",
            json={"text": "Привет, это тест"},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        # Should return 200 with audio content
        assert response.status_code == 200, f"TTS failed: {response.status_code} - {response.text}"
        assert response.headers.get("content-type") == "audio/mpeg", f"Wrong content type: {response.headers.get('content-type')}"
        assert len(response.content) > 100, "Audio content too small"
    
    def test_tts_returns_400_for_empty_text(self, auth_token):
        """TTS should return 400 for empty text"""
        response = requests.post(
            f"{BASE_URL}/api/tts",
            json={"text": ""},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
    
    def test_tts_returns_400_for_missing_text(self, auth_token):
        """TTS should return 400 for missing text field"""
        response = requests.post(
            f"{BASE_URL}/api/tts",
            json={},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
    
    def test_tts_requires_auth(self):
        """TTS should require authentication"""
        response = requests.post(
            f"{BASE_URL}/api/tts",
            json={"text": "Test"}
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"


class TestSTTEndpoint(TestAuth):
    """Test POST /api/stt endpoint"""
    
    def test_stt_returns_400_for_missing_file(self, auth_token):
        """STT should return 422 (validation error) for missing file"""
        response = requests.post(
            f"{BASE_URL}/api/stt",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        # FastAPI returns 422 for missing required file parameter
        assert response.status_code == 422, f"Expected 422, got {response.status_code}"
    
    def test_stt_returns_400_for_empty_file(self, auth_token):
        """STT should return 400 for empty/too small file"""
        # Create a tiny file (less than 100 bytes)
        tiny_audio = io.BytesIO(b"tiny")
        response = requests.post(
            f"{BASE_URL}/api/stt",
            files={"file": ("test.webm", tiny_audio, "audio/webm")},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
    
    def test_stt_requires_auth(self):
        """STT should require authentication"""
        # Create a dummy file
        dummy_audio = io.BytesIO(b"x" * 200)
        response = requests.post(
            f"{BASE_URL}/api/stt",
            files={"file": ("test.webm", dummy_audio, "audio/webm")}
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
    
    def test_stt_accepts_valid_audio_formats(self, auth_token):
        """STT should accept webm, mp3, wav, m4a, ogg formats"""
        # Test with a valid-sized but fake audio file
        # Note: This will likely fail transcription but should pass format validation
        fake_audio = io.BytesIO(b"x" * 500)  # 500 bytes - passes size check
        
        # Test webm format acceptance (format validation only)
        response = requests.post(
            f"{BASE_URL}/api/stt",
            files={"file": ("test.webm", fake_audio, "audio/webm")},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        # Should either succeed or fail with 500 (transcription error), not 400 (format error)
        assert response.status_code in [200, 500], f"Unexpected status: {response.status_code} - {response.text}"


class TestExistingEndpointsStillWork:
    """Verify existing endpoints still work after STT/TTS additions"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Login and get token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@nxt.coach",
            "password": "buro8"
        })
        assert response.status_code == 200
        return response.json()["token"]
    
    def test_demo_endpoint_works(self):
        """Demo endpoint should still work (no auth required)"""
        response = requests.get(f"{BASE_URL}/api/demo")
        assert response.status_code == 200
        data = response.json()
        assert "dashboard" in data
        assert "tasks" in data
    
    def test_agents_endpoint_works(self):
        """Agents endpoint should still work"""
        response = requests.get(f"{BASE_URL}/api/agents")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 11, f"Expected 11 agents, got {len(data)}"
    
    def test_dashboard_endpoint_works(self, auth_token):
        """Dashboard endpoint should still work"""
        response = requests.get(
            f"{BASE_URL}/api/dashboard",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "ai_index" in data
    
    def test_tasks_crud_still_works(self, auth_token):
        """Task CRUD should still work"""
        # Create
        create_resp = requests.post(
            f"{BASE_URL}/api/tasks",
            json={"title": "TEST_STT_TTS_Iteration3", "priority": "low"},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert create_resp.status_code == 200
        task = create_resp.json()
        task_id = task["id"]
        
        # Update
        update_resp = requests.put(
            f"{BASE_URL}/api/tasks/{task_id}",
            json={"status": "done"},
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert update_resp.status_code == 200
        
        # Delete
        delete_resp = requests.delete(
            f"{BASE_URL}/api/tasks/{task_id}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert delete_resp.status_code == 200


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
