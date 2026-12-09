/* ===== Общие данные и отрисовка букв/фигурок: используются и на сайте, и в админ-панели ===== */
/* === НАСТРОЙКИ МАГАЗИНА === */
const CONFIG={instagram:'dofamini.kz',whatsapp:'77019625019',maxLetters:12,maxFigures:10,
  /* ссылка на Google Таблицу (Apps Script, вида https://script.google.com/macros/s/…/exec) — вставить после подключения */
  sheetUrl:'https://script.google.com/macros/s/AKfycbz34KERDwQeEbdv0Rxz-1fH22ObOy6wxzGwtCSsj0-3aU1foV13awWQxSbr2_Qu27m2cg/exec',sheetToken:'dofa-2026'};
const PRICE={letter:1500,decor:3000,figure:2000};
const COLORS=[
 {id:'vanilla',name:'ванильный',hex:'#f7efb0'},{id:'yellow',name:'жёлтый',hex:'#ffcf2e'},{id:'beige',name:'бежевый',hex:'#e3cfae'},{id:'cocoa',name:'шоколадный',hex:'#86634a'},
 {id:'lime',name:'салатовый',hex:'#9fdc4f'},{id:'green',name:'зелёный',hex:'#2e9e62'},{id:'olive',name:'хаки',hex:'#4d5a2c'},{id:'gold',name:'золотистая олива',hex:'#b4aa36'},
 {id:'sky',name:'голубой',hex:'#8ccdf3'},{id:'blue',name:'синий',hex:'#2b8de0'},{id:'navy',name:'тёмно-синий',hex:'#2450b5'},
 {id:'white',name:'белый',hex:'#f6f5f1'},{id:'purple',name:'фиолетовый',hex:'#8e6cdf'},{id:'orange',name:'оранжевый',hex:'#ff7420'},
 {id:'pink',name:'розовый',hex:'#f7b3cb'},{id:'fuchsia',name:'малиновый',hex:'#ee3f86'},{id:'berry',name:'ягодный',hex:'#b0234f'},{id:'red',name:'красный',hex:'#e3262c'}];
const FIN=[{id:'gloss',name:'Глянцевая'},{id:'matte',name:'Матовая'}];
const DEC=[{id:'none',name:'Без декора'},{id:'strass',name:'Стразы'},{id:'glitter',name:'Блёстки'},{id:'paint',name:'Роспись'}];
/* Наборы цветов — по фото работ из Instagram @dofamini.kz.
   c — цвет каждой буквы по кругу, f — отделка, d — декор, pt — что нарисовать (для росписи) */
const SETS=[
 {name:'Кира',word:'КИРА',bg:'#f6d6e2',c:['pink','pink','fuchsia','pink'],f:'gloss',d:['paint'],pt:['горошек'],pc:['white']},
 {name:'Радуга',bg:'#b9a7f5',c:['red','orange','yellow','lime','sky','blue','purple'],f:'gloss',d:['none']},
 {name:'Нежность',bg:'#f5b9cf',c:['pink','white','sky','vanilla','beige'],f:'matte',d:['none','paint','none','strass']},
 {name:'Сафари',bg:'#c6e39c',c:['green','beige','orange','olive','yellow'],f:'matte',d:['none']},
 {name:'Морской',bg:'#96cff4',c:['blue','white','navy','sky'],f:'gloss',d:['none','glitter']},
 {name:'Конфетти',bg:'#ffdc63',c:['fuchsia','blue','lime','orange','purple','red'],f:'gloss',d:['glitter','strass','none']},
 /* наборы по фото работ */
 {name:'Матвей',word:'МАТВЕЙ',bg:'#cfd8e6',c:['yellow','green','sky','yellow','orange','sky'],f:'matte',d:['none','none','paint','none','none','none'],pt:['','','звёздочки','','','']},
 {name:'Сара',word:'САРА',bg:'#f1ece4',c:['sky','white','pink','yellow'],f:'gloss',d:['none','paint','none','none'],pt:['','горошек','',''],pc:['','sky','','']},
 {name:'Самия',word:'САМИЯ',bg:'#ffe27a',c:['pink'],f:'gloss',d:['none']},
 {name:'Арай',word:'АРАЙ',bg:'#eee4da',c:['pink','white','purple','pink'],f:'gloss',d:['none','paint','paint','none'],pt:['','сердечки','горошек',''],pc:['','pink','white','']},
 {name:'Ораз',word:'ОРАЗ',bg:'#f1efe8',c:['olive','red','lime','beige'],f:'gloss',d:['none']},
 /* наборы с новыми цветами */
 {name:'Ягодка',word:'АЛИНА',bg:'#f7dde5',c:['berry','pink','white','berry','pink'],f:'gloss',d:['none','paint','none','none','paint'],pt:['','сердечки','','','сердечки'],pc:['','berry','','','berry']},
 {name:'Шоколадка',word:'ТИМУР',bg:'#f1e6dc',c:['cocoa','beige','cocoa','vanilla','cocoa'],f:'matte',d:['none','none','paint','none','none'],pt:['','','горошек','',''],pc:['','','white','','']},
 {name:'Золотая олива',word:'АМИР',bg:'#eeeccf',c:['gold','white','gold','cocoa'],f:'gloss',d:['none']}];
