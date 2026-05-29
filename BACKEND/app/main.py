# app/main.py

from fastapi import FastAPI, HTTPException, Depends, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.security import OAuth2PasswordBearer # <-- ДОБАВИТЬ
import os
import bcrypt
from datetime import datetime, timedelta
from jose import JWTError, jwt # <-- ДОБАВИТЬ
from dotenv import load_dotenv # <-- ДОБАВИТЬ
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import engine, Base, get_db
from app.models import User, Item
from app.schemas import *

# Загружаем переменные из .env
load_dotenv()

# --- НАСТРОЙКИ ТОКЕНОВ ---
SECRET_KEY = os.getenv("SECRET_KEY", "default_secret")
print(SECRET_KEY)
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30))

app = FastAPI(title="Barter API")

app.mount("/static", StaticFiles(directory="static"), name="static")

# --- ОБЪЕКТ ДЛЯ ПРОВЕРКИ ТОКЕНА В ЗАГОЛОВКАХ ---
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# --- ФУНКЦИИ ДЛЯ РАБОТЫ С ТОКЕНАМИ ---
def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalars().first()
    
    if user is None:
        raise credentials_exception
    return user

# --- СТАНДАРТНЫЕ ФУНКЦИИ БЕЗОПАСНОСТИ ---
def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except ValueError:
        return False

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

# --- ЭНДПОИНТЫ ---

@app.post("/register", response_model=UserResponse)
async def register_user(user: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    if len(user.password) > 72 or len(user.password) < 6:
        raise HTTPException(status_code=400, detail="Invalid password length")

    hashed_pw = get_password_hash(user.password)
    db_user = User(email=user.email, hashed_password=hashed_pw, name=user.name)
    
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return db_user

@app.post("/login")
async def login_user(user_login: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_login.email))
    user = result.scalars().first()
    
    if not user or not verify_password(user_login.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    # Создаем токен вместо простого возврата ID
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/items/", response_model=ItemResponse)
async def create_item(
    item: ItemCreate, 
    current_user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db)
):
    """
    Добавляет новый товар, привязанный к текущему авторизованному пользователю.
    """
    # Создаем объект товара в базе данных
    db_item = Item(
        title=item.title,
        description=item.description,
        image_url=item.image_url,
        owner_id=current_user.id, # Берем ID из проверенного токена
        is_exchanged=False
    )
    
    db.add(db_item)
    await db.commit()      # Сохраняем изменения в БД
    await db.refresh(db_item) # Обновляем объект, чтобы получить его ID и другие поля
    return db_item

# --- ПРИМЕР ЗАЩИЩЕННОГО ЭНДПОИНТА (для получения данных профиля) ---
@app.get("/users/me", response_model=UserResponse)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

# --- РОУТЫ ДЛЯ СТАТИКИ (HTML) ---
@app.get("/", response_class=HTMLResponse)
async def serve_index():
    file_path = os.path.join(os.path.dirname(__file__), "..", "static", "index.html")
    if os.path.exists(file_path):
        with open(file_path, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())
    raise HTTPException(status_code=404, detail="Index not found")

@app.get("/login.html", response_class=HTMLResponse)
async def serve_login():
    file_path = os.path.join(os.path.dirname(__file__), "..", "static", "login.html")
    if os.path.exists(file_path):
        with open(file_path, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())
    raise HTTPException(status_code=404, detail="Login page not found")

@app.get("/profile.html", response_class=HTMLResponse)
async def serve_profile():
    file_path = os.path.join(os.path.dirname(__file__), "..", "static", "profile.html")
    if os.path.exists(file_path):
        with open(file_path, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())
    raise HTTPException(status_code=404, detail="Profile page not found")

@app.get("/items/my-items", response_model=list[ItemResponse])
async def read_my_items(
    skip: int = 0,          # Сколько товаров пропустить (смещение)
    limit: int = 5,         # Сколько товаров взять за раз
    current_user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db)
):
    """
    Возвращает список товаров текущего пользователя с поддержкой пагинации.
    """
    result = await db.execute(
        select(Item)
        .where(Item.owner_id == current_user.id)
        .offset(skip)       # Пропускаем первые 'skip' записей
        .limit(limit)       # Берем только 'limit' записей
        .order_by(Item.id.desc()) # Сортируем по ID (новые сверху)
    )
    items = result.scalars().all()
    return items

@app.delete("/items/{item_id}")
async def delete_item(
    item_id: int, 
    current_user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db)
):
    """
    Удаляет товар по ID. Проверяет, что товар принадлежит текущему пользователю.
    """
    # Ищем товар
    result = await db.execute(select(Item).where(Item.id == item_id))
    item = result.scalars().first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Проверяем, что это товар текущего пользователя
    if item.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this item")
    
    # Удаляем из базы
    await db.delete(item)
    await db.commit()
    
    return {"message": "Item deleted successfully"}