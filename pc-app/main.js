const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('path');

app.setName('MessMate');
app.setPath('userData', path.join(app.getPath('appData'), 'MessMate'));

let win = null;
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  function createWindow() {
    win = new BrowserWindow({
      width: 1180,
      height: 860,
      minWidth: 360,
      minHeight: 560,
      backgroundColor: '#0e0c0a',
      show: false,
      autoHideMenuBar: true,
      title: 'MessMate',
      icon: path.join(__dirname, 'web', 'assets', 'icon-512.png'),
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: false
      }
    });

    win.once('ready-to-show', () => win.show());
    win.loadFile(path.join(__dirname, 'web', 'index.html'));

    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/i.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => {
      if (!url.startsWith('file://')) {
        e.preventDefault();
        if (/^https?:/i.test(url)) shell.openExternal(url);
      }
    });
    win.webContents.on('before-input-event', (e, input) => {
      if (input.type !== 'keyDown') return;
      const key = String(input.key || '').toLowerCase();
      if (key === 'f5' || (input.control && key === 'r')) {
        win.webContents.reload();
        e.preventDefault();
      } else if (key === 'f12') {
        win.webContents.toggleDevTools();
        e.preventDefault();
      }
    });
    win.on('closed', () => { win = null; });
  }

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    session.defaultSession.on('will-download', (event, item) => {
      const name = path.basename(item.getFilename() || 'messmate-file');
      item.setSavePath(path.join(app.getPath('downloads'), name));
    });
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
