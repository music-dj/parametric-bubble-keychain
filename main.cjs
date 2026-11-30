const {app,BrowserWindow,ipcMain,dialog}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),store=require('./settings-store.cjs');
app.setName('parametric-bubble-keychain');
const verify=process.argv.includes('--verify');
let current=null,savedSettings=null,request=0;
app.whenReady().then(async()=>{
 const settingsFile=verify?path.join(__dirname,'work/test-settings.json'):path.join(app.getPath('userData'),'settings.json');
 const backend=await import('./bubble.mjs'),generate=require('./generation-queue.cjs')(backend.generate);
 const {encodeSTL,encode3MF}=await import('./exporters.mjs');
 const win=new BrowserWindow({title:'Parametric Bubble Keychain — Beta',width:1450,height:980,minWidth:1000,minHeight:720,backgroundColor:'#101820',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:false}});
 win.setMenuBarVisibility(false);win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
 ipcMain.handle('settings-load',()=>store.load(settingsFile));
 ipcMain.handle('settings-save',async(_,input)=>{if(!savedSettings)throw Error('Generate the design before saving settings.');savedSettings=backend.settings({...savedSettings,view:input?.view||savedSettings.view});await store.save(settingsFile,savedSettings);return true;});
 ipcMain.handle('generate',async(_,input)=>{
  const id=++request;current=null;const result=await(input.previewMode==='fast'?backend.preview(input):generate(input));
  if(id===request){current=result;savedSettings=result.settings;await store.save(settingsFile,savedSettings);}
  return {text:result.text,settings:result.settings,dimensions:result.dimensions,parts:result.parts,fast:result.fast,warnings:result.warnings};
 });
 const write=async(type,file,snapshot)=>{
  const model=snapshot.fast?await generate(snapshot.settings):snapshot;
  await fs.writeFile(file,type==='stl'?encodeSTL(model):encode3MF(model));
  if(current===snapshot)current=model;return file;
 };
 ipcMain.handle('export',async(_,type)=>{
  if(!current||!['stl','3mf'].includes(type))throw Error('Generate a valid design first.');
  const snapshot=current,name=snapshot.text.replace(/[<>:"/\\|?*]/g,'_');
  const {canceled,filePath}=await dialog.showSaveDialog(win,{defaultPath:name+'.'+type,filters:[{name:type.toUpperCase(),extensions:[type]}]});
  return canceled?null:write(type,filePath,snapshot);
 });
 if(verify)ipcMain.handle('verify-export',async()=>{
  await fs.mkdir(path.join(__dirname,'work/test-exports'),{recursive:true});const snapshot=current;
  await write('stl',path.join(__dirname,'work/test-exports/Music.stl'),snapshot);await write('3mf',path.join(__dirname,'work/test-exports/Music.3mf'),current);return true;
 });
 await win.loadFile('index.html',{query:verify?{verify:'1'}:{}});
 if(verify){try{
  let ready=false;for(let i=0;i<600;i++){ready=await win.webContents.executeJavaScript('window.initialComplete===true');if(ready)break;await new Promise(r=>setTimeout(r,100));}
  if(!ready)throw Error('Initial preview timeout.');
  const result=await win.webContents.executeJavaScript('window.verifyBubble()');
  await fs.mkdir(path.join(__dirname,'docs'),{recursive:true});await new Promise(r=>setTimeout(r,250));
  await fs.writeFile(path.join(__dirname,'docs/app.png'),(await win.webContents.capturePage()).toPNG());
  const image=await win.webContents.executeJavaScript('window.captureModel()');await fs.writeFile(path.join(__dirname,'docs/model.png'),Buffer.from(image.split(',')[1],'base64'));
  await win.webContents.executeJavaScript("document.getElementById('ring').value='false';document.getElementById('ring').dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('generate').click();");
  for(let i=0;i<300;i++){if(await win.webContents.executeJavaScript("document.getElementById('busy').hidden&&!document.getElementById('generate').disabled"))break;await new Promise(r=>setTimeout(r,100));}
  await new Promise(r=>setTimeout(r,200));await fs.writeFile(path.join(__dirname,'docs/sticker.png'),(await win.webContents.capturePage()).toPNG());
  await fs.writeFile(path.join(__dirname,'docs/ui-test.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));app.exit(result.ok?0:1);
 }catch(e){console.error(e);app.exit(1);}}
}).catch(e=>{console.error(e);app.exit(1);});
app.on('window-all-closed',()=>app.quit());
