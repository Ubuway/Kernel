// Kernel Browser - Powered by Ubuway
// ПОЛНАЯ ВЕРСИЯ С BLINK И СНЕЖИНКАМИ

const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
const isElectron = window.isElectron || false;
const blinkAPI = window.blinkAPI;

const browserState = {
    tabs: [],
    currentTabId: null,
    tabCounter: 0,
    searchEngine: "bing",
    blinkTabs: new Map(),
    settings: {
        snowflakes: false
    }
};

const searchEngines = {
    bing: "https://www.bing.com/search?q=",
    duckduckgo: "https://duckduckgo.com/?q=",
    google: "https://www.google.com/search?q=",
    yandex: "https://yandex.ru/search/?text="
};

const quickLinks = [
    { name: "YouTube", url: "https://www.youtube.com", icon: "fab fa-youtube", color: "#FF0000" },
    { name: "Bing", url: "https://bing.com", icon: "fab fa-microsoft", color: "#008373" },
    { name: "Google", url: "https://google.com", icon: "fab fa-google", color: "#4285F4" },
    { name: "VK", url: "https://vk.com", icon: "fab fa-vk", color: "#0077FF" },
    { name: "GitHub", url: "https://github.com", icon: "fab fa-github", color: "#181717" },
    { name: "Яндекс", url: "https://yandex.ru", icon: "fab fa-yandex", color: "#FF0000" },
    { name: "Discord", url: "https://discord.com", icon: "fab fa-discord", color: "#5865F2" },
    { name: "Twitch", url: "https://twitch.tv", icon: "fab fa-twitch", color: "#9146FF" },
    { name: "Reddit", url: "https://reddit.com", icon: "fab fa-reddit", color: "#FF4500" },
    { name: "Twitter", url: "https://twitter.com", icon: "fab fa-twitter", color: "#1DA1F2" },
    { name: "Facebook", url: "https://facebook.com", icon: "fab fa-facebook", color: "#1877F2" },
    { name: "Instagram", url: "https://instagram.com", icon: "fab fa-instagram", color: "#E4405F" }
];

// Инициализация
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Kernel Browser запускается...');
    console.log('Режим:', isElectron ? 'Electron + Blink' : 'Веб-версия');
    
    // Загрузка экрана
    const loadingScreen = document.getElementById('loadingScreen');
    const browserContainer = document.getElementById('browserContainer');
    
    // Загружаем настройки
    loadSettings();
    
    // Настройка событий
    setupEventListeners();
    
    if (isElectron && blinkAPI) {
        setupBlinkEvents();
    }
    
    // Создаем первую вкладку с задержкой
    setTimeout(() => {
        createNewTab();
        
        // Скрываем экран загрузки
        if (loadingScreen) {
            loadingScreen.style.opacity = '0';
            setTimeout(() => {
                loadingScreen.style.display = 'none';
                if (browserContainer) {
                    browserContainer.style.display = 'flex';
                }
                updateStatus('Браузер готов к работе');
            }, 500);
        }
    }, 1500);
});

function loadSettings() {
    // Поисковая система
    const savedEngine = localStorage.getItem('kernel-search-engine');
    if (savedEngine && searchEngines[savedEngine]) {
        browserState.searchEngine = savedEngine;
        const select = document.getElementById('searchEngineSelect');
        if (select) select.value = savedEngine;
    }
    
    // Снежинки
    const savedSnowflakes = localStorage.getItem('kernel-snowflakes');
    browserState.settings.snowflakes = savedSnowflakes === 'true';
    
    // Обновляем кнопку снежинок
    updateSnowflakeButton();
}

function setupEventListeners() {
    const urlInput = document.getElementById('urlInput');
    
    if (urlInput) {
        urlInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                navigateCurrentTab(this.value);
            }
        });
        
        urlInput.addEventListener('focus', function() {
            this.select();
        });
        
        setTimeout(() => {
            urlInput.focus();
        }, 2000);
    }
    
    // Горячие клавиши
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + T - новая вкладка
        if ((e.ctrlKey || e.metaKey) && e.key === 't') {
            e.preventDefault();
            createNewTab();
        }
        // Ctrl/Cmd + W - закрыть вкладку
        if ((e.ctrlKey || e.metaKey) && e.key === 'w') {
            e.preventDefault();
            closeCurrentTab();
        }
        // Ctrl/Cmd + Tab - следующая вкладка
        if ((e.ctrlKey || e.metaKey) && e.key === 'Tab') {
            e.preventDefault();
            switchToNextTab();
        }
        // Ctrl/Cmd + Shift + Tab - предыдущая вкладка
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Tab') {
            e.preventDefault();
            switchToPrevTab();
        }
        // F5 или Ctrl/Cmd + R - обновить
        if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key === 'r')) {
            e.preventDefault();
            reloadCurrentTab();
        }
        // Alt + ← - назад
        if (e.altKey && e.key === 'ArrowLeft') {
            e.preventDefault();
            goBack();
        }
        // Alt + → - вперед
        if (e.altKey && e.key === 'ArrowRight') {
            e.preventDefault();
            goForward();
        }
        // Alt + Home - домашняя страница
        if (e.altKey && e.key === 'Home') {
            e.preventDefault();
            goHome();
        }
        // Esc - остановить загрузку
        if (e.key === 'Escape') {
            if (isElectron && blinkAPI && browserState.currentTabId) {
                blinkAPI.stop(browserState.currentTabId);
            }
        }
    });
    
    // Контекстное меню для вкладок
    document.addEventListener('contextmenu', function(e) {
        const tabElement = e.target.closest('.tab');
        if (tabElement) {
            e.preventDefault();
            const tabId = parseInt(tabElement.dataset.tabId);
            showTabContextMenu(tabId, e.clientX, e.clientY);
        }
    });
}

