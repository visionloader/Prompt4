from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import httpx
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: EmailStr
    password_hash: str
    is_admin: bool = False
    telegram_id: Optional[str] = None
    whatsapp_number: Optional[str] = None
    notification_preferences: dict = Field(default_factory=lambda: {
        "telegram_enabled": True,
        "whatsapp_enabled": True,
        "email_enabled": True
    })
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

class EmailUpdate(BaseModel):
    new_email: EmailStr
    password: str

class TelegramConnect(BaseModel):
    telegram_id: str

class WhatsAppConnect(BaseModel):
    whatsapp_number: str

class NotificationPreferences(BaseModel):
    telegram_enabled: bool
    whatsapp_enabled: bool
    email_enabled: bool

class AccountDelete(BaseModel):
    password: str
    confirmation: str

class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    is_admin: bool
    telegram_id: Optional[str] = None
    whatsapp_number: Optional[str] = None
    notification_preferences: dict = Field(default_factory=lambda: {
        "telegram_enabled": True,
        "whatsapp_enabled": True,
        "email_enabled": True
    })

class Key(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    key_code: str
    plan_type: str  # DAY or WEEK
    status: str = "UNUSED"  # UNUSED, SOLD, REVOKED, EXPIRED
    upload_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    sold_date: Optional[datetime] = None
    user_id: Optional[str] = None

class KeyUpload(BaseModel):
    keys: List[str]
    plan_type: str

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    gateway_order_id: Optional[str] = None
    user_id: str
    plan_type: str
    amount: int
    status: str = "PENDING"  # PENDING, COMPLETED, FAILED, REFUNDED
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    key_id: Optional[str] = None
    payment_url: Optional[str] = None

class OrderCreate(BaseModel):
    plan_type: str

class Purchase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    key_id: str
    order_id: str
    key_code: str
    plan_type: str
    purchase_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expiry_date: datetime

class PurchaseResponse(BaseModel):
    id: str
    key_code: str
    plan_type: str
    purchase_date: datetime
    expiry_date: datetime
    status: str

class FileUpload(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    file_name: str
    file_type: str  # APK or ZIP
    file_path: str
    file_size: int
    upload_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    uploaded_by: str  # admin user_id

class DownloadLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    file_type: str  # APK or ZIP
    file_id: str
    download_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DownloadSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: "download_settings")
    require_active_key: bool = True
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_by: Optional[str] = None

class DownloadSettingsUpdate(BaseModel):
    require_active_key: bool

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    return jwt.encode(data, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_access_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except:
        return None

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"id": payload.get("user_id")}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_admin_user(user: dict = Depends(get_current_user)):
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    existing_username = await db.users.find_one({"username": user_data.username}, {"_id": 0})
    if existing_username:
        raise HTTPException(status_code=400, detail="Username already taken")
    
    user = User(
        username=user_data.username,
        email=user_data.email,
        password_hash=hash_password(user_data.password)
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    
    token = create_access_token({"user_id": user.id})
    return {"token": token, "user": UserResponse(**user.model_dump())}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"user_id": user["id"]})
    return {"token": token, "user": UserResponse(**user)}

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(**user)

@api_router.get("/user/dashboard")
async def get_dashboard(user: dict = Depends(get_current_user)):
    purchases = await db.purchases.find({"user_id": user["id"]}, {"_id": 0}).sort("purchase_date", -1).to_list(100)
    
    for purchase in purchases:
        if isinstance(purchase['purchase_date'], str):
            purchase['purchase_date'] = datetime.fromisoformat(purchase['purchase_date'])
        if isinstance(purchase['expiry_date'], str):
            purchase['expiry_date'] = datetime.fromisoformat(purchase['expiry_date'])
        
        now = datetime.now(timezone.utc)
        if purchase['expiry_date'].replace(tzinfo=timezone.utc) < now:
            purchase['status'] = 'EXPIRED'
        else:
            purchase['status'] = 'ACTIVE'
    
    return {"purchases": purchases}

