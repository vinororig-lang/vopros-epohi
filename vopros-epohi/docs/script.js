// ==================== КОНФИГУРАЦИЯ ====================
// ВАЖНО: Замените на ваш URL с Render
const API_URL = 'https://vopros-epohi-api.onrender.com'; // Ваш Render URL
// Если нет Render, используйте: 'https://ваш-логин.github.io/vopros-epohi/api'

// DOM элементы
const postsContainer = document.getElementById('postsContainer');
const refreshBtn = document.getElementById('refreshBtn');
const lastUpdateElement = document.getElementById('lastUpdate');
const debugInfoElement = document.getElementById('debugInfo');
const apiTestBtn = document.getElementById('apiTestBtn');
const heroStatsElement = document.getElementById('heroStats');
const postsStatsElement = document.getElementById('postsStats');

// Глобальные переменные
let currentPosts = [];
let lastUpdateTime = null;

// ==================== ФОРМАТИРОВАНИЕ ====================
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return 'Только что';
    if (diffMins < 60) return `${diffMins} минут назад`;
    if (diffHours < 24) return `${diffHours} часов назад`;
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return `${diffDays} дней назад`;
    
    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

// ==================== СОЗДАНИЕ КАРТОЧКИ ПОСТА ====================
function createPostCard(post) {
    const card = document.createElement('article');
    card.className = 'post-card';
    card.dataset.postId = post.id;
    
    // Обрезаем контент если нужно
    const content = post.content || 'Нет текста';
    const shortContent = content.length > 200 
        ? content.substring(0, 200) + '...' 
        : content;
    
    // Формируем HTML
    card.innerHTML = `
        <div class="post-header">
            <span class="post-number">Пост #${post.id}</span>
            <span class="post-date">${formatDate(post.date)}</span>
        </div>
        <div class="post-content">
            <h3>${post.title || 'Без заголовка'}</h3>
            <p>${shortContent}</p>
        </div>
        <div class="post-footer">
            <a href="${post.link || 'https://t.me/vopros_epohi'}" 
               target="_blank" 
               rel="noopener noreferrer"
               class="post-link">
                <i class="fab fa-telegram"></i>
                <span>Читать в Telegram</span>
            </a>
            <div class="post-stats">
                ${post.views ? `
                    <span title="Просмотры">
                        <i class="fas fa-eye"></i>
                        <span>${formatNumber(post.views)}</span>
                    </span>
                ` : ''}
                ${post.likes ? `
                    <span title="Лайки">
                        <i class="fas fa-heart"></i>
                        <span>${formatNumber(post.likes)}</span>
                    </span>
                ` : ''}
            </div>
        </div>
    `;
    
    return card;
}

// ==================== ОТОБРАЖЕНИЕ ПОСТОВ ====================
function displayPosts(posts) {
    if (!posts || posts.length === 0) {
        postsContainer.innerHTML = `
            <div class="loading">
                <i class="fas fa-inbox" style="font-size: 4rem; color: #ccc; margin-bottom: 20px;"></i>
                <h3>Пока нет постов</h3>
                <p>Проверьте настройки или подождите обновления</p>
                <button onclick="loadPosts()" class="btn btn-primary" style="margin-top: 20px;">
                    <i class="fas fa-redo"></i> Попробовать снова
                </button>
            </div>
        `;
        return;
    }
    
    // Очищаем контейнер
    postsContainer.innerHTML = '';
    
    // Добавляем посты
    posts.forEach(post => {
        const card = createPostCard(post);
        postsContainer.appendChild(card);
    });
    
    // Сохраняем посты
    currentPosts = posts;
}

// ==================== ОБНОВЛЕНИЕ СТАТИСТИКИ ====================
function updateStats(posts, apiStats) {
    const totalViews = posts.reduce((sum, post) => sum + (post.views || 0), 0);
    const totalLikes = posts.reduce((sum, post) => sum + (post.likes || 0), 0);
    const avgViews = Math.round(totalViews / posts.length) || 0;
    
    // Обновляем статистику в шапке
    heroStatsElement.innerHTML = `
        <div class="stat">
            <i class="fas fa-newspaper"></i>
            <span>${posts.length} постов</span>
        </div>
        <div class="stat">
            <i class="fas fa-eye"></i>
            <span>${formatNumber(totalViews)} просмотров</span>
        </div>
        <div class="stat">
            <i class="fas fa-heart"></i>
            <span>${formatNumber(totalLikes)} лайков</span>
        </div>
    `;
    
    // Обновляем статистику в секции постов
    postsStatsElement.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <span class="stat-value">${posts.length}</span>
                <span class="stat-label">Всего постов</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(totalViews)}</span>
                <span class="stat-label">Общие просмотры</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(totalLikes)}</span>
                <span class="stat-label">Общие лайки</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(avgViews)}</span>
                <span class="stat-label">Средний просмотр</span>
            </div>
        </div>
    `;
}

// ==================== УВЕДОМЛЕНИЯ ====================
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    
    // Удаляем старые уведомления
    const oldNotifications = container.querySelectorAll('.notification');
    if (oldNotifications.length > 3) {
        oldNotifications[0].remove();
    }
    
    // Создаем новое уведомление
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    // Иконка в зависимости от типа
    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';
    if (type === 'warning') icon = 'exclamation-triangle';
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-${icon}"></i>
            <div>${message}</div>
        </div>
    `;
    
    container.appendChild(notification);
    
    // Автоудаление через 5 секунд
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

