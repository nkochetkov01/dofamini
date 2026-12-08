/* ===== Админ-панель Dofa Mini =====
   Данные: localStorage 'dofa_orders' (заказы с сайта в этом браузере) + примеры.
   После хостинга: loadOrders()/saveStatus() будут ходить на сервер (API с паролем). */
const STATUSES=['Не подтверждён','В работе','Готов','Выдан','Отменён'];
const ST_CLS={'Не подтверждён':'s1','В работе':'s2','Готов':'s3','Выдан':'s4','Отменён':'s5'};
/* следующий шаг для мастера: одна кнопка в строке */
const NEXT={'Не подтверждён':['В работе','✓ Подтвердить'],'В работе':['Готов','Готово'],'Готов':['Выдан','Выдан клиенту']};
let LIMIT=50,VIEW='table',SORT={k:'date',d:-1},QS='',TTAB='Активные';
const KEY='dofa_orders',KEY_ST='dofa_demo_status',KEY_META='dofa_demo_meta';
/* данные мастера по заказу: что уже напечатано, срок, заметка */
let META={};try{META=JSON.parse(localStorage.getItem(KEY_META)||'{}')}catch(_){}
/* защита: всё, что приходит из памяти браузера, проверяем по белым спискам — чтобы вписанный «код» не мог выполниться на странице мастера */
const SAFE_CODE=/^[A-Za-z0-9-]{2,24}$/,clip=(v,n)=>String(v==null?'':v).replace(/[<>"'`]/g,'').slice(0,n);
if(!META||typeof META!=='object'||Array.isArray(META))META={};
for(const k of Object.keys(META)){const m=META[k];if(!SAFE_CODE.test(k)||!m||typeof m!=='object'){delete META[k];continue}
  META[k]={due:/^\d{4}-\d{2}-\d{2}$/.test(m.due||'')?m.due:'',memo:String(m.memo||'').slice(0,500),done:m.done&&typeof m.done==='object'&&!Array.isArray(m.done)?Object.fromEntries(Object.entries(m.done).filter(([a])=>/^[LF]\d{1,3}$/.test(a)).map(([a,b])=>[a,!!b])):{}}}
function cleanOrder(o){if(!o||typeof o!=='object'||!SAFE_CODE.test(o.code||''))return null;
  const CI=new Set(COLORS.map(c=>c.id)),FI=new Set(FIGS.map(f=>f.id)),DI=new Set(DEC.map(d=>d.id)),cc=(v,d)=>CI.has(v)?v:d,
    st=o.state&&typeof o.state==='object'?o.state:{},text=clip(st.text,40);
  const L=(Array.isArray(st.L)?st.L:[]).slice(0,40).map(l=>l&&typeof l==='object'?{c:cc(l.c,'white'),f:l.f==='matte'?'matte':'gloss',d:DI.has(l.d)?l.d:'none',pt:clip(l.pt,60),pc:cc(l.pc,'')}:null);
  const F=(Array.isArray(st.F)?st.F:[]).slice(0,40).filter(f=>f&&typeof f==='object'&&(FI.has(f.id)||/^n:\d$/.test(f.id)||/^x:[a-z0-9]{1,20}$/.test(f.id))).map(f=>{const r={id:f.id,c:cc(f.c,'white'),pt:clip(f.pt,60),pc:cc(f.pc,'')};
    if(f.id.startsWith('n:')){r.f=f.f==='matte'?'matte':'gloss';r.d=DI.has(f.d)?f.d:'none'}return r});
  const d=new Date(o.date);
  return{...o,code:o.code,date:isNaN(d)?new Date(0).toISOString():d.toISOString(),channel:clip(o.channel,20),status:STATUSES.includes(o.status)?o.status:'Не подтверждён',
    name:clip(o.name,40),note:clip(o.note,600),text:clip(o.text,4000),help:!!o.help,total:Math.max(0,Math.min(1e8,+o.total||0)),
    state:{text,L,F,ff:st.ff==='matte'?'matte':'gloss',bg:/^(#[0-9a-f]{3,8}|rgba?\([\d.,\s%]+\))$/i.test(st.bg||'')?st.bg:'#f6d6e2'}}}
const meta=c=>META[c]||(META[c]={done:{},due:'',memo:''});
const saveMeta=()=>{try{localStorage.setItem(KEY_META,JSON.stringify(META))}catch(_){}};
const items=o=>{const r=[];[...o.state.text].forEach((ch,i)=>{if(ch!==' ')r.push('L'+i)});o.state.F.forEach((_,i)=>r.push('F'+i));return r};
const progress=o=>{const it=items(o),d=meta(o.code).done;const k=it.filter(x=>d[x]).length;return{k,n:it.length,p:it.length?k/it.length:0}};
const today=()=>new Date().toISOString().slice(0,10);
const dueInfo=o=>{const d=meta(o.code).due;if(!d)return null;const days=Math.round((new Date(d)-new Date(today()))/864e5);
  const done=['Выдан','Отменён','Готов'].includes(o.status);return{d,days,late:!done&&days<0,soon:!done&&days>=0&&days<=1,
  txt:days===0?'сегодня':days===1?'завтра':days===-1?'вчера':new Date(d).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}};
const dueBadge=o=>{const q=dueInfo(o);return q?`<span class="due${q.late?' late':q.soon?' soon':''}">${q.late?'просрочен · ':''}${q.txt}</span>`:'<span class="muted">—</span>'};
/* процент готовности: напечатанные детали; «Готов» и «Выдан» — всегда 100% */
const pct=o=>['Готов','Выдан'].includes(o.status)?100:Math.round(progress(o).p*100);
const pcls=v=>v>=100?'p100':v>=50?'p50':v>0?'p1':'p0';
const bar=o=>{const g=progress(o),v=pct(o);return`<span class="pbar ${pcls(v)}" title="Напечатано ${g.k} из ${g.n}"><i style="width:${v}%"></i></span><span class="pnum"><b>${v}%</b> ${g.k}/${g.n}</span>`};
let ORDERS=[],TAB='Все',CUR=null;const SEL=new Set();
(()=>{const add=(c,dd,memo,done)=>{if(META[c])return;const d=new Date();d.setDate(d.getDate()+dd);META[c]={due:d.toISOString().slice(0,10),memo:memo||'',done:done||{}}};
  add('DM-482913',2,'');add('DM-517204',0,'Синий пластик заканчивается — докупить',{L0:1,L1:1,L2:1});add('DM-330671',-1,'Ждёт звонка',{L0:1,L1:1,L2:1,L3:1,F0:1});add('DM-209858',4,'')})();

const L=(c,f='gloss',d='none',pt='',pc='')=>({c,f,d,pt,pc});
const DEMO=[
 {code:'DM-482913',date:'2026-12-05T14:12:00',channel:'WhatsApp',status:'Не подтверждён',name:'КИРА',note:'К дню рождения 12 декабря',help:false,
  state:{text:'КИРА',L:[L('pink','gloss','paint','белый горошек'),L('pink','gloss','paint','белый горошек'),L('fuchsia','gloss','paint','белый горошек'),L('pink','gloss','paint','белый горошек')],
   F:[{id:'heart',c:'fuchsia'},{id:'crown',c:'pink'}],ff:'gloss',bg:'rgb(248, 219, 230)'}},
 {code:'DM-517204',date:'2026-12-05T10:40:00',channel:'Instagram',status:'В работе',name:'МАТВЕЙ',note:'',help:false,
  state:{text:'МАТВЕЙ',L:[L('navy'),L('sky'),L('white'),L('navy'),L('sky'),L('white')],F:[{id:'whale',c:'navy'},{id:'sail',c:'white'}],ff:'gloss',bg:'rgb(207, 230, 247)'}},
 {code:'DM-330671',date:'2026-12-04T19:05:00',channel:'WhatsApp',status:'Готов',name:'АРАЙ',note:'Самовывоз',help:false,
  state:{text:'АРАЙ',L:[L('purple','matte'),L('pink','matte'),L('white','matte','glitter'),L('purple','matte')],F:[{id:'butterfly',c:'purple'}],ff:'matte',bg:'rgb(230, 220, 248)'}},
 {code:'DM-209858',date:'2026-12-03T12:30:00',channel:'Instagram',status:'Не подтверждён',name:'ӘЛИ',note:'',help:true,
  state:{text:'ӘЛИ',L:[L('green'),L('lime'),L('yellow','gloss','strass')],F:[{id:'dino',c:'green'},{id:'car',c:'yellow'}],ff:'gloss',bg:'rgb(226, 242, 214)'}}
].map(o=>({...o,demo:true}));

const isN=f=>!!f&&typeof f.id==='string'&&f.id.startsWith('n:');
const nL=f=>({c:f.c,f:f.f||'gloss',d:f.d||'none',pt:f.pt||'',pc:f.pc||''});
function priceOf(o){const st=o.state;let s=0;[...st.text].forEach((ch,i)=>{if(ch!==' ')s+=st.L[i].d==='none'?PRICE.letter:PRICE.decor});
  st.F.forEach(f=>{s+=isN(f)?((f.d||'none')==='none'?PRICE.letter:PRICE.decor):PRICE.figure});return s}
/* База заказов админки (сейчас в этом браузере; на хостинге — на сервере).
   Правки и удаления мастера хранятся здесь, заказы с сайта подтягиваются сами. */
const KEY_DB='dofa_admin_db';
let DB={orders:{},deleted:[],seeded:false};try{Object.assign(DB,JSON.parse(localStorage.getItem(KEY_DB)||'{}'))}catch(_){}
if(!DB.orders||typeof DB.orders!=='object'||Array.isArray(DB.orders))DB.orders={};
const saveDB=()=>{try{localStorage.setItem(KEY_DB,JSON.stringify(DB))}catch(_){toastA('Не удалось сохранить: память браузера заполнена')}};
function loadOrders(){
  let mine=[];try{mine=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(_){}
  let st={};try{st=JSON.parse(localStorage.getItem(KEY_ST)||'{}')}catch(_){}
  if(!DB.seeded){DEMO.forEach(d=>{if(!DB.orders[d.code])DB.orders[d.code]={...d,status:st[d.code]||d.status}});DB.seeded=true}
  mine.forEach(m=>{if(DB.deleted.includes(m.code))return;const cur=DB.orders[m.code];
    if(!cur)DB.orders[m.code]={...m,status:st[m.code]||m.status};else if(!cur.edited)DB.orders[m.code]={...m,status:cur.status}});
  for(const k of Object.keys(DB.orders)){const c=cleanOrder(DB.orders[k]);if(!c||c.code!==k)delete DB.orders[k];else DB.orders[k]=c}
  if(!Array.isArray(DB.deleted))DB.deleted=[];DB.deleted=DB.deleted.filter(c=>SAFE_CODE.test(c));
  saveDB();
  ORDERS=Object.values(DB.orders).map(o=>{let s=o.status;if(!STATUSES.includes(s))s='Не подтверждён';return{...o,status:s,total:o.priceManual?o.total:priceOf(o)}})
    .sort((a,b)=>b.date.localeCompare(a.date));
}
function putOrder(o){o=cleanOrder(o)||o;if(!SAFE_CODE.test(o.code||''))return;const c={...o};DB.orders[o.code]=c;saveDB();const i=ORDERS.findIndex(x=>x.code===o.code);if(i>=0)ORDERS[i]=o;else ORDERS.unshift(o)}
function saveStatus(code,s){const o=ORDERS.find(x=>x.code===code);if(!o)return;o.status=s;putOrder(o)}
let UNDO=null;
function deleteOrders(codes){const gone=codes.map(c=>ORDERS.find(o=>o.code===c)).filter(Boolean);if(!gone.length)return;
  UNDO={orders:gone,meta:gone.map(o=>[o.code,META[o.code]])};
  gone.forEach(o=>{delete DB.orders[o.code];if(!DB.deleted.includes(o.code))DB.deleted.push(o.code)});saveDB();
  ORDERS=ORDERS.filter(o=>!codes.includes(o.code));SEL.clear();
  if(CUR&&codes.includes(CUR.code))show(ORDERS[0]||null);refresh();
  toastA(gone.length===1?`Заказ ${gone[0].code} удалён`:`Удалено заказов: ${gone.length}`,'Вернуть',()=>{
    UNDO.orders.forEach(o=>{DB.orders[o.code]=o;DB.deleted=DB.deleted.filter(c=>c!==o.code)});UNDO.meta.forEach(([c,m])=>{if(m)META[c]=m});saveDB();saveMeta();
    loadOrders();refresh();if(!CUR)show(UNDO.orders[0]);UNDO=null;toastA('Заказ возвращён')})}
const dt=s=>{const d=new Date(s);return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+', '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})};
const finName=f=>f==='matte'?'Матовое':'Глянец';
const decName=d=>DEC.find(x=>x.id===d)?.name||'—';
const figName=id=>id.startsWith('n:')?'цифра '+id.slice(2):id.startsWith('x:')?id.slice(2):(FIGS.find(f=>f.id===id)?.name||id);
const sw=c=>`<i class="sw" style="background:${col(c)?.hex||'#ccc'}"></i>`;
/* ДЕКОР: квадратик-образец (цвет детали + узор) и понятный текст «что делать» */
let DCN=0;
function decChip(cid,dec,pt,pc,size=22){if(!dec||dec==='none')return'';const t=decorTile(dec,cid,pt||'',pc||'');const hex=col(cid)?.hex||'#ccc',id='dp'+(DCN++);
  return`<svg class="dchip" width="${size}" height="${size}" viewBox="0 0 44 44" aria-hidden="true"><defs>${t?`<pattern id="${id}" width="${t.w}" height="${t.w}" patternUnits="userSpaceOnUse" patternTransform="rotate(-14) scale(.9)">${t.m}</pattern>`:''}</defs><rect width="44" height="44" rx="10" fill="${hex}"/>${t?`<rect width="44" height="44" rx="10" fill="url(#${id})"/>`:''}</svg>`}
function decText(dec,pt,pc){if(!dec||dec==='none')return'';if(dec==='strass')return'стразы';if(dec==='glitter')return'блёстки';
  return'роспись «'+esc((pt||'').trim()||'на выбор мастера')+'», рисунок: '+patColName(pt,pc)}
/* цвет рисунка: выбранный клиентом, или понятный из названия узора, или подобранный под цвет детали */
function patColName(pt,pc){if(pc&&col(pc))return col(pc).name;const t=(pt||'').toLowerCase();
  return/бел/.test(t)?'белый':/розов/.test(t)?'розовый':/голуб/.test(t)?'голубой':'под цвет детали'}
/* все детали заказа, где нужен декор — сгруппированы одинаковые */
function decorList(o){const st=o.state,G=new Map();
  [...st.text].forEach((ch,i)=>{if(ch===' ')return;const l=st.L[i];if(!l||l.d==='none')return;const k=[l.d,l.pt||'',l.pc||'',l.c].join('|');if(!G.has(k))G.set(k,{d:l.d,pt:l.pt,pc:l.pc,c:l.c,who:[]});G.get(k).who.push(ch)});
  st.F.forEach(f=>{if(isN(f)){const l=nL(f);if(l.d==='none')return;const k=[l.d,l.pt,l.pc,l.c].join('|');if(!G.has(k))G.set(k,{d:l.d,pt:l.pt,pc:l.pc,c:l.c,who:[]});G.get(k).who.push(f.id.slice(2));return}
    if(!(f.pt||'').trim())return;const k=['paint',f.pt,f.pc||'',f.c].join('|');if(!G.has(k))G.set(k,{d:'paint',pt:f.pt,pc:f.pc,c:f.c,who:[]});G.get(k).who.push(figName(f.id))});
  return[...G.values()]}
const decBadge=o=>{const D=decorList(o);if(!D.length)return'';const n=D.reduce((a,g)=>a+g.who.length,0);
  return`<span class="dbadge" title="${D.map(g=>g.who.join(', ')+' — '+decText(g.d,g.pt,g.pc).replace(/<[^>]+>/g,'')).join('\n')}">${D.slice(0,3).map(g=>decChip(g.c,g.d,g.pt,g.pc,16)).join('')}<span>${D.some(g=>g.d==='paint')?'роспись':D[0].d==='strass'?'стразы':'блёстки'} ×${n}</span></span>`};

function stats(){
  const n=s=>ORDERS.filter(o=>o.status===s).length;
  /* общая строка работы: все детали заказов «В работе» и «Ждут подтверждения» */
  const act=ORDERS.filter(o=>['В работе','Не подтверждён'].includes(o.status));
  let tot=0,done=0;act.forEach(o=>{const g=progress(o);tot+=g.n;done+=g.k});
  let wn=0;ORDERS.filter(o=>o.status==='Не подтверждён').forEach(o=>wn+=progress(o).n);
  const P=tot?Math.round(done/tot*100):100,late=ORDERS.filter(o=>dueInfo(o)?.late).length,todayDue=ORDERS.filter(o=>{const q=dueInfo(o);return q&&!q.late&&q.days===0&&!['Выдан','Отменён','Готов'].includes(o.status)}).length;
  const wk=ORDERS.filter(o=>o.status==='В работе');let wt=0,wd=0;wk.forEach(o=>{const g=progress(o);wt+=g.n;wd+=g.k});
  /* заказы для строки: в работе и ждущие подтверждения, по сроку */
  const list=ORDERS.filter(o=>['В работе','Не подтверждён'].includes(o.status)).sort((a,b)=>(a.status==='В работе'?0:1)-(b.status==='В работе'?0:1)||(meta(a.code).due||'9999').localeCompare(meta(b.code).due||'9999'));
  $('#gprog').innerHTML=`<div class="gp-main"><span class="gp-t">Выполнено работы</span><b class="gp-v">${P}%</b>
      <span class="gp-bar"><i style="width:${P}%"></i></span><span class="gp-s">${done} из ${tot} деталей</span>
      ${todayDue?`<button type="button" class="gpc warn" data-go="today"><b>${todayDue}</b>срок сегодня</button>`:''}
      ${late?`<button type="button" class="gpc bad" data-go="late"><b>${late}</b>просрочено</button>`:''}</div>
    <div class="gp-orders">${list.map(o=>{const v=pct(o),q=dueInfo(o);return`<button type="button" class="gpo${o.status==='Не подтверждён'?' wait':''}${q?.late?' late':''}" data-open="${o.code}" title="${esc(o.name)} · ${o.code} · ${o.status}">
        <span class="gpo-n">${esc(o.name)}</span><span class="pbar mini ${pcls(v)}"><i style="width:${v}%"></i></span><b>${v}%</b>${o.status==='Не подтверждён'?'<em>ждёт</em>':''}</button>`}).join('')||'<span class="muted">Нет заказов в работе</span>'}</div>`;
  $('#stats').innerHTML=[['Ждут подтверждения',n('Не подтверждён'),'s1'],['В работе',n('В работе'),'s2'],['Готово к выдаче',n('Готов'),'s3']]
    .map(([t,v,c])=>`<button type="button" class="stat ${c}" data-st="${{s1:'Не подтверждён',s2:'В работе',s3:'Готов'}[c]}"><b>${v}</b>${t}</button>`).join('');
}
function tabs(){
  const all=['Все',...STATUSES];
  $('#tabs').innerHTML=all.map(t=>{const k=t==='Все'?ORDERS.length:ORDERS.filter(o=>o.status===t).length;
    return`<button type="button" role="tab" aria-selected="${t===TAB}" data-t="${t}">${t}<em>${k}</em></button>`}).join('');
}
function cards(){
  const list=ORDERS.filter(o=>TAB==='Все'||o.status===TAB);
  $('#cards').innerHTML=list.length?list.slice(0,100).map(o=>{const cs=[...new Set(o.state.L.map(l=>l.c))].slice(0,6);
    return`<button type="button" class="card${CUR&&CUR.code===o.code?' on':''}" data-code="${o.code}">
      <span class="c1"><b>${esc(o.name||'—')}</b><span class="st ${ST_CLS[o.status]}">${o.status}</span></span>
      <span class="c2">${o.code} · ${dt(o.date)}</span>
      <span class="c3"><span class="dots">${cs.map(sw).join('')}</span><b>${fmt(o.total)}</b></span><span class="c4">${bar(o)}</span></button>`}).join('')
    :'<p class="empty">Здесь пока пусто</p>';
}

function show(o){
  CUR=o;cards();
  if(!o){$('#detail').innerHTML='<div class="blank"><b>Выберите заказ</b><span>или введите код заказа сверху — появятся буквы и фигурки, которые выбрал клиент</span></div>';return}
  const st=o.state,chars=[...st.text];
  const row=chars.map((ch,i)=>ch===' '?'<span class="gap"></span>':`<span class="lt" style="--d:${(i*.12).toFixed(2)}s">${letterSVG(ch,st.L[i],'a'+i)}</span>`).join('');
  const frow=st.F.filter(f=>!f.id.startsWith('x:')).map((f,i)=>`<span class="ft" style="--d:${(.3+i*.15).toFixed(2)}s">${isN(f)?letterSVG(f.id.slice(2),nL(f),'an'+i):figSVG(f.id,f.c,'af'+i,st.ff||'gloss',f.pt||'',f.pc||undefined)}</span>`).join('');
  let n=0;
  const lrows=chars.map((ch,i)=>{if(ch===' ')return'';const l=st.L[i];n++;
    const pat=l.d==='paint'?`<b>${esc((l.pt||'').trim()||'на выбор мастера')}</b><br><span class="muted">рисунок: ${l.pc&&col(l.pc)?sw(l.pc):''}${patColName(l.pt,l.pc)}</span>`:'—';
    const dn=!!meta(o.code).done['L'+i];
    return`<tr class="${dn?'isdone':''}"><td class="num"><label class="ck"><input type="checkbox" data-done="L${i}"${dn?' checked':''}><span></span></label></td><td class="big">${esc(ch)}</td><td>${sw(l.c)}${col(l.c)?.name}</td><td>${finName(l.f)}</td><td>${l.d==='none'?'—':`<span class="dcell">${decChip(l.c,l.d,l.pt,l.pc,24)}${decName(l.d)}</span>`}</td><td>${pat}</td><td class="r">${fmt(l.d==='none'?PRICE.letter:PRICE.decor)}</td></tr>`}).join('');
  const frows=st.F.map((f,i)=>{const dn=meta(o.code).done['F'+i];const ck=`<td class="num"><label class="ck"><input type="checkbox" data-done="F${i}"${dn?' checked':''}><span></span></label></td>`;
    if(isN(f)){const l=nL(f);return`<tr class="${dn?'isdone':''}">${ck}<td class="big">${f.id.slice(2)} <small class="muted">цифра</small></td><td>${sw(l.c)}${col(l.c)?.name}</td><td>${finName(l.f)}</td><td>${l.d==='none'?'—':`<span class="dcell">${decChip(l.c,l.d,l.pt,l.pc,24)}<span><b>${decName(l.d)}</b>${l.d==='paint'?`<br><span class="muted">${esc(l.pt||'на выбор мастера')}, рисунок: ${patColName(l.pt,l.pc)}</span>`:''}</span></span>`}</td><td class="r">${fmt(l.d==='none'?PRICE.letter:PRICE.decor)}</td></tr>`}
    return`<tr class="${dn?'isdone':''}">${ck}<td>${esc(figName(f.id))}</td><td>${sw(f.c)}${col(f.c)?.name}</td><td>${finName(st.ff)}</td><td>${(f.pt||'').trim()?`<span class="dcell">${decChip(f.c,'paint',f.pt,f.pc,24)}<span><b>${esc(f.pt)}</b><br><span class="muted">рисунок: ${patColName(f.pt,f.pc)}</span></span></span>`:'—'}</td><td class="r">${fmt(PRICE.figure)}</td></tr>`}).join('');
  $('#detail').innerHTML=`
   <div class="d-hd">
     <div><h1>${esc(o.name||'—')}</h1><p class="meta"><b>${o.code}</b> · ${dt(o.date)} · через ${esc(o.channel||'—')}${o.edited?' · <span class="muted">изменён мастером</span>':''}</p></div>
     <div class="d-act">${NEXT[o.status]?`<button type="button" class="nextbtn ${ST_CLS[o.status]}" id="dnext">${NEXT[o.status][1]}</button>`:''}
     <label class="stsel ${ST_CLS[o.status]}"><span>Статус</span><select id="stsel">${STATUSES.map(s=>`<option${s===o.status?' selected':''}>${s}</option>`).join('')}</select></label></div>
   </div>
   <div class="stage" style="background-color:${st.bg||'#f6d6e2'}"><div class="row" id="arow">${row}</div><div class="frow" id="afrow">${frow}</div></div>
   <div class="sum"><span>${n} ${n%10===1&&n%100!==11?'буква':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'буквы':'букв'}${st.F.some(isN)?` · ${st.F.filter(isN).length} цифр.`:""} · ${st.F.filter(f=>!isN(f)).length} фиг. · высота 8 см</span><b>${fmt(o.total)}</b></div>
   <div class="mbox">
     <label class="mdue"><span>Срок готовности</span><input type="date" id="mdue" value="${meta(o.code).due}"></label>
     <div class="mprog"><span>Напечатано</span><div>${bar(o)}</div></div>
     <label class="mmemo"><span>Заметка мастера (клиент её не видит)</span><textarea id="mmemo" rows="2" maxlength="500" placeholder="Например: позвонить перед выдачей">${esc(meta(o.code).memo)}</textarea></label>
   </div>
   ${o.help?'<p class="flag">Клиент просит подобрать цвета и узоры на ваш вкус</p>':''}
   ${o.note?`<p class="flag note2"><b>Пожелания:</b> ${esc(o.note)}</p>`:''}
   ${decorList(o).length?`<div class="dsum"><h2>Декор и роспись</h2>${decorList(o).map(g=>`<div class="dsrow">${decChip(g.c,g.d,g.pt,g.pc,40)}<div><b class="dwho">${g.who.map(esc).join(', ')}</b><span>${decText(g.d,g.pt,g.pc)}</span><small class="muted">${sw(g.c)}${col(g.c)?.name} ${g.who.length>1?'· '+g.who.length+' шт.':''}</small></div></div>`).join('')}</div>`:''}
   <h2>Буквы — для печати</h2>
   <div class="tw"><table><thead><tr><th>Готово</th><th>Буква</th><th>Цвет</th><th>Покрытие</th><th>Декор</th><th>Узор / роспись</th><th class="r">Цена</th></tr></thead><tbody>${lrows}</tbody></table></div>
   ${st.F.length?`<h2>Цифры и фигурки</h2><div class="tw"><table><thead><tr><th>Готово</th><th>Цифра / фигурка</th><th>Цвет</th><th>Покрытие</th><th>Роспись</th><th class="r">Цена</th></tr></thead><tbody>${frows}</tbody></table></div>`:''}
   <div class="acts">
     <button type="button" id="print">Распечатать наряд</button>
     <button type="button" id="copy" class="ghost">Скопировать текст заказа</button>
     <button type="button" id="msg" class="ghost">Сообщение клиента</button>
     <button type="button" id="edit" class="ghost">✎ Редактировать</button>
     <button type="button" id="del" class="ghost danger">Удалить</button>
   </div>
   <pre class="msg" id="msgtext" hidden>${esc(o.text||'')}</pre>`;
  requestAnimationFrame(sizeStage);
  $('#stsel').addEventListener('change',e=>{saveStatus(o.code,e.target.value);refresh();show(o)});
  if($('#dnext'))$('#dnext').addEventListener('click',()=>{setNext(o);show(o)});
  $('#print').addEventListener('click',()=>window.print());
  $('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(o.text||'');flash('#copy','Скопировано')}catch(_){}});
  $('#msg').addEventListener('click',()=>{const m=$('#msgtext');m.hidden=!m.hidden});
  if(!o.text)$('#msg').hidden=true;
  $('#edit').addEventListener('click',()=>openEdit(o));
  $('#del').addEventListener('click',()=>askDelete([o.code]));
  $('#detail').querySelectorAll('[data-done]').forEach(cb=>cb.addEventListener('change',()=>{const m=meta(o.code);if(cb.checked)m.done[cb.dataset.done]=1;else delete m.done[cb.dataset.done];saveMeta();
    cb.closest('tr').classList.toggle('isdone',cb.checked);$('#detail .mprog div').innerHTML=bar(o);
    const g=progress(o);if(g.k===g.n&&o.status==='В работе'){toastA('Всё напечатано — можно отметить «Готово»')}stats();cards();table();board();plan()}));
  $('#mdue').addEventListener('change',e=>{meta(o.code).due=e.target.value;saveMeta();stats();table();board()});
  $('#mmemo').addEventListener('input',e=>{meta(o.code).memo=e.target.value;clearTimeout(show.h);show.h=setTimeout(()=>{saveMeta();board()},400)});
}
function setNext(o){const n=NEXT[o.status];if(!n)return;saveStatus(o.code,n[0]);refresh();toastA(o.code+': '+n[0])}
function refresh(){stats();tabs();cards();table();board();plan();if(VIEW==='stat')statView()}
function toastA(t,act,fn){let el=$('#atoast');if(!el){el=document.createElement('div');el.id='atoast';el.className='atoast';document.body.appendChild(el)}
  el.innerHTML='';el.append(t);if(act){const b=document.createElement('button');b.type='button';b.textContent=act;b.onclick=()=>{fn();el.classList.remove('show')};el.append(b)}el.classList.toggle('act',!!act);
  el.classList.add('show');clearTimeout(toastA.h);toastA.h=setTimeout(()=>el.classList.remove('show'),act?7000:2200)}
const nLet=o=>[...o.state.text].filter(c=>c!==' ').length;
function rowsFor(){const q=QS.toLowerCase();
  return ORDERS.filter(o=>TTAB==='Все'||(TTAB==='Активные'?['Не подтверждён','В работе','Готов'].includes(o.status):o.status===TTAB))
   .filter(o=>!q||(o.code+' '+o.name+' '+(o.note||'')+' '+(o.channel||'')).toLowerCase().includes(q))
   .sort((a,b)=>{const k=SORT.k,v=x=>k==='due'?(meta(x.code).due||'9999'):k==='prog'?pct(x):k==='n'?nLet(x):k==='f'?x.state.F.length:k==='status'?STATUSES.indexOf(x.status):x[k]??'';
     const A=v(a),B=v(b);return(A>B?1:A<B?-1:0)*SORT.d})}
function table(){
  const T=['Активные','Все',...STATUSES];
  $('#ttabs').innerHTML=T.map(t=>{const k=t==='Все'?ORDERS.length:t==='Активные'?ORDERS.filter(o=>['Не подтверждён','В работе','Готов'].includes(o.status)).length:ORDERS.filter(o=>o.status===t).length;
    return`<button type="button" aria-selected="${t===TTAB}" data-t="${t}">${t}<em>${k}</em></button>`}).join('');
  document.querySelectorAll('.otable th[data-s]').forEach(th=>{th.classList.toggle('sorted',th.dataset.s===SORT.k);th.dataset.dir=th.dataset.s===SORT.k?(SORT.d>0?'↑':'↓'):''});
  const ALL=rowsFor(),R=ALL.slice(0,LIMIT);
  $('#tbody').innerHTML=R.length?R.map(o=>{const cs=[...new Set(o.state.L.map(l=>l.c))].slice(0,6),nx=NEXT[o.status];
    return`<tr data-code="${o.code}" class="${o.status==='Не подтверждён'?'wait':''}${dueInfo(o)?.late?' late':''}${SEL.has(o.code)?' sel':''}">
     <td class="cb"><label class="ck"><input type="checkbox" data-sel="${o.code}"${SEL.has(o.code)?' checked':''}><span></span></label></td><td class="muted"><span class="dtt">${dt(o.date)}</span><small>${esc(o.channel||'')}</small></td><td><b>${o.code}</b></td><td class="nm">${esc(o.name||'—')}${o.note?'<span class="has-note" title="'+esc(o.note)+'">✎</span>':''}${o.help?'<span class="has-note" title="Просит подобрать цвета">★</span>':''}${meta(o.code).memo?'<span class="has-note memo" title="'+esc(meta(o.code).memo)+'">●</span>':''}</td>
     <td><span class="dots">${cs.map(sw).join('')}</span><small class="sost">${nLet(o)} б. · ${o.state.F.length} ф.</small>${decBadge(o)}</td>
     <td class="r"><b>${fmt(o.total)}</b></td><td>${dueBadge(o)}</td><td class="pc">${bar(o)}</td><td><span class="st ${ST_CLS[o.status]}">${o.status}</span></td>
     <td class="acts2">${nx?`<button type="button" class="nextbtn sm ${ST_CLS[o.status]}" data-next="${o.code}">${nx[1]}</button>`:''}<button type="button" class="ib" data-edit="${o.code}" title="Редактировать">✎</button><button type="button" class="ib del" data-delete="${o.code}" title="Удалить">🗑</button></td></tr>`}).join('')
   :'<tr><td colspan="10" class="empty">Нет заказов</td></tr>';
  const ca=$('#selall');if(ca){ca.checked=R.length>0&&R.every(o=>SEL.has(o.code));ca.indeterminate=!ca.checked&&R.some(o=>SEL.has(o.code))}
  const bb=$('#bulk');bb.hidden=!SEL.size;if(SEL.size)$('#bulkn').textContent=SEL.size;
  const sum=ALL.reduce((a,o)=>a+o.total,0);$('#tfoot').innerHTML=`Заказов: ${ALL.length} · на сумму ${fmt(sum)}`+(ALL.length>R.length?` · показаны первые ${R.length} <button type="button" class="more" id="more">Показать ещё 50</button>`:'');
}
/* ДОСКА: колонки по этапам, карточки можно перетаскивать */
const COLS=[['Не подтверждён','Ждут подтверждения'],['В работе','В работе'],['Готов','Готово к выдаче'],['Выдан','Выдано']];
function board(){const el=$('#bview');if(!el)return;
  el.innerHTML=COLS.map(([s,t])=>{const list=ORDERS.filter(o=>o.status===s).sort((a,b)=>(meta(a.code).due||'9999').localeCompare(meta(b.code).due||'9999'));
    const shown=s==='Выдан'?list.slice(0,8):list;
    return`<div class="col" data-col="${s}"><div class="col-hd ${ST_CLS[s]}"><b>${t}</b><em>${list.length}</em></div><div class="col-body">${shown.map(o=>{const nx=NEXT[o.status],cs=[...new Set(o.state.L.map(l=>l.c))].slice(0,6),m=meta(o.code);
      return`<div class="bcard${dueInfo(o)?.late?' late':''}" draggable="true" data-code="${o.code}"><div class="c1"><b>${esc(o.name)}</b>${dueBadge(o)}</div>
        <div class="c2">${o.code} · ${fmt(o.total)}</div>${decorList(o).length?`<div class="bdec">${decorList(o).map(g=>`<span>${decChip(g.c,g.d,g.pt,g.pc,16)}<i><b>${g.who.join(' ')}</b> — ${decText(g.d,g.pt,g.pc)}</i></span>`).join('')}</div>`:''}<div class="c3"><span class="dots">${cs.map(sw).join('')}</span>${s!=='Выдан'?`<span class="bp">${bar(o)}</span>`:''}</div>
        ${m.memo?`<div class="bmemo">${esc(m.memo)}</div>`:''}${nx?`<button type="button" class="nextbtn sm ${ST_CLS[o.status]}" data-next="${o.code}">${nx[1]}</button>`:''}</div>`}).join('')||'<p class="cempty">Пусто</p>'}
      ${list.length>shown.length?`<p class="cempty">и ещё ${list.length-shown.length}</p>`:''}</div></div>`}).join('')}
/* ЧТО ПЕЧАТАТЬ: все буквы и фигурки нужных заказов плитками.
   Нажатие на плитку отмечает «напечатано» — ничего не прыгает и не перестраивается. */
let PL={mode:'color',wait:false,hide:false,kind:'all'};try{Object.assign(PL,JSON.parse(localStorage.getItem('dofa_plan')||'{}'))}catch(_){}
const savePL=()=>{try{localStorage.setItem('dofa_plan',JSON.stringify(PL))}catch(_){}};
const COL_ORDER=id=>{const i=COLORS.findIndex(c=>c.id===id);return i<0?99:i};
function planItems(){const st=PL.wait?['В работе','Не подтверждён']:['В работе'],R=[];
  ORDERS.filter(o=>st.includes(o.status)).sort((a,b)=>(meta(a.code).due||'9999').localeCompare(meta(b.code).due||'9999')||a.date.localeCompare(b.date)).forEach(o=>{const d=meta(o.code).done;
    [...o.state.text].forEach((ch,i)=>{if(ch===' ')return;const l=o.state.L[i];R.push({o,id:'L'+i,t:ch,c:l.c,f:l.f,dec:l.d,pt:l.pt,pc:l.pc,done:!!d['L'+i]})});
    o.state.F.forEach((f,i)=>isN(f)?R.push({o,id:'F'+i,t:f.id.slice(2),c:f.c,f:f.f||'gloss',dec:f.d||'none',pt:f.pt,pc:f.pc,done:!!d['F'+i]}):R.push({o,id:'F'+i,t:figName(f.id),fig:1,c:f.c,f:o.state.ff||'gloss',dec:(f.pt||'').trim()?'paint':'none',pt:f.pt,pc:f.pc,done:!!d['F'+i]}))});
  return R}
/* маленький силуэт фигурки в её цвете — видно, что именно печатать */
function figMini(id,c){const f=FIGS.find(z=>z.id===id),hex=col(c)?.hex||'#ccc';if(!f)return'✦';
  return`<svg viewBox="-6 -6 112 112" aria-hidden="true"><path d="${f.d}" fill="${hex}" stroke="${darken(hex,.25)}" stroke-width="4" stroke-linejoin="round"/>${f.holes?`<path d="${f.holes}" fill="#fff"/>`:''}</svg>`}
function tile(x){const hex=col(x.c)?.hex||'#ccc',light=['white','vanilla','beige','yellow','lime','sky','pink'].includes(x.c);
  const byColor=PL.mode==='color',cn=col(x.c)?.name,dec='';
  const big=x.fig?esc(x.t):byColor?esc(x.o.name):cn;
  const small=x.fig?(byColor?esc(x.o.name)+' · '+x.o.code:cn+', '+finName(x.f).toLowerCase()):(byColor?x.o.code:finName(x.f).toLowerCase());
  return`<button type="button" class="pt${x.done?' isdone':''}${x.fig?' fig':''}" data-pcode="${x.o.code}" data-pid="${x.id}" aria-pressed="${x.done}" title="${esc(x.o.name)} · ${x.o.code}">
    ${x.fig?`<span class="pt-l pt-f">${figMini(x.o.state.F[+x.id.slice(1)].id,x.c)}</span>`:`<span class="pt-l${x.dec&&x.dec!=='none'?' hasdec':''}" style="background:${hex};color:${light?'#2a1f3d':'#fff'}">${x.dec&&x.dec!=='none'?decChip(x.c,x.dec,x.pt,x.pc,42):''}<span>${esc(x.t)}</span></span>`}
    <span class="pt-i"><b>${big}</b><small>${small}</small>${x.dec&&x.dec!=='none'?`<em class="pt-d">${decText(x.dec,x.pt,x.pc)}</em>`:''}</span>
    <span class="pt-ck" aria-hidden="true"></span></button>`}
function plan(){const el=$('#pview');if(!el)return;const RA=planItems(),R=RA.filter(x=>PL.kind==='all'||(PL.kind==='fig')===!!x.fig),left=R.filter(x=>!x.done).length;
  const nL=RA.filter(x=>!x.fig&&!x.done).length,nF=RA.filter(x=>x.fig&&!x.done).length;
  let groups=[];
  if(PL.mode==='color'){const G=new Map();R.forEach(x=>{const k=x.c+'|'+x.f;if(!G.has(k))G.set(k,{k,title:`${sw(x.c)}<b>${col(x.c)?.name}</b><span class="muted">${finName(x.f).toLowerCase()}</span>`,ord:COL_ORDER(x.c)*2+(x.f==='matte'),it:[]});G.get(k).it.push(x)});
    groups=[...G.values()].sort((a,b)=>a.ord-b.ord)}
  else{const G=new Map();R.forEach(x=>{const k=x.o.code;if(!G.has(k))G.set(k,{k,title:`<b>${esc(x.o.name)}</b><span class="muted">${x.o.code}</span>${dueBadge(x.o)}`,it:[]});G.get(k).it.push(x)});groups=[...G.values()]}
  el.innerHTML=`<div class="plan-bar">
     <div class="plan-left"><b id="pleft">${left}</b><span>осталось напечатать<br><small id="pall">из ${R.length}</small></span></div>
     <div class="seg"><button type="button" data-pk="all" aria-pressed="${PL.kind==='all'}">Всё</button><button type="button" data-pk="let" aria-pressed="${PL.kind==='let'}">Буквы <em>${nL}</em></button><button type="button" data-pk="fig" aria-pressed="${PL.kind==='fig'}">Фигурки <em>${nF}</em></button></div>
     <div class="seg"><button type="button" data-pm="color" aria-pressed="${PL.mode==='color'}">По цвету</button><button type="button" data-pm="order" aria-pressed="${PL.mode==='order'}">По заказам</button></div>
     <label class="sw2"><input type="checkbox" id="pwait"${PL.wait?' checked':''}><span></span>И неподтверждённые</label>
     <label class="sw2"><input type="checkbox" id="phide"${PL.hide?' checked':''}><span></span>Скрыть напечатанное</label>
   </div>
   <p class="plan-tip">Нажмите на плитку, когда деталь напечатана. Отметка сразу появится в карточке заказа.</p>`+
   (groups.length?`<div class="pgs${PL.hide?' hide-done':''}">`+groups.map(g=>{const rest=g.it.filter(x=>!x.done).length;
     return`<section class="pg${rest?'':' alldone'}" data-g="${esc(g.k)}"><div class="pg-hd">${g.title}<em class="pg-c">${g.it.length-rest} / ${g.it.length}</em>
       <button type="button" class="pg-all" data-all="1">${rest?'Отметить все':'Снять все'}</button></div>
       <div class="pg-it">${g.it.map(tile).join('')}</div></section>`}).join('')+'</div>'
   :`<p class="empty">${PL.wait?'Нет заказов в работе и ожидающих подтверждения':'Нет заказов «В работе». Подтвердите заказ — его буквы появятся здесь.'}</p>`)}
function markItem(code,id,on){const m=meta(code);if(on)m.done[id]=1;else delete m.done[id]}
function afterMark(){saveMeta();stats();cards();table();board();
  /* обновляем только цифры, без перестройки */
  const all=[...$('#pview').querySelectorAll('.pt')],left=all.filter(b=>!b.classList.contains('isdone')).length;
  $('#pleft').textContent=left;
  $('#pview').querySelectorAll('.pg').forEach(g=>{const it=[...g.querySelectorAll('.pt')],r=it.filter(b=>!b.classList.contains('isdone')).length;
    g.querySelector('.pg-c').textContent=`${it.length-r} / ${it.length}`;g.classList.toggle('alldone',!r);g.querySelector('.pg-all').textContent=r?'Отметить все':'Снять все'});
  if(CUR)show(CUR)}
function setView(v){VIEW=v;try{localStorage.setItem('dofa_view',v)}catch(_){}document.querySelectorAll('.views button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));
  $('#tview').hidden=v!=='table';$('#oview').hidden=v!=='order';$('#bview').hidden=v!=='board';$('#pview').hidden=v!=='plan';$('#sview').hidden=v!=='stat';if(v==='stat')statView();if(v==='order')requestAnimationFrame(sizeStage)}
document.querySelector('.views').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)setView(b.dataset.v)});
$('#ttabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;TTAB=b.dataset.t;LIMIT=50;table()});
/* поиск срабатывает после паузы в наборе, чтобы не перерисовывать таблицу на каждую букву */
$('#ts').addEventListener('input',e=>{clearTimeout(table.h);table.h=setTimeout(()=>{QS=e.target.value.trim();LIMIT=50;table()},180)});
$('#tfoot').addEventListener('click',e=>{if(e.target.id==='more'){LIMIT+=50;table()}});
document.querySelector('.otable thead').addEventListener('click',e=>{const th=e.target.closest('th[data-s]');if(!th)return;
  SORT=SORT.k===th.dataset.s?{k:SORT.k,d:-SORT.d}:{k:th.dataset.s,d:['date','total','n','f'].includes(th.dataset.s)?-1:1};table()});
$('#tbody').addEventListener('click',e=>{
  if(e.target.closest('.cb'))return;
  const ed=e.target.closest('[data-edit]');if(ed){openEdit(ORDERS.find(o=>o.code===ed.dataset.edit));return}
  const dl=e.target.closest('[data-delete]');if(dl){askDelete([dl.dataset.delete]);return}
  const nb=e.target.closest('[data-next]');
  if(nb){const o=ORDERS.find(x=>x.code===nb.dataset.next);setNext(o);if(CUR&&CUR.code===o.code)show(o);return}
  const tr=e.target.closest('tr[data-code]');if(tr){show(ORDERS.find(o=>o.code===tr.dataset.code));setView('order');scrollTo({top:0,behavior:'smooth'})}});
/* выгрузка для Excel: CSV с разделителем «;» и BOM, чтобы кириллица открылась правильно */
$('#csv').addEventListener('click',()=>{const R=rowsFor(),q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const head=['Дата','Код','Имя','Букв','Фигурок','Буквы','Фигурки','Сумма','Откуда','Статус','Пожелания'];
  const lines=R.map(o=>[new Date(o.date).toLocaleString('ru-RU'),o.code,o.name,nLet(o),o.state.F.length,
    [...o.state.text].map((ch,i)=>ch===' '?null:ch+': '+col(o.state.L[i].c)?.name+', '+finName(o.state.L[i].f).toLowerCase()+(o.state.L[i].d!=='none'?', '+decName(o.state.L[i].d).toLowerCase():'')).filter(Boolean).join('; '),
    o.state.F.map(f=>figName(f.id)+': '+col(f.c)?.name).join('; '),o.total,o.channel,o.status,o.note].map(q).join(';'));
  const blob=new Blob(['\ufeff'+[head.map(q).join(';'),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='zakazy-dofa-mini.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)});
function flash(sel,t){const b=$(sel),o=b.textContent;b.textContent=t;setTimeout(()=>b.textContent=o,1400)}

/* размеры букв и фигурок под ширину сцены (вызывается и когда дорисуется 3D) */
function sizeStage(){
  const row=$('#arow'),fr=$('#afrow');if(!row)return;
  let sum=0,fs=0;row.querySelectorAll('.lt svg,.lt img').forEach(v=>sum+=(+v.dataset.r||.8)+.01);row.querySelectorAll('.gap').forEach(()=>sum+=.28);
  const w=row.clientWidth-8*row.children.length;const lh=Math.max(40,Math.min(200,sum?w/sum:200));
  fr.querySelectorAll('.ft svg,.ft img').forEach(v=>fs+=(+v.dataset.r||1)+.02);
  const fh=Math.max(40,Math.min(lh*.8,fs?(fr.clientWidth-14*fr.children.length)/fs:150));
  row.style.setProperty('--lh',Math.floor(lh)+'px');fr.style.setProperty('--fh',Math.floor(fh)+'px');
}
window.addEventListener('resize',sizeStage);

/* поиск по коду: «DM-482913», «dm 482913», «482913» */
$('#find').addEventListener('submit',e=>{e.preventDefault();loadOrders();
  const q=$('#q').value.toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/^DM/,'');
  const o=q&&ORDERS.find(x=>x.code.replace(/[^0-9]/g,'')===q);
  if(o){TAB='Все';tabs();show(o);setView('order');toastA('Найден заказ '+o.code);$('#hint').hidden=true;
    $('#detail').scrollIntoView({behavior:'smooth',block:'start'})}
  else{$('#hint').hidden=false;$('#hint').textContent=q?'Заказ с кодом DM-'+q+' не найден. Проверьте цифры.':'Введите код заказа';$('#hint').className='find-hint bad';setTimeout(()=>$('#hint').hidden=true,4000)}
});
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;TAB=b.dataset.t;tabs();cards()});
$('#cards').addEventListener('click',e=>{const b=e.target.closest('[data-code]');if(!b)return;show(ORDERS.find(o=>o.code===b.dataset.code))});
window.addEventListener('storage',()=>{loadOrders();refresh()});

/* вход: на хостинге пароль проверяет сервер и выдаёт защищённую сессию */
const authed=()=>{try{return sessionStorage.getItem('dofa_admin')==='1'}catch(_){return false}};
function lock(on){$('#login').hidden=!on;document.body.classList.toggle('locked',on);if(on)setTimeout(()=>$('#pw').focus(),50)}
/* пароль хранится только как PBKDF2-хеш (310 000 повторов) — подобрать его перебором очень долго */
async function kdf(t){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(t),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('dofa-salt-7Q|m7kx'),iterations:310000},k,256);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const PH='8421a578cfc7047d5672526afae2bfab188a241853c76441f1a4ba87d28ba01e';
/* после ошибок вход ненадолго блокируется: 3 ошибки — 30 с, дальше дольше */
const LF='dofa_lf',lf=()=>{try{return JSON.parse(localStorage.getItem(LF))||{n:0,t:0}}catch(_){return{n:0,t:0}}};
$('#lform').addEventListener('submit',async e=>{e.preventDefault();const f=lf(),wait=f.t-Date.now();
  if(wait>0){$('#lerr').hidden=false;$('#lerr').textContent='Слишком много попыток. Подождите '+Math.ceil(wait/1000)+' с';return}
  let ok=false;try{ok=(await kdf($('#pw').value))===PH}catch(_){}
  try{if(ok)localStorage.removeItem(LF);else{f.n++;f.t=f.n>=3?Date.now()+Math.min(30000*2**(f.n-3),15*60000):0;localStorage.setItem(LF,JSON.stringify(f))}}catch(_){}
  if(ok){try{sessionStorage.setItem('dofa_admin','1')}catch(_){}lock(false);requestAnimationFrame(sizeStage)}
  else{$('#lerr').hidden=false;$('#lerr').textContent='Неверный пароль';$('#pw').value='';$('#lform').classList.remove('shake');void $('#lform').offsetWidth;$('#lform').classList.add('shake')}});
$('#logout').addEventListener('click',()=>{try{sessionStorage.removeItem('dofa_admin')}catch(_){}lock(true)});
lock(!authed());
loadOrders();stats();tabs();table();board();plan();
/* доска: перетаскивание и кнопки */
$('#bview').addEventListener('dragstart',e=>{const c=e.target.closest('.bcard');if(c){e.dataTransfer.setData('text/plain',c.dataset.code);c.classList.add('drag')}});
$('#bview').addEventListener('dragend',e=>{const c=e.target.closest('.bcard');if(c)c.classList.remove('drag');document.querySelectorAll('.col.over').forEach(x=>x.classList.remove('over'))});
$('#bview').addEventListener('dragover',e=>{const col=e.target.closest('.col');if(col){e.preventDefault();document.querySelectorAll('.col.over').forEach(x=>x!==col&&x.classList.remove('over'));col.classList.add('over')}});
$('#bview').addEventListener('drop',e=>{const col=e.target.closest('.col');if(!col)return;e.preventDefault();const code=e.dataTransfer.getData('text/plain'),o=ORDERS.find(x=>x.code===code);
  if(o&&o.status!==col.dataset.col){saveStatus(code,col.dataset.col);refresh();toastA(code+': '+col.dataset.col);if(CUR&&CUR.code===code)show(o)}});
$('#bview').addEventListener('click',e=>{const nb=e.target.closest('[data-next]');if(nb){const o=ORDERS.find(x=>x.code===nb.dataset.next);setNext(o);if(CUR&&CUR.code===o.code)show(o);return}
  const c=e.target.closest('.bcard');if(c){show(ORDERS.find(o=>o.code===c.dataset.code));setView('order');scrollTo({top:0,behavior:'smooth'})}});
$('#pview').addEventListener('click',e=>{
  const t=e.target.closest('.pt');
  if(t){const on=!t.classList.contains('isdone');t.classList.toggle('isdone',on);t.setAttribute('aria-pressed',on);markItem(t.dataset.pcode,t.dataset.pid,on);afterMark();
    const o=ORDERS.find(x=>x.code===t.dataset.pcode),g=progress(o);if(on&&g.k===g.n&&o.status==='В работе')toastA(o.name+': всё напечатано — можно отметить «Готово»');return}
  const all=e.target.closest('[data-all]');
  if(all){const sec=all.closest('.pg'),it=[...sec.querySelectorAll('.pt')],on=it.some(b=>!b.classList.contains('isdone'));
    it.forEach(b=>{b.classList.toggle('isdone',on);b.setAttribute('aria-pressed',on);markItem(b.dataset.pcode,b.dataset.pid,on)});afterMark();return}
  const pm=e.target.closest('[data-pm]');if(pm){PL.mode=pm.dataset.pm;savePL();plan()}
  const pk=e.target.closest('[data-pk]');if(pk){PL.kind=pk.dataset.pk;savePL();plan()}});
$('#pview').addEventListener('change',e=>{if(e.target.id==='pwait'){PL.wait=e.target.checked;savePL();plan()}
  if(e.target.id==='phide'){PL.hide=e.target.checked;savePL();$('#pview .pgs')?.classList.toggle('hide-done',PL.hide)}});
/* горячие клавиши: / — поиск по коду, 1–4 — вкладки */
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select')||e.metaKey||e.ctrlKey||!$('#login').hidden)return;
  if(e.key==='/'){e.preventDefault();$('#q').focus()}const v={'1':'table','2':'board','3':'plan','4':'order','5':'stat'}[e.key];if(v)setView(v)});

const want=(c=>SAFE_CODE.test(c||'')?c:'')(new URLSearchParams(location.search).get('code'));
show(ORDERS.find(o=>o.code===want)||ORDERS[0]||null);{let v='table';try{v=localStorage.getItem('dofa_view')||'table'}catch(_){}setView(want?'order':v)}

/* счётчики сверху — быстрый фильтр таблицы */
$('#stats').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;TTAB=b.dataset.st;LIMIT=50;setView('table');table()});

/* ===== Выбор нескольких заказов и массовые действия ===== */
$('#tbody').addEventListener('change',e=>{const cb=e.target.closest('[data-sel]');if(!cb)return;if(cb.checked)SEL.add(cb.dataset.sel);else SEL.delete(cb.dataset.sel);table()});
$('#selall').addEventListener('change',e=>{const R=rowsFor().slice(0,LIMIT);R.forEach(o=>e.target.checked?SEL.add(o.code):SEL.delete(o.code));table()});
$('#bulk').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.b==='del')askDelete([...SEL]);
  if(b.dataset.b==='clr'){SEL.clear();table()}});