function setupBlinkEvents() {
    if (!blinkAPI) return;
    
    // События загрузки
    blinkAPI.onBlinkLoading((data) => {
        const { tabId, loading } = data;
        const tab = browserState.tabs.find(t => t.id === tabId);
        if (tab) {
            tab.isLoading = loading;
            
            if (loading) {
                updateTabTitle(tabId, 'Загрузка...');
                updateStatus('Загрузка...');
            } else {
                blinkAPI.getTabInfo(tabId).then(info => {
                    if (info) {
                        tab.title = info.title || getDomain(tab.url);
                        tab.url = info.url || tab.url;
                        tab.canGoBack = info.canGoBack;
                        tab.canGoForward = info.canGoForward;
                        
                        updateTabTitle(tabId, tab.title);
                        if (browserState.currentTabId === tabId) {
                            updatePageTitle(tab.title);
                            updateUrlBar(tab.url);
                            updateNavButtons();
                            updateStatus('Загружено: ' + getDomain(tab.url));
                        }
                    }
                });
            }
        }
    });
    
    // Обновление заголовка
    blinkAPI.onBlinkTitle((data) => {
        const { tabId, title } = data;
        const tab = browserState.tabs.find(t => t.id === tabId);
        if (tab) {
            tab.title = title || getDomain(tab.url);
            updateTabTitle(tabId, tab.title);
            
            if (browserState.currentTabId === tabId) {
                updatePageTitle(tab.title);
            }
        }
    });
    
    // Навигация
    blinkAPI.onBlinkNavigate((data) => {
        const { tabId, url } = data;
        const tab = browserState.tabs.find(t => t.id === tabId);
        if (tab) {
            tab.url = url;
            
            if (browserState.currentTabId === tabId) {
                updateUrlBar(url);
                updateStatus('Навигация: ' + getDomain(url));
            }
        }
    });
    
    // Ховер ссылок
    blinkAPI.onBlinkHover((data) => {
        const { tabId, url } = data;
        if (browserState.currentTabId === tabId && url) {
            updateStatus(url);
        }
    });
    
    // Ошибки
    blinkAPI.onBlinkError((data) => {
        const { tabId, errorCode, errorDescription } = data;
        console.error('Blink ошибка:', errorCode, errorDescription);
        
        if (browserState.currentTabId === tabId) {
            updateStatus('Ошибка загрузки: ' + errorDescription);
        }
        
        showErrorPage(tabId, errorDescription);
    });
    
    // Информация о вкладке
    blinkAPI.onBlinkTabInfo((data) => {
        const { tabId, info } = data;
        const tab = browserState.tabs.find(t => t.id === tabId);
        if (tab && info) {
            tab.canGoBack = info.canGoBack;
            tab.canGoForward = info.canGoForward;
            tab.isLoading = info.isLoading;
            tab.title = info.title || tab.title;
            tab.url = info.url || tab.url;
            
            if (browserState.currentTabId === tabId) {
                updateNavButtons();
            }
        }
    });
    
    // Стартовая страница
    blinkAPI.onShowStartPage((tabId) => {
        showStartPage(tabId);
    });
    
    // Переключение вкладок
    blinkAPI.onSwitchToTab((tabId) => {
        switchToTab(tabId);
    });
    
    // Новые окна
    blinkAPI.onBlinkNewWindow((data) => {
        const { tabId, url } = data;
        const newTabId = createNewTab(url);
        switchToTab(newTabId);
    });
    
    // Другие события
    blinkAPI.onNewTab(() => {
        createNewTab();
    });
    
    blinkAPI.onOpenSettings(() => {
        openSettings();
    });
    
    blinkAPI.onThemeChanged((theme) => {
        applyTheme(theme);
    });
    
    blinkAPI.onSnowflakesToggled((enabled) => {
        browserState.settings.snowflakes = enabled;
        localStorage.setItem('kernel-snowflakes', enabled);
        updateSnowflakeButton();
        
        if (enabled) {
            window.startSnowflakes?.();
        } else {
            window.stopSnowflakes?.();
        }
    });
}

// Функции управления снежинками (доступны из PWA скрипта)
window.toggleSnowflakes = function() {
    if (isElectron && blinkAPI) {
        const newState = !browserState.settings.snowflakes;
        blinkAPI.toggleSnowflakes(newState);
    } else {
        // Для веб-версии
        browserState.settings.snowflakes = !browserState.settings.snowflakes;
        localStorage.setItem('kernel-snowflakes', browserState.settings.snowflakes);
        
        if (browserState.settings.snowflakes) {
            window.startSnowflakes?.();
        } else {
            window.stopSnowflakes?.();
        }
        
        updateSnowflakeButton();
        updateStatus(browserState.settings.snowflakes ? '❄️ Снежинки включены' : '❄️ Снежинки выключены');
    }
};

function updateSnowflakeButton() {
    const indicator = document.querySelector('.snow-indicator');
    const snowStatus = document.getElementById('snowStatus');
    const snowToggle = document.getElementById('snowToggle');
    
    if (indicator) {
        indicator.style.display = browserState.settings.snowflakes ? 'block' : 'none';
    }
    
    if (snowStatus) {
        snowStatus.style.display = browserState.settings.snowflakes ? 'inline' : 'none';
    }
    
    if (snowToggle) {
        snowToggle.style.color = browserState.settings.snowflakes ? '#00ff88' : '#a0a0ff';
    }
}

// ОСНОВНЫЕ ФУНКЦИИ БРАУЗЕРА

function createNewTab(url = '', title = 'Новая вкладка') {
    browserState.tabCounter++;
    const tabId = browserState.tabCounter;
    
    const newTab = {
        id: tabId,
        title: title,
        url: url,
        isLoading: false,
        isStartPage: !url,
        canGoBack: false,
        canGoForward: false,
        favicon: 'default'
    };
    
    browserState.tabs.push(newTab);
    
    if (browserState.currentTabId === null) {
        browserState.currentTabId = tabId;
    }
    
    createTabElement(tabId, title);
    
    if (isElectron && blinkAPI) {
        // Создаем Blink вкладку
        blinkAPI.createTab(tabId, url).then((result) => {
            if (result.success) {
                browserState.blinkTabs.set(tabId, { created: true });
                
                if (!url) {
                    showStartPage(tabId);
                }
                
                switchToTab(tabId);
                updateStatus('✅ Новая вкладка создана');
            }
        });
    } else {
        // Веб-версия
        createWebTabContent(tabId);
        if (url) {
            navigateInTab(tabId, url);
        }
        switchToTab(tabId);
        updateStatus('✅ Новая вкладка создана');
    }
    
    return tabId;
}

