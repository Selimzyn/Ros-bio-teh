const EMAILJS_PUBLIC_KEY = 'eC79ozyaCpv7QeljM';
const EMAILJS_SERVICE_ID = 'service_uc1265t';
const EMAILJS_TEMPLATE_ID = 'template_m9cqrbq';

emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });

function generateCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function saveTempAuth(data) {
    localStorage.setItem('novadrive_temp_auth', JSON.stringify(data));
}

function getTempAuth() {
    return JSON.parse(localStorage.getItem('novadrive_temp_auth') || '{}');
}

function sendVerificationEmail(email, name, code) {
    const params = {
        to_email: email,
        to_name: name || 'Пользователь',
        code: code
    };

    return emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, params);
}

function redirectToVerify() {
    window.location.href = 'verify.html';
}

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const verifyForm = document.getElementById('verifyForm');
    const resendCode = document.getElementById('resendCode');

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const username = document.getElementById('regUsername').value.trim();
            const email = document.getElementById('regEmail').value.trim();
            const password = document.getElementById('regPassword').value.trim();

            const code = generateCode();

            saveTempAuth({
                type: 'register',
                username,
                email,
                password,
                code,
                createdAt: Date.now()
            });

            try {
                await sendVerificationEmail(email, username, code);
                alert('Код подтверждения отправлен на почту');
                redirectToVerify();
            } catch (error) {
                console.error('EmailJS error:', error);
                alert('Не удалось отправить код. Проверь EmailJS настройки.');
            }
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value.trim();

            const code = generateCode();

            saveTempAuth({
                type: 'login',
                email,
                password,
                code,
                createdAt: Date.now()
            });

            try {
                await sendVerificationEmail(email, 'Пользователь', code);
                alert('Код подтверждения отправлен на почту');
                redirectToVerify();
            } catch (error) {
                console.error('EmailJS error:', error);
                alert('Не удалось отправить код. Проверь EmailJS настройки.');
            }
        });
    }

    if (verifyForm) {
        const temp = getTempAuth();

        if (!temp.code) {
            window.location.href = 'login.html';
            return;
        }

        verifyForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const entered = document.getElementById('verifyCode').value.trim();

            if (entered === temp.code) {
                localStorage.setItem('novadrive_logged_in', 'true');
                localStorage.setItem('novadrive_email', temp.email || '');
                localStorage.setItem('novadrive_name', temp.username || 'Пользователь');

                localStorage.removeItem('novadrive_temp_auth');

                window.location.href = 'index.html';
            } else {
                alert('Неверный код. Попробуйте ещё раз.');
            }
        });
    }

    if (resendCode) {
        resendCode.addEventListener('click', async (e) => {
            e.preventDefault();

            const temp = getTempAuth();
            if (!temp.email) return;

            try {
                await sendVerificationEmail(temp.email, temp.username || 'Пользователь', temp.code);
                alert('Код отправлен повторно');
            } catch (error) {
                console.error('EmailJS error:', error);
                alert('Не удалось отправить код повторно.');
            }
        });
    }
});