$('#bulkst').addEventListener('change',e=>{if(!e.target.value)return;[...SEL].forEach(c=>saveStatus(c,e.target.value));toastA(`Статус «${e.target.value}» — ${SEL.size} зак.`);SEL.clear();e.target.value='';refresh();if(CUR)show(ORDERS.find(o=>o.code===CUR.code)||null)});

/* ===== Подтверждение удаления (своё окно, без системных всплывашек) ===== */
function askDelete(codes){const n=codes.length,o=n===1?ORDERS.find(x=>x.code===codes[0]):null;
  $('#cfmT').textContent=n===1?`Удалить заказ ${o?.name||''} (${codes[0]})?`:`Удалить ${n} заказов?`;
  $('#cfmP').textContent='Заказ исчезнет из таблицы, доски и списка печати. Сразу после удаления его можно вернуть кнопкой «Вернуть».';
  $('#cfm').hidden=false;$('#cfmNo').focus();
  $('#cfmYes').onclick=()=>{$('#cfm').hidden=true;deleteOrders(codes)};}
$('#cfmNo').addEventListener('click',()=>$('#cfm').hidden=true);
$('#cfm').addEventListener('click',e=>{if(e.target.id==='cfm')$('#cfm').hidden=true});

/* ===== Редактирование заказа вручную ===== */
let ED=null;
const cOpts=sel=>COLORS.map(c=>`<option value="${c.id}"${c.id===sel?' selected':''}>${c.name}</option>`).join('');
const fOpts=sel=>FIGS.map(f=>`<option value="${f.id}"${f.id===sel?' selected':''}>${f.name}</option>`).join('');
const dOpts=sel=>DEC.map(d=>`<option value="${d.id}"${d.id===sel?' selected':''}>${d.name}</option>`).join('');
function openEdit(o){if(!o)return;ED=JSON.parse(JSON.stringify(o));drawEdit();$('#edm').hidden=false;document.body.classList.add('noscroll');setTimeout(()=>$('#e_name').focus(),50)}
function closeEdit(){$('#edm').hidden=true;document.body.classList.remove('noscroll');ED=null}
function edPrice(){return ED.priceManual?ED.total:priceOf(ED)}
function drawEdit(){const st=ED.state,chars=[...st.text];
  $('#ebody').innerHTML=`
   <div class="eprev" style="background-color:${st.bg||'#f6d6e2'}"><div class="row" id="erow">${chars.map((ch,i)=>ch===' '?'<span class="gap"></span>':`<span class="lt">${letterSVG(ch,st.L[i],'e'+i)}</span>`).join('')}</div>
     <div class="frow" id="efrow">${st.F.filter(f=>isN(f)||FIGS.some(x=>x.id===f.id)).map((f,i)=>`<span class="ft">${isN(f)?letterSVG(f.id.slice(2),nL(f),'en'+i):figSVG(f.id,f.c,'ef'+i,st.ff||'gloss',f.pt||'',f.pc||undefined)}</span>`).join('')}</div></div>
   <div class="eg2">
     <label>Имя на буквах<input id="e_name" class="fld" maxlength="12" value="${esc(st.text)}"></label>
     <label>Статус<select id="e_status" class="fld">${STATUSES.map(s=>`<option${s===ED.status?' selected':''}>${s}</option>`).join('')}</select></label>
     <label>Откуда<select id="e_ch" class="fld">${['WhatsApp','Instagram','Телефон','Лично'].map(c=>`<option${c===ED.channel?' selected':''}>${c}</option>`).join('')}</select></label>
     <label>Покрытие фигурок<select id="e_ff" class="fld"><option value="gloss"${st.ff!=='matte'?' selected':''}>Глянец</option><option value="matte"${st.ff==='matte'?' selected':''}>Матовое</option></select></label>
   </div>
   <h3>Буквы</h3>
   <div class="tw"><table class="etable"><thead><tr><th>Буква</th><th>Цвет</th><th>Покрытие</th><th>Декор</th><th>Узор / роспись</th><th>Цвет рисунка</th></tr></thead><tbody>
   ${chars.map((ch,i)=>{if(ch===' ')return'';const l=st.L[i];return`<tr data-i="${i}"><td class="big">${esc(ch)}</td>
     <td><span class="esw">${sw(l.c)}<select class="fld sm" data-k="c">${cOpts(l.c)}</select></span></td>
     <td><select class="fld sm" data-k="f"><option value="gloss"${l.f!=='matte'?' selected':''}>Глянец</option><option value="matte"${l.f==='matte'?' selected':''}>Матовое</option></select></td>
     <td><select class="fld sm" data-k="d">${dOpts(l.d)}</select></td>
     <td><input class="fld sm" data-k="pt" maxlength="60" value="${esc(l.pt||'')}" ${l.d==='paint'?'':'disabled'} placeholder="${l.d==='paint'?'белый горошек':'—'}"></td>
     <td><select class="fld sm" data-k="pc" ${l.d==='paint'?'':'disabled'}><option value="">авто</option>${cOpts(l.pc)}</select></td></tr>`}).join('')}
   </tbody></table></div>
   <h3>Фигурки</h3>
   <div class="efigs">${st.F.map((f,i)=>isN(f)?`<div class="efig" data-fi="${i}"><span class="efimg enum">${f.id.slice(2)}</span>
      <select class="fld sm" data-fk="id">${[...'0123456789'].map(d=>`<option value="n:${d}"${f.id==='n:'+d?' selected':''}>Цифра ${d}</option>`).join('')}</select><span class="esw">${sw(f.c)}<select class="fld sm" data-fk="c">${cOpts(f.c)}</select></span>
      <select class="fld sm" data-fk="f"><option value="gloss"${(f.f||'gloss')!=='matte'?' selected':''}>Глянец</option><option value="matte"${f.f==='matte'?' selected':''}>Матовое</option></select>
      <select class="fld sm" data-fk="d">${dOpts(f.d||'none')}</select>
      <input class="fld sm" data-fk="pt" maxlength="60" value="${esc(f.pt||'')}" placeholder="роспись" ${(f.d||'none')==='paint'?'':'disabled'}>
      <button type="button" class="ib del" data-frm="${i}" title="Убрать цифру">×</button></div>`:`<div class="efig" data-fi="${i}">${FIGS.some(x=>x.id===f.id)?`<span class="efimg">${figMini(f.id,f.c)}</span>`:''}
      <select class="fld sm" data-fk="id">${fOpts(f.id)}</select><span class="esw">${sw(f.c)}<select class="fld sm" data-fk="c">${cOpts(f.c)}</select></span>
      <input class="fld sm" data-fk="pt" maxlength="60" value="${esc(f.pt||'')}" placeholder="роспись (необязательно)">
      <button type="button" class="ib del" data-frm="${i}" title="Убрать фигурку">×</button></div>`).join('')||'<p class="muted">Фигурок нет</p>'}
     <div class="eadd"><button type="button" class="addfig" id="e_addf">+ Добавить фигурку</button><button type="button" class="addfig" id="e_addn">+ Добавить цифру</button></div></div>
   <div class="eg2">
     <label class="span2">Пожелания клиента<textarea id="e_note" class="fld" rows="2" maxlength="500">${esc(ED.note||'')}</textarea></label>
     <label class="chk"><input type="checkbox" id="e_help"${ED.help?' checked':''}> Клиент просит подобрать цвета</label>
     <div class="eprice"><label class="chk"><input type="checkbox" id="e_pm"${ED.priceManual?' checked':''}> Своя цена</label>
       <input id="e_total" class="fld" type="number" min="0" step="500" value="${edPrice()}" ${ED.priceManual?'':'disabled'}><span>₸</span>
       <small class="muted">по прайсу: ${fmt(priceOf(ED))}</small></div>
   </div>`;
  requestAnimationFrame(sizeEdit)}
