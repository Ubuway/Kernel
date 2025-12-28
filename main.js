const { app, BrowserWindow, BrowserView, ipcMain, session, Menu, Tray } = require('electron');
const path = require('path');
const Store = require('electron-store');

const store = new Store({
  defaults: {
    settings: {
      theme: 'gamer',
      searchEngine: 'google',
      homepage: 'about:home',
      adblock: true,
      hardwareAcceleration: true,
      autoUpdate: true,
      startup: true,
      snowflakes: false
    },
    themes: {
      office: {
        name: 'Офисная',
        colors: {
          primary: '#0066ff',
          secondary: '#1a1a2e',
          accent: '#00ccff',
          background: '#ffffff',
          text: '#000000'
        }
      },
      home: {
        name: 'Домашняя',
        colors: {
          primary: '#4CAF50',
          secondary: '#2E7D32',
          accent: '#8BC34A',
          background: '#f5f5f5',
          text: '#333333'
        }
      },
      gamer: {
        name: 'Геймерская',
        colors: {
          primary: '#FF1B6B',
          secondary: '#45CAFF',
          accent: '#00FF88',
          background: '#0a0a1a',
          text: '#ffffff'
        }
      },
      dark: {
        name: 'Темная',
        colors: {
          primary: '#0066ff',
          secondary: '#1a1a2e',
          accent: '#00ccff',
          background: '#0a0a1a',
          text: '#ffffff'
        }
      },
      light: {
        name: 'Светлая',
        colors: {
          primary: '#0066ff',
          secondary: '#f0f0f0',
          accent: '#00aaff',
          background: '#ffffff',
          text: '#000000'
        }
      }
    },
    quickLinks: [
      { name: 'YouTube', url: 'https://youtube.com', icon: 'youtube', category: 'entertainment' },
      { name: 'Twitch', url: 'https://twitch.tv', icon: 'twitch', category: 'gaming' },
      { name: 'Discord', url: 'https://discord.com', icon: 'discord', category: 'social' },
      { name: 'Steam', url: 'https://store.steampowered.com', icon: 'steam', category: 'gaming' },
      { name: 'GitHub', url: 'https://github.com', icon: 'github', category: 'development' },
      { name: 'Google Drive', url: 'https://drive.google.com', icon: 'drive', category: 'office' },
      { name: 'Gmail', url: 'https://gmail.com', icon: 'gmail', category: 'office' },
      { name: 'Spotify', url: 'https://spotify.com', icon: 'spotify', category: 'entertainment' }
    ],
    bookmarks: [],
    history: []
  }
});

let mainWindow = null;
let tray = null;
let browserViews = new Map();
let currentTabId = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    show: false,
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets/icons/icon.png'),
    backgroundColor: '#0a0a1a',
    title: 'Kernel Browser - Powered by Ubuway'
  });

  mainWindow.loadFile('index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    if (process.env.NODE_ENV === 'development') {
      mainWindow.webContents.openDevTools();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Изменение размера окна
  mainWindow.on('resize', () => {
    if (currentTabId && browserViews.has(currentTabId)) {
      const view = browserViews.get(currentTabId);
      view.setBounds(getContentBounds());
    }
  });

  mainWindow.on('move', () => {
    if (currentTabId && browserViews.has(currentTabId)) {
      const view = browserViews.get(currentTabId);
      view.setBounds(getContentBounds());
    }
  });

  return mainWindow;
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets/icons/icon.png');
  tray = new Tray(iconPath);
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Открыть Kernel', click: () => mainWindow.show() },
    { type: 'separator' },
    { label: 'Новая вкладка', accelerator: 'Ctrl+T', click: () => sendToRenderer('new-tab') },
    { label: 'Новое окно', click: createWindow },
    { type: 'separator' },
    { label: 'Настройки', click: () => sendToRenderer('open-settings') },
    { 
      label: 'Снежинки', 
      type: 'checkbox',
      checked: store.get('settings.snowflakes'),
      click: (item) => {
        store.set('settings.snowflakes', item.checked);
        sendToRenderer('toggle-snowflakes', item.checked);
      }
    },
    { type: 'separator' },
    { label: 'Выход', role: 'quit' }
  ]);

  tray.setToolTip('Kernel Browser');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
    }
  });
}

