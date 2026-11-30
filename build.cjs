const fs=require('node:fs'),path=require('node:path');
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Build on Windows x64.');
const output=path.resolve(process.argv[2]||'dist/parametric-bubble-keychain-windows');
if(fs.existsSync(output))throw Error('Output already exists. Choose a new folder.');
const runtime=process.env.ELECTRON_DIST||path.join(path.dirname(require.resolve('electron/package.json')),'dist');
fs.cpSync(runtime,output,{recursive:true});fs.renameSync(path.join(output,'electron.exe'),path.join(output,'ParametricBubbleKeychain.exe'));
const app=path.join(output,'resources/app');fs.mkdirSync(app,{recursive:true});
for(const name of fs.readdirSync(__dirname)){
 if(['node_modules','dist','.git','work','docs','examples','Start-Bubble-Beta.cmd','.gitignore'].includes(name)||name.endsWith('.log'))continue;
 fs.cpSync(path.join(__dirname,name),path.join(app,name),{recursive:true});
}
const pkg=require('./package.json');
for(const name of Object.keys(pkg.dependencies))fs.cpSync(path.join(__dirname,'node_modules',name),path.join(app,'node_modules',name),{recursive:true});
for(const name of ['README.md','README.ar.md','LICENSE','THIRD_PARTY_NOTICES.md','docs','examples'])fs.cpSync(path.join(__dirname,name),path.join(output,name),{recursive:true});
fs.mkdirSync(path.join(output,'assets'));fs.copyFileSync(path.join(__dirname,'assets/OFL.txt'),path.join(output,'assets/OFL.txt'));
for(const name of ['assets/BagelFatOne-Regular.ttf','node_modules/manifold-3d/manifold.wasm','node_modules/harfbuzzjs/dist/harfbuzz.wasm'])if(!fs.existsSync(path.join(app,name)))throw Error('Missing runtime asset: '+name);
console.log(output);