function sizeEdit(){const row=$('#erow'),fr=$('#efrow');if(!row)return;let sum=0,fs=0;
  row.querySelectorAll('.lt svg,.lt img').forEach(v=>sum+=(+v.dataset.r||.8)+.01);row.querySelectorAll('.gap').forEach(()=>sum+=.28);
  const lh=Math.max(30,Math.min(110,sum?(row.clientWidth-8*row.children.length)/sum:110));row.style.setProperty('--lh',lh+'px');
  fr.querySelectorAll('.ft svg,.ft img').forEach(v=>fs+=(+v.dataset.r||1)+.02);fr.style.setProperty('--fh',Math.max(30,Math.min(lh*.8,fs?(fr.clientWidth-14*fr.children.length)/fs:80))+'px')}
document.addEventListener('dm3d',()=>{if(ED)sizeEdit()});
/* перерисовка превью без потери фокуса */
let edT;const redraw=()=>{clearTimeout(edT);edT=setTimeout(()=>{const a=document.activeElement,id=a&&a.id,pos=a&&a.selectionStart;drawEdit();if(id){const n=$('#'+id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}}},250)};
$('#ebody').addEventListener('input',e=>{if(!ED)return;const t=e.target,st=ED.state;
  if(t.id==='e_name'){const v=t.value.toUpperCase().replace(/[^A-ZА-ЯЁӘҒҚҢӨҰҮҺІ& ]/g,'').replace(/ {2,}/g,' ').slice(0,12),old=st.L;
    st.text=v;st.L=[...v].map((_,i)=>old[i]||{...(old[old.length-1]||{c:'white',f:'gloss',d:'none',pt:'',pc:''})});ED.name=v.trim();redraw();return}
  if(t.id==='e_note'){ED.note=t.value;return}
  if(t.id==='e_total'){ED.total=Math.max(0,+t.value||0);return}
  const fp=t.closest('[data-fi]');if(fp&&t.dataset.fk==='pt'){st.F[+fp.dataset.fi].pt=t.value;return}
  const tr=t.closest('tr[data-i]');if(tr&&t.dataset.k==='pt'){st.L[+tr.dataset.i].pt=t.value;redraw()}});
