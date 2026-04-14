"""
NXT8.pro Rebranding Tests - Iteration 5
Tests for:
- Login with admin@nxt8.pro / buro8
- 8 visible agents for boss users
- 4 agents for unauthenticated/employee users
- Subscription tiers with correct prices ($8, $18, $28, $48, $88)
- English demo data
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from the rebranding
ADMIN_EMAIL = "admin@nxt8.pro"
ADMIN_PASSWORD = "buro8"

class TestNXT8Authentication:
    """Test authentication with new NXT8 credentials"""
    
    def test_login_with_nxt8_admin(self):
        """Login with admin@nxt8.pro / buro8 works"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        print(f"Login response status: {response.status_code}")
        print(f"Login response: {response.text[:500]}")
        
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "token" in data, "Token missing from login response"
        assert "email" in data, "Email missing from login response"
        assert data["email"] == ADMIN_EMAIL
        assert data.get("role") == "boss", f"Expected boss role, got {data.get('role')}"
        assert data.get("subscription_tier") == "owner", f"Expected owner tier, got {data.get('subscription_tier')}"
        
        return data["token"]
    
    def test_login_invalid_credentials(self):
        """Login with wrong password fails"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401


class TestNXT8Agents:
    """Test agent visibility based on user role"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token for boss user"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Authentication failed")
    
    def test_agents_authenticated_boss_returns_8(self, auth_token):
        """GET /api/agents returns exactly 8 visible agents for authenticated boss user"""
        response = requests.get(
            f"{BASE_URL}/api/agents",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"Agents response status: {response.status_code}")
        print(f"Agents response: {response.text}")
        
        assert response.status_code == 200
        agents = response.json()
        
        # Should be exactly 8 visible agents
        assert len(agents) == 8, f"Expected 8 agents, got {len(agents)}: {[a['id'] for a in agents]}"
        
        # Verify the 8 visible agents
        expected_agents = {"zeus", "socrates", "plutus", "hermes", "themis", "athena", "aphrodite", "astrea"}
        actual_agents = {a["id"] for a in agents}
        assert actual_agents == expected_agents, f"Expected {expected_agents}, got {actual_agents}"
        
        # Verify hidden agents are NOT present
        hidden_agents = {"cerberus", "hephaestus", "clio", "steve"}
        for hidden in hidden_agents:
            assert hidden not in actual_agents, f"Hidden agent {hidden} should not be visible"
    
    def test_agents_unauthenticated_returns_4(self):
        """GET /api/agents returns 4 agents for unauthenticated users (employee default)"""
        response = requests.get(f"{BASE_URL}/api/agents")
        print(f"Unauthenticated agents response: {response.text}")
        
        assert response.status_code == 200
        agents = response.json()
        
        # Should be exactly 4 agents for employee/unauthenticated
        assert len(agents) == 4, f"Expected 4 agents for unauthenticated, got {len(agents)}: {[a['id'] for a in agents]}"
        
        # Verify the 4 employee agents
        expected_employee_agents = {"socrates", "zeus", "hermes", "athena"}
        actual_agents = {a["id"] for a in agents}
        assert actual_agents == expected_employee_agents, f"Expected {expected_employee_agents}, got {actual_agents}"
    
    def test_agent_names_are_english(self, auth_token):
        """Verify agent titles are in English"""
        response = requests.get(
            f"{BASE_URL}/api/agents",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        agents = response.json()
        
        # Check for English titles
        for agent in agents:
            title = agent.get("title", "")
            # Should not contain Cyrillic characters
            assert not any('\u0400' <= c <= '\u04FF' for c in title), f"Agent {agent['id']} has non-English title: {title}"
            print(f"Agent {agent['id']}: {agent['name']} - {title}")


class TestNXT8SubscriptionTiers:
    """Test subscription tiers with updated prices"""
    
    def test_subscription_tiers_correct_prices(self):
        """GET /api/subscription-tiers returns correct prices ($8, $18, $28, $48, $88)"""
        response = requests.get(f"{BASE_URL}/api/subscription-tiers")
        print(f"Subscription tiers response: {response.text}")
        
        assert response.status_code == 200
        tiers = response.json()
        
        # Verify all 5 tiers exist
        expected_tiers = {"start", "voice", "manager", "boss", "owner"}
        assert set(tiers.keys()) == expected_tiers, f"Expected tiers {expected_tiers}, got {set(tiers.keys())}"
        
        # Verify prices
        expected_prices = {
            "start": 8,
            "voice": 18,
            "manager": 28,
            "boss": 48,
            "owner": 88
        }
        
        for tier_name, expected_price in expected_prices.items():
            actual_price = tiers[tier_name].get("price")
            assert actual_price == expected_price, f"Tier {tier_name}: expected ${expected_price}, got ${actual_price}"
            print(f"Tier {tier_name}: ${actual_price} ✓")


class TestNXT8DemoData:
    """Test demo data is in English"""
    
    def test_demo_returns_english_task_titles(self):
        """GET /api/demo returns English task titles and notification texts"""
        response = requests.get(f"{BASE_URL}/api/demo")
        print(f"Demo response status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        
        # Check tasks
        tasks = data.get("tasks", [])
        assert len(tasks) > 0, "No tasks in demo data"
        
        for task in tasks:
            title = task.get("title", "")
            # Should not contain Cyrillic characters
            assert not any('\u0400' <= c <= '\u04FF' for c in title), f"Task has non-English title: {title}"
            print(f"Task: {title} ✓")
        
        # Check notifications
        notifications = data.get("notifications", [])
        assert len(notifications) > 0, "No notifications in demo data"
        
        for notif in notifications:
            title = notif.get("title", "")
            content = notif.get("content", "")
            # Should not contain Cyrillic characters
            assert not any('\u0400' <= c <= '\u04FF' for c in title), f"Notification has non-English title: {title}"
            assert not any('\u0400' <= c <= '\u04FF' for c in content), f"Notification has non-English content: {content}"
            print(f"Notification: {title} - {content} ✓")


class TestNXT8Dashboard:
    """Test dashboard endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Authentication failed")
    
    def test_dashboard_returns_data(self, auth_token):
        """GET /api/dashboard returns valid data"""
        response = requests.get(
            f"{BASE_URL}/api/dashboard",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"Dashboard response: {response.text[:500]}")
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify key fields
        assert "ai_index" in data
        assert "streak_days" in data
        assert "total_tasks" in data


class TestNXT8AuthMe:
    """Test /api/auth/me endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Authentication failed")
    
    def test_auth_me_returns_user_info(self, auth_token):
        """GET /api/auth/me returns user info with company"""
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"Auth/me response: {response.text}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data.get("email") == ADMIN_EMAIL
        assert data.get("role") == "boss"
        assert data.get("subscription_tier") == "owner"
        assert "company" in data or "company_id" in data


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
