const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tokoDesktop', {
    listPrinters: () => ipcRenderer.invoke('printers:list')
});
