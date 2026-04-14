"""
Test Voice Mentor Feature - /api/voice-mentor/chat endpoint
Tests the voice mentor assistant that speaks in user's language,
knows its name (Socrates), and addresses users by name.
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestVoiceMentorEndpoint:
    """Voice Mentor /api/voice-mentor/chat endpoint tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login to get token
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@nxt8.pro",
            "password": "buro8"
        })
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        
        data = login_response.json()
        self.token = data.get("token")
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
        
    def test_voice_mentor_chat_success(self):
        """Test voice mentor chat returns correct response structure"""
        response = self.session.post(f"{BASE_URL}/api/voice-mentor/chat", json={
            "message": "Hello, greet me briefly",
            "session_id": "test_session_1"
        })
        
        # Status code assertion
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Data assertions - validate response structure
        data = response.json()
        assert "response" in data, "Response should contain 'response' field"
        assert "session_id" in data, "Response should contain 'session_id' field"
        assert "mentor_name" in data, "Response should contain 'mentor_name' field"
        assert "user_name" in data, "Response should contain 'user_name' field"
        
        # Validate specific values
        assert data["mentor_name"] == "Socrates", f"Mentor name should be 'Socrates', got '{data['mentor_name']}'"
        assert data["session_id"] == "test_session_1", f"Session ID should match, got '{data['session_id']}'"
        assert isinstance(data["response"], str), "Response should be a string"
        assert len(data["response"]) > 0, "Response should not be empty"
        
        print(f"SUCCESS: Voice mentor response received")
        print(f"  - mentor_name: {data['mentor_name']}")
        print(f"  - user_name: {data['user_name']}")
        print(f"  - response length: {len(data['response'])} chars")
        
    def test_voice_mentor_includes_user_name(self):
        """Test that voice mentor knows and uses user's name"""
        response = self.session.post(f"{BASE_URL}/api/voice-mentor/chat", json={
            "message": "What is my name?",
            "session_id": "test_session_2"
        })
        
        assert response.status_code == 200
        data = response.json()
        
        # User name should be returned
        assert "user_name" in data
        assert data["user_name"] == "Admin", f"User name should be 'Admin', got '{data['user_name']}'"
        
        print(f"SUCCESS: User name correctly returned: {data['user_name']}")
        
    def test_voice_mentor_session_persistence(self):
        """Test that session_id is maintained across requests"""
        session_id = "persistent_session_test"
        
        # First message
        response1 = self.session.post(f"{BASE_URL}/api/voice-mentor/chat", json={
            "message": "Hello",
            "session_id": session_id
        })
        assert response1.status_code == 200
        data1 = response1.json()
        assert data1["session_id"] == session_id
        
        # Second message with same session
        response2 = self.session.post(f"{BASE_URL}/api/voice-mentor/chat", json={
            "message": "How are you?",
            "session_id": session_id
        })
        assert response2.status_code == 200
        data2 = response2.json()
        assert data2["session_id"] == session_id
        
        print(f"SUCCESS: Session ID persisted across requests")
        
    def test_voice_mentor_auto_generates_session_id(self):
        """Test that session_id is auto-generated if not provided"""
        response = self.session.post(f"{BASE_URL}/api/voice-mentor/chat", json={
            "message": "Hello without session"
        })
        
        assert response.status_code == 200
        data = response.json()
        
        # Session ID should be auto-generated
        assert "session_id" in data
        assert len(data["session_id"]) > 0, "Auto-generated session_id should not be empty"
        
        print(f"SUCCESS: Session ID auto-generated: {data['session_id']}")
        
    def test_voice_mentor_requires_auth(self):
        """Test that voice mentor endpoint requires authentication"""
        # Create new session without auth
        no_auth_session = requests.Session()
        no_auth_session.headers.update({"Content-Type": "application/json"})
        
        response = no_auth_session.post(f"{BASE_URL}/api/voice-mentor/chat", json={
            "message": "Hello",
            "session_id": "test"
        })
        
        # Should return 401 Unauthorized
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        
        print(f"SUCCESS: Endpoint correctly requires authentication")
        
    def test_voice_mentor_empty_message(self):
        """Test voice mentor handles empty message"""
        response = self.session.post(f"{BASE_URL}/api/voice-mentor/chat", json={
            "message": "",
            "session_id": "test_empty"
        })
        
        # Should still return 200 (AI will respond to empty input)
        assert response.status_code == 200
        data = response.json()
        assert "response" in data
        
        print(f"SUCCESS: Empty message handled gracefully")


class TestVoiceMentorIntegration:
    """Integration tests for voice mentor with other endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@nxt8.pro",
            "password": "buro8"
        })
        assert login_response.status_code == 200
        
        data = login_response.json()
        self.token = data.get("token")
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
        
    def test_voice_mentor_uses_user_profile_data(self):
        """Test that voice mentor uses data from user profile"""
        # Get user profile
        me_response = self.session.get(f"{BASE_URL}/api/auth/me")
        assert me_response.status_code == 200
        user_data = me_response.json()
        
        # Get voice mentor response
        vm_response = self.session.post(f"{BASE_URL}/api/voice-mentor/chat", json={
            "message": "Hello",
            "session_id": "profile_test"
        })
        assert vm_response.status_code == 200
        vm_data = vm_response.json()
        
        # User name from voice mentor should match profile
        expected_name = user_data.get("full_name", "").split()[0] or "friend"
        assert vm_data["user_name"] == expected_name, \
            f"User name mismatch: expected '{expected_name}', got '{vm_data['user_name']}'"
        
        print(f"SUCCESS: Voice mentor uses correct user name from profile: {vm_data['user_name']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
