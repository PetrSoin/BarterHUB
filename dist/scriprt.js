var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
// script.ts
const API_URL = 'http://127.0.0.1:8000';
// Определяем, на какой странице мы находимся
const isLoginPage = window.location.pathname.includes('login.html');
const isMainPage = !isLoginPage;
// ==========================================
// ЛОГИКА ДЛЯ ГЛАВНОЙ СТРАНИЦЫ
// ==========================================
if (isMainPage) {
    const authButton = document.querySelector('#auth-btn');
    const authText = document.querySelector('#auth-text');
    const authIcon = document.querySelector('#auth-icon');
    // Проверяем, есть ли сохраненный пользователь в LocalStorage
    // Внутри if (isMainPage)
    const savedUserId = localStorage.getItem('barter_user_id');
    const isLoggedIn = !!savedUserId; // Если есть ID, значит вошел
    function updateAuthUI() {
        if (!authText || !authIcon)
            return;
        if (isLoggedIn) {
            authText.textContent = 'Профиль';
            authIcon.innerHTML = `<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>`;
            // Если пользователь уже вошел, ссылка ведет не на login, а на профиль (заглушка)
            if (authButton)
                authButton.href = '#profile';
        }
        else {
            authText.textContent = 'Войти';
            authIcon.innerHTML = `<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>`;
            if (authButton)
                authButton.href = 'login.html';
        }
    }
    updateAuthUI();
}
// ==========================================
// ЛОГИКА ДЛЯ СТРАНИЦЫ ВХОДА
// ==========================================
if (isLoginPage) {
    const loginForm = document.getElementById('login-form');
    const submitBtn = document.getElementById('login-submit-btn');
    if (loginForm && submitBtn) {
        loginForm.addEventListener('submit', (event) => __awaiter(void 0, void 0, void 0, function* () {
            event.preventDefault(); // Останавливаем стандартную отправку формы
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            // Блокируем кнопку и показываем загрузку
            submitBtn.textContent = 'Входим...';
            submitBtn.disabled = true;
            submitBtn.style.opacity = '0.7';
            try {
                // Имитируем запрос к серверу
                yield mockAuthorize(email, password);
                // Сохраняем пользователя в память браузера
                localStorage.setItem('barter_user', JSON.stringify({ email }));
                // Перенаправляем обратно на главную
                window.location.href = 'index.html';
            }
            catch (error) {
                console.error('Ошибка входа:', error);
                submitBtn.textContent = 'Ошибка входа';
                submitBtn.disabled = false;
                submitBtn.style.opacity = '1';
            }
        }));
    }
}
// ==========================================
// ЗАГЛУШКА АВТОРИЗАЦИИ (Общая функция)
// ==========================================
function mockAuthorize(email, password) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const response = yield fetch('http://127.0.0.1:8000/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json', // <-- Важно!
                },
                body: JSON.stringify({
                    email: email, // <-- Ключ должен совпадать с полем в UserLogin
                    password: password // <-- Ключ должен совпадать с полем в UserLogin
                })
            });
            if (!response.ok) {
                // Выведем текст ошибки для отладки
                const errorText = yield response.text();
                console.error("Ошибка сервера:", errorText);
                throw new Error('Неверный логин или пароль');
            }
            const data = yield response.json();
            console.log('✅ Ответ от сервера:', data);
            localStorage.setItem('barter_user_id', data.user_id.toString());
            localStorage.setItem('barter_user_name', data.name || '');
            return true;
        }
        catch (error) {
            console.error('❌ Ошибка сети или авторизации:', error);
            return false;
        }
    });
}
export {};
//# sourceMappingURL=scriprt.js.map