// ==================== ЗАГРУЗКА ПОСТОВ ====================
async function loadPosts() {
    try {
        // Показываем состояние загрузки
        postsContainer.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Загружаем свежие посты...</p>
            </div>
        `;
        
        debugInfoElement.innerHTML = `<i class="fas fa-circle"></i> Загрузка...`;
        
        // Запрашиваем посты с API
        const response = await fetch(`${API_URL}/api/posts?limit=6`);
        
        if (!response.ok) {
            throw new Error(`HTTP ошибка: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            // Обновляем интерфейс
            displayPosts(data.posts);
            updateStats(data.posts, data.stats);
            
            // Обновляем время
            lastUpdateTime = new Date(data.lastUpdated);
            lastUpdateElement.innerHTML = `
                <i class="fas fa-clock"></i>
                <span>Обновлено: ${formatDate(data.lastUpdated)}</span>
            `;
            
            // Обновляем статус
            debugInfoElement.innerHTML = `
                <i class="fas fa-circle" style="color: #10b981;"></i>
                <span>Онлайн • ${data.posts.length} постов</span>
            `;
            
            showNotification(`Загружено ${data.posts.length} постов`, 'success');
            
        } else {
            throw new Error(data.error || 'Неизвестная ошибка API');
        }
        
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        
        // Показываем демо-данные при ошибке
        displayPosts(getDemoPosts());
        
        debugInfoElement.innerHTML = `
            <i class="fas fa-circle" style="color: #ef4444;"></i>
            <span>Оффлайн • Используем демо-данные</span>
        `;
        
        lastUpdateElement.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <span>Ошибка подключения: ${error.message}</span>
        `;
        
        showNotification(
            `Не удалось загрузить посты: ${error.message}. Проверьте подключение.`, 
            'error'
        );
    }
}

// ==================== ДЕМО-ДАННЫЕ ====================
function getDemoPosts() {
    return [
        {
            id: 1,
            date: new Date().toISOString(),
            title: 'Добро пожаловать в "Вопрос Эпохи"',
            content: 'Это демонстрационный пост. Реальные посты загрузятся, когда настроите API.',
            views: 1500,
            likes: 120,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 2,
            date: new Date(Date.now() - 86400000).toISOString(),
            title: 'Как работает этот сайт',
            content: 'Сайт автоматически получает посты из Telegram канала через API.',
            views: 2300,
            likes: 180,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 3,
            date: new Date(Date.now() - 172800000).toISOString(),
            title: 'Настройка бота',
            content: 'Добавьте бота @8339420167_bot в канал как администратора для работы.',
            views: 1800,
            likes: 95,
            link: 'https://t.me/vopros_epohi'
        }
    ];
}

// ==================== ТЕСТИРОВАНИЕ API ====================
async function testAPI() {
    try {
        showNotification('Проверяем подключение к API...', 'info');
        
        const response = await fetch(`${API_URL}/api/health`);
        const data = await response.json();
        
        showNotification(`
            <div style="font-weight: bold; margin-bottom: 5px;">✅ API работает</div>
            <div style="font-size: 0.9em; color: #666;">
                Статус: ${data.status}<br>
                Постов в кэше: ${data.cache.postCount}<br>
                Время работы: ${Math.floor(data.uptime)} сек
            </div>
        `, 'success');
        
    } catch (error) {
        showNotification(`
            <div style="font-weight: bold; margin-bottom: 5px;">❌ Ошибка API</div>
            <div style="font-size: 0.9em; color: #666;">
                ${error.message}<br>
                Проверьте URL: ${API_URL}
            </div>
        `, 'error');
    }
}

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
async function initialize() {
    console.log('🚀 Инициализация сайта "Вопрос Эпохи"');
    console.log(`🌐 API URL: ${API_URL}`);
    
    // Загружаем посты при старте
    await loadPosts();
    
    // Настраиваем кнопки
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Обновление...';
            await loadPosts();
            setTimeout(() => {
                refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Обновить посты';
            }, 1000);
        });
    }
    
    if (apiTestBtn) {
        apiTestBtn.addEventListener('click', testAPI);
    }
    
    // Автоматическое обновление каждые 5 минут
    setInterval(loadPosts, 300000);
    
    // Проверка онлайн/оффлайн
    window.addEventListener('online', () => {
        showNotification('Соединение восстановлено', 'success');
        loadPosts();
    });
    
    window.addEventListener('offline', () => {
        showNotification('Потеряно подключение к интернету', 'warning');
        debugInfoElement.innerHTML = `
            <i class="fas fa-circle" style="color: #f59e0b;"></i>
            <span>Нет интернета</span>
        `;
    });
    
    // Плавная прокрутка для ссылок
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });
    
    console.log('✅ Сайт инициализирован');
}

// Запуск при загрузке страницы
document.addEventListener('DOMContentLoaded', initialize);

// Экспорт для отладки
window.app = {
    loadPosts,
    testAPI,
    showNotification
};// ==================== КОНФИГУРАЦИЯ ====================
// ВАЖНО: Замените на ваш URL с Render
const API_URL = 'https://vopros-epohi-api.onrender.com'; // Ваш Render URL
// Если нет Render, используйте: 'https://ваш-логин.github.io/vopros-epohi/api'

// DOM элементы
const postsContainer = document.getElementById('postsContainer');
const refreshBtn = document.getElementById('refreshBtn');
const lastUpdateElement = document.getElementById('lastUpdate');
const debugInfoElement = document.getElementById('debugInfo');
const apiTestBtn = document.getElementById('apiTestBtn');
const heroStatsElement = document.getElementById('heroStats');
const postsStatsElement = document.getElementById('postsStats');

// Глобальные переменные
let currentPosts = [];
let lastUpdateTime = null;

// ==================== ФОРМАТИРОВАНИЕ ====================
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return 'Только что';
    if (diffMins < 60) return `${diffMins} минут назад`;
    if (diffHours < 24) return `${diffHours} часов назад`;
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return `${diffDays} дней назад`;
    
    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

// ==================== СОЗДАНИЕ КАРТОЧКИ ПОСТА ====================
function createPostCard(post) {
    const card = document.createElement('article');
    card.className = 'post-card';
    card.dataset.postId = post.id;
    
    // Обрезаем контент если нужно
    const content = post.content || 'Нет текста';
    const shortContent = content.length > 200 
        ? content.substring(0, 200) + '...' 
        : content;
    
    // Формируем HTML
    card.innerHTML = `
        <div class="post-header">
            <span class="post-number">Пост #${post.id}</span>
            <span class="post-date">${formatDate(post.date)}</span>
        </div>
        <div class="post-content">
            <h3>${post.title || 'Без заголовка'}</h3>
            <p>${shortContent}</p>
        </div>
        <div class="post-footer">
            <a href="${post.link || 'https://t.me/vopros_epohi'}" 
               target="_blank" 
               rel="noopener noreferrer"
               class="post-link">
                <i class="fab fa-telegram"></i>
                <span>Читать в Telegram</span>
            </a>
            <div class="post-stats">
                ${post.views ? `
                    <span title="Просмотры">
                        <i class="fas fa-eye"></i>
                        <span>${formatNumber(post.views)}</span>
                    </span>
                ` : ''}
                ${post.likes ? `
                    <span title="Лайки">
                        <i class="fas fa-heart"></i>
                        <span>${formatNumber(post.likes)}</span>
                    </span>
                ` : ''}
            </div>
        </div>
    `;
    
    return card;
}

// ==================== ОТОБРАЖЕНИЕ ПОСТОВ ====================
function displayPosts(posts) {
    if (!posts || posts.length === 0) {
        postsContainer.innerHTML = `
            <div class="loading">
                <i class="fas fa-inbox" style="font-size: 4rem; color: #ccc; margin-bottom: 20px;"></i>
                <h3>Пока нет постов</h3>
                <p>Проверьте настройки или подождите обновления</p>
                <button onclick="loadPosts()" class="btn btn-primary" style="margin-top: 20px;">
                    <i class="fas fa-redo"></i> Попробовать снова
                </button>
            </div>
        `;
        return;
    }
    
    // Очищаем контейнер
    postsContainer.innerHTML = '';
    
    // Добавляем посты
    posts.forEach(post => {
        const card = createPostCard(post);
        postsContainer.appendChild(card);
    });
    
    // Сохраняем посты
    currentPosts = posts;
}

// ==================== ОБНОВЛЕНИЕ СТАТИСТИКИ ====================
function updateStats(posts, apiStats) {
    const totalViews = posts.reduce((sum, post) => sum + (post.views || 0), 0);
    const totalLikes = posts.reduce((sum, post) => sum + (post.likes || 0), 0);
    const avgViews = Math.round(totalViews / posts.length) || 0;
    
    // Обновляем статистику в шапке
    heroStatsElement.innerHTML = `
        <div class="stat">
            <i class="fas fa-newspaper"></i>
            <span>${posts.length} постов</span>
        </div>
        <div class="stat">
            <i class="fas fa-eye"></i>
            <span>${formatNumber(totalViews)} просмотров</span>
        </div>
        <div class="stat">
            <i class="fas fa-heart"></i>
            <span>${formatNumber(totalLikes)} лайков</span>
        </div>
    `;
    
    // Обновляем статистику в секции постов
    postsStatsElement.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <span class="stat-value">${posts.length}</span>
                <span class="stat-label">Всего постов</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(totalViews)}</span>
                <span class="stat-label">Общие просмотры</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(totalLikes)}</span>
                <span class="stat-label">Общие лайки</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(avgViews)}</span>
                <span class="stat-label">Средний просмотр</span>
            </div>
        </div>
    `;
}

