// static/profile.ts
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
/**
 * @file profile.ts
 * @brief Логика страницы профиля пользователя.
 */
const API_URL = '';
// Проверяем, что мы действительно на странице профиля
if (!window.location.pathname.includes('profile.html')) {
    // Если нет, ничего не делаем, чтобы не конфликтовать с другими скриптами
    console.log("Profile script loaded but not on profile page.");
}
else {
    initProfilePage();
}
function initProfilePage() {
    return __awaiter(this, void 0, void 0, function* () {
        // 1. Проверяем наличие токена
        const token = localStorage.getItem('barter_access_token');
        if (!token) {
            // Если токена нет, выкидываем на логин
            window.location.href = '/login.html';
            return;
        }
        // 2. Загружаем данные пользователя с сервера
        yield loadUserProfile(token);
        // 3. Инициализируем вкладки
        setupTabs();
    });
}
function loadUserProfile(token) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const response = yield fetch(`${API_URL}/users/me`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}` // Отправляем токен
                }
            });
            if (!response.ok) {
                throw new Error('Failed to fetch user data');
            }
            const user = yield response.json();
            // Заполняем поля на странице
            const nameEl = document.getElementById('user-name-display');
            const emailEl = document.getElementById('user-email-display');
            if (nameEl)
                nameEl.textContent = user.name || 'Пользователь';
            if (emailEl)
                emailEl.textContent = user.email;
        }
        catch (error) {
            console.error('Ошибка загрузки профиля:', error);
            alert('Сессия истекла или ошибка сети. Пожалуйста, войдите снова.');
            localStorage.removeItem('barter_access_token');
            window.location.href = '/login.html';
        }
    });
}
function setupTabs() {
    const tabButtons = document.querySelectorAll('.profile-tab-btn[data-tab]');
    const contentContainer = document.getElementById('tab-content-container');
    if (!contentContainer)
        return;
    // Функция отрисовки контента
    const renderTabContent = (tabName) => {
        let htmlContent = '';
        if (tabName === 'offers') {
            htmlContent = `
                <h2><i class="fas fa-box-open"></i> Мои предложения</h2>
                <div class="empty-state">У вас пока нет активных предложений.</div>
            `;
        }
        else if (tabName === 'likes') {
            htmlContent = `
                <h2><i class="fas fa-heart"></i> Понравившиеся товары</h2>
                <div class="empty-state">Вы еще ничего не лайкнули.</div>
            `;
        }
        else if (tabName === 'settings') {
            htmlContent = `
                <h2><i class="fas fa-cog"></i> Настройки</h2>
                <p>Здесь будут настройки аккаунта.</p>
            `;
        }
        contentContainer.innerHTML = htmlContent;
    };
    // Обработчики кликов
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Убираем активный класс у всех
            tabButtons.forEach(b => b.classList.remove('active'));
            // Добавляем текущему
            btn.classList.add('active');
            const tabName = btn.getAttribute('data-tab');
            if (tabName)
                renderTabContent(tabName);
        });
    });
    // Активируем первую вкладку по умолчанию
    if (tabButtons.length > 0) {
        const firstTab = tabButtons[0].getAttribute('data-tab');
        if (firstTab)
            renderTabContent(firstTab);
    }
}
// Функция выхода из аккаунта (доступна глобально, если вызвать из HTML)
window.logout = function () {
    localStorage.removeItem('barter_access_token');
    window.location.href = '/';
};
export {};
//# sourceMappingURL=card.js.map