const Ci=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0Z`;
function star(cx,cy,r,k=.5){let d='';for(let i=0;i<10;i++){const a=Math.PI/5*i-Math.PI/2,rr=i%2?r*k:r;d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1)}return d+'Z'}
/* ===== ФИГУРКИ ===== контуры в квадрате 0..100; det — рельеф и детали (shade — тень того же цвета, dark — тёмные) */
const El=(cx,cy,rx,ry,a=0)=>{const t=a*Math.PI/180,dx=Math.cos(t)*rx,dy=Math.sin(t)*rx;return`M${(cx-dx).toFixed(1)} ${(cy-dy).toFixed(1)}A${rx} ${ry} ${a} 1 1 ${(cx+dx).toFixed(1)} ${(cy+dy).toFixed(1)}A${rx} ${ry} ${a} 1 1 ${(cx-dx).toFixed(1)} ${(cy-dy).toFixed(1)}Z`};
const TB=(x1,y1,x2,y2,w)=>{const L=Math.hypot(x2-x1,y2-y1)||1,nx=-(y2-y1)/L*w/2,ny=(x2-x1)/L*w/2;return`M${(x1+nx).toFixed(1)} ${(y1+ny).toFixed(1)}L${(x2+nx).toFixed(1)} ${(y2+ny).toFixed(1)}L${(x2-nx).toFixed(1)} ${(y2-ny).toFixed(1)}L${(x1-nx).toFixed(1)} ${(y1-ny).toFixed(1)}Z`+Ci(x1,y1,w/2)+Ci(x2,y2,w/2)};

const FIGS=[
 {id:'heart',name:'сердечко',d:'M50 88C20 68 8 52 8 35 8 20 19 10 31 10c9 0 15 5 19 12 4-7 10-12 19-12 12 0 23 10 23 25 0 17-12 33-42 53Z'},
 {id:'flower',name:'цветочек',d:[0,1,2,3,4,5,6,7].map(i=>{const a=i*45-90;return El(+(50+31*Math.cos(a*Math.PI/180)).toFixed(1),+(50+31*Math.sin(a*Math.PI/180)).toFixed(1),18,8.5,a)}).join('')+Ci(50,50,15),det:[[Ci(50,50,15.5),'shade'],[Ci(50,50,13),'base']]},
 {id:'crown',name:'корона',d:'M14 86 18 46 34 62 50 38 66 62 82 46 86 86Z'+Ci(18,40,8)+Ci(50,30,9)+Ci(82,40,8)},
 {id:'bow',name:'бантик',d:'M50 50C40 30 14 22 10 38 6 52 10 70 22 74 34 78 44 64 50 50ZM50 50C60 30 86 22 90 38 94 52 90 70 78 74 66 78 56 64 50 50Z'+El(50,50,11,13),det:[[El(50,50,7,9),'shade']]},
 {id:'butterfly',name:'бабочка',d:El(28,31,25,19,18)+El(72,31,25,19,-18)+El(33,73,17,13,-25)+El(67,73,17,13,25)+TB(50,20,50,84,11),det:[[TB(50,20,50,84,11.5),'shade'],[TB(50,21.5,50,82.5,8),'base']]},
 {id:'cloud',name:'облачко',d:Ci(28,60,18)+Ci(46,46,22)+Ci(66,44,18)+Ci(78,60,16)+'M28 60h50v18H28Z'},
 {id:'rocket',name:'ракета',d:'M50 4C68 20 72 46 66 74H34C28 46 32 20 50 4ZM34 52 16 82 34 76ZM66 52 84 82 66 76Z',det:[[Ci(50,36,7),'dark']]},
 {id:'dino',name:'динозаврик',d:'M2 74C12 70 18 54 36 52C50 50 60 54 66 58C70 40 72 24 80 16C86 10 96 12 96 20C96 26 90 28 86 30C82 40 80 52 82 64C84 74 80 82 72 84V92H62V86H44V92H34V86C24 86 14 80 2 74Z'},
 {id:'boat',name:'кораблик',d:'M6 60H94C92 80 80 90 60 90H30C16 90 8 80 6 60Z'+'M26 62V42C26 39 28 37 31 37H58C61 37 63 39 63 42V62Z'+'M36 38V24C36 22 37 21 39 21H49C51 21 52 22 52 24V38Z',det:[[El(44,49,5,3.5),'dark']]},
 {id:'car',name:'машинка',d:'M6 68C6 58 12 52 22 50C28 36 40 28 56 28C70 28 80 38 86 50C92 52 96 58 96 66V74H6Z'+Ci(28,76,11)+Ci(74,76,11),det:[[Ci(28,76,7),'shade'],[Ci(74,76,7),'shade']]},
 {id:'bus',name:'автобус',d:'M6 30C6 27 8 25 11 25H78C88 25 94 33 94 44V72C94 75 92 77 89 77H11C8 77 6 75 6 72Z'+Ci(26,78,9)+Ci(74,78,9),det:[[Ci(26,78,5.5),'shade'],[Ci(74,78,5.5),'shade'],['M10 62H86V65H10Z','shade']]},
 {id:'bike',name:'велосипед',holes:Ci(24,68,10)+Ci(76,68,10),d:Ci(24,68,19)+Ci(76,68,19)+TB(24,68,44,40,7)+TB(44,40,76,68,7)+TB(44,40,70,40,7)+TB(70,40,76,68,7)+TB(70,40,64,24,6)+TB(58,24,74,24,6)+TB(36,32,52,32,7)+TB(44,40,44,32,6)},
 {id:'heli',name:'вертолёт',d:El(42,54,28,22)+TB(62,50,92,40,9)+Ci(92,36,8)+TB(16,20,72,20,8)+TB(44,20,44,34,7)+TB(18,86,70,86,7)+TB(30,74,30,86,6)+TB(56,74,56,86,6),det:[[El(32,48,9,8),'shade']]},
 {id:'plane',name:'самолёт',d:TB(50,8,50,90,18)+'M50 38L94 58V68L50 58L6 68V58Z'+'M50 76L70 88V94L50 90L30 94V88Z'},
 {id:'pickup',name:'пикап',d:'M6 72V54C6 50 8 48 12 48H44V34C44 30 46 28 50 28H70C75 28 79 31 81 36L87 50C92 52 94 56 94 62V72C94 74 93 75 91 75H9C7 75 6 74 6 72Z'+Ci(26,76,10)+Ci(74,76,10),det:[['M52 34H70L76 48H52Z','shade'],[Ci(26,76,6),'shade'],[Ci(74,76,6),'shade']]},
 {id:'sail',name:'парусник',d:'M8 68H92C88 82 76 90 60 90H40C24 90 12 82 8 68Z'+TB(52,8,52,68,5)+'M47 12L47 62L16 62Z'+'M57 22L57 62L82 62Z'},
 {id:'whale',name:'кит',d:'M8 60C8 42 24 32 44 32C64 32 78 44 78 58C80 52 84 46 92 42C97 50 95 62 88 66C82 78 66 86 44 86C22 86 8 76 8 60Z'+TB(42,34,42,22,7)+Ci(34,15,7)+Ci(50,15,7)+Ci(42,10,5),det:[[Ci(26,56,3),'dark']]},
 {id:'pumpkin',name:'тыква',d:El(32,60,24,28)+El(68,60,24,28)+El(50,58,24,31)+TB(50,32,57,14,9),det:[['M30 52L38 40L46 52Z','shade'],['M54 52L62 40L70 52Z','shade'],['M44 58L50 50L56 58Z','shade'],['M30 66Q50 82 70 66Q50 74 30 66Z','shade']]},
 {id:'castle',name:'замок',d:'M10 90V50H26V60H40V42H60V60H74V50H90V90Z'+'M7 52L18 24L29 52Z'+'M36 44L50 12L64 44Z'+'M71 52L82 24L93 52Z',det:[['M42 90V76C42 70 58 70 58 76V90Z','shade'],[Ci(50,52,4),'shade'],['M15 64h6v10h-6Z','shade'],['M79 64h6v10h-6Z','shade']]},
 {id:'golf',name:'клюшка',d:TB(82,8,48,68,10)+'M16 76C16 64 28 60 42 64L58 70C66 73 66 84 56 86L30 92C21 94 16 86 16 76Z',det:[[TB(26,74,52,72,2.5),'shade'],[TB(26,80,52,78,2.5),'shade'],[TB(78,14,74,20,9),'shade']]}];
const EXTRA=[];
const FIGDEF={heart:'purple',flower:'vanilla',crown:'beige',bow:'sky',butterfly:'pink',cloud:'sky',rocket:'fuchsia',dino:'lime',boat:'yellow',car:'blue',bus:'green',bike:'vanilla',heli:'pink',plane:'sky',pickup:'purple',sail:'orange',whale:'navy',pumpkin:'orange',castle:'pink',golf:'beige'};

const $=s=>document.querySelector(s);
const col=id=>COLORS.find(c=>c.id===id);
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt=n=>n.toLocaleString('ru-RU').replace(/ /g,' ')+' ₸';
/* код заказа: DM- и 6 цифр (дата+случайность), чтобы коды не повторялись */
const code='DM-'+String(Date.now()%1000000*7+Math.floor(Math.random()*7)).slice(-6).padStart(6,'0');
const S={text:'КИРА',L:[],F:[{id:'heart',c:'pink',auto:true},{id:'crown',c:'beige',auto:true}],sel:{k:'L',i:0},set:0,note:'',style:null};
const KIRA=Math.max(0,SETS.findIndex(x=>x.name==='Кира'));

function darken(hex,k){const n=parseInt(hex.slice(1),16);const f=v=>Math.round(v*(1-k));return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
function rnd(seed){let s=seed;return()=>(s=s*16807%2147483647)/2147483647}
function paintKind(pt){pt=(pt||'').toLowerCase();return/бант/.test(pt)?'bows':/сердеч/.test(pt)?'hearts':/звёзд|звезд/.test(pt)?'stars':/облак/.test(pt)?'clouds':/горош|точк/.test(pt)?'dots':'flowers'}
function decorTile(dec,cid,pt,pc){
  if(dec==='paint'&&/^\s*на ваш вкус\s*$/i.test(pt||''))return null; /* «на ваш вкус» — рисунок не показываем, мастер подберёт сам */
  const blu=['sky','blue','navy','purple','green','olive'].includes(cid),light=['white','vanilla','beige','yellow','gold'].includes(cid);
  if(dec==='strass'){return{w:24,m:[[6,6],[18,18]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.7" fill="#f4f8ff" stroke="#a9c2de" stroke-width=".9"/><circle cx="${x-1.2}" cy="${y-1.3}" r="1.3" fill="#fff"/>`).join('')}}
  if(dec==='glitter'){const r=rnd(7),pal=light?['#e2a91c','#f07aa9','#5aa2ec','#c9a0f0']:['#ffffff','#fff3a6','#ffd0e4','#d9ecff'];let m='';for(let i=0;i<34;i++)m+=`<circle cx="${(r()*44).toFixed(1)}" cy="${(r()*44).toFixed(1)}" r="${(.6+r()*1.3).toFixed(1)}" fill="${pal[i%4]}"/>`;return{w:44,m}}
  if(dec==='paint'){
    /* «авто»: цвета рисунка подобраны под цвет буквы — основной и акцент */
    const AUTO={vanilla:['#8e6cdf','#f39cbf'],yellow:['#ffffff','#ff7420'],beige:['#ffffff','#b98555'],lime:['#ffffff','#2e9e62'],
      green:['#ffffff','#ffcf2e'],olive:['#f7efb0','#ffffff'],cocoa:['#f7efb0','#ffffff'],gold:['#ffffff','#86634a'],berry:['#ffffff','#f7b3cb'],sky:['#ffffff','#2b8de0'],blue:['#ffcf2e','#ffffff'],navy:['#ffffff','#ffcf2e'],
      white:['#f39cbf','#8ccdf3'],purple:['#ffffff','#f7b3cb'],orange:['#ffffff','#ffcf2e'],pink:['#ffffff','#ee3f86'],fuchsia:['#ffffff','#f7b3cb'],red:['#f7b3cb','#ffffff']};
    let [p1,p2]=AUTO[cid]||['#ffffff','#f39cbf'];
    const fl=(x,y,r,c)=>[0,1,2,3,4].map(i=>{const a=i*Math.PI*2/5;return`<circle cx="${(x+Math.cos(a)*r*1.25).toFixed(1)}" cy="${(y+Math.sin(a)*r*1.25).toFixed(1)}" r="${r}" fill="${c}"/>`}).join('')+`<circle cx="${x}" cy="${y}" r="${r*.7}" fill="#ffcf2e"/>`;
    const kind=paintKind(pt),ptl=(pt||'').toLowerCase();
    if(/бел/.test(ptl)){p1='#ffffff';p2='#ffffff'}else if(/розов/.test(ptl)){p1='#f9b4cc';p2='#f6a3c0'}else if(/голуб/.test(ptl)){p1='#5fb8ea';p2='#5fb8ea'}
    const P=pc&&col(pc)?col(pc).hex:null; /* цвет узора, выбранный клиентом */
    if(P){p1=P;p2=P}
    if(kind==='bows'){const bc=P||p2;const Bw=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${bc}" stroke-width="1.4" stroke-linecap="round"><path d="M0 0C-3-4-8-4-8 0S-3 4 0 0C3-4 8-4 8 0S3 4 0 0"/><path d="M-1 1-3 6M1 1 3 6"/></g>`;return{w:40,m:Bw(10,10,1)+Bw(30,30,.9)}}
    if(kind==='hearts'){const H=(x,y,k,c)=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0-2C-3-7-9-4-6 1L0 7 6 1C9-4 3-7 0-2Z" fill="${c}"/>`;return{w:44,m:H(12,12,1,p2)+H(33,33,.8,p1)}}
    if(kind==='stars'){const y1=p1;return{w:44,m:`<path d="${star(12,12,6.5)}" fill="${y1}" stroke="${y1}" stroke-width="1.5" stroke-linejoin="round"/><path d="${star(33,33,4.5)}" fill="${p2}" stroke="${p2}" stroke-width="1.2" stroke-linejoin="round"/>`}}
    if(kind==='clouds'){const cl=p1;return{w:50,m:`<path d="${Ci(10,14,4)+Ci(16,11,5.5)+Ci(22,14,4)}M10 14h12v4H10Z" fill="${cl}"/><path d="${Ci(32,38,3.2)+Ci(37,35.5,4.4)+Ci(42,38,3.2)}M32 38h10v3H32Z" fill="${cl}"/>`}}
    if(kind==='dots')return{w:22,m:`<circle cx="5.5" cy="5.5" r="2.6" fill="${p1}"/><circle cx="16.5" cy="16.5" r="2.6" fill="${p2}"/>`};
    return{w:56,m:fl(15,15,3.4,p1)+`<ellipse cx="25" cy="22" rx="4" ry="1.8" fill="#6cbf6c" transform="rotate(35 25 22)"/>`+fl(42,42,2.6,p2)+`<ellipse cx="34" cy="47" rx="3.4" ry="1.6" fill="#6cbf6c" transform="rotate(-30 34 47)"/>`}}
  return null;
}
function lighten(hex,k){const n=parseInt(hex.slice(1),16);const f=v=>Math.round(v+(255-v)*k);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
function puffy(shape,o){
  /* Объёмная буква с чистым цветом:
     — форма как у шрифта, обводка тонкая, поэтому дырки в А, Д, Р, О всегда открыты;
     — лицевая сторона: мягкий градиент того же цвета (сверху светлее, снизу насыщеннее);
     — сзади ровная боковина чуть темнее — видна толщина;
     — глянец: белый блик сверху-слева; матовая: лёгкий мягкий свет. */
  const u=o.uid,hex=o.hex,gloss=o.fin!=='matte',t=decorTile(o.dec,o.cid,o.pt,o.pc),wh=o.cid==='white';
  const top=lighten(hex,wh?0:.22),bot=wh?'#ebe6dc':darken(hex,.06),sideC=wh?'#d9d2c4':darken(hex,.2),edge=wh?'#cfc7b8':darken(hex,.28);
  const W=shape('fill="#fff" stroke="#fff"'),B=tr=>shape(`fill="#000" stroke="#000" transform="translate(${tr})"`);
  let defs=`<linearGradient id="g${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".55" stop-color="${hex}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`
   +`<filter id="sb${u}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${gloss?1.8:4}"/></filter>`
   +`<mask id="h${u}" maskUnits="userSpaceOnUse" x="-300" y="-300" width="900" height="900">${W}${B('6 9')}</mask>`
   +`<mask id="s${u}" maskUnits="userSpaceOnUse" x="-300" y="-300" width="900" height="900">${W}${B('-4 -6')}</mask>`;
  if(t)defs+=`<pattern id="p${u}" width="${t.w}" height="${t.w}" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">${t.m}</pattern>`;
  let side='';for(let k=6;k>=1;k--)side+=shape(`fill="${k===6?edge:sideC}" stroke="${k===6?edge:sideC}" transform="translate(${(k*.8).toFixed(1)} ${(k*1.6).toFixed(1)})"`);
  const R=(f,m,x='')=>`<rect x="-300" y="-300" width="900" height="900" fill="${f}" mask="url(#${m}${u})" ${x}/>`;
  return`<defs>${defs}</defs>${side}<g class="body">${shape(`fill="url(#g${u})" stroke="url(#g${u})"`)}</g>${o.det||''}${t?shape(`fill="url(#p${u})" stroke="url(#p${u})"`):''}`
   +`<g filter="url(#sb${u})">${R('#fff','h',`opacity="${gloss?.6:.22}"`)}${R('#000','s','opacity=".07"')}</g>`;
}
const textShape=ch=>a=>`<g ${a}><text x="100" y="190" font-family="Nunito,sans-serif" font-weight="1000" font-size="200" text-anchor="middle" stroke-width="4" stroke-linejoin="round">${esc(ch)}</text></g>`;
const FT='translate(20 40) scale(1.6)';
const figShape=d=>a=>`<g ${a}><path transform="${FT}" d="${d}" stroke-width="5" stroke-linejoin="round"/></g>`;
function figDet(f,hex,cid){return(f.det||[]).map(([d,k])=>{const c=k==='base'?hex:k==='shade'?darken(hex,.16):k==='dark'?darken(hex,.5):k==='mid'?(cid==='yellow'?'#ff7420':'#ffcf2e'):'#ffffff';return`<path transform="${FT}" d="${d}" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round" ${k==='light'?'opacity=".85"':''}/>`}).join('')}
function svgOf(shape,o,cls='pf'){return`<svg class="${cls}" viewBox="0 0 200 240" aria-hidden="true">${puffy(shape,o)}</svg>`}
/* Буква из нашего шрифта (js/font.js): толстая трубка + свет в несколько слоёв */
function tubeSVG(ch,o){
  const G=DM_GLYPHS[ch];if(!G)return null;
  const [w,d]=G,SW=DM_SW,u=o.uid,hex=o.hex,gloss=o.fin!=='matte',wh=o.cid==='white';
  const dark=wh?'#ddd6c8':darken(hex,.13),side=wh?'#c9c0ae':darken(hex,.3),l1=wh?'#ffffff':lighten(hex,.3),l2=lighten(hex,.6);
  const t=decorTile(o.dec,o.cid,o.pt,o.pc);
  const P=(st,sw,x='')=>`<path d="${d}" fill="none" stroke="${st}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const x0=-SW/2-4,vw=w+SW+14,y0=-36,vh=170;
  return`<svg class="tube" viewBox="${x0} ${y0} ${vw} ${vh}" data-r="${(vw/vh).toFixed(3)}" aria-hidden="true"><defs>`
   +`<filter id="b${u}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>`
   +`<filter id="c${u}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>`
   +`<mask id="m${u}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="400" height="400">${P('#fff',SW)}</mask>`
   +(t?`<pattern id="p${u}" width="${t.w}" height="${t.w}" patternUnits="userSpaceOnUse" patternTransform="rotate(-14) scale(.62)">${t.m}</pattern>`:'')
   +`</defs>`
   +P(side,SW,'transform="translate(2.4 5)"')
   +P(dark,SW)
   +`<g mask="url(#m${u})">`
   +`<g filter="url(#b${u})">${P(hex,SW*.78,'transform="translate(-1.6 -2.4)"')}</g>`
   +(t?P(`url(#p${u})`,SW):'')
   +`<g filter="url(#b${u})" opacity="${t?.4:gloss?.95:.7}">${P(l1,SW*.5,'transform="translate(-3.2 -4.8)"')}</g>`
   +(gloss?`<g filter="url(#c${u})">${P('#fff',SW*.2,'transform="translate(-5.2 -7.6)" opacity=".55"')}</g>`
          :`<g filter="url(#b${u})">${P(l2,SW*.16,'transform="translate(-4.2 -6.4)" opacity=".3"')}</g>`)
   +`</g></svg>`;
}
/* 3D-картинка из js/render3d.js; пока она считается, показываем простую букву */
function img3d(key,fallback){const c=DM3D.get(key);
  if(c&&c.src)return`<img class="r3d" src="${c.src}" data-r="${c.ratio.toFixed(3)}" alt="" draggable="false">`;
  return fallback.replace('<svg ',`<svg data-k3="${key}" `)}
function d3opts(o){const t=decorTile(o.dec,o.cid,o.pt,o.pc);
  return{hex:o.hex,gloss:o.fin!=='matte',tile:t?t.m:null,tileW:t?t.w:0,tileKey:t?`${o.dec}:${o.dec==='paint'?(o.pt||'').trim().toLowerCase()+'/'+(o.pc||''):''}:${o.cid}`:''}}
function letterSVG(ch,L,uid){const c=col(L.c),o={uid,hex:c.hex,cid:c.id,fin:L.f,dec:L.d,pt:L.pt,pc:L.pc};
  const fb=tubeSVG(ch,o)||svgOf(textShape(ch),o);
  return window.DM3D&&DM_GLYPHS[ch]?img3d(DM3D.letter(ch,d3opts(o)),fb):fb}
function letterArt(ch,o){const fb=tubeSVG(ch,o)||svgOf(textShape(ch),o);return window.DM3D&&DM_GLYPHS[ch]?img3d(DM3D.letter(ch,d3opts(o)),fb):fb}
document.addEventListener('dm3d',()=>{let n=0;document.querySelectorAll('svg[data-k3]').forEach(sv=>{const c=DM3D.get(sv.dataset.k3);
  if(c&&c.src){const im=new Image();im.className='r3d';im.alt='';im.draggable=false;im.src=c.src;im.dataset.r=c.ratio.toFixed(3);sv.replaceWith(im);n++}});if(n)sizeStage()});
function figSVG(id,cid,uid,fin='gloss',pt='',pc){const f=FIGS.find(x=>x.id===id),c=col(cid),o={uid,hex:c.hex,cid,fin,dec:pt.trim()?'paint':'none',pt,pc,det:figDet(f,c.hex,cid)};
  const fb=svgOf(figShape(f.d),o);if(!window.DM3D)return fb;
  const det=(f.det||[]).map(([d,k])=>[d,k==='base'?c.hex:k==='shade'?darken(c.hex,.16):k==='dark'?darken(c.hex,.5):k==='mid'?(cid==='yellow'?'#ff7420':'#ffcf2e'):'#ffffff',k==='light'?.85:1]);
  const op=d3opts(o);op.det=det;op.holes=f.holes;return img3d(DM3D.figure(id,f.d,op),fb)}

