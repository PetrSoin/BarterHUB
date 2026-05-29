"""
@file database.py
@brief Настройка подключения к базе данных PostgreSQL.
@details Использует асинхронный движок SQLAlchemy для высокой производительности.
"""

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
import os

## URL подключения к БД. В продакшене лучше брать из env переменных.
DATABASE_URL = "postgresql+asyncpg://postgres:121352@localhost:5433/barter_db"

## Асинхронный движок SQLAlchemy. echo=True включает логирование SQL-запросов.
engine = create_async_engine(DATABASE_URL, echo=True)

## Фабрика сессий для работы с БД.
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

## Базовый класс для ORM-моделей.
Base = declarative_base()

async def get_db():
    """
    @brief Генератор зависимости для получения сессии БД в эндпоинтах.
    @details Автоматически открывает и закрывает сессию после выполнения запроса.
    @yield AsyncSession Активная сессия базы данных.
    """
    async with AsyncSessionLocal() as session:
        yield session