const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('studio',{generate:s=>ipcRenderer.invoke('generate',s),export:t=>ipcRenderer.invoke('export',t),loadSettings:()=>ipcRenderer.invoke('settings-load'),saveSettings:s=>ipcRenderer.invoke('settings-save',s)});

contextBridge.exposeInMainWorld('studioVerify',{export:()=>ipcRenderer.invoke('verify-export')});