@api_router.patch("/user/password")
async def change_password(data: PasswordChange, user: dict = Depends(get_current_user)):
    if not verify_password(data.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    new_hash = hash_password(data.new_password)
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"password_hash": new_hash}}
    )
    
    return {"message": "Password changed successfully"}

@api_router.patch("/user/email")
async def update_email(data: EmailUpdate, user: dict = Depends(get_current_user)):
    if not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Password is incorrect")
    
    existing = await db.users.find_one({"email": data.new_email}, {"_id": 0})
    if existing and existing["id"] != user["id"]:
        raise HTTPException(status_code=400, detail="Email already in use")
    
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"email": data.new_email}}
    )
    
    return {"message": "Email updated successfully", "new_email": data.new_email}

@api_router.post("/user/telegram/connect")
async def connect_telegram(data: TelegramConnect, user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"telegram_id": data.telegram_id}}
    )
    
    return {"message": "Telegram connected successfully", "telegram_id": data.telegram_id}

@api_router.delete("/user/telegram/disconnect")
async def disconnect_telegram(user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"telegram_id": None}}
    )
    
    return {"message": "Telegram disconnected successfully"}

@api_router.post("/user/whatsapp/connect")
async def connect_whatsapp(data: WhatsAppConnect, user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"whatsapp_number": data.whatsapp_number}}
    )
    
    return {"message": "WhatsApp connected successfully", "whatsapp_number": data.whatsapp_number}

@api_router.delete("/user/whatsapp/disconnect")
async def disconnect_whatsapp(user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"whatsapp_number": None}}
    )
    
    return {"message": "WhatsApp disconnected successfully"}

@api_router.patch("/user/notifications")
async def update_notifications(data: NotificationPreferences, user: dict = Depends(get_current_user)):
    prefs = {
        "telegram_enabled": data.telegram_enabled,
        "whatsapp_enabled": data.whatsapp_enabled,
        "email_enabled": data.email_enabled
    }
    
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"notification_preferences": prefs}}
    )
    
    return {"message": "Notification preferences updated", "preferences": prefs}

@api_router.delete("/user/account")
async def delete_account(data: AccountDelete, user: dict = Depends(get_current_user)):
    if not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Password is incorrect")
    
    if data.confirmation.lower() != "delete my account":
        raise HTTPException(status_code=400, detail="Confirmation text does not match")
    
    # Delete user's purchases
    await db.purchases.delete_many({"user_id": user["id"]})
    
    # Delete user's orders
    await db.orders.delete_many({"user_id": user["id"]})
    
    # Delete user account
    await db.users.delete_one({"id": user["id"]})
    
    return {"message": "Account deleted successfully"}

@api_router.get("/keys/available-count")
async def get_available_keys():
    day_count = await db.keys.count_documents({"plan_type": "DAY", "status": "UNUSED"})
    week_count = await db.keys.count_documents({"plan_type": "WEEK", "status": "UNUSED"})
    return {"DAY": day_count, "WEEK": week_count}