// ==================== УВЕДОМЛЕНИЯ ====================
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    
    // Удаляем старые уведомления
    const oldNotifications = container.querySelectorAll('.notification');
    if (oldNotifications.length > 3) {
        oldNotifications[0].remove();
    }
    
    // Создаем новое уведомление
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    // Иконка в зависимости от типа
    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';
    if (type === 'warning') icon = 'exclamation-triangle';
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-${icon}"></i>
            <div>${message}</div>
        </div>
    `;
    
    container.appendChild(notification);
    
    // Автоудаление через 5 секунд
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

// ==================== ЗАГРУЗКА ПОСТОВ ====================
async function loadPosts() {
    try {
        // Показываем состояние загрузки
        postsContainer.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Загружаем свежие посты...</p>
            </div>
        `;
        
        debugInfoElement.innerHTML = `<i class="fas fa-circle"></i> Загрузка...`;
        
        // Запрашиваем посты с API
        const response = await fetch(`${API_URL}/api/posts?limit=6`);
        
        if (!response.ok) {
            throw new Error(`HTTP ошибка: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            // Обновляем интерфейс
            displayPosts(data.posts);
            updateStats(data.posts, data.stats);
            
            // Обновляем время
            lastUpdateTime = new Date(data.lastUpdated);
            lastUpdateElement.innerHTML = `
                <i class="fas fa-clock"></i>
                <span>Обновлено: ${formatDate(data.lastUpdated)}</span>
            `;
            
            // Обновляем статус
            debugInfoElement.innerHTML = `
                <i class="fas fa-circle" style="color: #10b981;"></i>
                <span>Онлайн • ${data.posts.length} постов</span>
            `;
            
            showNotification(`Загружено ${data.posts.length} постов`, 'success');
            
        } else {
            throw new Error(data.error || 'Неизвестная ошибка API');
        }
        
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        
        // Показываем демо-данные при ошибке
        displayPosts(getDemoPosts());
        
        debugInfoElement.innerHTML = `
            <i class="fas fa-circle" style="color: #ef4444;"></i>
            <span>Оффлайн • Используем демо-данные</span>
        `;
        
        lastUpdateElement.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <span>Ошибка подключения: ${error.message}</span>
        `;
        
        showNotification(
            `Не удалось загрузить посты: ${error.message}. Проверьте подключение.`, 
            'error'
        );
    }
}

