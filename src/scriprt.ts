/**
 * @file script.ts
 * @brief Основной клиентский скрипт приложения Barter.
 * @details Управляет логикой авторизации, переключением интерфейса 
 *          и взаимодействием с backend API.
 */

/**
 * @brief Базовый URL для API запросов.
 * @details Пустая строка означает использование относительного пути 
 *          (текущий домен), что удобно при проксировании через один порт.
 */
const API_URL = '';

/**
 * @brief Флаг, определяющий, находится ли пользователь на странице входа.
 */
const isLoginPage = window.location.pathname.includes('login.html');
const isRegPage = window.location.pathname.includes('reg.html');
/**
 * @brief Флаг, определяющий, находится ли пользователь на главной странице.
 */
const isMainPage = !isLoginPage;

// ==========================================
// ЛОГИКА ДЛЯ ГЛАВНОЙ СТРАНИЦЫ
// ==========================================

if (isMainPage) {
    const authButton = document.querySelector<HTMLAnchorElement>('#auth-btn');
    const authText = document.querySelector<HTMLSpanElement>('#auth-text');
    const authIcon = document.querySelector<SVGSVGElement>('#auth-icon');

    // Проверяем наличие ТОКЕНА
    const savedToken = localStorage.getItem('barter_access_token');
    const isLoggedIn = !!savedToken; 

    function updateAuthUI() {

        if (isLoggedIn) {
            authText!.textContent = 'Профиль';
            authIcon!.innerHTML = `<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>`;
            if (authButton) authButton.href = '/profile.html'; 
        } else {
            authText!.textContent = 'Войти';
            authIcon!.innerHTML = `<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>`;
            if (authButton) authButton.href = '/login.html';
        }
    }
    updateAuthUI();
}

// ==========================================
// ЛОГИКА ДЛЯ СТРАНИЦЫ ВХОДА
// ==========================================

if (isLoginPage) {
    const loginForm = document.getElementById('login-form') as HTMLFormElement;
    const submitBtn = document.getElementById('login-submit-btn') as HTMLButtonElement;

    if (loginForm && submitBtn) {
        /**
         * @brief Обработчик отправки формы входа.
         * @param event Событие отправки формы.
         */
        loginForm.addEventListener('submit', async (event) => {
            event.preventDefault(); // Предотвращаем перезагрузку страницы

            const email = (document.getElementById('email') as HTMLInputElement).value;
            const password = (document.getElementById('password') as HTMLInputElement).value;

            // Визуальная индикация загрузки
            submitBtn.textContent = 'Входим...';
            submitBtn.disabled = true;
            submitBtn.style.opacity = '0.7';

            try {
                // Выполняем запрос к API
                await mockAuthorize(email, password);

                // Сохраняем данные пользователя (для обратной совместимости или дополнительных данных)
                localStorage.setItem('barter_user', JSON.stringify({ email }));

                // Перенаправляем на главную страницу
                window.location.href = '/';

            } catch (error) {
                console.error('Ошибка входа:', error);
                submitBtn.textContent = 'Ошибка входа';
                submitBtn.disabled = false;
                submitBtn.style.opacity = '1';
            }
        });
    }
}

if (isRegPage){
    const loginForm = document.getElementById('login-form') as HTMLFormElement;
    const submitBtn = document.getElementById('login-submit-btn') as HTMLButtonElement;
    if (loginForm && submitBtn) {
        /**
         * @brief Обработчик отправки формы входа.
         * @param event Событие отправки формы.
         */
        loginForm.addEventListener('submit', async (event) => {
            event.preventDefault(); // Предотвращаем перезагрузку страницы

            const email = (document.getElementById('email') as HTMLInputElement).value;
            const password = (document.getElementById('password') as HTMLInputElement).value;
            const password1 = (document.getElementById('password1') as HTMLInputElement).value;
            // Визуальная индикация загрузки
            submitBtn.textContent = 'Входим...';
            submitBtn.disabled = true;
            submitBtn.style.opacity = '0.7';

            try {
                // Выполняем запрос к API
                await mockRegistration(email, password, password1);

                // Сохраняем данные пользователя (для обратной совместимости или дополнительных данных)
                localStorage.setItem('barter_user', JSON.stringify({ email }));

                // Перенаправляем на главную страницу
                window.location.href = '/static/login.html';

            } catch (error) {
                console.error('Ошибка входа:', error);
                submitBtn.textContent = 'Ошибка входа';
                submitBtn.disabled = false;
                submitBtn.style.opacity = '1';
            }
        });
    }
}
/**
 * @brief Выполняет запрос на авторизацию пользователя к серверу.
 * @param email Email пользователя.
 * @param password Пароль пользователя.
 * @returns Promise<boolean> True, если авторизация успешна, иначе False.
 */
async function mockAuthorize(email: string, password: string): Promise<boolean> {
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: email,    // <-- Ключ должен совпадать с полем в UserLogin
                password: password // <-- Ключ должен совпадать с полем в UserLogin
            })
        });

        if (!response.ok) throw new Error('Неверный логин или пароль');

        const data = await response.json();
        
        // СОХРАНЯЕМ ТОКЕН
        localStorage.setItem('barter_access_token', data.access_token);
        
        return true;
    } catch (error) {
        console.error(error);
        return false;
    }
}

async function mockRegistration(email: string, password: string, password1: string): Promise<boolean> {
    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password,
                password1: password1,
                name: '' // Поле name не требуется для логина, но может быть полезно для расширения
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error("Ошибка сервера:", errorText);
            throw new Error('Неверный логин или пароль');
        }

        const data = await response.json();
        console.log('✅ Ответ от сервера:', data);
        
        // Сохраняем ID и имя пользователя в LocalStorage для поддержания сессии
        localStorage.setItem('barter_user_id', data.user_id.toString());
        localStorage.setItem('barter_user_name', data.name || '');
        
        return true;
    } catch (error) {
        console.error('❌ Ошибка сети или авторизации:', error);
        return false;
    }
}