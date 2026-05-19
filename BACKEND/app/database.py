# app/database.py
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
import os

# Берем URL из переменных окружения (безопасно!)
DATABASE_URL = "postgresql+asyncpg://postgres:121352@localhost:5433/barter_db"

engine = create_async_engine(DATABASE_URL, echo=True) # echo=True покажет SQL запросы в консоли
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session