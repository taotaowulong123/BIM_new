const { contextBridge } = require('electron')

// 通过 contextBridge 暴露安全的 API 给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
})
