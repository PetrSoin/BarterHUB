# app/main.py
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import bcrypt
import os


# Импорт наших модулей
from app.database import engine, Base, get_db
from app.models import User, Item
from app.schemas import UserCreate, UserResponse, ItemCreate, ItemResponse, UserLogin 

# Загрузка переменных из .env

app = FastAPI(title="Barter API")

# --- НАСТРОЙКА CORS (Разрешаем фронтенду стучаться) ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # В продакшене замени "*" на "http://localhost:3000" или твой домен
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- ФУНКЦИИ ХЕШИРОВАНИЯ ПАРОЛЕЙ (Bcrypt) ---
def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except ValueError:
        return False

# --- СОЗДАНИЕ ТАБЛИЦ ПРИ ЗАПУСКЕ ---
@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("✅ База данных проверена, таблицы созданы/обновлены.")

# --- ЭНДПОИНТЫ ---

# 1. Главная страница (просто проверка, что сервер жив)
@app.get("/")
async def root():
    return {"message": "Barter API is running! Go to /docs for documentation."}

# 2. Регистрация пользователя
@app.post("/register", response_model=UserResponse)
async def register_user(user: UserCreate, db: AsyncSession = Depends(get_db)):
    # Проверка: нет ли уже такого email
    result = await db.execute(select(User).where(User.email == user.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Email already registered")

    # Проверка длины пароля (ограничение bcrypt)
    if len(user.password) > 72:
        raise HTTPException(status_code=400, detail="Password too long (max 72 chars)")
    if len(user.password) < 6:
        raise HTTPException(status_code=400, detail="Password too short (min 6 chars)")

    # Хешируем и сохраняем
    hashed_pw = get_password_hash(user.password)
    db_user = User(email=user.email, hashed_password=hashed_pw, name=user.name)
    
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    
    return db_user

# 3. Вход (Логин)
@app.post("/login")
async def login_user(user_login: UserLogin, db: AsyncSession = Depends(get_db)):
    # Ищем пользователя по email
    result = await db.execute(select(User).where(User.email == user_login.email))
    user = result.scalars().first()
    
    # Если пользователь не найден или пароль не совпал
    if not user or not verify_password(user_login.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    return {"message": "Login successful", "user_id": user.id, "name": user.name}

# 4. Получить все товары (для главной страницы)
@app.get("/items", response_model=list[ItemResponse])
async def get_items(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Item))
    items = result.scalars().all()
    return items

# 5. Добавить товар (пример)
@app.post("/items", response_model=ItemResponse)
async def create_item(item: ItemCreate, owner_id: int, db: AsyncSession = Depends(get_db)):
    # В реальном проекте owner_id берут из токена авторизации, а не из запроса
    db_item = Item(**item.dict(), owner_id=owner_id)
    db.add(db_item)
    await db.commit()
    await db.refresh(db_item)
    return db_item