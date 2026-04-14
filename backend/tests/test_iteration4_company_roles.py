"""
Iteration 4 Tests: Company, Roles, Business Templates, and New Design Features
Tests for:
- POST /api/auth/login returns role, company_id, subscription_tier
- GET /api/auth/me returns company info
- GET /api/business-templates returns 8 templates
- GET /api/company returns company with invite_code
- GET /api/company/members returns team members (boss only)
- POST /api/company/join works with invite code
- GET /api/agents returns agent list (11 agents)
- POST /api/tasks CRUD works
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from test_credentials.md
ADMIN_EMAIL = "admin@nxt.coach"
ADMIN_PASSWORD = "buro8"
DEMO_INVITE_CODE = "NXTDEMO1"


class TestAuthWithRoles:
    """Test authentication endpoints return role, company_id, subscription_tier"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
    
    def test_login_returns_role_and_company(self):
        """POST /api/auth/login should return role, company_id, subscription_tier"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        
        data = response.json()
        # Verify required fields
        assert "role" in data, "Response missing 'role' field"
        assert "company_id" in data, "Response missing 'company_id' field"
        assert "subscription_tier" in data, "Response missing 'subscription_tier' field"
        assert "token" in data, "Response missing 'token' field"
        
        # Verify values for admin
        assert data["role"] == "boss", f"Expected role 'boss', got '{data['role']}'"
        assert data["subscription_tier"] == "owner", f"Expected tier 'owner', got '{data['subscription_tier']}'"
        assert data["company_id"] is not None, "Admin should have company_id"
        
        print(f"✓ Login returns role={data['role']}, company_id={data['company_id']}, tier={data['subscription_tier']}")
    
    def test_login_invalid_credentials(self):
        """POST /api/auth/login with wrong password returns 401"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid credentials return 401")
    
    def test_auth_me_returns_company_info(self):
        """GET /api/auth/me should return company info"""
        # First login
        login_resp = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_resp.status_code == 200
        token = login_resp.json()["token"]
        
        # Get /auth/me
        response = self.session.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {token}"
        })
        assert response.status_code == 200, f"Auth/me failed: {response.text}"
        
        data = response.json()
        assert "role" in data, "Response missing 'role'"
        assert "company_id" in data, "Response missing 'company_id'"
        assert "company" in data, "Response missing 'company' object"
        
        # Verify company object
        company = data.get("company")
        if company:
            assert "name" in company, "Company missing 'name'"
            assert "business_type" in company, "Company missing 'business_type'"
            assert "invite_code" in company, "Company missing 'invite_code'"
            print(f"✓ Auth/me returns company: {company['name']} (type: {company['business_type']})")
        else:
            print("✓ Auth/me returns user data (no company)")


class TestBusinessTemplates:
    """Test business templates endpoint"""
    
    def test_get_business_templates(self):
        """GET /api/business-templates should return 8 templates"""
        response = requests.get(f"{BASE_URL}/api/business-templates")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, dict), "Response should be a dict"
        
        # Should have 8 templates
        expected_templates = ["it", "manufacturing", "retail", "services", "startup", "finance", "healthcare", "education"]
        for template_key in expected_templates:
            assert template_key in data, f"Missing template: {template_key}"
            template = data[template_key]
            assert "name" in template, f"Template {template_key} missing 'name'"
            assert "icon" in template, f"Template {template_key} missing 'icon'"
            assert "description" in template, f"Template {template_key} missing 'description'"
            assert "departments" in template, f"Template {template_key} missing 'departments'"
        
        print(f"✓ Business templates: {len(data)} templates returned")
        for k, v in data.items():
            print(f"  - {k}: {v['name']}")


