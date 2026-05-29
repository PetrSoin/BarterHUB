// static/profile-add-item.ts
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
const API_URL = '';
// Глобальные переменные для пагинации
let currentPage = 0;
let isLoading = false;
let hasMoreItems = true;
const ITEMS_PER_PAGE = 5; // Загружаем по 5 товаров за раз
if (!window.location.pathname.includes('profile.html')) {
    console.log("Profile script loaded but not on profile page.");
}
else {
    initProfilePage();
}
function initProfilePage() {
    return __awaiter(this, void 0, void 0, function* () {
        const token = localStorage.getItem('barter_access_token');
        if (!token) {
            window.location.href = '/login.html';
            return;
        }
        // Сбрасываем счетчики при загрузке страницы
        currentPage = 0;
        hasMoreItems = true;
        // Очищаем список перед первой загрузкой
        const itemsList = document.getElementById('items-list');
        if (itemsList)
            itemsList.innerHTML = '';
        // Загружаем данные пользователя
        yield loadUserProfile(token);
        // Загружаем первую порцию товаров
        yield loadUserItems(token);
        // Инициализируем модальное окно
        setupModal();
        // Добавляем слушатель скролла на контейнер с товарами
        const contentArea = document.querySelector('.profile-content-area');
        if (contentArea) {
            contentArea.addEventListener('scroll', handleScroll);
        }
    });
}
function loadUserProfile(token) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const response = yield fetch(`${API_URL}/users/me`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok)
                throw new Error('Failed to fetch user data');
            const user = yield response.json();
            const nameEl = document.getElementById('user-name-display');
            const emailEl = document.getElementById('user-email-display');
            if (nameEl)
                nameEl.textContent = user.name || 'Пользователь';
            if (emailEl)
                emailEl.textContent = user.email;
        }
        catch (error) {
            console.error('Ошибка загрузки профиля:', error);
            alert('Сессия истекла. Войдите снова.');
            localStorage.removeItem('barter_access_token');
            window.location.href = '/login.html';
        }
    });
}
// static/profile-add-item.ts
function loadUserItems(token) {
    return __awaiter(this, void 0, void 0, function* () {
        const itemsList = document.getElementById('items-list');
        if (!itemsList)
            return;
        // Если уже идет загрузка или больше нет товаров, выходим
        if (isLoading || !hasMoreItems)
            return;
        isLoading = true;
        // 1. Управляем отображением статуса загрузки
        if (currentPage === 0) {
            // При первой загрузке очищаем список и пишем "Загрузка..."
            itemsList.innerHTML = '<p class="empty-state" id="loading-msg">Загрузка...</p>';
        }
        else {
            // При подгрузке добавляем индикатор в конец списка
            const loader = document.createElement('div');
            loader.id = 'infinite-loader';
            loader.className = 'empty-state';
            loader.textContent = 'Загрузка еще...';
            itemsList.appendChild(loader);
        }
        try {
            const skip = currentPage * ITEMS_PER_PAGE;
            // 2. Делаем запрос к серверу
            const response = yield fetch(`${API_URL}/items/my-items?skip=${skip}&limit=${ITEMS_PER_PAGE}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok)
                throw new Error('Failed to fetch items');
            const items = yield response.json();
            // 3. ВАЖНО: Удаляем сообщения о загрузке перед отрисовкой
            const loadingMsg = document.getElementById('loading-msg');
            if (loadingMsg)
                loadingMsg.remove();
            const infiniteLoader = document.getElementById('infinite-loader');
            if (infiniteLoader)
                infiniteLoader.remove();
            if (items.length === 0) {
                hasMoreItems = false;
                if (currentPage === 0) {
                    itemsList.innerHTML = '<p class="empty-state">У вас пока нет активных предложений.</p>';
                }
            }
            else {
                // Отрисовываем товары
                items.forEach((item) => {
                    renderItems(item, itemsList);
                });
                // Если товаров меньше, чем лимит, значит это конец списка
                if (items.length < ITEMS_PER_PAGE) {
                    hasMoreItems = false;
                }
                currentPage++;
            }
        }
        catch (error) {
            console.error('Ошибка загрузки товаров:', error);
            // В случае ошибки тоже убираем лоадер и пишем об ошибке
            const loadingMsg = document.getElementById('loading-msg');
            if (loadingMsg)
                loadingMsg.textContent = 'Ошибка при загрузке.';
            const infiniteLoader = document.getElementById('infinite-loader');
            if (infiniteLoader)
                infiniteLoader.textContent = 'Ошибка сети.';
        }
        finally {
            isLoading = false;
        }
    });
}
// Обработчик скролла
function handleScroll() {
    // Проверяем, доскроллили ли мы до низа
    // scrollTop + clientHeight >= scrollHeight - 100 (небольшой запас)
    if (this.scrollTop + this.clientHeight >= this.scrollHeight - 100) {
        const token = localStorage.getItem('barter_access_token');
        if (token) {
            loadUserItems(token);
        }
    }
}
function deleteItem(itemId, token) {
    return __awaiter(this, void 0, void 0, function* () {
        if (!confirm('Вы уверены, что хотите удалить этот товар?'))
            return;
        try {
            const response = yield fetch(`${API_URL}/items/${itemId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok)
                throw new Error('Failed to delete item');
            // Находим карточку в DOM и удаляем её визуально с анимацией
            const card = document.getElementById(`item-card-${itemId}`);
            if (card) {
                card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                card.style.opacity = '0';
                card.style.transform = 'scale(0.9)';
                setTimeout(() => card.remove(), 300);
            }
            console.log(`Товар ${itemId} успешно удален`);
        }
        catch (error) {
            console.error('Ошибка удаления:', error);
            alert('Не удалось удалить товар.');
        }
    });
}
function renderItems(item, container) {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.id = `item-card-${item.id}`; // ID для поиска элемента
    const imgUrl = item.image_url || 'https://via.placeholder.com/80';
    let categoryText = 'Без категории';
    let descText = item.description || '';
    if (descText && descText.includes(':')) {
        const parts = descText.split(':');
        categoryText = parts[0];
        descText = parts.slice(1).join(':').trim();
    }
    // Создаем внутреннюю структуру карточки БЕЗ кнопки удаления
    card.innerHTML = `
        <img src="${imgUrl}" alt="${item.title}">
        <div class="item-info">
            <div class="item-title">${item.title}</div>
            <div class="item-category">${categoryText}</div>
            <div class="item-description">${descText}</div>
        </div>
    `;
    // Создаем кнопку удаления программно
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.title = 'Удалить товар';
    deleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i>'; // Иконка мусорки
    // Вешаем обработчик события клика через addEventListener
    deleteBtn.addEventListener('click', () => __awaiter(this, void 0, void 0, function* () {
        const token = localStorage.getItem('barter_access_token');
        if (token) {
            yield deleteItem(item.id, token);
        }
        else {
            alert('Ошибка авторизации. Войдите снова.');
        }
    }));
    // Добавляем кнопку в карточку
    card.appendChild(deleteBtn);
    // Добавляем карточку в контейнер
    container.appendChild(card);
}
function setupModal() {
    const addBtn = document.getElementById('add-item-btn');
    const modal = document.getElementById('item-modal');
    const closeBtn = document.querySelector('.close-modal');
    const form = document.getElementById('add-item-form');
    if (!addBtn || !modal || !form)
        return;
    addBtn.addEventListener('click', () => modal.classList.remove('hidden'));
    closeBtn === null || closeBtn === void 0 ? void 0 : closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => {
        if (e.target === modal)
            modal.classList.add('hidden');
    });
    form.addEventListener('submit', (event) => __awaiter(this, void 0, void 0, function* () {
        event.preventDefault();
        const token = localStorage.getItem('barter_access_token');
        if (!token)
            return;
        const title = document.getElementById('item-title').value;
        const category = document.getElementById('item-category').value;
        const imageUrl = document.getElementById('item-image').value;
        const description = document.getElementById('item-description').value;
        const submitBtn = form.querySelector('.btn-submit');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Добавляем...';
        try {
            const response = yield fetch(`${API_URL}/items/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    title: title,
                    description: `${category}: ${description}`,
                    image_url: imageUrl || null
                })
            });
            if (!response.ok) {
                const errorText = yield response.text();
                throw new Error(errorText);
            }
            form.reset();
            modal.classList.add('hidden');
            // ВАЖНО: При добавлении нового товара сбрасываем ленту, чтобы он появился первым
            currentPage = 0;
            hasMoreItems = true;
            const itemsList = document.getElementById('items-list');
            if (itemsList)
                itemsList.innerHTML = '';
            yield loadUserItems(token);
            alert('Товар успешно добавлен!');
        }
        catch (error) {
            console.error('Ошибка создания товара:', error);
            alert('Не удалось добавить товар.');
        }
        finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Добавить товар';
        }
    }));
}
window.logout = function () {
    localStorage.removeItem('barter_access_token');
    window.location.href = '/';
};
export {};
//# sourceMappingURL=profile-add-item.js.map