function sendToRenderer(channel, data) {
  if (mainWindow) {
    mainWindow.webContents.send(channel, data);
  }
}

// Создание BrowserView (Blink движок)
function createBrowserView(tabId, url = '') {
  if (!mainWindow) return null;
  
  // Удаляем старый BrowserView если есть
  if (browserViews.has(tabId)) {
    const oldView = browserViews.get(tabId);
    mainWindow.removeBrowserView(oldView);
    
    try {
      oldView.webContents.destroy();
    } catch (e) {
      console.log('Ошибка уничтожения WebContents:', e);
    }
  }
  
  // Создаем новый BrowserView с настройками Blink
  const view = new BrowserView({
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      enableRemoteModule: false,
      scrollBounce: true,
      plugins: true,
      enablePreferredSizeMode: true
    }
  });
  
  mainWindow.addBrowserView(view);
  
  // Настраиваем размер и позицию
  const bounds = getContentBounds();
  view.setBounds(bounds);
  view.setAutoResize({ 
    width: true, 
    height: true, 
    horizontal: true, 
    vertical: true 
  });
  
  // Настраиваем события Blink
  setupBrowserViewEvents(view, tabId);
  
  // Загружаем URL
  if (url && url.trim() !== '') {
    try {
      view.webContents.loadURL(url);
    } catch (error) {
      console.error('Ошибка загрузки URL:', error);
      sendToRenderer('blink-error', { 
        tabId, 
        errorCode: error.code,
        errorDescription: error.message 
      });
    }
  } else {
    // Показываем стартовую страницу
    sendToRenderer('show-start-page', tabId);
  }
  
  // Применяем настройки
  applyBlinkSettings(view);
  
  browserViews.set(tabId, view);
  return view;
}

function getContentBounds() {
  if (!mainWindow) return { x: 0, y: 0, width: 0, height: 0 };
  
  const windowBounds = mainWindow.getBounds();
  const topBarHeight = 40;
  const tabsBarHeight = 36;
  const navBarHeight = 52;
  const statusBarHeight = 28;
  
  return {
    x: 0,
    y: topBarHeight + tabsBarHeight + navBarHeight,
    width: windowBounds.width,
    height: windowBounds.height - (topBarHeight + tabsBarHeight + navBarHeight + statusBarHeight)
  };
}

function applyBlinkSettings(view) {
  const settings = store.get('settings');
  
  // Блокировщик рекламы
  if (settings.adblock) {
    try {
      session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
        const url = details.url.toLowerCase();
        
        // Блокируем рекламные домены
        const adDomains = [
          'doubleclick.net',
          'googleads',
          'googlesyndication',
          'adsystem',
          'adservice',
          'analytics',
          'tracking',
          'beacon',
          'pixel'
        ];
        
        if (adDomains.some(domain => url.includes(domain))) {
          callback({ cancel: true });
          return;
        }
        
        callback({ cancel: false });
      });
    } catch (error) {
      console.log('Ошибка настройки блокировщика:', error);
    }
  }
  
  // Устанавливаем User-Agent
  view.webContents.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 KernelBrowser/1.0');
}