class TestCompanyEndpoints:
    """Test company-related endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        # Login as admin
        login_resp = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        self.token = login_resp.json()["token"]
        self.auth_headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_company(self):
        """GET /api/company should return company with invite_code"""
        response = self.session.get(f"{BASE_URL}/api/company", headers=self.auth_headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "company" in data, "Response missing 'company'"
        
        company = data["company"]
        if company:
            assert "id" in company, "Company missing 'id'"
            assert "name" in company, "Company missing 'name'"
            assert "invite_code" in company, "Company missing 'invite_code'"
            assert "business_type" in company, "Company missing 'business_type'"
            assert "template" in company, "Company missing 'template' (business template info)"
            print(f"✓ Company: {company['name']}, invite_code: {company['invite_code']}")
        else:
            print("✓ No company for this user")
    
    def test_get_company_members_boss_only(self):
        """GET /api/company/members should work for boss"""
        response = self.session.get(f"{BASE_URL}/api/company/members", headers=self.auth_headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✓ Company members: {len(data)} members")
        for member in data[:3]:  # Show first 3
            print(f"  - {member.get('email')}: {member.get('role')}")
    
    def test_company_join_with_invite_code(self):
        """POST /api/company/join should work with valid invite code (for new users)"""
        # This test would need a new user without a company
        # For now, test that the endpoint exists and validates
        response = self.session.post(f"{BASE_URL}/api/company/join", 
            headers=self.auth_headers,
            json={"invite_code": DEMO_INVITE_CODE}
        )
        # Admin already has a company, so should get 400
        assert response.status_code == 400, f"Expected 400 (already in company), got {response.status_code}"
        print("✓ Company join endpoint validates user already in company")
    
    def test_company_join_invalid_code(self):
        """POST /api/company/join with invalid code returns 404"""
        # Create a new session without auth to test
        new_session = requests.Session()
        new_session.headers.update({"Content-Type": "application/json"})
        
        # Register a new test user
        import uuid
        test_email = f"test_{uuid.uuid4().hex[:8]}@test.com"
        reg_resp = new_session.post(f"{BASE_URL}/api/auth/register", json={
            "email": test_email,
            "password": "testpass123",
            "full_name": "Test User"
        })
        
        if reg_resp.status_code == 200:
            token = reg_resp.json()["token"]
            # Try to join with invalid code
            join_resp = new_session.post(f"{BASE_URL}/api/company/join",
                headers={"Authorization": f"Bearer {token}"},
                json={"invite_code": "INVALID123"}
            )
            assert join_resp.status_code == 404, f"Expected 404, got {join_resp.status_code}"
            print("✓ Invalid invite code returns 404")
        else:
            print(f"⚠ Could not create test user: {reg_resp.status_code}")


class TestAgentsEndpoint:
    """Test agents endpoint returns all 11 agents"""
    
    def test_get_agents_unauthenticated(self):
        """GET /api/agents should return limited agents for unauthenticated users (employee set)"""
        response = requests.get(f"{BASE_URL}/api/agents")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        # Unauthenticated users get EMPLOYEE_AGENTS (6 agents)
        expected_agents = ["zeus", "hermes", "hephaestus", "clio", "mentor", "steve"]
        agent_ids = [a["id"] for a in data]
        
        assert len(data) == 6, f"Expected 6 agents for unauthenticated, got {len(data)}"
        for agent_id in expected_agents:
            assert agent_id in agent_ids, f"Missing agent: {agent_id}"
        
        print(f"✓ Agents endpoint (unauthenticated): {len(data)} agents returned (employee set)")
        for agent in data:
            print(f"  - {agent['id']}: {agent['name']} ({agent['title']})")
    
    def test_get_agents_authenticated(self):
        """GET /api/agents with auth should include priority info"""
        # Login
        session = requests.Session()
        login_resp = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_resp.status_code == 200
        token = login_resp.json()["token"]
        
        response = session.get(f"{BASE_URL}/api/agents", headers={
            "Authorization": f"Bearer {token}"
        })
        assert response.status_code == 200
        
        data = response.json()
        assert len(data) == 11, f"Expected 11 agents, got {len(data)}"
        
        # Check if priority field exists (for authenticated users with company)
        has_priority = any("priority" in agent for agent in data)
        print(f"✓ Authenticated agents: {len(data)} agents, priority info: {has_priority}")


class TestTasksCRUD:
    """Test tasks CRUD operations"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        # Login
        login_resp = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_resp.status_code == 200
        self.token = login_resp.json()["token"]
        self.auth_headers = {"Authorization": f"Bearer {self.token}"}
        self.created_task_ids = []
    
    def teardown_method(self, method):
        """Cleanup created tasks"""
        for task_id in self.created_task_ids:
            try:
                self.session.delete(f"{BASE_URL}/api/tasks/{task_id}", headers=self.auth_headers)
            except:
                pass
    
    def test_create_task(self):
        """POST /api/tasks should create a task"""
        response = self.session.post(f"{BASE_URL}/api/tasks", 
            headers=self.auth_headers,
            json={
                "title": "TEST_Iteration4_Task",
                "priority": "high",
                "amount": 1500
            }
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response missing 'id'"
        assert data["title"] == "TEST_Iteration4_Task"
        assert data["priority"] == "high"
        assert data["amount"] == 1500
        assert data["status"] == "pending"
        
        self.created_task_ids.append(data["id"])
        print(f"✓ Task created: {data['id']}")
        return data["id"]
    
    def test_get_tasks(self):
        """GET /api/tasks should return user's tasks"""
        response = self.session.get(f"{BASE_URL}/api/tasks", headers=self.auth_headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✓ Tasks: {len(data)} tasks returned")
    
    def test_update_task(self):
        """PUT /api/tasks/{id} should update a task"""
        # Create a task first
        create_resp = self.session.post(f"{BASE_URL}/api/tasks",
            headers=self.auth_headers,
            json={"title": "TEST_Update_Task", "priority": "low"}
        )
        assert create_resp.status_code == 200
        task_id = create_resp.json()["id"]
        self.created_task_ids.append(task_id)
        
        # Update it
        update_resp = self.session.put(f"{BASE_URL}/api/tasks/{task_id}",
            headers=self.auth_headers,
            json={"status": "done", "priority": "high"}
        )
        assert update_resp.status_code == 200, f"Update failed: {update_resp.text}"
        
        # Verify update
        get_resp = self.session.get(f"{BASE_URL}/api/tasks", headers=self.auth_headers)
        tasks = get_resp.json()
        updated_task = next((t for t in tasks if t["id"] == task_id), None)
        assert updated_task is not None, "Task not found after update"
        assert updated_task["status"] == "done", f"Status not updated: {updated_task['status']}"
        assert updated_task["priority"] == "high", f"Priority not updated: {updated_task['priority']}"
        
        print(f"✓ Task updated: status=done, priority=high")
    
    def test_delete_task(self):
        """DELETE /api/tasks/{id} should delete a task"""
        # Create a task
        create_resp = self.session.post(f"{BASE_URL}/api/tasks",
            headers=self.auth_headers,
            json={"title": "TEST_Delete_Task", "priority": "medium"}
        )
        assert create_resp.status_code == 200
        task_id = create_resp.json()["id"]
        
        # Delete it
        delete_resp = self.session.delete(f"{BASE_URL}/api/tasks/{task_id}", headers=self.auth_headers)
        assert delete_resp.status_code == 200, f"Delete failed: {delete_resp.text}"
        
        # Verify deletion
        get_resp = self.session.get(f"{BASE_URL}/api/tasks", headers=self.auth_headers)
        tasks = get_resp.json()
        deleted_task = next((t for t in tasks if t["id"] == task_id), None)
        assert deleted_task is None, "Task still exists after deletion"
        
        print("✓ Task deleted successfully")


class TestDemoEndpoint:
    """Test demo endpoint for unauthenticated users"""
    
    def test_demo_endpoint(self):
        """GET /api/demo should return demo data"""
        response = requests.get(f"{BASE_URL}/api/demo")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "dashboard" in data, "Response missing 'dashboard'"
        assert "tasks" in data, "Response missing 'tasks'"
        assert "notifications" in data, "Response missing 'notifications'"
        
        dashboard = data["dashboard"]
        assert "ai_index" in dashboard, "Dashboard missing 'ai_index'"
        assert "ai_index_history" in dashboard, "Dashboard missing 'ai_index_history'"
        assert "recent_tasks" in dashboard, "Dashboard missing 'recent_tasks'"
        
        print(f"✓ Demo endpoint: ai_index={dashboard['ai_index']}, tasks={len(data['tasks'])}")


class TestSubscriptionTiers:
    """Test subscription tiers endpoint"""
    
    def test_get_subscription_tiers(self):
        """GET /api/subscription-tiers should return tier info"""
        response = requests.get(f"{BASE_URL}/api/subscription-tiers")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        expected_tiers = ["basic", "voice", "manager", "boss", "owner"]
        
        for tier in expected_tiers:
            assert tier in data, f"Missing tier: {tier}"
            tier_info = data[tier]
            assert "price" in tier_info, f"Tier {tier} missing 'price'"
            assert "voice_mentor" in tier_info, f"Tier {tier} missing 'voice_mentor'"
            assert "max_agents" in tier_info, f"Tier {tier} missing 'max_agents'"
        
        print(f"✓ Subscription tiers: {len(data)} tiers")
        for k, v in data.items():
            print(f"  - {k}: ${v['price']}/mo, {v['max_agents']} agents")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
