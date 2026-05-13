console.log('NovaDrive loaded');

document.addEventListener('DOMContentLoaded', () => {
    const authLink = document.getElementById('authLink');
    const isLoggedIn = localStorage.getItem('novadrive_logged_in') === 'true';

    if (authLink) {
        if (isLoggedIn) {
            authLink.textContent = 'Профиль';
            authLink.href = 'profile.html';
            authLink.classList.add('profile-btn');
        } else {
            authLink.textContent = 'Войти';
            authLink.href = 'login.html';
            authLink.classList.remove('profile-btn');
        }
    }

    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const subscriptionStatus = document.getElementById('subscriptionStatus');
    const fileCount = document.getElementById('fileCount');
    const favoriteCount = document.getElementById('favoriteCount');
    const subscribeBtn = document.getElementById('subscribeBtn');
    const isPremium = localStorage.getItem('novadrive_premium') === 'true';

    if (profileName) profileName.textContent = localStorage.getItem('novadrive_name') || 'Пользователь';
    if (profileEmail) profileEmail.textContent = localStorage.getItem('novadrive_email') || 'Email не указан';

    if (subscriptionStatus) {
        if (isPremium) {
            subscriptionStatus.textContent = 'Premium активна';
            subscriptionStatus.className = 'subscription-status premium';
        } else {
            subscriptionStatus.textContent = 'Подписка не куплена';
            subscriptionStatus.className = 'subscription-status free';
        }
    }

    if (fileCount || favoriteCount) {
        const files = JSON.parse(localStorage.getItem('novadrive_files') || '[]');
        const visibleFiles = files.filter(f => !f.inTrash);
        const favorites = files.filter(f => f.isFavorite && !f.inTrash);

        if (fileCount) fileCount.textContent = visibleFiles.length;
        if (favoriteCount) favoriteCount.textContent = favorites.length;
    }

    if (subscribeBtn) {
        subscribeBtn.addEventListener('click', () => {
            localStorage.setItem('novadrive_premium', 'true');
            alert('Подписка оформлена! Теперь доступно больше памяти.');
            window.location.reload();
        });
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            const ok = window.confirm('Вы точно хотите выйти из аккаунта?');
            if (!ok) return;

            localStorage.removeItem('novadrive_logged_in');
            localStorage.removeItem('novadrive_name');
            localStorage.removeItem('novadrive_email');
            window.location.href = 'index.html';
        });
    }
});