function createTabElement(tabId, title) {
    const tabsContainer = document.getElementById('tabsContainer');
    if (!tabsContainer) return;
    
    const tabElement = document.createElement('div');
    tabElement.className = 'tab';
    tabElement.dataset.tabId = tabId;
    tabElement.innerHTML = `
        <span class="tab-favicon">
            <i class="fas fa-globe"></i>
        </span>
        <span class="tab-title">${title}</span>
        <button class="tab-close" onclick="closeTab(${tabId})" title="Закрыть вкладку">×</button>
    `;
    
    tabElement.addEventListener('click', function(e) {
        if (!e.target.classList.contains('tab-close')) {
            switchToTab(tabId);
        }
    });
    
    // Drag & Drop для вкладок
    tabElement.setAttribute('draggable', 'true');
    tabElement.addEventListener('dragstart', handleDragStart);
    tabElement.addEventListener('dragover', handleDragOver);
    tabElement.addEventListener('drop', handleDrop);
    tabElement.addEventListener('dragend', handleDragEnd);
    
    tabsContainer.appendChild(tabElement);
    return tabElement;
}

function createWebTabContent(tabId) {
    // Для веб-версии создаем iframe
    const contentContainer = document.getElementById('contentContainer');
    
    const tabContent = document.createElement('div');
    tabContent.className = 'tab-content';
    tabContent.id = `tabContent-${tabId}`;
    tabContent.style.display = 'none';
    
    const startPage = document.createElement('div');
    startPage.className = 'start-page';
    startPage.id = `startPage-${tabId}`;
    startPage.innerHTML = getStartPageHTML(tabId);
    
    const browserFrame = document.createElement('iframe');
    browserFrame.className = 'browser-frame';
    browserFrame.id = `browserFrame-${tabId}`;
    browserFrame.style.display = 'none';
    browserFrame.sandbox = "allow-same-origin allow-scripts allow-popups allow-forms";
    browserFrame.referrerpolicy = "no-referrer";
    browserFrame.allow = "fullscreen";
    
    browserFrame.addEventListener('load', () => onWebFrameLoad(tabId));
    browserFrame.addEventListener('error', () => onWebFrameError(tabId));
    
    tabContent.appendChild(startPage);
    tabContent.appendChild(browserFrame);
    contentContainer.appendChild(tabContent);
    
    // Заполняем быстрые ссылки
    setTimeout(() => {
        const quickLinksContainer = document.getElementById(`quickLinks-${tabId}`);
        if (quickLinksContainer) {
            quickLinksContainer.innerHTML = '';
            quickLinks.forEach(link => {
                const linkElement = document.createElement('div');
                linkElement.className = 'link';
                linkElement.innerHTML = `
                    <i class="${link.icon}" style="color: ${link.color};"></i>
                    <span>${link.name}</span>
                `;
                
                linkElement.addEventListener('click', () => {
                    navigateInTab(tabId, link.url);
                });
                
                quickLinksContainer.appendChild(linkElement);
            });
        }
    }, 100);
}

function getStartPageHTML(tabId) {
    return `
        <div class="start-page-content">
            <h1><i class="fas fa-bolt"></i> Kernel Browser</h1>
            <p class="powered-by">Powered by Ubuway</p>
            
            <div class="welcome-message">
                <p>Добро пожаловать в самый быстрый браузер!</p>
                <p>Начните с поиска или выберите быструю ссылку</p>
            </div>
            
            <div class="search-container">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" 
                           placeholder="Введите адрес или поисковый запрос..." 
                           id="searchInput-${tabId}"
                           autocomplete="off">
                    <button onclick="searchInTab(${tabId})" class="search-button">
                        <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
                <div class="search-hints">
                    <span>Нажмите Enter для поиска</span>
                    <span>•</span>
                    <span>Ctrl+T для новой вкладки</span>
                </div>
            </div>
            
            <div class="quick-links">
                <div class="quick-links-header">
                    <h3><i class="fas fa-rocket"></i> Быстрые ссылки</h3>
                    <button class="add-link-btn" title="Добавить ссылку">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                <div class="links-grid" id="quickLinks-${tabId}"></div>
            </div>
            
            <div class="stats">
                <div class="stat-item">
                    <i class="fas fa-bolt"></i>
                    <span>Скорость: Максимальная</span>
                </div>
                <div class="stat-item">
                    <i class="fas fa-shield-alt"></i>
                    <span>Защита: Включена</span>
                </div>
                <div class="stat-item">
                    <i class="fas fa-snowflake"></i>
                    <span>Снежинки: ${browserState.settings.snowflakes ? 'Включены' : 'Выключены'}</span>
                </div>
            </div>
        </div>
    `;
}

function showStartPage(tabId) {
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (tab) {
        tab.isStartPage = true;
        tab.url = '';
        tab.title = 'Новая вкладка';
        
        updateTabTitle(tabId, tab.title);
        updateFavicon(tabId, 'default');
        
        if (browserState.currentTabId === tabId) {
            updateUrlBar('');
            updatePageTitle('Kernel Browser');
            updateStatus('🏠 Домашняя страница');
        }
    }
}

