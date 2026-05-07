// 预加载脚本：安全地把主进程能力暴露给前端
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  getCozeConfig: () => ipcRenderer.invoke('get-coze-config'),
  reloadConfig: () => ipcRenderer.invoke('reload-config'),
  openConfigFolder: () => ipcRenderer.invoke('open-config-folder'),
  cozeRequest: (req) => ipcRenderer.invoke('coze-request', req),
  cozeUpload: (payload) => ipcRenderer.invoke('coze-upload', payload),
});