// ==================== ДЕМО-ДАННЫЕ ====================
function getDemoPosts() {
    return [
        {
            id: 1,
            date: new Date().toISOString(),
            title: 'Добро пожаловать в "Вопрос Эпохи"',
            content: 'Это демонстрационный пост. Реальные посты загрузятся, когда настроите API.',
            views: 1500,
            likes: 120,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 2,
            date: new Date(Date.now() - 86400000).toISOString(),
            title: 'Как работает этот сайт',
            content: 'Сайт автоматически получает посты из Telegram канала через API.',
            views: 2300,
            likes: 180,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 3,
            date: new Date(Date.now() - 172800000).toISOString(),
            title: 'Настройка бота',
            content: 'Добавьте бота @8339420167_bot в канал как администратора для работы.',
            views: 1800,
            likes: 95,
            link: 'https://t.me/vopros_epohi'
        }
    ];
}

// ==================== ТЕСТИРОВАНИЕ API ====================
async function testAPI() {
    try {
        showNotification('Проверяем подключение к API...', 'info');
        
        const response = await fetch(`${API_URL}/api/health`);
        const data = await response.json();
        
        showNotification(`
            <div style="font-weight: bold; margin-bottom: 5px;">✅ API работает</div>
            <div style="font-size: 0.9em; color: #666;">
                Статус: ${data.status}<br>
                Постов в кэше: ${data.cache.postCount}<br>
                Время работы: ${Math.floor(data.uptime)} сек
            </div>
        `, 'success');
        
    } catch (error) {
        showNotification(`
            <div style="font-weight: bold; margin-bottom: 5px;">❌ Ошибка API</div>
            <div style="font-size: 0.9em; color: #666;">
                ${error.message}<br>
                Проверьте URL: ${API_URL}
            </div>
        `, 'error');
    }
}

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
async function initialize() {
    console.log('🚀 Инициализация сайта "Вопрос Эпохи"');
    console.log(`🌐 API URL: ${API_URL}`);
    
    // Загружаем посты при старте
    await loadPosts();
    
    // Настраиваем кнопки
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Обновление...';
            await loadPosts();
            setTimeout(() => {
                refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Обновить посты';
            }, 1000);
        });
    }
    
    if (apiTestBtn) {
        apiTestBtn.addEventListener('click', testAPI);
    }
    
    // Автоматическое обновление каждые 5 минут
    setInterval(loadPosts, 300000);
    
    // Проверка онлайн/оффлайн
    window.addEventListener('online', () => {
        showNotification('Соединение восстановлено', 'success');
        loadPosts();
    });
    
    window.addEventListener('offline', () => {
        showNotification('Потеряно подключение к интернету', 'warning');
        debugInfoElement.innerHTML = `
            <i class="fas fa-circle" style="color: #f59e0b;"></i>
            <span>Нет интернета</span>
        `;
    });
    
    // Плавная прокрутка для ссылок
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });
    
    console.log('✅ Сайт инициализирован');
}

// Запуск при загрузке страницы
document.addEventListener('DOMContentLoaded', initialize);

