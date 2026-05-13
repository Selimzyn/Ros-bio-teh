const fileInput = document.getElementById('fileInput');
const filesGrid = document.getElementById('filesGrid');
const searchInput = document.getElementById('searchInput');
const storageText = document.getElementById('storageText');
const progressFill = document.getElementById('progressFill');
const dashboardContent = document.getElementById('dashboardContent');
const guestMessage = document.getElementById('guestMessage');
const menuItems = document.querySelectorAll('.menu li[data-filter]');

const STORAGE_KEY = 'novadrive_files';
const ACTIVE_VIEW_KEY = 'novadrive_active_view';
let activeView = localStorage.getItem(ACTIVE_VIEW_KEY) || 'all';
let files = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
const isLoggedIn = localStorage.getItem('novadrive_logged_in') === 'true';

function isPremiumUser() {
    return localStorage.getItem('novadrive_premium') === 'true';
}

function getStorageLimit() {
    return isPremiumUser() ? 1024 * 1024 * 1024 * 1024 : 1024 * 1024 * 1024;
}

function ensureIds() {
    files = files.map(f => ({
        id: f.id || (Date.now() + Math.random()),
        name: f.name,
        size: f.size,
        type: f.type || '',
        dataUrl: f.dataUrl || '',
        createdAt: f.createdAt || Date.now(),
        isFavorite: !!f.isFavorite,
        isShared: !!f.isShared,
        inTrash: !!f.inTrash,
        deletedAt: f.deletedAt || null,
        lastOpenedAt: f.lastOpenedAt || null
    }));
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' Б';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
    return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' ГБ';
}

function getFileIcon(name) {
    const ext = name.split('.').pop().toLowerCase();
    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return '🖼️';
    if (['mp4', 'mov', 'avi', 'mkv'].includes(ext)) return '🎥';
    if (['zip', 'rar', '7z'].includes(ext)) return '📦';
    if (['pdf'].includes(ext)) return '📄';
    if (['mp3', 'wav'].includes(ext)) return '🎵';
    return '📁';
}

function saveFiles() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
}

function updateStorageInfo() {
    const totalBytes = files.filter(f => !f.inTrash).reduce((sum, file) => sum + file.size, 0);
    const limit = getStorageLimit();
    const percent = Math.min((totalBytes / limit) * 100, 100);

    if (storageText) {
        storageText.textContent = isPremiumUser()
            ? `${formatSize(totalBytes)} / 1 ТБ`
            : `${formatSize(totalBytes)} / 1 ГБ`;
    }

    if (progressFill) progressFill.style.width = `${percent}%`;
}

function getFilteredFiles() {
    const query = searchInput.value.trim().toLowerCase();
    let list = files;

    if (activeView === 'recent') list = [...files].sort((a, b) => (b.lastOpenedAt || b.createdAt) - (a.lastOpenedAt || a.createdAt)).filter(f => !f.inTrash);
    if (activeView === 'favorites') list = files.filter(f => f.isFavorite && !f.inTrash);
    if (activeView === 'shared') list = files.filter(f => f.isShared && !f.inTrash);
    if (activeView === 'trash') list = files.filter(f => f.inTrash);
    if (activeView === 'all') list = files.filter(f => !f.inTrash);

    if (!query) return list;
    return list.filter(file => file.name.toLowerCase().includes(query));
}

function openFile(file) {
    if (!file || !file.dataUrl) return;
    window.open(file.dataUrl, '_blank');
    file.lastOpenedAt = Date.now();
    saveFiles();
    renderFiles();
}

