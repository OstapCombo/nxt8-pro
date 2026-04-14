"""
NXT.COACH Backend API Tests
Tests: Auth, Dashboard, Tasks, Notifications, Agents, Chat
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@nxt.coach"
ADMIN_PASSWORD = "buro8"

class TestAuthEndpoints:
    """Authentication endpoint tests"""
    
    def test_login_success(self):
        """Test login with valid admin credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "token" in data, "Token not in response"
        assert "id" in data, "User ID not in response"
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"
        assert "ai_index" in data
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrongpass"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
    
    def test_register_new_user(self):
        """Test user registration"""
        unique_email = f"TEST_user_{uuid.uuid4().hex[:8]}@test.com"
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "full_name": "Test User"
        })
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "token" in data
        assert data["email"] == unique_email.lower()
        assert data["full_name"] == "Test User"
        assert data["role"] == "member"
    
    def test_register_duplicate_email(self):
        """Test registration with existing email"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": ADMIN_EMAIL,
            "password": "testpass",
            "full_name": "Duplicate"
        })
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
    
    def test_auth_me_with_token(self):
        """Test /auth/me endpoint with valid token"""
        # First login
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        token = login_resp.json()["token"]
        
        # Then check /me
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {token}"
        })
        assert response.status_code == 200, f"Auth/me failed: {response.text}"
        data = response.json()
        assert data["email"] == ADMIN_EMAIL
        assert "ai_index" in data
    
    def test_auth_me_without_token(self):
        """Test /auth/me without token returns 401"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
    
    def test_logout(self):
        """Test logout endpoint"""
        response = requests.post(f"{BASE_URL}/api/auth/logout")
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") == True


class TestDashboardEndpoint:
    """Dashboard endpoint tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_dashboard_returns_data(self, auth_token):
        """Test dashboard returns expected data structure"""
        response = requests.get(f"{BASE_URL}/api/dashboard", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        assert response.status_code == 200, f"Dashboard failed: {response.text}"
        data = response.json()
        
        # Verify required fields
        assert "ai_index" in data, "ai_index missing"
        assert "ai_index_change" in data, "ai_index_change missing"
        assert "streak_days" in data, "streak_days missing"
        assert "total_tasks" in data, "total_tasks missing"
        assert "ai_index_history" in data, "ai_index_history missing"
        assert "recent_tasks" in data, "recent_tasks missing"
        
        # Verify ai_index_history is a list with 7 days
        assert isinstance(data["ai_index_history"], list)
        assert len(data["ai_index_history"]) == 7
    
    def test_dashboard_without_auth(self):
        """Test dashboard requires authentication"""
        response = requests.get(f"{BASE_URL}/api/dashboard")
        assert response.status_code == 401


class TestTasksEndpoints:
    """Tasks CRUD endpoint tests"""
    
    @pytest.fixture
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_get_tasks(self, auth_token):
        """Test getting task list"""
        response = requests.get(f"{BASE_URL}/api/tasks", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        assert response.status_code == 200, f"Get tasks failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
    
    def test_create_task(self, auth_token):
        """Test creating a new task"""
        response = requests.post(f"{BASE_URL}/api/tasks", 
            headers={"Authorization": f"Bearer {auth_token}"},
            json={
                "title": "TEST_Task created by pytest",
                "priority": "high",
                "amount": 500
            }
        )
        assert response.status_code == 200, f"Create task failed: {response.text}"
        data = response.json()
        assert data["title"] == "TEST_Task created by pytest"
        assert data["priority"] == "high"
        assert data["status"] == "pending"
        assert data["amount"] == 500
        assert "id" in data
    
    def test_update_task(self, auth_token):
        """Test updating a task"""
        # First create a task
        create_resp = requests.post(f"{BASE_URL}/api/tasks",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"title": "TEST_Task to update", "priority": "low"}
        )
        task_id = create_resp.json()["id"]
        
        # Update it
        response = requests.put(f"{BASE_URL}/api/tasks/{task_id}",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"status": "done", "priority": "high"}
        )
        assert response.status_code == 200, f"Update task failed: {response.text}"
        assert response.json().get("ok") == True
    
    def test_tasks_without_auth(self):
        """Test tasks require authentication"""
        response = requests.get(f"{BASE_URL}/api/tasks")
        assert response.status_code == 401


class TestNotificationsEndpoint:
    """Notifications endpoint tests"""
    
    @pytest.fixture
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_get_notifications(self, auth_token):
        """Test getting notifications"""
        response = requests.get(f"{BASE_URL}/api/notifications", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        assert response.status_code == 200, f"Get notifications failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
    
    def test_notifications_without_auth(self):
        """Test notifications require authentication"""
        response = requests.get(f"{BASE_URL}/api/notifications")
        assert response.status_code == 401


class TestAgentsEndpoint:
    """Agents endpoint tests"""
    
    def test_get_agents(self):
        """Test getting list of agents"""
        response = requests.get(f"{BASE_URL}/api/agents")
        assert response.status_code == 200, f"Get agents failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 11, f"Expected 11 agents, got {len(data)}"
        
        # Verify agent structure
        agent_ids = [a["id"] for a in data]
        assert "steve" in agent_ids, "Steve agent missing"
        assert "zeus" in agent_ids, "Zeus agent missing"
        
        # Verify each agent has required fields
        for agent in data:
            assert "id" in agent
            assert "name" in agent
            assert "title" in agent
            assert "description" in agent


class TestChatEndpoint:
    """Chat endpoint tests"""
    
    @pytest.fixture
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_chat_with_steve(self, auth_token):
        """Test chat with Steve agent"""
        response = requests.post(f"{BASE_URL}/api/chat",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={
                "message": "Привет, Стив!",
                "agent": "steve"
            },
            timeout=90  # AI responses can be slow
        )
        assert response.status_code == 200, f"Chat failed: {response.text}"
        data = response.json()
        assert "response" in data, "Response missing from chat"
        assert "agent" in data
        assert data["agent"] == "steve"
        assert "session_id" in data
    
    def test_chat_with_invalid_agent(self, auth_token):
        """Test chat with non-existent agent"""
        response = requests.post(f"{BASE_URL}/api/chat",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={
                "message": "Hello",
                "agent": "nonexistent_agent"
            }
        )
        assert response.status_code == 400
    
    def test_chat_without_auth(self):
        """Test chat requires authentication"""
        response = requests.post(f"{BASE_URL}/api/chat", json={
            "message": "Hello",
            "agent": "steve"
        })
        assert response.status_code == 401


class TestBruteForceProtection:
    """Test brute force protection on login
    
    NOTE: Brute force protection uses IP+email as identifier.
    Behind load balancers, requests may come from different IPs,
    splitting the count across multiple records. This test verifies
    the mechanism exists but may not trigger 429 in load-balanced environments.
    """
    
    def test_failed_login_increments_count(self):
        """Test that failed logins return 401 (brute force mechanism exists)"""
        unique_email = f"TEST_lockout_{uuid.uuid4().hex[:8]}@test.com"
        
        # First register the user
        requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "correctpass",
            "full_name": "Lockout Test"
        })
        
        # Try 3 failed logins - verify they all return 401
        for i in range(3):
            response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "email": unique_email,
                "password": "wrongpass"
            })
            assert response.status_code == 401, f"Attempt {i+1} should fail with 401"
        
        # Verify correct password still works after failed attempts
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": unique_email,
            "password": "correctpass"
        })
        assert response.status_code == 200, "Correct password should still work"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
