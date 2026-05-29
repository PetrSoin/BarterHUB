"""
@file schemas.py
@brief Pydantic модели для валидации данных API.
@details Определяет схемы запросов и ответов для пользователей и товаров.
"""

from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class UserCreate(BaseModel):
    """
    @brief Схема для создания нового пользователя (регистрация).
    """
    email: EmailStr       ## Email адрес пользователя (валидируется формат)
    password: str         ## Пароль (мин. 6 символов, макс. 72)
    password1: str
    name: Optional[str] = None ## Имя пользователя (необязательно)

class UserResponse(BaseModel):
    """
    @brief Схема ответа при успешной регистрации или получении данных пользователя.
    @details Не включает пароль в целях безопасности.
    """
    id: int               ## Уникальный ID пользователя
    email: str            ## Email пользователя
    name: Optional[str] = None ## Имя пользователя
    
    class Config:
        from_attributes = True ## Разрешает создание модели из ORM-объекта SQLAlchemy

class ItemCreate(BaseModel):
    """
    @brief Схема для создания нового товара.
    """
    title: str                  ## Название товара
    description: Optional[str] = None ## Описание товара
    image_url: Optional[str] = None   ## Ссылка на изображение

class ItemResponse(ItemCreate):
    """
    @brief Схема ответа с данными товара.
    @details Наследует поля создания и добавляет системные поля.
    """
    id: int                 ## Уникальный ID товара
    owner_id: int           ## ID владельца товара
    is_exchanged: bool      ## Статус обмена (True, если обмен состоялся)
    
    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    """
    @brief Схема для авторизации пользователя.
    """
    email: EmailStr         ## Email для входа
    password: str           ## Пароль для проверки
    
class ItemCreate(BaseModel):
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None

class ItemResponse(ItemCreate):
    id: int
    owner_id: int
    is_exchanged: bool
    
    class Config:
        from_attributes = True