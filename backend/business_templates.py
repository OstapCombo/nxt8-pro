"""
Business Templates for NXT8.pro
Each template defines priority agents, key metrics, and focus areas
for different business types.
"""

BUSINESS_TEMPLATES = {
    "it": {
        "name": "IT / Technology",
        "icon": "code",
        "description": "Software development, SaaS, cloud services",
        "priority_agents": ["zeus", "hephaestus", "cerberus", "athena", "hermes"],
        "key_metrics": ["sprint_velocity", "code_quality", "uptime", "churn_rate", "mrr"],
        "focus_areas": ["CI/CD Automation", "Cybersecurity", "Product Analytics", "Scaling"],
        "departments": ["Development", "QA", "DevOps", "Product", "Support"]
    },
    "manufacturing": {
        "name": "Manufacturing",
        "icon": "factory",
        "description": "Industrial manufacturing, logistics",
        "priority_agents": ["zeus", "hermes", "plutus", "hephaestus", "cerberus"],
        "key_metrics": ["output_rate", "defect_rate", "inventory_turnover", "oee", "cost_per_unit"],
        "focus_areas": ["Process Optimization", "Quality Control", "Inventory Management", "Safety"],
        "departments": ["Production", "Logistics", "Quality", "Procurement", "Warehouse"]
    },
    "retail": {
        "name": "Retail / E-commerce",
        "icon": "shopping",
        "description": "Retail trade, marketplaces",
        "priority_agents": ["zeus", "aphrodite", "athena", "plutus", "hermes"],
        "key_metrics": ["revenue", "conversion_rate", "aov", "cac", "ltv"],
        "focus_areas": ["Marketing", "Sales Analytics", "Customer Experience", "Logistics"],
        "departments": ["Sales", "Marketing", "Logistics", "Support", "Procurement"]
    },
    "services": {
        "name": "Services / Consulting",
        "icon": "briefcase",
        "description": "Professional services, agencies",
        "priority_agents": ["zeus", "hermes", "plutus", "themis", "aphrodite"],
        "key_metrics": ["utilization_rate", "client_satisfaction", "revenue_per_employee", "retention_rate", "project_margin"],
        "focus_areas": ["Project Management", "Client Relations", "Legal Compliance", "Scaling"],
        "departments": ["Projects", "Sales", "Consulting", "HR", "Finance"]
    },
    "startup": {
        "name": "Startup",
        "icon": "rocket",
        "description": "Early stage, rapid growth",
        "priority_agents": ["zeus", "plutus", "aphrodite", "hephaestus", "athena"],
        "key_metrics": ["burn_rate", "runway", "mrr_growth", "dau", "nps"],
        "focus_areas": ["Product-Market Fit", "Fundraising", "User Growth", "MVP Iterations"],
        "departments": ["Product", "Development", "Growth", "Operations"]
    },
    "finance": {
        "name": "Finance / Banking",
        "icon": "bank",
        "description": "Banks, fintech, investments",
        "priority_agents": ["zeus", "plutus", "cerberus", "themis", "athena"],
        "key_metrics": ["roa", "risk_exposure", "compliance_score", "portfolio_return", "cost_income_ratio"],
        "focus_areas": ["Risk Management", "Compliance", "Financial Analysis", "Data Security"],
        "departments": ["Lending", "Risk", "Compliance", "Investments", "IT"]
    },
    "healthcare": {
        "name": "Healthcare",
        "icon": "health",
        "description": "Medicine, pharmaceuticals, health",
        "priority_agents": ["zeus", "cerberus", "hermes", "clio", "themis"],
        "key_metrics": ["patient_satisfaction", "treatment_efficiency", "compliance_rate", "wait_time", "readmission_rate"],
        "focus_areas": ["Patient Data Protection", "Process Optimization", "Standards Compliance", "Documentation"],
        "departments": ["Clinic", "Laboratory", "Pharmacy", "Administration", "IT"]
    },
    "education": {
        "name": "Education",
        "icon": "education",
        "description": "Schools, universities, EdTech",
        "priority_agents": ["zeus", "socrates", "clio", "hephaestus", "athena"],
        "key_metrics": ["student_engagement", "completion_rate", "satisfaction_score", "enrollment_growth", "content_quality"],
        "focus_areas": ["Personalized Learning", "Content Management", "Performance Analytics", "Automation"],
        "departments": ["Teaching", "Content", "Tech Support", "Administration"]
    }
}

ROLE_PERMISSIONS = {
    "boss": {
        "can_manage_company": True,
        "can_manage_roles": True,
        "can_view_all_members": True,
        "can_assign_tasks": True,
        "can_view_analytics": True,
        "available_agents": "all",
        "mentor_type": "voice_assistant",
        "max_agents": 8
    },
    "manager": {
        "can_manage_company": False,
        "can_manage_roles": False,
        "can_view_all_members": True,
        "can_assign_tasks": True,
        "can_view_analytics": True,
        "available_agents": "all",
        "mentor_type": "voice_assistant",
        "max_agents": 8
    },
    "employee": {
        "can_manage_company": False,
        "can_manage_roles": False,
        "can_view_all_members": False,
        "can_assign_tasks": False,
        "can_view_analytics": False,
        "available_agents": "limited",
        "mentor_type": "chat",
        "max_agents": 4
    }
}

EMPLOYEE_AGENTS = ["socrates", "zeus", "hermes", "athena"]

SUBSCRIPTION_TIERS = {
    "start": {"price": 8, "voice_mentor": False, "max_agents": 3, "max_members": 5},
    "voice": {"price": 18, "voice_mentor": True, "max_agents": 6, "max_members": 10},
    "manager": {"price": 28, "voice_mentor": True, "max_agents": 8, "max_members": 25},
    "boss": {"price": 48, "voice_mentor": True, "max_agents": 8, "max_members": 50},
    "owner": {"price": 88, "voice_mentor": True, "max_agents": 8, "max_members": -1}
}