function switchToTab(tabId) {
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    const prevTabId = browserState.currentTabId;
    browserState.currentTabId = tabId;
    
    // Обновляем UI вкладок
    document.querySelectorAll('.tab').forEach(t => {
        t.classList.remove('active');
        if (parseInt(t.dataset.tabId) === tabId) {
            t.classList.add('active');
        }
    });
    
    if (isElectron && blinkAPI) {
        // Переключаем Blink вкладку
        blinkAPI.switchTab(tabId).then(() => {
            // Обновляем информацию о текущей вкладке
            blinkAPI.getTabInfo(tabId).then(info => {
                if (info) {
                    tab.canGoBack = info.canGoBack;
                    tab.canGoForward = info.canGoForward;
                    tab.isLoading = info.isLoading;
                    tab.title = info.title || tab.title;
                    tab.url = info.url || tab.url;
                    
                    updateUrlBar(tab.url);
                    updatePageTitle(tab.title);
                    updateNavButtons();
                    updateStatus(`↔️ Переключено на: ${tab.title}`);
                }
            });
        });
    } else {
        // Веб-версия
        document.querySelectorAll('.tab-content').forEach(c => {
            c.style.display = 'none';
            if (c.id === `tabContent-${tabId}`) {
                c.style.display = 'block';
            }
        });
        
        updateUrlBar(tab.url);
        updatePageTitle(tab.title);
        updateNavButtons();
        updateStatus(`↔️ Переключено на: ${tab.title}`);
    }
}

function switchToNextTab() {
    const tabs = browserState.tabs;
    if (tabs.length <= 1) return;
    
    const currentIndex = tabs.findIndex(t => t.id === browserState.currentTabId);
    const nextIndex = (currentIndex + 1) % tabs.length;
    
    switchToTab(tabs[nextIndex].id);
}

function switchToPrevTab() {
    const tabs = browserState.tabs;
    if (tabs.length <= 1) return;
    
    const currentIndex = tabs.findIndex(t => t.id === browserState.currentTabId);
    const prevIndex = currentIndex > 0 ? currentIndex - 1 : tabs.length - 1;
    
    switchToTab(tabs[prevIndex].id);
}

function closeTab(tabId) {
    if (browserState.tabs.length <= 1) {
        showNotification('Нельзя закрыть последнюю вкладку', 'warning');
        return;
    }
    
    const tabIndex = browserState.tabs.findIndex(t => t.id === tabId);
    if (tabIndex === -1) return;
    
    const tab = browserState.tabs[tabIndex];
    const tabTitle = tab.title;
    
    if (isElectron && blinkAPI) {
        blinkAPI.closeTab(tabId);
    } else {
        // Веб-версия
        const tabContent = document.getElementById(`tabContent-${tabId}`);
        if (tabContent) tabContent.remove();
    }
    
    browserState.tabs.splice(tabIndex, 1);
    browserState.blinkTabs.delete(tabId);
    
    // Удаляем из DOM
    const tabElement = document.querySelector(`.tab[data-tab-id="${tabId}"]`);
    if (tabElement) tabElement.remove();
    
    // Переключаемся на другую вкладку
    if (browserState.currentTabId === tabId) {
        const newTabId = tabIndex > 0 ? browserState.tabs[tabIndex - 1].id : browserState.tabs[0].id;
        switchToTab(newTabId);
    }
    
    updateStatus(`🗑️ Вкладка закрыта: ${tabTitle}`);
    showNotification(`Вкладка "${tabTitle}" закрыта`, 'info');
}

function closeCurrentTab() {
    if (browserState.currentTabId) {
        closeTab(browserState.currentTabId);
    }
}

function navigateCurrentTab(input) {
    if (!browserState.currentTabId) return;
    navigateInTab(browserState.currentTabId, input);
}

function navigateInTab(tabId, input) {
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    const url = parseInput(input);
    
    tab.url = url;
    tab.isStartPage = false;
    tab.isLoading = true;
    
    updateTabTitle(tabId, 'Загрузка...');
    updateFavicon(tabId, 'loading');
    updateUrlBar(url);
    updateStatus('⏳ Загрузка: ' + getDomain(url));
    
    if (isElectron && blinkAPI) {
        blinkAPI.navigateTab(tabId, url).then(result => {
            if (!result.success) {
                updateStatus('❌ Ошибка: ' + (result.error || 'Неизвестная ошибка'));
                showErrorPage(tabId, result.error || 'Неизвестная ошибка');
            }
        });
    } else {
        loadUrlInWebTab(tabId, url);
    }
}

function parseInput(input) {
    if (!input || input.trim() === '') return '';
    
    input = input.trim();
    
    // Специальные команды
    if (input === 'about:blank' || input === 'about:home') return '';
    if (input === 'about:settings') { openSettings(); return ''; }
    if (input === 'about:snowflakes') { toggleSnowflakes(); return ''; }
    if (input === 'about:history') { openHistory(); return ''; }
    if (input === 'about:bookmarks') { openBookmarks(); return ''; }
    
    // Проверяем, является ли URL
    if (isValidUrl(input)) {
        if (!input.startsWith('http://') && !input.startsWith('https://')) {
            return 'https://' + input;
        }
        return input;
    }
    
    // Если не URL, ищем в поисковой системе
    return searchEngines[browserState.searchEngine] + encodeURIComponent(input);
}

function isValidUrl(string) {
    if (string.includes(' ')) return false;
    
    try {
        new URL(string);
        return true;
    } catch {
        // Проверяем доменное имя
        const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z]{2,})+$/;
        return domainRegex.test(string);
    }
}

function loadUrlInWebTab(tabId, url) {
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    const startPage = document.getElementById(`startPage-${tabId}`);
    const browserFrame = document.getElementById(`browserFrame-${tabId}`);
    
    if (!startPage || !browserFrame) return;
    
    if (!url || url === '') {
        startPage.style.display = 'flex';
        browserFrame.style.display = 'none';
        browserFrame.src = 'about:blank';
        tab.isStartPage = true;
        updateTabTitle(tabId, 'Новая вкладка');
        updateFavicon(tabId, 'default');
        return;
    }
    
    startPage.style.display = 'none';
    browserFrame.style.display = 'block';
    
    try {
        browserFrame.src = url;
    } catch (error) {
        console.error('Ошибка загрузки URL:', error);
        showErrorPage(tabId, error.message);
        updateStatus('❌ Ошибка загрузки');
    }
}

