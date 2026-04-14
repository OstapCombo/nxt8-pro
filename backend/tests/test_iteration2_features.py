"""
NXT.COACH Iteration 2 Tests
Tests: Chat with multiple agents (Steve, Zeus), Task CRUD (create, update, delete)
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@nxt.coach"
ADMIN_PASSWORD = "buro8"


@pytest.fixture(scope="module")
def auth_token():
    """Get auth token for authenticated requests"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    assert response.status_code == 200, f"Login failed: {response.text}"
    return response.json()["token"]


class TestAgentsEndpoint:
    """Test agents endpoint returns all 11 agents"""
    
    def test_get_agents_returns_11(self):
        """GET /api/agents should return 11 agents"""
        response = requests.get(f"{BASE_URL}/api/agents")
        assert response.status_code == 200, f"Get agents failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 11, f"Expected 11 agents, got {len(data)}"
        
        # Verify all expected agents are present
        agent_ids = [a["id"] for a in data]
        expected_agents = ["steve", "zeus", "plutus", "cerberus", "athena", 
                          "themis", "hermes", "apollo", "hephaestus", "clio", "mentor"]
        for agent_id in expected_agents:
            assert agent_id in agent_ids, f"Agent {agent_id} missing"


class TestChatWithAgents:
    """Test chat endpoint with different agents"""
    
    def test_chat_with_steve_returns_response(self, auth_token):
        """POST /api/chat with agent=steve should return AI response"""
        response = requests.post(f"{BASE_URL}/api/chat",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={
                "message": "Привет!",
                "agent": "steve"
            },
            timeout=90
        )
        assert response.status_code == 200, f"Chat with Steve failed: {response.text}"
        data = response.json()
        assert "response" in data, "Response field missing"
        assert data["agent"] == "steve"
        assert "session_id" in data
        # Verify we got an actual response (not error message)
        assert len(data["response"]) > 10, "Response too short, might be error"
        print(f"Steve response: {data['response'][:100]}...")
    
    def test_chat_with_zeus_returns_response(self, auth_token):
        """POST /api/chat with agent=zeus should return AI response"""
        response = requests.post(f"{BASE_URL}/api/chat",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={
                "message": "Привет, Zeus! Как ты можешь помочь?",
                "agent": "zeus"
            },
            timeout=90
        )
        assert response.status_code == 200, f"Chat with Zeus failed: {response.text}"
        data = response.json()
        assert "response" in data, "Response field missing"
        assert data["agent"] == "zeus"
        assert "session_id" in data
        assert len(data["response"]) > 10, "Response too short, might be error"
        print(f"Zeus response: {data['response'][:100]}...")
    
    def test_chat_requires_auth(self):
        """POST /api/chat without auth should return 401"""
        response = requests.post(f"{BASE_URL}/api/chat", json={
            "message": "Hello",
            "agent": "steve"
        })
        assert response.status_code == 401


class TestTaskCRUD:
    """Test full task CRUD operations"""
    
    def test_create_task_returns_task(self, auth_token):
        """POST /api/tasks should create a new task and return it"""
        response = requests.post(f"{BASE_URL}/api/tasks",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={
                "title": "TEST_Iteration2_Task",
                "priority": "high",
                "amount": 1000
            }
        )
        assert response.status_code == 200, f"Create task failed: {response.text}"
        data = response.json()
        
        # Verify task structure
        assert "id" in data, "Task ID missing"
        assert data["title"] == "TEST_Iteration2_Task"
        assert data["priority"] == "high"
        assert data["status"] == "pending"
        assert data["amount"] == 1000
        
        # Verify task persisted by fetching tasks
        tasks_resp = requests.get(f"{BASE_URL}/api/tasks",
            headers={"Authorization": f"Bearer {auth_token}"})
        tasks = tasks_resp.json()
        task_ids = [t["id"] for t in tasks]
        assert data["id"] in task_ids, "Created task not found in task list"
    
    def test_update_task_status_to_done(self, auth_token):
        """PUT /api/tasks/{task_id} with status=done should update task"""
        # First create a task
        create_resp = requests.post(f"{BASE_URL}/api/tasks",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"title": "TEST_Task_To_Complete", "priority": "medium"}
        )
        task_id = create_resp.json()["id"]
        
        # Update status to done
        response = requests.put(f"{BASE_URL}/api/tasks/{task_id}",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"status": "done"}
        )
        assert response.status_code == 200, f"Update task failed: {response.text}"
        assert response.json().get("ok") == True
        
        # Verify update persisted
        tasks_resp = requests.get(f"{BASE_URL}/api/tasks",
            headers={"Authorization": f"Bearer {auth_token}"})
        tasks = tasks_resp.json()
        updated_task = next((t for t in tasks if t["id"] == task_id), None)
        assert updated_task is not None, "Task not found after update"
        assert updated_task["status"] == "done", "Task status not updated to done"
    
    def test_delete_task_removes_task(self, auth_token):
        """DELETE /api/tasks/{task_id} should delete task"""
        # First create a task
        create_resp = requests.post(f"{BASE_URL}/api/tasks",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"title": "TEST_Task_To_Delete", "priority": "low"}
        )
        task_id = create_resp.json()["id"]
        
        # Verify task exists
        tasks_resp = requests.get(f"{BASE_URL}/api/tasks",
            headers={"Authorization": f"Bearer {auth_token}"})
        task_ids_before = [t["id"] for t in tasks_resp.json()]
        assert task_id in task_ids_before, "Task not created"
        
        # Delete the task
        response = requests.delete(f"{BASE_URL}/api/tasks/{task_id}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200, f"Delete task failed: {response.text}"
        assert response.json().get("ok") == True
        
        # Verify task is deleted
        tasks_resp = requests.get(f"{BASE_URL}/api/tasks",
            headers={"Authorization": f"Bearer {auth_token}"})
        task_ids_after = [t["id"] for t in tasks_resp.json()]
        assert task_id not in task_ids_after, "Task still exists after delete"
    
    def test_delete_nonexistent_task_returns_404(self, auth_token):
        """DELETE /api/tasks/{nonexistent_id} should return 404"""
        fake_id = str(uuid.uuid4())
        response = requests.delete(f"{BASE_URL}/api/tasks/{fake_id}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
    
    def test_tasks_require_auth(self):
        """Task endpoints should require authentication"""
        # GET tasks
        resp = requests.get(f"{BASE_URL}/api/tasks")
        assert resp.status_code == 401
        
        # POST task
        resp = requests.post(f"{BASE_URL}/api/tasks", json={"title": "Test"})
        assert resp.status_code == 401
        
        # PUT task
        resp = requests.put(f"{BASE_URL}/api/tasks/fake-id", json={"status": "done"})
        assert resp.status_code == 401
        
        # DELETE task
        resp = requests.delete(f"{BASE_URL}/api/tasks/fake-id")
        assert resp.status_code == 401


class TestLoginFlow:
    """Test login flow for burger menu"""
    
    def test_login_returns_token_and_user_data(self):
        """Login should return token and user data"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        
        assert "token" in data
        assert "id" in data
        assert data["email"] == ADMIN_EMAIL
        assert "full_name" in data
        assert "role" in data
        assert "ai_index" in data


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
