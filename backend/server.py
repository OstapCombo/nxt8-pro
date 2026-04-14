from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, UploadFile, File
from fastapi.responses import StreamingResponse, JSONResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import json
import requests
import uuid
import secrets
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, Field
from typing import Optional, List

from agents import AGENTS, AGENT_NAMES, AGENT_ROUTING, VISIBLE_AGENTS
from business_templates import BUSINESS_TEMPLATES, ROLE_PERMISSIONS, EMPLOYEE_AGENTS, SUBSCRIPTION_TIERS

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT config
JWT_ALGORITHM = "HS256"

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

# Password helpers
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=60), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

# Auth dependency
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Models
class RegisterInput(BaseModel):
    email: str
    password: str
    full_name: str

class LoginInput(BaseModel):
    email: str
    password: str

class ChatInput(BaseModel):
    message: str
    agent: str = "zeus"
    session_id: Optional[str] = None

class TaskInput(BaseModel):
    title: str
    priority: str = "medium"
    amount: float = 0.0

class TaskUpdate(BaseModel):
    status: Optional[str] = None
    title: Optional[str] = None
    priority: Optional[str] = None

class CompanyCreate(BaseModel):
    name: str
    business_type: str

class CompanyJoin(BaseModel):
    invite_code: str

class RoleUpdate(BaseModel):
    role: str  # boss, manager, employee
    manager_id: Optional[str] = None

class RegisterInput2(BaseModel):
    email: str
    password: str
    full_name: str
    role: str = "employee"
    invite_code: Optional[str] = None
    company_name: Optional[str] = None
    business_type: Optional[str] = None

# App
app = FastAPI()
api = APIRouter(prefix="/api")