function onWebFrameLoad(tabId) {
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    tab.isLoading = false;
    
    try {
        const browserFrame = document.getElementById(`browserFrame-${tabId}`);
        if (!browserFrame.contentDocument) return;
        
        const title = browserFrame.contentDocument.title || getDomain(tab.url);
        tab.title = title || 'Без названия';
        
        // Пытаемся получить фавикон
        const favicon = browserFrame.contentDocument.querySelector('link[rel*="icon"]');
        if (favicon) {
            updateFavicon(tabId, favicon.href);
        } else {
            updateFavicon(tabId, 'default');
        }
        
        updateTabTitle(tabId, title);
        updatePageTitle(title);
        updateStatus('✅ Загружено: ' + getDomain(tab.url));
        
    } catch (error) {
        const domain = getDomain(tab.url);
        tab.title = domain;
        updateTabTitle(tabId, domain);
        updatePageTitle(domain);
        updateFavicon(tabId, 'default');
        updateStatus('✅ Загружено: ' + domain);
    }
    
    updateNavButtons();
}

function onWebFrameError(tabId) {
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    tab.isLoading = false;
    showErrorPage(tabId, 'Не удалось загрузить страницу');
    updateStatus('❌ Ошибка загрузки');
}

function showErrorPage(tabId, error) {
    const errorHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {
                    font-family: 'Segoe UI', system-ui, sans-serif;
                    padding: 40px;
                    text-align: center;
                    background: linear-gradient(135deg, #0a0a1a, #1a1a2e);
                    color: white;
                    margin: 0;
                    height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .error-box {
                    background: rgba(255, 255, 255, 0.05);
                    padding: 40px;
                    border-radius: 20px;
                    border: 2px solid rgba(255, 68, 68, 0.3);
                    max-width: 600px;
                    backdrop-filter: blur(20px);
                    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
                }
                h2 { 
                    color: #ff4444; 
                    margin-bottom: 20px;
                    font-size: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 15px;
                }
                .error-icon {
                    font-size: 40px;
                    animation: pulse 2s infinite;
                }
                @keyframes pulse {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.1); }
                }
                .error-message {
                    background: rgba(255, 68, 68, 0.1);
                    padding: 20px;
                    border-radius: 10px;
                    margin: 20px 0;
                    font-size: 18px;
                    border-left: 4px solid #ff4444;
                }
                .actions {
                    display: flex;
                    gap: 15px;
                    justify-content: center;
                    flex-wrap: wrap;
                    margin-top: 30px;
                }
                .btn {
                    padding: 15px 30px;
                    border-radius: 10px;
                    text-decoration: none;
                    border: none;
                    cursor: pointer;
                    font-size: 16px;
                    font-weight: bold;
                    transition: all 0.3s;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 160px;
                    justify-content: center;
                }
                .btn-primary {
                    background: linear-gradient(135deg, #0066ff, #00ccff);
                    color: white;
                }
                .btn-primary:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 10px 25px rgba(0, 102, 255, 0.4);
                }
                .btn-secondary {
                    background: rgba(255, 255, 255, 0.1);
                    color: #a0a0ff;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }
                .btn-secondary:hover {
                    background: rgba(255, 255, 255, 0.15);
                }
                .url-display {
                    background: rgba(255, 255, 255, 0.05);
                    padding: 15px;
                    border-radius: 10px;
                    margin: 15px 0;
                    font-family: monospace;
                    word-break: break-all;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
                .suggestions {
                    margin-top: 30px;
                    text-align: left;
                }
                .suggestion {
                    background: rgba(255, 255, 255, 0.05);
                    padding: 15px;
                    margin: 10px 0;
                    border-radius: 10px;
                    border-left: 4px solid #00ccff;
                    cursor: pointer;
                    transition: all 0.3s;
                }
                .suggestion:hover {
                    background: rgba(255, 255, 255, 0.1);
                    transform: translateX(10px);
                }
                .suggestion i {
                    color: #00ccff;
                    margin-right: 10px;
                }
            </style>
        </head>
        <body>
            <div class="error-box">
                <h2>
                    <span class="error-icon">⚠️</span>
                    Ошибка загрузки
                </h2>
                
                <div class="error-message">
                    ${error}
                </div>
                
                <div class="url-display" id="errorUrl"></div>
                
                <div class="suggestions">
                    <h3><i class="fas fa-lightbulb"></i> Возможные решения:</h3>
                    <div class="suggestion" onclick="window.location.reload()">
                        <i class="fas fa-redo"></i>
                        <strong>Обновить страницу</strong>
                        <p>Попробуйте перезагрузить страницу</p>
                    </div>
                    <div class="suggestion" onclick="window.history.back()">
                        <i class="fas fa-arrow-left"></i>
                        <strong>Вернуться назад</strong>
                        <p>Перейти на предыдущую страницу</p>
                    </div>
                    <div class="suggestion" onclick="window.location.href='https://www.google.com'">
                        <i class="fas fa-home"></i>
                        <strong>Перейти на Google</strong>
                        <p>Начать новый поиск</p>
                    </div>
                </div>
                
                <div class="actions">
                    <button class="btn btn-primary" onclick="window.location.reload()">
                        <i class="fas fa-redo"></i>
                        Попробовать снова
                    </button>
                    <button class="btn btn-secondary" onclick="window.history.back()">
                        <i class="fas fa-arrow-left"></i>
                        Назад
                    </button>
                    <button class="btn btn-secondary" onclick="window.location.href='/'">
                        <i class="fas fa-home"></i>
                        Домой
                    </button>
                </div>
            </div>
            
            <script>
                // Отображаем URL ошибки
                document.getElementById('errorUrl').textContent = window.location.href;
            </script>
        </body>
        </html>
    `;
    
    if (isElectron && blinkAPI) {
        blinkAPI.navigateTab(tabId, `data:text/html;charset=utf-8,${encodeURIComponent(errorHTML)}`);
    } else {
        const browserFrame = document.getElementById(`browserFrame-${tabId}`);
        if (browserFrame) {
            browserFrame.srcdoc = errorHTML;
        }
    }
}

function getDomain(url) {
    try {
        if (!url) return '';
        const urlObj = new URL(url.startsWith('http') ? url : 'https://' + url);
        let domain = urlObj.hostname.replace('www.', '');
        
        // Сокращаем длинные домены
        if (domain.length > 30) {
            domain = domain.substring(0, 27) + '...';
        }
        
        return domain;
    } catch {
        return url || '';
    }
}

function searchInTab(tabId) {
    const searchInput = document.getElementById(`searchInput-${tabId}`);
    if (!searchInput) return;
    
    const query = searchInput.value.trim();
    if (!query) return;
    
    navigateInTab(tabId, query);
}

function searchCurrent() {
    const urlInput = document.getElementById('urlInput');
    if (!urlInput) return;
    
    navigateCurrentTab(urlInput.value);
}

function goBack() {
    const tabId = browserState.currentTabId;
    if (!tabId) return;
    
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    if (isElectron && blinkAPI) {
        blinkAPI.goBack(tabId).then((success) => {
            if (success) {
                updateStatus('↩️ Назад');
                setTimeout(() => updateNavButtonsForTab(tabId), 100);
            }
        });
    } else {
        // Веб-версия
        const browserFrame = document.getElementById(`browserFrame-${tabId}`);
        if (browserFrame && browserFrame.contentWindow) {
            browserFrame.contentWindow.history.back();
            updateStatus('↩️ Назад');
            setTimeout(() => updateNavButtons(), 100);
        }
    }
}

function goForward() {
    const tabId = browserState.currentTabId;
    if (!tabId) return;
    
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    if (isElectron && blinkAPI) {
        blinkAPI.goForward(tabId).then((success) => {
            if (success) {
                updateStatus('↪️ Вперед');
                setTimeout(() => updateNavButtonsForTab(tabId), 100);
            }
        });
    } else {
        // Веб-версия
        const browserFrame = document.getElementById(`browserFrame-${tabId}`);
        if (browserFrame && browserFrame.contentWindow) {
            browserFrame.contentWindow.history.forward();
            updateStatus('↪️ Вперед');
            setTimeout(() => updateNavButtons(), 100);
        }
    }
}

async function updateNavButtonsForTab(tabId) {
    if (isElectron && blinkAPI) {
        const info = await blinkAPI.getTabInfo(tabId);
        if (info) {
            const backBtn = document.getElementById('backBtn');
            const forwardBtn = document.getElementById('forwardBtn');
            
            if (backBtn) backBtn.disabled = !info.canGoBack;
            if (forwardBtn) forwardBtn.disabled = !info.canGoForward;
            
            const tab = browserState.tabs.find(t => t.id === tabId);
            if (tab) {
                tab.canGoBack = info.canGoBack;
                tab.canGoForward = info.canGoForward;
            }
        }
    }
}

function updateNavButtons() {
    const tabId = browserState.currentTabId;
    if (!tabId) return;
    
    updateNavButtonsForTab(tabId);
}

function reload() {
    const tabId = browserState.currentTabId;
    if (!tabId) return;
    
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (tab) {
        tab.isLoading = true;
        updateTabTitle(tabId, 'Загрузка...');
        updateFavicon(tabId, 'loading');
    }
    
    if (isElectron && blinkAPI) {
        blinkAPI.reload(tabId);
    } else {
        const browserFrame = document.getElementById(`browserFrame-${tabId}`);
        if (browserFrame) {
            browserFrame.src = browserFrame.src;
        }
    }
    
    updateStatus('🔄 Обновление...');
}

function reloadCurrentTab() {
    reload();
}

function goHome() {
    const tab = browserState.tabs.find(t => t.id === browserState.currentTabId);
    if (!tab) return;
    
    navigateInTab(tab.id, '');
    updateStatus('🏠 Домашняя страница');
}

function updateTabTitle(tabId, title) {
    const tabElement = document.querySelector(`.tab[data-tab-id="${tabId}"] .tab-title`);
    if (tabElement) {
        const shortTitle = title.length > 25 ? title.substring(0, 22) + '...' : title;
        tabElement.textContent = shortTitle;
        tabElement.title = title; // Полное название при наведении
    }
    
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (tab) {
        tab.title = title;
    }
}

function updateFavicon(tabId, icon) {
    const tabElement = document.querySelector(`.tab[data-tab-id="${tabId}"] .tab-favicon`);
    if (!tabElement) return;
    
    let iconClass = 'fas fa-globe';
    
    if (icon === 'loading') {
        iconClass = 'fas fa-spinner fa-spin';
    } else if (icon === 'default') {
        iconClass = 'fas fa-globe';
    } else if (icon.startsWith('http')) {
        // Для реальных фавиконов нужна дополнительная логика
        iconClass = 'fas fa-globe';
    }
    
    tabElement.innerHTML = `<i class="${iconClass}"></i>`;
}

function updateUrlBar(url) {
    const urlInput = document.getElementById('urlInput');
    if (urlInput) {
        urlInput.value = url || '';
        
        // Выделяем домен для удобства
        setTimeout(() => {
            if (url && url.includes('://')) {
                try {
                    const urlObj = new URL(url);
                    const protocolLength = urlObj.protocol.length + 2; // ://
                    const hostnameLength = urlObj.hostname.length;
                    
                    urlInput.setSelectionRange(protocolLength, protocolLength + hostnameLength);
                } catch (e) {
                    // Игнорируем ошибки
                }
            }
        }, 10);
    }
}

function updatePageTitle(title) {
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = title || 'Kernel Browser';
    }
    
    // Обновляем заголовок страницы
    document.title = title ? `${title} - Kernel Browser` : 'Kernel Browser';
}

function updateStatus(message) {
    const statusText = document.getElementById('statusText');
    if (statusText) {
        statusText.textContent = message;
        
        if (message !== 'Готов' && message !== 'Браузер готов') {
            setTimeout(() => {
                if (statusText.textContent === message) {
                    statusText.textContent = 'Готов';
                }
            }, 5000);
        }
    }
}

function changeSearchEngine(engine) {
    if (searchEngines[engine]) {
        browserState.searchEngine = engine;
        localStorage.setItem('kernel-search-engine', engine);
        updateStatus(`🔍 Поисковик изменен на: ${engine}`);
        
        // Показываем уведомление
        showNotification(`Поисковая система изменена на ${engine}`, 'success');
    }
}

// Вспомогательные функции

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">×</button>
    `;
    
    // Стили для уведомления
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? 'rgba(0, 255, 136, 0.1)' : type === 'warning' ? 'rgba(255, 193, 7, 0.1)' : 'rgba(0, 102, 255, 0.1)'};
        border: 1px solid ${type === 'success' ? '#00ff88' : type === 'warning' ? '#ffc107' : '#0066ff'};
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        backdrop-filter: blur(10px);
        z-index: 10000;
        display: flex;
        align-items: center;
        gap: 15px;
        min-width: 300px;
        max-width: 400px;
        animation: slideIn 0.3s ease-out;
        box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    `;
    
    document.body.appendChild(notification);
    
    // Автоматическое удаление
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }
    }, 5000);
}

// Drag & Drop для вкладок
let draggedTab = null;

function handleDragStart(e) {
    draggedTab = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
    this.style.opacity = '0.5';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const afterElement = getDragAfterElement(this.parentNode, e.clientX);
    const tabsContainer = document.getElementById('tabsContainer');
    
    if (afterElement == null) {
        tabsContainer.appendChild(draggedTab);
    } else {
        tabsContainer.insertBefore(draggedTab, afterElement);
    }
}

function handleDrop(e) {
    e.preventDefault();
    if (draggedTab !== this) {
        // Обновляем порядок вкладок в browserState.tabs
        updateTabsOrder();
    }
}

function handleDragEnd() {
    this.style.opacity = '1';
    draggedTab = null;
}

function getDragAfterElement(container, x) {
    const draggableElements = [...container.querySelectorAll('.tab:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = x - box.left - box.width / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function updateTabsOrder() {
    const tabsContainer = document.getElementById('tabsContainer');
    const tabElements = tabsContainer.querySelectorAll('.tab');
    
    const newOrder = [];
    tabElements.forEach(tabElement => {
        const tabId = parseInt(tabElement.dataset.tabId);
        const tab = browserState.tabs.find(t => t.id === tabId);
        if (tab) newOrder.push(tab);
    });
    
    browserState.tabs = newOrder;
}

function showTabContextMenu(tabId, x, y) {
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        background: rgba(26, 26, 46, 0.95);
        backdrop-filter: blur(20px);
        border: 1px solid rgba(0, 102, 255, 0.3);
        border-radius: 10px;
        padding: 10px 0;
        min-width: 200px;
        z-index: 10000;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    `;
    
    const tab = browserState.tabs.find(t => t.id === tabId);
    const isCurrentTab = browserState.currentTabId === tabId;
    
    menu.innerHTML = `
        <div class="context-menu-item" onclick="switchToTab(${tabId}); this.closest('.context-menu').remove()">
            <i class="fas fa-eye${isCurrentTab ? '-slash' : ''}"></i>
            ${isCurrentTab ? 'Скрыть' : 'Переключиться'}
        </div>
        <div class="context-menu-item" onclick="createNewTab('${tab?.url || ''}'); this.closest('.context-menu').remove()">
            <i class="fas fa-external-link-alt"></i>
            Открыть в новой вкладке
        </div>
        <div class="context-menu-separator"></div>
        <div class="context-menu-item" onclick="reloadTab(${tabId}); this.closest('.context-menu').remove()">
            <i class="fas fa-redo"></i>
            Перезагрузить
        </div>
        <div class="context-menu-item" onclick="duplicateTab(${tabId}); this.closest('.context-menu').remove()">
            <i class="fas fa-copy"></i>
            Дублировать
        </div>
        <div class="context-menu-separator"></div>
        <div class="context-menu-item" onclick="closeOtherTabs(${tabId}); this.closest('.context-menu').remove()">
            <i class="fas fa-times-circle"></i>
            Закрыть другие вкладки
        </div>
        <div class="context-menu-item" onclick="closeTabsToRight(${tabId}); this.closest('.context-menu').remove()">
            <i class="fas fa-arrow-right"></i>
            Закрыть вкладки справа
        </div>
        <div class="context-menu-item context-menu-item-danger" onclick="closeTab(${tabId}); this.closest('.context-menu').remove()">
            <i class="fas fa-trash"></i>
            Закрыть вкладку
        </div>
    `;
    
    // Стили для элементов меню
    const style = document.createElement('style');
    style.textContent = `
        .context-menu-item {
            padding: 12px 20px;
            color: #a0a0ff;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 14px;
        }
        .context-menu-item:hover {
            background: rgba(0, 102, 255, 0.1);
            color: #00ccff;
        }
        .context-menu-item-danger {
            color: #ff4444;
        }
        .context-menu-item-danger:hover {
            background: rgba(255, 68, 68, 0.1);
            color: #ff6666;
        }
        .context-menu-separator {
            height: 1px;
            background: rgba(255, 255, 255, 0.1);
            margin: 5px 0;
        }
    `;
    
    document.head.appendChild(style);
    document.body.appendChild(menu);
    
    // Закрытие меню при клике вне его
    setTimeout(() => {
        const closeMenu = (e) => {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
                style.remove();
            }
        };
        document.addEventListener('click', closeMenu);
    }, 10);
}

