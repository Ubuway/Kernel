const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('blinkAPI', {
  // Настройки
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  
  // Темы
  getThemes: () => ipcRenderer.invoke('get-themes'),
  setTheme: (theme) => ipcRenderer.invoke('set-theme', theme),
  
  // Быстрые ссылки
  getQuickLinks: () => ipcRenderer.invoke('get-quick-links'),
  addQuickLink: (link) => ipcRenderer.invoke('add-quick-link', link),
  
  // Закладки
  getBookmarks: () => ipcRenderer.invoke('get-bookmarks'),
  addBookmark: (bookmark) => ipcRenderer.invoke('add-bookmark', bookmark),
  
  // История
  getHistory: () => ipcRenderer.invoke('get-history'),
  addHistory: (entry) => ipcRenderer.invoke('add-history', entry),
  
  // Blink управление вкладками
  createTab: (tabId, url) => ipcRenderer.invoke('blink-create-tab', tabId, url),
  switchTab: (tabId) => ipcRenderer.invoke('blink-switch-tab', tabId),
  closeTab: (tabId) => ipcRenderer.invoke('blink-close-tab', tabId),
  navigateTab: (tabId, url) => ipcRenderer.invoke('blink-navigate', tabId, url),
  
  // Blink навигация
  goBack: (tabId) => ipcRenderer.invoke('blink-go-back', tabId),
  goForward: (tabId) => ipcRenderer.invoke('blink-go-forward', tabId),
  reload: (tabId) => ipcRenderer.invoke('blink-reload', tabId),
  stop: (tabId) => ipcRenderer.invoke('blink-stop', tabId),
  
  // Получение информации
  getTabInfo: (tabId) => ipcRenderer.invoke('blink-get-info', tabId),
  
  // Управление окном
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  closeWindow: () => ipcRenderer.send('window-close'),
  
  // Снежинки
  toggleSnowflakes: (enabled) => ipcRenderer.send('toggle-snowflakes', enabled),
  
  // События от Blink
  onBlinkLoading: (callback) => ipcRenderer.on('blink-loading', (event, data) => callback(data)),
  onBlinkTitle: (callback) => ipcRenderer.on('blink-title', (event, data) => callback(data)),
  onBlinkNavigate: (callback) => ipcRenderer.on('blink-navigate', (event, data) => callback(data)),
  onBlinkHover: (callback) => ipcRenderer.on('blink-hover', (event, data) => callback(data)),
  onBlinkError: (callback) => ipcRenderer.on('blink-error', (event, data) => callback(data)),
  onBlinkTabInfo: (callback) => ipcRenderer.on('blink-tab-info', (event, data) => callback(data)),
  onShowStartPage: (callback) => ipcRenderer.on('show-start-page', (event, tabId) => callback(tabId)),
  onSwitchToTab: (callback) => ipcRenderer.on('switch-to-tab', (event, tabId) => callback(tabId)),
  onBlinkNewWindow: (callback) => ipcRenderer.on('blink-new-window', (event, data) => callback(data)),
  
  // Другие события
  onThemeChanged: (callback) => ipcRenderer.on('theme-changed', (event, theme) => callback(theme)),
  onNewTab: (callback) => ipcRenderer.on('new-tab', () => callback()),
  onOpenSettings: (callback) => ipcRenderer.on('open-settings', () => callback()),
  onSnowflakesToggled: (callback) => ipcRenderer.on('snowflakes-toggled', (event, enabled) => callback(enabled))
});

contextBridge.exposeInMainWorld('isElectron', true);