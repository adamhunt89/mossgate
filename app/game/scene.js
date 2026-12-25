// The painted scene. SVG drawings are rasterised once at full screen resolution, given outline, rim light,
// shade and texture, then drawn to a canvas every frame with lights and particles on top.
const Scene=(()=>{
 const W=400,H=232,HX=92,HY=207,HS=.8,SPOT={1:[284],2:[250,342],3:[234,298,358]},still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const SIZE={gatekeeper:[1,130],prism:[1,132],tyrant:[1,136],chicken:[.95,60],rat:[.92,42],boar:[.8,70],bear:[.92,96],bat:[.82,92],spider:[.86,66],lizard:[.84,68],kobold:[.88,84],slime:[.92,58],toad:[.88,68],wisp:[.84,92],troll:[.92,112],skeleton:[.9,100],ghoul:[.92,94],ghost:[.88,102],knight:[.9,116],frostwolf:[.84,92],harpy:[.84,104],wraith:[.9,102],yeti:[.95,128],scorpion:[.82,98],mummy:[.9,104],sandworm:[.95,112],djinn:[.95,122],sporecap:[.88,92],dryad:[.86,112],stag:[.92,122],rotwood:[.96,126],fireimp:[.86,96],magmahound:[.95,112],golem:[.96,122],dragon:[.98,112]};
 const WIDE=['gatekeeper','prism','tyrant','bear','lizard','spider','troll','toad','slime','knight','frostwolf','harpy','yeti','scorpion','mummy','sandworm','rotwood','magmahound','golem','dragon','stag'],FLY=['bat','wisp','ghost','djinn'];
 // light per place: sun or glow position, colours for rim and shade, what grows on the ground, extra lamps
 const LIGHT={
  town:{mist:.06,sun:[330,30,'#ffe9b8',120],rim:'#fff0c4',amb:'#4a2350',haze:'#ffe9c8',ground:'dirt',fg:'grass',tone:'#5a7a3c',lamps:[[91,147,'#ffcf70',26],[217,147,'#ffcf70',26],[345,147,'#ffcf70',26]]},
  chicken:{sun:[312,66,'#ffe9a0',190],rays:1,rim:'#ffe6a4',amb:'#6b2340',haze:'#ffd08a',ground:'grass',blades:['#6b7a2c','#8f9c3a','#b9bb55'],path:y=>[245-(y-196)*1.7,14+(y-196)*1.1],fg:'grass',tone:'#4c4a1c',lamps:[]},
  rat:{sun:[86,78,'#ffdca0',150],rays:1,rim:'#ffd9ae',amb:'#2c2c5c',haze:'#e8c8a8',ground:'grass',blades:['#4f6430','#6f8440','#94a357'],path:y=>[236-(y-176)*.1,26+(y-176)*.55],fg:'grass',tone:'#2f3d24',lamps:[]},
  boar:{sun:[200,70,'#fbffc8',190],rays:1,rim:'#f4ffc0',amb:'#143a3c',haze:'#d8f0b8',ground:'grass',blades:['#3a6b2a','#548a38','#7fb04e'],fg:'leaf',tone:'#1c4428',lamps:[]},
  bear:{sun:[70,88,'#ffc9a0',150],rays:1,rim:'#ffc6a8',amb:'#2a1450',haze:'#d88a88',ground:'grass',blades:['#4d4836','#6b6244','#857a52'],fg:'grass',tone:'#241c2c',lamps:[[362,176,'#ffb040',34]]},
  bat:{sun:[200,-20,'#c8fff0',200],shaft:1,rim:'#a8f4e4',amb:'#0c1e40',haze:'#6fb8b4',ground:'rock',tone:'#0f2236',fg:'rock',lamps:[[60,168,'#4fffd0',46],[214,164,'#4fffd0',46],[342,172,'#4fffd0',46]]},
  spider:{sun:[200,90,'#d8a0e0',160],rim:'#eac4ff',amb:'#180c38',haze:'#a878b0',ground:'rock',tone:'#1a1028',fg:'rock',lamps:[[172,112,'#e8b8ff',40],[218,76,'#e8b8ff',28]]},
  lizard:{sun:[205,150,'#ffb070',190],rim:'#ffd49a',amb:'#3c0c30',haze:'#ffb080',ground:'rock',tone:'#35141e',fg:'rock',lamps:[[205,182,'#58f0e0',90]]},
  kobold:{sun:[200,92,'#ffd070',170],rim:'#ffdc90',amb:'#28101e',haze:'#c08850',ground:'rock',tone:'#22161a',fg:'rock',lamps:[[200,90,'#ffc050',60]]},
  slime:{mist:.5,sun:[200,60,'#f4ffb0',170],rim:'#f0ffb8',amb:'#12323a',haze:'#c8d898',ground:'grass',blades:['#4a6a2c','#6a8a3a','#94ac52'],path:y=>[200,y<200?112:0],fg:'grass',tone:'#1e3626',lamps:[[200,186,'#a0ff60',84]]},
  toad:{sun:[300,62,'#ffe4c0',170],rays:1,rim:'#ffd8c8',amb:'#2a2458',haze:'#f0b8b0',ground:'grass',blades:['#4a7038','#6a9444','#9cb860'],path:y=>[200,y<194?400:0],fg:'grass',tone:'#1e3432',lamps:[]},
  wisp:{mist:.26,sun:[90,54,'#c8dcff',140],rim:'#a8dcff',amb:'#0a1034',haze:'#6a98c8',ground:'grass',blades:['#2c5048','#3c6858','#5a8a74'],path:y=>[206,y<200?400:22+(y-196)*.9],fg:'leaf',tone:'#081428',lamps:[[60,150,'#58e0ff',26],[284,146,'#8affc8',22],[338,158,'#58e0ff',18],[150,154,'#8affc8',16]]},
  troll:{sun:[200,20,'#fffcc0',190],shaft:1,rim:'#fdffc0',amb:'#143a38',haze:'#d8e8a8',ground:'grass',blades:['#46682c','#66903a','#a0b852'],path:y=>[205,82],fg:'leaf',tone:'#1a3a24',lamps:[]},
  skeleton:{sun:[318,58,'#fff0d0',170],rays:1,rim:'#e8dcff',amb:'#160e3a',haze:'#9a80b0',ground:'grass',blades:['#3c4a40','#546454','#74846a'],path:y=>[202,30+(y-176)*.68],fg:'grass',tone:'#120e26',lamps:[]},
  ghoul:{sun:[84,96,'#ffc080',190],rays:1,rim:'#ffc890',amb:'#320e34',haze:'#e8845c',ground:'grass',blades:['#4a3a34','#6a5444','#8a7050'],path:y=>[200,y<196?80:0],fg:'grass',tone:'#1c0e1c',lamps:[]},
  ghost:{sun:[200,60,'#d0f0ff',190],shaft:1,rim:'#d8f4ff',amb:'#0c163c',haze:'#90b8e0',ground:'rock',fg:'rock',tone:'#0c1430',lamps:[[200,76,'#c8ecff',90]]},
  knight:{sun:[200,120,'#a8ffc8',130],rim:'#b8ffd4',amb:'#120a2a',haze:'#7a6a90',ground:'rock',fg:'rock',tone:'#0a0614',lamps:[[72,112,'#58f090',56],[328,112,'#58f090',56]]},
  frostwolf:{sun:[120,40,'#fff4e0',190],rim:'#f4fbff',amb:'#2a4478',haze:'#d8e8f8',ground:'rock',fg:'rock',tone:'#38507a',lamps:[]},
  harpy:{sun:[250,40,'#e8f0ff',170],rim:'#e4ecf8',amb:'#1c2438',haze:'#a8b4c0',ground:'rock',fg:'rock',tone:'#1a2028',lamps:[]},
  wraith:{sun:[225,90,'#b0f4ff',190],rim:'#c4f8ff',amb:'#08245c',haze:'#7cd0f0',ground:'rock',fg:'rock',tone:'#0a2450',lamps:[[222,80,'#7ce8ff',70]]},
  scorpion:{sun:[285,40,'#fff0b0',200],rim:'#fff0c0',amb:'#5a2c1c',haze:'#f0c880',ground:'rock',fg:'rock',tone:'#6a4424',lamps:[]},
  mummy:{sun:[200,80,'#ffd890',180],rim:'#ffdc98',amb:'#2c1410',haze:'#c08a4c',ground:'rock',fg:'rock',tone:'#2c1a10',lamps:[[48,60,'#ffa040',52],[333,62,'#ffa040',44]]},
  sandworm:{sun:[205,60,'#ffd0a0',190],rim:'#ffd8a8',amb:'#4a1424',haze:'#f0a070',ground:'rock',fg:'rock',tone:'#5a1e18',lamps:[]},
  djinn:{sun:[200,40,'#c8a8ff',180],rim:'#e8d0ff',amb:'#180c40',haze:'#8a68c0',ground:'rock',fg:'rock',tone:'#1a1038',lamps:[[66,138,'#ffb040',40],[345,146,'#ffb040',40]]},
  sporecap:{sun:[200,90,'#7cf0e8',180],rim:'#a8fff0',amb:'#0c2840',haze:'#5ab0b0',ground:'rock',fg:'rock',tone:'#0c2028',lamps:[[340,146,'#e8d8ff',24],[108,58,'#e8d8ff',22]]},
  dryad:{sun:[190,80,'#d8ffa0',190],rim:'#e0ffb8',amb:'#0c2c28',haze:'#8ac890',ground:'rock',fg:'rock',tone:'#0c2418',lamps:[]},
  stag:{sun:[180,10,'#e0e0ff',200],rim:'#dcdcff',amb:'#14102c',haze:'#9a90b8',ground:'rock',fg:'rock',tone:'#0e0c1c',lamps:[]},
  rotwood:{sun:[215,80,'#f8f090',190],rim:'#f8f0a0',amb:'#241c0c',haze:'#c8b860',ground:'rock',fg:'rock',tone:'#1c160c',lamps:[]},
  fireimp:{sun:[200,120,'#ff7a4a',190],rim:'#ffb080',amb:'#2a0c14',haze:'#a04038',ground:'rock',fg:'rock',tone:'#1c0c10',lamps:[[66,130,'#ff7a2c',40],[352,120,'#ff7a2c',50]]},
  magmahound:{sun:[240,50,'#fff0d8',170],rim:'#ffd8b0',amb:'#1c1420',haze:'#b09890',ground:'rock',fg:'rock',tone:'#181218',lamps:[[80,142,'#ff6a2c',52],[330,142,'#ff6a2c',46]]},
  golem:{sun:[205,90,'#e8dcd8',180],rim:'#f0e4e0',amb:'#120e18',haze:'#8a8088',ground:'rock',fg:'rock',tone:'#0e0c12',lamps:[[36,140,'#ff8a3c',40],[346,132,'#ff8a3c',40]]},
  dragon:{sun:[200,110,'#ff9a5a',190],rim:'#ffc890',amb:'#2c0c18',haze:'#c87060',ground:'rock',fg:'rock',tone:'#241014',lamps:[[200,104,'#ff5a24',90]]},
  tower1:{sun:[215,40,'#fff0c0',190],rays:1,rim:'#ffe8b0',amb:'#1c2438',haze:'#b8d0e0',ground:'rock',fg:'rock',tone:'#26301c',lamps:[[20,138,'#ff9a3c',46],[142,138,'#ff9a3c',24],[382,138,'#ff9a3c',46]]},
  tower2:{sun:[250,20,'#d8c0ff',200],shaft:1,rim:'#e0d0ff',amb:'#1a1044',haze:'#9a7ad8',ground:'rock',fg:'rock',tone:'#1a1040',lamps:[[60,100,'#c070ff',70],[350,110,'#60e0ff',56]]},
  tower3:{sun:[260,30,'#a0ffd0',180],rim:'#b8f0e8',amb:'#0c1438',haze:'#6a80b8',ground:'rock',fg:'rock',tone:'#0c1430',lamps:[[268,88,'#a0b0ff',60]]},
  yeti:{sun:[200,20,'#b8ffd8',190],rim:'#d8f0ff',amb:'#1c1c50',haze:'#a8a8d8',ground:'rock',fg:'rock',tone:'#1c1c40',lamps:[]}
 };
 const TAU=6.2832,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
 const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
 const rgba=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${a})`;
 const glows=new Map();function glow(col){let c=glows.get(col);if(!c){c=cvs(96,96);const g=c.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,48);r.addColorStop(0,rgba(col,1));r.addColorStop(.18,rgba(col,.75));r.addColorStop(.45,rgba(col,.26));r.addColorStop(1,rgba(col,0));g.fillStyle=r;g.fillRect(0,0,96,96);glows.set(col,c)}return c}
 const puffs=new Map();function puff(col){let c=puffs.get(col);if(!c){c=cvs(96,96);const g=c.getContext('2d');for(let i=0;i<9;i++){const a=i*TAU/8,d=i?17:0,x=48+Math.cos(a)*d,y=48+Math.sin(a)*d,r=g.createRadialGradient(x,y-3,0,x,y,28);r.addColorStop(0,rgba(col,.34));r.addColorStop(1,rgba(col,0));g.fillStyle=r;g.fillRect(0,0,96,96)}puffs.set(col,c)}return c}
 let grain=null;function noise(){if(grain)return grain;const s=cvs(56,56),g=s.getContext('2d'),d=g.createImageData(56,56);for(let i=0;i<d.data.length;i+=4){const v=70+Math.random()*115;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);
  grain=cvs(224,224);const t=grain.getContext('2d');t.imageSmoothingQuality='high';t.drawImage(s,0,0,224,224);t.globalAlpha=.35;t.drawImage(s,0,0,56,56,0,0,112,112);t.drawImage(s,112,112,112,112);t.drawImage(s,112,0,112,112);t.drawImage(s,0,112,112,112);return grain}
 const svgImg=(inner,box,w,h)=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box.join(' ')}">${Art.defs(inner)}${inner}</svg>`)});