// Экспорт для отладки
window.app = {
    loadPosts,
    testAPI,
    showNotification
};// ==================== КОНФИГУРАЦИЯ ====================
// ВАЖНО: Замените на ваш URL с Render
const API_URL = 'https://vopros-epohi-api.onrender.com'; // Ваш Render URL
// Если нет Render, используйте: 'https://ваш-логин.github.io/vopros-epohi/api'

// DOM элементы
const postsContainer = document.getElementById('postsContainer');
const refreshBtn = document.getElementById('refreshBtn');
const lastUpdateElement = document.getElementById('lastUpdate');
const debugInfoElement = document.getElementById('debugInfo');
const apiTestBtn = document.getElementById('apiTestBtn');
const heroStatsElement = document.getElementById('heroStats');
const postsStatsElement = document.getElementById('postsStats');

// Глобальные переменные
let currentPosts = [];
let lastUpdateTime = null;

// ==================== ФОРМАТИРОВАНИЕ ====================
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return 'Только что';
    if (diffMins < 60) return `${diffMins} минут назад`;
    if (diffHours < 24) return `${diffHours} часов назад`;
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return `${diffDays} дней назад`;
    
    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

// ==================== СОЗДАНИЕ КАРТОЧКИ ПОСТА ====================
function createPostCard(post) {
    const card = document.createElement('article');
    card.className = 'post-card';
    card.dataset.postId = post.id;
    
    // Обрезаем контент если нужно
    const content = post.content || 'Нет текста';
    const shortContent = content.length > 200 
        ? content.substring(0, 200) + '...' 
        : content;
    
    // Формируем HTML
    card.innerHTML = `
        <div class="post-header">
            <span class="post-number">Пост #${post.id}</span>
            <span class="post-date">${formatDate(post.date)}</span>
        </div>
        <div class="post-content">
            <h3>${post.title || 'Без заголовка'}</h3>
            <p>${shortContent}</p>
        </div>
        <div class="post-footer">
            <a href="${post.link || 'https://t.me/vopros_epohi'}" 
               target="_blank" 
               rel="noopener noreferrer"
               class="post-link">
                <i class="fab fa-telegram"></i>
                <span>Читать в Telegram</span>
            </a>
            <div class="post-stats">
                ${post.views ? `
                    <span title="Просмотры">
                        <i class="fas fa-eye"></i>
                        <span>${formatNumber(post.views)}</span>
                    </span>
                ` : ''}
                ${post.likes ? `
                    <span title="Лайки">
                        <i class="fas fa-heart"></i>
                        <span>${formatNumber(post.likes)}</span>
                    </span>
                ` : ''}
            </div>
        </div>
    `;
    
    return card;
}

// ==================== ОТОБРАЖЕНИЕ ПОСТОВ ====================
function displayPosts(posts) {
    if (!posts || posts.length === 0) {
        postsContainer.innerHTML = `
            <div class="loading">
                <i class="fas fa-inbox" style="font-size: 4rem; color: #ccc; margin-bottom: 20px;"></i>
                <h3>Пока нет постов</h3>
                <p>Проверьте настройки или подождите обновления</p>
                <button onclick="loadPosts()" class="btn btn-primary" style="margin-top: 20px;">
                    <i class="fas fa-redo"></i> Попробовать снова
                </button>
            </div>
        `;
        return;
    }
    
    // Очищаем контейнер
    postsContainer.innerHTML = '';
    
    // Добавляем посты
    posts.forEach(post => {
        const card = createPostCard(post);
        postsContainer.appendChild(card);
    });
    
    // Сохраняем посты
    currentPosts = posts;
}

// ==================== ОБНОВЛЕНИЕ СТАТИСТИКИ ====================
function updateStats(posts, apiStats) {
    const totalViews = posts.reduce((sum, post) => sum + (post.views || 0), 0);
    const totalLikes = posts.reduce((sum, post) => sum + (post.likes || 0), 0);
    const avgViews = Math.round(totalViews / posts.length) || 0;
    
    // Обновляем статистику в шапке
    heroStatsElement.innerHTML = `
        <div class="stat">
            <i class="fas fa-newspaper"></i>
            <span>${posts.length} постов</span>
        </div>
        <div class="stat">
            <i class="fas fa-eye"></i>
            <span>${formatNumber(totalViews)} просмотров</span>
        </div>
        <div class="stat">
            <i class="fas fa-heart"></i>
            <span>${formatNumber(totalLikes)} лайков</span>
        </div>
    `;
    
    // Обновляем статистику в секции постов
    postsStatsElement.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <span class="stat-value">${posts.length}</span>
                <span class="stat-label">Всего постов</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(totalViews)}</span>
                <span class="stat-label">Общие просмотры</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(totalLikes)}</span>
                <span class="stat-label">Общие лайки</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(avgViews)}</span>
                <span class="stat-label">Средний просмотр</span>
            </div>
        </div>
    `;
}

// ==================== УВЕДОМЛЕНИЯ ====================
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    
    // Удаляем старые уведомления
    const oldNotifications = container.querySelectorAll('.notification');
    if (oldNotifications.length > 3) {
        oldNotifications[0].remove();
    }
    
    // Создаем новое уведомление
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    // Иконка в зависимости от типа
    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';
    if (type === 'warning') icon = 'exclamation-triangle';
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-${icon}"></i>
            <div>${message}</div>
        </div>
    `;
    
    container.appendChild(notification);
    
    // Автоудаление через 5 секунд
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