function setupBrowserViewEvents(view, tabId) {
  const webContents = view.webContents;
  
  webContents.on('did-start-loading', () => {
    sendToRenderer('blink-loading', { tabId, loading: true });
  });
  
  webContents.on('did-stop-loading', () => {
    sendToRenderer('blink-loading', { tabId, loading: false });
  });
  
  webContents.on('page-title-updated', (event, title) => {
    sendToRenderer('blink-title', { tabId, title });
  });
  
  webContents.on('did-navigate', (event, navigationUrl) => {
    sendToRenderer('blink-navigate', { tabId, url: navigationUrl });
    
    // Добавляем в историю
    const history = store.get('history');
    history.unshift({
      url: navigationUrl,
      title: webContents.getTitle() || navigationUrl,
      timestamp: new Date().toISOString(),
      id: Date.now()
    });
    
    if (history.length > 1000) history.length = 1000;
    store.set('history', history);
  });
  
  webContents.on('did-navigate-in-page', (event, navigationUrl) => {
    sendToRenderer('blink-navigate', { tabId, url: navigationUrl });
  });
  
  webContents.on('update-target-url', (event, url) => {
    if (url && url !== '') {
      sendToRenderer('blink-hover', { tabId, url });
    }
  });
  
  webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    sendToRenderer('blink-error', { 
      tabId, 
      errorCode, 
      errorDescription 
    });
  });
  
  webContents.on('did-finish-load', () => {
    // Внедряем стили для темной темы если нужно
    const settings = store.get('settings');
    if (settings.theme === 'dark' || settings.theme === 'gamer') {
      try {
        webContents.insertCSS(`
          :root {
            color-scheme: dark;
          }
          body {
            background-color: #0a0a1a;
            color: #ffffff;
          }
        `);
      } catch (error) {
        console.log('Ошибка внедрения CSS:', error);
      }
    }
  });
  
  // Блокируем открытие новых окон
  webContents.setWindowOpenHandler(({ url }) => {
    sendToRenderer('blink-new-window', { tabId, url });
    return { action: 'deny' };
  });
  
  // Контекстное меню
  webContents.on('context-menu', (event, params) => {
    const menu = Menu.buildFromTemplate([
      { label: 'Назад', click: () => webContents.goBack() },
      { label: 'Вперед', click: () => webContents.goForward() },
      { type: 'separator' },
      { label: 'Перезагрузить', click: () => webContents.reload() },
      { type: 'separator' },
      { label: 'Сохранить как...', click: () => webContents.downloadURL(params.linkURL || params.srcURL) },
      { type: 'separator' },
      { label: 'Инспектировать', click: () => webContents.inspectElement(params.x, params.y) }
    ]);
    
    menu.popup();
  });
}

