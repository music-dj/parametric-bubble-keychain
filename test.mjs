import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generate,preview} from './bubble.mjs';
import {cad} from './cad-core.mjs';
import {encodeSTL,encode3MF} from './exporters.mjs';
import {unzipSync,strFromU8} from 'fflate';
const reports=[];
try{
 const start=performance.now(),quick=await preview(),fastMs=performance.now()-start;
 assert.ok(fastMs<2000,`Fast preview: ${fastMs} ms`);
 // Measured from the supplied 3MF; the ring controls scale with text size / 20.
 const reference=[67.7588997,23.6170196,5.9099102];
 for(let i=0;i<3;i++)assert.ok(Math.abs(quick.dimensions[i]-reference[i])<.02,'Reference dimensions differ');
 for(const input of [{},{text:'Luna',baseSteps:12,reliefSteps:20},{text:'Oliver',ring:false,baseEdgeRadius:0,bubbleRadius:0,twoColors:false,baseSteps:8,reliefSteps:8},{text:'I',ring:false,bubbleRadius:3,baseSteps:12,reliefSteps:20}]){
  const start=performance.now(),model=await generate(input);
  for(const p of [...model.parts,...model.stlParts]){
   const mesh=new cad.Mesh({numProp:3,vertProperties:p.vertices,triVerts:p.triangles});mesh.merge();const solid=new cad.Manifold(mesh);
   assert.equal(solid.status(),'NoError',p.name);assert.ok(solid.volume()>.01);
   if(p===model.stlParts[0]){const pieces=solid.decompose();assert.equal(pieces.length,1,'The keychain must be connected');pieces.forEach(p=>p.delete());
    const base=solid.slice(.1),polygons=base.toPolygons();assert.equal(polygons.length,model.settings.ring?2:1,'Unexpected hole in the backing');base.delete();}
   solid.delete();
  }
  const stl=encodeSTL(model),threeMF=encode3MF(model);assert.ok(stl.length>84);
  if(!Object.keys(input).length){fs.mkdirSync(new URL('./examples/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('./examples/Music.stl',import.meta.url),stl);fs.writeFileSync(new URL('./examples/Music.3mf',import.meta.url),threeMF);}
  const zip=unzipSync(threeMF),colors=JSON.parse(strFromU8(zip['Metadata/project_settings.config'])).filament_colour;
  assert.equal(colors.length,model.settings.twoColors?2:1);
  const report={input,ms:performance.now()-start,dimensions:model.dimensions,closed:true,connected:true,colors,triangles:model.stlParts[0].triangles.length/3};reports.push(report);console.log('PASS',JSON.stringify(report));
 }
 for(const input of [{text:''},{text:'😀'},{baseThickness:0},{ringOuter:4,ringInner:4},{ringX:-90},{ringX:10,ringY:8},{reliefSteps:3.5}])await assert.rejects(generate(input));
 fs.mkdirSync(new URL('./docs/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('./docs/geometry-test.json',import.meta.url),JSON.stringify({ok:true,fastMs,referenceDimensions:reference,cases:reports},null,2));process.exit(0);
}catch(e){console.error(e.stack);process.exit(1);}
