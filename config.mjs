export const sections=[
 ['Text',[
  {key:'ring',label:'Product type',type:'select',options:[['true','Keychain (with ring)'],['false','Sticker (no ring)']]},
  {key:'text',label:'Name',type:'text'},
  {key:'fontName',label:'Font',type:'select',options:[['Bagel Fat One','Bagel Fat One — Regular']]},
  {key:'textSize',label:'Text size (mm)',min:6,max:60,step:.1},
  {key:'letterSpacing',label:'Letter spacing',min:.5,max:2,step:.01},
 ]],
 ['Geometry',[
  {key:'padding',label:'Padding (mm)',min:.5,max:15,step:.1},
  {key:'baseThickness',label:'Base thickness (mm)',min:.6,max:12,step:.1},
 ]],
 ['Base edge',[
  {key:'baseEdgeRadius',label:'Base edge radius (mm)',min:0,max:12,step:.1},
  {key:'baseSteps',label:'Edge levels',min:8,max:200,step:1},
 ]],
 ['Bubble relief',[
  {key:'textRelief',label:'Text relief (mm)',min:.1,max:8,step:.1},
  {key:'bubbleRadius',label:'Bubble radius (mm)',min:0,max:8,step:.1},
  {key:'reliefSteps',label:'Relief levels',min:8,max:300,step:1},
 ]],
 ['Colors',[
  {key:'baseColor',label:'Base color',type:'color'},
  {key:'topColor',label:'Text color',type:'color'},
  {key:'twoColors',label:'Two colors',type:'checkbox'},
 ]],
 ['Key ring',[
  {key:'ringOuter',label:'Outer diameter (mm)',min:4,max:30,step:.1},
  {key:'ringInner',label:'Inner diameter (mm)',min:1,max:20,step:.1},
  {key:'ringX',label:'Position X (mm)',min:-100,max:200,step:.1},
  {key:'ringY',label:'Position Y (mm)',min:-100,max:100,step:.1},
 ]],
];
