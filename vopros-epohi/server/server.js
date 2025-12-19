const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Ваш токен бота
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '8339420167:AAFHxwLdPGl-hgLwU4Q--nbNLc5tGXp4-ew';
const CHANNEL_ID = process.env.TELEGRAM_CHANNEL_ID || '@vopros_epohi';

// Настройка CORS для GitHub Pages
app.use(cors({
    origin: ['https://ваш-логин.github.io', 'http://localhost:3000'],
    credentials: true
}));

app.use(express.json());

// Кэш постов
let postsCache = {
    data: [],
    lastUpdated: null,
    totalViews: 0,
    totalLikes: 0
};

// ==================== ФУНКЦИИ ====================

// Получение постов через Telegram API
async function getTelegramPosts(limit = 10) {
    try {
        console.log('🔍 Запрашиваем посты из канала...');
        
        // Для публичного канала используем парсинг
        if (CHANNEL_ID.startsWith('@')) {
            return await parsePublicChannel(limit);
        }
        
        // Для приватного канала используем Bot API
        return await getFromBotAPI(limit);
        
    } catch (error) {
        console.error('❌ Ошибка:', error.message);
        return getDemoPosts();
    }
}

// Парсинг публичного канала
async function parsePublicChannel(limit) {
    const channelName = CHANNEL_ID.replace('@', '');
    const url = `https://t.me/s/${channelName}`;
    
    console.log(`🌐 Парсим: ${url}`);
    
    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });
        
        const html = response.data;
        const posts = [];
        
        // Ищем сообщения в HTML
        const messageRegex = /<div class="tgme_widget_message[^>]*>([\s\S]*?)<\/div><\/div><\/div>/g;
        let match;
        let count = 0;
        
        while ((match = messageRegex.exec(html)) !== null && count < limit) {
            const messageHtml = match[0];
            
            // Извлекаем текст
            const textMatch = messageHtml.match(/<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/);
            if (!textMatch) continue;
            
            const text = textMatch[1].replace(/<[^>]*>/g, '').trim();
            if (!text) continue;
            
            // Извлекаем дату
            const dateMatch = messageHtml.match(/datetime="([^"]*)"/);
            const date = dateMatch ? dateMatch[1] : new Date().toISOString();
            
            // Извлекаем просмотры
            const viewsMatch = messageHtml.match(/class="tgme_widget_message_views">([^<]*)</);
            const views = viewsMatch ? parseInt(viewsMatch[1].replace(/\s+/g, '')) || 0 : 0;
            
            // Извлекаем ссылку
            const linkMatch = messageHtml.match(/href="(https:\/\/t\.me\/[^"]*)"/);
            
            posts.push({
                id: count + 1,
                date: date,
                title: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
                content: text.substring(0, 500) + (text.length > 500 ? '...' : ''),
                views: views,
                likes: Math.floor(views * 0.1),
                link: linkMatch ? linkMatch[1] : `https://t.me/${channelName}/${count + 1}`
            });
            
            count++;
        }
        
        console.log(`✅ Найдено ${posts.length} постов`);
        return posts;
        
    } catch (error) {
        console.error('❌ Ошибка парсинга:', error.message);
        return getDemoPosts();
    }
}

// Получение через Bot API
async function getFromBotAPI(limit) {
    try {
        const response = await axios.get(
            `https://api.telegram.org/bot${BOT_TOKEN}/getChatHistory`,
            {
                params: {
                    chat_id: CHANNEL_ID,
                    limit: limit
                }
            }
        );
        
        if (response.data.ok && response.data.result) {
            return response.data.result
                .filter(msg => msg.text || msg.caption)
                .map((msg, index) => ({
                    id: msg.message_id,
                    date: new Date(msg.date * 1000).toISOString(),
                    title: (msg.text || msg.caption || '').substring(0, 100),
                    content: (msg.text || msg.caption || '').substring(0, 500),
                    views: msg.views || 0,
                    likes: 0,
                    link: `https://t.me/c/${CHANNEL_ID.toString().replace('-100', '')}/${msg.message_id}`
                }));
        }
        
        return getDemoPosts();
        
    } catch (error) {
        console.error('❌ Bot API error:', error.message);
        return getDemoPosts();
    }
}

