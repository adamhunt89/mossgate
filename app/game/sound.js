// Every sound effect is made here, from tones, plucked strings and shaped noise. The music is the only thing loaded (game/music).
// Each one is worked out once into a short clip the first time it can be, then played back at slightly different pitches.
const Sound=(()=>{
 const SR=32000,KEY='mossgate-sound';let set={on:true,vol:.7,mus:true,mvol:.55},ctx=null,out=null,live=0,seed=7;
 try{Object.assign(set,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
 const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+R()*(b-a);
 const N=m=>440*2**((m-69)/12); // midi note to pitch

 // ---------- building blocks, all writing into kit k ----------
 function kit(c,dry,wet){
  const env=(g,t,a,d,v,hold=0)=>{g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);if(hold)g.gain.setValueAtTime(v,t+a+hold);g.gain.exponentialRampToValueAtTime(.0004,t+a+hold+d)};
  const nb=c.createBuffer(1,SR*2,SR),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=R()*2-1;
  const to=(n,o)=>{n.connect(dry);if(o.w!==0&&wet){const s=c.createGain();s.gain.value=o.w===undefined?1:o.w;n.connect(s);s.connect(wet)}};
  const filt=(n,o,t,end)=>{if(!o.lp&&!o.bp&&!o.hp)return n;const f=c.createBiquadFilter();f.type=o.lp?'lowpass':o.bp?'bandpass':'highpass';const v=o.lp||o.bp||o.hp;f.frequency.setValueAtTime(v,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,end);f.Q.value=o.q||(o.bp?1.2:.7);n.connect(f);return f};
  const k={
   // a pitched tone: f glides to f1
   tone(f,d,o={}){const t=o.t||0,a=o.a||.004,end=t+a+(o.h||0)+d,s=c.createOscillator(),g=c.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.mid)s.frequency.exponentialRampToValueAtTime(o.mid,t+(end-t)*.35);if(o.f1)s.frequency.exponentialRampToValueAtTime(o.f1,end);if(o.det)s.detune.value=o.det;
    if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=o.vib;lg.gain.value=(o.vd||.02)*f;l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(end)}
    let n=filt(s,o,t,end);if(o.rough){const m=c.createGain(),l=c.createOscillator(),lg=c.createGain();l.type='sawtooth';l.frequency.setValueAtTime(o.rough,t);l.frequency.linearRampToValueAtTime(o.rough*.6,end);m.gain.value=.55;lg.gain.value=.45;l.connect(lg);lg.connect(m.gain);n.connect(m);n=m;l.start(t);l.stop(end)}
    env(g,t,a,d,o.g||.3,o.h);n.connect(g);to(g,o);s.start(t);s.stop(end+.02)},
   // shaped noise
   hiss(d,o={}){const t=o.t||0,a=o.a||.003,end=t+a+(o.h||0)+d,s=c.createBufferSource(),g=c.createGain();s.buffer=nb;s.loop=true;let n=filt(s,o,t,end);
    if(o.rough){const m=c.createGain(),l=c.createOscillator(),lg=c.createGain();l.type='sawtooth';l.frequency.value=o.rough;m.gain.value=.5;lg.gain.value=.5;l.connect(lg);lg.connect(m.gain);n.connect(m);n=m;l.start(t);l.stop(end)}
    env(g,t,a,d,o.g||.3,o.h);n.connect(g);to(g,o);s.start(t,rr(0,1.5));s.stop(end+.02)},
   // struck metal and bells: one tone bending another
   bell(f,d,o={}){const t=o.t||0,s=c.createOscillator(),m=c.createOscillator(),mg=c.createGain(),g=c.createGain();s.frequency.value=f;m.frequency.value=f*(o.r||2.76);mg.gain.setValueAtTime(f*(o.i||1.6),t);mg.gain.exponentialRampToValueAtTime(f*.01,t+d*.7);m.connect(mg);mg.connect(s.frequency);env(g,t,o.a||.002,d,o.g||.25);s.connect(g);to(g,o);s.start(t);m.start(t);s.stop(t+d+.05);m.stop(t+d+.05)},
   // a plucked string
   pluck(f,d,o={}){const L=Math.ceil(d*SR),b=c.createBuffer(1,L,SR),x=b.getChannelData(0),p=Math.max(2,Math.round(SR/f)),z=new Float32Array(p);let prev=0;for(let i=0;i<p;i++){const v=R()*2-1;z[i]=prev=(o.soft||.5)*prev+(1-(o.soft||.5))*v}let j=0;const dm=o.damp||.996;for(let i=0;i<L;i++){const v=z[j],n=(j+1)%p;z[j]=(v+z[n])*.5*dm;x[i]=v*2.4*Math.exp(-4.2*i/L)*Math.min(1,(L-i)/600);j=n}
    const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=o.g||.4;const n=filt(s,o,o.t||0,(o.t||0)+d);n.connect(g);to(g,o);s.start(o.t||0)},
   // a brass-like note: stacked saws that open up as they swell
   horn(f,d,o={}){for(const e of[-6,5])k.tone(f,d,{...o,type:'sawtooth',det:e,a:o.a||.03,h:o.h===undefined?d*.5:o.h,lp:f*(o.dull||2.2),to:f*(o.dull||2.2)*2,g:(o.g||.2)*.7})},
   // a soft choir "ah"
   choir(f,d,o={}){for(const e of[-9,0,8])for(const[b,v]of[[750,1],[1150,.6],[2700,.25]])k.tone(f,d,{...o,type:'sawtooth',det:e,a:o.a||.18,h:o.h||d*.3,bp:b,q:6,g:(o.g||.2)*v*.5,vib:5,vd:.004})},
   thump(f,d,g=.6,o={}){k.tone(f,d,{f1:f*.36,g,a:.002,w:.2,...o});k.tone(Math.max(330,f*3),Math.min(.16,d*.5),{t:o.t,f1:Math.max(150,f*1.3),type:'triangle',a:.002,g:g*.5,w:.3});k.hiss(.03,{lp:Math.max(1300,f*9),g:g*.6,w:0,t:o.t})},
   coin(t,g=.2){k.bell(rr(3000,4600),.13,{t,r:1.53,i:.8,g,w:.5});k.bell(rr(5200,6400),.07,{t:t+.012,r:1.41,i:.4,g:g*.5,w:.3})}
  };return k}

 // ---------- the sounds: [length in seconds, echo, recipe] ----------
 const D={
  // buttons and shops
  tap:[.1,0,k=>{k.tone(640,.045,{f1:430,type:'triangle',g:.4});k.hiss(.012,{bp:2600,g:.25})}],
  tab:[.13,0,k=>{k.tone(392,.07,{type:'triangle',g:.35});k.tone(588,.07,{t:.035,type:'triangle',g:.3});k.hiss(.012,{bp:2200,g:.2})}],
  open:[.3,.15,k=>{k.hiss(.16,{a:.05,bp:500,to:2200,g:.16});k.tone(330,.14,{f1:494,type:'triangle',g:.22})}],
  close:[.25,.1,k=>{k.hiss(.13,{a:.02,bp:1900,to:500,g:.16});k.tone(470,.11,{f1:311,type:'triangle',g:.22})}],
  no:[.26,0,k=>{k.tone(208,.08,{type:'triangle',g:.4,lp:900});k.tone(165,.12,{t:.09,type:'triangle',g:.4,lp:800})}],
  equip:[.35,.1,k=>{k.hiss(.05,{bp:1100,g:.35});k.hiss(.07,{t:.08,bp:800,g:.4});k.bell(1500,.16,{t:.13,r:1.41,i:1.2,g:.14});k.thump(170,.06,.3,{t:.13})}],
  gold:[.3,.15,k=>{for(const t of[0,.05])k.coin(t)}],
  sell:[.6,.2,k=>{k.hiss(.05,{bp:900,g:.18});for(let i=0;i<7;i++)k.coin(.02+i*.05+rr(0,.02),rr(.14,.24))}],
  buy:[.5,.15,k=>{for(const t of[0,.07,.13])k.coin(t);k.thump(150,.07,.35,{t:.2});k.hiss(.05,{t:.2,bp:900,g:.25})}],
  anvil:[1,.35,k=>{for(const[t,v]of[[0,1],[.24,.8]]){k.bell(1180,.55,{t,r:2.41,i:1.8,g:.24*v});k.bell(1810,.35,{t,r:1.73,i:1.1,g:.16*v});k.hiss(.014,{t,hp:4000,g:.4*v,w:0});k.thump(210,.05,.4*v,{t})}}],
  bottle:[.5,.2,k=>{k.bell(2100,.2,{r:1.5,i:.3,g:.2});k.bell(2650,.18,{t:.08,r:1.5,i:.3,g:.18});for(let i=0;i<3;i++)k.tone(420+i*90,.05,{t:.17+i*.07,f1:760+i*110,g:.22})}],
  doorbell:[1,.4,k=>{k.bell(1568,.6,{r:3.01,i:.7,g:.2});k.bell(1976,.6,{t:.13,r:3.01,i:.7,g:.17});k.hiss(.09,{bp:300,g:.3})}],
  bubbles:[.9,.25,k=>{for(let i=0;i<9;i++){const f=rr(260,620);k.tone(f,.06,{t:i*.08+rr(0,.05),f1:f*2,g:rr(.12,.28)})}}],
  train:[.7,.35,k=>{[72,76,79].forEach((m,i)=>k.bell(N(m),.4,{t:i*.07,r:2,i:.6,g:.2}))}],
  steps:[.7,.1,k=>{for(let i=0;i<4;i++){k.hiss(.05,{t:i*.15,bp:700+i%2*160,g:.3});k.thump(120,.04,.25,{t:i*.15})}}],
  toggle:[.1,0,k=>{k.hiss(.01,{bp:3200,g:.35});k.tone(820,.03,{g:.2,type:'triangle'})}],
  // good and bad news
  level:[2.1,.45,k=>{[[60,0,.16],[64,.13,.16],[67,.26,.16]].forEach(([m,t,d])=>{k.horn(N(m),d,{t,g:.2});k.horn(N(m-12),d,{t,g:.14})});for(const m of[60,64,67,72])k.horn(N(m),.75,{t:.42,g:.15});k.horn(N(48),.75,{t:.42,g:.2});[84,88,91,96].forEach((m,i)=>k.bell(N(m),.7,{t:.44+i*.08,r:2,i:.5,g:.1}));k.thump(80,.3,.5,{t:.42});k.hiss(.6,{t:.42,hp:5000,g:.07})}],
  learn:[1.2,.45,k=>{[67,72,74,79].forEach((m,i)=>{k.bell(N(m),.6,{t:i*.09,r:2,i:.7,g:.2});k.tone(N(m-12),.3,{t:i*.09,type:'triangle',g:.12})})}],
  unlock:[1.7,.5,k=>{k.horn(N(55),.25,{g:.22});k.horn(N(60),.8,{t:.3,g:.24});k.horn(N(64),.8,{t:.3,g:.15});[84,86,91].forEach((m,i)=>k.bell(N(m),.5,{t:.5+i*.1,r:2,i:.4,g:.09}))}],
  elite:[1.9,.5,k=>{k.bell(73,1.5,{r:1.41,i:4,g:.5});k.thump(65,.5,.6);k.horn(N(38),.7,{t:.12,g:.3,dull:3});k.horn(N(39),.7,{t:.12,g:.2,dull:3});k.hiss(.9,{bp:900,to:300,g:.12})}],
  elitewin:[1.7,.45,k=>{[72,76,79,84].forEach((m,i)=>k.bell(N(m),.55,{t:i*.08,r:2,i:.8,g:.18}));for(const m of[60,64,67])k.horn(N(m),.55,{t:.32,g:.15});k.thump(80,.25,.45,{t:.32});for(let i=0;i<5;i++)k.coin(.5+i*.06,.13)}],
  victory:[4.4,.5,k=>{[[60,0],[60,.17],[60,.34],[65,.5],[64,1],[65,1.17],[67,1.34]].forEach(([m,t],i)=>{for(const x of[0,-12,-5])k.horn(N(m+x),i===3||i>5?.4:.13,{t,g:x?.13:.2})});for(const m of[48,60,64,67,72,76])k.horn(N(m),1.5,{t:2.05,g:.14});[84,88,91,96,100].forEach((m,i)=>k.bell(N(m),1.1,{t:2.05+i*.11,r:2,i:.5,g:.1}));for(const t of[0,.5,1.34,2.05])k.thump(72,.4,.6,{t});k.hiss(1.4,{t:2.05,hp:4500,g:.1})}],
  fall:[1.8,.45,k=>{k.thump(110,.35,.7);[69,65,62,57].forEach((m,i)=>{k.tone(N(m),.4,{t:.12+i*.24,type:'triangle',g:.24,h:.06,a:.02});k.tone(N(m-12),.4,{t:.12+i*.24,g:.18,h:.06,a:.02})})}],
  rise:[1,.4,k=>{[60,64,67].forEach((m,i)=>k.tone(N(m),.35,{t:i*.1,type:'triangle',g:.22,a:.02}))}],
  rare:[1.1,.45,k=>{[81,84,88,93,96].forEach((m,i)=>k.bell(N(m),.5,{t:i*.055,r:2.01,i:.5,g:.16}));k.hiss(.5,{hp:6000,g:.05,a:.1})}],
  drop:[.3,.1,k=>{k.hiss(.05,{bp:1300,g:.3});k.bell(1250,.13,{t:.03,r:1.41,i:1.3,g:.12});k.thump(140,.05,.3,{t:.03})}],
  pick:[.12,0,k=>{k.tone(500,.05,{f1:860,g:.3});k.hiss(.012,{bp:2000,g:.12})}],
  drink:[.8,.2,k=>{k.tone(300,.03,{f1:900,g:.4});k.hiss(.02,{bp:1500,g:.3});for(let i=0;i<4;i++)k.tone(240+i*26,.07,{t:.12+i*.11,f1:430+i*40,g:.3});k.bell(N(79),.3,{t:.5,r:2,i:.4,g:.12})}],
  heal:[.8,.45,k=>{[72,76,79,84].forEach((m,i)=>k.tone(N(m),.32,{t:i*.05,a:.03,g:.15,type:'sine'}));k.hiss(.35,{a:.1,hp:5000,g:.04})}],
  // blows
  hurt:[.22,0,k=>{k.thump(190,.1,.6);k.hiss(.06,{lp:1100,g:.4})}],
  hurtbig:[.42,.15,k=>{k.thump(150,.22,.8);k.hiss(.12,{lp:1500,to:400,g:.5});k.hiss(.02,{hp:2500,g:.3})}],
  dodge:[.22,.05,k=>k.hiss(.12,{a:.04,bp:1700,to:500,q:1.6,g:.4})],
  soak:[.3,.2,k=>{k.bell(1320,.2,{r:1.5,i:.7,g:.2});k.hiss(.03,{bp:2600,g:.2})}],
  swing:[.18,0,k=>k.hiss(.08,{a:.04,bp:700,to:2100,q:1.5,g:.4})],
  blade:[.2,.05,k=>{k.hiss(.06,{bp:4200,to:1300,g:.5,q:1});k.thump(200,.07,.5);k.bell(2300,.08,{r:1.41,i:1,g:.08})}],
  fist:[.16,0,k=>{k.thump(170,.08,.7);k.hiss(.03,{lp:1900,g:.5})}],
  bow:[.28,.05,k=>{k.pluck(116,.16,{g:.5,damp:.96});k.hiss(.12,{t:.02,a:.02,bp:2600,to:1100,q:1.8,g:.3})}],
  thwack:[.16,0,k=>{k.hiss(.03,{bp:1700,g:.6});k.thump(240,.05,.5)}],
  xbow:[.3,.05,k=>{k.hiss(.012,{bp:3000,g:.6});k.pluck(82,.14,{g:.6,damp:.95});k.thump(130,.05,.4);k.hiss(.1,{t:.03,bp:2200,to:900,q:1.6,g:.25})}],
  spark:[.24,.15,k=>{k.tone(760,.09,{f1:1500,g:.25,type:'triangle'});k.hiss(.08,{bp:3500,g:.14})}],
  zing:[.2,.1,k=>{k.hiss(.08,{bp:2100,to:600,g:.35});k.tone(900,.08,{f1:330,g:.3,type:'triangle'})}],
  shadow:[.34,.2,k=>{k.hiss(.17,{a:.03,bp:700,to:260,q:1.6,g:.5});k.tone(300,.18,{f1:130,g:.3,type:'triangle'})}],
  glow:[.35,.3,k=>{k.bell(N(84),.22,{r:2,i:.4,g:.2});k.tone(N(72),.12,{g:.14})}],
  crit:[.36,.15,k=>{k.hiss(.018,{hp:2200,g:.7});k.thump(150,.2,.9);k.hiss(.12,{t:.01,bp:1500,to:500,g:.4})}],
  bite:[.16,0,k=>{k.hiss(.025,{bp:1200,g:.5});k.hiss(.03,{t:.04,bp:800,g:.5});k.thump(170,.04,.3,{t:.04})}],
  // how each kind of monster goes down
  cluck:[.5,.05,k=>{for(const[t,f,d]of[[0,620,.05],[.09,680,.05],[.18,760,.16]]){k.tone(f,d,{t,mid:f*1.7,f1:f*.9,type:'sawtooth',bp:1900,q:2.2,g:.7,a:.008});k.hiss(d*.7,{t,bp:2400,g:.1})}}],
  squeak:[.34,.05,k=>{for(const[t,f]of[[0,2100],[.12,1800]])k.tone(f,.08,{t,mid:f*1.5,f1:f*.75,type:'triangle',g:.35,a:.01})}],
  screech:[.6,.3,k=>{k.tone(1300,.32,{mid:2300,f1:1000,type:'sawtooth',bp:2500,q:2,g:.6,a:.02,vib:34,vd:.05});k.hiss(.3,{bp:3400,g:.14,a:.03})}],
  growl:[.7,.15,k=>{k.tone(118,.4,{f1:62,type:'sawtooth',lp:900,to:350,rough:31,g:.7,a:.04});k.hiss(.32,{a:.04,bp:520,rough:31,g:.35})}],
  roar:[1.4,.35,k=>{k.tone(98,.9,{mid:132,f1:46,type:'sawtooth',lp:1300,to:300,rough:27,g:.75,a:.09});k.tone(147,.8,{mid:190,f1:70,type:'sawtooth',lp:1100,to:300,rough:37,g:.35,a:.09});k.hiss(.8,{a:.1,bp:700,to:300,rough:27,g:.5})}],
  squelch:[.42,.05,k=>{k.hiss(.13,{lp:1400,to:260,q:7,g:.45});k.tone(240,.13,{f1:85,g:.45});k.tone(170,.08,{t:.15,f1:330,g:.3});k.hiss(.05,{t:.15,lp:900,q:6,g:.3})}],
  rattle:[.6,.12,k=>{for(let i=0;i<9;i++){const t=i*.042+rr(0,.02),f=rr(900,2300);k.tone(f,.026,{t,f1:f*.8,type:'triangle',g:rr(.2,.45)});k.hiss(.008,{t,bp:f*1.6,g:.35})}k.thump(150,.07,.3,{t:.36})}],
  wail:[1.4,.6,k=>{k.tone(520,.8,{mid:860,f1:300,g:.32,a:.12,vib:6,vd:.03});k.tone(784,.7,{mid:1290,f1:450,g:.12,a:.14,vib:6.6,vd:.03});k.hiss(.7,{a:.15,bp:1300,to:500,q:4,g:.2})}],
  spit:[.5,.1,k=>{k.hiss(.26,{a:.02,bp:4300,q:.9,g:.4});k.hiss(.12,{t:.02,bp:2300,g:.2});for(let i=0;i<4;i++)k.hiss(.008,{t:.05+i*.04,bp:2800,g:.4})}],
  creak:[.8,.15,k=>{k.tone(74,.32,{f1:128,type:'sawtooth',bp:640,q:3,rough:19,g:.8,a:.03});k.hiss(.03,{t:.3,bp:1500,g:.6});k.thump(95,.22,.6,{t:.34});k.hiss(.2,{t:.34,bp:2700,g:.15})}],
  crumble:[1,.2,k=>{for(let i=0;i<8;i++)k.hiss(rr(.05,.12),{t:i*.07+rr(0,.04),lp:rr(500,1500),g:rr(.3,.6)});for(let i=0;i<3;i++)k.thump(rr(70,110),.14,.55,{t:i*.16})}],
  poof:[.4,.1,k=>{k.hiss(.2,{a:.01,lp:2400,to:400,g:.5});k.tone(320,.1,{f1:140,g:.2})}],
  // steel
  slash:[.36,.1,k=>{k.hiss(.1,{a:.05,bp:900,to:3400,q:1.4,g:.4});k.hiss(.05,{t:.12,bp:3800,to:1200,g:.6});k.thump(170,.12,.75,{t:.12});k.bell(1900,.14,{t:.12,r:1.41,i:1.4,g:.12})}],
  sweep:[.5,.12,k=>{k.hiss(.24,{a:.1,bp:500,to:2600,q:1.5,g:.55});k.hiss(.05,{t:.22,bp:3000,g:.35});k.thump(140,.1,.5,{t:.22})}],
  chop:[.5,.15,k=>{k.hiss(.1,{a:.06,bp:800,to:3000,q:1.5,g:.35});k.thump(120,.24,.95,{t:.14});k.hiss(.07,{t:.14,bp:2600,to:700,g:.7});k.bell(980,.25,{t:.14,r:1.41,i:2,g:.12})}],
  clang:[.7,.3,k=>{k.bell(620,.42,{r:1.73,i:2.6,g:.3});k.bell(1140,.3,{r:2.41,i:1.6,g:.18});k.thump(150,.12,.7);k.hiss(.02,{hp:2600,g:.45})}],
  cuts:[.46,.05,k=>{for(let i=0;i<3;i++){k.hiss(.045,{t:i*.1,a:.015,bp:2600+i*500,to:1500,q:1.4,g:.5});k.thump(230,.04,.35,{t:i*.1+.02})}}],
  knives:[.55,.1,k=>{for(let i=0;i<6;i++){k.hiss(.05,{t:i*.045,a:.02,bp:rr(2600,4200),to:1500,q:2,g:.35});k.bell(rr(2600,3600),.08,{t:.2+i*.035,r:1.41,i:1,g:.09})}}],
  warcry:[1,.3,k=>{k.tone(150,.5,{mid:215,f1:120,type:'sawtooth',lp:1500,rough:24,g:.5,a:.05});k.tone(226,.5,{mid:320,f1:180,type:'sawtooth',bp:1100,q:1.5,g:.4,a:.05});k.hiss(.4,{a:.06,bp:900,g:.25});k.thump(75,.35,.6)}],
  quake:[1.3,.3,k=>{k.thump(74,.7,1);k.thump(52,.8,.7,{t:.04});k.hiss(.6,{lp:700,to:120,g:.7});for(let i=0;i<6;i++)k.hiss(rr(.04,.1),{t:.16+i*.08,lp:rr(600,1600),g:.3})}],
  laststand:[1.5,.4,k=>{k.bell(440,.7,{r:1.73,i:3,g:.32});k.thump(80,.4,.9);k.hiss(.03,{hp:2400,g:.5});for(const m of[50,57,62])k.horn(N(m),.5,{t:.14,g:.2,dull:3})}],
  snap:[.36,.08,k=>{k.hiss(.012,{hp:1800,g:.8});k.bell(760,.16,{r:1.41,i:2.4,g:.24});k.thump(190,.07,.5);k.pluck(70,.2,{t:.04,g:.25,damp:.95})}],
  volley:[.75,.12,k=>{for(let i=0;i<5;i++){k.pluck(rr(100,130),.12,{t:i*.035,g:.3,damp:.95});k.hiss(.03,{t:.3+i*.055,bp:rr(1400,2100),g:.45});k.thump(rr(200,260),.04,.3,{t:.3+i*.055})}k.hiss(.26,{t:.06,a:.1,bp:2900,to:1200,q:1.6,g:.25})}],
  eagle:[.9,.5,k=>{k.tone(1900,.42,{mid:2700,f1:1500,type:'triangle',g:.3,a:.02,vib:15,vd:.02});k.hiss(.3,{bp:3300,q:3,g:.1})}],
  stormup:[1,.35,k=>{k.hiss(.6,{a:.25,bp:600,to:3200,q:1.4,g:.4});k.tone(90,.6,{f1:60,g:.4,a:.1});for(let i=0;i<5;i++)k.pluck(110+i*8,.1,{t:.1+i*.09,g:.2,damp:.95})}],
  comet:[1.5,.4,k=>{k.hiss(.26,{a:.16,bp:700,to:4200,q:1.3,g:.5});k.tone(300,.24,{f1:1200,g:.2,a:.08,type:'triangle'});k.thump(88,.6,1,{t:.3});k.hiss(.5,{t:.3,lp:3600,to:260,g:.8});[84,91,96].forEach((m,i)=>k.bell(N(m),.4,{t:.36+i*.05,r:2,i:.6,g:.08}))}],
  // magic
  fire:[.7,.2,k=>{k.hiss(.18,{a:.05,bp:500,to:1800,g:.5});k.hiss(.34,{t:.16,lp:2400,to:300,g:.7});k.thump(120,.2,.6,{t:.16})}],
  blast:[.9,.25,k=>{k.hiss(.05,{bp:2600,g:.4});k.thump(100,.35,1,{t:.08});k.hiss(.42,{t:.08,lp:3000,to:260,g:.8});k.hiss(.02,{t:.08,hp:2600,g:.5})}],
  meteor:[1.6,.35,k=>{k.tone(900,.4,{f1:170,g:.16,a:.05,type:'triangle'});k.hiss(.4,{a:.3,bp:900,to:400,g:.5});k.thump(70,.8,1,{t:.4});k.hiss(.8,{t:.4,lp:2600,to:160,g:.9});for(let i=0;i<5;i++)k.hiss(.05,{t:.6+i*.09,lp:rr(700,1800),g:.25})}],
  ice:[1,.45,k=>{for(let i=0;i<8;i++)k.bell(rr(2200,4800),rr(.12,.3),{t:i*.028,r:1.41,i:.9,g:.11});k.hiss(.35,{hp:5200,g:.16,a:.02});k.hiss(.02,{hp:3000,g:.35});k.tone(620,.3,{f1:240,g:.14})}],
  shield:[1,.45,k=>{k.tone(N(57),.5,{a:.1,g:.2,type:'triangle'});k.tone(N(64),.5,{a:.12,g:.18,type:'triangle'});k.tone(N(69),.5,{a:.14,g:.14});k.bell(N(88),.4,{t:.1,r:2,i:.4,g:.1});k.hiss(.35,{a:.15,bp:1500,to:3000,q:2,g:.1})}],
  zap:[.6,.25,k=>{for(let i=0;i<7;i++){k.hiss(rr(.012,.04),{t:i*.035+rr(0,.015),bp:rr(2200,5200),q:1,g:rr(.4,.8)});k.tone(rr(120,260),.03,{t:i*.035,type:'sawtooth',lp:3200,g:.3})}k.hiss(.3,{t:.05,lp:900,to:200,g:.4})}],
  stasis:[1.5,.5,k=>{k.tone(900,.6,{f1:110,a:.02,g:.25,type:'triangle'});k.hiss(.5,{bp:3500,to:300,q:3,g:.25});for(let i=0;i<4;i++)k.hiss(.012,{t:.55+i*.17,bp:2600-i%2*700,q:5,g:.7});k.bell(N(60),.8,{t:.5,r:1.5,i:.6,g:.16})}],
  starfall:[1.7,.6,k=>{[100,96,93,91,88,86,84,81].forEach((m,i)=>k.bell(N(m),.5,{t:.05+i*.085,r:2.01,i:.5,g:.13}));k.tone(N(45),1,{a:.3,g:.25,type:'triangle'});k.hiss(.9,{a:.3,bp:2400,to:700,q:2,g:.14})}],
  star:[.35,.35,k=>{k.tone(2300,.1,{f1:900,g:.16});k.bell(N(91),.2,{t:.06,r:2.01,i:.6,g:.2});k.thump(170,.06,.25,{t:.07})}],
  curse:[.8,.35,k=>{k.tone(233,.45,{f1:116,type:'sawtooth',lp:700,g:.35,a:.04,vib:7,vd:.03});k.tone(220,.45,{f1:104,type:'sawtooth',lp:600,g:.3,a:.04});k.hiss(.3,{a:.06,bp:600,q:3,g:.25})}],
  siphon:[.9,.35,k=>{k.hiss(.5,{a:.25,bp:300,to:1600,q:5,g:.5});k.tone(140,.5,{f1:330,a:.2,g:.25,type:'triangle',vib:9,vd:.05});for(const t of[.12,.3])k.thump(64,.1,.6,{t})}],
  summon:[.9,.35,k=>{k.hiss(.28,{a:.2,bp:300,to:1500,q:2,g:.5});k.thump(90,.25,.7,{t:.26});for(const[t,f]of[[.34,700],[.46,880],[.55,760]])k.tone(f,.07,{t,mid:f*1.4,f1:f*.8,type:'sawtooth',bp:1700,g:.4})}],
  summonb:[1.1,.4,k=>{k.hiss(.3,{a:.22,bp:250,to:1100,q:2,g:.5});k.thump(80,.3,.8,{t:.28});k.tone(105,.45,{t:.34,f1:70,type:'sawtooth',lp:800,rough:26,g:.6,a:.05});for(let i=0;i<5;i++)k.tone(rr(1000,2000),.02,{t:.34+i*.05,type:'triangle',g:.25})}],
  gas:[.9,.2,k=>{k.hiss(.5,{a:.04,lp:2600,to:350,g:.5});k.thump(110,.14,.4);for(let i=0;i<4;i++){const f=rr(180,340);k.tone(f,.06,{t:.12+i*.09,f1:f*1.7,g:.16})}}],
  rend:[1.1,.4,k=>{k.hiss(.3,{a:.02,bp:3000,to:500,q:1.4,rough:46,g:.7});k.tone(700,.4,{mid:980,f1:210,g:.22,a:.03,vib:8,vd:.04});k.thump(85,.35,.9,{t:.1});k.hiss(.3,{t:.1,lp:1600,to:200,g:.5})}],
  dread:[2.1,.5,k=>{k.tone(55,1.2,{mid:78,f1:32,type:'sawtooth',lp:700,to:200,rough:17,g:.8,a:.2});k.tone(82,1.1,{mid:104,f1:44,type:'sawtooth',lp:900,to:250,rough:23,g:.4,a:.2});k.thump(48,.9,.9,{t:.12});k.hiss(1,{a:.3,bp:400,rough:17,g:.4});k.choir(N(38),.8,{t:.2,g:.25})}],
  claw:[.45,.15,k=>{for(let i=0;i<3;i++)k.hiss(.06,{t:.02+i*.035,a:.015,bp:2400-i*300,to:800,q:1.3,g:.6});k.thump(105,.2,.8,{t:.05})}],
  venom:[.55,.12,k=>{k.hiss(.05,{bp:3200,to:1400,g:.5});k.hiss(.32,{t:.06,a:.03,bp:4000,q:.9,g:.25});for(let i=0;i<4;i++){const f=rr(400,800);k.tone(f,.035,{t:.1+i*.07,f1:f*1.6,g:.18})}}],
  shade:[1,.45,k=>{k.hiss(.4,{a:.16,bp:1500,to:300,q:3,g:.5});k.tone(196,.5,{f1:98,a:.1,g:.3,type:'triangle',vib:5,vd:.03});k.hiss(.12,{t:.42,a:.03,bp:900,to:2600,q:2,g:.3})}],
  deathmark:[1.8,.5,k=>{k.hiss(.06,{bp:3600,to:1200,g:.6});k.thump(110,.2,.8);k.bell(196,1.4,{t:.05,r:1.41,i:3,g:.42});k.bell(392,1,{t:.05,r:2.76,i:1,g:.14})}],
  // wild things
  howl:[1.7,.6,k=>{for(const[f,g,x]of[[330,.34,0],[660,.12,4],[990,.05,7]])k.tone(f,.75,{mid:f*1.62,f1:f*1.15,h:.2,a:.14,g,det:x,vib:5.4,vd:.012});k.hiss(.8,{a:.2,bp:900,q:3,g:.07})}],
  snarl:[.6,.1,k=>{k.tone(135,.26,{mid:190,f1:90,type:'sawtooth',lp:1500,rough:42,g:.7,a:.02});k.hiss(.24,{bp:1100,rough:42,g:.4,a:.02});k.hiss(.03,{t:.28,bp:1200,g:.6});k.thump(170,.06,.5,{t:.29})}],
  stampede:[1.3,.2,k=>{for(let i=0;i<14;i++)k.thump(rr(80,130),.07,rr(.35,.75),{t:i*.062+rr(0,.02)});k.hiss(.9,{a:.25,lp:600,g:.35})}],
  bear:[1.8,.45,k=>{k.tone(88,1.1,{mid:138,f1:58,type:'sawtooth',lp:1500,to:380,rough:24,g:.8,a:.1});k.tone(133,1,{mid:205,f1:88,type:'sawtooth',bp:900,q:1.3,rough:33,g:.5,a:.1});k.hiss(1,{a:.12,bp:800,to:350,rough:24,g:.5});k.thump(62,.5,.7)}],
  // light and song
  smite:[.7,.4,k=>{k.tone(1500,.12,{f1:500,g:.2});k.thump(130,.18,.6,{t:.08});k.bell(N(79),.4,{t:.08,r:2,i:1,g:.2});k.hiss(.2,{t:.08,hp:3500,g:.2})}],
  bless:[1.1,.5,k=>{[67,72,76,79,84].forEach((m,i)=>k.tone(N(m),.45,{t:i*.055,a:.04,g:.14}));k.bell(N(91),.5,{t:.26,r:2,i:.4,g:.09});k.hiss(.5,{a:.2,hp:5500,g:.05})}],
  hallow:[1.3,.55,k=>{k.choir(N(60),.55,{g:.3});k.choir(N(67),.55,{g:.22});k.hiss(.5,{t:.05,a:.1,bp:900,to:2200,g:.2});k.bell(N(84),.5,{t:.08,r:2,i:.6,g:.1})}],
  judge:[1.9,.5,k=>{k.thump(84,.5,1);k.bell(262,1.4,{r:2.76,i:2.2,g:.42});k.bell(524,.9,{r:2.4,i:1,g:.16});k.hiss(.3,{lp:3000,to:400,g:.5})}],
  titan:[2.2,.5,k=>{for(const m of[33,40,45])k.horn(N(m),1.1,{a:.12,g:.3,dull:3});k.thump(58,.9,1);k.thump(72,.4,.8,{t:.5});k.hiss(1,{a:.2,lp:900,to:200,g:.4});k.tone(80,1,{a:.2,f1:46,type:'sawtooth',lp:500,rough:22,g:.4})}],
  falcon:[1.4,.5,k=>{k.tone(2300,.5,{mid:3000,f1:1500,type:'sawtooth',bp:2600,rough:44,g:.4,a:.03});k.hiss(.5,{a:.1,bp:1800,to:4200,q:2,g:.3});[88,93,100].forEach((m,i)=>k.bell(N(m),.6,{t:.35+i*.07,r:2,i:.5,g:.12}))}],
  blackstar:[2.4,.5,k=>{k.tone(420,1.6,{f1:38,a:.1,type:'sawtooth',lp:900,g:.35});k.hiss(1.5,{a:.7,bp:500,to:2600,q:4,g:.45});k.tone(N(33),1.6,{a:.3,g:.35,type:'triangle',vib:6,vd:.03});k.bell(N(100),.8,{t:.3,r:1.41,i:1,g:.08})}],
  soulgate:[2.3,.6,k=>{k.tone(70,.9,{f1:96,type:'sawtooth',lp:600,rough:15,g:.5,a:.05});k.thump(62,.5,.9,{t:.75});for(const[m,t]of[[69,.7],[72,.85],[76,1]])k.choir(N(m),.8,{t,g:.24});k.hiss(1.2,{t:.7,a:.3,bp:900,to:300,q:3,g:.3})}],
  stolen:[1.9,.35,k=>{for(let i=0;i<4;i++)k.hiss(.014,{t:i*.13,bp:i%2?2100:2900,q:5,g:.7});k.bell(1240,.9,{t:.52,r:1.41,i:2,g:.32});k.tone(900,.5,{t:.52,f1:120,type:'triangle',g:.25});for(let i=0;i<8;i++){k.hiss(.05,{t:.75+i*.07,bp:3200+i*160,q:1,g:.5});k.coin(.78+i*.07,.1)}}],
  sanctuary:[2.3,.6,k=>{for(const[m,t]of[[55,0],[62,.05],[67,.1],[71,.18],[74,.26]])k.choir(N(m),1,{t,g:.22});k.bell(N(79),1.4,{r:2,i:.6,g:.2});k.bell(N(91),1,{t:.2,r:2,i:.4,g:.12});k.thump(90,.4,.4)}],
  legend:[2.2,.55,k=>{[50,54,57,62,66,69,74,78,81,86,90,93].forEach((m,i)=>k.pluck(N(m),1.3,{t:i*.05,g:.3}));for(const m of[62,66,69])k.choir(N(m),.9,{t:.5,g:.16});k.bell(N(98),.8,{t:.62,r:2,i:.4,g:.1})}],
  heaven:[2.2,.5,k=>{k.hiss(.35,{a:.25,bp:600,to:2800,q:2,g:.5});k.thump(52,1.1,1,{t:.3});k.bell(98,1.5,{t:.3,r:1.41,i:3,g:.45});k.hiss(.6,{t:.3,lp:3400,to:240,g:.7});for(const m of[50,57,62])k.horn(N(m),.7,{t:.34,g:.18,dull:3})}],
  choir:[2,.6,k=>{for(const[m,t]of[[60,0],[64,.08],[67,.16],[72,.24]])k.choir(N(m),.8,{t,g:.26});k.bell(N(96),.8,{t:.35,r:2,i:.4,g:.08})}],
  wings:[2.2,.55,k=>{for(const[m,t]of[[62,0],[66,.1],[69,.2],[74,.32]])k.choir(N(m),.9,{t,g:.24});for(const t of[.05,.42,.78])k.hiss(.17,{t,a:.09,lp:900,to:300,g:.45});[86,90,93,98].forEach((m,i)=>k.bell(N(m),.5,{t:.4+i*.08,r:2,i:.4,g:.08}))}],
  chord:[1,.3,k=>{[45,52,57,61,64].forEach((m,i)=>k.pluck(N(m),.8,{t:i*.008,g:.34,damp:.997}));k.thump(110,.12,.5);k.hiss(.08,{bp:1400,g:.25})}],
  lute:[.45,.15,k=>k.pluck(N(64),.4,{g:.6,damp:.993})],
  drums:[1.2,.2,k=>{for(const[t,v]of[[0,1],[.2,.5],[.3,.5],[.4,1],[.6,.6],[.8,1]]){k.thump(88,.2,v*.9,{t});k.hiss(.05,{t,bp:1900,g:v*.3})}}],
  musicbox:[1.8,.5,k=>{[88,84,79,81,76].forEach((m,i)=>k.bell(N(m),.6,{t:i*.18,r:3.01,i:.4,g:.2}))}],
  fiddle:[1.1,.25,k=>{[69,73,76,81,78,76].forEach((m,i)=>k.tone(N(m),.07,{t:i*.105,h:.05,a:.015,type:'sawtooth',lp:2800,g:.32,vib:6,vd:.006}))}],
  trumpet:[1.7,.45,k=>{[[67,0,.1],[67,.14,.1],[72,.28,.22],[76,.56,.6]].forEach(([m,t,d])=>{k.horn(N(m),d,{t,g:.3,dull:3});k.horn(N(m-5),d,{t,g:.14,dull:3})})}],
  finale:[1.7,.4,k=>{[50,57,62,66,69].forEach((m,i)=>k.pluck(N(m),.9,{t:i*.01,g:.32}));for(const t of[.16,.4,.58]){k.thump(rr(90,120),.2,.7,{t});k.hiss(.3,{t,bp:rr(1800,2800),to:600,g:.4});for(let i=0;i<4;i++)k.bell(rr(1800,3600),.2,{t:t+.05+i*.03,r:2,i:.6,g:.07})}}],
  showstopper:[2.8,.5,k=>{[50,57,62,66,69,74].forEach((m,i)=>k.pluck(N(m),1.4,{t:i*.012,g:.3}));for(const m of[50,62,66,69,74])k.horn(N(m),1,{t:.1,g:.13});k.thump(66,.8,1,{t:.1});k.hiss(.9,{t:.1,lp:4200,to:300,g:.5});for(const t of[.45,.7,.95,1.15]){k.thump(rr(90,130),.16,.45,{t});k.hiss(.25,{t,bp:rr(1800,3200),to:700,g:.3})}[86,90,93,98,102].forEach((m,i)=>k.bell(N(m),.7,{t:.5+i*.09,r:2,i:.5,g:.1}))}],
  // fists
  flurry:[.42,.05,k=>{for(let i=0;i<3;i++){k.hiss(.03,{t:i*.09,a:.012,bp:1300,q:1.5,g:.3});k.thump(170+i*22,.07,.8,{t:i*.09+.02});k.hiss(.02,{t:i*.09+.02,lp:2300,g:.5})}}],
  palm:[1,.35,k=>{k.thump(95,.45,1);k.hiss(.025,{hp:2000,g:.8});k.hiss(.55,{lp:1500,to:130,g:.65});k.tone(N(72),.2,{f1:N(60),g:.12})}],
  fists:[1,.2,k=>{for(let i=0;i<10;i++){const t=i*.045;k.thump(150+i*9,.05,.55,{t});k.hiss(.016,{t,lp:2600,g:.4})}k.thump(88,.35,1,{t:.48});k.hiss(.2,{t:.48,lp:2400,to:300,g:.6})}],
  bowl:[2.2,.5,k=>{k.bell(N(62),1.7,{r:2.71,i:.35,g:.34,a:.012});k.tone(N(62)*1.004,1.5,{g:.16,a:.05});k.bell(N(81),.8,{r:2,i:.2,g:.06})}],
  gong:[2.4,.55,k=>{k.bell(116,2,{r:1.41,i:3.4,g:.45,a:.012});k.bell(233,1.4,{r:1.73,i:1.4,g:.14});k.hiss(.8,{a:.05,bp:1500,to:500,g:.12})}],
  dragon:[2.3,.5,k=>{k.tone(105,1.1,{mid:175,f1:60,type:'sawtooth',lp:1900,to:400,rough:29,g:.7,a:.08});k.tone(210,.9,{mid:350,f1:120,type:'sawtooth',bp:1300,q:1.4,g:.35,a:.08});k.hiss(.9,{a:.1,bp:900,to:2400,g:.4});k.bell(130,1.6,{t:.4,r:1.41,i:3,g:.3});k.thump(70,.5,.9,{t:.4})}],
  // monster tricks
  windup:[1.1,.2,k=>{k.tone(60,.8,{f1:150,a:.5,type:'sawtooth',lp:500,to:1100,rough:14,g:.6});k.hiss(.7,{a:.5,lp:300,to:1200,g:.35})}],
  shatter:[.8,.35,k=>{k.hiss(.03,{hp:2500,g:.7});for(let i=0;i<9;i++)k.bell(rr(1800,4600),rr(.08,.25),{t:i*.025,r:1.41,i:1.2,g:.13});k.thump(150,.1,.5)}],
  flap:[.7,.15,k=>{for(const t of[0,.2,.4])k.hiss(.11,{t,a:.05,lp:1100,to:300,g:.6})}],
  gulp:[.5,.05,k=>{k.tone(180,.14,{f1:420,g:.5,a:.02});k.tone(260,.12,{t:.2,f1:80,g:.6});k.hiss(.08,{t:.2,lp:800,q:5,g:.3})}],
  sparkle:[.9,.5,k=>{for(let i=0;i<8;i++)k.bell(rr(1600,3800),.25,{t:i*.05,r:2.01,i:.4,g:.1})}]
 };
 // which sound each ability makes: [name, pitch]
 const CAST={titan:['titan'],falcon:['falcon'],blackstar:['blackstar'],soulgate:['soulgate'],stolen:['stolen'],alpha:['howl',.7],sanctuary:['sanctuary'],legend:['legend'],heaven:['heaven'],heavy:['slash',.92],bash:['clang'],cleave:['sweep',.9],shout:['warcry'],execute:['chop'],quake:['quake'],laststand:['laststand'],aimed:['bow',.85],twin:['bow',1.12],trap:['snap'],volley:['volley'],eagle:['eagle'],storm:['stormup'],comet:['comet'],firebolt:['fire'],nova:['ice'],ward:['shield'],chain:['zap'],meteor:['meteor'],stasis:['stasis'],starfall:['starfall'],blight:['curse'],imp:['summon'],siphon:['siphon'],hound:['summonb'],plague:['gas',.85],rend:['rend'],dread:['dread'],backstab:['chop',1.3],cuts:['cuts'],venom:['venom'],smoke:['gas',1.15],knives:['knives'],shade:['shade'],deathmark:['deathmark'],bolt:['xbow',.9],wolf:['howl'],command:['snarl'],blast:['blast'],frenzy:['howl',.86],stampede:['stampede'],spiritbear:['bear'],smite:['smite'],light:['bless'],aegis:['shield',1.12],hallow:['hallow'],judge:['judge'],mercy:['choir'],dawnwings:['wings'],chord:['chord'],march:['drums'],lull:['musicbox'],reel:['fiddle'],finale:['finale'],anthem:['trumpet'],showstopper:['showstopper'],flurry:['flurry'],palm:['palm'],calm:['bowl'],kick:['sweep',1.15],fists:['fists'],balance:['gong'],dragonsoul:['dragon']};
 // how loud next to the rest; anything not listed is .6
 const MIX={tap:.32,tab:.34,toggle:.3,open:.3,close:.28,no:.42,pick:.16,drop:.34,gold:.3,swing:.16,blade:.36,fist:.4,bow:.26,thwack:.34,xbow:.32,spark:.2,zing:.32,shadow:.24,glow:.22,lute:.26,bite:.2,star:.26,hurt:.34,hurtbig:.55,dodge:.26,soak:.26,crit:.5,heal:.3,steps:.3,poof:.32,level:.85,victory:.95,elite:.85,elitewin:.8,learn:.7,unlock:.75,rare:.6,fall:.75,
  cluck:.4,squeak:.3,screech:.36,growl:.46,squelch:.42,rattle:.42,wail:.36,spit:.34,creak:.44,crumble:.48,roar:.7,claw:.5,quake:.75,meteor:.75,comet:.8,dread:.85,bear:.85,dragon:.85,titan:.9,falcon:.65,blackstar:.85,soulgate:.8,stolen:.75,sanctuary:.8,legend:.8,heaven:.95,showstopper:.9,wings:.75,starfall:.75,deathmark:.75,laststand:.8,windup:.42,train:.45,anvil:.5,sell:.5,buy:.5};
 // the voice each monster falls with: [name, pitch]
 const DIE={mimic:['crumble',1.3],puppet:['rattle',1.3],juggler:['snarl',1.2],ringmaster:['curse',.75],tinsoldier:['clang',1.15],brassspider:['clang',1.35],steambull:['roar',.7],clockwarden:['clang',.55],voidling:['poof',.7],stareater:['wail',.6],echo:['shatter',1],unmaker:['dragon',.6],turnip:['squelch',1.35],fox:['squeak',.8],bee:['squeak',1.7],crab:['crumble',1.4],siren:['wail',1.25],angler:['squelch',.7],kraken:['roar',.6],sprite:['sparkle',1.2],griffin:['screech',.8],starknight:['clang',.85],phoenix:['dragon',1.25],titan:['crumble',.6],hydra:['roar',.8],colossus:['clang',.5],moth:['wail',.8],leviathan:['wail',.55],scarecrow:['curse',.7],gatekeeper:['crumble',.8],prism:['shatter',.85],tyrant:['roar',.8],chicken:['cluck'],rat:['squeak',1.1],boar:['growl',1.35],bear:['growl',.85],bat:['squeak',1.4],spider:['spit',1.1],lizard:['spit',.8],kobold:['snarl',1.35],slime:['squelch',1.1],toad:['squelch',.75],wisp:['wail',1.5],troll:['roar',1.05],skeleton:['rattle'],ghoul:['growl',1.05],ghost:['wail'],knight:['clang',.7],frostwolf:['snarl',.95],harpy:['screech'],wraith:['wail',.75],yeti:['roar',.95],scorpion:['spit',1.3],mummy:['curse',.8],sandworm:['roar',.7],djinn:['sparkle',.8],sporecap:['poof',.8],dryad:['creak',1.3],stag:['screech',.6],rotwood:['creak',.8],fireimp:['squeak',.75],magmahound:['snarl',.75],golem:['crumble'],dragon:['dragon',.8]};
 const HIT={melee:'blade',arrow:'thwack',quarrel:'thwack',spark:'zing',shadow:'zing',holy:'zing',note:'zing'},AUTO={melee:'swing',arrow:'bow',quarrel:'xbow',spark:'spark',shadow:'shadow',holy:'glow',note:'lute'};
 const DIP={level:1.6,victory:3.8,elitewin:1.2,unlock:1.3,fall:1.4,learn:.8};
 const LUTE=[0,3,5,7,10,12];

 // ---------- making and playing the clips ----------
 const clips={},busy={};let queue=[];
 async function make(name){
  if(clips[name])return clips[name];if(busy[name])return busy[name];
  return busy[name]=(async()=>{const[len,echo,fn]=D[name],tail=echo?.25+echo*.9:.04,c=new OfflineAudioContext(1,Math.ceil((len+tail)*SR),SR),dry=c.createGain(),low=c.createBiquadFilter(),cut=c.createBiquadFilter(),warm=c.createWaveShaper();let wet=null;
   // phone speakers can't play deep bass, so it is trimmed and given overtones that they can
   low.type='lowshelf';low.frequency.value=170;low.gain.value=-5;cut.type='highpass';cut.frequency.value=48;const cv=new Float32Array(1025);for(let i=0;i<1025;i++){const v=i/512-1;cv[i]=Math.tanh(2.6*v+.35*v*v)*.9}warm.curve=cv;warm.oversample='2x';dry.connect(low);low.connect(warm);warm.connect(cut);cut.connect(c.destination);
   if(echo){wet=c.createGain();wet.gain.value=echo*.55;const v=c.createConvolver(),n=Math.ceil((.3+echo*1.1)*SR),b=c.createBuffer(1,n,SR),x=b.getChannelData(0);let lp=0;for(let i=0;i<n;i++){const q=i/n;lp+=((R()*2-1)-lp)*(.7-.5*q);x[i]=i<SR*.008?0:lp*(1-q)**2.6}v.buffer=b;wet.connect(v);v.connect(cut)}
   seed=([...name].reduce((s,ch)=>s*31+ch.charCodeAt(0)|0,7)&0x3ffffff)|1;fn(kit(c,dry,wet));const b=await c.startRendering(),x=b.getChannelData(0);
   // even out loudness: the loudest twentieth of a second always lands at the same level
   const w=SR/20|0;const y=new Float32Array(x.length),h=Math.exp(-2*Math.PI*260/SR);let best=0,peak=0,full=0,u=0,s=0,p0=0,p1=0;for(let i=0;i<x.length;i++){p1=h*(p1+x[i]-p0);p0=x[i];y[i]=.8*p1+.25*x[i];s+=y[i]*y[i];u+=x[i]*x[i];if(i>=w){s-=y[i-w]*y[i-w];u-=x[i-w]*x[i-w]}if(u>full)full=u;if(s>best)best=s;const a=Math.abs(x[i]);if(a>peak)peak=a}
   const g=Math.min(.17/Math.sqrt(best/w||1e-9),.95/(peak||1),.34/Math.sqrt(full/w||1e-9)),end=x.length,f=SR*.03|0;for(let i=0;i<end;i++)x[i]*=g*(end-i<f?(end-i)/f:1);return clips[name]=b})()}
 async function pump(){if(pump.on)return;pump.on=1;while(queue.length){const n=queue.shift();try{await make(n)}catch{}await new Promise(r=>setTimeout(r,8))}pump.on=0}
 const FIRST=['tap','tab','toggle','no','open','close','swing','blade','hurt','crit','pick','drop'];
 function wake(){if(!set.on&&!set.mus)return;const A=window.AudioContext||window.webkitAudioContext;if(!A||!window.OfflineAudioContext)return;
  if(!ctx){try{ctx=new A()}catch{return}out=ctx.createGain();out.gain.value=level();const l=ctx.createDynamicsCompressor();l.threshold.value=-14;l.knee.value=10;l.ratio.value=8;l.attack.value=.002;l.release.value=.16;out.connect(l);l.connect(ctx.destination);bed=ctx.createGain();bed.gain.value=mlevel();bed.connect(ctx.destination);if(want)music(want,true);queue=[...FIRST,...Object.keys(D).filter(n=>!FIRST.includes(n))];pump()}
  if(ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{})}
 const level=()=>set.on?set.vol**1.6*1.5:0,last={};
 // o: p pitch, v loudness, gap seconds before the same sound may play again, wait seconds
 function play(name,o={}){
  if(!set.on||!ctx||ctx.state!=='running'||document.hidden)return;const now=ctx.currentTime,gap=o.gap===undefined?.05:o.gap;if(now-(last[name]??-9)<gap)return;const soft=(MIX[name]??.6)<.45;if(live>(soft?9:16))return;last[name]=now;if(DIP[name])dip(DIP[name]+(o.wait||0));
  const go=b=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=(o.p||1)*(o.flat?1:.96+Math.random()*.08);g.gain.value=(MIX[name]??.6)*(o.v||1);s.connect(g);g.connect(out);live++;s.onended=()=>{live--;g.disconnect()};s.start(ctx.currentTime+(o.wait||0))};
  if(clips[name])go(clips[name]);else{const t=performance.now();queue=queue.filter(n=>n!==name);make(name).then(b=>{if(performance.now()-t<180)go(b)}).catch(()=>{})}}

 // ---------- what the game reports ----------
 let castAt=-9;
 function event(t,d,E,CLASSES){
  if(!ctx||!set.on)return;const G=E.G,c=CLASSES[G.cls],r=c.range,fast=G.speed>1?2.5:1,far=r!=='melee';
  switch(t){
   case'cast':{const q=CAST[d.a.id];if(q){play(q[0],{p:q[1],v:d.manual?1.15:.9,gap:.12*fast,wait:!far||d.a.id==='comet'?0:.02});castAt=ctx.currentTime}break}
   case'auto':{const n=r==='melee'&&G.cls==='monk'?'swing':AUTO[r];play(n,{gap:.14*fast,p:r==='note'?2**(LUTE[Math.floor(Math.random()*6)]/12):G.cls==='monk'?1.25:1,flat:r==='note'});break}
   case'hit':if(d.ally){if(!d.dot)play(HIT[CLASSES[d.ally.cls].range],{gap:.3*fast,wait:.17,v:.4});break}if(d.dot||d.by&&CAST[d.by]&&!d.crit)break;{const w=far?.19:.17;if(d.crit&&ctx.currentTime-(last.crit??-9)>1.1*fast)play('crit',{gap:0,wait:w});else play(G.cls==='monk'?'fist':HIT[r],{gap:.1*fast,wait:w})}break;
   case'over':play(d.id==='sanctuary'?'smite':'meteor',{gap:.4,p:d.id==='sanctuary'?.8:.75,v:1.2});break;case'encore':play('lute',{gap:.15*fast,v:.7,p:1.5});break;
   case'beat':if(d.id==='blackstar')break;if(d.id==='soulgate'){play('zing',{gap:.4*fast,p:.7,v:.6,wait:.3});break}play(d.id==='starfall'?'star':'claw',{gap:.25*fast,wait:d.id==='starfall'?.22:.27,p:d.id==='dread'?.8:1});break;
   case'stormhit':play('thwack',{gap:.2*fast,v:.6,wait:.2});break;
   case'minionHit':play(d.m.kind==='imp'?'zing':'bite',{gap:.3*fast,v:.7,wait:.16});break;
       case'pilfer':play('pick',{gap:.4,v:.6});break;case'purse':play('sell',{gap:.4});break;case'fled':play('dodge',{gap:.4});break;case'road':play('unlock',{gap:1,v:.7});break;
    case'tangle':play('zing',{gap:.3,p:.7});break;case'rewound':play('anvil',{gap:.5,p:1.3,v:.6});break;case'rewind':play('unlock',{gap:1,p:.7});break;case'mirror':play('shatter',{gap:.3,v:.7});break;case'unmake':play('dragon',{gap:1,p:1.5,v:.6});break;case'minionGone':play('poof',{gap:.3});break;
   case'hurt':d.a>E.S.maxhp*.2?play('hurtbig',{gap:.2*fast,wait:.14}):play('hurt',{gap:.22*fast,wait:.14,v:Math.min(1,.55+d.a/E.S.maxhp*4)});break;
   case'dodge':play('dodge',{gap:.25*fast,wait:.1});break;
   case'soak':play('soak',{gap:.25*fast,wait:.12});break;
   case'heal':if(ctx.currentTime-castAt>.3)play('heal',{gap:3*fast});break;
   case'drink':play('drink',{gap:.5});break;
   case'kill':{if(d.f.fake)break;const q=DIE[d.f.kind];if(q)play(q[0],{p:(q[1]||1)*(d.f.elite?.72:d.f.small?1.35:1),v:d.f.elite?1.3:1,gap:.18*fast,wait:.1});break}
   case'elite':play(d.f.kind==='dragon'?'victory':'elitewin',{gap:2,wait:.45,flat:1});break;
   case'spawn':if(d.elite)play('elite',{gap:2,flat:1});break;
   case'loot':if(d.gear)d.gear.rar>1?play('rare',{gap:.4,wait:.35,p:d.gear.rar>2?.84:1}):play('drop',{gap:.3,wait:.3});else play('pick',{gap:.2*fast,wait:.3});break;
   case'level':play('level',{gap:1.5,flat:1,wait:.3});break;
   case'learn':play('learn',{gap:1,flat:1,wait:1.6});break;
   case'unlock':play('unlock',{gap:1,flat:1,wait:.9});break;
   case'fall':play('fall',{gap:1,flat:1});break;case'rise':play('rise',{gap:1,flat:1});break;
   case'mercy':play('choir',{gap:1});break;case'finish':break;
   case'move':play('steps',{gap:.6});break;case'floordone':play(d.n%10?'rise':'unlock',{gap:.8,wait:.4,flat:1});break;case'questdone':play('learn',{gap:1,flat:1,wait:.5});break;case'master':play('rare',{gap:1,wait:.6});break;case'vault':play('elitewin',{gap:1,flat:1,wait:1.4});break;
   case'enrage':play('growl',{p:.8,gap:.6});break;case'windup':play('windup',{gap:.6});break;case'slam':play('quake',{p:1.1,gap:.4,v:.8});break;
   case'shell':play('shield',{p:.9,gap:.4});break;case'cracked':play('shatter',{p:1.2,gap:.3});break;case'reborn':play('meteor',{gap:.5});break;case'song':play('wail',{p:1.5,gap:.6});break;case'inked':play('squelch',{gap:.5});break;case'avenge':play('zap',{gap:.3});break;case'egg':play('rare',{gap:.6});break;case'giantdown':play('victory',{gap:1});break;case'giantfall':play('fall',{gap:1});break;
   case'guard':play('shield',{p:.75,gap:.4});break;case'guardbreak':play('shatter',{gap:.3});break;case'interrupt':play('clang',{p:1.4,v:.5,gap:.3});break;
   case'soar':play('flap',{gap:.5,p:G.ground==='dragon'?.7:1});break;case'grounded':play('quake',{p:1.4,v:.5,gap:.4});break;
   case'burrow':play('crumble',{p:.8,v:.7,gap:.5});break;case'burst':play('crumble',{gap:.4});break;
   case'breath':case'scorch':play('fire',{p:.7,gap:.5});break;case'split':play('squelch',{gap:.2});break;case'mirage':play('sparkle',{gap:.5});break;
   case'phase':play('roar',{gap:.6,p:.75,v:1.3});break;case'gulp':play('gulp',{gap:.4});break;case'spat':play('gulp',{p:1.4,gap:.4});break;
   case'poof':play('poof',{gap:.15});break;case'cursed':play('curse',{gap:1.5,v:.7});break;case'held':play(d.flat?'hurtbig':'squelch',{gap:.5});break;
   case'swipe':play('squeak',{p:.8,gap:.4});break;case'faded':play('shade',{gap:.8,v:.5});break;case'tend':play('heal',{p:.7,gap:2});break;
  }}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(set))}catch{}}
 addEventListener('pointerdown',wake,true);addEventListener('pointerup',wake,true);addEventListener('keydown',wake,true);
 document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden?ctx.suspend().catch(()=>{}):ctx.resume().catch(()=>{})});
 // ---------- music: one looping track per area, faded from one to the next ----------
 // each file holds half a second of its own end before the loop and of its start after it, so the join is never heard
 const LEN=/*LEN*/{boss:112.94122,fen:72.0,fields:107.6634,peak:95.98458,caves:76.36356,desert:74.99998,frost:85.31923,gloam:93.17617,graveyard:90.38143,town:86.10787,tower2:80.02855,tower:81.36583,giant:99.84,sky:83.46807,city:90.62707,gate:99.49542,fair:88.00009,gears:92.16,edge:77.80821}/*END*/,PAD=.5,tracks={},spots={};let bed=null,want='',playing='',quiet=0;
 const mlevel=()=>set.mus?set.mvol**1.6*.75:0;
 function track(n){if(!tracks[n])tracks[n]=fetch('game/music/'+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{setTimeout(()=>delete tracks[n],2e4);return null});return tracks[n]}
 function stop(n,sec){const p=spots[n];if(!p||!p.src)return;const t=ctx.currentTime;p.at=PAD+((p.at-PAD+(t-p.t0))%LEN[n]);p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,sec/3);p.src.stop(t+sec*1.6);p.src=null}
 // the boss track cuts in fast; coming back, an area's tune picks up where it left off
 async function music(n,again){
  if(n===want&&!again)return;want=n;if(!ctx||!set.mus||!n||!LEN[n])return;const b=await track(n);if(want!==n||playing===n&&spots[n]?.src||!set.mus)return;
  const fast=n==='boss'?.5:1.8;if(playing&&playing!==n)stop(playing,n==='boss'?.7:2.2);playing=n;
  // decoded music is big, so only this track, the last one and the boss stay in memory
  recent=[n,...recent.filter(x=>x!==n)];for(const x of recent.splice(2))if(x!=='boss')delete tracks[x];
  if(!b)return;const p=spots[n]||(spots[n]={at:PAD});if(n==='boss')p.at=PAD;const s=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime;s.buffer=b;s.loop=true;s.loopStart=PAD;s.loopEnd=PAD+LEN[n];g.gain.setValueAtTime(0,t);g.gain.setTargetAtTime(1,t+.02,fast/3);s.connect(g);g.connect(bed);s.start(t,p.at);p.src=s;p.g=g;p.t0=t}
 let recent=[];
 // fanfares get room: the music dips under them
 function dip(sec){if(!bed||!set.mus)return;const t=ctx.currentTime;bed.gain.cancelScheduledValues(t);bed.gain.setTargetAtTime(mlevel()*.3,t,.08);bed.gain.setTargetAtTime(mlevel(),t+sec,.6)}
 const bedset=()=>{if(bed){bed.gain.cancelScheduledValues(ctx.currentTime);bed.gain.setTargetAtTime(mlevel(),ctx.currentTime,.03)}};
 // for the sound check in the menu
 const demo=(kind,id)=>{wake();const q=kind==='cast'?CAST[id]:kind==='die'?DIE[id]:[id];make(q[0]).then(()=>play(q[0],{p:q[1],gap:0,v:1.1,flat:1}))};
 return{play,event,demo,music,tunes:LEN,dip,wake,make,names:Object.keys(D),cast:CAST,die:DIE,get on(){return set.on},get vol(){return set.vol},get mus(){return set.mus},get mvol(){return set.mvol},
  turnMusic(v){set.mus=v;save();if(v){wake();const n=want;want='';playing=playing===n&&spots[n]?.src?playing:'';if(n)music(n,true)}else if(ctx&&playing){stop(playing,.3);playing=''}bedset()},volMusic(v){set.mvol=v;save();bedset()},get playing(){return playing},
  turn(v){set.on=v;save();if(v)wake();if(out)out.gain.value=level()},volume(v){set.vol=v;save();if(out)out.gain.setTargetAtTime(level(),ctx.currentTime,.02)}};
})();