$('#ebody').addEventListener('change',e=>{if(!ED)return;const t=e.target,st=ED.state;
  if(t.id==='e_status'){ED.status=t.value;return}if(t.id==='e_ch'){ED.channel=t.value;return}
  if(t.id==='e_ff'){st.ff=t.value;drawEdit();return}if(t.id==='e_help'){ED.help=t.checked;return}
  if(t.id==='e_pm'){ED.priceManual=t.checked;if(!t.checked)ED.total=priceOf(ED);drawEdit();return}
  const tr=t.closest('tr[data-i]');if(tr&&t.dataset.k){const l=st.L[+tr.dataset.i];l[t.dataset.k]=t.value;if(t.dataset.k==='d'&&t.value==='paint'&&!l.pt)l.pt='белый горошек';drawEdit();return}
  const fp=t.closest('[data-fi]');if(fp&&t.dataset.fk){st.F[+fp.dataset.fi][t.dataset.fk]=t.value;drawEdit()}});
$('#ebody').addEventListener('click',e=>{if(!ED)return;const st=ED.state;
  const rm=e.target.closest('[data-frm]');if(rm){st.F.splice(+rm.dataset.frm,1);drawEdit();return}
  if(e.target.id==='e_addn'){const c=st.L.find(l=>l)?.c||'pink',at=st.F.filter(isN).length;st.F.splice(at,0,{id:'n:1',c,f:'gloss',d:'none',pt:'',pc:''});drawEdit();return}
  if(e.target.id==='e_addf'){const c=st.L.find(l=>l)?.c||'pink';st.F.push({id:'heart',c,pt:'',pc:''});drawEdit()}});
