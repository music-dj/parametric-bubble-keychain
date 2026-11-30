import fs from 'node:fs';
import opentype from 'opentype.js';
import * as hb from 'harfbuzzjs';
import {cad,solidPart} from './cad-core.mjs';
const bytes=fs.readFileSync(new URL('./assets/BagelFatOne-Regular.ttf',import.meta.url));
const font=opentype.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
const hbBlob=new hb.Blob(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)),hbFace=new hb.Face(hbBlob),hbFont=new hb.Font(hbFace);
import {defaults} from './defaults.mjs';
export {defaults};
export function settings(input={}){
 const s={...defaults,...input};
 if(typeof s.text!=='string'||!s.text.trim()||s.text.length>40)throw Error('Enter a name (1–40 characters).');
 if(s.fontName!=='Bagel Fat One')throw Error('Choose the included Bagel Fat One font.');
 for(const c of s.text)if(c.trim()&&font.charToGlyphIndex(c)===0)throw Error(`The font does not contain “${c}”.`);
 for(const [k,min,max]of [['textSize',6,60],['letterSpacing',.5,2],['padding',.5,15],['baseThickness',.6,12],['baseEdgeRadius',0,12],['baseSteps',8,200],['textRelief',.1,8],['bubbleRadius',0,8],['reliefSteps',8,300],['ringOuter',4,30],['ringInner',1,20],['ringX',-100,200],['ringY',-100,100]]){
  s[k]=Number(s[k]);if(!Number.isFinite(s[k])||s[k]<min||s[k]>max)throw Error(`${k} must be between ${min} and ${max}.`);
 }
 for(const k of ['baseSteps','reliefSteps'])if(!Number.isInteger(s[k]))throw Error(`${k} must be a whole number.`);
 for(const k of ['twoColors','ring'])if(typeof s[k]!=='boolean')throw Error(`Invalid ${k}.`);
 for(const k of ['baseColor','topColor'])if(!/^#[a-f\d]{6}$/i.test(s[k]))throw Error('Choose valid colors.');
 if(s.ring&&s.ringOuter-s.ringInner<1.6)throw Error('The ring needs a wall of at least 0.8 mm.');
 if(!['fast','3d'].includes(s.previewMode)||!['iso','side','top'].includes(s.view))throw Error('Invalid preview option.');
 return s;
}
const xyKey=p=>p.map(v=>Math.round(v*1e5)).join(',');
function meshBuilder(){
 const vertices=[],triangles=[],map=new Map();
 const vertex=(p,z)=>{const key=xyKey([...p,z]);if(!map.has(key)){map.set(key,vertices.length/3);vertices.push(p[0],p[1],z);}return map.get(key);};
 const face=(a,b,c)=>{if(a!==b&&b!==c&&c!==a)triangles.push(a,b,c);};
 const cap=(loops,z,reverse=false)=>{const flat=loops.flat();for(const t of (loops.length?cad.triangulate(loops):[])){const ids=t.map(i=>vertex(flat[i],z));if(reverse)ids.reverse();face(...ids);}};
 const connect=(a,b,z1,z2)=>{
  const outer=new cad.CrossSection(a),inner=new cad.CrossSection(b),ring=outer.subtract(inner),loops=ring.toPolygons(),flat=loops.flat(),upper=new Set(b.flat().map(xyKey));
  for(const t of (loops.length?cad.triangulate(loops):[])){const ids=t.map(i=>vertex(flat[i],upper.has(xyKey(flat[i]))?z2:z1));face(...ids);}
  // Unchanged boundaries (the straight key-ring bore and vertical skirts) need vertical walls.
  const upperEdges=new Set(b.flatMap(loop=>loop.map((p,i)=>xyKey(p)+'|'+xyKey(loop[(i+1)%loop.length]))));
  for(const loop of a)for(let i=0;i<loop.length;i++){const p=loop[i],q=loop[(i+1)%loop.length];if(upperEdges.has(xyKey(p)+'|'+xyKey(q))){const p1=vertex(p,z1),q1=vertex(q,z1),p2=vertex(p,z2),q2=vertex(q,z2);face(p1,q1,q2);face(p1,q2,p2);}}
  ring.delete();inner.delete();outer.delete();
 };
 return {cap,connect,result:()=>({vertices:new Float32Array(vertices),triangles:new Uint32Array(triangles)})};
}
function loft(layers,name,color,shift){
 for(const layer of layers)layer.loops=layer.loops.map(loop=>loop.map(p=>p.map(v=>Math.round(v*1e5)/1e5)));
 const builder=meshBuilder();builder.cap(layers[0].loops,layers[0].z,true);
 for(let i=1;i<layers.length;i++)builder.connect(layers[i-1].loops,layers[i].loops,layers[i-1].z,layers[i].z);
 builder.cap(layers.at(-1).loops,layers.at(-1).z);
 const part={...builder.result(),name,color,role:name==='Base'?'base':'top',pivot:[0,0,0]};
 for(let i=0;i<part.vertices.length;i+=3){part.vertices[i]-=shift[0];part.vertices[i+1]-=shift[1];}
 return part;
}
function layout(s,fast){
 const owned=[],own=x=>(owned.push(x),x),CS=cad.CrossSection;
 try{
  const contours=[];let x=0,loop=[];
  const close=()=>{if(loop.length>2)contours.push(loop);loop=[];};
  // Match OpenSCAD's font scale and HarfBuzz spacing, including the original s/i kerning.
  const buffer=new hb.Buffer();buffer.addText(s.text);buffer.guessSegmentProperties();hb.shape(hbFont,buffer);
  const infos=buffer.getGlyphInfos(),positions=buffer.getGlyphPositions(),glyphs=infos.map(i=>font.glyphs.get(i.codepoint)),size=s.textSize/0.72;
  for(let j=0;j<glyphs.length;j++){
   const glyph=glyphs[j],position=positions[j],path=glyph.getPath(x+position.xOffset/font.unitsPerEm*size,-position.yOffset/font.unitsPerEm*size,size);let p=[0,0];
   for(const c of path.commands){
    if(c.type==='M'){close();p=[c.x,-c.y];loop.push(p);}else if(c.type==='L'){p=[c.x,-c.y];loop.push(p);}
    else if(c.type==='Q'||c.type==='C'){
     const a=p,b=[c.x1,-c.y1],d=[c.x,-c.y],e=c.type==='C'?[c.x2,-c.y2]:d;
     const n=Math.max(4,Math.ceil((Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(d[0]-b[0],d[1]-b[1]))/(fast?.22:.16)));
     for(let i=1;i<=n;i++){const t=i/n,u=1-t;loop.push(c.type==='Q'?[u*u*a[0]+2*u*t*b[0]+t*t*d[0],u*u*a[1]+2*u*t*b[1]+t*t*d[1]]:[u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*e[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*e[1]+t*t*t*d[1]]);}p=d;
    }else if(c.type==='Z')close();
   }close();x+=position.xAdvance/font.unitsPerEm*size*s.letterSpacing;
  }
  if(!contours.length)throw Error('The name has no printable letters.');
  const text=own(new CS(contours,'NonZero')),segments=fast?36:96;
  const offset=(shape,d)=>own(shape.offset(d,'Round',2,segments));
  let outline=offset(text,s.padding);
  // A solid backing also joins the counters and detached dots of the font.
  const area=loop=>loop.reduce((v,p,i)=>{const q=loop[(i+1)%loop.length];return v+p[0]*q[1]-q[0]*p[1];},0);
  outline=own(new CS(outline.toPolygons().filter(loop=>area(loop)>0),'NonZero'));
  let hole=null;
  if(s.ring){
   const ringPosition=[s.ringX*s.textSize/20,s.ringY*s.textSize/20];
   const circle=own(CS.circle(s.ringOuter/2,segments).translate(ringPosition));
   const contact=own(outline.intersect(circle));if(contact.area()<.1)throw Error('The key ring is detached. Move Ring X / Y closer to the name.');
   outline=own(outline.add(circle));hole=own(CS.circle(s.ringInner/2,segments).translate(ringPosition));
   const lettersCut=own(text.intersect(hole));if(lettersCut.area()>.01)throw Error('The ring hole overlaps the letters. Move Ring X / Y.');
  }
  const b=outline.bounds(),shift=[(b.min[0]+b.max[0])/2,(b.min[1]+b.max[1])/2];
  const sample=(shape,d,z)=>{let profile=d?offset(shape,-d):shape;if(hole)profile=own(profile.subtract(hole));return {z,loops:profile.toPolygons()};};
  const radius=Math.min(s.baseEdgeRadius,s.baseThickness*.9),skirt=s.baseThickness-radius;
  const baseLayers=[sample(outline,0,0),sample(outline,0,skirt)];
  const baseN=radius?(fast?10:s.baseSteps):0;
  for(let i=1;i<=baseN;i++){const a=i/baseN*Math.PI/2;baseLayers.push(sample(outline,radius*(1-Math.cos(a)),skirt+radius*Math.sin(a)));}
  const letterLayers=[{z:s.baseThickness,loops:text.toPolygons()},{z:s.baseThickness+s.textRelief,loops:text.toPolygons()}];
  const reliefN=s.bubbleRadius?(fast?18:s.reliefSteps):0;
  for(let i=1;i<=reliefN;i++){const a=i/reliefN*Math.PI/2,d=s.bubbleRadius*(1-Math.cos(a));const profile=offset(text,-d);if(profile.isEmpty())break;letterLayers.push({z:s.baseThickness+s.textRelief+s.bubbleRadius*Math.sin(a),loops:profile.toPolygons()});}
  if(baseLayers.at(-1).loops.length===0)throw Error('The base is too narrow for this edge radius. Increase padding or reduce Base edge radius.');
  const parts=[loft(baseLayers,'Base',s.baseColor,shift),loft(letterLayers,'Bubble letters',s.twoColors?s.topColor:s.baseColor,shift)];
  const dimensions=[b.max[0]-b.min[0],b.max[1]-b.min[1],letterLayers.at(-1).z];
  const components=outline.decompose(),warnings=[];if(components.length>1)warnings.push('Some letters have separate backing islands. Increase padding or reduce letter spacing.');components.forEach(p=>p.delete());
  return {parts,dimensions,warnings};
 }finally{owned.reverse().forEach(x=>x.delete());}
}
const cache=new Map();
export async function generate(input={},fast=false){
 const s=settings(input),key=JSON.stringify({...s,previewMode:undefined,view:undefined});
 if(!fast&&cache.has(key))return {...cache.get(key),settings:s};
 const result={...layout(s,fast),text:s.text,settings:s,fast};
 if(!fast){
  const solids=[];try{
   for(const p of result.parts){const mesh=new cad.Mesh({numProp:3,vertProperties:p.vertices,triVerts:p.triangles});mesh.merge();const m=new cad.Manifold(mesh);if(m.status()!=='NoError')throw Error(`Cannot close ${p.name}: ${m.status()}`);solids.push(m);const clean=m.getMesh();p.vertices=new Float32Array(clean.vertProperties);p.triangles=new Uint32Array(clean.triVerts);}
   const whole=cad.Manifold.union(solids);try{result.stlParts=[solidPart(whole,'Bubble keychain','base',s.baseColor,[0,0,0])];}finally{whole.delete();}
   cache.set(key,result);if(cache.size>4)cache.delete(cache.keys().next().value);
  }finally{solids.forEach(m=>m.delete());}
 }
 return result;
}
export const preview=input=>generate(input,true);
