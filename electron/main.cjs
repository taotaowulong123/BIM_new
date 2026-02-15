const { app, BrowserWindow, Menu, globalShortcut } = require('electron')
const path = require('path')

// 开发环境判断
const isDev = !app.isPackaged

let splash = null

function createSplash() {
  splash = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  splash.loadURL(`data:text/html;charset=utf-8,
    <html>
    <body style="margin:0;display:flex;justify-content:center;align-items:center;height:100vh;
      background:rgba(30,30,30,0.95);border-radius:12px;font-family:'Microsoft YaHei',sans-serif;
      color:#fff;flex-direction:column;user-select:none;-webkit-app-region:drag;">
      <div style="font-size:28px;font-weight:bold;margin-bottom:20px;">BIM 结构健康监测系统</div>
      <div style="font-size:14px;color:#aaa;margin-bottom:24px;">正在启动，请稍候...</div>
      <div style="width:200px;height:4px;background:#333;border-radius:2px;overflow:hidden;">
        <div style="width:30%25;height:100%25;background:#409eff;border-radius:2px;
          animation:loading 1.5s ease-in-out infinite;"></div>
      </div>
      <style>
        @keyframes loading {
          0%25 { width:10%25; margin-left:0; }
          50%25 { width:60%25; margin-left:20%25; }
          100%25 { width:10%25; margin-left:90%25; }
        }
      </style>
    </body>
    </html>
  `)

  splash.center()
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    show: false, // 先隐藏，等加载完再显示
    title: 'BIM 结构健康监测系统',
    // icon: path.join(__dirname, '../public/icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
    },
  })

  if (!isDev) {
    Menu.setApplicationMenu(null)
  }

  if (isDev) {
    win.loadURL('http://localhost:5170')
    win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  // 页面加载完成后，关闭启动画面，显示主窗口
  win.webContents.on('did-finish-load', () => {
    if (splash && !splash.isDestroyed()) {
      splash.close()
      splash = null
    }
    win.maximize()
    win.show()
  })

  // F12 打开/关闭开发者工具
  win.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12') {
      win.webContents.toggleDevTools()
    }
  })
}

app.whenReady().then(() => {
  createSplash()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createSplash()
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
