"""
@file models.py
@brief ORM-модели SQLAlchemy для таблиц базы данных.
@details Описывает структуру таблиц users и items.
"""

from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.database import Base

class User(Base):
    """
    @brief Модель пользователя.
    @details Соответствует таблице 'users' в PostgreSQL.
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)          ## Уникальный ID
    email = Column(String, unique=True, index=True, nullable=False) ## Email (уникальный)
    hashed_password = Column(String, nullable=False)            ## Хеш пароля (bcrypt)
    name = Column(String, nullable=True)                        ## Имя пользователя
    is_active = Column(Boolean, default=True)                   ## Статус аккаунта
    created_at = Column(DateTime(timezone=True), server_default=func.now()) ## Дата регистрации

class Item(Base):
    """
    @brief Модель товара (вещи для обмена).
    @details Соответствует таблице 'items' в PostgreSQL.
    """
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)          ## Уникальный ID товара
    title = Column(String, index=True, nullable=False)          ## Название
    description = Column(Text, nullable=True)                   ## Подробное описание
    image_url = Column(String, nullable=True)                   ## URL картинки
    owner_id = Column(Integer, ForeignKey("users.id"))          ## Внешний ключ на владельца
    is_exchanged = Column(Boolean, default=False)               ## Флаг совершенного обмена
    created_at = Column(DateTime(timezone=True), server_default=func.now()) ## Дата создания