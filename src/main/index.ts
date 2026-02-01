import { app, BrowserWindow } from 'electron';
import * as path from 'path';
import { DatabaseService } from './db/database.service';
import { IPCHandlers } from './ipc/handlers';

let mainWindow: BrowserWindow | null = null;
let dbService: DatabaseService | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    backgroundColor: '#0a0a0a',
    titleBarStyle: 'hiddenInset',
  });

  // Load the app
  const viteServer = process.env.VITE_DEV_SERVER_URL;
  if (viteServer) {
    console.log('Loading from Vite dev server:', viteServer);
    mainWindow.loadURL(viteServer);
    mainWindow.webContents.openDevTools();
  } else if (process.env.NODE_ENV !== 'production') {
    // Try to load from common Vite ports
    const ports = [5173, 5174, 5175, 5176, 5177];
    let currentPort = 0;

    const tryNextPort = () => {
      if (currentPort >= ports.length) {
        console.error('Failed to load from any Vite port');
        return;
      }

      const port = ports[currentPort];
      const url = `http://localhost:${port}`;
      console.log(`Trying to load from ${url}`);

      mainWindow!.loadURL(url).then(() => {
        console.log(`Successfully loaded from ${url}`);
        mainWindow!.webContents.openDevTools();
      }).catch((err) => {
        console.log(`Failed to load from ${url}:`, err.message);
        currentPort++;
        tryNextPort();
      });
    };

    // Listen for load failures
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
      console.log(`Failed to load ${validatedURL}: ${errorDescription}`);
      currentPort++;
      if (currentPort < ports.length) {
        tryNextPort();
      }
    });

    tryNextPort();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }
}

app.whenReady().then(() => {
  // Initialize database
  dbService = new DatabaseService();

  // Register IPC handlers
  new IPCHandlers(dbService);

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (dbService) {
    dbService.close();
  }
});
