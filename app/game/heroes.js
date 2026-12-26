// Painted heroes. Each file holds two outfits side by side; each is the body, then the weapon arm, then a map of which pixels are hat, armour, weapon and boots (60, 120, 180, 240),
// so worn gear can recolour them.
const Hero=(()=>{
 const TIER={1:1,2:4,3:9,4:13,5:16},key=(r,c,n)=>`${r}_${c}_${n}`,bad=new Set,files={},done=new Map;
 const has=(r,c,n)=>!!HEROART[key(r,c,n)]&&!bad.has(key(r,c,n));
 // starter, fine or legendary outfit, from the gear worn; the closest one that is painted
 function outfit(r,c,look){let n=1;if(look){const t=(look.w[0]+look.h[0]+look.c[0]*2+look.b[0])/5;n=t<=3.2?1:t<=7.2?2:t<=11.5?3:t<=14.4?4:5}for(const q of[n,n-1,n-2,n-3,n-4,n+1,n+2])if(q>0&&q<6&&has(r,c,q))return q;return 0}
 const sheet=(r,c,k)=>`game/hero/${r}_${c}_${HEROART[k][4][0]}.webp`;
 const load=u=>files[u]=files[u]||new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>{delete files[u];no(new Error(u))};i.src=u});
 // colour maths (Lab)
 const lin=Float32Array.from({length:256},(_,i)=>{i/=255;return i>.04045?((i+.055)/1.055)**2.4:i/12.92}),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,g=t=>t>.206893?t*t*t:(t-16/116)/7.787;
 const toLab=(r,gr,b)=>{r=lin[r];gr=lin[gr];b=lin[b];const x=f((.4124*r+.3576*gr+.1805*b)/.95047),y=f(.2126*r+.7152*gr+.0722*b),z=f((.0193*r+.1192*gr+.9505*b)/1.08883);return[116*y-16,500*(x-y),200*(y-z)]};
 const un=v=>v<=0?0:v>=1?255:Math.round((v>.0031308?1.055*v**(1/2.4)-.055:12.92*v)*255);
 const toRgb=(L,a,b)=>{const y=(L+16)/116,X=.95047*g(y+a/500),Y=g(y),Z=1.08883*g(y-b/200);return[un(3.2406*X-1.5372*Y-.4986*Z),un(-.9689*X+1.8758*Y+.0415*Z),un(.0557*X-.204*Y+1.057*Z)]};
 const hex=h=>toLab(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))),ramp=(c,q,t)=>{const[a,b]=Art.RAMP[Art.USES[c][q][0]][t].map(hex);return a.map((v,i)=>(v+b[i])/2)};
 // how far each slot's colour has to move from the painted outfit to the piece worn
 function shifts(r,c,n,look){const m=HEROART[key(r,c,n)][1],o={};if(!look)return o;['h','c','w','b'].forEach((q,i)=>{const t=look[q][0];if(!m[q]||t===TIER[n])return;const a=ramp(c,q,TIER[n]),b=ramp(c,q,t),mL=Math.max(12,m[q][0]);
   const L=Math.min(2,Math.max(.4,(mL+(b[0]-a[0])*.8)/mL));o[i+1]={L,m:mL,a:m[q][1],b:m[q][2],da:b[1]-a[1],db:b[2]-a[2]}});return o}
 function tint(ctx,w,H,sh){const d=ctx.getImageData(0,0,w,H*3),p=d.data;for(let y=0;y<H*2;y++){const m=(H*2+y%H)*w;for(let x=0;x<w;x++){const i=(y*w+x)*4;if(p[i+3]<8)continue;const s=sh[Math.round(p[(m+x)*4]/60)];if(!s)continue;
    const[L,a,b]=toLab(p[i],p[i+1],p[i+2]),A=a-s.a,B=b-s.b,R=Math.hypot(s.a,s.b),rad=R<9?0:(A*s.a+B*s.b)/R,k=R<9?Math.exp(-(A*A+B*B)/330):Math.exp(-((B*s.a-A*s.b)**2/R/R/300+rad*rad/1500+Math.max(0,L-s.m-27)**2/300));if(k<.04)continue;const v=.45+.55*Math.min(1.5,L/s.m),q=toRgb(Math.min(98,L*(1+(s.L-1)*k)),a+(s.a+s.da-a+(R<9?A:A*.35))*k*(R<9?1:v),b+(s.b+s.db-b+(R<9?B:B*.35))*k*(R<9?1:v));p[i]=q[0];p[i+1]=q[1];p[i+2]=q[2]}}ctx.putImageData(d,0,0)}
 const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const idOf=(r,c,look)=>r+c+(look?['w','h','c','b'].map(q=>look[q][0]).join(''):'');
 // the finished hero: {body, arm, box, legs}
 function get(r,c,look){const n=outfit(r,c,look),id=idOf(r,c,look);if(!n)return null;if(done.has(id)){const v=done.get(id);done.delete(id);done.set(id,v);return v}
  const k=key(r,c,n),sh=shifts(r,c,n,look),need=Object.keys(sh).length>0,u=sheet(r,c,k),at=HEROART[k][4];
  const job={n,box:HEROART[k][0],legs:HEROART[k][2],pivot:HEROART[k][3],ready:null};job.wait=load(u).then(im=>{const w=at[2],h=at[3],all=cv(w,h),x=all.getContext('2d',{willReadFrequently:need});x.drawImage(im,at[1],0,w,h,0,0,w,h);
    const H=h/3;if(need)try{tint(x,w,H,sh)}catch(e){}
    const cut=t=>{const c=cv(w,H);c.getContext('2d').drawImage(all,0,-t);return c};return job.ready={body:cut(0),arm:cut(H)}}).catch(e=>{bad.add(k);done.delete(id);throw e});
  done.set(id,job);if(done.size>8)done.delete(done.keys().next().value);return job}
 // for menus: a picture inside an <svg> that uses the same units as the drawn heroes
 const at=([x,y,w,h],u)=>`<image href="${u}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
 function plain(r,c,arm=1){const n=outfit(r,c);if(!n)return'';const k=key(r,c,n),[x,y,w,h]=HEROART[k][0],[,ax,aw,ah,sw,sh]=HEROART[k][4],px=w/aw,py=3*h/ah,s=d=>`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image href="${sheet(r,c,k)}" x="${-ax*px}" y="${d}" width="${sw*px}" height="${sh*py}" preserveAspectRatio="none"/></svg>`;return`<g>${s(0)}${arm?s(-h):''}</g>`}
 let again=()=>{};
 function svg(r,c,look){const j=get(r,c,look);if(!j)return Art.hero(r,c,{look});if(!j.ready){if(!j.told){j.told=1;j.wait.then(()=>again()).catch(()=>again())}return plain(r,c)}if(!j.url){const b=j.ready.body,m=cv(b.width,b.height),x=m.getContext('2d');x.drawImage(b,0,0);x.drawImage(j.ready.arm,0,0);j.url=m.toDataURL('image/webp',.9)}return`<g>${at(j.box,j.url)}</g>`}
 return{get,has,outfit,plain,svg,box:(r,c)=>HEROART[key(r,c,outfit(r,c))]?.[0],set onready(f){again=f}};
})();