$('#esave').addEventListener('click',()=>{if(!ED)return;if(!ED.state.text.trim()){toastA('Имя не может быть пустым');return}
  ED.edited=true;ED.total=edPrice();const o=ED;putOrder(o);closeEdit();loadOrders();refresh();show(ORDERS.find(x=>x.code===o.code));toastA('Изменения сохранены')});
$('#ecancel').addEventListener('click',closeEdit);$('#ex').addEventListener('click',closeEdit);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#edm').hidden)closeEdit();if(!$('#cfm').hidden)$('#cfm').hidden=true}});

/* быстрый переход из общей строки */
$('#gprog').addEventListener('click',e=>{const op=e.target.closest('[data-open]');if(op){show(ORDERS.find(o=>o.code===op.dataset.open));setView('order');scrollTo({top:0,behavior:'smooth'});return}
  const b=e.target.closest('[data-go]');if(!b)return;TTAB='Активные';SORT={k:'due',d:1};setView('table');table();
  toastA(b.dataset.go==='late'?'Просроченные отмечены красной полосой слева':'Отсортировано по сроку')});

/* ===== СТАТИСТИКА ===== */
let SPER='month';
function statView(){const el=$('#sview');if(!el)return;
  const now=new Date(),day=864e5,start={today:new Date(now.toDateString()),week:new Date(now-7*day),month:new Date(now-30*day),all:new Date(0)}[SPER];
  const valid=ORDERS.filter(o=>o.status!=='Отменён'),R=valid.filter(o=>new Date(o.date)>=start);
  const rev=R.reduce((a,o)=>a+o.total,0),cnt=R.length,avg=cnt?Math.round(rev/cnt/100)*100:0;
  const issued=R.filter(o=>o.status==='Выдан'),conf=R.filter(o=>o.status!=='Не подтверждён').length;
  const letters=R.reduce((a,o)=>a+nLet(o),0),figs=R.reduce((a,o)=>a+o.state.F.length,0);
  const canc=ORDERS.filter(o=>o.status==='Отменён'&&new Date(o.date)>=start).length;
  /* выручка по дням (последние 14 дней) */
  const days=[...Array(14)].map((_,i)=>{const d=new Date(now.toDateString());d.setDate(d.getDate()-13+i);return d});
  const byDay=days.map(d=>valid.filter(o=>new Date(new Date(o.date).toDateString())-d===0).reduce((a,o)=>a+o.total,0));
  const mx=Math.max(1,...byDay);
  const count=(arr)=>{const m=new Map();arr.forEach(k=>m.set(k,(m.get(k)||0)+1));return[...m.entries()].sort((a,b)=>b[1]-a[1])};
  const colC=count(R.flatMap(o=>[...o.state.text].map((ch,i)=>ch===' '?null:o.state.L[i].c).filter(Boolean))).slice(0,8);
  const figC=count(R.flatMap(o=>o.state.F.filter(f=>!isN(f)).map(f=>f.id))).slice(0,6);
  const finC=count(R.flatMap(o=>[...o.state.text].map((ch,i)=>ch===' '?null:o.state.L[i].f).filter(Boolean)));
  const decC=count(R.flatMap(o=>[...o.state.text].map((ch,i)=>ch===' '?null:o.state.L[i].d).filter(Boolean)));
  const chC=count(R.map(o=>o.channel||'—'));
  const lenC=count(R.map(o=>nLet(o)));
  const hb=(rows,fmtL,colorF)=>{const m=Math.max(1,...rows.map(r=>r[1]));return rows.length?rows.map(([k,v])=>`<div class="hb"><span class="hb-l">${fmtL(k)}</span><span class="hb-b"><i style="width:${v/m*100}%;${colorF?'background:'+colorF(k):''}"></i></span><b>${v}</b></div>`).join(''):'<p class="muted">Нет данных</p>'};
  const lateList=ORDERS.filter(o=>dueInfo(o)?.late);
  el.innerHTML=`
  <div class="st-hd"><h2>Статистика</h2><div class="seg">${[['today','Сегодня'],['week','7 дней'],['month','30 дней'],['all','Всё время']].map(([k,t])=>`<button type="button" data-per="${k}" aria-pressed="${SPER===k}">${t}</button>`).join('')}</div></div>
  <div class="kpis">
    <div class="kpi"><span>Выручка</span><b>${fmt(rev)}</b><small>без отменённых</small></div>
    <div class="kpi"><span>Заказов</span><b>${cnt}</b><small>подтверждено ${conf} · отменено ${canc}</small></div>
    <div class="kpi"><span>Средний чек</span><b>${fmt(avg)}</b><small>на один заказ</small></div>
    <div class="kpi"><span>Выдано клиентам</span><b>${issued.length}</b><small>на ${fmt(issued.reduce((a,o)=>a+o.total,0))}</small></div>
    <div class="kpi"><span>Напечатать</span><b>${letters+figs}</b><small>${letters} букв · ${figs} фигурок</small></div>
    <div class="kpi"><span>Подтверждаемость</span><b>${cnt?Math.round(conf/cnt*100):0}%</b><small>сколько заявок стали заказами</small></div>
  </div>
  <div class="sgrid">
    <section class="scard wide"><h3>Выручка по дням <span class="muted">последние 14 дней</span></h3>
      <div class="vb">${byDay.map((v,i)=>`<div class="vb-c" title="${days[i].toLocaleDateString('ru-RU')}: ${fmt(v)}"><span class="vb-v">${v?Math.round(v/1000)+'k':''}</span><i style="height:${v/mx*100}%"></i><small>${days[i].getDate()}</small></div>`).join('')}</div></section>
    <section class="scard"><h3>Популярные цвета</h3>${hb(colC,k=>sw(k)+col(k)?.name,k=>col(k)?.hex)}</section>
    <section class="scard"><h3>Популярные фигурки</h3>${hb(figC,k=>FIGS.some(f=>f.id===k)?`<span class="hbf">${figMini(k,'pink')}</span>${figName(k)}`:esc(figName(k)))}</section>
    <section class="scard"><h3>Покрытие и декор</h3>${hb(finC,k=>finName(k))}<div class="sp"></div>${hb(decC,k=>decName(k))}</section>
    <section class="scard"><h3>Откуда приходят заказы</h3>${hb(chC,k=>esc(k))}<div class="sp"></div><h3>Длина имени</h3>${hb(lenC.sort((a,b)=>a[0]-b[0]),k=>k+' '+(k%10===1&&k%100!==11?'буква':k%10>=2&&k%10<=4&&(k%100<12||k%100>14)?'буквы':'букв'))}</section>
    <section class="scard"><h3>Просрочено <span class="muted">${lateList.length}</span></h3>${lateList.length?lateList.map(o=>`<button type="button" class="lrow" data-open="${o.code}"><b>${esc(o.name)}</b><span>${o.code}</span>${dueBadge(o)}<span class="pnum"><b>${pct(o)}%</b></span></button>`).join(''):'<p class="muted">Всё в срок 👍</p>'}</section>
  </div>`}
$('#sview').addEventListener('click',e=>{const b=e.target.closest('[data-per]');if(b){SPER=b.dataset.per;statView();return}
  const o=e.target.closest('[data-open]');if(o){show(ORDERS.find(x=>x.code===o.dataset.open));setView('order')}});