// Демо-посты
function getDemoPosts() {
    return [
        {
            id: 1,
            date: new Date().toISOString(),
            title: 'Добро пожаловать в "Вопрос Эпохи"',
            content: 'Это демонстрационный пост. Реальные посты загрузятся, когда бот получит доступ к каналу.',
            views: 1250,
            likes: 89,
            link: 'https://t.me/vopros_epohi'
        },
        {
            id: 2,
            date: new Date(Date.now() - 86400000).toISOString(),
            title: 'Как работает этот сайт',
            content: 'Сайт автоматически получает посты из Telegram канала и отображает их здесь.',
            views: 980,
            likes: 45,
            link: 'https://t.me/vopros_epohi'
        }
    ];
}

// Обновление кэша
async function updateCache() {
    console.log('🔄 Обновление кэша...');
    const posts = await getTelegramPosts(10);
    
    postsCache = {
        data: posts,
        lastUpdated: new Date(),
        totalViews: posts.reduce((sum, post) => sum + (post.views || 0), 0),
        totalLikes: posts.reduce((sum, post) => sum + (post.likes || 0), 0)
    };
    
    console.log(`✅ Кэш обновлен: ${posts.length} постов`);
    return postsCache;
}

// ==================== API РОУТЫ ====================

// Главный маршрут
app.get('/', (req, res) => {
    res.json({
        service: 'Telegram Channel API',
        version: '1.0.0',
        channel: CHANNEL_ID,
        endpoints: {
            posts: '/api/posts',
            stats: '/api/stats',
            health: '/api/health'
        }
    });
});

// Получить посты
app.get('/api/posts', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        
        // Обновляем кэш если старый
        if (!postsCache.lastUpdated || 
            (Date.now() - new Date(postsCache.lastUpdated).getTime() > 300000)) {
            await updateCache();
        }
        
        const posts = postsCache.data.slice(0, limit);
        
        res.json({
            success: true,
            count: posts.length,
            total: postsCache.data.length,
            lastUpdated: postsCache.lastUpdated,
            stats: {
                totalViews: postsCache.totalViews,
                totalLikes: postsCache.totalLikes
            },
            posts: posts
        });
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Статистика
app.get('/api/stats', async (req, res) => {
    try {
        if (!postsCache.lastUpdated) {
            await updateCache();
        }
        
        res.json({
            success: true,
            stats: {
                channel: CHANNEL_ID,
                totalPosts: postsCache.data.length,
                totalViews: postsCache.totalViews,
                totalLikes: postsCache.totalLikes,
                lastUpdated: postsCache.lastUpdated
            }
        });
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Проверка здоровья
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cache: {
            hasData: postsCache.data.length > 0,
            lastUpdated: postsCache.lastUpdated,
            postCount: postsCache.data.length
        }
    });
});

// Обновить вручную
app.post('/api/refresh', async (req, res) => {
    try {
        const cache = await updateCache();
        res.json({
            success: true,
            message: 'Кэш обновлен',
            postsCount: cache.data.length,
            lastUpdated: cache.lastUpdated
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ==================== ЗАПУСК СЕРВЕРА ====================

async function startServer() {
    try {
        // Первоначальное обновление кэша
        await updateCache();
        
        // Автообновление каждые 5 минут
        setInterval(updateCache, 300000);
        
        app.listen(PORT, () => {
            console.log(`
🚀 СЕРВЕР ЗАПУЩЕН!
📍 Порт: ${PORT}
📍 Канал: ${CHANNEL_ID}
📍 API: http://localhost:${PORT}/api/posts
📍 Демо: http://localhost:${PORT}/
            `);
            
            // Информация для настройки
            console.log(`
📋 ИНСТРУКЦИЯ:
1. Добавьте бота в канал @vopros_epohi
2. Дайте права администратора
3. Настройте фронтенд: docs/script.js
            `);
        });
        
    } catch (error) {
        console.error('❌ Ошибка запуска:', error);
        process.exit(1);
    }
}

startServer();// JavaScript Document