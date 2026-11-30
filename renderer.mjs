import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {defaults} from './defaults.mjs';
import {sections} from './config.mjs';
const $=id=>document.getElementById(id),fields=sections.flatMap(([,items])=>items);
let model=null,ticket=0,busy=false,view='iso',meshes=[];
for(const [name,items]of sections){
 const section=document.createElement('details'),summary=document.createElement('summary');if(name==='Key ring')section.id='ringSettings';summary.textContent=name;section.open=name==='Text';section.append(summary);
 for(const f of items){
  const label=document.createElement('label'),input=document.createElement(f.type==='select'?'select':'input');label.htmlFor=f.key;label.textContent=f.label;input.id=f.key;
  if(f.type==='select')for(const [value,text]of f.options){const o=document.createElement('option');o.value=value;o.textContent=text;input.append(o);}
  else{input.type=f.type||'number';if(input.type==='number'){input.min=f.min;input.max=f.max;input.step=f.step;}if(input.type==='checkbox')label.className='check';}
  if(f.key==='text'){input.maxLength=40;input.autocomplete='off';input.spellcheck=false;}
  input.addEventListener('input',dirty);label.append(input);section.append(label);
 }if(name==='Key ring'){const hint=document.createElement('p');hint.className='hint';hint.textContent='X / Y positions scale with text size, as in the original model.';section.append(hint);}$('fields').append(section);
}
function values(){const s={previewMode:$('previewMode').value,view};for(const f of fields){const el=$(f.key);s[f.key]=f.key==='ring'?el.value==='true':el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''?NaN:Number(el.value)):el.value;}return s;}
function syncRing(){$('ringSettings').hidden=$('ring').value==='false';}
function apply(s){for(const [k,v]of Object.entries(s)){const el=$(k);if(el){if(el.type==='checkbox')el.checked=v;else el.value=v;}}view=s.view||'iso';syncRing();}
function enabled(value){for(const id of ['save','export3mf','exportStl'])$(id).disabled=!value;}
function dirty(){++ticket;syncRing();enabled(false);$('status').textContent='Settings changed. Press Generate to update the design.';}
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,4000);camera.up.set(0,0,1);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0,0);$('viewport').append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=15;controls.maxDistance=1800;
scene.add(new THREE.HemisphereLight(0xffffff,0x69798c,1.9));const keyLight=new THREE.DirectionalLight(0xffffff,2.7);keyLight.position.set(-50,-60,100);scene.add(keyLight);const fill=new THREE.DirectionalLight(0xc2d6ff,.7);fill.position.set(60,80,50);scene.add(fill);
const grid=new THREE.GridHelper(600,120,0x49677d,0x2c4556);grid.rotation.x=Math.PI/2;grid.position.z=-.05;grid.material.transparent=true;grid.material.opacity=.16;scene.add(grid);
function resize(){const r=$('viewport').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();if(model&&!model.fast)fit();}
new ResizeObserver(resize).observe($('viewport'));
function fit(){
 if(!model)return;const [w,d,h]=model.dimensions,target=h*.45;
 const distance=Math.max(w/camera.aspect,d,25)*2.05+15;
 controls.target.set(0,0,target);
 if(view==='top')camera.position.set(0,0,target+distance);
 else if(view==='side')camera.position.set(0,-distance,target);
 else camera.position.set(-w*.20,-distance*.76,target+distance*.62);
 controls.update();for(const id of ['iso','side','top'])$(id).setAttribute('aria-pressed',String(view===id));
}
async function fixedImage(){
 fit();renderer.render(scene,camera);$('staticPreview').src=renderer.domElement.toDataURL('image/png');await $('staticPreview').decode();$('staticPreview').hidden=false;renderer.domElement.hidden=true;
}
async function show(result){
 for(const mesh of meshes){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}meshes=[];
 for(const part of result.parts){
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(part.vertices),3));geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(part.triangles),1));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:part.color,roughness:.48,metalness:0}));meshes.push(mesh);scene.add(mesh);
 }
 model=result;controls.enabled=!result.fast;controls.enableDamping=!result.fast;$('staticPreview').hidden=true;renderer.domElement.hidden=false;
 $('previewTitle').textContent=result.fast?'Fast static preview':'Interactive 3D preview';document.querySelector('.help').textContent=result.fast?'Fixed image · use Angled, Side or Top':'Drag to rotate · Scroll to zoom';
 fit();if(result.fast)await fixedImage();
 $('dimensions').textContent=result.dimensions.map(v=>v.toFixed(2)).join(' × ');
}
async function rebuild(){
 const id=++ticket,start=performance.now();busy=true;enabled(false);$('generate').disabled=true;$('busy').hidden=false;$('busy').textContent='Generating…';
 try{const result=await window.studio.generate(values());if(id!==ticket)return;await show(result);if(id!==ticket)return;window.lastGenerationMs=performance.now()-start;enabled(true);$('status').textContent=(result.warnings.join(' ')||'Ready to export.')+` · ${(window.lastGenerationMs/1000).toFixed(2)} s`;}
 catch(e){if(id===ticket)$('status').textContent=e.message;}
 finally{busy=false;$('busy').hidden=true;$('generate').disabled=false;window.initialComplete=true;}
}
$('generate').onclick=rebuild;$('previewMode').onchange=dirty;
for(const id of ['iso','side','top'])$(id).onclick=async()=>{view=id;fit();if(model?.fast)await fixedImage();};
$('reset').onclick=()=>{apply(defaults);dirty();};
$('load').onclick=async()=>{try{apply({...defaults,...await window.studio.loadSettings()});dirty();}catch(e){$('status').textContent=e.message;}};
$('save').onclick=async()=>{try{await window.studio.saveSettings(values());$('status').textContent='Settings saved. They will be restored next time.';}catch(e){$('status').textContent=e.message;}};
for(const [id,type]of [['exportStl','stl'],['export3mf','3mf']])$(id).onclick=async()=>{
 const exportTicket=ticket;enabled(false);$('generate').disabled=true;$('busy').textContent='Building full-quality print file…';$('busy').hidden=false;
 try{const file=await window.studio.export(type);if(file)$('status').textContent='Saved: '+file;}catch(e){$('status').textContent=e.message;}finally{$('busy').hidden=true;$('generate').disabled=false;enabled(!!model&&exportTicket===ticket);}
};
function animate(){requestAnimationFrame(animate);if(model&&!model.fast){controls.update();renderer.render(scene,camera);}}animate();
window.captureModel=()=>{fit();renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');};
window.verifyBubble=async()=>{
 const initial=!!model?.fast&&!$('staticPreview').hidden,ms=window.lastGenerationMs;
 const old=$('staticPreview').src,oldMs=window.lastGenerationMs;
 $('text').value='Luna';$('text').dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,850));
 const manual=old===$('staticPreview').src&&oldMs===window.lastGenerationMs&&$('exportStl').disabled;
 $('generate').click();while(busy)await new Promise(r=>setTimeout(r,30));const changed=model?.text==='Luna'&&!$('exportStl').disabled;
 $('ring').value='false';$('ring').dispatchEvent(new Event('input',{bubbles:true}));const staged=model?.settings.ring===true&&$('exportStl').disabled;
 await rebuild();const sticker=model?.settings.ring===false&&$('ringSettings').hidden;
 await window.studio.saveSettings(values());const stickerSaved=(await window.studio.loadSettings()).ring===false;
 $('ring').value='true';dirty();await rebuild();const keychain=model?.settings.ring===true&&!$('ringSettings').hidden;
 const angle=$('staticPreview').src;await $('side').onclick();const side=$('staticPreview').src!==angle;await $('top').onclick();const top=$('staticPreview').src!==angle;await $('iso').onclick();
 apply({...defaults,baseSteps:16,reliefSteps:24});await rebuild();const exported=await window.studioVerify.export();
 $('previewMode').value='3d';dirty();await rebuild();const rotatable=!model?.fast&&controls.enabled&&!renderer.domElement.hidden;
 await $('side').onclick();await window.studio.saveSettings(values());const saved=await window.studio.loadSettings();const persistence=saved.previewMode==='3d'&&saved.text==='Music'&&saved.view==='side';
 apply(defaults);await rebuild();
 return {ok:initial&&manual&&changed&&staged&&sticker&&stickerSaved&&keychain&&side&&top&&exported&&rotatable&&persistence&&ms<2000,initial,manual,changed,staged,sticker,stickerSaved,keychain,side,top,exported,rotatable,persistence,initialMs:ms,finalMs:window.lastGenerationMs,dimensions:model?.dimensions,fields:fields.map(f=>f.key)};
};
apply(defaults);if(!location.search.includes('verify')){try{apply({...defaults,...await window.studio.loadSettings()});}catch(e){console.warn(e);}}enabled(false);resize();await rebuild();