// Дополнительные функции для контекстного меню
function reloadTab(tabId) {
    if (isElectron && blinkAPI) {
        blinkAPI.reload(tabId);
    } else {
        const browserFrame = document.getElementById(`browserFrame-${tabId}`);
        if (browserFrame) {
            browserFrame.src = browserFrame.src;
        }
    }
    updateStatus('🔄 Перезагрузка вкладки');
}

function duplicateTab(tabId) {
    const tab = browserState.tabs.find(t => t.id === tabId);
    if (tab) {
        createNewTab(tab.url);
    }
}

function closeOtherTabs(tabId) {
    const tabsToClose = browserState.tabs.filter(t => t.id !== tabId);
    tabsToClose.forEach(tab => {
        closeTab(tab.id);
    });
}

function closeTabsToRight(tabId) {
    const tabIndex = browserState.tabs.findIndex(t => t.id === tabId);
    if (tabIndex === -1) return;
    
    const tabsToClose = browserState.tabs.slice(tabIndex + 1);
    tabsToClose.forEach(tab => {
        closeTab(tab.id);
    });
}

function openSettings() {
    showNotification('Открытие настроек...', 'info');
    // Здесь будет логика открытия настроек
}

function openHistory() {
    showNotification('Открытие истории...', 'info');
    // Здесь будет логика открытия истории
}