// ---------- how each creature moves ----------
 // WARP bends a drawing in thin slices. row: sideways shift by height. col: up and down shift by width. Units are drawing units, feet at 0.
 const S=Math.sin,WARP={
  chicken:['col',(u,t)=>u>16?S(t*3)*(u-16)*.12:0],rat:['col',(u,t)=>u>24?S(t*5-u*.13)*(u-24)*.17:0],boar:['col',(u,t)=>u>42?S(t*7)*(u-42)*.3:0],bear:['row',(u,t)=>S(t*1.4)*-u*.016],
  bat:['col',(u,t)=>{const a=Math.abs(u);return a>12?-(a-12)*.5*S(t*11):0},4],spider:['col',(u,t)=>Math.abs(u-5)>34?S(t*7+u)*1.3:0],lizard:['col',(u,t)=>u>34?S(t*3.2-u*.09)*(u-34)*.2:0],kobold:['col',(u,t)=>u>16?S(t*4)*(u-16)*.16:0],
  slime:['row',(u,t)=>S(t*4.4)*-u*.055],toad:['row',(u,t)=>S(t*2)*-u*.012],wisp:['row',(u,t)=>{const a=-u-30;return a>0?S(t*7+a*.11)*a*.11:0},4],troll:['row',(u,t)=>S(t*1.5)*-u*.024],
  skeleton:['row',(u,t)=>S(t*2.6+u*.05)*1.2],ghoul:['row',(u,t)=>S(t*1.9)*-u*.045],sporecap:['row',(u,t)=>S(t*2.6)*-u*.035],dryad:['row',(u,t)=>S(t*1.8+u*.02)*-u*.03],stag:['col',(u,t)=>u>18?S(t*3-u*.1)*(u-18)*.1:0],rotwood:['row',(u,t)=>S(t*1.4)*-u*.022],fireimp:['row',(u,t)=>u<-62?S(t*7+u*.14)*(-62-u)*.14:S(t*2.8)*-u*.012],magmahound:['row',(u,t)=>u<-80?S(t*6+u*.15)*(-80-u)*.13:0],golem:['row',(u,t)=>S(t*1.3)*-u*.014],dragon:['col',(u,t)=>u>16?S(t*2.6-u*.07)*(u-16)*.09:0],scorpion:['row',(u,t)=>u<-52?S(t*2.8)*(-52-u)*.13:0],mummy:['row',(u,t)=>S(t*1.8)*-u*.04],sandworm:['row',(u,t)=>S(t*1.7)*Math.max(0,-u-14)*.07],djinn:['row',(u,t)=>u>-52?S(t*3+u*.1)*(52+u)*.14:0],frostwolf:['col',(u,t)=>u>26?S(t*3.2-u*.08)*(u-26)*.12:0],wraith:['row',(u,t)=>S(t*2.2+u*.05)*1.6+(u>-30?S(t*4+u*.16)*(30+u)*.06:0)],yeti:['row',(u,t)=>S(t*1.7)*-u*.022],harpy:['row',(u,t)=>S(t*2.4)*-u*.018],ghost:['row',(u,t)=>u>-56?S(t*3.4+u*.11)*(56+u)*.13:0],knight:['col',(u,t)=>u>30?S(t*2.6-u*.1)*(u-30)*.24:0],
  wolf:['col',(u,t)=>u<-24?S(t*8)*(-24-u)*.24:0,4],hound:['col',(u,t)=>u<-24?S(t*8)*(-24-u)*.24:0,4],imp:['col',(u,t)=>{const a=Math.abs(u-1);return a>12?-(a-12)*.5*S(t*13):0},4]};
 // eyelids for blinking: x, y, size, colour (and the boss's colour)
 const LID={chicken:[[-13,-40,3,'#fff4ea','#ffd35c']],rat:[[-27,-18,2.8,'#9a7f78','#6d5a78']],boar:[[-42,-34,3.2,'#8b5a3c','#5a4350']],bear:[[-44,-69,3.4,'#7b4a32','#5b5562'],[-30,-69,3.2,'#7b4a32','#5b5562']],bat:[[-9,-57,5.4,'#6f5a8c','#cfc6dc'],[5,-57,5.4,'#6f5a8c','#cfc6dc']],lizard:[[-50,-41,5.4,'#3f9a86','#d8683c']],
  kobold:[[-8,-67,5,'#c07a48','#8f4038']],slime:[[-20,-27,6.4,'#6fbf5a','#c9a23a'],[-6,-28,6.4,'#6fbf5a','#c9a23a']],toad:[[-32,-52,6.2,'#8a9a48','#8a6aa8'],[-9,-55,6.6,'#8a9a48','#8a6aa8']],troll:[[-42,-75,4.4,'#6f9a7a','#8a7a5a'],[-26,-76,4.2,'#6f9a7a','#8a7a5a']],wolf:[[35,-39,2.6,'#a9b2be']]};
 // each kind falls its own way. q runs 0 to 1, p is the pose, o the creature
 const flip=(q,p,o)=>{const f=ease(Math.min(1,q*2.6));p.sy*=1-2*f;p.y-=o.h*.86*f;p.y-=S(Math.min(1,q*2.6)*Math.PI)*14};
 const DIE={
  chicken:(q,p)=>{p.y-=S(Math.min(1,q*1.3)*Math.PI)*36;p.rot+=q*8;p.x+=q*26},rat:flip,spider:(q,p,o)=>{flip(q,p,o);p.sx*=1-.3*Math.min(1,q*1.6)},boar:(q,p)=>{p.rot+=1.3*ease(Math.min(1,q*2.6));p.x+=q*18},
  bear:(q,p,o,fx)=>{p.rot+=1.1*ease(Math.min(1,q*2));p.x+=q*14;if(q>.42)fx.once(o,'thud')},bat:(q,p)=>{p.y+=q*q*16;p.rot+=q*7;p.sx*=1-.4*q;p.sy*=1-.4*q},lizard:(q,p)=>{p.sy*=1-.72*ease(Math.min(1,q*2));p.sx*=1+.16*q},
  kobold:(q,p)=>{p.x+=q*46;p.y-=S(Math.min(1,q*1.5)*Math.PI)*30;p.rot+=Math.min(1,q*1.5)*1.65},slime:(q,p)=>{p.sy*=1-.93*ease(q);p.sx*=1+.8*ease(q)},
  toad:(q,p,o,fx)=>{const f=Math.min(1,q*2.4);p.sx*=1+.42*f;p.sy*=1+.36*f;if(q>.44){p.a=0;fx.once(o,'pop')}},wisp:(q,p,o,fx)=>{const f=1-ease(Math.min(1,q*1.4));p.sx*=f;p.sy*=f;p.y-=q*26;if(q>.6)fx.once(o,'spark')},
  troll:(q,p,o,fx)=>{p.stone=Math.min(.9,q*2.2);if(q>.55){p.a=0;fx.once(o,'crumble')}},skeleton:(q,p,o,fx)=>{p.sy*=1-.8*ease(Math.min(1,q*1.9));fx.once(o,'bones')},ghoul:(q,p,o)=>{p.sink=ease(q)*o.h*1.05;p.x+=S(q*40)*1.6},
  sporecap:(q,p,o,fx)=>{const f=Math.min(1,q*2.2);p.sx*=1+.35*f;p.sy*=1+.3*f;if(q>.42){p.a=0;fx.once(o,'spores')}},dryad:(q,p)=>{p.rot+=1.2*ease(Math.min(1,q*2));p.x+=q*14},stag:(q,p,o,fx)=>{p.a=1-q;p.sx*=1+q*.35;p.y-=q*16;fx.ash(o,q)},rotwood:(q,p,o,fx)=>{p.rot+=1.05*ease(Math.min(1,q*1.8));p.x+=q*12;if(q>.45)fx.once(o,'thud')},fireimp:(q,p,o,fx)=>{const f=1-ease(Math.min(1,q*1.4));p.sx*=f;p.sy*=f;if(q>.5)fx.once(o,'flare')},magmahound:(q,p,o,fx)=>{p.stone=Math.min(.85,q*2);if(q>.55){p.a=0;fx.once(o,'crumble')}},golem:(q,p,o,fx)=>{if(q>.25){p.a=0;fx.once(o,'glass')}},dragon:(q,p,o,fx)=>{p.rot+=.9*ease(Math.min(1,q*1.6));p.x+=q*10;if(q>.5)fx.once(o,'thud');if(q>.7)fx.once(o,'flare')},
  scorpion:(q,p)=>{p.y-=S(Math.min(1,q*1.6)*Math.PI)*16;p.rot+=2.9*ease(Math.min(1,q*2))},mummy:(q,p,o,fx)=>{p.sy*=1-.9*ease(Math.min(1,q*1.6));p.sx*=1+.2*q;fx.sand(o,q)},sandworm:(q,p,o,fx)=>{p.sink=ease(q)*o.h*1.05;p.x+=S(q*40)*2;fx.sand(o,q)},djinn:(q,p,o,fx)=>{const f=1-ease(Math.min(1,q*1.5));p.sx*=f;p.sy*=1+q*.5;p.y-=q*50;if(q>.5)fx.once(o,'spark')},
  frostwolf:(q,p)=>{p.rot+=1.25*ease(Math.min(1,q*2.4));p.x+=q*18},harpy:(q,p)=>{p.y-=S(Math.min(1,q*1.2)*Math.PI)*24;p.rot-=q*3.4;p.x+=q*30},yeti:(q,p,o,fx)=>{p.rot+=1.05*ease(Math.min(1,q*2));p.x+=q*12;if(q>.42)fx.once(o,'thud')},wraith:(q,p,o,fx)=>{p.stone=Math.min(.7,q*2);if(q>.45){p.a=0;fx.once(o,'shatter')}},
  ghost:(q,p)=>{p.y-=q*46;p.sy*=1+q*.6;p.sx*=1-q*.6;p.a=1-q},knight:(q,p,o,fx)=>{p.sy*=1-.24*ease(Math.min(1,q*3));p.rot-=.12*Math.min(1,q*3);p.stone=.7*q;fx.ash(o,q)}};

 // ---------- turning a flat drawing into a lit one ----------
 function polish(im,w,h,u,L,o={}){
  const src=cvs(w,h);src.getContext('2d').drawImage(im,0,0,w,h);
  const sil=col=>{const c=cvs(w,h),g=c.getContext('2d');g.drawImage(src,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,w,h);return c};
  const edge=(col,dx,dy)=>{const c=sil(col),g=c.getContext('2d');g.globalCompositeOperation='destination-out';g.drawImage(src,dx,dy);return c};
  const dir=L.sun[0]>240?-1:1,body=cvs(w,h),b=body.getContext('2d');b.drawImage(src,0,0);
  // painterly grain, for the drawn ones
  if(!o.box){b.globalCompositeOperation='overlay';b.globalAlpha=.3;b.fillStyle=b.createPattern(noise(),'repeat');b.fillRect(0,0,w,h);
  b.globalCompositeOperation='saturation';b.globalAlpha=.2;b.fillStyle='#ff0000';b.fillRect(0,0,w,h);b.globalAlpha=1}
  // colour of the place, stronger toward the feet
  b.globalCompositeOperation='multiply';b.globalAlpha=1;const g=b.createLinearGradient(0,h*.25,0,h);g.addColorStop(0,'#fff');g.addColorStop(1,o.box?'#e9e0ec':'#c9b6d0');b.fillStyle=g;b.fillRect(0,0,w,h);if(o.box){b.globalCompositeOperation='soft-light';b.globalAlpha=.22;b.fillStyle='#fff6e0';b.fillRect(0,0,w,h);b.globalAlpha=1}
  b.globalCompositeOperation='source-atop';b.globalAlpha=.1;b.fillStyle=L.amb;b.fillRect(0,0,w,h);
  // soft core shadow on the far side, warm rim on the lit side
  b.globalAlpha=.115;for(let i=1;i<=4;i++)b.drawImage(edge(L.amb,-dir*i*1.25*u,-i*1.05*u),0,0);
  b.globalCompositeOperation='lighter';b.globalAlpha=.13;for(let i=1;i<=3;i++)b.drawImage(edge(L.rim,dir*i*.5*u,i*.62*u),0,0);
  b.globalCompositeOperation='destination-in';b.globalAlpha=1;b.drawImage(src,0,0);
  const out=cvs(w,h),q=out.getContext('2d'),dark=sil('#1d0c22'),R=(o.line||1.25)*u;
  q.globalAlpha=.9;for(let i=0;i<16;i++)q.drawImage(dark,Math.cos(i*TAU/16)*R,Math.sin(i*TAU/16)*R);q.globalAlpha=1;q.drawImage(body,0,0);
  return{c:out,white:sil('#ffffff'),sil};
 }

 function make(cv,opt={}){
  let quality=3,lag=0,seen=0; // drops the resolution a step when a device can't keep up
  const ctx=cv.getContext('2d');let pw=0,ph=0,k=1,ox=0,oy=0,cache=new Map(),set=null,bg=null,old=null,fade=1,fore=null,job=0,now=0,shake=0,flash=0,flashCol='#ffffff',warm=0;
  let foes=new Map(),dead=[],mins=new Map(),parts=[],shots=[],texts=[],anims=new Map(),heroPos=[HX,HY,HS],lure=0;
  const ro=new ResizeObserver(fit);ro.observe(cv);
  function fit(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const d=Math.min(devicePixelRatio||1,quality,1700/w),a=Math.round(w*d),b=Math.round(h*d);if(a===pw&&b===ph)return;pw=cv.width=a;ph=cv.height=b;k=Math.max(pw/W,ph/H);ox=(pw-W*k)/2;oy=ph-H*k;cache.clear();if(set)paint()}
  const L=()=>LIGHT[set.place]||LIGHT.town;

  // ---------- sprites ----------
  function sprite(key,inner,box,s,o){const id=key+'|'+set.place+'|'+s;let r=cache.get(id);if(r)return r;r={box,s,ready:false,tints:{}};cache.set(id,r);if(cache.size>90)cache.delete(cache.keys().next().value);
   const u=s*k,w=Math.ceil(box[2]*u),h=Math.ceil(box[3]*u),l=L();(o&&o.load?o.load():pic(o&&o.box&&'game/mob/'+o.box[0])).then(a=>{if(!a)return svgImg(typeof inner==='function'?inner():inner,box,w,h);const c=cvs(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high';const q=o.box;g.drawImage(a,(q[1]-box[0])*u,(q[2]-box[1])*u,q[3]*u,q[4]*u);return c}).then(im=>{Object.assign(r,polish(im,w,h,u,l,o));r.ready=true}).catch(()=>{r.failed=true});return r}
  const HB=[-84,-168,196,186],MB=[-104,-146,200,162];
  const PARTS=['back','leg0','leg1','base','arm','front','head','blink'];
  // a painted hero is a body, the weapon arm in front of it, and the arm's dark outline behind it
  function paintedHero(){return set.bare?null:painting(set.race,set.cls,set.look,heroPos[2],o=>{if(next===o||hs===o||!hs)next=heroSprites()})}
  function painting(race,cls,look,scale,fail){const j=Hero.get(race,cls,look);if(!j)return null;const[x,y,w,h]=j.box,B=[x-6,y-6,w+12,h+12],n='P'+race+cls+(look?JSON.stringify(look):''),k=Art.SK[race],one=(p,line)=>sprite(n+p+line,'',B,scale,{box:['',x,y,w,h],line,load:()=>j.wait.then(a=>a[p])});
   const o={painted:1,body:one('body',1.1),armBack:one('arm',1.1),arm:one('arm',.02),sx:k.sx,sy:k.sy,robe:['mage','warlock','cleric'].includes(cls),legs:j.legs,pv:j.pivot||[10*k.sx,-46*k.sy]};j.wait.catch(()=>fail&&fail(o));return o}
  function heroSprites(){const P=paintedHero();if(P)return P;const q=Art.hero(set.race,set.cls,{bare:set.bare,parts:1,look:set.look}),n=set.race+set.cls+(set.bare||'')+(set.look?JSON.stringify(set.look):''),o={};for(const p of PARTS)o[p]=sprite(n+p,q[p],HB,heroPos[2]);for(const p of['sx','sy','sway','robe'])o[p]=q[p];return o}
  const hsReady=o=>o&&(o.painted?['body','armBack','arm']:PARTS).every(p=>o[p].ready);
  const mobSprite=(kind,elite,s)=>sprite(kind+(elite?1:0),()=>Art.MOB[kind](elite),MB,s,{box:Art.PORTRAIT[kind+(elite?1:'')],line:1.05}),minSprite=kind=>sprite('m'+kind,()=>Art.MINION[kind](),[-64,-76,134,92],.8,{box:Art.PETPIC[kind],line:1.05});
  let hs=null,next=null,stride=0,blinkAt=2,blinkEnd=0;
  const mixer=cvs(1,1);
  // draw one picture, in slices when it bends
  function slices(img,X,Y,w,h,r,warp,t){if(!warp||still){ctx.drawImage(img,0,0,w,h,X,Y,w,h);return}const s=r.s*k,row=warp[0]==='row',L=row?h:w,N=Math.max(20,Math.round(L/(warp[2]||13)));
   for(let i=0;i<N;i++){const a=Math.floor(i*L/N),b=Math.min(L,Math.floor((i+1)*L/N)+1);if(row){const dx=warp[1](r.box[1]+(a+b)/2/s,t)*s;ctx.drawImage(img,0,a,w,b-a,X+dx,Y+a,w,b-a)}else{const dy=warp[1](r.box[0]+(a+b)/2/s,t)*s;ctx.drawImage(img,a,0,b-a,h,X+a,Y+dy,b-a,h)}}}
  function blit(r,x,y,o={}){ // o: rot, sx, sy, a, white, tint, stone, sink, warp, t, lids
   if(!r||!r.ready||o.a===0)return;const s=r.s*k;ctx.save();if(o.sink){ctx.beginPath();ctx.rect(0,0,pw,Y(y)+2);ctx.clip()}ctx.translate(ox+x*k,oy+(y+(o.sink||0))*k);if(o.rot)ctx.rotate(o.rot);ctx.scale(o.sx||1,o.sy||1);const al=ctx.globalAlpha=o.a===undefined?1:o.a;
   const X0=r.box[0]*s,Y0=r.box[1]*s,w=r.c.width,h=r.c.height,tint=c=>r.tints[c]=r.tints[c]||r.sil(c),over=[o.tint&&[tint(o.tint[0]),o.tint[1]],o.stone&&[tint('#7d7f88'),o.stone],o.white>0&&[r.white,o.white]].filter(Boolean);let im=r.c;
   // overlays are mixed first, so the slices of a bending body never show seams
   if(over.length){if(mixer.width<w)mixer.width=w;if(mixer.height<h)mixer.height=h;const g=mixer.getContext('2d');g.globalAlpha=1;g.clearRect(0,0,w+2,h+2);g.drawImage(r.c,0,0);for(const[m,a]of over){g.globalAlpha=Math.min(1,a);g.drawImage(m,0,0)}im=mixer}
   slices(im,X0,Y0,w,h,r,o.warp,o.t);if(o.lids){ctx.globalAlpha=al;for(const[lx,ly,lr,lc]of o.lids){ctx.fillStyle=lc;ctx.beginPath();ctx.arc(lx*s,ly*s,lr*s,0,TAU);ctx.fill();ctx.strokeStyle='#1d0c22a0';ctx.lineWidth=.9*s;ctx.beginPath();ctx.arc(lx*s,(ly-lr*.5)*s,lr*.95*s,.5,2.64);ctx.stroke()}}
   ctx.restore()}

  // ---------- backdrop ----------
  // painted backdrops are 5:3 pictures lined up with the drawn ones; if one can't load, the drawn scene is used
  const pics={};
  function pic(u){if(!u)return Promise.resolve(null);return pics[u]=pics[u]||new Promise(ok=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>{delete pics[u];ok(null)};i.src=u})}
  function paint(){if(!pw||!set)return;const me=++job,l=L(),inner=Art.BG[set.place]()+(set.place==='town'?[0,1,2].map(i=>Art.shop(i,['trader','smith','apothecary'][i]===set.shop)).join(''):'');next=heroSprites();
   pic(Art.PAINTED[set.place]).then(art=>art||svgImg(inner,[0,0,W,H],Math.ceil(W*k),Math.ceil(H*k))).then(async im=>{if(me!==job)return;const painted=!!Art.PAINTED[set.place]&&im.src?.endsWith(Art.PAINTED[set.place]),signs=painted&&set.place==='town'?await svgImg([0,1,2].map(i=>Art.sign(i,['trader','smith','apothecary'][i]===set.shop)).join(''),[0,0,W,H],Math.ceil(W*k),Math.ceil(H*k)):null;if(me!==job)return;
    const c=cvs(pw,ph),g=c.getContext('2d'),T=(f)=>{g.save();g.translate(ox,oy);g.scale(k,k);f();g.restore()};g.imageSmoothingQuality='high';g.drawImage(im,ox,oy,W*k,H*k);
    let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
    if(signs)g.drawImage(signs,ox,oy,W*k,H*k);
    if(!painted)T(()=>{
     // haze between far and near
     let q=g.createLinearGradient(0,96,0,196);q.addColorStop(0,rgba(l.haze,0));q.addColorStop(.72,rgba(l.haze,l.mist===undefined?.34:l.mist));q.addColorStop(1,rgba(l.haze,0));g.fillStyle=q;g.fillRect(0,96,W,100);
     // ground: darker toward the viewer, a pool of light in the middle
     q=g.createLinearGradient(0,176,0,H);q.addColorStop(0,rgba(l.amb,0));q.addColorStop(1,rgba(l.amb,.42));g.fillStyle=q;g.fillRect(0,176,W,H-176);
     g.globalCompositeOperation='soft-light';q=g.createRadialGradient(200,0,0,200,0,170);q.addColorStop(0,rgba(l.rim,.75));q.addColorStop(1,rgba(l.rim,0));g.save();g.translate(0,206);g.scale(1,.24);g.fillStyle=q;g.fillRect(0,-200,W,400);g.restore();g.globalCompositeOperation='source-over';
     if(l.ground==='grass')for(let i=0;i<330;i++){const y=177+Math.pow(i/330,1.15)*56,x=R()*W,z=.5+(y-176)/52,ln=(3.5+R()*5)*z;if(l.path){const[a,b]=l.path(y);if(Math.abs(x-a)<b*(.85+R()*.3))continue}
      g.strokeStyle=rgba(l.blades[Math.floor(R()*3)],.85);g.lineWidth=.75*z;g.lineCap='round';g.beginPath();for(const s of[-1,.2,1]){g.moveTo(x,y);g.quadraticCurveTo(x+s*ln*.15,y-ln*.6,x+s*ln*.5+R()*1.5,y-ln*(1-Math.abs(s)*.25))}g.stroke();
      if(R()<.06&&!['bear','skeleton','ghoul','wisp'].includes(set.place)){g.fillStyle=['#fff4d8','#ffd35c','#f29aa8'][Math.floor(R()*3)];const r=1.1*z;for(let a=0;a<5;a++){g.beginPath();g.arc(x+Math.cos(a*1.257)*r,y-ln+Math.sin(a*1.257)*r,r*.72,0,TAU);g.fill()}g.fillStyle='#e08a2c';g.beginPath();g.arc(x,y-ln,r*.6,0,TAU);g.fill()}}
     else for(let i=0;i<(l.ground==='rock'?70:46);i++){const y=182+R()*50,x=R()*W,z=(.4+(y-176)/50)*(1+R()*1.6);g.fillStyle=rgba(l.amb,.5);g.beginPath();g.ellipse(x+.7*z,y+.7*z,2.5*z,1.3*z,0,0,TAU);g.fill();g.fillStyle=rgba(l.haze,.42);g.beginPath();g.ellipse(x,y,2.3*z,1.3*z,0,0,TAU);g.fill();g.fillStyle=rgba(l.rim,.4);g.beginPath();g.ellipse(x-.6*z,y-.45*z,1.2*z,.5*z,0,0,TAU);g.fill()}
     // the sun and its rays
     const[sx,sy,col,sr]=l.sun;g.globalCompositeOperation='screen';q=g.createRadialGradient(sx,sy,0,sx,sy,sr);q.addColorStop(0,rgba(col,.72));q.addColorStop(.25,rgba(col,.32));q.addColorStop(1,rgba(col,0));g.fillStyle=q;g.fillRect(0,0,W,H);
     if(l.rays){q=g.createRadialGradient(sx,sy,0,sx,sy,40);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(.5,rgba(col,.75));q.addColorStop(1,rgba(col,0));g.fillStyle=q;g.fillRect(sx-40,sy-40,80,80)}
     if(l.rays||l.shaft)for(let i=0;i<(l.shaft?6:11);i++){const a=l.shaft?1.571+(i-2.5)*.15:i*TAU/11+.2,w=(l.shaft?.045:.05)+R()*.05,ln=sr*(l.shaft?1.3:1.35);q=g.createRadialGradient(sx,sy,l.shaft?30:14,sx,sy,ln);q.addColorStop(0,rgba(col,l.shaft?.3:.2));q.addColorStop(1,rgba(col,0));g.fillStyle=q;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+Math.cos(a-w)*ln,sy+Math.sin(a-w)*ln);g.lineTo(sx+Math.cos(a+w)*ln,sy+Math.sin(a+w)*ln);g.fill()}
     g.globalCompositeOperation='source-over'});
    // richer colour, grain and vignette over everything
    if(!painted){g.globalCompositeOperation='saturation';g.globalAlpha=.2;g.fillStyle='#ff0000';g.fillRect(0,0,pw,ph);
    g.globalCompositeOperation='overlay';g.globalAlpha=.2;g.save();g.scale(Math.max(1,k*.8),Math.max(1,k*.8));g.fillStyle=g.createPattern(noise(),'repeat');g.fillRect(0,0,pw,ph);g.restore()}g.globalAlpha=1;g.globalCompositeOperation='multiply';
    const v=g.createRadialGradient(pw/2,ph*.55,ph*.35,pw/2,ph*.55,pw*.66);v.addColorStop(0,'#ffffff');v.addColorStop(1,'#8f7898');g.fillStyle=v;g.fillRect(0,0,pw,ph);
    // out-of-focus foreground
    const f=cvs(pw*1.08,ph),h=f.getContext('2d');h.translate(ox+pw*.04,oy);h.scale(k,k);const far=9000;h.shadowOffsetX=far;h.shadowBlur=5*k;h.shadowColor=rgba(l.tone,.92);h.fillStyle='#000';const D=-far/k;
    if(l.fg==='rock'){for(const[x,w,y]of[[-6,38,196],[26,24,214],[404,44,190],[372,22,216]]){h.beginPath();h.moveTo(D+x-w,H+8);h.quadraticCurveTo(D+x-w*.2,y+14,D+x,y);h.quadraticCurveTo(D+x+w*.3,y+16,D+x+w,H+8);h.fill()}}
    else for(let i=0;i<34;i++){const left=i%2,x=left?R()*62-14:414-R()*66,ln=14+R()*26*(1-(left?x:400-x)/90),b=(R()-.5)*20;h.beginPath();h.moveTo(D+x-2.6,H+6);h.quadraticCurveTo(D+x-1,H-ln*.6,D+x+b,H-ln);h.quadraticCurveTo(D+x+3,H-ln*.5,D+x+3,H+6);h.fill()}
    if(l.fg==='leaf')for(let i=0;i<22;i++){const left=i%2,x=left?R()*74-12:412-R()*74,y=R()*24-10;h.beginPath();h.ellipse(D+x,y,9,4.4,R()*3,0,TAU);h.fill()}
    old=bg;fade=bg&&!still?0:1;bg=c;fore=painted?null:f}).catch(()=>{})}

  // ---------- particles ----------
  const cap=360;function add(p){if(parts.length>=cap||document.hidden)return;p.t=0;p.vx=p.vx||0;p.vy=p.vy||0;p.g=p.g||0;p.a=p.a===undefined?1:p.a;p.rot=p.rot||0;p.vr=p.vr||0;p.d=p.d||0;p.life=p.life||.7;parts.push(p);return p}
  const spray=(n,x,y,o)=>{if(still)n=Math.ceil(n/4);for(let i=0;i<n;i++){const a=o.dir===undefined?rnd(0,TAU):o.dir+rnd(-1,1)*(o.arc||.6),v=rnd(.35,1)*(o.v||60);add({...o,x:x+rnd(-1,1)*(o.sx||0),y:y+rnd(-1,1)*(o.sy||0),vx:Math.cos(a)*v+(o.vx||0),vy:Math.sin(a)*v+(o.vy||0),r:o.r*rnd(.6,1.3),life:(o.life||.6)*rnd(.6,1.2),rot:rnd(0,TAU),vr:rnd(-1,1)*(o.vr||0),col:Array.isArray(o.col)?o.col[Math.floor(Math.random()*o.col.length)]:o.col})}};
  const sparks=(x,y,col,n=12,v=130)=>{spray(n,x,y,{k:'spark',col,v,r:1.5,life:.38,g:160,d:2});add({k:'glow',x,y,r:24,r1:4,col:Array.isArray(col)?col[0]:col,life:.2,a:.9})};
  const boom=(x,y,cols,s=1)=>{add({k:'glow',x,y,r:52*s,r1:20*s,col:cols[0],life:.34});add({k:'glow',x,y,r:26*s,r1:8*s,col:'#ffffff',life:.2});spray(18*s,x,y,{k:'glow',col:cols,v:120*s,r:5,life:.55,d:2.6,g:-30});spray(12*s,x,y,{k:'spark',col:cols[1]||cols[0],v:200*s,r:1.7,life:.45,g:200,d:1.6});spray(6*s,x,y,{k:'smoke',col:'#4a3440',v:34*s,r:15*s,grow:1.7,life:.9,a:.5,g:-26,d:2});add({k:'ring',x,y,r:8,r1:58*s,col:cols[0],life:.42,w:5})};
  const beam=(x,y,col,w=16,life=.9)=>add({k:'beam',x,y,r:w,col,life});
  const DEBRIS={gatekeeper:['shard',['#b8a888','#6a7a5a','#8a8478']],prism:['shard',['#c080ff','#70e8ff','#ffffff']],tyrant:['spark',['#8ad8ff','#ffffff','#ffd070']],sporecap:['dot',['#c86ae8','#f0c8ff','#e8dcc0']],dryad:['leaf',['#8ac83c','#5a8a2c','#8a6a44']],stag:['smoke',['#5a4a90']],rotwood:['shard',['#a86a3c','#6a3c20','#e89a7a']],fireimp:['glow',['#ff8a2c','#ffd060']],magmahound:['shard',['#3a3440','#ff7a2c','#5a5460']],golem:['shard',['#2c2838','#6a608a','#ff8a4a']],dragon:['glow',['#ff6a2c','#ffb040']],scorpion:['shard',['#e89a2c','#3a2c30','#ffd070']],mummy:['smoke',['#d8b888']],sandworm:['shard',['#d8a868','#8a6070','#f0d098']],djinn:['star',['#7cc8ff','#ffd070','#c8a0ff']],frostwolf:['shard',['#d8f4ff','#8ad0f8','#ffffff']],harpy:['feather',['#4a6288','#2c3c58','#e8eef4']],wraith:['shard',['#7ce8ff','#c8fbff','#2f8fc8']],yeti:['smoke',['#e8eef8']],chicken:['feather',['#fff4ea','#f3ddd2','#ffffff']],bat:['feather',['#6f5a8c','#4d3d68']],rat:['smoke',['#a08a84']],boar:['leaf',['#6a9c42','#8b5a3c']],bear:['smoke',['#9a7a64']],spider:['shard',['#d8607a','#54486a']],lizard:['shard',['#3f9a86','#c9e0a0','#f0a046']],kobold:['shard',['#ffcf5a','#c07a48']],slime:['bubble',['#a8f078','#6fbf5a']],toad:['bubble',['#c8d878','#8a9a48']],wisp:['star',['#b8f8ff','#58d8e8']],troll:['leaf',['#7fa03c','#6a4a34']],skeleton:['shard',['#eee6d4','#b4a890']],ghoul:['smoke',['#7a8a70']],ghost:['smoke',['#bfe0ee']],knight:['shard',['#efe4c8','#5c6478']]};
  function debris(f,x,y,n){const[k2,col]=DEBRIS[f.kind];spray(n,x,y,{k:k2,col,v:k2==='smoke'?30:85,r:k2==='smoke'?9:3.4,grow:1.6,life:1,g:k2==='feather'?26:k2==='smoke'?-14:190,d:k2==='feather'?2.6:1,vr:7,a:k2==='smoke'?.5:1,sx:10,sy:8})}
  const chance=(rate,dt)=>Math.random()<rate*dt;
  const mist=(rate,dt,col,y0,y1,a=.16)=>{if(chance(rate,dt)){const r=rnd(26,46);add({k:'smoke',x:Math.random()<.5?-30:rnd(0,W),y:rnd(y0,y1),vx:rnd(6,15),r,grow:1.5,life:8,a,col})}};
  function ambient(dt){if(still)return;const P=set.place,l=L();
   if(P==='tower1'){if(chance(9,dt)){const m=l.lamps[Math.floor(Math.random()*3)];add({k:'spark',x:m[0]+rnd(-8,8),y:m[1]-4,vy:rnd(-46,-20),vx:rnd(-6,6),r:1.3,life:1.1,col:'#ffb050'})}if(chance(2,dt))add({k:'glow',x:rnd(0,W),y:rnd(90,210),vx:rnd(-6,6),vy:rnd(-5,3),r:rnd(1.2,2.2),life:4,col:'#fff0b0',a:.7,sway:12})}
   if(P==='tower2'&&chance(7,dt))add({k:Math.random()<.3?'star':'glow',x:rnd(0,W),y:rnd(60,215),vy:rnd(-9,-2),vx:rnd(-3,3),r:rnd(1.4,3),life:3.2,col:Math.random()<.5?'#d8b0ff':'#9af0ff',a:.85,sway:6})
   if(P==='tower3'){mist(.8,dt,'#8aa0d8',150,200,.12);if(chance(2.4,dt))add({k:'glow',x:rnd(0,W),y:rnd(20,120),vx:rnd(-4,4),vy:rnd(-1,2),r:rnd(1,2),life:3,col:'#d8f0ff',a:.8,blink:1})}
   if(P==='slime'){mist(.9,dt,'#d8e8a8',150,215);if(chance(7,dt))add({k:'bubble',x:rnd(110,295),y:rnd(182,194),vy:rnd(-13,-5),r:rnd(1.4,3.6),life:1.6,col:'#c8f07a'});if(chance(4,dt))add({k:'glow',x:rnd(0,W),y:rnd(110,215),vx:rnd(-6,6),vy:rnd(-5,2),r:rnd(1.2,2.4),life:3.6,col:'#e8ffa0',a:.8,sway:9})}
   if(P==='toad'){mist(.6,dt,'#ffe0d8',150,185,.14);if(chance(1.7,dt))add({k:'ring',x:rnd(20,380),y:rnd(166,182),r:1,r1:11,col:'#d8fff4',life:1.1,w:1.2,flat:1});if(chance(4.5,dt))add({k:'glow',x:rnd(0,W),y:rnd(110,215),vx:rnd(-9,9),vy:rnd(-7,5),r:rnd(1.6,2.8),life:4,col:'#ffe69a',a:.9,sway:14,blink:1})}
   if(P==='wisp'){mist(1.1,dt,'#8ab8e0',150,215);if(chance(6,dt)){const m=l.lamps[Math.floor(Math.random()*4)];add({k:'glow',x:m[0]+rnd(-8,8),y:m[1]+rnd(-6,6),vy:rnd(-14,-5),r:rnd(1.2,2.6),life:2.2,col:m[2],sway:9})}}
   if(P==='troll'){mist(.5,dt,'#f0f4c8',160,200,.14);if(chance(1.4,dt))add({k:'leaf',x:rnd(0,W),y:120,vx:rnd(2,12),vy:rnd(14,24),r:rnd(2.4,3.6),life:6,col:['#8fb04e','#c0b84e'][Math.floor(Math.random()*2)],vr:2.4,rot:rnd(0,6),sway:16});if(chance(5,dt))add({k:'glow',x:rnd(110,300),y:rnd(60,205),vy:rnd(3,8),r:rnd(1.2,2.4),life:4,col:'#fbffb0',a:.8,sway:8});if(chance(.9,dt))add({k:'drip',x:rnd(130,270),y:140,vy:10,g:230,r:1.4,life:.95,col:'#c8fff0'})}
   if(P==='skeleton'){mist(1.2,dt,'#b8a8d8',168,220);if(chance(3,dt))add({k:'glow',x:rnd(0,W),y:rnd(120,210),vy:rnd(-8,-2),vx:rnd(-4,4),r:rnd(1.2,2.4),life:4,col:'#d8c8ff',a:.7,sway:9})}
   if(P==='ghoul'){mist(1.1,dt,'#c88a78',170,222,.17);if(chance(5,dt))add({k:'glow',x:rnd(0,W),y:rnd(180,230),vx:rnd(-3,9),vy:rnd(-22,-9),r:rnd(1,2.2),life:4.4,col:'#ff9a5a',sway:11});if(chance(.5,dt))add({k:'leaf',x:rnd(-20,W),y:40,vx:rnd(14,26),vy:rnd(16,24),r:3,life:8,col:'#6a3a34',vr:3,sway:18})}
   if(P==='ghost'){mist(1,dt,'#a8c8f0',165,215);if(chance(8,dt))add({k:'glow',x:rnd(130,275),y:rnd(40,205),vx:rnd(-3,3),vy:rnd(2,7),r:rnd(1,2.2),life:4.4,col:'#d8f4ff',a:.8,sway:7})}
   if(P==='frostwolf'||P==='yeti'||P==='harpy'){const w=P==='harpy'?38:12;if(chance(P==='harpy'?7:16,dt))add({k:'dot',x:rnd(-60,W),y:-6,vx:rnd(w*.6,w*1.5),vy:rnd(20,38),r:rnd(.8,2.1),life:9,col:'#ffffff',a:.9,sway:12});mist(P==='harpy'?1.1:.7,dt,P==='harpy'?'#c0ccd8':'#e8f2ff',150,212);if(P==='yeti'&&chance(3,dt))add({k:'glow',x:rnd(0,W),y:rnd(10,60),vx:rnd(-6,6),r:rnd(1.4,3),life:3,col:'#8affc0',a:.6,sway:8});if(P==='harpy'&&chance(.7,dt))add({k:'feather',x:rnd(-20,W),y:-6,vx:rnd(14,34),vy:rnd(14,24),r:3.6,life:9,col:'#5a7298',vr:2,rot:rnd(0,6),sway:22})}
   if(P==='scorpion'||P==='sandworm'){if(chance(9,dt))add({k:'dot',x:-6,y:rnd(110,222),vx:rnd(34,70),vy:rnd(-3,5),r:rnd(.7,1.6),life:7,col:P==='scorpion'?'#ffe8b0':'#ffc89a',a:.8,sway:7});mist(.8,dt,P==='scorpion'?'#f0d090':'#e8a078',175,220,.15)}
   if(P==='mummy'){for(const m of l.lamps)if(chance(14,dt))add({k:'glow',x:m[0]+rnd(-4,4),y:m[1]+rnd(-2,6),vx:rnd(-4,4),vy:rnd(-40,-20),r:rnd(3,5.4),r1:.6,life:rnd(.35,.65),col:Math.random()<.3?'#fff0b0':'#ff9a3c'});if(chance(4,dt))add({k:'dot',x:rnd(0,W),y:rnd(20,200),vx:rnd(-4,4),vy:rnd(3,9),r:rnd(.6,1.3),life:5,col:'#ffe0a0',a:.7,sway:7})}
   if(P==='djinn'){for(const m of l.lamps)if(chance(9,dt))add({k:'glow',x:m[0]+rnd(-3,3),y:m[1]+rnd(-2,4),vy:rnd(-30,-14),r:rnd(2,4),r1:.5,life:rnd(.35,.6),col:'#ffb050'});if(chance(2,dt))add({k:'star',x:rnd(0,W),y:rnd(6,70),r:rnd(2.4,4.5),life:1,col:'#f4e8ff'});if(chance(3,dt))add({k:'glow',x:rnd(0,W),y:rnd(120,210),vx:rnd(-6,6),vy:rnd(-8,2),r:rnd(1.2,2.6),life:4,col:'#ffd890',a:.8,sway:12,blink:1})}
   if(P==='sporecap'){if(chance(9,dt))add({k:'glow',x:rnd(0,W),y:rnd(60,215),vx:rnd(-6,6),vy:rnd(-10,-2),r:rnd(1.2,3),life:4.6,col:Math.random()<.5?'#c8a8ff':'#8affee',a:.85,sway:12});mist(.7,dt,'#7ad0d0',165,215,.13)}
   if(P==='dryad'){if(chance(1.6,dt))add({k:'leaf',x:rnd(0,W),y:-6,vx:rnd(-6,14),vy:rnd(14,24),r:rnd(2.6,4),life:10,col:['#9ad04e','#e89ac0','#c8e06a'][Math.floor(Math.random()*3)],vr:2.4,rot:rnd(0,6),sway:18});if(chance(6,dt))add({k:'glow',x:rnd(0,W),y:rnd(80,210),vy:rnd(-7,2),vx:rnd(-5,5),r:rnd(1.2,2.6),life:4,col:'#e8ffb0',a:.85,sway:10,blink:1})}
   if(P==='stag'){mist(1.5,dt,'#b0a8d0',150,218,.18);if(chance(3,dt))add({k:'glow',x:rnd(120,260),y:rnd(20,200),vy:rnd(2,7),r:rnd(1,2.2),life:5,col:'#e8e8ff',a:.7,sway:7})}
   if(P==='rotwood'){mist(1,dt,'#c8b860',160,215,.15);if(chance(4,dt))add({k:'glow',x:rnd(0,W),y:rnd(110,215),vx:rnd(-8,8),vy:rnd(-6,4),r:rnd(1.2,2.4),life:3.6,col:'#f0f08a',a:.8,sway:12,blink:1})}
   if(P==='fireimp'||P==='magmahound'||P==='dragon'||P==='golem'){const n=P==='golem'?5:P==='magmahound'?11:15;if(chance(n,dt))add({k:'glow',x:rnd(0,W),y:236,vx:rnd(-10,16),vy:rnd(-58,-24),r:rnd(1,2.8),r1:.4,life:rnd(3,5),col:Math.random()<.4?'#ffd060':'#ff7a2c',a:.95,sway:14});if(P!=='golem'&&chance(3,dt))add({k:'dot',x:rnd(-20,W),y:-6,vx:rnd(6,18),vy:rnd(14,26),r:rnd(.8,1.8),life:9,col:'#8a7a80',a:.7,sway:14});if(P==='dragon'||P==='fireimp')mist(.7,dt,'#c86a50',165,218,.13);if(P==='golem'&&chance(1.6,dt))add({k:'star',x:rnd(10,390),y:rnd(30,180),r:rnd(3,5),life:.7,col:'#ffe8d8'})}
   if(P==='wraith'){mist(1.2,dt,'#a8e8ff',165,218);if(chance(6,dt))add({k:'glow',x:rnd(0,W),y:rnd(40,205),vy:rnd(3,9),vx:rnd(-4,4),r:rnd(1,2.4),life:4.2,col:'#c8f8ff',a:.85,sway:8});if(chance(2,dt))add({k:'star',x:rnd(10,390),y:rnd(30,200),r:rnd(3,5.5),life:.8,col:'#ffffff'})}
   if(P==='knight'){mist(.8,dt,'#6a8a88',178,220);for(const m of l.lamps)if(chance(16,dt))add({k:'glow',x:m[0]+rnd(-4,4),y:m[1]+rnd(-2,8),vx:rnd(-4,4),vy:rnd(-44,-22),r:rnd(3,5.4),r1:.6,life:rnd(.35,.65),col:Math.random()<.3?'#e8ffc8':'#58f090'})}
   if(P==='town'){if(chance(5,dt))add({k:'smoke',x:238+rnd(-2,2),y:50,vx:rnd(4,11),vy:-13,r:5,grow:3.4,life:3.4,a:.42,col:'#f3e9ee'});if(chance(3,dt))add({k:'glow',x:rnd(0,W),y:rnd(90,215),vx:rnd(-5,5),vy:rnd(-7,-1),r:rnd(1.2,2.6),life:3.5,col:'#ffe9a8',a:.8,sway:9})}
   if(P==='chicken'){if(chance(6,dt))add({k:'glow',x:rnd(0,W),y:rnd(110,215),vx:rnd(4,12),vy:rnd(-7,-1),r:rnd(1.2,2.6),life:4,col:'#ffe6a0',a:.85,sway:10});if(chance(.55,dt))add({k:'feather',x:rnd(60,W),y:-6,vx:rnd(-10,4),vy:rnd(13,20),r:3.4,life:9,col:'#fff6ec',vr:1.4,rot:rnd(0,6),sway:22,a:.9})}
   if(P==='rat'){if(chance(7,dt))add({k:'dot',x:-6,y:rnd(80,215),vx:rnd(26,46),vy:rnd(-2,6),r:rnd(.7,1.4),life:9,col:'#f6dfa4',a:.8,sway:9});if(chance(1.4,dt))add({k:'glow',x:rnd(0,W),y:rnd(150,210),vy:-4,vx:5,r:2.2,life:4,col:'#ffe0a8',a:.6,sway:8})}
   if(P==='boar'){if(chance(1.7,dt))add({k:'leaf',x:rnd(-20,W),y:-6,vx:rnd(6,18),vy:rnd(15,25),r:rnd(2.6,4),life:10,col:['#7fb04e','#b9c04e','#d99a44'][Math.floor(Math.random()*3)],vr:2.4,rot:rnd(0,6),sway:18});if(chance(5,dt))add({k:'glow',x:rnd(90,320),y:rnd(90,205),vy:rnd(-6,3),vx:rnd(-4,4),r:rnd(1.2,2.5),life:3.6,col:'#f4ffb0',a:.8,sway:8})}
   if(P==='bear'&&chance(3.4,dt))add({k:'glow',x:rnd(0,W),y:rnd(130,218),vx:rnd(-7,7),vy:rnd(-7,4),r:rnd(2.2,3.6),life:4.4,col:'#ffe25a',a:1,sway:14,blink:1});
   if(P==='bat'){if(chance(8,dt)){const m=l.lamps[Math.floor(Math.random()*3)];add({k:'glow',x:m[0]+rnd(-16,16),y:m[1]+rnd(-4,10),vx:rnd(-4,4),vy:rnd(-15,-6),r:rnd(1.2,2.8),life:3.4,col:'#7ff5dc',a:.95,sway:9})}if(chance(.9,dt))add({k:'drip',x:[98,38,328,158][Math.floor(Math.random()*4)],y:84,vy:8,g:230,r:1.5,life:.95,col:'#c8fff4'})}
   if(P==='spider'){if(chance(5,dt))add({k:'glow',x:rnd(0,W),y:rnd(20,210),vx:rnd(-5,5),vy:rnd(2,8),r:rnd(1,2.3),life:4.4,col:'#eacbff',a:.7,sway:10})}
   if(P==='lizard'){if(chance(5,dt))add({k:'smoke',x:rnd(140,270),y:178,vx:rnd(-4,6),vy:rnd(-22,-13),r:8,grow:3,life:3.6,a:.3,col:'#fff0e2'});if(chance(6,dt))add({k:'glow',x:rnd(0,W),y:232,vx:rnd(-6,6),vy:rnd(-34,-16),r:rnd(1.2,2.6),life:4.6,col:'#ff9a4a',a:1,sway:12});if(chance(3,dt))add({k:'ring',x:rnd(140,265),y:rnd(179,186),r:1,r1:7,col:'#c8fff4',life:.8,w:1.2,flat:1})}
   if(P==='kobold'){if(chance(5,dt))add({k:'dot',x:rnd(0,W),y:rnd(20,200),vx:rnd(-5,5),vy:rnd(3,10),r:rnd(.6,1.3),life:4.5,col:'#ffe0a0',a:.7,sway:7});if(chance(2.4,dt)){const o=[[40,90],[66,132],[340,84],[366,130],[348,154]][Math.floor(Math.random()*5)];add({k:'star',x:o[0]+rnd(-7,7),y:o[1]+rnd(-7,5),r:rnd(3,5.5),life:.6,col:'#fff2b0'})}}
  }

  // ---------- motion ----------
  const act=(id,d,f,wait=0)=>{if(still)return;const l=anims.get(id)||[];if(l.length>5)l.shift();l.push({t0:now+wait,d,f});anims.set(id,l)};
  const key=(p,K)=>{for(let i=1;i<K.length;i++)if(p<=K[i][0]){const a=K[i-1],b=K[i];return a[1]+(b[1]-a[1])*ease((p-a[0])/(b[0]-a[0]||1))}return K[K.length-1][1]};
  function pose(id){const o={x:0,y:0,rot:0,sx:1,sy:1,a:1,white:0,arm:0,leg:0,cape:0},l=anims.get(id);if(l){for(const q of l)if(now>=q.t0&&now<q.t0+q.d)q.f((now-q.t0)/q.d,o);const m=l.filter(q=>now<q.t0+q.d);m.length?anims.set(id,m):anims.delete(id)}return o}
  const hitFx=id=>act(id,.26,(p,o)=>{o.x+=key(p,[[0,0],[.25,9],[1,0]]);o.rot+=key(p,[[0,0],[.25,.09],[1,0]]);o.white=Math.max(o.white,(1-p)*.42);o.sx*=1-.09*(1-p);o.sy*=1+.07*(1-p)});
  function swing(range,to){lure=to?clamp(to.x-HX-66,30,190):60;
   if(range==='melee')act('hero',.44,(p,o)=>{o.x+=key(p,[[0,0],[.18,-9],[.45,lure],[.62,lure],[1,0]]);o.y-=Math.sin(clamp((p-.18)/.8,0,1)*Math.PI)*9;o.rot+=key(p,[[0,0],[.18,-.12],[.5,.16],[1,0]]);o.leg+=key(p,[[0,0],[.25,.35],[.5,-.75],[.66,-.55],[1,0]]);o.cape+=key(p,[[0,0],[.4,.5],[.7,.2],[1,0]]);o.arm+=key(p,[[0,0],[.25,-1],[.52,1.15],[.7,.9],[1,0]])});
   else{const cast=['spark','shadow','holy'].includes(range);act('hero',cast?.46:.36,(p,o)=>{o.x+=key(p,[[0,0],[.3,cast?-3:-8],[.5,cast?5:0],[1,0]]);o.arm+=key(p,cast?[[0,0],[.32,-.62],[.52,.24],[1,0]]:[[0,0],[.3,-.2],[.42,.1],[1,0]]);o.y-=cast?Math.sin(p*Math.PI)*4:0;o.cape+=Math.sin(p*Math.PI)*.12})}}
  const HAND=()=>[HX+34,HY-42];
  function shoot(kind,x0,y0,x1,y1,o={}){if(shots.length>24||document.hidden)return;shots.push({kind,x0,y0,x1,y1,t:-(o.wait||0),d:o.d||.22,arc:o.arc||0,hit:o.hit,s:o.s||1})}
  const TRAIL={fire:['#ff8a3c','#ffd070'],meteor:['#ff6a2c','#ffb84a','#ffe08a'],spark:['#7fe8ff'],shadow:['#a066e8','#5a2c90'],ember:['#ff9a3c'],arrow:null,quarrel:null,knife:null,soul:['#ff5a6a'],sap:['#6fe8ff'],holy:['#ffe28a','#fff6d0'],note:['#ff9ad0','#9ad8ff','#ffe08a']};
  const at=(o,f=.5)=>[o.x-4,o.y-o.h*f];
  function text(x,y,s,col,big,wait=0){if(texts.length>16||document.hidden)return;texts.push({x:clamp(x+rnd(-13,13),24,W-24),y,s,col,big,t:-wait,d:big?1.1:.9})}

  // ---------- the painted level 65 effects ----------
  const PICS={},LAST={},BIG={warrior:'laststand',archer:'comet',mage:'starfall',warlock:'dread',thief:'deathmark',hunter:'spiritbear',cleric:'dawnwings',bard:'showstopper',monk:'dragonsoul'};
  function big(id){let i=PICS[id];if(!i){i=PICS[id]=new Image();i.src=`game/fx/${id}.webp`}return i.complete&&i.naturalWidth?i:null}
  // draws one with its middle at x, y and its height h, all in scene units
  function painted2(id,x,y,h,o={}){const i=big(id);if(!i||o.a<=.01)return;ctx.save();ctx.globalAlpha=clamp(o.a??1,0,1);ctx.translate(X(x),Y(y));if(o.rot)ctx.rotate(o.rot);ctx.scale(o.sx||1,o.sy||1);const H1=h*k,W1=H1*i.naturalWidth/i.naturalHeight;ctx.drawImage(i,-W1/2,-H1/2,W1,H1);ctx.restore()}
  // how far a lasting one has faded in
  function lasts(F,id){const on=F&&F.buffs[id]>0&&F.phase!=='town'?1:0,v=LAST[id]||0;return LAST[id]=still?on:Math.abs(on-v)<.01?on:v+(on-v)*.1}
  function behind(F,t){const c=set.cls,id=BIG[c],b=still?0:S(t*2.2);if(!F||!['dread','spiritbear','dawnwings','starfall'].includes(id))return;const v=lasts(F,id);if(!v)return;const p=pose('big');
   if(id==='dread'){painted2(id,HX-4+p.x,HY-84+(1-v)*70+p.y+b*2,186,{a:v*.96,rot:p.rot,sx:p.sx,sy:p.sy*(1+b*.012)});ctx.globalCompositeOperation='lighter';light(HX-4,HY-8,84,'#a050ff',.4*v+.08*S(t*9));ctx.globalCompositeOperation='source-over';if(!still&&Math.random()<.4*v)add({k:'glow',x:HX-4+rnd(-60,60),y:HY-rnd(0,18),vy:rnd(-54,-24),r:rnd(2,4.4),r1:.5,life:.9,col:Math.random()<.6?'#b060ff':'#8aff8a'})}
   if(id==='spiritbear'){shadow(HX+34+p.x,HY-1,56,.34*v);painted2(id,HX+34+p.x,HY-70+p.y+b*1.4,142,{a:v*.92,rot:p.rot,sx:p.sx,sy:p.sy*(1+b*.014)});ctx.globalCompositeOperation='lighter';light(HX+34+p.x,HY-60,90,'#ff9a3c',.3*v+.06*S(t*5));ctx.globalCompositeOperation='source-over';if(!still&&Math.random()<.3*v)add({k:'glow',x:HX+34+rnd(-60,60),y:HY-rnd(0,90),vy:rnd(-34,-12),r:rnd(1.6,3.4),r1:.5,life:.8,col:'#ffb050'})}
   if(id==='dawnwings'){const q=pose('hero');ctx.globalCompositeOperation='lighter';light(HX+q.x-6,HY-56,96,'#ffe08a',.42*v+.06*b);ctx.globalCompositeOperation='source-over';painted2(id,HX-6+q.x,HY-60+q.y+b*2,118,{a:v,sx:v*(1+.07*S(t*3.4)),sy:1-.03*S(t*3.4)});if(!still&&Math.random()<.16*v)add({k:'feather',x:HX+rnd(-60,50),y:HY-rnd(50,100),vy:rnd(8,20),vx:rnd(-8,8),r:3.4,life:1.8,col:'#fff0c0',vr:2,sway:16})}
   if(id==='starfall'){painted2(id,292,46,104,{a:v*.95,sx:(.6+.4*v)*(1+.03*b),sy:(.6+.4*v)*(1-.03*b),rot:b*.03});ctx.globalCompositeOperation='lighter';light(284,32,110,'#5a9aff',.34*v+.08*b);ctx.globalCompositeOperation='source-over'}}
  function infront(F,t,o){const id=BIG[set.cls];if(!F||!['laststand','deathmark','dragonsoul'].includes(id))return;const v=lasts(F,id);if(!v)return;const b=still?0:S(t*3);
   if(id==='laststand'){const q=pose('hero');painted2(id,HX+38+q.x*.4,HY-36+q.y,66,{a:v*(.8+.12*b),sx:.8+.2*v,sy:.8+.2*v});ctx.globalCompositeOperation='lighter';light(HX+6,HY-34,66,'#ff6a2c',.32*v+.08*b);ctx.globalCompositeOperation='source-over';if(!still&&Math.random()<.3)add({k:'spark',x:HX+rnd(-20,50),y:HY-rnd(0,60),vy:rnd(-60,-20),vx:rnd(-10,20),r:1.4,life:.6,col:'#ffb060'})}
   if(id==='deathmark'&&o)painted2(id,o.x-2,o.y-o.h*.5-(o.fly?8:0),58,{a:v*(.5+.2*b),sx:1+.05*b,sy:1+.05*b});
   if(id==='dragonsoul'){ctx.globalCompositeOperation='lighter';light(HX,HY-40,66,'#3affc0',.36*v+.08*b);ctx.globalCompositeOperation='source-over';if(!still&&Math.random()<.4*v){const A=t*5;add({k:'glow',x:HX+Math.cos(A)*32,y:HY-40+Math.sin(A)*14,vy:-16,r:3.4,r1:.6,life:.6,col:'#6fffd0'})}}}
  // each time a lasting one strikes
  function beat(id,list){const os=list.map(f=>foes.get(f.id)).filter(Boolean);
   if(id==='dread'||id==='spiritbear'){const dr=id==='dread',col=dr?['#c080ff','#7a2cff']:['#ffd080','#ff8a2c'];act('big',.6,(p,q)=>{q.x+=key(p,[[0,0],[.25,-10],[.5,dr?96:92],[.68,dr?90:86],[1,0]]);q.y-=Math.sin(p*Math.PI)*(dr?8:14);q.rot+=key(p,[[0,0],[.25,-.1],[.5,.12],[1,0]]);q.sx*=1+Math.sin(p*Math.PI)*.06});
    setTimeout(()=>{for(const o of os){const[x,y]=at(o);for(let i=0;i<3;i++)add({k:'slash',x:x-14+i*11,y:y-6+i*3,r:46,rot:.25,life:.34,col:col[0]});add({k:'glow',x,y,r:52,r1:12,col:col[1],life:.3})}shake=Math.max(shake,5)},270)}
   else for(const o of os){const[x,y]=at(o),z=rnd(-10,10);shoot('spark',284+rnd(-50,40),18,x+z,y,{d:.24,s:1.3,hit:()=>{sparks(x+z,y,['#d8f0ff','#5a9aff'],8,130);add({k:'star',x:x+z,y,r:13,life:.4,col:'#d8f0ff'})}})}}

  // ---------- what happened in the fight ----------
  const COL={warrior:['#ffe2b0','#ff9a4a'],thief:['#e8f0ff','#ffd970'],archer:['#e8ffb0','#a8d850'],hunter:['#ffe0b0','#e8a25c'],mage:['#c8f4ff','#5fc8ff'],warlock:['#d8b0ff','#8f58e0'],cleric:['#fff4c8','#ffd860'],bard:['#ffc0e0','#8ad0ff'],monk:['#d8fff0','#5fe0b8']};
  const nf=x=>Math.round(x).toLocaleString('en-US');
  function event(t,d,E){const G=E.G,c=CLASSES[G.cls],far=c.range!=='melee';if(document.hidden)return;
   if(t==='spawn'){layout(d.foes);if(d.elite){shake=5;const o=foes.get(d.foes[0].id);boom(o.x,o.y-20,['#ff5a6a','#ffb060'],1.1)}return}
   if(t==='hit'&&d.ally){const o=foes.get(d.f.id);if(!o)return;const w=d.dot?0:.17,[x,y]=at(o);text(o.x+16,o.y-o.h*.62,nf(d.a),d.dot?'#a8d8a0':d.crit?'#ffe9a0':'#cfd8ea',false,w);if(d.dot){spray(2,x,y,{k:'bubble',col:'#7ff09a',v:16,r:2.4,life:.7,g:-46,sx:14,sy:10});return}setTimeout(()=>{if(!foes.has(o.id))return;hitFx(o.id);sparks(x+6,y,COL[d.ally.cls],6,90)},w*1000);return}
   if(t.startsWith('ally')){const m=d.a&&mates.get(d.a.id);if(!m)return;const mx=m.x,my=m.y-m.s*58,k0=CLASSES[d.a.cls],near=k0.range==='melee';
    const lunge=(o,big)=>act(m.key,big?.5:.42,(p,q)=>{const to=clamp(o.x-m.x-60,30,230);q.x+=key(p,[[0,0],[.2,-8],[.46,to],[.62,to],[1,0]]);q.y-=Math.sin(clamp((p-.18)/.8,0,1)*Math.PI)*9;q.rot+=key(p,[[0,0],[.18,-.12],[.5,.16],[1,0]]);q.arm+=key(p,[[0,0],[.22,-1],[.5,.9],[1,0]])}),point=()=>act(m.key,.4,(p,q)=>{q.arm+=key(p,[[0,0],[.3,-.6],[.5,.24],[1,0]]);q.x+=key(p,[[0,0],[.3,-4],[.5,4],[1,0]])});
    if(t==='allyHit'){const o=foes.get(d.f.id);if(!o)return;const[x,y]=at(o);if(near){lunge(o);setTimeout(()=>add({k:'slash',x:x+2,y:y-4,r:28,rot:rnd(-.5,.3),life:.2,col:COL[d.a.cls][0]}),170)}else{point();shoot(k0.range,mx+20,my,x-4,y,{s:.85})}return}
    if(t==='allyCast'){text(mx,m.y-m.s*126,d.move.move,k0.resCol);const o0=foes.get(d.list[0]?.id);if(o0&&near)lunge(o0,1);else point();for(const f of d.list){const o=foes.get(f.id);if(!o)continue;const[x,y]=at(o);if(d.move.shot)shoot(d.move.shot==='bolt'?'spark':d.move.shot,mx+20,my,x,y,{s:1.1});if(d.a.cls==='mage')add({k:'bolt',x:mx+20,y:my,x1:x,y1:y,r:1.8,life:.26,col:'#bfe8ff',seed:rnd(0,9)});if(near)setTimeout(()=>{add({k:'slash',x:x-2,y,r:44,rot:rnd(-.4,.2),life:.26,col:COL[d.a.cls][0]});add({k:'glow',x,y,r:32,r1:8,col:COL[d.a.cls][1],life:.24})},185)}return}
    if(t==='allyHeal'){point();const to=d.to?mates.get(d.to.id):null,[x,y]=to?[to.x,to.y-34]:[HX,HY-40];if(d.a!==d.to)shoot('holy',mx+10,my,x,y,{d:.3,arc:18});text(x,y-34,'+'+nf(d.n),'#8df0a4');spray(9,x,y+8,{k:'plus',col:'#8dffb0',v:10,r:3.2,life:.9,g:-55,sx:18,sy:20});return}
    if(t==='allyHurt'){text(mx,my-14,nf(Math.max(1,d.n)),'#ffb0a6',false,.14);act(m.key,.24,(p,q)=>{q.x-=key(p,[[0,0],[.3,8],[1,0]]);q.rot-=key(p,[[0,0],[.3,.09],[1,0]]);q.white=Math.max(q.white,(1-p)*.45)},.14);return}
    if(t==='allyDodge'){text(mx,my-14,'Dodged','#e8e8f4');act(m.key,.34,(p,q)=>{q.x-=Math.sin(p*Math.PI)*18});return}
    if(t==='allyDown'){text(mx,my-20,'Down!','#ff9a8c',1);spray(10,mx-10,m.y,{k:'smoke',col:'#d8c8c0',v:40,r:9,grow:2,life:.8,a:.5,g:-10});return}
    if(t==='allyUp'){beam(mx,m.y+3,'#a8ffd8',22,.8);return}
    if(t==='allyLevel'){text(mx,my-26,'Level '+d.lvl,'#ffe48a',1);beam(mx,m.y+3,'#ffe07a',28,1.2);spray(20,mx,m.y-10,{k:'star',col:['#ffe48a','#ffffff'],v:55,vy:-40,r:3.8,life:1.2,g:-20,d:1.1,sx:16,sy:8});return}return}
   if(t==='hit'){const o=foes.get(d.f.id);if(!o)return;const w=far&&!d.dot?.19:d.dot?0:.17,[x,y]=at(o);text(o.x,o.y-o.h*.5,nf(d.a),d.crit?'#ffdc5c':d.dot?({imp:'#ffb46a',hound:'#cfe8c0',wolf:'#dfe8f2',venom:'#c4ea62'})[d.by]||'#8df0a4':'#ffffff',d.crit,w);
    if(d.dot){if(!['imp','hound','wolf'].includes(d.by))spray(3,x,y,{k:'bubble',col:d.by==='siphon'?'#ff6a7c':d.by==='venom'?'#c4ea62':'#7ff09a',v:16,r:2.6,life:.8,g:-46,sx:16,sy:12});if(d.by==='siphon')shoot('soul',x,y,HX,HY-44,{d:.5,arc:26});return}
    act(o.id,.0001,()=>{},0);setTimeout(()=>{if(!foes.has(o.id)&&!dead.some(q=>q.id===o.id))return;hitFx(o.id);sparks(x,y,d.crit?['#fff0a0','#ffb040']:COL[G.cls],d.crit?22:10,d.crit?200:130);debris(d.f,x,y,d.crit?6:2);if(d.crit){shake=Math.max(shake,3.4);add({k:'star',x,y,r:26,life:.26,col:'#fff2b0'})}},w*1000);return}
   if(t==='auto'){const o=foes.get(d.f.id);swing(c.range,o);if(!o)return;const[x,y]=at(o);if(!far)setTimeout(()=>add({k:'slash',x:x-4,y,r:34,rot:rnd(-.5,.3),life:.22,col:COL[G.cls][0]}),165);else shoot(c.range,...HAND(),x-6,y);return}
   if(t==='beat'){beat(d.id,d.list);return}
   if(t==='cast'){cast(d.a,d.list,c,far,d.manual);return}
   if(t==='foeHit'){const o=foes.get(d.f.id);if(o){const z=d.big?-112:-44;act(o.id,d.big?.5:.36,(p,q)=>{q.x+=key(p,[[0,0],[.25,d.big?16:7],[.55,z],[1,0]]);q.y-=o.fly?0:Math.sin(p*Math.PI)*(d.big?6:9);q.rot+=key(p,[[0,0],[.25,.08],[.55,-.12],[1,0]])});if(d.big){text(o.x,o.y-o.h-14,'Charge!','#ffb765');for(let i=0;i<7;i++)setTimeout(()=>add({k:'smoke',x:o.x-i*14+20,y:o.y,vx:14,vy:-9,r:7,grow:2,life:.7,a:.55,col:'#d8c0a0'}),i*30);setTimeout(()=>shake=Math.max(shake,5),260)}}return}
   if(t==='hurt'){const big=d.a>E.S.maxhp*.2;text(HX+4,HY-74,nf(Math.max(1,d.a)),'#ff8a7c',big,.14);act('hero',.24,(p,o)=>{o.x-=key(p,[[0,0],[.3,9],[1,0]]);o.rot-=key(p,[[0,0],[.3,.09],[1,0]]);o.white=Math.max(o.white,(1-p)*.5)},.14);setTimeout(()=>{sparks(HX+12,HY-40,['#ff9a8a','#ff5a4a'],big?14:6,110);if(big)shake=Math.max(shake,4)},140);return}
   if(t==='minionHurt'){const o=mins.get(d.m.id);if(o){text(o.x,o.y-46,nf(d.a),'#ffb0a6');act(o.key,.22,(p,q)=>{q.x-=(1-p)*7;q.white=(1-p)*.5})}return}
   if(t==='minionHit'){const o=mins.get(d.m.id),f=foes.get(d.f.id);if(!o||!f)return;const[x,y]=at(f);if(d.m.kind==='imp'){shoot('ember',o.x+12,o.y-14,x,y,{d:.28,arc:14,hit:()=>sparks(x,y,['#ffb060','#ff7a3c'],6,90)});act(o.key,.3,(p,q)=>{q.x+=Math.sin(p*Math.PI)*7})}else{const z=clamp(f.x-o.x-34,20,140);act(o.key,.36,(p,q)=>{q.x+=key(p,[[0,0],[.45,z],[.6,z],[1,0]]);q.y-=Math.sin(p*Math.PI)*14});setTimeout(()=>sparks(x-6,y+8,d.m.kind==='wolf'?['#ffffff','#c8d8e8']:['#c8ffb0','#ffffff'],7,100),160)}return}
   if(t==='summon'){const m=place(d.m);const col=d.m.kind==='imp'?['#ff6a5a','#ffb060']:d.m.kind==='hound'?['#8dffa0','#5ad0a0']:['#ffe8b0','#e8b070'];boom(m.x,m.y-18,col,.6);beam(m.x,m.y,col[0],20,.7);const nm=(G.pets||{})[d.m.kind];if(nm)text(m.x,m.y-52,nm,'#ffe9b0',1);return}
   if(t==='minionGone'){const o=mins.get(d.m.id);if(o){spray(14,o.x,o.y-20,{k:'smoke',col:'#8a7a90',v:34,r:9,grow:2,life:.8,a:.6,g:-16});mins.delete(d.m.id)}return}
   if(t==='kill'){const o=foes.get(d.f.id);if(!o)return;foes.delete(d.f.id);const x=o.x,y=o.y-o.h*.45;dead.push({...o,t0:now+.17});if(dead.length>6)dead.shift();setTimeout(()=>{debris(d.f,x,y,d.f.elite?26:11);spray(d.f.elite?14:7,x,y+8,{k:'smoke',col:'#e8dccf',v:42,r:12,grow:1.8,life:.8,a:.55,g:-20,d:2});for(let i=0;i<(d.f.elite?16:6);i++)add({k:'glow',x:x+rnd(-14,14),y:y+rnd(-12,12),vx:rnd(-60,60),vy:rnd(-90,-20),r:rnd(2.6,4.4),col:'#7ff0e8',life:rnd(.8,1.15),to:[HX,HY-40]});if(d.f.elite){boom(x,y,['#ffd050','#ff8a3c'],1.5);shake=8;flash=.45;flashCol='#ffe8b0'}},170);if(G.lvl<LEVEL_CAP)text(o.x,o.y-4,'+'+nf(d.x)+' xp','#9ff0e6',0,.3);lastKill=[o.x,o.y];return}
   if(t==='loot'){const[x,y]=lastKill,col=d.gear?RAR[d.gear.rar].col:ITEMS[d.mat].rare?RAR[3].col:'#ffe08a',rare=d.gear?d.gear.rar:ITEMS[d.mat].rare?3:0;if(rare){beam(x,y+4,col,10+rare*5,1+rare*.35);spray(8+rare*7,x,y,{k:'star',col,v:55,r:4,life:.9,g:-40,d:1.4})}else spray(4,x,y-6,{k:'star',col,v:32,r:3.2,life:.55,g:-20});return}
   if(t==='steal'){spray(Math.min(7,2+d.n/4),lastKill[0],lastKill[1]-18,{k:'coin',col:'#f7c85a',v:85,vy:-70,r:2.8,life:.7,g:300,vr:14});return}
   if(t==='heal'){if(d.a>E.S.maxhp*.03)text(HX-22,HY-88,'+'+nf(d.a),'#8df0a4');spray(Math.min(9,2+d.a/E.S.maxhp*30),HX,HY-34,{k:'plus',col:'#8dffb0',v:10,r:3.4,life:.9,g:-55,sx:22,sy:26});return}
   if(t==='foeHeal'){const o=foes.get(d.f.id);if(o&&d.a>=1){text(o.x+16,o.y-o.h*.9,'+'+nf(d.a),'#ff9ab0');shoot('soul',HX+8,HY-44,o.x,o.y-o.h*.5,{d:.36,arc:18})}return}
   if(t==='dodge'){text(HX,HY-88,'Dodged','#ffffff');act('hero',.36,(p,o)=>{o.x-=Math.sin(p*Math.PI)*26;o.rot-=Math.sin(p*Math.PI)*.14;o.a=1-.45*Math.sin(p*Math.PI)});spray(5,HX-6,HY-3,{k:'smoke',col:'#ffffff',v:20,r:6,grow:2,life:.5,a:.4});return}
   if(t==='soak'){text(HX,HY-88,'Soaked','#a8dcff');sparks(HX+26,HY-44,['#c8ecff','#7fc4f0'],10,100);return}
   if(t==='sick'){text(HX-16,HY-62,nf(d.a),'#c4ea62');spray(4,HX,HY-46,{k:'bubble',col:'#b6e05a',v:14,r:2.6,life:.8,g:-40,sx:14,sy:16});return}
   if(t==='poisoned'){if(!d.n||d.n===1||d.n===5)text(HX,HY-100,d.n===5?'Badly poisoned!':'Poisoned','#c4ea62',d.n===5);return}
   if(t==='cursed'){text(HX,HY-100,'Cursed','#e0b8ff');spray(12,HX,HY-40,{k:'smoke',col:'#6a4a80',v:34,r:10,grow:1.8,life:.9,a:.5,g:-18});return}
   if(t==='burrow'){const o=foes.get(d.f.id);if(o){text(o.x,o.y-o.h-14,'Dives','#ffe0a8');shake=Math.max(shake,4);spray(22,o.x,o.y,{k:'dot',col:['#f0c890','#c89058'],v:110,vy:-60,r:2.4,life:.9,g:260,sx:26})}return}
   if(t==='burst'){const o=foes.get(d.f.id);shake=10;spray(34,HX+26,HY,{k:'dot',col:['#f0c890','#c89058','#fff0c8'],v:170,vy:-110,r:3,life:1,g:320,sx:26});spray(12,HX+26,HY,{k:'smoke',col:'#e0b888',v:80,r:14,grow:2,life:.9,a:.6,g:-10});if(o){o.sunk=0;act(o.id,.75,(p,q)=>{q.x+=key(p,[[0,HX+58-o.x],[.55,HX+58-o.x],[1,0]]);q.y-=Math.sin(Math.min(1,p*1.6)*Math.PI)*22})}return}
   if(t==='mirage'){layout(d.foes,true);for(const o of foes.values())spray(12,o.x,o.y-o.h*.4,{k:'smoke',col:['#8ab8ff','#c8a0ff'],v:50,r:13,grow:1.9,life:.9,a:.6,g:-20});text(284,HY-140,'Which one is real?','#e8d8ff',1);flash=.25;flashCol='#c8b0ff';return}
   if(t==='poof'){const o=foes.get(d.f.id);if(o){foes.delete(d.f.id);spray(18,o.x,o.y-o.h*.45,{k:'smoke',col:['#8ab8ff','#d8c8ff'],v:70,r:15,grow:2,life:.9,a:.6,g:-24});text(o.x,o.y-o.h*.6,'Only smoke','#d8e0ff')}return}
   if(t==='miss'){return}
   if(t==='spore'){text(HX,HY-100,'Spores!','#e8b0ff');spray(26,HX+18,HY-34,{k:'smoke',col:['#a050c8','#d890f0'],v:70,r:15,grow:2,life:1,a:.5,g:-14,sx:20,sy:16});text(HX+4,HY-74,nf(d.a),'#e8a0ff');act('hero',.24,(p,o)=>{o.x-=(1-p)*9;o.white=(1-p)*.4});return}
   if(t==='tend'){const o=foes.get(d.f.id),q=foes.get(d.to.id);if(o&&q){add({k:'ring',x:o.x,y:o.y-o.h*.5,r:8,r1:46,col:'#b8ff8a',life:.6,w:4});shoot('holy',o.x,o.y-o.h*.6,q.x,q.y-q.h*.5,{d:.4,arc:26});spray(12,q.x,q.y-q.h*.4,{k:'plus',col:'#a8ff8a',v:16,r:4,life:1,g:-50,sx:20,sy:26});text(q.x+14,q.y-q.h*.9,'+'+nf(d.a),'#a8ff8a')}return}
   if(t==='bark'){const o=foes.get(d.f.id);if(o){if(d.n===4||d.n===8)text(o.x,o.y-o.h-14,d.n===8?'Bark like iron':'Bark thickens','#e8c090');spray(3,o.x,o.y-o.h*.5,{k:'shard',col:'#8a5a34',v:-40,r:4,life:.5,sx:30,sy:36})}return}
   if(t==='strip'){const o=foes.get(d.f.id);if(o)spray(5,o.x-10,o.y-o.h*.5,{k:'shard',col:['#a86a3c','#6a3c20'],v:110,r:5,life:.7,g:260,vr:8,sy:20});return}
   if(t==='swipe'){const o=foes.get(d.f.id);text(HX,HY-104,'Potion stolen!','#ffb060',1);if(o)shoot('soul',HX+6,HY-36,o.x-10,o.y-o.h*.4,{d:.4,arc:30});return}
   if(t==='returned'){text(lastKill[0]||284,HY-80,`+${d.n} potion${d.n>1?'s':''}`,'#ff9aa8');return}
   if(t==='scorch'){text(HX,HY-104,'The ground burns!','#ff9a4a',1);add({k:'ring',x:HX+6,y:HY,r:6,r1:62,col:'#ff8a3c',life:.6,w:6,flat:1});if(!still)for(let i=0;i<60;i++)setTimeout(()=>add({k:'glow',x:HX+6+rnd(-44,44),y:HY+rnd(-5,6),vx:rnd(-6,6),vy:rnd(-70,-30),r:rnd(3.5,7),r1:.6,life:rnd(.35,.7),col:['#ff7a2c','#ffb03c','#ff5a24'][i%3]}),i*66/(E.G.speed||1));return}
   if(t==='scorched'){text(HX-18,HY-62,nf(d.a),'#ffa05a');return}
   if(t==='thorns'){if(d.a>=1&&Math.random()<.5){text(HX-16,HY-66,nf(d.a),'#c8b8ff');const o=foes.get(d.f.id);if(o)sparks(o.x-20,o.y-o.h*.5,['#c8b8ff','#ffffff'],5,120)}return}
   if(t==='phase'){const o=foes.get(d.f.id);if(o){shake=12;flash=.35;flashCol='#ff8a4a';text(o.x,o.y-o.h-20,d.n===1?'Takes to the sky!':'Burning with rage!','#ffb060',1);boom(o.x,o.y-o.h*.5,['#ff5a24','#ffb040'],1.5);act(o.id,.8,(p,q)=>{q.rot+=key(p,[[0,0],[.25,.22],[.6,-.16],[1,0]]);q.sx*=1+Math.sin(p*Math.PI)*.12;q.sy*=1+Math.sin(p*Math.PI)*.12})}return}
   if(t==='slam'&&d.f.kind==='dragon'){const o=foes.get(d.f.id);if(o){const mx=o.x-o.h*.55,my=o.y-o.h*.62-(o.lift||0)*42;act(o.id,.9,(p,q)=>{q.rot+=key(p,[[0,.17],[.15,-.2],[.75,-.16],[1,0]])});shake=12;flash=.35;flashCol='#ff9a4a';if(!still)for(let i=0;i<70;i++)setTimeout(()=>add({k:i%5?'glow':'smoke',x:mx,y:my,vx:rnd(-430,-240),vy:rnd(40,150),r:rnd(6,11),r1:rnd(16,30),life:rnd(.4,.7),d:.6,a:i%5?.95:.35,col:i%5?['#ff5a1c','#ff9a2c','#ffe07a'][i%3]:'#4a2a2c'}),i*8)}return}
   if(t==='stormhit'){const o=foes.get(d.f.id);if(o){const[x,y]=at(o);shoot('arrow',x-70+rnd(-20,20),-30,x+rnd(-8,8),y,{d:.2,hit:()=>sparks(x,y,['#e8ffb0','#c8ea68'],5,90)})}return}
   if(t==='mercy'){beam(HX,HY+4,'#fff0b0',44,1.4);spray(26,HX,HY-30,{k:'feather',col:['#ffffff','#fff0c0'],v:80,r:4,life:1.4,g:-10,d:2,vr:4});text(HX,HY-112,'Saved by grace','#fff0b0',1);flash=.5;flashCol='#fff4c8';return}
   if(t==='split'){const x=lastKill[0],y=lastKill[1];d.kids.forEach((f,i)=>{put(f,clamp(x+(i?26:-26),206,372),i,true);const o=foes.get(f.id);act(f.id,.5,(p,q)=>{q.x+=(i?-26:26)*(1-ease(p));q.y-=Math.sin(p*Math.PI)*30})});spray(20,x,y-16,{k:'bubble',col:['#a8f078','#e0ffb0'],v:90,r:4,life:.7,g:80});return}
   if(t==='gulp'){const o=foes.get(d.f.id),m=mins.get(d.m.id);if(o&&m){text(o.x,o.y-o.h-12,'Gulp!','#ffd36a',1);add({k:'tongue',x:o.x-26,y:o.y-o.h*.5,x1:m.x,y1:m.y-18,r:3,life:.34,col:'#f0688a'});act(o.id,.6,(p,q)=>{q.sx*=1+Math.sin(p*Math.PI)*.16;q.sy*=1-Math.sin(p*Math.PI)*.1})}return}
   if(t==='spat'){const m=mins.get(d.m.id);if(m){spray(14,m.x,m.y-16,{k:'bubble',col:'#c8e8a0',v:70,r:3.2,life:.6,g:90});act(m.key,.45,(p,q)=>{q.x+=(1-p)*110;q.y-=Math.sin(p*Math.PI)*34;q.rot-=(1-p)*5})}return}
   if(t==='held'&&d.flat){text(HX,HY-100,'Knocked flat!','#ffd8a8',1);act('hero',1.5,(p,o)=>{const a=key(p,[[0,0],[.12,1],[.8,1],[1,0]]);o.rot-=a*1.45;o.x+=a*34;o.y+=a*3});return}
   if(t==='chill'){if(d.n===1||d.n===5)text(HX,HY-100,d.n===5?'Frozen stiff!':'Chilled','#a8ecff',d.n===5);spray(3+d.n,HX,HY-40,{k:'shard',col:['#d8f8ff','#8ad8f8'],v:46,r:3,life:.6,g:80,vr:6,sx:14,sy:20});return}
   if(t==='soar'){const o=foes.get(d.f.id);if(o){text(o.x,o.y-o.h-14,'Takes flight','#e8f0ff');spray(12,o.x,o.y-20,{k:'feather',col:['#5a7298','#e8eef4'],v:80,r:3.6,life:1,g:30,d:2.4,vr:6,sx:26});spray(8,o.x,o.y,{k:'smoke',col:'#d8e0e8',v:60,r:10,grow:2,life:.8,a:.5,sx:20})}return}
   if(t==='grounded'){const o=foes.get(d.f.id);if(o){text(o.x,o.y-o.h-14,'Brought down','#a8f0ff',1);shake=Math.max(shake,5);spray(10,o.x,o.y,{k:'smoke',col:'#d8e0e8',v:70,r:11,grow:2,life:.8,a:.6,sx:20})}return}
   if(t==='held'){const o=foes.get(d.f.id);text(HX,HY-100,'Pinned!','#ffb0c0',1);if(o)add({k:'tongue',x:o.x-26,y:o.y-o.h*.5,x1:HX+8,y1:HY-36,r:3.4,life:1.6,col:'#f0688a'});return}
   if(t==='sap'){const o=foes.get(d.f.id);if(o)for(let i=0;i<3;i++)shoot('sap',HX+6,HY-46,o.x,o.y-o.h*.5,{d:.4,arc:14+i*12,wait:i*.06});return}
   if(t==='windup'){const o=foes.get(d.f.id);if(o){text(o.x,o.y-o.h-20,'Winding up!','#ffcf5a',1);act(o.id,2.3,(p,q)=>{q.x+=Math.min(1,p*2.2)*16+Math.sin(p*90)*1.4*p;q.rot+=Math.min(1,p*2.2)*.17})}return}
   if(t==='slam'){const o=foes.get(d.f.id);if(o){act(o.id,.55,(p,q)=>{q.x+=key(p,[[0,16],[.3,-86],[.6,-80],[1,0]]);q.rot+=key(p,[[0,.17],[.3,-.24],[.6,-.18],[1,0]])});setTimeout(()=>{shake=11;add({k:'ring',x:HX+30,y:HY+2,r:8,r1:96,col:'#ffe0a0',life:.5,w:7,flat:1});spray(16,HX+34,HY,{k:'smoke',col:'#cdbb98',v:90,r:13,grow:2,life:.9,a:.6,g:-10,d:2.4});spray(12,HX+34,HY,{k:'shard',col:['#8a7a5a','#6a5a48'],v:150,vy:-90,r:4,life:.9,g:380,vr:9})},160)}return}
   if(t==='interrupt'){const o=foes.get(d.f.id);if(o){anims.delete(o.id);text(o.x,o.y-o.h-20,'Interrupted','#a8f0ff',1);sparks(o.x-10,o.y-o.h*.7,['#ffffff','#a8f0ff'],20,190)}return}
   if(t==='again'){const o=foes.get(d.f.id);if(o){text(o.x,o.y-o.h-14,'Rises again','#d8c8ff');act(o.id,1,(p,q)=>{const a=key(p,[[0,1],[.45,1],[1,0]]);q.rot+=a*1.35;q.y-=0;q.x+=a*16});spray(12,o.x,o.y-8,{k:'smoke',col:'#a898c8',v:44,r:11,grow:1.8,life:.9,a:.5,g:-20});spray(8,o.x,o.y-14,{k:'glow',col:'#c8a8ff',v:40,r:3,life:.9,g:-50})}return}
   if(t==='faded'){const o=foes.get(d.f.id);if(o){spray(12,o.x,o.y-o.h*.5,{k:'smoke',col:'#c8e8ff',v:36,r:13,grow:1.8,life:1,a:.5,g:-18});text(o.x,o.y-o.h-14,'Fades','#c8e8ff')}return}
   if(t==='guard'){const o=foes.get(d.f.id);if(o){add({k:'ring',x:o.x,y:o.y-o.h*.45,r:80,r1:44,col:'#a8ffc8',life:.5,w:5});text(o.x,o.y-o.h-14,'Bone shield','#d0ffe0')}return}
   if(t==='guardbreak'){const o=foes.get(d.f.id);if(o){spray(22,o.x,o.y-o.h*.45,{k:'shard',col:['#efe4c8','#c8ffd8','#ffffff'],v:160,r:5,life:.8,g:260,vr:9,sx:22,sy:24});shake=Math.max(shake,5);text(o.x,o.y-o.h-14,'Shield broken','#ffffff',1)}return}
   if(t==='opener'){const o=foes.get(d.f.id);if(o){text(HX,HY-104,'Goring charge!','#ffc06a',1);shake=Math.max(shake,6);for(let i=0;i<6;i++)add({k:'smoke',x:HX+i*18-10,y:HY,vx:-18,vy:-9,r:8,grow:2,life:.7,a:.5,col:'#d8c0a0'})}return}
   if(t==='breath'){act('hero',.7,(p,o)=>{o.rot+=key(p,[[0,0],[.25,-.14],[.45,.14],[1,0]]);o.x+=key(p,[[0,0],[.25,-6],[.45,8],[1,0]])});text(HX,HY-112,'Fire breath','#ffa04a');if(!still)for(let i=0;i<46;i++)setTimeout(()=>add({k:i%5?'glow':'smoke',x:HX+32,y:HY-58,vx:rnd(230,430),vy:rnd(-40,105),r:rnd(5,9),r1:rnd(14,24),life:rnd(.4,.68),d:.6,a:i%5?.9:.35,col:i%5?['#ff7a2c','#ffb03c','#ffe07a'][i%3]:'#5a3a34'}),i*9);setTimeout(()=>{for(const f of d.list){const o=foes.get(f.id);if(o)sparks(o.x,o.y-o.h*.5,['#ffd070','#ff7a2c'],14,130)}},330);return}
   if(t==='enrage'){const o=foes.get(d.f.id);if(o){text(o.x,o.y-o.h-14,'Enraged!','#ff8a7c',1);boom(o.x,o.y-o.h*.5,['#ff4a3a','#ff8a5a'],.9);shake=5}return}
   if(t==='level'){act('hero',.9,(p,o)=>{o.y-=Math.abs(Math.sin(p*Math.PI*2))*20*(1-p*.4);o.arm-=Math.sin(p*Math.PI)*1.5;o.leg+=Math.sin(p*Math.PI*2)*.4});flash=.55;flashCol='#fff0b0';shake=4;beam(HX,HY+4,'#ffe07a',40,1.5);for(let i=0;i<3;i++)setTimeout(()=>add({k:'ring',x:HX,y:HY-4,r:8,r1:74,col:'#ffe48a',life:.8,w:4,flat:1}),i*150);spray(46,HX,HY-10,{k:'star',col:['#ffe48a','#ffffff','#ffc04a'],v:70,vy:-50,r:4.4,life:1.5,g:-22,d:1.1,sx:22,sy:10});return}
   if(t==='drink'){spray(14,HX,HY-40,{k:'bubble',col:'#ff8a9a',v:26,r:3.2,life:.9,g:-60,sx:16,sy:20});add({k:'glow',x:HX,y:HY-40,r:60,r1:30,col:'#ff7a8a',life:.5,a:.7});return}
   if(t==='fall'){foes.clear();mins.clear();shots=[];shake=6;const D=6/(G.speed||1);act('hero',D,(p,o)=>{const a=key(p,[[0,0],[.08,1],[.94,1],[1,0]]);o.rot-=a*1.5;o.y-=a*-3;o.x+=a*44});spray(12,HX-20,HY,{k:'smoke',col:'#d8c8c0',v:44,r:10,grow:2,life:.9,a:.55,g:-10});return}
   if(t==='rise'){beam(HX,HY+4,'#a8ffd8',28,.9);return}
   if(t==='rested'){spray(10,HX,HY-30,{k:'plus',col:'#8dffb0',v:12,r:3.6,life:1,g:-50,sx:22,sy:22});return}
  }
  let lastKill=[284,HY];
  function cast(a,list,c,far,manual){const col=COL[set.cls];swing(c.range,foes.get(list[0]?.id));text(HX,HY-114,a.name,c.resCol);
   if(manual)add({k:'ring',x:HX,y:HY-40,r:14,r1:52,col:c.resCol,life:.36,w:4});
   if(far&&a.id!=='wolf')spray(8,...HAND(),{k:'glow',col:c.resCol,v:44,r:3,life:.4,d:2});
   for(const f of list){const o=foes.get(f.id);if(!o)continue;const[x,y]=at(o);
    if(a.id==='comet'){if(f===list[0]){const x0=HX+44,y0=HY-44;add({k:'pic',id:'comet',x:x0,y:y0,vx:(x-x0)/.3,vy:(y-y0)/.3,r:20,r1:40,rot:Math.atan2(y-y0,x-x0),life:.33});setTimeout(()=>{boom(x,y,['#8aff3c','#e8ffb0'],1.7);add({k:'ring',x,y,r:10,r1:110,col:'#c8ff8a',life:.5,w:8});shake=11;flash=.42;flashCol='#c8ff8a'},290)}}
    else if(a.id==='deathmark')setTimeout(()=>{add({k:'pic',id:'deathmark',x,y:y-6,r:30,r1:62,life:.95});boom(x,y,['#ffc83c','#fff0b0'],1.1);shake=Math.max(shake,7);flash=.3;flashCol='#ffd870'},150);
    else if(a.id==='dragonsoul'){if(f===list[0]){add({k:'pic',id:'dragonsoul',x:HX+10,y:HY-60,vx:250,vy:-10,r:44,r1:74,life:.95});flash=.34;flashCol='#7affd8'}setTimeout(()=>{boom(x,y,['#3affc0','#d8fff0'],1.15);add({k:'slash',x:x-4,y,r:60,rot:.2,life:.34,col:'#b0ffe8'});shake=Math.max(shake,9)},420)}
    else if(a.id==='showstopper'){if(f===list[0]){add({k:'pic',id:'showstopper',x:186,y:HY-66,vy:-12,r:56,r1:86,life:1.5});flash=.5;flashCol='#ffb0d8';spray(24,186,HY-60,{k:'note',col:['#ff9ad0','#ffe08a','#9ad8ff'],v:130,r:7.5,life:1.4,g:-20,d:1.2})}setTimeout(()=>{boom(x,y,['#ff8ac8','#ffe08a'],1.4);shake=Math.max(shake,9)},220)}
    else if(a.id==='laststand'||a.id==='dawnwings'||a.tick);
    else if(a.id==='meteor'){shoot('meteor',x-110,-40,x,o.y-10,{d:.42,s:1.5,hit:()=>{boom(x,o.y-16,['#ff7a2c','#ffd060'],1.4);shake=9;flash=.4;flashCol='#ffb060'}})}
    else if(a.id==='firebolt')shoot('fire',...HAND(),x,y,{hit:()=>boom(x,y,['#ff8a3c','#ffe08a'],.65)});
    else if(a.id==='chain'){const from=list.indexOf(f)?at(foes.get(list[list.indexOf(f)-1].id)||o):HAND();for(let i=0;i<3;i++)add({k:'bolt',x:from[0],y:from[1],x1:x,y1:y,r:i?1.2:2.6,life:.3-i*.05,col:i?'#8fd8ff':'#ffffff',seed:Math.random()*99});sparks(x,y,['#e8faff','#7fd0ff'],16,190);flash=Math.max(flash,.2);flashCol='#a8e0ff'}
    else if(a.id==='nova'){spray(12,x,y+8,{k:'shard',col:['#d8f6ff','#8fd8ff','#ffffff'],v:95,r:5,life:.6,g:60,vr:7});add({k:'glow',x,y,r:46,r1:20,col:'#8fdcff',life:.5})}
    else if(a.id==='volley')for(let i=0;i<5;i++)shoot('arrow',x-96+i*15,-30,x-16+i*9,o.y-rnd(4,26),{wait:i*.05,d:.24,hit:()=>sparks(x-16+i*9,o.y-14,col,4,80)});
    else if(a.id==='twin'){shoot('arrow',HX+34,HY-46,x,y-6);shoot('arrow',HX+34,HY-38,x,y+7,{wait:.08})}
    else if(a.id==='knives')for(let i=0;i<3;i++)shoot('knife',HX+30,HY-40,x+rnd(-6,6),y+rnd(-12,12),{wait:i*.05});
    else if(a.id==='blast')shoot('quarrel',...HAND(),x,y,{hit:()=>{boom(x,y,['#ff9a3c','#ffe48a'],.9);shake=Math.max(shake,5)}});
    else if(a.pet){const w=[...mins.values()][0];if(w){const z=x-w.x-22;act(w.key,.6,(p,q)=>{q.x+=key(p,[[0,0],[.45,z],[.65,z],[1,0]]);q.y-=Math.sin(clamp(p/.5,0,1)*Math.PI)*50;q.rot+=key(p,[[0,0],[.25,-.35],[.5,.2],[1,0]])});setTimeout(()=>{for(let i=0;i<3;i++)add({k:'slash',x:x-8+i*8,y:y-4,r:30,rot:.5,life:.3,col:'#fff0e0'});shake=Math.max(shake,4)},280)}}
    else if(a.id==='judge'){beam(x,o.y+4,'#ffe48a',26,.8);setTimeout(()=>{boom(x,y,['#ffe48a','#ffffff'],1);shake=Math.max(shake,6)},120);flash=.3;flashCol='#fff0b8'}
    else if(a.id==='hallow'){add({k:'ring',x,y:o.y,r:6,r1:54,col:'#ffe48a',life:.7,w:5,flat:1});beam(x,o.y+2,'#ffe48a',18,1.1);spray(12,x,o.y-6,{k:'glow',col:['#ffe48a','#ffb85a'],v:30,r:3.4,life:1,g:-70,sx:20})}
    else if(a.id==='lull'){spray(6,x,o.y-o.h,{k:'note',col:['#b8a8ff','#8ad0ff'],v:22,r:7,life:1.4,g:-14,sx:12});add({k:'ring',x,y,r:10,r1:44,col:'#b8a8ff',life:.6,w:4})}
    else if(a.id==='quake'){setTimeout(()=>{for(let i=0;i<3;i++)add({k:'ring',x,y:o.y,r:6,r1:60+i*22,col:i?'#c89058':'#ffe0a0',life:.5+i*.12,w:6-i,flat:1});spray(16,x,o.y,{k:'shard',col:['#8a7058','#c8a878','#5a4838'],v:170,vy:-130,r:6,life:.9,g:420,vr:8,sx:22});shake=13},170)}
    else if(a.id==='stasis'){add({k:'ring',x,y,r:70,r1:26,col:'#bfe8ff',life:.7,w:5});add({k:'ring',x,y,r:46,r1:52,col:'#ffffff',life:1.2,w:2})}
    else if(a.id==='rend'){boom(x,y,['#7ff09a','#b98af0'],1.15);shoot('soul',x,y,HX,HY-44,{d:.45,arc:30});shake=Math.max(shake,6)}
    else if(a.id==='stampede'){for(let i=0;i<3;i++)setTimeout(()=>{add({k:'slash',x:x-6,y:y+4,r:44,rot:.4-i*.4,life:.28,col:'#ffe8c8'});spray(6,x,o.y,{k:'smoke',col:'#d8c0a0',v:80,vx:60,r:10,grow:2,life:.6,a:.5});shake=Math.max(shake,6)},i*130)}
    else if(a.id==='mercy'){beam(x,o.y+4,'#fff0b0',30,.9);setTimeout(()=>boom(x,y,['#fff0b0','#ffffff'],1),120)}
    else if(a.id==='finale'){boom(x,y,['#ff8ac8','#8ad8ff'],1.1);spray(10,x,y,{k:'note',col:['#ff9ad0','#ffe08a','#9ad8ff'],v:90,r:7,life:1.1,g:-30,d:1.4});shake=Math.max(shake,7);flash=Math.max(flash,.3);flashCol='#ffb8e0'}
    else if(a.id==='trap'){add({k:'ring',x,y:o.y,r:4,r1:40,col:'#e8c070',life:.4,w:4,flat:1});sparks(x,o.y-6,['#ffe0a0','#c89a50'],12,120)}
    else if(a.shot)shoot(a.shot==='bolt'?'spark':a.shot,...HAND(),x,y,{s:1.25});
    else if(a.dot){const g=a.id==='siphon'?['#ff5a6a','#c02a4a']:a.id==='venom'?['#c4ea62','#7fb030']:['#7ff09a','#2f9a5a'];if(set.cls==='warlock')shoot('shadow',...HAND(),x,y,{d:.26});setTimeout(()=>{spray(12,x,y,{k:'smoke',col:g[1],v:34,r:13,grow:1.7,life:a.id==='plague'?1.7:.9,a:.5,g:-14,d:1.6});spray(14,x,y,{k:'bubble',col:g[0],v:46,r:3,life:.9,g:-50,sx:12,sy:12})},180)}
    else if(!far){setTimeout(()=>{add({k:'slash',x:x-4,y,r:a.id==='execute'?60:46,rot:rnd(-.4,.2),life:.3,col:col[0]});add({k:'glow',x,y,r:40,r1:10,col:col[1],life:.26});if(a.finish){add({k:'ring',x,y,r:8,r1:62,col:'#8affd8',life:.42,w:7});spray(16,x,y,{k:'spark',col:['#d8fff0','#5fe0b8'],v:210,r:1.8,life:.45,g:80,d:1.6});shake=Math.max(shake,a.id==='fists'?8:5)}if(a.id==='bash'||a.id==='execute'){shake=Math.max(shake,5);add({k:'ring',x,y,r:6,r1:44,col:'#fff0c0',life:.32,w:5})}},175);if(a.id==='cuts'||a.id==='flurry'||a.id==='fists')for(let i=1;i<3;i++)setTimeout(()=>add({k:'slash',x:x-4,y,r:34,rot:i===1?1.3:-.9,life:.22,col:col[0]}),175+i*70)}
   }
   if(a.id==='nova'){add({k:'ring',x:HX+20,y:HY,r:10,r1:260,col:'#a8e8ff',life:.6,w:7,flat:1});flash=.2;flashCol='#a8e8ff'}
   const buff={shout:['#ff9a4a','#ffd070'],eagle:['#c8ea68','#f0ffb0'],ward:['#7fc8f8','#d0f0ff'],frenzy:['#ffb060','#ffe0a0'],aegis:['#ffe08a','#fffbe0'],light:['#9affb8','#fff6c8'],calm:['#8affd8','#e0fff4'],march:['#ff9a6a','#ffe08a'],reel:['#8ad0ff','#ff9ad0'],anthem:['#ffe08a','#ff9ad0'],storm:['#c8ea68','#f0ffb0'],shade:['#6a4a90','#c8a8ff'],balance:['#8affd8','#ffffff'],stasis:['#bfe8ff','#ffffff'],mercy:['#fff0b0','#ffffff'],laststand:['#ff7a3c','#ffd070'],dawnwings:['#ffe08a','#ffffff'],dread:['#a050ff','#8aff8a'],spiritbear:['#ff9a3c','#ffe0a0'],starfall:['#5a9aff','#d8f0ff'],showstopper:['#ff9ad0','#ffe08a']}[a.id];
   if(a.id==='laststand')add({k:'pic',id:'laststand',x:HX+16,y:HY-48,r:34,r1:66,life:.8});if(a.id==='dread'||a.id==='spiritbear'||a.id==='laststand')shake=Math.max(shake,8);if(a.id==='dawnwings'){beam(HX,HY+4,'#fff0b0',40,1.2);flash=.4;flashCol='#fff0c0'}
   if(a.song)spray(9,HX+8,HY-50,{k:'note',col:['#ff9ad0','#ffe08a','#9ad8ff'],v:60,r:7,life:1.3,g:-34,d:1.2});if(a.id==='light')beam(HX,HY+4,'#fff0b0',26,.9);
   if(buff){for(let i=0;i<3;i++)setTimeout(()=>add({k:'ring',x:HX,y:HY-42,r:10,r1:70+i*14,col:buff[0],life:.5,w:5}),i*90);spray(20,HX,HY-30,{k:'glow',col:buff,v:80,r:3.4,life:.8,g:-50,d:1.6});if(a.id==='shout'||a.id==='frenzy')shake=4}
   if(a.id==='smoke'){spray(26,HX,HY-24,{k:'smoke',col:'#c8ccd8',v:70,r:18,grow:1.8,life:1.6,a:.7,g:-12,d:2.4});sparks(HX,HY-20,['#ffffff','#c8d0ff'],10,120)}
  }
  const spot=(n,i)=>(SPOT[n]||[])[i]||222+i*(142/Math.max(1,n-1));
  function layout(list,quick){foes.clear();list=list.filter(f=>f.hp>0);list.forEach((f,i)=>put(f,spot(list.length,i),i,quick))}
  function put(f,x,i,quick){const[s0,h0]=SIZE[f.kind],h=-(Art.PORTRAIT[f.kind+(f.elite?1:'')]?.[2]??-h0),s=+(s0*(f.small?.58:f.elite?(f.kind==='dragon'?1.3:['gatekeeper','prism','tyrant'].includes(f.kind)?.98:['troll','knight','yeti','sandworm','djinn','rotwood','golem','stag','magmahound'].includes(f.kind)?1.1:WIDE.includes(f.kind)?1.18:1.3):1)).toFixed(3),w=f.elite?96:f.small?34:WIDE.includes(f.kind)?66:46;foes.set(f.id,{id:f.id,f,x,y:HY+(i%2?-7:3),s,h:h*s,w,fly:FLY.includes(f.kind),ghost:1,born:quick||still?-9:now+i*.07,ph:rnd(0,6)})}
  function place(m){const imp=m.kind==='imp',o={m,key:'m'+m.id,x:imp?HX-50:HX+54,y:imp?HY-34:HY+12,ph:rnd(0,6)};mins.set(m.id,o);return o}

  // ---------- drawing ----------
  const X=x=>ox+x*k,Y=y=>oy+y*k;
  const light=(x,y,r,col,a)=>{ctx.globalAlpha=clamp(a,0,1);ctx.drawImage(glow(col),X(x-r),Y(y-r),2*r*k,2*r*k)};
  const shadow=(x,y,w,a=.42)=>{ctx.globalAlpha=a;ctx.drawImage(glow('#12041c'),X(x-w*1.5),Y(y-w*.3),w*3*k,w*.6*k)};
  function drawHero(st,t){const[x0,y0,s]=heroPos,o=pose('hero'),F=st?.F,walk=F&&F.phase==='seek'&&!still,rest=F&&F.phase==='rest',b=still?0:Math.sin(t*(rest?1.7:2.6));let x=x0+o.x,y=y0+o.y;if(walk){y-=Math.abs(Math.cos(t*9.6))*2.6;o.rot+=.035}
   const down=Math.abs(o.rot)>1;stride+=((walk?1:0)-stride)*.16;if(next&&(hsReady(next)||!hs)){hs=next;next=null}if(!hs)return;
   if(t>blinkAt){blinkEnd=t+.13;blinkAt=t+rnd(1.8,5)}const sit=rest&&!hs.robe&&!hs.painted?1:0;y+=sit*11*s*hs.sy;
   shadow(x0+o.x*.9,y0+1,s*30,down?.3:.42);const sq=1+b*.012,c={rot:o.rot,sx:2-sq,sy:sq,a:o.a,white:o.white},T=(r,extra={})=>blitIn(r,x,y,c,extra),g=S(t*9.6)*.62*stride,px=hs.sx,py=hs.sy,k2=hs.robe?.45:1;
   if(hs.painted)paintedBody(T,c,o,t,b,rest,down,hs,set.cls,stride);else{
   T(hs.back,hs.sway?{shear:S(t*2.2)*.05+S(t*3.7)*.025+stride*(.2+S(t*9.6)*.06)+o.cape,py:-54*py}:{});
   T(hs.leg0,{rot:sit?-1.2:(g+o.leg)*k2,px:-7*px,py:-25*py,dy:hs.robe?-Math.max(0,S(t*9.6))*3*stride:0});T(hs.leg1,{rot:sit?-1.32:(-g-o.leg*.7)*k2,px:8*px,py:-25*py,dy:hs.robe?-Math.max(0,-S(t*9.6))*3*stride:0});
   T(hs.base,hs.robe?{shear:S(t*9.6)*.05*stride,py:-40*py}:{});T(hs.arm,{rot:o.arm+b*.02+S(t*9.6)*.1*stride,px:10*px,py:-48*py});T(hs.front,{rot:-S(t*9.6)*.03*stride,px:-10*px,py:-48*py});T(t<blinkEnd&&!still||down?hs.blink:hs.head,{dy:b*.9+sit*1.5,rot:(rest?.07:0)+b*.008+S(t*9.6)*.018*stride,px:0,py:-56*py})}
   if(down||!st)return;ctx.globalCompositeOperation='lighter';
   const wl=set.look&&set.look.w;if(wl&&wl[0]){const tip={warrior:[57,-68],archer:[44,-46],mage:[31.5,-98],warlock:[4,-34],cleric:[31,-92],bard:[14,-36],monk:[46,-42],thief:[60,-56],hunter:[52,-46]}[set.cls],A=o.arm,rx=(tip[0]-10)*hs.sx,ry=(tip[1]+48)*hs.sy,wx=x+(10*hs.sx+rx*Math.cos(A)-ry*Math.sin(A))*s,wy=y+(-48*hs.sy+rx*Math.sin(A)+ry*Math.cos(A))*s;
    if(wl[1]>1){const col=RAR[wl[1]].col;light(wx,wy,wl[1]>2?32:24,col,.42+.1*S(t*3));if(!still&&Math.random()<(wl[1]>2?.14:.07))add({k:'star',x:wx+rnd(-12,8),y:wy+rnd(-8,14),vy:-10,r:rnd(2.4,4),life:.7,col})}
    if(wl[2]>2){light(wx,wy,14+wl[2]*2,'#fff0c0',.3+.1*S(t*6));if(!still&&Math.random()<.05)add({k:'star',x:wx,y:wy,r:5,life:.4,col:'#ffffff'})}
    if(wl[0]>4&&!still&&Math.random()<.1)add({k:'glow',x:wx+rnd(-10,6),y:wy+rnd(-4,14),vy:rnd(-22,-8),r:rnd(1.4,2.6),life:.8,col:Art.GEM[wl[0]]})}
   if(set.cls==='mage'){const q=[x+31.5*hs.sx*s,y-98*hs.sy*s];light(q[0],q[1],24+b*2,wl&&wl[0]>2?Art.GEM[wl[0]]:'#7fe8ff',.75);if(!still&&Math.random()<.12)add({k:'star',x:q[0]+rnd(-6,6),y:q[1]+rnd(-6,6),vy:-9,r:3,life:.6,col:'#c8f8ff'})}
   if(set.cls==='warlock'){const q=[x+49*hs.sx*s,y-54*hs.sy*s];const fc=wl&&wl[0]>2?Art.GEM[wl[0]]:'#4fe87a';light(q[0],q[1]-4,30+Math.sin(t*17)*3,fc,.7);if(!still)for(let i=0;i<2;i++)add({k:'glow',x:q[0]+rnd(-3.4,3.4),y:q[1]+rnd(-1,3),vx:rnd(-4,4),vy:rnd(-46,-24),r:rnd(3.4,5.6),r1:.6,life:rnd(.28,.5),col:Math.random()<.35?'#ffffff':fc})}
   if(F&&F.shield>0){const a=.4+.12*Math.sin(t*4);light(x,y-40,60,'#6fc0ff',a*.7);ctx.globalAlpha=a+.2;ctx.strokeStyle='#c8ecff';ctx.lineWidth=1.8*k;ctx.beginPath();ctx.ellipse(X(x+2),Y(y-42),42*k,52*k,0,0,TAU);ctx.stroke()}
   if(F&&F.buffs.shout>0||F&&F.buffs.frenzy>0){light(x,y-30,58,'#ff8a3c',.32+.1*Math.sin(t*9));if(!still&&Math.random()<.3)add({k:'glow',x:x+rnd(-20,20),y:y,vy:rnd(-70,-40),r:2.6,life:.6,col:'#ffb060'})}
   if(F&&F.chain>0)for(let i=0;i<F.chain;i++){const A=t*2.4+i*TAU/5;light(x+Math.cos(A)*26,y-44+Math.sin(A)*9,7,'#6fffd0',.9)}
   if(F&&(F.buffs.march>0||F.buffs.reel>0)&&!still&&Math.random()<.07)add({k:'note',x:x+rnd(-26,26),y:y-rnd(40,80),vy:-20,vx:rnd(-6,6),r:rnd(4.5,6.5),life:1.4,col:F.buffs.march>0&&(F.buffs.reel<=0||Math.random()<.5)?'#ffb06a':'#8ad8ff',sway:12});
   if(set.cls==='cleric'){const q=[x+31*hs.sx*s,y-92*hs.sy*s];light(q[0],q[1],24+b*2,wl&&wl[0]>2?Art.GEM[wl[0]]:'#ffe48a',.55)}
   if(F&&F.buffs.eagle>0)light(x+8,y-66,34,'#d8ff70',.35);
   if(F&&F.buffs.smoke>0&&!still&&Math.random()<.25)add({k:'smoke',x:x+rnd(-24,24),y:y-rnd(0,40),vx:rnd(-8,8),vy:-10,r:12,grow:1.7,life:.9,a:.34,col:'#c8ccd8'});
   ctx.globalCompositeOperation='source-over'}
  const SWING={warrior:.85,thief:.8,monk:.45,archer:.3,hunter:.3,mage:.3,cleric:.32,warlock:.3,bard:0};
  function paintedBody(T,c,o,t,b,rest,down,hs,cls,stride){const py=hs.sy,w=S(t*9.6)*stride,hip=-24*py,A=clamp(o.arm,-1.1,1.2)*SWING[cls]+b*.018+w*.05,arm={rot:A,px:hs.pv[0],py:hs.pv[1],dy:b*.3},[l0,l1]=hs.legs||[];
   if(rest){c.sy*=.985-.008*b;c.rot+=.02}
   const lean={shear:-(b*.006+w*.012)-o.cape*.03,py:0},go=!down&&(stride>.02||Math.abs(o.leg)>.02);T(hs.armBack,{...arm,...lean});
   if(!go)T(hs.body,lean);
   else if(hs.robe||!l0||!l1){T(hs.body,{...lean,from:-999,to:hip});T(hs.body,{...lean,from:hip,shear:-w*.1,py:hip})}
   else{const mid=(l0[1]+l1[0])/2,L=l0[0]-4.5,R=l1[1]+4.5,g=w*.55+o.leg*.5,leg=(a,z,q)=>T(hs.body,{...lean,from:hip,left:a,right:z,shear:q,py:hip,up:Math.max(0,q)*.22});T(hs.body,{...lean,from:-999,to:hip});T(hs.body,{...lean,from:hip,right:L});T(hs.body,{...lean,from:hip,left:R});leg(L,mid,-g);leg(mid,R,g)}
   T(hs.arm,{...arm,...lean})}
  // the other heroes in the party, standing a little further back
  const mates=new Map,MATE=[[33,HY-22,.64],[152,HY-24,.64]];
  function mateSprites(o){const a=o.a,look=Art.lookOf(a.h.gear),id=set.place+a.race+a.cls+JSON.stringify(look);if(o.id!==id){o.id=id;o.next=painting(a.race,a.cls,look,o.s,()=>{o.next=null})}if(o.next&&['body','armBack','arm'].every(p=>o.next[p].ready)){o.hs=o.next;o.next=null}return o.hs}
  function drawMate(o,t,F){const H1=mateSprites(o);if(!H1)return;const p=pose(o.key),walk=F.phase==='seek'&&!still,out=o.a.hp<=0||F.phase==='dead',rest=F.phase==='rest',b=still?0:Math.sin(t*2.5+o.ph);o.str=(o.str||0)+((walk?1:0)-(o.str||0))*.16;o.lie=(o.lie||0)+((out?1:0)-(o.lie||0))*(still?1:.16);
    let x=o.x+p.x-o.lie*20,y=o.y+p.y;if(walk){y-=Math.abs(Math.cos(t*9.2+o.ph))*2.3;p.rot+=.03}p.rot-=o.lie*1.45;shadow(o.x+p.x*.9,o.y+1,o.s*30,.36);const c={rot:p.rot,sx:2-(1+b*.012),sy:1+b*.012,a:p.a,white:p.white};
    paintedBody((r,e={})=>blitIn(r,x,y,c,e),c,p,t,b,rest,o.lie>.4,H1,o.a.cls,o.str)}
  const mateBars=F=>{if(F.phase==='town')return;for(const o of mates.values()){const y=o.y-o.s*112-2;bar(o.x,y,34,4,clamp(o.a.hp/o.a.max,0,1),0,'#a8ffc0','#3fae68');label(o.a.name,Math.max(o.x,26),y-3.6,10.5,o.a.hp>0?'#ffffff':'#ffb0a6')}};
  function blitIn(r,x,y,c,e){if(!r||!r.ready)return;const s=r.s*k;ctx.save();ctx.translate(X(x),Y(y));if(c.rot)ctx.rotate(c.rot);ctx.scale(c.sx,c.sy);if(e.shear)ctx.transform(1,0,e.shear,1,-e.shear*e.py*s,0);if(e.dy)ctx.translate(0,e.dy*r.s*k);if(e.rot){const px=e.px*s,py=e.py*s;ctx.translate(px,py);ctx.rotate(e.rot);ctx.translate(-px,-py)}ctx.globalAlpha=c.a;const A=r.box[0]*s,B=r.box[1]*s,W1=r.c.width,H1=r.c.height;
   if(e.from!==undefined){if(e.up){ctx.translate(0,e.from*s);ctx.scale(1,1-e.up);ctx.translate(0,-e.from*s)}const x0=clamp(Math.round(((e.left??-999)-r.box[0])*s),0,W1),x1=clamp(Math.round(((e.right??999)-r.box[0])*s),0,W1),y0=clamp(Math.round((e.from-r.box[1])*s),0,H1),y1=clamp(Math.round(((e.to??999)-r.box[1])*s)+(e.to!==undefined?1:0),0,H1);if(x1>x0&&y1>y0){ctx.drawImage(r.c,x0,y0,x1-x0,y1-y0,A+x0,B+y0,x1-x0,y1-y0);if(c.white>0){ctx.globalAlpha=c.white*c.a;ctx.drawImage(r.white,x0,y0,x1-x0,y1-y0,A+x0,B+y0,x1-x0,y1-y0)}}}
   else{ctx.drawImage(r.c,A,B,W1,H1);if(c.white>0){ctx.globalAlpha=c.white*c.a;ctx.drawImage(r.white,A,B,W1,H1)}}ctx.restore()}
  const DT=.85,FX={once(o,w){if(o['did'+w]||still)return;o['did'+w]=1;const x=o.x,y=o.y;
    if(w==='thud'){shake=Math.max(shake,5);spray(14,x+14,y,{k:'smoke',col:'#c8b49a',v:56,r:11,grow:2,life:.8,a:.5,g:-10,sx:26})}
    if(w==='pop'){spray(34,x,y-o.h*.5,{k:'bubble',col:['#c8e07a','#f0ffb0'],v:130,r:4.4,life:.8,g:90,d:1.4});add({k:'ring',x,y:y-o.h*.5,r:12,r1:70,col:'#e8ffb0',life:.35,w:5})}
    if(w==='spark'){spray(18,x,y-o.h,{k:'star',col:o.f.elite?['#ffd070','#ffffff']:['#a8f4ff','#ffffff'],v:80,r:4,life:.8,d:1.6})}
    if(w==='crumble'){shake=Math.max(shake,7);spray(34,x,y-o.h*.45,{k:'shard',col:['#8a8c94','#6a6c76','#a4a6ae'],v:120,r:7,life:1,g:420,vr:8,sx:30,sy:40});spray(12,x,y,{k:'smoke',col:'#a8a8ae',v:50,r:15,grow:2,life:1,a:.5,g:-12,sx:26})}
    if(w==='spores'){spray(30,x,y-o.h*.5,{k:'smoke',col:o.f.elite?['#c83a2c','#f0a060']:['#8a3ab8','#d890f0'],v:90,r:16,grow:2,life:1.1,a:.6,g:-10,sx:20,sy:24});spray(24,x,y-o.h*.5,{k:'glow',col:'#f0c8ff',v:110,r:3,life:1,d:1.6})}
    if(w==='flare'){boom(x,y-o.h*.5,o.f.kind==='fireimp'&&o.f.elite?['#3a8aff','#a8d8ff']:['#ff6a24','#ffd060'],1.3);shake=Math.max(shake,7)}
    if(w==='glass'){shake=Math.max(shake,8);spray(46,x,y-o.h*.5,{k:'shard',col:['#1c1826','#5a5078','#a89ac8',o.f.elite?'#4affc0':'#ff8a3c'],v:190,r:8,life:1.1,g:420,vr:10,sx:30,sy:44})}
    if(w==='shatter'){shake=Math.max(shake,5);spray(30,x,y-o.h*.5,{k:'shard',col:o.f.elite?['#f0a8ff','#c060e8','#ffffff']:['#c8fbff','#7ce8ff','#ffffff'],v:150,r:6,life:.95,g:330,vr:9,sx:20,sy:34});spray(10,x,y-o.h*.4,{k:'smoke',col:'#d0f4ff',v:44,r:14,grow:2,life:1,a:.5,g:-14,sx:20})}
    if(w==='bones')spray(16,x,y-o.h*.5,{k:'bone',col:'#eee6d4',v:95,vy:-40,r:5,life:1,g:330,vr:9,sx:12,sy:26})},
   sand(o,q){if(!still&&Math.random()<.9)add({k:'dot',x:o.x+rnd(-30,30),y:o.y-rnd(0,o.h*(1-q)*.8),vx:rnd(8,40),vy:rnd(-20,14),g:60,r:rnd(1,2.6),life:.9,col:Math.random()<.5?'#e8c888':'#b8905a'})},
   ash(o,q){if(!still&&Math.random()<.8)add({k:'dot',x:o.x+rnd(-34,34),y:o.y-rnd(0,o.h*(1-q*.4)),vx:rnd(6,30),vy:rnd(-38,-10),r:rnd(1,2.4),life:.9,col:Math.random()<.3?'#7fe8a8':'#3a3444'})}};
  function drawFoe(o,t,gone){const f=o.f,soft=Art.PORTRAIT[f.kind]?.55:1,p=pose(o.id),r=mobSprite(f.kind,f.elite,o.s);let x=o.x+p.x,y=o.y+p.y,a=p.a,b=still||f.stun>0?0:Math.sin(t*3.3+o.ph),big=f.kind==='toad'||f.kind==='slime'?2:1,sx=1+b*.013*big,sy=1-b*.02*big,rot=p.rot,stone=0,sink=0;if(t>(o.wink||0)+.14)o.wink=t+rnd(1.5,5);
   if(f.kind==='harpy'||f.kind==='dragon'){const up=gone===undefined&&f.up>0;o.lift=(o.lift||0)+((up?1:0)-(o.lift||0))*(still?1:.09);y-=o.lift*(44+(still?0:Math.sin(t*5)*5));if(o.lift>.3&&!still){sx*=1+Math.sin(t*13)*.05*o.lift;sy*=1-Math.sin(t*13)*.07*o.lift}}
   if(f.kind==='sandworm'&&gone===undefined){o.sunk=(o.sunk||0)+((f.down>0?1:0)-(o.sunk||0))*(still?1:.16);sink=o.sunk*o.h*1.06;if(f.down>0&&!still&&Math.random()<.5)add({k:'dot',x:o.x+(HX+26-o.x)*clamp(1-f.down/2.2,0,1)+rnd(-14,14),y:o.y+rnd(-4,3),vy:rnd(-50,-18),vx:rnd(-20,20),g:180,r:rnd(1.4,2.8),life:.5,col:'#e8b880'})}
   if(o.fly){y-=8+(still?0:Math.sin(t*3+o.ph)*5);}
   if(f.faded>0&&gone===undefined)a*=.5+.1*Math.sin(t*9);
   if(gone!==undefined){const d={x:0,y:0,rot:0,sx:1,sy:1,a:gone>.62?1-(gone-.62)/.38:1};(DIE[f.kind]||(()=>{}))(gone,d,o,FX);x+=d.x;y+=d.y;rot+=d.rot;sx*=d.sx;sy*=d.sy;a=d.a;stone=d.stone||0;sink=d.sink||0;p.white=Math.max(p.white,.5*(1-gone*4))}else if(now<o.born+.62){const w=clamp((now-o.born)/.62,0,1),q=ease(w);x+=(1-q)*135;a=Math.min(1,w*2.4);if(!o.fly){y-=Math.abs(S(w*Math.PI*3))*7*(1-w*.5);rot+=S(w*Math.PI*6)*.05}}
   shadow(x,o.y+2,o.w*.62*(o.fly?.7:1),.4*a);
   blit(r,x,y,{rot,sx:sx*p.sx,sy:sy*p.sy,a,white:p.white,stone,sink,warp:f.stun>0?null:WARP[f.kind],t:t+o.ph,lids:!Art.PORTRAIT[f.kind]&&LID[f.kind]&&(gone!==undefined||t>o.wink&&!still)?LID[f.kind].map(q=>[q[0],q[1],q[2],f.elite&&q[4]||q[3]]):null,tint:f.stun>0?['#9fe4ff',.5*soft]:f.dots?.blight||f.dots?.plague?['#58d878',.2*soft]:f.dots?.venom?['#b8e050',.2*soft]:f.bark>2?['#6a4020',.05*f.bark]:f.ph>1&&!(f.wind>0)?['#ff5a2a',.12+.06*Math.sin(t*6)]:f.mad||f.wind>0?['#ff5a2a',f.wind>0?.16+.16*Math.sin(t*14):.22]:null});
   if(f.guard>0&&gone===undefined){ctx.globalCompositeOperation='lighter';light(x,y-o.h*.45,62,'#58f0a0',.3+.06*Math.sin(t*4));ctx.globalAlpha=.7;ctx.strokeStyle='#d0ffe0';ctx.lineWidth=2*k;ctx.beginPath();for(let i=0;i<=6;i++){const A=i*TAU/6+TAU/12;ctx.lineTo(X(x+Math.cos(A)*50),Y(y-o.h*.45+Math.sin(A)*56))}ctx.stroke();ctx.globalCompositeOperation='source-over'}
   if(f.kind==='wisp'&&gone===undefined){ctx.globalCompositeOperation='lighter';light(x,y-o.h*.5,44,f.elite?'#ffb050':'#58d8ff',.45+.1*Math.sin(t*5+o.ph));ctx.globalCompositeOperation='source-over';if(!still&&Math.random()<.25)add({k:'glow',x:x+rnd(-12,12),y:y-o.h*.6,vy:rnd(-34,-16),r:rnd(2,3.6),r1:.5,life:.7,col:f.elite?'#ffb050':'#8af0ff'})}
   if(gone===undefined){if(f.elite){ctx.globalCompositeOperation='lighter';light(x,y-o.h*.5,o.h*.95,'#ffb040',.2+.07*Math.sin(t*3));ctx.globalCompositeOperation='source-over';if(!still&&Math.random()<.12)add({k:'star',x:x+rnd(-34,34),y:y-rnd(0,o.h),vy:-12,r:3.4,life:.7,col:'#ffe08a'})}
    if(!still&&(f.dots.blight||f.dots.plague||f.dots.venom)&&Math.random()<.11)add({k:'bubble',x:x+rnd(-18,18),y:y-rnd(4,o.h*.7),vy:-22,r:2.4,life:.8,col:f.dots.venom?'#c4ea62':'#7ff09a'});
    if(!still&&f.stun>0&&Math.random()<.1)add({k:'star',x:x+rnd(-18,18),y:y-o.h+rnd(-4,10),r:4,life:.5,col:'#e8faff'})}}
  function bar(x,y,w,h,v,ghost,c1,c2){const R=(a,b,c,d,r)=>{ctx.beginPath();if(ctx.roundRect)ctx.roundRect(X(a),Y(b),Math.max(0,c*k),d*k,r*k);else ctx.rect(X(a),Y(b),Math.max(0,c*k),d*k)};ctx.globalAlpha=.94;ctx.fillStyle='#1d0c22';R(x-w/2-1.6,y-1.6,w+3.2,h+3.2,3);ctx.fill();if(ghost>v){ctx.fillStyle='#ffe9c0';R(x-w/2,y,w*ghost,h,1.6);ctx.fill()}if(v>0){const g=ctx.createLinearGradient(0,Y(y),0,Y(y+h));g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.fillStyle=g;R(x-w/2,y,w*v,h,1.6);ctx.fill();ctx.globalAlpha=.4;ctx.fillStyle='#ffffff';R(x-w/2+.8,y+.7,Math.max(0,w*v-1.6),h*.26,1);ctx.fill()}ctx.globalAlpha=1}
  function label(s,x,y,size,col,a=1,line=3){ctx.globalAlpha=a;ctx.font=`800 ${size*k}px "Alegreya Sans",sans-serif`;ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=line*k;ctx.strokeStyle='#1d0c22';ctx.strokeText(s,X(x),Y(y));ctx.fillStyle=col;ctx.fillText(s,X(x),Y(y));ctx.globalAlpha=1}
  function drawParts(dt,back){
   const solid=[],addv=[];for(const p of parts)(['glow','spark','ring','beam','slash','bolt','star','note'].includes(p.k)?addv:solid).push(p);
   const one=p=>{const q=p.t/p.life,a=p.a*(p.life>1.8?Math.min(1,q*5,(1-q)*2.4):p.k==='smoke'?(1-q)*Math.min(1,q*8+.3):1-q*q)*(p.blink?.5+.5*Math.sin(p.t*5+p.x):1),r=p.r1===undefined?p.r*(1+(p.grow?(p.grow-1)*q:0)):p.r+(p.r1-p.r)*(1-(1-q)*(1-q));if(a<=.01)return;const x=X(p.x),y=Y(p.y),R=r*k;ctx.globalAlpha=clamp(a,0,1);
    switch(p.k){
     case'glow':ctx.drawImage(glow(p.col),x-R*1.7,y-R*1.7,R*3.4,R*3.4);break;
     case'smoke':ctx.drawImage(puff(p.col),x-R*1.5,y-R*1.5,R*3,R*3);break;
     case'dot':case'drip':ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(x,y,R*(p.k==='drip'?.7:1),R*(p.k==='drip'?1.9:1),0,0,TAU);ctx.fill();break;
     case'spark':ctx.strokeStyle=p.col;ctx.lineWidth=R*(1-q*.6);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-p.vx*.055*k,y-p.vy*.055*k);ctx.stroke();break;
     case'ring':ctx.strokeStyle=p.col;ctx.lineWidth=(p.w||3)*k*(1-q)+.3;ctx.beginPath();ctx.ellipse(x,y,R,R*(p.flat?.28:1),0,0,TAU);ctx.stroke();break;
     case'star':{ctx.fillStyle=p.col;const z=R*(q<.3?q/.3:1-(q-.3)/.7*.6);ctx.beginPath();for(let i=0;i<8;i++){const A=i*TAU/8+(p.vr?p.rot*.3:0),d=i%2?z*.2:z;ctx.lineTo(x+Math.cos(A)*d,y+Math.sin(A)*d)}ctx.fill();ctx.globalAlpha*=.5;ctx.drawImage(glow(p.col),x-z*1.3,y-z*1.3,z*2.6,z*2.6);break}
     case'beam':{const w=R*(1-q*.55),h=170*k,g=ctx.createLinearGradient(x-w,0,x+w,0);g.addColorStop(0,rgba(p.col,0));g.addColorStop(.5,rgba(p.col,.85));g.addColorStop(1,rgba(p.col,0));ctx.save();ctx.fillStyle=g;for(let i=0;i<5;i++){ctx.globalAlpha=clamp(a,0,1)*(1-i/5)*.7;ctx.fillRect(x-w,y-h*(i+1)/5,w*2,h/5+.5)}ctx.restore();ctx.globalAlpha=a*.8;ctx.drawImage(glow(p.col),x-w*2,y-w*.6,w*4,w*1.2);break}
     case'tongue':{const u=Math.min(1,Math.min(q*5,(1-q)*5));ctx.strokeStyle='#1d0c22';ctx.lineCap='round';ctx.lineWidth=(p.r*2+2.6)*k;const x2=X(p.x+(p.x1-p.x)*u),y2=Y(p.y+(p.y1-p.y)*u);ctx.globalAlpha=1;for(const w of[1,0]){ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+x2)/2,(y+y2)/2-10*k,x2,y2);if(!w){ctx.strokeStyle=p.col;ctx.lineWidth=p.r*2*k}ctx.stroke()}break}
     case'bone':ctx.save();ctx.translate(x,y);ctx.rotate(p.rot);ctx.fillStyle='#1d0c22';for(const[g2,cl]of[[1,'#1d0c22'],[0,p.col]]){ctx.fillStyle=cl;const e=g2*.9*k;ctx.fillRect(-R-e,-R*.24-e,R*2+e*2,R*.48+e*2);for(const a of[-1,1])for(const b2 of[-1,1]){ctx.beginPath();ctx.arc(a*R,b2*R*.3,R*.36+e,0,TAU);ctx.fill()}}ctx.restore();break;
     case'note':{ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(p.t*5+p.x)*.3);const z=R;ctx.fillStyle=ctx.strokeStyle=p.col;ctx.beginPath();ctx.ellipse(-z*.4,z*.7,z*.5,z*.36,-.4,0,TAU);ctx.fill();ctx.lineWidth=z*.22;ctx.beginPath();ctx.moveTo(0,z*.6);ctx.lineTo(0,-z);ctx.quadraticCurveTo(z*.9,-z*.7,z*.7,z*.05);ctx.stroke();ctx.restore();ctx.globalAlpha*=.4;ctx.drawImage(glow(p.col),x-z*1.6,y-z*1.6,z*3.2,z*3.2);break}
     case'slash':{ctx.save();ctx.translate(x,y);ctx.rotate(p.rot);const z=R*(.8+q*.45);ctx.fillStyle=p.col;ctx.beginPath();ctx.moveTo(-z*.75,-z*.72);ctx.quadraticCurveTo(z*.75,-z*.45,z*.55,z*.8);ctx.quadraticCurveTo(z*(.3-q*.1),-z*(.12+q*.2),-z*.75,-z*.72);ctx.fill();ctx.globalAlpha*=.55;ctx.drawImage(glow(p.col),-z,-z,z*2,z*2);ctx.restore();break}
     case'bolt':{ctx.strokeStyle=p.col;ctx.lineWidth=R*1.3;ctx.beginPath();const n=9,dx=p.x1-p.x,dy=p.y1-p.y;for(let i=0;i<=n;i++){const j=i&&i<n?Math.sin(p.seed+i*12.9+Math.floor(p.t*28)*7)*13:0;ctx.lineTo(X(p.x+dx*i/n+j*.4),Y(p.y+dy*i/n+j))}ctx.stroke();ctx.globalAlpha*=.35;ctx.lineWidth=R*5;ctx.stroke();break}
     case'bubble':ctx.strokeStyle=p.col;ctx.lineWidth=.9*k;ctx.beginPath();ctx.arc(x,y,R,0,TAU);ctx.stroke();ctx.globalAlpha*=.4;ctx.fillStyle=p.col;ctx.fill();ctx.globalAlpha*=2.2;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-R*.35,y-R*.35,R*.25,0,TAU);ctx.fill();break;
     case'plus':ctx.fillStyle=p.col;ctx.fillRect(x-R*.28,y-R,R*.56,R*2);ctx.fillRect(x-R,y-R*.28,R*2,R*.56);break;
     case'coin':ctx.fillStyle='#a86a1c';ctx.beginPath();ctx.ellipse(x,y+.5*k,R*Math.abs(Math.cos(p.rot))+.4,R,0,0,TAU);ctx.fill();ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(x,y,R*Math.abs(Math.cos(p.rot))+.3,R*.92,0,0,TAU);ctx.fill();break;
     case'pic':painted2(p.id,p.x,p.y,R*2/k,{a:Math.min(1,q*9)*Math.min(1,(1-q)*3.2),rot:p.rot});break;
    default:ctx.save();ctx.translate(x,y);ctx.rotate(p.rot);ctx.fillStyle=p.col;ctx.beginPath();if(p.k==='shard'){ctx.moveTo(-R*.9,R*.3);ctx.lineTo(R*1.3,0);ctx.lineTo(-R*.4,-R*.55)}else if(p.k==='leaf'){ctx.moveTo(-R*1.3,0);ctx.quadraticCurveTo(0,-R*1.1,R*1.3,0);ctx.quadraticCurveTo(0,R*1.1,-R*1.3,0)}else{ctx.moveTo(-R*1.7,0);ctx.quadraticCurveTo(-R*.2,-R*1.05,R*1.5,-R*.1);ctx.quadraticCurveTo(0,R*.75,-R*1.7,0)}ctx.fill();if(p.k!=='shard'){ctx.strokeStyle='#00000040';ctx.lineWidth=.5*k;ctx.beginPath();ctx.moveTo(-R*1.7,0);ctx.lineTo(R*1.2,0);ctx.stroke()}ctx.restore()}};
   solid.forEach(one);ctx.globalCompositeOperation='lighter';addv.forEach(one);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1}
  function step(dt){for(const p of parts){p.t+=dt;p.vy+=p.g*dt;if(p.d){const f=Math.max(0,1-p.d*dt);p.vx*=f;p.vy*=f}if(p.to&&p.t>.22){const q=Math.min(1,dt*9);p.vx+=((p.to[0]-p.x)*7-p.vx)*q;p.vy+=((p.to[1]-p.y)*7-p.vy)*q}p.x+=(p.vx+(p.sway?Math.sin(p.t*1.7+p.r*9)*p.sway:0))*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;if(p.k==='drip'&&p.y>206){p.t=99;add({k:'ring',x:p.x,y:207,r:1,r1:9,col:'#c8fff4',life:.5,w:1.3,flat:1})}}parts=parts.filter(p=>p.t<p.life&&p.y<H+20)}
  function drawShots(dt){for(const s of shots){s.t+=dt;if(s.t<0)continue;const q=Math.min(1,s.t/s.d),x=s.x0+(s.x1-s.x0)*q,y=s.y0+(s.y1-s.y0)*q-Math.sin(q*Math.PI)*s.arc,a=Math.atan2(s.y1-s.y0,s.x1-s.x0),T=TRAIL[s.kind];if(q>=1){s.done=1;s.hit&&s.hit();continue}
    if(T){const R={fire:9,meteor:20,spark:8,shadow:9,ember:5,soul:4.5,sap:4,holy:8.5,note:6.5}[s.kind]*s.s;ctx.globalCompositeOperation='lighter';light(x,y,R*3,T[0],.8);light(x,y,R*1.1,'#ffffff',.85);ctx.globalCompositeOperation='source-over';if(!still)for(let i=0;i<(s.kind==='meteor'?6:2);i++)add({k:s.kind==='shadow'&&i?'smoke':'glow',x:x+rnd(-R,R)*.4,y:y+rnd(-R,R)*.4,vx:rnd(-16,16),vy:rnd(-22,8),r:R*rnd(.3,.62),r1:.5,life:rnd(.22,.5),col:T[Math.floor(Math.random()*T.length)],a:.9})}
    else{ctx.save();ctx.translate(X(x),Y(y));ctx.rotate(a);ctx.scale(k*s.s,k*s.s);const g=ctx.createLinearGradient(-52,0,0,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,250,225,.7)');ctx.fillStyle=g;ctx.fillRect(-52,-1.4,50,2.8);ctx.lineCap='round';ctx.strokeStyle='#1d0c22';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(8,0);ctx.stroke();ctx.strokeStyle=s.kind==='knife'?'#9a5c34':'#f0dfb8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(4,0);ctx.stroke();ctx.fillStyle='#eef4f8';ctx.strokeStyle='#1d0c22';ctx.lineWidth=1;ctx.beginPath();const z=s.kind==='knife'?-9:3;ctx.moveTo(z,-3.6);ctx.lineTo(13,0);ctx.lineTo(z,3.6);ctx.closePath();ctx.stroke();ctx.fill();if(s.kind==='arrow'){ctx.fillStyle='#e2574a';ctx.beginPath();ctx.moveTo(-22,-3.6);ctx.lineTo(-13,0);ctx.lineTo(-22,3.6);ctx.fill()}ctx.restore()}}
   shots=shots.filter(s=>!s.done)}

  function frame(t,dt,st){
   if(!pw||!set||document.hidden)return;now=t;if(++seen>120&&dt<.2){lag=lag*.97+dt*.03;if(lag>.034&&quality>1.3){quality=quality>2?1.9:1.3;seen=0;lag=0;fit()}}dt=Math.min(dt,.05);
   if(st)sync(st);ambient(dt);step(dt);
   ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
   if(!bg)return;shake*=Math.pow(.0018,dt);const jx=still?0:Math.sin(t*71)*shake*k*.5,jy=still?0:Math.cos(t*83)*shake*k*.36;
   const z=1.016;ctx.drawImage(bg,jx-pw*(z-1)/2,jy-ph*(z-1)/2,pw*z,ph*z);if(fade<1&&old){fade=Math.min(1,fade+dt*3);ctx.globalAlpha=1-fade;ctx.drawImage(old,0,0,pw,ph);ctx.globalAlpha=1;if(fade>=1)old=null}
   ctx.translate(jx,jy);const l=L();
   if(set.place==='rat'){const u=k*1,r=sprite('sail',Art.SAIL,[-66,-66,132,132],1,{line:.8});ctx.save();blit(r,239,92,{rot:still?.4:t*.42});ctx.restore()}
   ctx.globalCompositeOperation='lighter';l.lamps.forEach((m,i)=>light(m[0],m[1],m[3]*(1+.06*Math.sin(t*(3+i)+i*2)),m[2],.42+.08*Math.sin(t*(4.3+i)+i)));ctx.globalCompositeOperation='source-over';
   const F=st?.F;
   if(F&&F.phase==='rest'){const cx=HX+58,cy=HY+5;shadow(cx,cy,18);ctx.lineCap='round';for(const[a,b,c]of[[-13,-1,'#3a1f1c'],[13,-1,'#6a3b2a']]){ctx.strokeStyle='#1d0c22';ctx.lineWidth=7*k;ctx.beginPath();ctx.moveTo(X(cx+a),Y(cy));ctx.lineTo(X(cx-a*.7),Y(cy-7));ctx.stroke();ctx.strokeStyle=c;ctx.lineWidth=4.6*k;ctx.stroke()}ctx.globalCompositeOperation='lighter';light(cx,cy-12,74+Math.sin(t*13)*4,'#ff9a3c',.5);light(cx,cy-8,22,'#ffd070',.85);ctx.globalCompositeOperation='source-over';if(!still)for(let i=0;i<2;i++)add({k:'glow',x:cx+rnd(-7,7),y:cy-rnd(2,7),vx:rnd(-5,5),vy:rnd(-52,-26),r:rnd(4,7),r1:.6,life:rnd(.35,.65),col:Math.random()<.4?'#ffe07a':'#ff7a2c'});if(!still&&Math.random()<.12)add({k:'glow',x:cx,y:cy-16,vx:rnd(-9,9),vy:rnd(-44,-26),r:1.6,life:1.6,col:'#ffc060',sway:14})}
   const imp=[...mins.values()].filter(m=>m.m.kind==='imp'),pets=[...mins.values()].filter(m=>m.m.kind!=='imp');
   const drawMin=o=>{if(o.m.away>0)return;const p=pose(o.key),b=still?0:Math.sin(t*3.4+o.ph),fl=o.m.kind==='imp';shadow(o.x+p.x,fl?HY+2:o.y+1,fl?13:24,.34);blit(minSprite(o.m.kind),o.x+p.x,o.y+p.y+(fl?b*5:0),{rot:p.rot,sx:1,sy:fl?1:1+b*.018,white:p.white,warp:WARP[o.m.kind],t:t+o.ph});if(fl){ctx.globalCompositeOperation='lighter';light(o.x+p.x+12,o.y+p.y-13+b*5,16,'#ff9a3c',.6);ctx.globalCompositeOperation='source-over'}};
   behind(F,t);if(F&&F.phase!=='town')for(const o of mates.values())drawMate(o,t,F);imp.forEach(drawMin);if(set.glow&&F){const p=heroPos;ctx.globalCompositeOperation='lighter';light(p[0],p[1]-44*p[2]/.8,74*p[2]/.8,set.glow,.26+.07*S(t*2.1));ctx.globalCompositeOperation='source-over';if(!still&&Math.random()<.09)add({k:'star',x:p[0]+rnd(-26,26),y:p[1]-rnd(4,84),vy:-11,r:rnd(2.2,3.8),life:.9,col:set.glow})}drawHero(st,t);
   dead=dead.filter(o=>t<o.t0+DT);const L2=[...foes.values()].sort((a,b)=>a.y-b.y);for(const o of dead)drawFoe(o,t,clamp((t-o.t0)/DT,0,1));
   const tg=F&&F.phase==='fight'&&foes.size>1?(foes.get(F.tgt)||foes.values().next().value):null;
   for(const o of L2){if(o===tg){ctx.globalAlpha=.75;ctx.strokeStyle='#fff4c8';ctx.lineWidth=1.7*k;ctx.beginPath();ctx.ellipse(X(o.x),Y(o.y+2),o.w*.6*k,6.5*k,0,0,TAU);ctx.stroke();ctx.globalAlpha=1}drawFoe(o,t)}
   infront(F,t,tg||L2[0]);pets.forEach(drawMin);drawShots(dt);drawParts(dt);
   for(const o of L2){if(t<o.born+.2||o.f.down>0)continue;const f=o.f,v=clamp(f.hp/f.max,0,1),y=Math.max(20-oy/k,o.y-o.h-(o.fly?10:9)-(o.lift||0)*42);o.ghost=Math.max(v,o.ghost-dt*.55);bar(o.x,y,o.w,5.6,v,o.ghost,'#ff8f7c','#d42f38');if(f.guard>0)bar(o.x,y+7.6,o.w,3,clamp(f.guard/(f.max*.14),0,1),0,'#e8ffe8','#6fd89a');if(f.wind>0)bar(o.x,y+7.6,o.w,4.4,1-clamp(f.wind/2.3,0,1),0,'#ffe07a','#ff8a2c');
    label(f.small?f.name:`${f.name.replace(/^The (?=Gate|Prism|Storm)/,"")} ${f.lvl}`,o.x,y-4.6,f.small?10.5:12.5,f.elite?'#ffdf8a':'#ffffff');
    const m=[f.dots.blight&&'#5fe88a',f.dots.plague&&'#b8e05a',f.dots.venom&&'#d0f060',f.dots.siphon&&'#ff6a7c',f.stun>0&&'#9fe4ff',f.slow>0&&'#e0a850'].filter(Boolean);m.forEach((c,i)=>{ctx.fillStyle='#1d0c22';ctx.beginPath();ctx.arc(X(o.x-o.w/2+3.5+i*9),Y(y+(f.guard>0||f.wind>0?17:11.5)),4.2*k,0,TAU);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(X(o.x-o.w/2+3.5+i*9),Y(y+(f.guard>0||f.wind>0?17:11.5)),2.9*k,0,TAU);ctx.fill()})}
   for(const o of mins.values())if(!(o.m.away>0))bar(o.x,o.y-(o.m.kind==='imp'?60:50),30,3.4,clamp(o.m.hp/o.m.max,0,1),0,'#a8ffc0','#3fae68');
   if(F)mateBars(F);
   if(fore){const d=still?0:Math.sin(t*.32)*pw*.012;ctx.drawImage(fore,-pw*.04+d-jx,-jy)}
   for(const q of texts){q.t+=dt;if(q.t<0)continue;const p=q.t/q.d,s=(q.big?25:16.5)*(p<.16?.5+p/.16*.72:p<.28?1.22-(p-.16)/.12*.22:1);label(q.s,q.x,q.y-ease(Math.min(1,p*1.1))*26,s,q.col,p>.66?1-(p-.66)/.34:1,q.big?4.4:3.4)}texts=texts.filter(q=>q.t<q.d);
   ctx.setTransform(1,0,0,1,0,0);if(flash>.01&&!still){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=flash*.6;ctx.fillStyle=flashCol;ctx.fillRect(0,0,pw,ph);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;flash*=Math.pow(.004,dt)}
  }
  // keep the picture in step with the game, even after time away
  function sync(st){const F=st.F;if(st.G.lvl>=65)big(BIG[st.G.cls]);for(const m of F.minions)if(!mins.has(m.id))place(m);for(const[id,o]of mins)if(!F.minions.includes(o.m))mins.delete(id);
   const al=F.allies||[];for(const[id,o]of mates)if(!al.some(a=>a.id===id))mates.delete(id);al.forEach((a,i)=>{let o=mates.get(a.id);if(!o)mates.set(a.id,o={key:'a'+a.id,ph:rnd(0,6)});o.a=a;[o.x,o.y,o.s]=MATE[i]});
   if(F.phase!=='fight'){if(foes.size)foes.clear()}else if(F.foes.some(f=>f.hp>0)&&![...foes.keys()].some(id=>F.foes.some(f=>f.id===id)))layout(F.foes,true)}
  return{
   set(s){const a=set,same=a&&JSON.stringify(a)===JSON.stringify(s);if(same)return;if(a&&a.place===s.place&&a.shop===s.shop&&a.race===s.race&&a.cls===s.cls&&a.bare===s.bare&&!s.at&&pw){set=s;next=heroSprites();const x=heroPos[0],y=heroPos[1]-34;add({k:'glow',x,y,r:60,r1:24,col:'#ffe8a8',life:.5,a:.8});spray(14,x,y,{k:'star',col:['#ffe8a8','#ffffff'],v:60,r:4,life:.7,g:-20});return}set=s;heroPos=s.at||(s.place==='town'?[133,222,.66]:[HX,HY,HS]);if(!a||a.place!==s.place){foes.clear();mins.clear();dead=[];parts=[];shots=[];texts=[];anims.clear()}fit();paint()},
   event,frame,clear(){parts=[];texts=[];shots=[];dead=[];foes.clear();mins.clear();mates.clear();anims.clear();shake=flash=0},
   hit(cx,cy){const r=cv.getBoundingClientRect(),d=pw/r.width,x=((cx-r.left)*d-ox)/k,y=((cy-r.top)*d-oy)/k;if(set.place==='town'){if(y<28||y>192)return null;const i=x<137?0:x<261?1:2;return {shop:['trader','smith','apothecary'][i]}}
    let b=null,bd=60;for(const o of foes.values()){const q=Math.abs(x-o.x);if(q<bd&&y>o.y-o.h-26&&y<o.y+16){bd=q;b=o.id}}return b&&{foe:b}},
   get count(){return parts.length}};
 }
 return{make};
})();