function setupIPC() {
  // Настройки
  ipcMain.handle('get-settings', () => store.get('settings'));
  ipcMain.handle('save-settings', (event, settings) => {
    store.set('settings', settings);
    return { success: true };
  });
  
  // Темы
  ipcMain.handle('get-themes', () => store.get('themes'));
  ipcMain.handle('set-theme', (event, themeName) => {
    const settings = store.get('settings');
    settings.theme = themeName;
    store.set('settings', settings);
    sendToRenderer('theme-changed', themeName);
    return { success: true };
  });
  
  // Быстрые ссылки
  ipcMain.handle('get-quick-links', () => store.get('quickLinks'));
  ipcMain.handle('add-quick-link', (event, link) => {
    const links = store.get('quickLinks');
    links.push(link);
    store.set('quickLinks', links);
    return { success: true };
  });
  
  // Закладки
  ipcMain.handle('get-bookmarks', () => store.get('bookmarks'));
  ipcMain.handle('add-bookmark', (event, bookmark) => {
    const bookmarks = store.get('bookmarks');
    bookmarks.push(bookmark);
    store.set('bookmarks', bookmarks);
    return { success: true };
  });
  
  // История
  ipcMain.handle('get-history', () => store.get('history'));
  ipcMain.handle('add-history', (event, entry) => {
    const history = store.get('history');
    history.unshift({
      ...entry,
      timestamp: new Date().toISOString(),
      id: Date.now()
    });
    
    if (history.length > 1000) history.length = 1000;
    store.set('history', history);
    return { success: true };
  });
  
  // Blink управление
  ipcMain.handle('blink-create-tab', (event, tabId, url) => {
    createBrowserView(tabId, url);
    return { success: true };
  });
  
  ipcMain.handle('blink-switch-tab', (event, tabId) => {
    currentTabId = tabId;
    
    // Показываем выбранный BrowserView, скрываем остальные
    browserViews.forEach((view, id) => {
      if (id === tabId) {
        view.setBounds(getContentBounds());
        mainWindow.addBrowserView(view);
        
        // Обновляем информацию о вкладке
        try {
          const info = {
            canGoBack: view.webContents.canGoBack(),
            canGoForward: view.webContents.canGoForward(),
            isLoading: view.webContents.isLoading(),
            title: view.webContents.getTitle(),
            url: view.webContents.getURL()
          };
          sendToRenderer('blink-tab-info', { tabId, info });
        } catch (error) {
          console.log('Ошибка получения информации о вкладке:', error);
        }
      } else {
        mainWindow.removeBrowserView(view);
      }
    });
    
    return { success: true };
  });
  
  ipcMain.handle('blink-close-tab', (event, tabId) => {
    if (browserViews.has(tabId)) {
      const view = browserViews.get(tabId);
      mainWindow.removeBrowserView(view);
      
      try {
        view.webContents.destroy();
      } catch (e) {
        console.log('Ошибка уничтожения WebContents:', e);
      }
      
      browserViews.delete(tabId);
    }
    
    // Переключаемся на другую вкладку если нужно
    if (currentTabId === tabId && browserViews.size > 0) {
      const firstTabId = Array.from(browserViews.keys())[0];
      currentTabId = firstTabId;
      sendToRenderer('switch-to-tab', firstTabId);
    }
    
    return { success: true };
  });
  
  ipcMain.handle('blink-navigate', (event, tabId, url) => {
    if (browserViews.has(tabId)) {
      const view = browserViews.get(tabId);
      try {
        view.webContents.loadURL(url);
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    }
    return { success: false };
  });
  
  ipcMain.handle('blink-go-back', (event, tabId) => {
    if (browserViews.has(tabId)) {
      const view = browserViews.get(tabId);
      if (view.webContents.canGoBack()) {
        view.webContents.goBack();
        return { success: true };
      }
    }
    return { success: false };
  });
  
  ipcMain.handle('blink-go-forward', (event, tabId) => {
    if (browserViews.has(tabId)) {
      const view = browserViews.get(tabId);
      if (view.webContents.canGoForward()) {
        view.webContents.goForward();
        return { success: true };
      }
    }
    return { success: false };
  });
  
  ipcMain.handle('blink-reload', (event, tabId) => {
    if (browserViews.has(tabId)) {
      const view = browserViews.get(tabId);
      view.webContents.reload();
      return { success: true };
    }
    return { success: false };
  });
  
  ipcMain.handle('blink-stop', (event, tabId) => {
    if (browserViews.has(tabId)) {
      const view = browserViews.get(tabId);
      view.webContents.stop();
      return { success: true };
    }
    return { success: false };
  });
  
  ipcMain.handle('blink-get-info', (event, tabId) => {
    if (browserViews.has(tabId)) {
      const view = browserViews.get(tabId);
      try {
        return {
          canGoBack: view.webContents.canGoBack(),
          canGoForward: view.webContents.canGoForward(),
          isLoading: view.webContents.isLoading(),
          title: view.webContents.getTitle(),
          url: view.webContents.getURL()
        };
      } catch (error) {
        return null;
      }
    }
    return null;
  });
  
  // Управление окном
  ipcMain.on('window-minimize', () => mainWindow.minimize());
  ipcMain.on('window-maximize', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });
  ipcMain.on('window-close', () => mainWindow.close());
  
  // Снежинки
  ipcMain.on('toggle-snowflakes', (event, enabled) => {
    store.set('settings.snowflakes', enabled);
    sendToRenderer('snowflakes-toggled', enabled);
  });
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  setupIPC();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});