function openBookmarks() {
    showNotification('Открытие закладок...', 'info');
    // Здесь будет логика открытия закладок
}

function applyTheme(themeName) {
    const themes = {
        gamer: {
            primary: '#FF1B6B',
            secondary: '#45CAFF',
            accent: '#00FF88',
            background: '#0a0a1a',
            text: '#ffffff'
        },
        dark: {
            primary: '#0066ff',
            secondary: '#1a1a2e',
            accent: '#00ccff',
            background: '#0a0a1a',
            text: '#ffffff'
        },
        light: {
            primary: '#0066ff',
            secondary: '#f0f0f0',
            accent: '#00aaff',
            background: '#ffffff',
            text: '#000000'
        },
        office: {
            primary: '#0066ff',
            secondary: '#1a1a2e',
            accent: '#00ccff',
            background: '#ffffff',
            text: '#000000'
        },
        home: {
            primary: '#4CAF50',
            secondary: '#2E7D32',
            accent: '#8BC34A',
            background: '#f5f5f5',
            text: '#333333'
        }
    };
    
    const theme = themes[themeName] || themes.gamer;
    
    // Применяем тему к CSS переменным
    document.documentElement.style.setProperty('--primary-color', theme.primary);
    document.documentElement.style.setProperty('--secondary-color', theme.secondary);
    document.documentElement.style.setProperty('--accent-color', theme.accent);
    document.documentElement.style.setProperty('--background-color', theme.background);
    document.documentElement.style.setProperty('--text-color', theme.text);
    
    updateStatus(`🎨 Тема изменена: ${themeName}`);
    showNotification(`Тема изменена на "${themeName}"`, 'success');
}

