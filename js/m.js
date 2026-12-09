/* Dofa Mini — страница мастера.
   Ничего не сохраняет: мастер вводит номер заказа, заказ загружается из Google Таблицы и показывается целиком.
   Адрес таблицы задаётся в js/core.js → CONFIG.sheetUrl (появится после подключения Google). */

/* ===== безопасность: всё, что пришло из таблицы, проверяем по белым спискам ===== */
const SAFE_CODE=/^[A-Za-z0-9-]{2,24}$/,clip=(v,n)=>String(v==null?'':v).replace(/[<>"'`]/g,'').slice(0,n);
function cleanOrder(o){if(!o||typeof o!=='object'||!SAFE_CODE.test(o.code||''))return null;
  const CI=new Set(COLORS.map(c=>c.id)),FI=new Set(FIGS.map(f=>f.id)),DI=new Set(DEC.map(d=>d.id)),cc=(v,d)=>CI.has(v)?v:d,
    st=o.state&&typeof o.state==='object'?o.state:{},text=clip(st.text,40);
  const L=(Array.isArray(st.L)?st.L:[]).slice(0,40).map(l=>l&&typeof l==='object'?{c:cc(l.c,'white'),f:l.f==='matte'?'matte':'gloss',d:DI.has(l.d)?l.d:'none',pt:clip(l.pt,60),pc:cc(l.pc,'')}:null);
  const F=(Array.isArray(st.F)?st.F:[]).slice(0,40).filter(f=>f&&typeof f==='object'&&(FI.has(f.id)||/^n:\d$/.test(f.id))).map(f=>{const r={id:f.id,c:cc(f.c,'white'),pt:clip(f.pt,60),pc:cc(f.pc,'')};
    if(f.id.startsWith('n:')){r.f=f.f==='matte'?'matte':'gloss';r.d=DI.has(f.d)?f.d:'none'}return r});
  const d=new Date(o.date);
  return{code:o.code,date:isNaN(d)?'':d.toISOString(),channel:clip(o.channel,20),status:clip(o.status,30),
    name:clip(o.name,40),note:clip(o.note,600),text:clip(o.text,4000),help:!!o.help,total:Math.max(0,Math.min(1e8,+o.total||0)),
    state:{text,L,F,ff:st.ff==='matte'?'matte':'gloss',bg:/^(#[0-9a-f]{3,8}|rgba?\([\d.,\s%]+\))$/i.test(st.bg||'')?st.bg:'#f6d6e2'}}}

/* ===== подписи ===== */
const isN=f=>!!f&&typeof f.id==='string'&&f.id.startsWith('n:');
const nL=f=>({c:f.c,f:f.f||'gloss',d:f.d||'none',pt:f.pt||'',pc:f.pc||''});
const dt=s=>{if(!s)return'';const d=new Date(s);return d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})+', '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})};
const finName=f=>f==='matte'?'Матовое':'Глянец';
const decName=d=>DEC.find(x=>x.id===d)?.name||'—';
const figName=id=>id.startsWith('n:')?'цифра '+id.slice(2):(FIGS.find(f=>f.id===id)?.name||id);
const sw=c=>`<i class="sw" style="background:${col(c)?.hex||'#ccc'}"></i>`;
const cname=c=>col(c)?.name||'—';
let DCN=0;
function decChip(cid,dec,pt,pc,size=22){if(!dec||dec==='none')return'';const t=decorTile(dec,cid,pt||'',pc||'');const hex=col(cid)?.hex||'#ccc',id='dp'+(DCN++);
  return`<svg class="dchip" width="${size}" height="${size}" viewBox="0 0 44 44" aria-hidden="true"><defs>${t?`<pattern id="${id}" width="${t.w}" height="${t.w}" patternUnits="userSpaceOnUse" patternTransform="rotate(-14) scale(.9)">${t.m}</pattern>`:''}</defs><rect width="44" height="44" rx="10" fill="${hex}"/>${t?`<rect width="44" height="44" rx="10" fill="url(#${id})"/>`:''}</svg>`}
function patColName(pt,pc){if(pc&&col(pc))return col(pc).name;const t=(pt||'').toLowerCase();
  return/бел/.test(t)?'белый':/розов/.test(t)?'розовый':/голуб/.test(t)?'голубой':'под цвет детали'}
function decText(dec,pt,pc){if(!dec||dec==='none')return'';if(dec==='strass')return'стразы';if(dec==='glitter')return'блёстки';
  const p=(pt||'').trim()||'на ваш вкус';return p==='на ваш вкус'?'роспись на выбор мастера':'роспись «'+esc(p)+'», цвет рисунка: '+patColName(pt,pc)}
function decorList(o){const st=o.state,G=new Map(),add=(d,pt,pc,c,who)=>{const k=[d,pt||'',pc||'',c].join('|');if(!G.has(k))G.set(k,{d,pt,pc,c,who:[]});G.get(k).who.push(who)};
  [...st.text].forEach((ch,i)=>{const l=st.L[i];if(ch!==' '&&l&&l.d!=='none')add(l.d,l.pt,l.pc,l.c,ch)});
  st.F.forEach(f=>{if(isN(f)){const l=nL(f);if(l.d!=='none')add(l.d,l.pt,l.pc,l.c,f.id.slice(2));return}if((f.pt||'').trim())add('paint',f.pt,f.pc,f.c,figName(f.id))});
  return[...G.values()]}
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c;

/* ===== показ заказа ===== */
function show(o){
  const st=o.state,chars=[...st.text];
  const row=chars.map((ch,i)=>ch===' '?'<span class="gap"></span>':`<span class="lt" style="--d:${(i*.12).toFixed(2)}s">${letterSVG(ch,st.L[i]||{c:'white',f:'gloss',d:'none'},'a'+i)}</span>`).join('');
  const frow=st.F.map((f,i)=>`<span class="ft" style="--d:${(.3+i*.15).toFixed(2)}s">${isN(f)?letterSVG(f.id.slice(2),nL(f),'an'+i):figSVG(f.id,f.c,'af'+i,st.ff||'gloss',f.pt||'',f.pc||undefined)}</span>`).join('');
  const nl=chars.filter(c=>c!==' ').length,nd=st.F.filter(isN).length,nf=st.F.length-nd;
  const decCell=(c,d,pt,pc)=>d==='none'?'—':`<span class="dcell">${decChip(c,d,pt,pc,24)}<span><b>${decName(d)}</b>${d==='paint'?`<br><span class="muted">${decText(d,pt,pc).replace(/^роспись /,'')}</span>`:''}</span></span>`;
  const lrows=chars.map((ch,i)=>{if(ch===' ')return'';const l=st.L[i];if(!l)return'';
    return`<tr><td class="big">${esc(ch)}</td><td>${sw(l.c)}${cname(l.c)}</td><td>${finName(l.f)}</td><td>${decCell(l.c,l.d,l.pt,l.pc)}</td><td class="r">${fmt(l.d==='none'?PRICE.letter:PRICE.decor)}</td></tr>`}).join('');
  const drows=st.F.filter(isN).map(f=>{const l=nL(f);
    return`<tr><td class="big">${f.id.slice(2)}</td><td>${sw(l.c)}${cname(l.c)}</td><td>${finName(l.f)}</td><td>${decCell(l.c,l.d,l.pt,l.pc)}</td><td class="r">${fmt(l.d==='none'?PRICE.letter:PRICE.decor)}</td></tr>`}).join('');
  const frows=st.F.filter(f=>!isN(f)).map(f=>`<tr><td>${esc(figName(f.id))}</td><td>${sw(f.c)}${cname(f.c)}</td><td>${finName(st.ff)}</td><td>${(f.pt||'').trim()?decCell(f.c,'paint',f.pt,f.pc):'—'}</td><td class="r">${fmt(PRICE.figure)}</td></tr>`).join('');
  const D=decorList(o);
  const head=`<thead><tr><th>Что</th><th>Цвет</th><th>Покрытие</th><th>Декор / роспись</th><th class="r">Цена</th></tr></thead>`;
  $('#detail').innerHTML=`
   <div class="d-hd"><div><h1>${esc(o.name||'—')}</h1>
     <p class="meta"><b>${esc(o.code)}</b>${o.date?' · '+dt(o.date):''}${o.channel?' · через '+esc(o.channel):''}${o.status?' · '+esc(o.status):''}</p></div></div>
   <div class="stage" style="background-color:${st.bg}"><div class="row" id="arow">${row}</div>${frow?`<div class="frow" id="afrow">${frow}</div>`:'<div class="frow" id="afrow"></div>'}</div>
   <div class="sum"><span>${nl} ${plural(nl,'буква','буквы','букв')}${nd?` · ${nd} ${plural(nd,'цифра','цифры','цифр')}`:''}${nf?` · ${nf} ${plural(nf,'фигурка','фигурки','фигурок')}`:''} · высота 8 см</span><b>${fmt(o.total)}</b></div>
   ${o.help?'<p class="flag">Клиент просит подобрать цвета и узоры на ваш вкус</p>':''}
   ${o.note?`<p class="flag note2"><b>Пожелания:</b> ${esc(o.note)}</p>`:''}
   ${D.length?`<div class="dsum"><h2>Декор и роспись</h2>${D.map(g=>`<div class="dsrow">${decChip(g.c,g.d,g.pt,g.pc,40)}<div><b class="dwho">${g.who.map(esc).join(', ')}</b><span>${decText(g.d,g.pt,g.pc)}</span><small class="muted">${sw(g.c)}${cname(g.c)}${g.who.length>1?' · '+g.who.length+' шт.':''}</small></div></div>`).join('')}</div>`:''}
   <h2>Буквы</h2><div class="tw"><table>${head}<tbody>${lrows}</tbody></table></div>
   ${drows?`<h2>Цифры</h2><div class="tw"><table>${head}<tbody>${drows}</tbody></table></div>`:''}
   ${frows?`<h2>Фигурки</h2><div class="tw"><table>${head}<tbody>${frows}</tbody></table></div>`:''}
   <div class="acts"><button type="button" id="print">Распечатать</button>${o.text?'<button type="button" id="copy" class="ghost">Скопировать текст заказа</button><button type="button" id="msg" class="ghost">Сообщение клиента</button>':''}</div>
   ${o.text?`<pre class="msg" id="msgtext" hidden>${esc(o.text)}</pre>`:''}`;
  requestAnimationFrame(sizeStage);
  $('#print').addEventListener('click',()=>window.print());
  if(o.text){$('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(o.text);flash('#copy','Скопировано')}catch(_){}});
    $('#msg').addEventListener('click',()=>{const m=$('#msgtext');m.hidden=!m.hidden})}
}
function flash(sel,t){const b=$(sel),o=b.textContent;b.textContent=t;setTimeout(()=>b.textContent=o,1400)}
function sizeStage(){
  const row=$('#arow'),fr=$('#afrow');if(!row)return;
  let sum=0,fs=0;row.querySelectorAll('.lt svg,.lt img').forEach(v=>sum+=(+v.dataset.r||.8)+.01);row.querySelectorAll('.gap').forEach(()=>sum+=.28);
  const w=row.clientWidth-8*row.children.length;const lh=Math.max(40,Math.min(200,sum?w/sum:200));
  fr.querySelectorAll('.ft svg,.ft img').forEach(v=>fs+=(+v.dataset.r||1)+.02);
  const fh=Math.max(40,Math.min(lh*.8,fs?(fr.clientWidth-14*fr.children.length)/fs:150));
  row.style.setProperty('--lh',Math.floor(lh)+'px');fr.style.setProperty('--fh',Math.floor(fh)+'px');
}
addEventListener('resize',sizeStage);
function blank(t,s,bad){$('#detail').innerHTML=`<div class="blank"><b>${t}</b><span>${s||''}</span></div>`;$('#hint').className='find-hint'+(bad?' bad':'')}

/* ===== поиск: номер заказа → запрос к Google Таблице ===== */
const normCode=v=>{const d=String(v||'').toUpperCase().replace(/[^0-9]/g,'');return d.length>=4&&d.length<=12?'DM-'+d:''};
let busy=false;
$('#find').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;
  const c=normCode($('#q').value);
  if(!c){$('#hint').textContent='Введите номер заказа — цифры из сообщения клиента, например 482913';$('#hint').className='find-hint bad';return}
  if(/claudeusercontent|claude\.ai/.test(location.hostname)){blank('Здесь поиск не работает — это предпросмотр Claude','Claude запрещает своим страницам связываться с другими сайтами, поэтому Google Таблица отсюда недоступна. Когда сайт будет на вашем хостинге, по номеру '+c+' откроется заказ из таблицы.',true);return}
  if(!CONFIG.sheetUrl){blank('Google Таблица ещё не подключена','Когда таблица будет подключена, здесь по номеру '+c+' откроется заказ клиента.',true);return}
  busy=true;$('#go').textContent='Ищу…';blank('Загружаю заказ '+c+'…','');
  try{
    const u=CONFIG.sheetUrl+'?action=get&code='+encodeURIComponent(c)+'&key='+encodeURIComponent(KEY());
    const r=await fetch(u,{method:'GET',cache:'no-store',credentials:'omit',redirect:'follow'});
    const j=await r.json();
    if(j&&j.ok&&j.order){const o=cleanOrder(j.order);if(!o)throw new Error('bad');show(o);$('#hint').textContent='Заказ '+o.code+' найден';$('#hint').className='find-hint ok'}
    else if(j&&j.err==='key'){blank('Нет доступа к таблице','Пароль мастера не совпадает с ключом в Google Таблице.',true)}
    else blank('Заказ '+c+' не найден','Проверьте цифры. Если клиент только что отправил заказ — подождите минуту и попробуйте снова.',true);
  }catch(_){blank('Не удалось загрузить заказ','Проверьте интернет и попробуйте ещё раз.',true)}
  finally{busy=false;$('#go').textContent='Найти'}
});

/* ===== вход ===== */
/* пароль хранится только как PBKDF2-хеш; после входа он же служит ключом для чтения таблицы (до закрытия вкладки) */
const KEY=()=>{try{return sessionStorage.getItem('dofa_k')||''}catch(_){return''}};
const authed=()=>!!KEY();
function lock(on){$('#login').hidden=!on;document.body.classList.toggle('locked',on);if(on)setTimeout(()=>$('#pw').focus(),50);else setTimeout(()=>$('#q').focus(),50)}
async function kdf(t){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(t),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('dofa-salt-7Q|m7kx'),iterations:310000},k,256);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const PH='8421a578cfc7047d5672526afae2bfab188a241853c76441f1a4ba87d28ba01e';
/* после ошибок вход ненадолго блокируется: 3 ошибки — 30 с, дальше дольше (счётчик живёт до закрытия вкладки) */
const lf=()=>{try{return JSON.parse(sessionStorage.getItem('dofa_lf'))||{n:0,t:0}}catch(_){return{n:0,t:0}}};
$('#lform').addEventListener('submit',async e=>{e.preventDefault();const f=lf(),wait=f.t-Date.now();
  if(wait>0){$('#lerr').hidden=false;$('#lerr').textContent='Слишком много попыток. Подождите '+Math.ceil(wait/1000)+' с';return}
  const pw=$('#pw').value;let ok=false;try{ok=(await kdf(pw))===PH}catch(_){}
  try{if(ok){sessionStorage.removeItem('dofa_lf');sessionStorage.setItem('dofa_k',pw)}else{f.n++;f.t=f.n>=3?Date.now()+Math.min(30000*2**(f.n-3),15*60000):0;sessionStorage.setItem('dofa_lf',JSON.stringify(f))}}catch(_){}
  $('#pw').value='';
  if(ok)lock(false);
  else{$('#lerr').hidden=false;$('#lerr').textContent='Неверный пароль';$('#lform').classList.remove('shake');void $('#lform').offsetWidth;$('#lform').classList.add('shake')}});
$('#logout').addEventListener('click',()=>{try{sessionStorage.removeItem('dofa_k')}catch(_){}blank('Введите номер заказа','');$('#q').value='';lock(true)});
/* старые сохранённые данные прежней админки больше не нужны — убираем */
try{['dofa_admin_db','dofa_demo_meta','dofa_demo_status','dofa_view','dofa_plan','dofa_lf','dofa_orders'].forEach(k=>localStorage.removeItem(k));sessionStorage.removeItem('dofa_admin')}catch(_){}
lock(!authed());