# ── AUTH ──
@api.post("/auth/register")
async def register(body: RegisterInput2):
    email = body.email.strip().lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")

    role = body.role if body.role in ["boss", "manager", "employee"] else "employee"
    company_id = None

    # If boss, create company
    if role == "boss" and body.company_name:
        btype = body.business_type or "startup"
        if btype not in BUSINESS_TEMPLATES:
            btype = "startup"
        invite_code = secrets.token_urlsafe(6).upper()[:8]
        company_doc = {
            "id": str(uuid.uuid4()),
            "name": body.company_name,
            "business_type": btype,
            "owner_id": None,  # will update after user creation
            "invite_code": invite_code,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "member_count": 1
        }
        await db.companies.insert_one(company_doc)
        company_id = company_doc["id"]

    # If joining with invite code
    if body.invite_code:
        company = await db.companies.find_one({"invite_code": body.invite_code})
        if company:
            company_id = company["id"]
            role = "employee"  # joining users start as employees
            await db.companies.update_one({"id": company["id"]}, {"$inc": {"member_count": 1}})
        else:
            raise HTTPException(400, "Invalid invite code")

    user_doc = {
        "email": email,
        "password_hash": hash_password(body.password),
        "full_name": body.full_name,
        "role": role,
        "company_id": company_id,
        "ai_index": 5.0,
        "ai_index_change": 0.0,
        "streak_days": 0,
        "subscription_tier": "start",
        "language": "en",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(user_doc)
    uid = str(result.inserted_id)

    # Update company owner_id if boss
    if role == "boss" and company_id:
        await db.companies.update_one({"id": company_id}, {"$set": {"owner_id": uid}})

    access = create_access_token(uid, email)
    refresh = create_refresh_token(uid)
    resp = JSONResponse({
        "id": uid, "email": email, "full_name": body.full_name,
        "role": role, "ai_index": 5.0, "token": access,
        "company_id": company_id
    })
    resp.set_cookie("access_token", access, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    resp.set_cookie("refresh_token", refresh, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return resp

@api.post("/auth/login")
async def login(body: LoginInput, request: Request):
    email = body.email.strip().lower()
    ip = request.client.host if request.client else "unknown"
    ident = f"{ip}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": ident})
    if attempt and attempt.get("count", 0) >= 5:
        locked = attempt.get("locked_until")
        if locked and datetime.fromisoformat(locked) > datetime.now(timezone.utc):
            raise HTTPException(429, "Too many attempts. Try again in 15 minutes.")
        else:
            await db.login_attempts.delete_one({"identifier": ident})

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": ident},
            {"$inc": {"count": 1}, "$set": {"locked_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()}},
            upsert=True
        )
        raise HTTPException(401, "Invalid email or password")

    await db.login_attempts.delete_one({"identifier": ident})
    uid = str(user["_id"])
    access = create_access_token(uid, email)
    refresh = create_refresh_token(uid)
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"last_login": datetime.now(timezone.utc).isoformat()}})

    resp = JSONResponse({
        "id": uid, "email": email, "full_name": user.get("full_name", ""),
        "role": user.get("role", "employee"), "ai_index": user.get("ai_index", 5.0),
        "ai_index_change": user.get("ai_index_change", 0.0),
        "streak_days": user.get("streak_days", 0), "token": access,
        "company_id": user.get("company_id"),
        "subscription_tier": user.get("subscription_tier", "start")
    })
    resp.set_cookie("access_token", access, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    resp.set_cookie("refresh_token", refresh, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return resp

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    result = {
        "id": user["_id"], "email": user["email"],
        "full_name": user.get("full_name", ""), "role": user.get("role", "employee"),
        "ai_index": user.get("ai_index", 5.0),
        "ai_index_change": user.get("ai_index_change", 0.0),
        "streak_days": user.get("streak_days", 0),
        "language": user.get("language", "en"),
        "company_id": user.get("company_id"),
        "subscription_tier": user.get("subscription_tier", "start")
    }
    # Fetch company info if exists
    if user.get("company_id"):
        company = await db.companies.find_one({"id": user["company_id"]}, {"_id": 0})
        result["company"] = company
    return result

@api.post("/auth/logout")
async def logout():
    resp = JSONResponse({"ok": True})
    resp.delete_cookie("access_token", path="/")
    resp.delete_cookie("refresh_token", path="/")
    return resp

@api.post("/auth/refresh")
async def refresh_token(request: Request):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(401, "No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(401, "Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(401, "User not found")
        uid = str(user["_id"])
        access = create_access_token(uid, user["email"])
        resp = JSONResponse({"token": access})
        resp.set_cookie("access_token", access, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
        return resp
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid refresh token")

# ── COMPANY ──
@api.post("/company")
async def create_company(body: CompanyCreate, user: dict = Depends(get_current_user)):
    if body.business_type not in BUSINESS_TEMPLATES:
        raise HTTPException(400, f"Unknown business type: {body.business_type}")

    # Check if user already has a company
    if user.get("company_id"):
        raise HTTPException(400, "You already belong to a company")

    invite_code = secrets.token_urlsafe(6).upper()[:8]
    company_doc = {
        "id": str(uuid.uuid4()),
        "name": body.name,
        "business_type": body.business_type,
        "owner_id": user["_id"],
        "invite_code": invite_code,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "member_count": 1
    }
    await db.companies.insert_one(company_doc)
    company_doc.pop("_id", None)

    # Update user as boss of this company
    await db.users.update_one(
        {"_id": ObjectId(user["_id"])},
        {"$set": {"company_id": company_doc["id"], "role": "boss"}}
    )

    return company_doc

@api.get("/company")
async def get_company(user: dict = Depends(get_current_user)):
    company_id = user.get("company_id")
    if not company_id:
        return {"company": None}
    company = await db.companies.find_one({"id": company_id}, {"_id": 0})
    if not company:
        return {"company": None}

    # Get template info
    template = BUSINESS_TEMPLATES.get(company.get("business_type", ""), {})
    company["template"] = template

    return {"company": company}

@api.post("/company/join")
async def join_company(body: CompanyJoin, user: dict = Depends(get_current_user)):
    if user.get("company_id"):
        raise HTTPException(400, "You already belong to a company")

    company = await db.companies.find_one({"invite_code": body.invite_code}, {"_id": 0})
    if not company:
        raise HTTPException(404, "Invalid invite code")

    # Add user to company as employee
    await db.users.update_one(
        {"_id": ObjectId(user["_id"])},
        {"$set": {"company_id": company["id"], "role": "employee"}}
    )
    await db.companies.update_one({"id": company["id"]}, {"$inc": {"member_count": 1}})

    return {"company": company, "role": "employee"}

@api.get("/company/members")
async def get_company_members(user: dict = Depends(get_current_user)):
    company_id = user.get("company_id")
    if not company_id:
        raise HTTPException(400, "You don't belong to a company")

    user_role = user.get("role", "employee")
    if user_role == "employee":
        raise HTTPException(403, "Employees cannot view team members")

    members = await db.users.find(
        {"company_id": company_id},
        {"_id": 0, "password_hash": 0}
    ).to_list(200)

    # For managers, only show employees they manage
    if user_role == "manager":
        uid = user["_id"]
        members = [m for m in members if m.get("manager_id") == uid or m.get("email") == user.get("email")]

    return members

@api.put("/company/members/{member_email}/role")
async def update_member_role(member_email: str, body: RoleUpdate, user: dict = Depends(get_current_user)):
    user_role = user.get("role", "employee")
    if user_role != "boss":
        raise HTTPException(403, "Only boss can change roles")

    if body.role not in ["boss", "manager", "employee"]:
        raise HTTPException(400, "Invalid role")

    member = await db.users.find_one({"email": member_email, "company_id": user.get("company_id")})
    if not member:
        raise HTTPException(404, "Member not found in your company")

    update_fields = {"role": body.role}
    if body.manager_id:
        update_fields["manager_id"] = body.manager_id

    await db.users.update_one({"_id": member["_id"]}, {"$set": update_fields})
    return {"ok": True, "role": body.role}

@api.get("/business-templates")
async def get_business_templates():
    return {k: {"name": v["name"], "icon": v["icon"], "description": v["description"],
                "departments": v["departments"]} for k, v in BUSINESS_TEMPLATES.items()}

@api.get("/subscription-tiers")
async def get_subscription_tiers(request: Request):
    tiers = dict(SUBSCRIPTION_TIERS)
    # Rule: Manager and Boss tiers are free when company has 100+ members
    try:
        user = await get_current_user(request)
        if user.get("company_id"):
            company = await db.companies.find_one({"id": user["company_id"]}, {"_id": 0})
            if company and company.get("member_count", 0) >= 100:
                tiers["manager"] = {**tiers["manager"], "price": 0, "free_reason": "100+ members"}
                tiers["boss"] = {**tiers["boss"], "price": 0, "free_reason": "100+ members"}
    except Exception:
        pass
    return tiers

# ── AGENTS ──
@api.get("/agents")
async def get_agents(request: Request):
    # Check if user is authenticated to filter by role
    try:
        user = await get_current_user(request)
        user_role = user.get("role", "employee")
        company = None
        if user.get("company_id"):
            company = await db.companies.find_one({"id": user["company_id"]}, {"_id": 0})
    except:
        user_role = "employee"
        company = None

    all_agents = []
    for k, v in AGENTS.items():
        if not v.get("visible", True):
            continue
        agent_data = {"id": k, "name": v["name"], "title": v["title"], "description": v["description"]}
        # Mark priority agents based on company business type
        if company and company.get("business_type"):
            template = BUSINESS_TEMPLATES.get(company["business_type"], {})
            agent_data["priority"] = k in template.get("priority_agents", [])
        all_agents.append(agent_data)

    # Filter for employees
    if user_role == "employee":
        perms = ROLE_PERMISSIONS.get("employee", {})
        if perms.get("available_agents") == "limited":
            all_agents = [a for a in all_agents if a["id"] in EMPLOYEE_AGENTS]

    return all_agents

# ── CHAT ──
@api.post("/chat")
async def chat(body: ChatInput, user: dict = Depends(get_current_user)):
    agent_key = body.agent.lower()
    if agent_key not in AGENTS:
        raise HTTPException(400, f"Unknown agent: {body.agent}")

    agent = AGENTS[agent_key]
    session_id = body.session_id or str(uuid.uuid4())
    uid = user["_id"]

    # Save user message
    await db.chat_messages.insert_one({
        "user_id": uid, "agent_name": agent_key,
        "session_id": session_id, "role": "user",
        "content": body.message, "created_at": datetime.now(timezone.utc).isoformat()
    })

    # Get conversation history
    history = await db.chat_messages.find(
        {"user_id": uid, "agent_name": agent_key, "session_id": session_id},
        {"_id": 0, "role": 1, "content": 1}
    ).sort("created_at", 1).to_list(50)

    # Build role-aware system prompt
    user_role = user.get("role", "employee")
    company = None
    business_context = ""
    if user.get("company_id"):
        company = await db.companies.find_one({"id": user["company_id"]}, {"_id": 0})
        if company:
            template = BUSINESS_TEMPLATES.get(company.get("business_type", ""), {})
            business_context = f"\n\nContext: Company '{company['name']}', business type: {template.get('name', 'Unknown')}. " \
                             f"Key metrics: {', '.join(template.get('key_metrics', [])[:3])}. " \
                             f"User role: {user_role}."

    system_prompt = agent["system_prompt"] + business_context

    # For Zeus orchestrator - add routing context
    if agent_key == "zeus":
        system_prompt += f"\n\nAvailable agents for routing: {', '.join(AGENT_NAMES)}."
        if user_role == "boss":
            system_prompt += " The user is the company boss. Give strategic and management recommendations."
        elif user_role == "manager":
            system_prompt += " The user is a manager. Focus on team management and operational tasks."

    # For Socrates - adapt to role
    if agent_key == "socrates":
        if user_role in ["boss", "manager"]:
            system_prompt += "\n\nCurrent user is a leader. Work as a personal assistant + mentor. Give summaries, analytics, strategic advice."
        else:
            system_prompt += "\n\nCurrent user is an employee. Focus on training, skill development, and improving AI-Index."

    messages = [{"role": "system", "content": system_prompt}] + \
               [{"role": m["role"], "content": m["content"]} for m in history]

    # Call OpenRouter
    openrouter_key = os.environ.get("OPENROUTER_KEY", "")
    try:
        resp = requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {openrouter_key}",
                "Content-Type": "application/json"
            },
            json={
                "model": "anthropic/claude-sonnet-4.5",
                "messages": messages,
                "temperature": 0.7,
                "max_tokens": 2000
            },
            timeout=60
        )
        resp.raise_for_status()
        data = resp.json()
        assistant_content = data["choices"][0]["message"]["content"]
    except Exception as e:
        logger.error(f"OpenRouter error: {e}")
        assistant_content = "Sorry, an error occurred while processing your request. Please try again."

    # Save assistant message
    await db.chat_messages.insert_one({
        "user_id": uid, "agent_name": agent_key,
        "session_id": session_id, "role": "assistant",
        "content": assistant_content, "created_at": datetime.now(timezone.utc).isoformat()
    })

    # Track agent usage for AI-Index
    await db.agent_usage.insert_one({
        "user_id": uid, "agent_name": agent_key,
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    return {"response": assistant_content, "agent": agent_key, "session_id": session_id}

@api.get("/chat/history/{agent_name}")
async def chat_history(agent_name: str, session_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {"user_id": user["_id"], "agent_name": agent_name}
    if session_id:
        query["session_id"] = session_id
    messages = await db.chat_messages.find(query, {"_id": 0}).sort("created_at", 1).to_list(100)
    return messages

# ── TASKS ──
@api.get("/tasks")
async def get_tasks(user: dict = Depends(get_current_user)):
    tasks = await db.tasks.find({"user_id": user["_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return tasks

@api.post("/tasks")
async def create_task(body: TaskInput, user: dict = Depends(get_current_user)):
    task_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["_id"],
        "title": body.title,
        "priority": body.priority,
        "status": "pending",
        "amount": body.amount,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.tasks.insert_one(task_doc)
    task_doc.pop("_id", None)
    return task_doc

@api.put("/tasks/{task_id}")
async def update_task(task_id: str, body: TaskUpdate, user: dict = Depends(get_current_user)):
    update = {}
    if body.status:
        update["status"] = body.status
    if body.title:
        update["title"] = body.title
    if body.priority:
        update["priority"] = body.priority
    if not update:
        raise HTTPException(400, "No fields to update")
    await db.tasks.update_one({"id": task_id, "user_id": user["_id"]}, {"$set": update})
    return {"ok": True}

@api.delete("/tasks/{task_id}")
async def delete_task(task_id: str, user: dict = Depends(get_current_user)):
    result = await db.tasks.delete_one({"id": task_id, "user_id": user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(404, "Task not found")
    return {"ok": True}


# ── NOTIFICATIONS ──
@api.get("/notifications")
async def get_notifications(user: dict = Depends(get_current_user)):
    notifs = await db.notifications.find({"user_id": user["_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return notifs

# ── DEMO (no auth) ──
@api.get("/demo")
async def get_demo_data():
    import random
    ai_index = 8.1
    history_7d = []
    for i in range(7):
        day = datetime.now(timezone.utc) - timedelta(days=6-i)
        val = round(ai_index + random.uniform(-0.5, 0.5), 1)
        history_7d.append({"date": day.strftime("%d.%m"), "value": max(0, min(10, val))})
    history_7d[-1]["value"] = ai_index

    demo_tasks = [
        {"id": "1", "title": "Send morning plan to the team", "priority": "high", "status": "done", "amount": 0,
         "assigned_by": {"name": "Alex M.", "role": "boss", "position": "CEO"},
         "executors": [{"name": "Sophie L.", "role": "manager", "position": "Sales Lead"}, {"name": "Peter K.", "role": "employee", "position": "Sales Rep"}]},
        {"id": "2", "title": "Client call — Acme Corp", "priority": "critical", "status": "pending", "amount": 2400,
         "assigned_by": {"name": "Sophie L.", "role": "manager", "position": "Sales Lead"},
         "executors": [{"name": "Peter K.", "role": "employee", "position": "Sales Rep"}]},
        {"id": "3", "title": "Update CRM pipeline", "priority": "medium", "status": "pending", "amount": 600,
         "assigned_by": {"name": "Alex M.", "role": "boss", "position": "CEO"},
         "executors": [{"name": "Sophie L.", "role": "manager", "position": "Sales Lead"}, {"name": "Maria K.", "role": "employee", "position": "Junior Dev"}]},
        {"id": "4", "title": "Review team AI-Index", "priority": "low", "status": "pending", "amount": 400,
         "assigned_by": {"name": "Alex M.", "role": "boss", "position": "CEO"},
         "executors": [{"name": "Alex M.", "role": "boss", "position": "CEO"}]},
        {"id": "5", "title": "Submit evening report", "priority": "high", "status": "pending", "amount": 200,
         "assigned_by": {"name": "Sophie L.", "role": "manager", "position": "Sales Lead"},
         "executors": [{"name": "Peter K.", "role": "employee", "position": "Sales Rep"}, {"name": "Maria K.", "role": "employee", "position": "Junior Dev"}]},
    ]
    demo_notifs = [
        {"title": "Socrates session complete", "content": "AI-Index updated to 8.1", "type": "mention", "time": "5m", "read": False},
        {"title": "AI-Index updated", "content": "Your score grew +0.3", "type": "system", "time": "19:00", "read": False},
        {"title": "Reminder", "content": "Evening report at 18:00", "type": "all", "time": "18:00", "read": False},
        {"title": "Week record!", "content": "You are in top-3", "type": "system", "time": "17:30", "read": True},
        {"title": "New employee", "content": "Maria K. has joined", "type": "all", "time": "09:00", "read": True},
    ]
    return {
        "dashboard": {
            "ai_index": ai_index, "ai_index_change": 0.3, "streak_days": 14,
            "total_tasks": 5, "done_tasks": 1, "pending_tasks": 4,
            "total_amount": 3600, "done_amount": 2400,
            "week_avg": round(sum(h["value"] for h in history_7d) / 7, 1),
            "record": round(max(h["value"] for h in history_7d), 1),
            "ai_index_history": history_7d,
            "recent_tasks": demo_tasks
        },
        "tasks": demo_tasks,
        "notifications": demo_notifs
    }

# ── AI-INDEX CALCULATION ──
async def calculate_ai_index(uid: str):
    """Calculate real AI-Index (0-10) based on user activity."""
    now = datetime.now(timezone.utc)
    week_ago = (now - timedelta(days=7)).isoformat()
    month_ago = (now - timedelta(days=30)).isoformat()

    # 1. Agent interactions last 7 days
    week_usage = await db.agent_usage.find(
        {"user_id": uid, "created_at": {"$gte": week_ago}}
    ).to_list(500)
    interaction_count = len(week_usage)
    unique_agents = len(set(u.get("agent_name", "") for u in week_usage))

    # 2. Tasks completed last 7 days
    week_tasks_done = await db.tasks.count_documents(
        {"user_id": uid, "status": "done", "created_at": {"$gte": week_ago}}
    )
    total_tasks = await db.tasks.count_documents({"user_id": uid})

    # 3. Streak — consecutive days with activity
    all_usage = await db.agent_usage.find(
        {"user_id": uid, "created_at": {"$gte": month_ago}},
        {"_id": 0, "created_at": 1}
    ).to_list(1000)
    active_dates = set()
    for u in all_usage:
        try:
            dt = datetime.fromisoformat(u["created_at"].replace("Z", "+00:00"))
            active_dates.add(dt.date())
        except (ValueError, KeyError):
            pass
    streak = 0
    check_date = now.date()
    while check_date in active_dates:
        streak += 1
        check_date -= timedelta(days=1)

    # 4. Calculate index components (each 0-2, total 0-10)
    # Interactions: 0-2 (1 per 5 interactions, max 2)
    score_interactions = min(2.0, interaction_count * 0.2)
    # Tasks done: 0-2 (0.4 per task, max 2)
    score_tasks = min(2.0, week_tasks_done * 0.4)
    # Agent diversity: 0-2 (0.3 per unique agent, max 2)
    score_diversity = min(2.0, unique_agents * 0.3)
    # Streak: 0-2 (0.15 per day, max 2)
    score_streak = min(2.0, streak * 0.15)
    # Base score: 2.0 (everyone starts with something)
    score_base = 2.0

    ai_index = round(min(10.0, score_base + score_interactions + score_tasks + score_diversity + score_streak), 1)

    # 5. Build 7-day history from real data
    history_7d = []
    for i in range(7):
        day = now - timedelta(days=6 - i)
        day_start = day.replace(hour=0, minute=0, second=0).isoformat()
        day_end = day.replace(hour=23, minute=59, second=59).isoformat()
        day_count = 0
        for u in all_usage:
            ca = u.get("created_at", "")
            if day_start <= ca <= day_end:
                day_count += 1
        day_val = round(min(10.0, 2.0 + day_count * 0.3), 1)
        history_7d.append({"date": day.strftime("%d.%m"), "value": day_val})
    # Override today with current index
    if history_7d:
        history_7d[-1]["value"] = ai_index

    # 6. Calculate change vs yesterday
    prev_index = history_7d[-2]["value"] if len(history_7d) >= 2 else ai_index
    ai_change = round(ai_index - prev_index, 1)

    # 7. Persist to user
    await db.users.update_one(
        {"_id": ObjectId(uid)},
        {"$set": {"ai_index": ai_index, "ai_index_change": ai_change, "streak_days": streak}}
    )

    return ai_index, ai_change, streak, history_7d

# ── DASHBOARD ──
@api.get("/dashboard")
async def get_dashboard(user: dict = Depends(get_current_user)):
    uid = user["_id"]
    tasks = await db.tasks.find({"user_id": uid}, {"_id": 0}).to_list(100)
    total_amount = sum(t.get("amount", 0) for t in tasks)
    done_tasks = [t for t in tasks if t.get("status") == "done"]
    done_amount = sum(t.get("amount", 0) for t in done_tasks)

    # Real AI-Index calculation
    ai_index, ai_change, streak, history_7d = await calculate_ai_index(uid)

    return {
        "ai_index": ai_index,
        "ai_index_change": ai_change,
        "streak_days": streak,
        "total_tasks": len(tasks),
        "done_tasks": len(done_tasks),
        "pending_tasks": len(tasks) - len(done_tasks),
        "total_amount": total_amount,
        "done_amount": done_amount,
        "week_avg": round(sum(h["value"] for h in history_7d) / 7, 1),
        "record": round(max(h["value"] for h in history_7d), 1),
        "ai_index_history": history_7d,
        "recent_tasks": sorted(tasks, key=lambda t: t.get("created_at", ""), reverse=True)[:5]
    }

# ── VOICE MENTOR ──
class VoiceMentorInput(BaseModel):
    message: str
    session_id: Optional[str] = None

LANGUAGE_NAMES = {
    "en": "English", "ru": "Russian", "es": "Spanish", "fr": "French",
    "de": "German", "zh": "Chinese", "ja": "Japanese", "ar": "Arabic"
}

@api.post("/voice-mentor/chat")
async def voice_mentor_chat(body: VoiceMentorInput, user: dict = Depends(get_current_user)):
    uid = user["_id"]
    user_name = user.get("full_name", "").split()[0] or "friend"
    user_lang = user.get("language", "en")
    lang_name = LANGUAGE_NAMES.get(user_lang, "English")
    session_id = body.session_id or str(uuid.uuid4())

    # Save user message
    await db.chat_messages.insert_one({
        "user_id": uid, "agent_name": "voice_mentor",
        "session_id": session_id, "role": "user",
        "content": body.message, "created_at": datetime.now(timezone.utc).isoformat()
    })

    # Get conversation history
    history = await db.chat_messages.find(
        {"user_id": uid, "agent_name": "voice_mentor", "session_id": session_id},
        {"_id": 0, "role": 1, "content": 1}
    ).sort("created_at", 1).to_list(30)

    system_prompt = f"""You are Socrates — a personal voice mentor and assistant on the NXT8.pro platform.
Your user's name is {user_name}. Always address them by name naturally in conversation.
You MUST respond ONLY in {lang_name}.

Your personality:
- Warm, encouraging, professional
- Speak concisely — your responses will be read aloud via TTS, so keep them short (2-4 sentences max)
- You are a mentor who helps with productivity, AI-Index improvement, task management, and professional growth
- You know the NXT8 ecosystem: 8 AI agents (Zeus, Socrates, Plutus, Hermes, Themis, Athena, Aphrodite, Astrea)
- Give actionable advice, motivate, and check in on progress
- When greeting, always say your name and the user's name

User role: {user.get('role', 'employee')}. AI-Index: {user.get('ai_index', 5.0)}. Streak: {user.get('streak_days', 0)} days."""

    messages = [{"role": "system", "content": system_prompt}] + \
               [{"role": m["role"], "content": m["content"]} for m in history]

    openrouter_key = os.environ.get("OPENROUTER_KEY", "")
    try:
        resp = requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={"Authorization": f"Bearer {openrouter_key}", "Content-Type": "application/json"},
            json={"model": "anthropic/claude-sonnet-4.5", "messages": messages, "temperature": 0.7, "max_tokens": 300},
            timeout=60
        )
        resp.raise_for_status()
        data = resp.json()
        assistant_content = data["choices"][0]["message"]["content"]
    except Exception as e:
        logger.error(f"Voice mentor error: {e}")
        assistant_content = f"Sorry {user_name}, connection error. Please try again."

    # Save assistant message
    await db.chat_messages.insert_one({
        "user_id": uid, "agent_name": "voice_mentor",
        "session_id": session_id, "role": "assistant",
        "content": assistant_content, "created_at": datetime.now(timezone.utc).isoformat()
    })

    await db.agent_usage.insert_one({
        "user_id": uid, "agent_name": "socrates",
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    return {"response": assistant_content, "session_id": session_id, "mentor_name": "Socrates", "user_name": user_name}

# ── TTS ──
@api.post("/tts")
async def text_to_speech(request: Request, user: dict = Depends(get_current_user)):
    body = await request.json()
    text = body.get("text", "")
    if not text:
        raise HTTPException(400, "No text provided")

    fish_key = os.environ.get("FISH_AUDIO_KEY", "")
    voice_id = os.environ.get("FISH_VOICE_ID", "d9247a00779649adbe7f4fdde2ac11c8")

    try:
        resp = requests.post(
            "https://api.fish.audio/v1/tts",
            headers={"Authorization": f"Bearer {fish_key}", "Content-Type": "application/json"},
            json={"text": text, "reference_id": voice_id, "format": "mp3", "latency": "balanced"},
            timeout=30
        )
        resp.raise_for_status()
        return StreamingResponse(iter([resp.content]), media_type="audio/mpeg",
                                 headers={"Content-Disposition": "inline; filename=speech.mp3"})
    except Exception as e:
        logger.error(f"TTS error: {e}")
        raise HTTPException(500, "TTS generation failed")

# ── STT (Speech-to-Text) ──
@api.post("/stt")
async def speech_to_text(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.openai import OpenAISpeechToText
    import tempfile

    allowed = {"audio/webm", "audio/mp3", "audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/x-m4a",
               "application/octet-stream", "video/webm"}
    content_type = file.content_type or "application/octet-stream"
    if content_type not in allowed and not file.filename.endswith(('.webm', '.mp3', '.wav', '.m4a', '.ogg', '.mp4')):
        raise HTTPException(400, f"Unsupported audio format: {content_type}")

    audio_bytes = await file.read()
    if len(audio_bytes) > 25 * 1024 * 1024:
        raise HTTPException(400, "File too large (max 25MB)")
    if len(audio_bytes) < 100:
        raise HTTPException(400, "Audio file is too small / empty")

    ext = ".webm"
    if file.filename:
        for e in ['.webm', '.mp3', '.wav', '.m4a', '.ogg', '.mp4']:
            if file.filename.endswith(e):
                ext = e
                break

    try:
        stt = OpenAISpeechToText(api_key=os.environ.get("EMERGENT_LLM_KEY", ""))
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        with open(tmp_path, "rb") as audio_file:
            response = await stt.transcribe(
                file=audio_file,
                model="whisper-1",
                response_format="json"
            )

        os.unlink(tmp_path)
        return {"text": response.text}
    except Exception as e:
        logger.error(f"STT error: {e}")
        raise HTTPException(500, f"Transcription failed: {str(e)}")

# ── SEED & STARTUP ──
async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@nxt8.pro")
    admin_password = os.environ.get("ADMIN_PASSWORD", "buro8")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        company_id = str(uuid.uuid4())
        invite_code = "NXT8DEMO"
        await db.companies.insert_one({
            "id": company_id,
            "name": "NXT8 Demo Corp",
            "business_type": "it",
            "owner_id": None,
            "invite_code": invite_code,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "member_count": 1
        })

        result = await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "full_name": "Admin NXT8",
            "role": "boss",
            "company_id": company_id,
            "ai_index": 8.1,
            "ai_index_change": 0.3,
            "streak_days": 14,
            "subscription_tier": "owner",
            "language": "en",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        uid = str(result.inserted_id)

        # Update company owner
        await db.companies.update_one({"id": company_id}, {"$set": {"owner_id": uid}})

        # Seed demo tasks
        demo_tasks = [
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "Send morning plan to the team", "priority": "high", "status": "done", "amount": 0, "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "Client call — Acme Corp", "priority": "critical", "status": "pending", "amount": 2400, "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "Update CRM pipeline", "priority": "medium", "status": "pending", "amount": 600, "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "Review team AI-Index", "priority": "low", "status": "pending", "amount": 400, "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "Submit evening report", "priority": "high", "status": "pending", "amount": 200, "created_at": datetime.now(timezone.utc).isoformat()},
        ]
        await db.tasks.insert_many(demo_tasks)
        # Seed notifications
        demo_notifs = [
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "Socrates session complete", "content": "AI-Index updated to 8.1", "type": "mention", "read": False, "time": "5m", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "AI-Index updated", "content": "Your score grew +0.3", "type": "system", "read": False, "time": "19:00", "created_at": (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()},
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "Reminder", "content": "Evening report at 18:00", "type": "all", "read": False, "time": "18:00", "created_at": (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()},
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "Week record!", "content": "You are in top-3", "type": "system", "read": True, "time": "17:30", "created_at": (datetime.now(timezone.utc) - timedelta(hours=3)).isoformat()},
            {"id": str(uuid.uuid4()), "user_id": uid, "title": "New employee", "content": "Maria K. has joined", "type": "all", "read": True, "time": "09:00", "created_at": (datetime.now(timezone.utc) - timedelta(hours=8)).isoformat()},
        ]
        await db.notifications.insert_many(demo_notifs)
        logger.info("Admin seeded with demo company and data")
    else:
        if not verify_password(admin_password, existing["password_hash"]):
            await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
            logger.info("Admin password updated")
        # Ensure admin has company_id and role boss
        uid = str(existing["_id"])
        if not existing.get("company_id"):
            company = await db.companies.find_one({"owner_id": uid})
            if not company:
                company_id = str(uuid.uuid4())
                await db.companies.insert_one({
                    "id": company_id, "name": "NXT8 Demo Corp", "business_type": "it",
                    "owner_id": uid, "invite_code": "NXT8DEMO",
                    "created_at": datetime.now(timezone.utc).isoformat(), "member_count": 1
                })
            else:
                company_id = company["id"]
            await db.users.update_one({"_id": existing["_id"]}, {"$set": {"company_id": company_id, "role": "boss", "subscription_tier": "owner"}})
        # Update tasks/notifications user_id
        await db.tasks.update_many({"user_id": admin_email}, {"$set": {"user_id": uid}})
        await db.notifications.update_many({"user_id": admin_email}, {"$set": {"user_id": uid}})

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.chat_messages.create_index([("user_id", 1), ("agent_name", 1), ("session_id", 1)])
    await db.tasks.create_index("user_id")
    await db.notifications.create_index("user_id")
    await db.companies.create_index("invite_code", unique=True, sparse=True)
    await db.companies.create_index("owner_id")
    await db.agent_usage.create_index([("user_id", 1), ("created_at", -1)])
    await seed_admin()
    logger.info("NXT8.pro backend started")

@app.on_event("shutdown")
async def shutdown():
    client.close()

# Include router & CORS
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)