// Функции управления окном
function minimize() {
    if (isElectron && blinkAPI) {
        blinkAPI.minimizeWindow();
    } else {
        updateStatus('⬇️ Минимизировано (веб-версия)');
    }
}

function maximize() {
    if (isElectron && blinkAPI) {
        blinkAPI.maximizeWindow();
    } else {
        if (document.fullscreenElement) {
            document.exitFullscreen();
            updateStatus('⛶ Выход из полноэкранного режима');
        } else {
            document.documentElement.requestFullscreen();
            updateStatus('⛶ Полноэкранный режим');
        }
    }
}

function closeApp() {
    if (isElectron && blinkAPI) {
        blinkAPI.closeWindow();
    } else {
        if (confirm('Закрыть Kernel Browser?')) {
            document.body.innerHTML = `
                <div style="
                    display: flex; 
                    flex-direction: column;
                    justify-content: center; 
                    align-items: center; 
                    height: 100vh; 
                    background: linear-gradient(135deg, #0a0a1a, #1a1a2e); 
                    color: white;
                    gap: 30px;
                    text-align: center;
                    padding: 40px;
                ">
                    <h1 style="color: #00ccff; font-size: 48px;">
                        <i class="fas fa-bolt"></i> Kernel Browser
                    </h1>
                    <div style="font-size: 20px; opacity: 0.8;">
                        <p>Браузер закрыт</p>
                        <p>Обновите страницу чтобы перезапустить</p>
                    </div>
                    <div style="
                        display: flex;
                        gap: 20px;
                        margin-top: 20px;
                    ">
                        <button onclick="window.location.reload()" style="
                            background: linear-gradient(135deg, #0066ff, #00ccff);
                            border: none;
                            color: white;
                            padding: 15px 30px;
                            border-radius: 10px;
                            font-size: 18px;
                            cursor: pointer;
                            transition: transform 0.3s;
                        " onmouseover="this.style.transform='scale(1.05)'" 
                         onmouseout="this.style.transform='scale(1)'">
                            <i class="fas fa-redo"></i> Перезапустить
                        </button>
                    </div>
                </div>
            `;
        }
    }
}

// Добавляем CSS переменные для тем
const style = document.createElement('style');
style.textContent = `
    :root {
        --primary-color: #0066ff;
        --secondary-color: #1a1a2e;
        --accent-color: #00ccff;
        --background-color: #0a0a1a;
        --text-color: #ffffff;
    }
    
    .top-bar {
        background: var(--secondary-color);
    }
    
    .tabs-bar {
        background: var(--secondary-color);
    }
    
    .nav-bar {
        background: var(--secondary-color);
    }
    
    .status-bar {
        background: var(--secondary-color);
    }
    
    .tab.active {
        background: rgba(var(--primary-color-rgb), 0.15);
        border-color: var(--primary-color);
    }
    
    .nav-btn:hover:not(:disabled) {
        background: rgba(var(--primary-color-rgb), 0.2);
        border-color: var(--primary-color);
    }
    
    .logo {
        color: var(--accent-color);
    }
`;
document.head.appendChild(style);

// Инициализация при загрузке
setTimeout(() => {
    // Применяем сохраненную тему если есть
    const savedTheme = localStorage.getItem('kernel-theme');
    if (savedTheme) {
        applyTheme(savedTheme);
    }
    
    // Обновляем снежинки
    if (browserState.settings.snowflakes) {
        updateSnowflakeButton();
        setTimeout(() => {
            if (window.startSnowflakes) {
                window.startSnowflakes();
            }
        }, 3000);
    }
}, 1000);