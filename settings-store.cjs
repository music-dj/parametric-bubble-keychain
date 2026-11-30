const fs=require('node:fs/promises'),path=require('node:path');
exports.load=async file=>{try{const data=JSON.parse(await fs.readFile(file,'utf8'));if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid settings file');return data;}catch(e){if(e.code==='ENOENT')return {};throw e;}};
let writes=Promise.resolve();
exports.save=(file,data)=>(writes=writes.catch(()=>{}).then(async()=>{await fs.mkdir(path.dirname(file),{recursive:true});const temporary=file+'.tmp';await fs.writeFile(temporary,JSON.stringify(data,null,2),'utf8');await fs.rename(temporary,file);}));