function renderFiles() {
    if (!filesGrid) return;
    const list = getFilteredFiles();
    filesGrid.innerHTML = '';

    if (!isLoggedIn) {
        updateStorageInfo();
        return;
    }

    if (!list.length) {
        let msg = 'Файлов пока нет. Загрузите первый файл.';
        if (activeView === 'recent') msg = 'Недавних файлов пока нет.';
        if (activeView === 'favorites') msg = 'В избранном пока пусто.';
        if (activeView === 'shared') msg = 'Общий доступ пока пуст.';
        if (activeView === 'trash') msg = 'Корзина пуста.';
        filesGrid.innerHTML = `<div class="empty-state">${msg}</div>`;
        updateStorageInfo();
        return;
    }

    list.forEach((file) => {
        const realIndex = files.findIndex(f => f.id === file.id);
        const card = document.createElement('div');
        card.className = 'file-card';
        const badge = file.inTrash ? 'В корзине' : file.isShared ? 'Общий доступ' : file.isFavorite ? 'Избранное' : 'Файл';
        const openBtn = file.type && file.type.startsWith('image/') ? `<button class="open-btn" data-open="${realIndex}">Открыть</button>` : '';
        card.innerHTML = `
            <div class="badge">${badge}</div>
            <div class="file-icon">${getFileIcon(file.name)}</div>
            <h4>${file.name}</h4>
            <p>${formatSize(file.size)}</p>
            <div class="file-actions">
                <a class="download-btn" href="${file.dataUrl}" download="${file.name}">Скачать</a>
                ${openBtn}
                ${file.inTrash
                    ? `<button class="restore-btn" data-restore="${realIndex}">Восстановить</button><button class="remove-btn" data-remove="${realIndex}">Удалить навсегда</button>`
                    : `<button class="share-btn" data-share="${realIndex}">${file.isShared ? 'Убрать доступ' : 'Поделиться'}</button><button class="favorite-btn" data-fav="${realIndex}">${file.isFavorite ? 'Убрать из избранного' : 'В избранное'}</button><button class="trash-btn" data-trash="${realIndex}">В корзину</button>`
                }
            </div>
        `;
        filesGrid.appendChild(card);
    });

    updateStorageInfo();
}

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

if (!isLoggedIn) {
    if (dashboardContent) dashboardContent.style.display = 'none';
    if (guestMessage) guestMessage.style.display = 'block';
} else {
    if (guestMessage) guestMessage.style.display = 'none';
    if (dashboardContent) dashboardContent.style.display = 'block';

    ensureIds();
    saveFiles();

    fileInput.addEventListener('change', async (e) => {
        const selected = Array.from(e.target.files);

        for (const file of selected) {
            const totalBytes = files.filter(f => !f.inTrash).reduce((sum, item) => sum + item.size, 0);
            const limit = getStorageLimit();

            if (totalBytes + file.size > limit) {
                alert(isPremiumUser()
                    ? 'Превышен лимит хранилища.'
                    : 'Без подписки доступно только 1 ГБ. Купите подписку, чтобы увеличить лимит до 1 ТБ.');
                continue;
            }

            const dataUrl = await readFileAsDataURL(file);

            files.unshift({
                id: Date.now() + Math.random(),
                name: file.name,
                size: file.size,
                type: file.type,
                dataUrl,
                createdAt: Date.now(),
                isFavorite: false,
                isShared: false,
                inTrash: false,
                deletedAt: null,
                lastOpenedAt: Date.now()
            });
        }

        saveFiles();
        renderFiles();
        fileInput.value = '';
    });

    filesGrid.addEventListener('click', (e) => {
        const target = e.target;
        const index = Number(
            target.dataset.open ||
            target.dataset.share ||
            target.dataset.fav ||
            target.dataset.trash ||
            target.dataset.restore ||
            target.dataset.remove
        );
        if (Number.isNaN(index)) return;

        const file = files[index];
        if (!file) return;

        if (target.dataset.open !== undefined) {
            openFile(file);
        }

        if (target.dataset.fav !== undefined) {
            file.isFavorite = !file.isFavorite;
            saveFiles();
            renderFiles();
        }

        if (target.dataset.share !== undefined) {
            file.isShared = !file.isShared;
            saveFiles();
            renderFiles();
            alert(file.isShared ? 'Файл открыт для общего доступа' : 'Общий доступ отключён');
        }

        if (target.dataset.trash !== undefined) {
            file.inTrash = true;
            file.deletedAt = Date.now();
            saveFiles();
            renderFiles();
        }

        if (target.dataset.restore !== undefined) {
            file.inTrash = false;
            file.deletedAt = null;
            saveFiles();
            renderFiles();
        }

        if (target.dataset.remove !== undefined) {
            const ok = window.confirm('Вы точно хотите окончательно удалить файл? Восстановить его уже будет нельзя.');
            if (!ok) return;

            files.splice(index, 1);
            saveFiles();
            renderFiles();
        }
    });

    searchInput.addEventListener('input', renderFiles);

    menuItems.forEach(item => {
        item.addEventListener('click', () => {
            menuItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            activeView = item.dataset.filter;
            localStorage.setItem(ACTIVE_VIEW_KEY, activeView);
            renderFiles();
        });
    });

    renderFiles();
}