import sys
import os
sys.path.insert(0, '/app/backend')

from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import asyncio
from datetime import datetime, timezone
import uuid

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_admin():
    mongo_url = "mongodb://localhost:27017"
    client = AsyncIOMotorClient(mongo_url)
    db = client["test_database"]
    
    existing = await db.users.find_one({"email": "admin@visionkey.com"})
    if existing:
        print("Admin user already exists!")
        return
    
    admin_user = {
        "id": str(uuid.uuid4()),
        "username": "admin",
        "email": "admin@visionkey.com",
        "password_hash": pwd_context.hash("admin123"),
        "is_admin": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(admin_user)
    print("Admin user created successfully!")
    print("Email: admin@visionkey.com")
    print("Password: admin123")
    print("Please change the password after first login!")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_admin())