// ==================== ЗАГРУЗКА ПОСТОВ ====================
async function loadPosts() {
    try {
        // Показываем состояние загрузки
        postsContainer.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Загружаем свежие посты...</p>
            </div>
        `;
        
        debugInfoElement.innerHTML = `<i class="fas fa-circle"></i> Загрузка...`;
        
        // Запрашиваем посты с API
        const response = await fetch(`${API_URL}/api/posts?limit=6`);
        
        if (!response.ok) {
            throw new Error(`HTTP ошибка: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            // Обновляем интерфейс
            displayPosts(data.posts);
            updateStats(data.posts, data.stats);
            
            // Обновляем время
            lastUpdateTime = new Date(data.lastUpdated);
            lastUpdateElement.innerHTML = `
                <i class="fas fa-clock"></i>
                <span>Обновлено: ${formatDate(data.lastUpdated)}</span>
            `;
            
            // Обновляем статус
            debugInfoElement.innerHTML = `
                <i class="fas fa-circle" style="color: #10b981;"></i>
                <span>Онлайн • ${data.posts.length} постов</span>
            `;
            
            showNotification(`Загружено ${data.posts.length} постов`, 'success');
            
        } else {
            throw new Error(data.error || 'Неизвестная ошибка API');
        }
        
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        
        // Показываем демо-данные при ошибке
        displayPosts(getDemoPosts());
        
        debugInfoElement.innerHTML = `
            <i class="fas fa-circle" style="color: #ef4444;"></i>
            <span>Оффлайн • Используем демо-данные</span>
        `;
        
        lastUpdateElement.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <span>Ошибка подключения: ${error.message}</span>
        `;
        
        showNotification(
            `Не удалось загрузить посты: ${error.message}. Проверьте подключение.`, 
            'error'
        );
    }
}

// ==================== ДЕМО-ДАННЫЕ ====================
function getDemoPosts() {
    return [
        {
            id: 1,
            date: new Date().toISOString(),
            title: 'Добро пожаловать в "Вопрос Эпохи"',
            content: 'Это демонстрационный пост. Реальные посты загрузятся, когда настроите API.',
            views: 1500,
            likes: 120,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 2,
            date: new Date(Date.now() - 86400000).toISOString(),
            title: 'Как работает этот сайт',
            content: 'Сайт автоматически получает посты из Telegram канала через API.',
            views: 2300,
            likes: 180,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 3,
            date: new Date(Date.now() - 172800000).toISOString(),
            title: 'Настройка бота',
            content: 'Добавьте бота @8339420167_bot в канал как администратора для работы.',
            views: 1800,
            likes: 95,
            link: 'https://t.me/vopros_epohi'
        }
    ];
}

// ==================== ТЕСТИРОВАНИЕ API ====================
async function testAPI() {
    try {
        showNotification('Проверяем подключение к API...', 'info');
        
        const response = await fetch(`${API_URL}/api/health`);
        const data = await response.json();
        
        showNotification(`
            <div style="font-weight: bold; margin-bottom: 5px;">✅ API работает</div>
            <div style="font-size: 0.9em; color: #666;">
                Статус: ${data.status}<br>
                Постов в кэше: ${data.cache.postCount}<br>
                Время работы: ${Math.floor(data.uptime)} сек
            </div>
        `, 'success');
        
    } catch (error) {
        showNotification(`
            <div style="font-weight: bold; margin-bottom: 5px;">❌ Ошибка API</div>
            <div style="font-size: 0.9em; color: #666;">
                ${error.message}<br>
                Проверьте URL: ${API_URL}
            </div>
        `, 'error');
    }
}

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
async function initialize() {
    console.log('🚀 Инициализация сайта "Вопрос Эпохи"');
    console.log(`🌐 API URL: ${API_URL}`);
    
    // Загружаем посты при старте
    await loadPosts();
    
    // Настраиваем кнопки
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Обновление...';
            await loadPosts();
            setTimeout(() => {
                refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Обновить посты';
            }, 1000);
        });
    }
    
    if (apiTestBtn) {
        apiTestBtn.addEventListener('click', testAPI);
    }
    
    // Автоматическое обновление каждые 5 минут
    setInterval(loadPosts, 300000);
    
    // Проверка онлайн/оффлайн
    window.addEventListener('online', () => {
        showNotification('Соединение восстановлено', 'success');
        loadPosts();
    });
    
    window.addEventListener('offline', () => {
        showNotification('Потеряно подключение к интернету', 'warning');
        debugInfoElement.innerHTML = `
            <i class="fas fa-circle" style="color: #f59e0b;"></i>
            <span>Нет интернета</span>
        `;
    });
    
    // Плавная прокрутка для ссылок
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });
    
    console.log('✅ Сайт инициализирован');
}

// Запуск при загрузке страницы
document.addEventListener('DOMContentLoaded', initialize);

// Экспорт для отладки
window.app = {
    loadPosts,
    testAPI,
    showNotification
};// ==================== КОНФИГУРАЦИЯ ====================
// ВАЖНО: Замените на ваш URL с Render
const API_URL = 'https://vopros-epohi-api.onrender.com'; // Ваш Render URL
// Если нет Render, используйте: 'https://ваш-логин.github.io/vopros-epohi/api'

// DOM элементы
const postsContainer = document.getElementById('postsContainer');
const refreshBtn = document.getElementById('refreshBtn');
const lastUpdateElement = document.getElementById('lastUpdate');
const debugInfoElement = document.getElementById('debugInfo');
const apiTestBtn = document.getElementById('apiTestBtn');
const heroStatsElement = document.getElementById('heroStats');
const postsStatsElement = document.getElementById('postsStats');

// Глобальные переменные
let currentPosts = [];
let lastUpdateTime = null;

// ==================== ФОРМАТИРОВАНИЕ ====================
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return 'Только что';
    if (diffMins < 60) return `${diffMins} минут назад`;
    if (diffHours < 24) return `${diffHours} часов назад`;
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return `${diffDays} дней назад`;
    
    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

// ==================== СОЗДАНИЕ КАРТОЧКИ ПОСТА ====================
function createPostCard(post) {
    const card = document.createElement('article');
    card.className = 'post-card';
    card.dataset.postId = post.id;
    
    // Обрезаем контент если нужно
    const content = post.content || 'Нет текста';
    const shortContent = content.length > 200 
        ? content.substring(0, 200) + '...' 
        : content;
    
    // Формируем HTML
    card.innerHTML = `
        <div class="post-header">
            <span class="post-number">Пост #${post.id}</span>
            <span class="post-date">${formatDate(post.date)}</span>
        </div>
        <div class="post-content">
            <h3>${post.title || 'Без заголовка'}</h3>
            <p>${shortContent}</p>
        </div>
        <div class="post-footer">
            <a href="${post.link || 'https://t.me/vopros_epohi'}" 
               target="_blank" 
               rel="noopener noreferrer"
               class="post-link">
                <i class="fab fa-telegram"></i>
                <span>Читать в Telegram</span>
            </a>
            <div class="post-stats">
                ${post.views ? `
                    <span title="Просмотры">
                        <i class="fas fa-eye"></i>
                        <span>${formatNumber(post.views)}</span>
                    </span>
                ` : ''}
                ${post.likes ? `
                    <span title="Лайки">
                        <i class="fas fa-heart"></i>
                        <span>${formatNumber(post.likes)}</span>
                    </span>
                ` : ''}
            </div>
        </div>
    `;
    
    return card;
}

// ==================== ОТОБРАЖЕНИЕ ПОСТОВ ====================
function displayPosts(posts) {
    if (!posts || posts.length === 0) {
        postsContainer.innerHTML = `
            <div class="loading">
                <i class="fas fa-inbox" style="font-size: 4rem; color: #ccc; margin-bottom: 20px;"></i>
                <h3>Пока нет постов</h3>
                <p>Проверьте настройки или подождите обновления</p>
                <button onclick="loadPosts()" class="btn btn-primary" style="margin-top: 20px;">
                    <i class="fas fa-redo"></i> Попробовать снова
                </button>
            </div>
        `;
        return;
    }
    
    // Очищаем контейнер
    postsContainer.innerHTML = '';
    
    // Добавляем посты
    posts.forEach(post => {
        const card = createPostCard(post);
        postsContainer.appendChild(card);
    });
    
    // Сохраняем посты
    currentPosts = posts;
}

// ==================== ОБНОВЛЕНИЕ СТАТИСТИКИ ====================
function updateStats(posts, apiStats) {
    const totalViews = posts.reduce((sum, post) => sum + (post.views || 0), 0);
    const totalLikes = posts.reduce((sum, post) => sum + (post.likes || 0), 0);
    const avgViews = Math.round(totalViews / posts.length) || 0;
    
    // Обновляем статистику в шапке
    heroStatsElement.innerHTML = `
        <div class="stat">
            <i class="fas fa-newspaper"></i>
            <span>${posts.length} постов</span>
        </div>
        <div class="stat">
            <i class="fas fa-eye"></i>
            <span>${formatNumber(totalViews)} просмотров</span>
        </div>
        <div class="stat">
            <i class="fas fa-heart"></i>
            <span>${formatNumber(totalLikes)} лайков</span>
        </div>
    `;
    
    // Обновляем статистику в секции постов
    postsStatsElement.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <span class="stat-value">${posts.length}</span>
                <span class="stat-label">Всего постов</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(totalViews)}</span>
                <span class="stat-label">Общие просмотры</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(totalLikes)}</span>
                <span class="stat-label">Общие лайки</span>
            </div>
            <div class="stat-card">
                <span class="stat-value">${formatNumber(avgViews)}</span>
                <span class="stat-label">Средний просмотр</span>
            </div>
        </div>
    `;
}