@api_router.post("/orders/create")
async def create_order(order_data: OrderCreate, user: dict = Depends(get_current_user)):
    plan_type = order_data.plan_type.upper()
    if plan_type not in ["DAY", "WEEK"]:
        raise HTTPException(status_code=400, detail="Invalid plan type")
    
    available = await db.keys.find_one({"plan_type": plan_type, "status": "UNUSED"}, {"_id": 0})
    if not available:
        raise HTTPException(status_code=400, detail=f"No {plan_type} keys available")
    
    amount = 200 if plan_type == "DAY" else 700
    
    order = Order(
        user_id=user["id"],
        plan_type=plan_type,
        amount=amount
    )
    
    gateway_match_id = os.environ.get('GATEWAY_MATCH_ID', 'IXQgjj66352412386638')
    gateway_api_token = os.environ.get('GATEWAY_API_TOKEN', '82874f1f4716479b525ead9e19f1e90e')
    gateway_url = os.environ.get('GATEWAY_URL', 'https://gateway.pnlpro.xyz')
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{gateway_url}/api/create-order",
                data={
                    "customer_mobile": user.get("username", "8145344963"),
                    "user_token": gateway_api_token,
                    "amount": str(amount),
                    "order_id": order.id,
                    "redirect_url": os.environ.get('REDIRECT_URL', 'http://localhost:3000/dashboard'),
                    "remark1": f"{plan_type} Key Purchase",
                    "remark2": user["email"]
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get("status"):
                    order.gateway_order_id = result["result"]["orderId"]
                    order.payment_url = result["result"]["payment_url"]
    except Exception as e:
        logging.error(f"Gateway error: {e}")
    
    doc = order.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.orders.insert_one(doc)
    
    return order

@api_router.get("/orders/verify/{order_id}")
async def verify_order(order_id: str, user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": user["id"]}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order["status"] == "COMPLETED":
        return {"status": "COMPLETED", "message": "Payment verified"}
    
    gateway_api_token = os.environ.get('GATEWAY_API_TOKEN', '82874f1f4716479b525ead9e19f1e90e')
    gateway_url = os.environ.get('GATEWAY_URL', 'https://gateway.pnlpro.xyz')
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{gateway_url}/api/check-order-status",
                data={
                    "user_token": gateway_api_token,
                    "order_id": order_id
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get("status") == "COMPLETED":
                    key = await db.keys.find_one({"plan_type": order["plan_type"], "status": "UNUSED"}, {"_id": 0})
                    if key:
                        await db.keys.update_one(
                            {"id": key["id"]},
                            {"$set": {"status": "SOLD", "user_id": user["id"], "sold_date": datetime.now(timezone.utc).isoformat()}}
                        )
                        
                        expiry_days = 1 if order["plan_type"] == "DAY" else 7
                        expiry_date = datetime.now(timezone.utc) + timedelta(days=expiry_days)
                        
                        purchase = Purchase(
                            user_id=user["id"],
                            key_id=key["id"],
                            order_id=order_id,
                            key_code=key["key_code"],
                            plan_type=order["plan_type"],
                            expiry_date=expiry_date
                        )
                        
                        purchase_doc = purchase.model_dump()
                        purchase_doc['purchase_date'] = purchase_doc['purchase_date'].isoformat()
                        purchase_doc['expiry_date'] = purchase_doc['expiry_date'].isoformat()
                        await db.purchases.insert_one(purchase_doc)
                        
                        await db.orders.update_one(
                            {"id": order_id},
                            {"$set": {"status": "COMPLETED", "key_id": key["id"]}}
                        )
                        
                        return {"status": "COMPLETED", "message": "Payment verified and key assigned"}
    except Exception as e:
        logging.error(f"Verification error: {e}")
    
    return {"status": order["status"], "message": "Payment pending"}

@api_router.post("/admin/keys/upload")
async def upload_keys(key_data: KeyUpload, admin: dict = Depends(get_admin_user)):
    plan_type = key_data.plan_type.upper()
    if plan_type not in ["DAY", "WEEK"]:
        raise HTTPException(status_code=400, detail="Invalid plan type")
    
    keys_to_insert = []
    for key_code in key_data.keys:
        key = Key(key_code=key_code, plan_type=plan_type)
        doc = key.model_dump()
        doc['upload_date'] = doc['upload_date'].isoformat()
        keys_to_insert.append(doc)
    
    await db.keys.insert_many(keys_to_insert)
    return {"message": f"{len(keys_to_insert)} keys uploaded successfully"}

@api_router.get("/admin/keys")
async def get_keys(status: Optional[str] = None, plan_type: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    query = {}
    if status:
        query["status"] = status.upper()
    if plan_type:
        query["plan_type"] = plan_type.upper()
    
    keys = await db.keys.find(query, {"_id": 0}).sort("upload_date", -1).to_list(1000)
    return {"keys": keys}

@api_router.patch("/admin/keys/{key_id}/revoke")
async def revoke_key(key_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.keys.update_one({"id": key_id}, {"$set": {"status": "REVOKED"}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Key not found")
    return {"message": "Key revoked successfully"}

@api_router.get("/admin/stats")
async def get_stats(admin: dict = Depends(get_admin_user)):
    total_revenue = 0
    completed_orders = await db.orders.find({"status": "COMPLETED"}, {"_id": 0}).to_list(10000)
    for order in completed_orders:
        total_revenue += order.get("amount", 0)
    
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_orders = await db.orders.count_documents({"status": "COMPLETED", "created_at": {"$gte": today.isoformat()}})
    today_revenue = sum([o.get("amount", 0) for o in await db.orders.find({"status": "COMPLETED", "created_at": {"$gte": today.isoformat()}}, {"_id": 0}).to_list(1000)])
    
    total_users = await db.users.count_documents({"is_admin": False})
    active_keys = await db.keys.count_documents({"status": "SOLD"})
    unused_keys = await db.keys.count_documents({"status": "UNUSED"})
    
    return {
        "total_revenue": total_revenue,
        "today_revenue": today_revenue,
        "today_orders": today_orders,
        "total_users": total_users,
        "active_keys": active_keys,
        "unused_keys": unused_keys
    }

@api_router.get("/admin/orders")
async def get_all_orders(admin: dict = Depends(get_admin_user)):
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"orders": orders}

@api_router.get("/admin/users")
async def get_all_users(admin: dict = Depends(get_admin_user)):
    users = await db.users.find({"is_admin": False}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return {"users": users}

@api_router.patch("/admin/users/{user_id}/ban")
async def ban_user(user_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.users.update_one({"id": user_id}, {"$set": {"is_banned": True}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User banned successfully"}

# Download Settings Endpoints
@api_router.get("/admin/settings/downloads")
async def get_download_settings(admin: dict = Depends(get_admin_user)):
    settings = await db.download_settings.find_one({"id": "download_settings"}, {"_id": 0})
    if not settings:
        # Create default settings if not exists
        default_settings = DownloadSettings()
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.download_settings.insert_one(doc)
        return default_settings
    return settings

@api_router.patch("/admin/settings/downloads")
async def update_download_settings(settings_update: DownloadSettingsUpdate, admin: dict = Depends(get_admin_user)):
    settings = await db.download_settings.find_one({"id": "download_settings"}, {"_id": 0})
    if not settings:
        # Create if not exists
        new_settings = DownloadSettings(
            require_active_key=settings_update.require_active_key,
            updated_by=admin["id"]
        )
        doc = new_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.download_settings.insert_one(doc)
    else:
        await db.download_settings.update_one(
            {"id": "download_settings"},
            {"$set": {
                "require_active_key": settings_update.require_active_key,
                "updated_at": datetime.now(timezone.utc).isoformat(),
                "updated_by": admin["id"]
            }}
        )
    return {"message": "Settings updated successfully", "require_active_key": settings_update.require_active_key}

# File Upload Endpoints
@api_router.post("/admin/files/upload")
async def upload_file(file: UploadFile = File(...), file_type: str = "APK", admin: dict = Depends(get_admin_user)):
    if file_type.upper() not in ["APK", "ZIP"]:
        raise HTTPException(status_code=400, detail="Invalid file type. Must be APK or ZIP")
    
    # Validate file extension
    file_extension = Path(file.filename).suffix.lower()
    expected_extension = ".apk" if file_type.upper() == "APK" else ".zip"
    if file_extension != expected_extension:
        raise HTTPException(status_code=400, detail=f"File must have {expected_extension} extension")
    
    # Create upload directory if not exists
    upload_dir = Path("/app/upload")
    upload_dir.mkdir(exist_ok=True)
    
    # Generate unique filename
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    file_name = f"{file_type.lower()}_{timestamp}{file_extension}"
    file_path = upload_dir / file_name
    
    # Save file
    try:
        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        file_size = file_path.stat().st_size
        
        # Save to database
        file_upload = FileUpload(
            file_name=file_name,
            file_type=file_type.upper(),
            file_path=str(file_path),
            file_size=file_size,
            uploaded_by=admin["id"]
        )
        
        doc = file_upload.model_dump()
        doc['upload_date'] = doc['upload_date'].isoformat()
        await db.files.insert_one(doc)
        
        return {"message": "File uploaded successfully", "file": file_upload}
    except Exception as e:
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@api_router.get("/admin/files")
async def get_all_files(file_type: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    query = {}
    if file_type:
        query["file_type"] = file_type.upper()
    
    files = await db.files.find(query, {"_id": 0}).sort("upload_date", -1).to_list(1000)
    return {"files": files}

@api_router.get("/admin/files/download/{file_id}")
async def admin_download_file(file_id: str, admin: dict = Depends(get_admin_user)):
    file_doc = await db.files.find_one({"id": file_id}, {"_id": 0})
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found")
    
    file_path = Path(file_doc["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")
    
    return FileResponse(
        path=str(file_path),
        filename=file_doc["file_name"],
        media_type="application/octet-stream"
    )

@api_router.delete("/admin/files/{file_id}")
async def delete_file(file_id: str, admin: dict = Depends(get_admin_user)):
    file_doc = await db.files.find_one({"id": file_id}, {"_id": 0})
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Delete file from disk
    file_path = Path(file_doc["file_path"])
    if file_path.exists():
        file_path.unlink()
    
    # Delete from database
    await db.files.delete_one({"id": file_id})
    
    return {"message": "File deleted successfully"}

# User Download Endpoints
@api_router.get("/user/downloads/check-access")
async def check_download_access(user: dict = Depends(get_current_user)):
    # Get download settings
    settings = await db.download_settings.find_one({"id": "download_settings"}, {"_id": 0})
    require_key = settings.get("require_active_key", True) if settings else True
    
    if not require_key:
        return {"has_access": True, "reason": "No key required"}
    
    # Check if user has active key
    purchases = await db.purchases.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    
    for purchase in purchases:
        if isinstance(purchase['expiry_date'], str):
            expiry_date = datetime.fromisoformat(purchase['expiry_date'])
        else:
            expiry_date = purchase['expiry_date']
        
        now = datetime.now(timezone.utc)
        if expiry_date.replace(tzinfo=timezone.utc) > now:
            return {"has_access": True, "reason": "Active key found"}
    
    return {"has_access": False, "reason": "No active key"}

@api_router.get("/user/downloads/apk")
async def download_apk(user: dict = Depends(get_current_user)):
    # Check access
    access_check = await check_download_access(user)
    if not access_check["has_access"]:
        raise HTTPException(status_code=403, detail="Active key required to download")
    
    # Get latest APK file
    file_doc = await db.files.find_one({"file_type": "APK"}, {"_id": 0}, sort=[("upload_date", -1)])
    if not file_doc:
        raise HTTPException(status_code=404, detail="No APK file available")
    
    file_path = Path(file_doc["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")
    
    # Log download
    download_log = DownloadLog(
        user_id=user["id"],
        file_type="APK",
        file_id=file_doc["id"]
    )
    log_doc = download_log.model_dump()
    log_doc['download_date'] = log_doc['download_date'].isoformat()
    await db.download_logs.insert_one(log_doc)
    
    return FileResponse(
        path=str(file_path),
        filename=file_doc["file_name"],
        media_type="application/vnd.android.package-archive"
    )

@api_router.get("/user/downloads/zip")
async def download_zip(user: dict = Depends(get_current_user)):
    # Check access
    access_check = await check_download_access(user)
    if not access_check["has_access"]:
        raise HTTPException(status_code=403, detail="Active key required to download")
    
    # Get latest ZIP file
    file_doc = await db.files.find_one({"file_type": "ZIP"}, {"_id": 0}, sort=[("upload_date", -1)])
    if not file_doc:
        raise HTTPException(status_code=404, detail="No ZIP file available")
    
    file_path = Path(file_doc["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")
    
    # Log download
    download_log = DownloadLog(
        user_id=user["id"],
        file_type="ZIP",
        file_id=file_doc["id"]
    )
    log_doc = download_log.model_dump()
    log_doc['download_date'] = log_doc['download_date'].isoformat()
    await db.download_logs.insert_one(log_doc)
    
    return FileResponse(
        path=str(file_path),
        filename=file_doc["file_name"],
        media_type="application/zip"
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()