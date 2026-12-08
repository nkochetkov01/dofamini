/* ===== 3D-РЕНДЕР БУКВ Dofa Mini =====
   Каждая буква рисуется как настоящий надутый предмет:
   1) форма буквы из шрифта (js/font.js) → маска;
   2) расстояние от каждой точки до края → «надутая» высота (круглый профиль у краёв);
   3) по высоте считаем наклон поверхности (нормаль) и освещаем:
      мягкий свет сверху-слева, затенение краёв, блики глянца, отражение неба;
   4) результат — картинка PNG, она кешируется и дальше показывается мгновенно.
   Настройки света — в объекте LIGHT ниже. */
/* Тяжёлый расчёт идёт в фоновых потоках (Web Worker), поэтому страница не подвисает.
   Если браузер их не умеет — считаем как раньше, маленькими порциями. */
self.DM3D=(()=>{
  const IN_W=typeof document==='undefined';
  const mk=(w,h)=>{if(IN_W)return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const LIGHT={
    dir:[-.36,-.5,.9],        /* откуда свет: x влево, y вверх, z на зрителя */
    ambient:.46,              /* общий свет (тени не чёрные) */
    diffuse:.62,              /* сила основного света */
    glossSpec:.6,glossShine:160,glossSoft:.04,glossSoftShine:20,glossRim:.05,
    matteSpec:.1,matteShine:4,matteRim:.06,   /* матовый: мягкий атласный отсвет */
    fat:1.32,                /* насколько буква толще своего «скелета» */
    rings:0,                  /* кольца 3D-печати на матовых */
    inflate:.62              /* насколько круглые края: 1 = как трубка, меньше = площе лицо */
  };
  /* размер картинки под экран: на обычном экране меньше пикселей — считается и рисуется быстрее */
  let H=IN_W?600:Math.round(Math.min(600,Math.max(380,260*(self.devicePixelRatio||1))));                /* высота картинки буквы в пикселях */
  const FRAME_Y0=-70,FRAME_H=216; /* вертикальная рамка в единицах шрифта (одинакова для всех букв) */
  const cache=new Map(),queue=[],waiting=new Map();let busy=false;

  const toLin=c=>{c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)};
  const toSrgb=v=>{v=v<=0?0:v>=1?1:v;return 255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055)};
  const LUT=new Float32Array(256);for(let i=0;i<256;i++)LUT[i]=toLin(i);
  const hexRGB=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};

  /* точное евклидово расстояние (Felzenszwalb) */
  function edt1(f,n,d,v,z){let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;
    for(let q=1;q<n;q++){let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);
      while(s<=z[k]){k--;s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k])}k++;v[k]=q;z[k]=s;z[k+1]=1e20}
    k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const t=q-v[k];d[q]=t*t+f[v[k]]}}
  function edt(inside,w,h){const INF=1e20,g=new Float32Array(w*h),m=Math.max(w,h),f=new Float32Array(m),d=new Float32Array(m),v=new Int32Array(m),z=new Float32Array(m+1);
    for(let i=0;i<w*h;i++)g[i]=inside[i]?INF:0;
    for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=g[y*w+x];edt1(f,h,d,v,z);for(let y=0;y<h;y++)g[y*w+x]=d[y]}
    for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=g[y*w+x];edt1(f,w,d,v,z);for(let x=0;x<w;x++)g[y*w+x]=Math.sqrt(d[x])}
    return g}
  function blur(a,w,h,r){const t=new Float32Array(w*h),n=2*r+1;
    for(let y=0;y<h;y++){let s=0;for(let x=-r;x<=r;x++)s+=a[y*w+Math.min(w-1,Math.max(0,x))];
      for(let x=0;x<w;x++){t[y*w+x]=s/n;s+=a[y*w+Math.min(w-1,x+r+1)]-a[y*w+Math.max(0,x-r)]}}
    for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x];
      for(let y=0;y<h;y++){a[y*w+x]=s/n;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}}

  /* рисуем узор декора (из SVG-плитки) прямо на холсте */
  function drawSvgTile(ctx,markup){
    const doc=new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`,'image/svg+xml');
    const walk=(el)=>{for(const n of el.children){ctx.save();
      const tr=n.getAttribute('transform');if(tr)tr.replace(/(translate|scale|rotate)\(([^)]*)\)/g,(_,f,a)=>{const p=a.split(/[\s,]+/).map(Number);
        if(f==='translate')ctx.translate(p[0]||0,p[1]||0);else if(f==='scale')ctx.scale(p[0],p.length>1?p[1]:p[0]);
        else{if(p.length>2){ctx.translate(p[1],p[2]);ctx.rotate(p[0]*Math.PI/180);ctx.translate(-p[1],-p[2])}else ctx.rotate(p[0]*Math.PI/180)}});
      const op=n.getAttribute('opacity');if(op)ctx.globalAlpha*=+op;
      const fill=n.getAttribute('fill')??(n.tagName==='g'?null:'#000'),stroke=n.getAttribute('stroke'),sw=+(n.getAttribute('stroke-width')||1);
      const pf=n.closest('[fill]')?.getAttribute('fill'),ps=n.closest('[stroke]')?.getAttribute('stroke');
      let p=null;
      if(n.tagName==='circle'){p=new Path2D();p.arc(+n.getAttribute('cx'),+n.getAttribute('cy'),+n.getAttribute('r'),0,7)}
      else if(n.tagName==='ellipse'){p=new Path2D();p.ellipse(+n.getAttribute('cx'),+n.getAttribute('cy'),+n.getAttribute('rx'),+n.getAttribute('ry'),0,0,7)}
      else if(n.tagName==='path')p=new Path2D(n.getAttribute('d'));
      if(n.tagName==='g'){walk(n)}else if(p){const F=fill??pf,S=stroke??ps;
        if(F&&F!=='none'){ctx.fillStyle=F;ctx.fill(p)}
        if(S&&S!=='none'){ctx.strokeStyle=S;ctx.lineWidth=sw;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(p)}}
      ctx.restore()}};
    walk(doc.documentElement)}

  /* основной рендер одной формы */
  function shade(o){
    const {w,h,draw,hex,gloss,tile,tileW,tileScale,det,scale}=o;
    const cv=mk(w,h);const cx=cv.getContext('2d',{willReadFrequently:true});
    cx.fillStyle='#fff';cx.strokeStyle='#fff';draw(cx,1);
    const N=w*h,ins=new Uint8Array(N),alpha=new Float32Array(N);let holeCut=null;
    let A=cx.getImageData(0,0,w,h).data;
    if(o.fat){
      /* 1) находим дырки у «тонкой» буквы */
      const thin=new Uint8Array(N);for(let i=0;i<N;i++)thin[i]=A[i*4+3]>127;
      const seen=new Uint8Array(N),st=[];const push=i=>{if(!seen[i]&&!thin[i]){seen[i]=1;st.push(i)}};
      for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
      while(st.length){const i=st.pop(),x=i%w;if(x>0)push(i-1);if(x<w-1)push(i+1);if(i>=w)push(i-w);if(i<N-w)push(i+w)}
      const hole=new Uint8Array(N);for(let i=0;i<N;i++)hole[i]=!thin[i]&&!seen[i];
      const dh=edt(hole,w,h);
      /* у каждой дырки своя глубина: оставляем её середину открытой */
      const lab=new Int32Array(N).fill(-1),mx=[];
      for(let i=0;i<N;i++)if(hole[i]&&lab[i]<0){const id=mx.length;let m=0;lab[i]=id;st.push(i);
        while(st.length){const j=st.pop();if(dh[j]>m)m=dh[j];const x=j%w;for(const k of[x>0?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(k>=0&&k<N&&hole[k]&&lab[k]<0){lab[k]=id;st.push(k)}}mx.push(m)}
      /* 2) рисуем толстую букву */
      cx.clearRect(0,0,w,h);cx.setTransform(1,0,0,1,0,0);draw(cx,o.fat);A=cx.getImageData(0,0,w,h).data;
      for(let i=0;i<N;i++)alpha[i]=A[i*4+3]/255;
      /* дырка = мягкий овал по центру настоящей дырки (как у пухлых букв) */
      const M=mx.map(()=>[0,0,0,0,0,0]);
      for(let i=0;i<N;i++)if(hole[i]){const m=M[lab[i]],x=i%w,y=(i/w)|0;m[0]++;m[1]+=x;m[2]+=y;m[3]+=x*x;m[4]+=y*y;m[5]+=x*y}
      const E=M.map(([n,sx,sy,sxx,syy,sxy])=>{const cx0=sx/n,cy0=sy/n,a=sxx/n-cx0*cx0,c=syy/n-cy0*cy0,b=sxy/n-cx0*cy0;
        const tr=(a+c)/2,dt=Math.sqrt(Math.max(0,((a-c)/2)**2+b*b)),l1=tr+dt,l2=Math.max(0,tr-dt),th=.5*Math.atan2(2*b,a-c);
        const r0=o.minHole;return{cx:cx0,cy:cy0,ra:Math.max(r0,2*Math.sqrt(l1)*.95),rb:Math.max(r0*.9,2*Math.sqrt(l2)*.95),cs:Math.cos(th),sn:Math.sin(th)}});
      holeCut=new Float32Array(N).fill(1);
      for(const e of E){const R=Math.ceil(Math.max(e.ra,e.rb))+3;
        for(let y=Math.max(0,Math.floor(e.cy-R));y<Math.min(h,e.cy+R);y++)for(let x=Math.max(0,Math.floor(e.cx-R));x<Math.min(w,e.cx+R);x++){
          const dx=x-e.cx,dy=y-e.cy,u=(dx*e.cs+dy*e.sn)/e.ra,v=(-dx*e.sn+dy*e.cs)/e.rb,q=Math.sqrt(u*u+v*v),edge=(1-q)*Math.min(e.ra,e.rb);
          const i=y*w+x;holeCut[i]=Math.min(holeCut[i],Math.min(1,Math.max(0,.5-edge)))}}
    }else for(let i=0;i<N;i++)alpha[i]=A[i*4+3]/255;
    /* скругляем ВСЕ углы: размываем форму и снова делаем чёткий край —
       острые и квадратные углы становятся мягкими, как у настоящих надутых букв */
    if(o.smooth){const r=Math.max(1,Math.round(o.smooth));blur(alpha,w,h,r);blur(alpha,w,h,r);blur(alpha,w,h,r);
      for(let i=0;i<N;i++){const v=(alpha[i]-.5)*7+.5;alpha[i]=v<0?0:v>1?1:v}}
    if(holeCut)for(let i=0;i<N;i++)alpha[i]*=holeCut[i];
    for(let i=0;i<N;i++)ins[i]=alpha[i]>.5;
    const dist=edt(ins,w,h);
    /* надутая высота: круглый профиль у краёв, мягкий купол в середине */
    let maxd=0;for(let i=0;i<N;i++)if(dist[i]>maxd)maxd=dist[i];
    const R=Math.max(6,maxd*LIGHT.inflate),hgt=new Float32Array(N);
    /* мягкий купол без рёбер: сильно размытая форма */
    const dome=Float32Array.from(alpha);{const r=Math.max(2,Math.round(maxd*.45));blur(dome,w,h,r);blur(dome,w,h,r);blur(dome,w,h,r)}
    for(let i=0;i<N;i++){let d=ins[i]?dist[i]:alpha[i]-.5;if(d<=0){hgt[i]=0;continue}const dd=Math.min(d,R);hgt[i]=Math.sqrt(Math.max(0,R*R-(R-dd)*(R-dd)))+R*.45*dome[i]}
    {const r1=Math.max(2,Math.round(h/110));blur(hgt,w,h,r1);blur(hgt,w,h,r1);blur(hgt,w,h,Math.max(1,Math.round(h/200)))} /* гладкая поверхность без полосок */
    /* затенение во впадинах: где поверхность ниже соседей — темнее */
    const occ=Float32Array.from(hgt);{const r=Math.max(2,Math.round(R*.9));blur(occ,w,h,r);blur(occ,w,h,r)}
    /* цвет поверхности (+ узор декора) */
    const ac=mk(w,h);const ax=ac.getContext('2d',{willReadFrequently:true});
    ax.fillStyle=hex;ax.fillRect(0,0,w,h);
    if(tile||o.tileBmp){const tc=o.tileBmp||tileCanvas(tile,tileW,tileScale,scale);
      const pat=ax.createPattern(tc,'repeat');if(pat.setTransform)pat.setTransform(new DOMMatrix().rotate(-14));ax.fillStyle=pat;ax.fillRect(0,0,w,h)}
    if(det)det(ax);
    const C=ax.getImageData(0,0,w,h).data;
    const out=cx.createImageData(w,h),O=out.data;
    const L=LIGHT.dir,ll=Math.hypot(...L),Lx=L[0]/ll,Ly=L[1]/ll,Lz=L[2]/ll;
    const Hx=Lx,Hy=Ly,Hz=Lz+1,hl=Math.hypot(Hx,Hy,Hz),hx=Hx/hl,hy=Hy/hl,hz=Hz/hl;
    const Wl=Math.hypot(-.3,-.6,.75),Wx=-.3/Wl,Wy=-.6/Wl,Wz=.75/Wl;
    const Ml=Math.hypot(-.1,-.7,.7),Mx=-.1/Ml,My=-.7/Ml,Mz=.7/Ml;
    const sp=gloss?LIGHT.glossSpec:LIGHT.matteSpec,sh=gloss?LIGHT.glossShine:LIGHT.matteShine,rim=gloss?LIGHT.glossRim:LIGHT.matteRim;
    const lineP=Math.max(2,Math.round(scale*1.6));
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(alpha[i]<=0)continue;
      const gx=(hgt[i+1]-hgt[i-1])*.5,gy=(hgt[i+w]-hgt[i-w])*.5;
      let nx=-gx,ny=-gy,nz=1;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
      const nd=.5+.5*(nx*Mx+ny*My+nz*Mz),nh=Math.max(0,nx*hx+ny*hy+nz*hz);
      let spec=sp*Math.pow(nh,sh);if(gloss)spec+=LIGHT.glossSoft*Math.pow(nh,LIGHT.glossSoftShine);
      const fres=Math.pow(1-nz,2.5),sky=Math.max(0,-ny*.8+.2);let rr=rim*fres*sky,lac=1;
      if(gloss){/* глазурь: чёткие отражения двух студийных ламп, без «надувного» блеска */
        const rx=2*nz*nx,ry=2*nz*ny;
        const box=(cx0,cy0,hw,hh,soft)=>{const ax=Math.max(0,Math.abs(rx-cx0)-hw),ay=Math.max(0,Math.abs(ry-cy0)-hh);return Math.max(0,1-Math.hypot(ax,ay)/soft)};
        rr+=.42*box(-.38,-.52,.16,.1,.05)+.18*box(.5,-.2,.04,.18,.04);
        /* лак: сверху отражается светлое, снизу — тёмное, это даёт глубину */
        }
      /* лёгкое затенение у самого края (как у настоящего пластика) */
      const ao=(.84+.16*Math.min(1,hgt[i]/(R*.5)))*(1-.45*Math.max(0,Math.min(1,(occ[i]-hgt[i])/R)));
      let k=(gloss?.2+1.1*nd*nd:.3+.95*nd*nd)*ao*lac; /* одинаковый «керамический» объём для матовых и глянцевых */
      const j=i*4;
      if(!gloss){
        /* МАТОВЫЙ — как мягкий пластик/глина в студии:
           свет-«обёртка» (тени мягкие, без чёрных краёв), небо сверху, тёплый отсвет снизу,
           бархатный светлый ободок по краям и едва заметный атласный отсвет */
        const ndl=nx*Wx+ny*Wy+nz*Wz,wrap=Math.max(0,(ndl+.55)/1.55),hemi=.5-.5*ny;
        let km=(.24+.3*hemi+.88*wrap*wrap)*ao;
        const velvet=.1*Math.pow(1-nz,2)*(.6+.4*hemi),sat=.05*Math.pow(nh,6),bounce=.05*Math.max(0,ny)*(1-nz);
        const sss=.12*Math.pow(1-nz,1.5);for(let c=0;c<3;c++){const a=LUT[C[j+c]]*.94+.025;O[j+c]=toSrgb(a*km+velvet+sat+a*bounce+Math.sqrt(a)*sss*.5)}
      }else{
      O[j]=toSrgb(LUT[C[j]]*k+spec+rr);O[j+1]=toSrgb(LUT[C[j+1]]*k+spec+rr);O[j+2]=toSrgb(LUT[C[j+2]]*k+spec+rr*1.04);}
      O[j+3]=alpha[i]*255}
    cx.putImageData(out,0,0);
    return IN_W?cv.convertToBlob({type:'image/png'}):cv.toDataURL('image/png')}
  /* плитка узора (стразы/блёстки/роспись) — рисуется в основном потоке и передаётся в фон картинкой */
  const tsize=(tileW,tileScale,scale)=>Math.max(4,Math.round(tileW*tileScale*scale));
  function tileCanvas(tile,tileW,tileScale,scale){const ts=tsize(tileW,tileScale,scale),tc=mk(ts,ts),tx=tc.getContext('2d');tx.scale(ts/tileW,ts/tileW);drawSvgTile(tx,tile);return tc}

  /* буква */
  /* наклон букв выключен: буквы стоят ровно */
  const TILT=ch=>{let h=0;for(const c of ch)h=(h*31+c.codePointAt(0))%997;return 0*h};
  /* буквы с узкими вырезами чуть тоньше, чтобы вырезы оставались открытыми */
  const SLIM='ЕЁЙШЩЖЭЗЪЫБВEGS3586ӘҰФ';
  const FAT=ch=>SLIM.includes(ch)?1.1:LIGHT.fat;
  function letterJob(ch,o){
    const G=DM_GLYPHS[ch];if(!G)return null;const [gw0,d]=G,SW=DM_SW,XS=DM_XS,gw=gw0*XS;
    const x0=-SW*FAT(ch)/2-3,fw=gw+SW*FAT(ch)+6,s=H/FRAME_H,w=Math.round(fw*s);
    return{ratio:fw/FRAME_H,tileScale:.62,scale:s,run:()=>shade({w,h:H,scale:s,hex:o.hex,gloss:o.gloss,tile:o.tile,tileBmp:o.tileBmp,tileW:o.tileW,tileScale:.62,
      fat:FAT(ch),fatPx:SW*(FAT(ch)-1)/2*s,minHole:SW*s*.44,smooth:SW*s*(SLIM.includes(ch)?.14:.2),draw:(cx,f)=>{cx.setTransform(s,0,0,s,-x0*s,-FRAME_Y0*s);cx.translate(gw/2,50);cx.rotate(TILT(ch));cx.translate(-gw/2,-50);cx.lineWidth=SW*f;cx.lineCap='round';cx.lineJoin='round';const p=new Path2D();p.addPath(new Path2D(d),new DOMMatrix().scale(XS,1));cx.stroke(p)}})}}
  /* фигурка (контур 0..100) */
  function figJob(d,o){
    const pad=14,fw=100+pad*2,s=H/fw,w=H;
    const tr=cx=>cx.setTransform(s,0,0,s,pad*s,pad*s);
    return{ratio:1,tileScale:.4,scale:s,run:()=>shade({w,h:H,scale:s,hex:o.hex,gloss:o.gloss,tile:o.tile,tileBmp:o.tileBmp,tileW:o.tileW,tileScale:.4,
      smooth:s*1.6,draw:cx=>{tr(cx);/* каждую часть заливаем отдельно — части сливаются без случайных дыр */
        for(const sp of d.split(/(?=M)/))if(sp.trim()){const q=new Path2D(sp);cx.fill(q);cx.lineWidth=4;cx.lineJoin='round';cx.stroke(q)}
        if(o.holes){cx.globalCompositeOperation='destination-out';cx.fill(new Path2D(o.holes));cx.globalCompositeOperation='source-over'}},
      det:o.det?(ax=>{tr(ax);o.det.forEach(([dd,c,op])=>{ax.globalAlpha=op||1;ax.fillStyle=c;ax.strokeStyle=c;ax.lineWidth=2;const p=new Path2D(dd);ax.fill(p);ax.stroke(p)});ax.globalAlpha=1;ax.setTransform(1,0,0,1,0,0)}):null})}}

  /* ---- фоновый поток: считает картинку по заданию ---- */
  if(IN_W){
    self.onmessage=async e=>{const m=e.data;if(m.H)H=m.H;try{
      const job=m.kind==='L'?letterJob(m.ch,m.o):figJob(m.d,m.o);const blob=await job.run();
      self.postMessage({key:m.key,blob,ratio:job.ratio})}catch(err){self.postMessage({key:m.key,err:String(err)})}};
    return{};
  }

  /* ---- основной поток: очередь, кеш и раздача заданий потокам ---- */
  let pool=[],free=[],useW=false;
  try{if(window.Worker&&window.OffscreenCanvas&&window.createImageBitmap&&OffscreenCanvas.prototype.convertToBlob){
    const src=(document.currentScript&&document.currentScript.src)||'js/render3d.js',base=src.replace(/render3d\.js.*$/,'');
    const n=Math.max(1,Math.min(3,(navigator.hardwareConcurrency||4)-1));
    for(let i=0;i<n;i++){const w=new Worker(base+'r3d-worker.js'+(src.includes('?')?src.slice(src.indexOf('?')):''));w.busy=null;
      w.onmessage=e=>done(w,e.data);w.onerror=()=>{fallback()};pool.push(w)}
    useW=true}}catch(_){useW=false}
  let notify=0;const ping=()=>{if(notify)return;notify=requestAnimationFrame(()=>{notify=0;document.dispatchEvent(new CustomEvent('dm3d'))})};
  const needed=key=>!!document.querySelector('[data-k3="'+CSS.escape(key)+'"]');
  function done(w,m){const job=w.busy;w.busy=null;
    if(m.blob)cache.set(m.key,{src:URL.createObjectURL(m.blob),ratio:m.ratio});else cache.set(m.key,{src:null});
    ping();pump()}
  function fallback(){/* поток не запустился (например, запрет на сервере) — переходим на обычный расчёт */
    if(!useW)return;useW=false;pool.forEach(w=>{if(w.busy){queue.unshift(w.busy.key);waiting.set(w.busy.key,w.busy.job)}try{w.terminate()}catch(_){}});pool=[];busy=false;pump()}
  async function send(w,key,job){w.busy={key,job};
    try{const o={...job.o};let tileBmp=null;
      if(o.tile){const tc=tileCanvas(o.tile,o.tileW,job.tileScale,job.scale);tileBmp=await createImageBitmap(tc)}
      delete o.tile;o.tileBmp=tileBmp;
      w.postMessage({key,H,kind:job.kind,ch:job.ch,d:job.d,o},tileBmp?[tileBmp]:[])}
    catch(e){w.busy=null;cache.set(key,{src:null});pump()}}
  function pump(){
    if(useW){for(const w of pool){if(w.busy)continue;let key;
        while(queue.length){key=queue.shift();if(needed(key))break;waiting.delete(key);key=null}
        if(!key)return;const job=waiting.get(key);waiting.delete(key);send(w,key,job)}
      return}
    if(busy||!queue.length)return;busy=true;
    const step=()=>{const t0=performance.now();
      while(queue.length&&performance.now()-t0<12){const key=queue.shift(),job=waiting.get(key);waiting.delete(key);
        /* буква уже не нужна (клиент быстро печатал/переключал) — не тратим время, нарисуем, если снова понадобится */
        if(!needed(key))continue;
        try{cache.set(key,{src:job.run(),ratio:job.ratio})}catch(e){cache.set(key,{src:null})}}
      ping();
      if(queue.length)setTimeout(step,0);else busy=false};
    setTimeout(step,0)}
  function want(key,job){if(cache.has(key)||waiting.has(key)||!job)return;waiting.set(key,job);queue.push(key);setTimeout(pump,0)}
  const L=(ch,o)=>{const j=letterJob(ch,o);if(j){j.kind='L';j.ch=ch;j.o=o}return j};
  const F=(d,o)=>{const j=figJob(d,o);j.kind='F';j.d=d;j.o=o;return j};
  return{LIGHT,cache,
    letter(ch,o){const key=['L',ch,o.hex,o.gloss?1:0,o.tileKey||''].join('|');want(key,cache.has(key)?null:L(ch,o));return key},
    figure(id,d,o){const key=['F5',id,o.hex,o.gloss?1:0,o.tileKey||''].join('|');want(key,cache.has(key)?null:F(d,o));return key},
    get:key=>cache.get(key)};
})();