// ==================== УВЕДОМЛЕНИЯ ====================
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    
    // Удаляем старые уведомления
    const oldNotifications = container.querySelectorAll('.notification');
    if (oldNotifications.length > 3) {
        oldNotifications[0].remove();
    }
    
    // Создаем новое уведомление
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    // Иконка в зависимости от типа
    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';
    if (type === 'warning') icon = 'exclamation-triangle';
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-${icon}"></i>
            <div>${message}</div>
        </div>
    `;
    
    container.appendChild(notification);
    
    // Автоудаление через 5 секунд
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

// ==================== ЗАГРУЗКА ПОСТОВ ====================
async function loadPosts() {
    try {
        // Показываем состояние загрузки
        postsContainer.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Загружаем свежие посты...</p>
            </div>
        `;
        
        debugInfoElement.innerHTML = `<i class="fas fa-circle"></i> Загрузка...`;
        
        // Запрашиваем посты с API
        const response = await fetch(`${API_URL}/api/posts?limit=6`);
        
        if (!response.ok) {
            throw new Error(`HTTP ошибка: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            // Обновляем интерфейс
            displayPosts(data.posts);
            updateStats(data.posts, data.stats);
            
            // Обновляем время
            lastUpdateTime = new Date(data.lastUpdated);
            lastUpdateElement.innerHTML = `
                <i class="fas fa-clock"></i>
                <span>Обновлено: ${formatDate(data.lastUpdated)}</span>
            `;
            
            // Обновляем статус
            debugInfoElement.innerHTML = `
                <i class="fas fa-circle" style="color: #10b981;"></i>
                <span>Онлайн • ${data.posts.length} постов</span>
            `;
            
            showNotification(`Загружено ${data.posts.length} постов`, 'success');
            
        } else {
            throw new Error(data.error || 'Неизвестная ошибка API');
        }
        
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        
        // Показываем демо-данные при ошибке
        displayPosts(getDemoPosts());
        
        debugInfoElement.innerHTML = `
            <i class="fas fa-circle" style="color: #ef4444;"></i>
            <span>Оффлайн • Используем демо-данные</span>
        `;
        
        lastUpdateElement.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <span>Ошибка подключения: ${error.message}</span>
        `;
        
        showNotification(
            `Не удалось загрузить посты: ${error.message}. Проверьте подключение.`, 
            'error'
        );
    }
}

// ==================== ДЕМО-ДАННЫЕ ====================
function getDemoPosts() {
    return [
        {
            id: 1,
            date: new Date().toISOString(),
            title: 'Добро пожаловать в "Вопрос Эпохи"',
            content: 'Это демонстрационный пост. Реальные посты загрузятся, когда настроите API.',
            views: 1500,
            likes: 120,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 2,
            date: new Date(Date.now() - 86400000).toISOString(),
            title: 'Как работает этот сайт',
            content: 'Сайт автоматически получает посты из Telegram канала через API.',
            views: 2300,
            likes: 180,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 3,
            date: new Date(Date.now() - 172800000).toISOString(),
            title: 'Настройка бота',
            content: 'Добавьте бота @8339420167_bot в канал как администратора для работы.',
            views: 1800,
            likes: 95,
            link: 'https://t.me/vopros_epohi'
        }
    ];
}

// ==================== ТЕСТИРОВАНИЕ API ====================
async function testAPI() {
    try {
        showNotification('Проверяем подключение к API...', 'info');
        
        const response = await fetch(`${API_URL}/api/health`);
        const data = await response.json();
        
        showNotification(`
            <div style="font-weight: bold; margin-bottom: 5px;">✅ API работает</div>
            <div style="font-size: 0.9em; color: #666;">
                Статус: ${data.status}<br>
                Постов в кэше: ${data.cache.postCount}<br>
                Время работы: ${Math.floor(data.uptime)} сек
            </div>
        `, 'success');
        
    } catch (error) {
        showNotification(`
            <div style="font-weight: bold; margin-bottom: 5px;">❌ Ошибка API</div>
            <div style="font-size: 0.9em; color: #666;">
                ${error.message}<br>
                Проверьте URL: ${API_URL}
            </div>
        `, 'error');
    }
}

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
async function initialize() {
    console.log('🚀 Инициализация сайта "Вопрос Эпохи"');
    console.log(`🌐 API URL: ${API_URL}`);
    
    // Загружаем посты при старте
    await loadPosts();
    
    // Настраиваем кнопки
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Обновление...';
            await loadPosts();
            setTimeout(() => {
                refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Обновить посты';
            }, 1000);
        });
    }
    
    if (apiTestBtn) {
        apiTestBtn.addEventListener('click', testAPI);
    }
    
    // Автоматическое обновление каждые 5 минут
    setInterval(loadPosts, 300000);
    
    // Проверка онлайн/оффлайн
    window.addEventListener('online', () => {
        showNotification('Соединение восстановлено', 'success');
        loadPosts();
    });
    
    window.addEventListener('offline', () => {
        showNotification('Потеряно подключение к интернету', 'warning');
        debugInfoElement.innerHTML = `
            <i class="fas fa-circle" style="color: #f59e0b;"></i>
            <span>Нет интернета</span>
        `;
    });
    
    // Плавная прокрутка для ссылок
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });
    
    console.log('✅ Сайт инициализирован');
}

// Запуск при загрузке страницы
document.addEventListener('DOMContentLoaded', initialize);

// Экспорт для отладки
window.app = {
    loadPosts,
    testAPI,
    showNotification
};// JavaScript Document