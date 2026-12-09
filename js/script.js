function fit(root=document){
  root.querySelectorAll('svg.pf').forEach(svg=>{
    const b0=svg.querySelector('.body');if(!b0)return;let b;try{b=b0.getBBox()}catch(e){return}
    if(!b.width)return;const w=b.width+36,h=b.height+44;
    svg.setAttribute('viewBox',`${(b.x-12).toFixed(1)} ${(b.y-12).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    svg.style.aspectRatio=`${w}/${h}`;svg.dataset.r=(w/h).toFixed(3);
  });
  sizeStage();
}
function sizeStage(){
  const row=$('#row'),fr=$('#frow'),w=(row.clientWidth||600)-8-6*row.children.length;let sum=0,fs=0;
  row.querySelectorAll('.lt svg,.lt img').forEach(v=>sum+=(+v.dataset.r||.8)+.01);
  row.querySelectorAll('.gap').forEach(()=>sum+=.28);
  /* сцена фиксированной высоты: буквы и фигурки вписываются в неё, блок наборов не прыгает */
  const SH=($('#stage').clientHeight||520)-70,hasF=fr.children.length>0;
  const lh=Math.max(40,Math.min(300,sum?w/sum:300,hasF?SH*.58:SH));
  fr.querySelectorAll('.ft svg,.ft img').forEach(v=>fs+=(+v.dataset.r||1)+.02);
  const fh=Math.max(50,Math.min(lh*.85,fs?w/fs:260,SH-lh-24));
  row.style.setProperty('--lh',Math.floor(lh)+'px');fr.style.setProperty('--fh',Math.floor(fh)+'px');
}
function newLetter(k){if(S.style)return styleLetter(k,[...S.text].length);if(S.custom)return{c:'white',f:'gloss',d:'none',pt:'цветочки'};const s=SETS[S.set],pick=(v,d)=>Array.isArray(v)?v[k%v.length]||d:v||d;return{c:s.c[k%s.c.length],f:pick(s.f,'gloss'),d:s.d[k%s.d.length],pt:pick(s.pt,'цветочки')||'цветочки',pc:pick(s.pc,undefined)||undefined}}
function syncLetters(){const chars=[...S.text];S.L=chars.map((ch,i)=>S.L[i]||newLetter(i));
  if(S.sel.k==='L'&&(S.sel.i>=chars.length||chars[S.sel.i]===' ')){const j=chars.findIndex(c=>c!==' ');S.sel=j>=0?{k:'L',i:j}:(S.F.length?{k:'F',i:0}:{k:'L',i:0})}}
/* «Свой вариант»: чистый лист — своё имя, каждую букву раскрашиваете сами */
/* ===== ИСТОРИЯ СТИЛЕЙ: кнопка «Назад» возвращает предыдущее оформление (набор, авто-стиль, свой вариант) ===== */
const HIST=[];
function snapStyle(){return JSON.stringify({text:S.text,L:S.L,F:S.F,set:S.set,custom:S.custom,style:S.style,dirty:S.dirty,typed:S.typed,bg:$('#panel').style.backgroundColor})}
function pushHist(){if(!S.ready)return;const sn=snapStyle();if(HIST[HIST.length-1]===sn)return;HIST.push(sn);if(HIST.length>30)HIST.shift();updBack()}
function updBack(){const b=$('#backBtn');if(b){b.disabled=!HIST.length;b.title=HIST.length?'Вернуть предыдущее оформление ('+HIST.length+')':'Пока нечего возвращать'}}
function goBack(){if(!HIST.length)return;const o=JSON.parse(HIST.pop());
  smoothSwap(()=>{
    /* имя оставляем то, что сейчас вписано; оформление букв берём из прошлого стиля по порядку */
    const chars=[...S.text],pL=o.L||[];
    if(chars.length&&o.text!==S.text){S.L=chars.map((_,i)=>({...(pL[i]||pL[pL.length-1]||{c:'pink',f:'gloss',d:'none'})}))}else{S.text=o.text;S.L=pL;$('#name').value=o.text?o.text[0]+o.text.slice(1).toLowerCase():''}
    S.F=o.F||[];S.set=o.set;S.custom=o.custom;S.style=o.style;S.dirty=o.dirty;S.typed=o.typed;
    if(o.bg)$('#panel').style.backgroundColor=o.bg;
    const j=[...S.text].findIndex(c=>c!==' ');S.sel=j>=0?{k:'L',i:j}:{k:'L',i:0};render()},['#row','#frow']);
  stageNote('↶ Вернули прошлый стиль'+(o.style?' «'+o.style.name+'»':o.custom?'':' «'+SETS[o.set].name+'»'));updBack()}
function startCustom(){pushHist();S.style=null;S.custom=true;S.text='';$('#name').value='';S.L=[];S.F=[];S.sel={k:'L',i:0};S.note='';
  $('#panel').style.backgroundColor='#e9edf3';render();const n=$('#name'),top=$('#panel').getBoundingClientRect().top+scrollY-76;scrollTo({top,behavior:'smooth'});setTimeout(()=>n.focus({preventScroll:true}),450);
  stageNote('Свой вариант — впишите имя')}
/* «Вернуть готовые наборы»: имя КИРА и набор «Кира» */
function resetExample(){pushHist();S.style=null;S.typed=false;S.dirty=false;const R=KIRA;S.custom=false;S.text='КИРА';$('#name').value='Кира';S.L=[];S.F=[{id:'heart',c:'pink',auto:true},{id:'crown',c:'beige',auto:true}];S.sel={k:'L',i:0};
  applySet(R);scrollTo({top:$('#panel').getBoundingClientRect().top+scrollY-76,behavior:'smooth'})}
function applySet(i,quiet){if(!quiet)pushHist();S.manual=false;S.style=null;S.custom=false;S.dirty=false;S.set=(i+SETS.length)%SETS.length;const s=SETS[S.set];
  if(s.word&&!S.typed){S.text=s.word;const n=$('#name');if(n)n.value=s.word[0]+s.word.slice(1).toLowerCase();S.sel={k:'L',i:0}}S.L=[...S.text].map((_,k)=>newLetter(k));S.F=S.F.map(f=>({...f,auto:true}));$('#panel').style.backgroundColor=s.bg;render();if(!quiet&&S.ready)stageNote('Набор «'+s.name+'»')}

/* ЦИФРЫ стоят в строке фигурок, но оформляются и стоят как буквы */
const isNum=f=>!!f&&typeof f.id==='string'&&f.id.startsWith('n:');
const numL=f=>({c:f.c,f:f.f||'gloss',d:f.d||'none',pt:f.pt||'',pc:f.pc});
function total(){
  const L=[...S.text].map((ch,i)=>ch===' '?null:S.L[i]).filter(Boolean).concat(S.F.filter(isNum).map(numL));
  const dec=L.filter(l=>l.d!=='none').length,plain=L.length-dec,figs=S.F.filter(f=>!isNum(f)).length;
  return{plain,dec,figs,n:L.length,sum:plain*PRICE.letter+dec*PRICE.decor+figs*PRICE.figure};
}
function itemName(f){return isNum(f)?'цифра '+f.id.slice(2):f.id.startsWith('x:')?f.id.slice(2):FIGS.find(x=>x.id===f.id).name}
const PCH=['горошек','цветочки','сердечки','звёздочки','на ваш вкус'];
/* какой вариант выбран: старые надписи («белый горошек» и т.п.) сводим к одному из пяти */
function ptLabel(pt){pt=(pt||'').trim().toLowerCase();if(!pt)return'';if(pt==='на ваш вкус')return pt;return{dots:'горошек',flowers:'цветочки',hearts:'сердечки',stars:'звёздочки'}[paintKind(pt)]||'на ваш вкус'}
function paintUI(cur,label,hint,fig){const on=ptLabel(cur.pt);
  const chips=`<div class="more ptch" role="radiogroup" aria-label="${label}">${(fig?['']:[]).concat(PCH).map(p=>`<button type="button" role="radio" aria-checked="${on===p}" data-pt="${p}">${p||'без росписи'}</button>`).join('')}</div>`;
  const colors=fig&&!on?'':on==='на ваш вкус'?'<p class="vkus">✨ Рисунок подберём сами — под цвет и стиль ваших букв</p>':`<span class="lab" style="margin-top:12px">Цвет рисунка</span><div class="sw sw-sm"><button type="button" class="pc-auto" data-pc="" aria-checked="${!cur.pc}" title="Цвет подберётся под букву">авто</button>${COLORS.map(c=>`<button type="button" role="radio" aria-checked="${cur.pc===c.id}" aria-label="${c.name}" title="${c.name}" data-pc="${c.id}" style="background-color:${c.hex}"></button>`).join('')}</div>${cur.pc?`<div class="cname">Цвет рисунка: ${col(cur.pc).name}</div>`:''}`;
  return`<div><span class="lab">${label}</span>${chips}${colors}${hint?`<p class="small">${hint}</p>`:''}</div>`}
/* массовые кнопки: цвет и роспись сразу на все буквы / цифры / фигурки */
function bulkGroup(){const sel=S.sel,cur=sel.k==='L'?S.L[sel.i]:S.F[sel.i];if(!cur)return null;
  if(sel.k==='L')return{k:'L',noun:'буквы',cur,list:S.L.filter((l,i)=>l&&[...S.text][i]!==' ')};
  if(isNum(cur))return{k:'N',noun:'цифры',cur,list:S.F.filter(isNum)};
  return{k:'F',noun:'фигурки',cur,list:S.F.filter(f=>!isNum(f))}}
function bulkUI(kind){const g=bulkGroup();if(!g||g.list.length<2)return'';const n=g.noun.replace(/ы$/,'')==='букв'?'буквы':g.noun;
  if(kind==='col')return`<div class="bulk bcol"><span class="blab">Цвет для всех ${g.k==='L'?'букв':g.k==='N'?'цифр':'фигурок'}</span><div class="brow"><button type="button" data-bulk="col"><i style="background:${col(g.cur.c).hex}"></i>Этот цвет на все ${n}</button><button type="button" data-bulk="colreset">Сбросить цвет у всех</button>${g.k==='L'?'':'<button type="button" data-bulk="colauto">Авто-цвет всем</button>'}</div></div>`;
  const has=g.k==='F'?!!(g.cur.pt||'').trim():g.cur.d==='paint',on=ptLabel(g.cur.pt);
  return`<div class="bulk bpt"><span class="blab">Рисунок для всех ${g.k==='L'?'букв':g.k==='N'?'цифр':'фигурок'}</span><div class="brow">${has?`<button type="button" data-bulk="pt">🖌 «${on}» на все ${n}</button>`:''}<button type="button" data-bulk="ptreset">Убрать роспись у всех</button></div></div>`}
function bulkDo(a){const g=bulkGroup();if(!g)return;pushHist();const c=g.cur;if(g.k==='L')freezeFigs();
  g.list.forEach(x=>{if(x===c&&a!=='colreset'&&a!=='colauto'&&a!=='ptreset')return;
    if(a==='col'){x.c=c.c;x.auto=false}
    else if(a==='colreset'){x.c='white';x.auto=false}
    else if(a==='colauto')x.auto=true
    else if(a==='pt'){x.pt=c.pt;x.pc=c.pc;if(g.k!=='F')x.d='paint'}
    else if(a==='ptreset'){if(g.k==='F'){x.pt='';x.pc=undefined}else if(x.d==='paint')x.d='none'}});
  S.dirty=true;render();stageNote({col:'Цвет — на все '+g.noun,colreset:'Цвет сброшен у всех: '+g.noun.replace('буквы','букв').replace('цифры','цифр').replace('фигурки','фигурок'),colauto:'Авто-цвет: '+g.noun,pt:'Рисунок — на все '+g.noun,ptreset:'Роспись убрана у всех'}[a])}
/* быстрая перерисовка: меняем в DOM только то, что реально изменилось (картинки букв не пересоздаются без нужды) */
function setH(el,h){if(el&&el._h!==h){el._h=h;el._a=null;el.innerHTML=h}}
/* HS('#id').innerHTML=… — то же присваивание, но DOM трогаем только при изменении */
const HS=sel=>({set innerHTML(h){setH($(sel),h)}});
function setList(el,arr,empty){if(!el)return;el.querySelectorAll(':scope>.caret').forEach(c=>c.remove());
  if(!arr.length){setH(el,empty||'');return}
  const prev=el._a;
  if(!prev||prev.length!==arr.length||el.children.length!==arr.length){el.innerHTML=arr.join('');el._a=arr;el._h=null;return}
  for(let i=0;i<arr.length;i++)if(prev[i]!==arr[i]){const t=document.createElement('template');t.innerHTML=arr[i];el.children[i].replaceWith(t.content)}
  el._a=arr}
function render(){
  autoFigs();
  const chars=[...S.text],sel=S.sel;
  const hA=chars.map((ch,i)=>ch===' '?'<span class="gap"></span>':`<span class="fw"><button type="button" class="it lt${sel.k==='L'&&sel.i===i?' on':''}" data-k="L" data-i="${i}" style="--d:${(i*.23).toFixed(2)}s" aria-label="Буква ${esc(ch)}">${letterSVG(ch,S.L[i],'L'+i)}</button>${S.picked&&sel.k==='L'&&sel.i===i?`<button type="button" class="del" data-dell="${i}" aria-label="Убрать букву" title="Убрать букву">×</button>`:''}</span>`);
  const DEL=i=>`<button type="button" class="del" data-del="${i}" aria-label="Убрать фигурку" title="Убрать">×</button>`;
  const fA=S.F.map((f,i)=>f.id.startsWith('x:')?'':isNum(f)?`<span class="fw"><button type="button" class="it ft nm${sel.k==='F'&&sel.i===i?' on':''}" data-k="F" data-i="${i}" style="--d:${(i*.31+.4).toFixed(2)}s" aria-label="Цифра ${f.id.slice(2)}">${letterSVG(f.id.slice(2),numL(f),'N'+i)}</button>${sel.k==='F'&&sel.i===i?DEL(i):''}</span>`:`<span class="fw"><button type="button" class="it ft${sel.k==='F'&&sel.i===i?' on':''}" data-k="F" data-i="${i}" style="--d:${(i*.31+.4).toFixed(2)}s" aria-label="Фигурка ${itemName(f)}">${figSVG(f.id,f.c,'F'+i,(v=>Array.isArray(v)?v[0]:v)(SETS[S.set].f)||'gloss',f.pt||'',f.pc)}</button>${sel.k==='F'&&sel.i===i?DEL(i):''}</span>`);
  setList($('#row'),hA,'<p class="empty">Нажмите сюда и впишите имя</p>');
  setList($('#frow'),fA.filter(Boolean));$('#frow').classList.toggle('numzone',!!S.text.trim());
  HS('#chips').innerHTML=S.F.map((f,i)=>f.id.startsWith('x:')?`<span class="fw"><button type="button" class="chip${sel.k==='F'&&sel.i===i?' on':''}" data-k="F" data-i="${i}"><i style="background:${col(f.c).hex}"></i>${esc(itemName(f))}</button>${DEL(i)}</span>`:'').join('');
  const cur=sel.k==='L'?S.L[sel.i]:S.F[sel.i];
  const curName=sel.k==='L'?`Буква «${esc(chars[sel.i]||'')}»`:isNum(cur)?`Цифра «${cur.id.slice(2)}»`:cur?`Фигурка: ${esc(itemName(cur))}`:'Ничего не выбрано';
  HS('#selhd').innerHTML=cur?curName:'Выберите букву или фигурку';
  const isF=sel.k==='F'&&!!cur;
  HS('#colors').innerHTML=(isF&&!isNum(cur)?`<button type="button" class="c-auto" data-c="" aria-checked="${!!cur.auto}" title="Цвет подбирается под буквы">авто</button>`:'')+COLORS.map(c=>`<button type="button" role="radio" aria-checked="${!!cur&&!(isF&&cur.auto)&&cur.c===c.id}" aria-label="${c.name}" data-c="${c.id}" style="background-color:${c.hex}"></button>`).join('');
  $('#cname').textContent=cur?(isF&&cur.auto?'Цвет: авто, под буквы — '+col(cur.c).name:'Цвет: '+col(cur.c).name):'';
  HS('#colLab').innerHTML=isNum(cur)?'Цвет цифры <button type="button" class="autobtn autofig" id="autoNum" title="Подберём цвет всех цифр под буквы"><i>✦</i>Авто</button>':isF?'Цвет фигурки':'Цвет';
  if(cur&&(sel.k==='L'||isNum(cur))){
    if(isNum(cur)){cur.f=cur.f||'gloss';cur.d=cur.d||'none'}
    const hex=col(cur.c).hex;
    HS('#opts').innerHTML=bulkUI('col')+`<div><span class="lab">Отделка</span><div class="seg" data-g="f">${FIN.map(f=>`<button type="button" role="radio" aria-checked="${cur.f===f.id}" data-v="${f.id}">${f.name}</button>`).join('')}</div></div>
    <div><span class="lab">Декор</span><div class="seg" data-g="d">${DEC.map(d=>{const t=decorTile(d.id,cur.c,ptLabel(cur.pt)==='на ваш вкус'?'цветочки':cur.pt,cur.pc);return`<button type="button" role="radio" aria-checked="${cur.d===d.id}" data-v="${d.id}"><svg viewBox="0 0 40 40"><defs>${t?`<pattern id="mini${d.id}" width="${t.w}" height="${t.w}" patternUnits="userSpaceOnUse" patternTransform="scale(.8)">${t.m}</pattern>`:''}</defs><rect width="40" height="40" fill="${hex}"/>${t?`<rect width="40" height="40" fill="url(#mini${d.id})"/>`:''}</svg>${d.name}</button>`}).join('')}</div>
    <p class="small">Без декора — ${fmt(PRICE.letter)} за ${isNum(cur)?'цифру':'букву'}, со стразами, блёстками или росписью — ${fmt(PRICE.decor)}.</p></div>
    ${cur.d==='paint'?paintUI(cur,'Рисунок','')+bulkUI('pt'):S.L.some(l=>l&&l.d==='paint')||S.F.some(f=>isNum(f)&&f.d==='paint')?bulkUI('pt'):''}
    ${isNum(cur)?`<button type="button" class="link" id="likeL">Оформить как буквы</button><button type="button" class="pill light rmbtn" id="rm">× Убрать эту цифру</button>`:`<button type="button" class="link" id="all">Сделать все буквы такими же</button>`}`;
  }else if(cur){
    HS('#opts').innerHTML=bulkUI('col')+paintUI(cur,'Роспись на фигурке (по желанию)','Цену росписи фигурки уточним в директ.',true)+bulkUI('pt')+`<button type="button" class="pill light rmbtn" id="rm">× Убрать эту фигурку</button>`;
  }else HS('#opts').innerHTML='';
  HS('#icons').innerHTML=FIGS.map(f=>`<button type="button" data-add="${f.id}" aria-label="Добавить: ${f.name}" title="${f.name}"><svg viewBox="-8 -8 116 116">${f.d.split(/(?=M)/).map(sp=>`<path d="${sp}" fill="${col(FIGDEF[f.id]).hex}" stroke="${col(FIGDEF[f.id]).hex}" stroke-width="6" stroke-linejoin="round"/>`).join('')}${f.holes?`<path d="${f.holes}" fill="#fff"/>`:''}</svg></button>`).join('');
  HS('#more').innerHTML=EXTRA.map(n=>`<button type="button" data-add="x:${esc(n)}">+ ${esc(n)}</button>`).join('');
  $('#setname').innerHTML='Выбрано: <b>'+esc(S.style?'Авто-стиль «'+S.style.name+'»':S.custom?'Свой вариант':SETS[S.set].name)+'</b>';
  HS('#dots').innerHTML=SETS.map((_,i)=>`<i class="${i===S.set?'on':''}"></i>`).join('');
  {const sl=$('#setlist'),keep=sl.scrollLeft,old=sl._h;HS('#setlist').innerHTML=SETS.map((st,i)=>`<button type="button" class="setchip${!S.custom&&!S.style&&i===S.set?' on':''}" data-set="${i}" style="--sc:${st.bg}">${esc(st.name)}</button>`).join('');
    sl.scrollLeft=keep;const on=sl.querySelector('.setchip.on');
    if(on&&old!==sl._h){const L=on.offsetLeft-sl.offsetLeft,target=L-(sl.clientWidth-on.offsetWidth)/2;requestAnimationFrame(()=>sl.scrollTo({left:Math.max(0,target),behavior:'smooth'}))}}
  /* полоска «Что меняем»: все буквы и фигурки */
  HS('#items').innerHTML=chars.map((ch,i)=>ch===' '?'':`<button type="button" class="itm${sel.k==='L'&&sel.i===i?' on':''}" data-k="L" data-i="${i}"><i style="background:${col(S.L[i].c).hex}"></i>${esc(ch)}</button>`).join('')
    +S.F.map((f,i)=>`<button type="button" class="itm fig${isNum(f)?' num':''}${sel.k==='F'&&sel.i===i?' on':''}" data-k="F" data-i="${i}"><i style="background:${col(f.c).hex}"></i>${isNum(f)?f.id.slice(2):esc(itemName(f))}</button>`).join('');
  const T=total();
  HS('#sum').innerHTML=(T.plain?`<div><span>${T.plain} ${pl(T.plain,'буква','буквы','букв')} × ${fmt(PRICE.letter)}</span><span>${fmt(T.plain*PRICE.letter)}</span></div>`:'')
    +(T.dec?`<div><span>${T.dec} с декором × ${fmt(PRICE.decor)}</span><span>${fmt(T.dec*PRICE.decor)}</span></div>`:'')
    +(T.figs?`<div><span>${T.figs} ${pl(T.figs,'фигурка','фигурки','фигурок')} × ${fmt(PRICE.figure)}</span><span>${fmt(T.figs*PRICE.figure)}</span></div>`:'')
    +`<div class="tot"><span>Итого</span><b>${fmt(T.sum)}</b></div>`;
  $('#ownBtn').classList.toggle('on',!!S.custom&&!S.style);$('#autoBtn').classList.toggle('on',!!S.style);
  autoBg();
  $('#resetBtn').hidden=!(S.style||S.custom||S.typed||S.dirty||!S.text.trim());
  updWa();fit($('#stage'));placeCaret();placeNumCaret();
}
function pl(n,a,b,c){const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c}
function order(){
  /* Сообщение для WhatsApp и Instagram: коротко, аккуратно, у каждой позиции цена */
  const chars=[...S.text],T=total(),cap=t=>t[0].toUpperCase()+t.slice(1);
  const fin=L=>L.f==='matte'?'мат':'глянец';
  const dec=L=>L.d==='none'?'':', '+DEC.find(d=>d.id===L.d).name.toLowerCase()+(L.d==='paint'&&(L.pt||'').trim()?' ('+L.pt.trim()+(L.pc?', цвет рисунка — '+col(L.pc).name:'')+')':'');
  const letters=chars.map((ch,i)=>{if(ch===' ')return null;const L=S.L[i];
    return `${ch} — ${col(L.c).name}, ${fin(L)}${dec(L)} — ${fmt(L.d==='none'?PRICE.letter:PRICE.decor)}`}).filter(Boolean);
  const nums=S.F.filter(isNum).map(f=>{const L=numL(f);return `${f.id.slice(2)} — ${col(L.c).name}, ${fin(L)}${dec(L)} — ${fmt(L.d==='none'?PRICE.letter:PRICE.decor)}`});
  const figs=S.F.filter(f=>!isNum(f)).map(f=>`${cap(itemName(f))} — ${col(f.c).name}${(f.pt||'').trim()?', роспись: '+f.pt.trim()+(f.pc?' ('+col(f.pc).name+')':''):''} — ${fmt(PRICE.figure)}${(f.pt||'').trim()?' + роспись (цену уточним)':''}`);
  return[
    'Здравствуйте! Хочу заказать буквы Dofa Mini.','',
    `Имя: ${S.text.trim()||'—'}`,'Высота: 8 см','',
    letters.length?'Буквы':null,...letters,
    nums.length?'':null,nums.length?'Цифры':null,...nums,
    figs.length?'':null,figs.length?'Фигурки':null,...figs,'',
    `Итого: ${fmt(T.sum)}`,'',
    S.help?'Не можем определиться — подберите, пожалуйста, цвета и узоры на ваш вкус.':null,
    S.note.trim()?`Пожелания: ${S.note.trim()}`:null,
    `Код заказа: ${code}`
  ].filter(x=>x!==null).join('\n').replace(/\n{3,}/g,'\n\n');
}
/* Сохранение заказа. Сейчас — в этом браузере (для демо админ-панели);
   после хостинга тот же объект уйдёт на сервер (CONFIG.ordersUrl), с очередью повторной отправки */
function orderData(channel){const chars=[...S.text],T=total();
  return{code,date:new Date().toISOString(),channel,status:'Не подтверждён',name:S.text.trim(),total:T.sum,note:S.note.trim(),help:!!S.help,text:order(),
    state:{text:S.text,L:S.L.map(l=>({c:l.c,f:l.f,d:l.d,pt:l.pt||'',pc:l.pc||''})),F:S.F.map(f=>isNum(f)?{id:f.id,c:f.c,f:f.f||'gloss',d:f.d||'none',pt:f.pt||'',pc:f.pc||''}:{id:f.id,c:f.c,pt:f.pt||'',pc:f.pc||''}),
      ff:(v=>Array.isArray(v)?v[0]:v)(SETS[S.set].f)||'gloss',bg:getComputedStyle($('#panel')).backgroundColor}}}
/* заказ уходит в Google Таблицу (если подключена) — мастер потом находит его по номеру. В браузере клиента ничего не хранится. */
function saveOrder(channel){if(!CONFIG.sheetUrl)return;try{const d=orderData(channel),st=d.state,chars=[...st.text];
  const ln=(c,f,dec,pt,pc)=>`${col(c)?.name||c}, ${f==='matte'?'матовое':'глянец'}${dec==='none'?'':', '+(DEC.find(x=>x.id===dec)?.name||dec)+(dec==='paint'?' «'+(pt||'на ваш вкус')+'»'+(pc&&col(pc)?' ('+col(pc).name+')':''):'')}`;
  const letterLines=chars.map((ch,i)=>ch===' '?null:ch+' — '+ln(st.L[i].c,st.L[i].f,st.L[i].d,st.L[i].pt,st.L[i].pc)).filter(Boolean);
  const figureLines=st.F.map(f=>f.id.startsWith('n:')?'цифра '+f.id.slice(2)+' — '+ln(f.c,f.f,f.d,f.pt,f.pc):(FIGS.find(x=>x.id===f.id)?.name||f.id)+' — '+(col(f.c)?.name||f.c)+((f.pt||'').trim()?', роспись «'+f.pt+'»':''));
  const body=JSON.stringify({...d,token:CONFIG.sheetToken,letters:letterLines.length,figures:st.F.length,letterLines,figureLines});
  fetch(CONFIG.sheetUrl,{method:'POST',mode:'no-cors',keepalive:true,headers:{'Content-Type':'text/plain;charset=utf-8'},body}).catch(()=>{})}catch(_){}}
function updWa(){$('#toWa').href=`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(order())}`}
/* маленькая плашка прямо на картинке с буквами — ничего не закрывает */
function stageNote(m){const st=$('#stage');if(!st)return;let n=$('#snote');if(!n){n=document.createElement('div');n.id='snote';n.className='snote';n.setAttribute('role','status');st.appendChild(n)}
  n.textContent=m;n.classList.remove('show');void n.offsetWidth;n.classList.add('show');clearTimeout(stageNote.h);stageNote.h=setTimeout(()=>n.classList.remove('show'),2600)}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),4200)}
async function copyOrder(){try{await navigator.clipboard.writeText(order());toast('Заказ скопирован — вставьте его в директ')}catch(e){$('#modalText').value=order();$('#modal').classList.add('show')}}

function deco(){
  const sp=(x,y,z,c,o)=>`<svg style="left:${x}%;top:${y}%;width:${z}px;height:${z}px;opacity:${o}" viewBox="-10 -10 20 20"><path d="M0-10C1.5-1.5 1.5-1.5 10 0 1.5 1.5 1.5 1.5 0 10-1.5 1.5-1.5 1.5-10 0-1.5-1.5-1.5-1.5 0-10Z" fill="${c}"/></svg>`;
  const ht=(x,y,z,c,o)=>`<svg style="left:${x}%;top:${y}%;width:${z}px;height:${z}px;opacity:${o}" viewBox="-10 -10 20 20"><path d="M0 8C-7 3-9-1-9-4c0-3 2-5 5-5 2 0 3 1 4 3 1-2 2-3 4-3 3 0 5 2 5 5 0 3-2 7-9 12Z" fill="${c}"/></svg>`;
  $('#deco').innerHTML=sp(62,6,30,'#fff',.95)+sp(90,30,18,'#fff',.85)+sp(4,46,16,'#fff',.8)+sp(30,88,22,'#fff',.9)+sp(52,92,12,'#fff',.8)+ht(80,4,22,'#fff',.7)+ht(16,70,16,'#fff',.6)+sp(96,62,24,'#ffcf2e',.95)+sp(44,2,14,'#ffcf2e',.9);
}
function prices(){
  const P=[
    {t:'Матовые',p:'1 буква',v:PRICE.letter,bg:'#e4f2d9',svg:letterArt('А',{uid:'pa',hex:'#9cc79a',cid:'x',fin:'matte',dec:'none'})},
    {t:'Глянцевые',p:'1 буква',v:PRICE.letter,bg:'#ffe1ec',svg:letterArt('М',{uid:'pm',hex:col('pink').hex,cid:'pink',fin:'gloss',dec:'none'})},
    {t:'Стразы, блёстки, роспись',p:'1 буква',v:PRICE.decor,bg:'#fff4cf',svg:letterArt('К',{uid:'pk',hex:col('vanilla').hex,cid:'vanilla',fin:'gloss',dec:'paint',pt:'цветочки'})},
    {t:'Цифры',p:'1 цифра',v:PRICE.letter,bg:'#efe4fb',svg:letterArt('5',{uid:'pn',hex:col('purple').hex,cid:'purple',fin:'gloss',dec:'none'})},
    {t:'Фигурки',p:'1 фигурка',v:PRICE.figure,bg:'#dcf0fd',svg:figSVG('dino','lime','pd')}];
  $('#prices').innerHTML=P.map((x,i)=>`<div class="pc"><div class="pic" data-pk="${i}" style="background-color:${x.bg}">${x.svg}</div><h3>${x.t}</h3><div class="pr"><span>${x.p}</span><b>${fmt(x.v)}</b></div></div>`).join('');
}
function ribbon(){const s='<span>Высота 8 см</span><em>✦</em><span>Готовы за 1–3 дня</span><em>✦</em><span>18 цветов</span><em>✦</em><span>Стразы, блёстки, роспись</span><em>✦</em><span>Отправка по Казахстану</span><em>✦</em>';$('#track').innerHTML=s+s+s+s}

/* цифры в имени не пишем — для них отдельный шаг «Цифры» */
function noDigits(inp){if(!/\d/.test(inp.value))return;const p=inp.selectionStart,before=inp.value.slice(0,p).replace(/\d/g,'').length;
  inp.value=inp.value.replace(/\d/g,'');try{inp.setSelectionRange(before,before)}catch(_){}digitHint()}
/* казахские буквы пока не делаем — убираем их из ввода и мягко подсказываем */
const KAZ=/[ӘҒҚҢӨҰҮҺІәғқңөұүһі]/g;
function noKaz(inp){if(!KAZ.test(inp.value))return;KAZ.lastIndex=0;const p=inp.selectionStart,before=inp.value.slice(0,p).replace(KAZ,'').length;
  inp.value=inp.value.replace(KAZ,'');try{inp.setSelectionRange(before,before)}catch(_){}clearTimeout(noKaz.t);noKaz.t=setTimeout(()=>stageNote('Казахские буквы пока не делаем'),50)}
function digitHint(){clearTimeout(digitHint.t);digitHint.t=setTimeout(()=>{stageNote('Цифры добавляются в шаге 4 «Цифры»');const n=$('#nums');if(n){n.classList.remove('hint');void n.offsetWidth;n.classList.add('hint')}},50)}
$('#name').addEventListener('input',e=>{noDigits(e.target);noKaz(e.target);S.typed=!!e.target.value.trim();S.text=e.target.value.toUpperCase().replace(/[^A-ZА-ЯЁ& ]/g,'').replace(/ {2,}/g,' ').slice(0,CONFIG.maxLetters);syncLetters();render()});
function delFig(i){const wasNum=isNum(S.F[i]);S.F.splice(i,1);S.sel=S.F.length?{k:'F',i:Math.max(0,Math.min(i,S.F.length-1))}:{k:'L',i:0};syncLetters();render();toast(wasNum?'Цифра убрана':'Фигурка убрана')}
$('#stage').addEventListener('click',e=>{const xl=e.target.closest('[data-dell]');if(xl){delLetter(+xl.dataset.dell);return}
  const x=e.target.closest('[data-del]');if(x){delFig(+x.dataset.del);return}
  if(e.target.closest('[data-nadd]')){editNums(S.F.filter(isNum).length);return}
  const b=e.target.closest('[data-k]');
  if(b){S.picked=true;S.sel={k:b.dataset.k,i:+b.dataset.i};if(b.dataset.k==='L')editAt(+b.dataset.i+1);else if(isNum(S.F[+b.dataset.i]))editNums(+b.dataset.i+1);else editNums(S.F.filter(isNum).length);return}
  if(e.target.closest('#frow')){editNums(S.F.filter(isNum).length);return}
  {const r=$('#row').getBoundingClientRect();if(e.target.closest('#stage')&&e.clientY>r.bottom&&S.text.trim()){editNums(S.F.filter(isNum).length);return}}
  if(e.target.closest('#row')||e.target.closest('.empty')||e.target===$('#stage'))editAt([...S.text].length)});
/* ввод имени прямо на сцене: нажали на букву — курсор встаёт после неё, можно стирать и дописывать */
const SI=$('#stageIn');
function editAt(pos){SI.value=S.text;render();SI.focus({preventScroll:true});try{SI.setSelectionRange(pos,pos)}catch(_){}placeCaret()}
function placeCaret(){const row=$('#row');row.querySelectorAll('.caret').forEach(c=>c.remove());row.classList.toggle('editing',document.activeElement===SI);
  if(document.activeElement!==SI){const em=row.querySelector('.empty');if(em)em.textContent='Нажмите сюда и впишите имя';return}const n=[...S.text].length,pos=Math.min(SI.selectionStart??n,n),c=document.createElement('i');c.className='caret';c.setAttribute('aria-hidden','true');
  if(!n){const em=row.querySelector('.empty');if(em)em.textContent='Печатайте имя…';row.appendChild(c);return}
  const kids=[...row.children].filter(k=>!k.classList.contains('caret'));kids[pos]?row.insertBefore(c,kids[pos]):row.appendChild(c)}
SI.addEventListener('input',()=>{const raw=SI.value,pos=SI.selectionStart;
  if(/\d/.test(raw))digitHint();if(/[ӘҒҚҢӨҰҮҺІәғқңөұүһі]/.test(raw))stageNote('Казахские буквы пока не делаем');
  const t=raw.toUpperCase().replace(/[^A-ZА-ЯЁ& ]/g,'').replace(/ {2,}/g,' ').slice(0,CONFIG.maxLetters);
  const old=[...S.text],nw=[...t];
  /* сохраняем оформление букв: при вставке/удалении сдвигаем настройки вместе с буквами */
  let a=0;while(a<old.length&&a<nw.length&&old[a]===nw[a])a++;let b=0;while(b<old.length-a&&b<nw.length-a&&old[old.length-1-b]===nw[nw.length-1-b])b++;
  const L=S.L.slice(0,a);for(let i=a;i<nw.length-b;i++)L.push(newLetter(i));S.L=L.concat(S.L.slice(old.length-b));
  S.text=t;SI.value=t;const p=Math.min(pos,nw.length);try{SI.setSelectionRange(p,p)}catch(_){}
  S.typed=!!t.trim();const nm=$('#name');nm.value=t?t[0]+t.slice(1).toLowerCase():'';
  if(a<nw.length-b&&nw[a]!==' ')S.sel={k:'L',i:a};syncLetters();render()});
['keyup','click','select'].forEach(ev=>SI.addEventListener(ev,placeCaret));
document.addEventListener('selectionchange',()=>{if(document.activeElement===SI)placeCaret()});
SI.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();SI.blur()}});
SI.addEventListener('blur',()=>setTimeout(placeCaret,0));
/* клиент сам красит буквы — фигурки и цифры больше не перекрашиваются следом, остаются своего цвета */
/* цвет новой цифры: если клиент красит сам — как у соседней цифры и без автоподстройки */
function numCol(){return{c:'white',auto:false}} /* новая цифра — белая, как новая буква в «Своём варианте»; красится отдельно */
function freezeFigs(){S.manual=true;S.F.forEach(f=>{if(f.auto)f.auto=false})}
$('#colors').addEventListener('click',e=>{const b=e.target.closest('[data-c]');const cur=S.sel.k==='L'?S.L[S.sel.i]:S.F[S.sel.i];if(!b||!cur)return;if(S.sel.k==='L')freezeFigs();
  if(S.sel.k==='F'){if(b.dataset.c===''){cur.auto=true}else{cur.auto=false;cur.c=b.dataset.c}}else cur.c=b.dataset.c;render()});
$('#opts').addEventListener('click',e=>{
  const bk=e.target.closest('[data-bulk]');if(bk){bulkDo(bk.dataset.bulk);return}
  const pb=e.target.closest('[data-pt]');const cur=S.sel.k==='L'?S.L[S.sel.i]:S.F[S.sel.i];
  const pcb=e.target.closest('[data-pc]');if(pcb&&cur){cur.pc=pcb.dataset.pc||undefined;render();return}
  if(pb&&cur){cur.pt=pb.dataset.pt;render();return} /* вариант заменяет то, что было написано */
  const b=e.target.closest('[data-v]');const L=S.sel.k==='L'?S.L[S.sel.i]:(isNum(S.F[S.sel.i])?S.F[S.sel.i]:null);
  if(b&&L){L[b.parentElement.dataset.g]=b.dataset.v;render();return}
  if(e.target.id==='likeL'&&L){const f0=S.L.find((l,i)=>l&&[...S.text][i]!==' ');if(f0){L.f=f0.f;L.d=f0.d;L.pt=f0.pt;L.pc=f0.pc;L.auto=true}render();return}
  if(e.target.id==='all'&&L&&S.sel.k==='L'){freezeFigs();S.L=S.L.map(()=>({...L}));render();toast('Все буквы теперь одинаковые')}
  if(e.target.closest('#rm')&&S.sel.k==='F')delFig(S.sel.i)
});
/* цвет новой фигурки — под буквы: берём цвета букв по очереди, чтобы фигурки не повторяли друг друга */
/* фон под буквы: когда клиент меняет цвета или собирает своё — фон берёт самый частый цвет букв и делает из него нежный оттенок */
function autoBg(){const panel=$('#panel');if(!panel)return;
  if(S.style&&S.style.bg){panel.style.backgroundColor=S.style.bg;return}
  if(!S.custom&&!S.dirty){panel.style.backgroundColor=SETS[S.set].bg;return}
  const cnt={};[...S.text].forEach((ch,i)=>{if(ch!==' '&&S.L[i])cnt[S.L[i].c]=(cnt[S.L[i].c]||0)+1});
  const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  if(!top){if(S.custom)panel.style.backgroundColor='#e9edf3';return} /* имя стёрли: в «Своём варианте» фон сбрасываем, у набора и авто-стиля — оставляем */
  if(top==='white'){panel.style.backgroundColor='#e9edf3';return}
  const n=parseInt(col(top).hex.slice(1),16),m=v=>Math.round(v+(255-v)*.72);
  panel.style.backgroundColor=`rgb(${m(n>>16)},${m(n>>8&255)},${m(n&255)})`}
/* фигурки с «авто» берут цвета букв по очереди и меняются вместе с буквами */
function letterColors(){const cs=[];[...S.text].forEach((ch,i)=>{if(ch!==' '&&S.L[i]&&!cs.includes(S.L[i].c))cs.push(S.L[i].c)});return cs}
/* «родные» цвета фигурок: лучший первым (облачко — белое/голубое, динозавр — зелёный, тыква — оранжевая…) */
const FIGPREF={heart:['red','fuchsia','pink','berry'],flower:['yellow','pink','fuchsia','purple','orange','white','berry'],crown:['yellow','gold','beige','pink','fuchsia','vanilla','berry'],
 bow:['pink','fuchsia','red','sky','purple','berry'],butterfly:['purple','pink','sky','yellow','blue','fuchsia','berry','gold'],cloud:['white','sky','vanilla'],
 rocket:['red','white','blue','navy','orange','berry'],dino:['green','lime','olive','gold'],boat:['blue','navy','red','yellow','white','cocoa'],car:['red','blue','yellow','orange','lime','berry','cocoa','gold'],
 bus:['yellow','orange','red','blue','gold'],bike:['red','blue','lime','orange','berry','gold'],heli:['blue','red','yellow','orange','gold','berry'],plane:['white','sky','blue','red','berry'],
 pickup:['red','olive','blue','orange','cocoa'],sail:['white','blue','navy','red','cocoa'],whale:['blue','navy','sky','berry'],pumpkin:['orange','yellow','gold'],
 castle:['pink','purple','beige','white','vanilla','berry'],golf:['white','green','lime','gold']};
function hexRGB(h){const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]}
function cdist(a,b){const x=hexRGB(col(a).hex),y=hexRGB(col(b).hex),r=(x[0]+y[0])/2;return Math.sqrt((2+r/256)*(x[0]-y[0])**2+4*(x[1]-y[1])**2+(2+(255-r)/256)*(x[2]-y[2])**2)}
/* насколько цвет подходит фигурке: 0 — идеально; дальше — по близости к её «родным» цветам */
function figFit(id,c){const pr=FIGPREF[id];if(!pr)return 5;const i=pr.indexOf(c);if(i>=0)return i;return 6+Math.min(...pr.map(p=>cdist(c,p)))/60}
/* каждой фигурке — тот цвет букв, который ей подходит больше всего; разные фигурки по возможности разного цвета */
function autoFigs(){const cs=letterColors();if(!cs.length)return;const used=S.F.filter(f=>!f.auto).map(f=>f.c);
  S.F.forEach(f=>{if(!f.auto)return;const id=f.id.startsWith('x:')?null:f.id;
    let best=cs[0],bs=1e9;cs.forEach(c=>{const sc=(id?figFit(id,c):0)+(used.includes(c)?1.6:0);if(sc<bs){bs=sc;best=c}});
    f.c=best;used.push(best)})}
function figColor(){const cs=[];[...S.text].forEach((ch,i)=>{if(ch!==' '&&S.L[i]&&!cs.includes(S.L[i].c))cs.push(S.L[i].c)});
  if(!cs.length)return 'pink';const used=S.F.map(f=>f.c),free=cs.filter(c=>!used.includes(c));return free.length?free[0]:cs[S.F.length%cs.length]}
document.querySelector('.picker').addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;
  if(S.F.filter(f=>!isNum(f)).length>=CONFIG.maxFigures){toast(`Можно добавить до ${CONFIG.maxFigures} фигурок — больше обсудим в директ`);return}
  const id=b.dataset.add,s=SETS[S.set];S.F.push({id,c:'white',auto:false}); /* новая фигурка — белая, клиент красит сам (или кнопка «Авто») */S.sel={k:'F',i:S.F.length-1};render()});
$('#help').addEventListener('change',e=>{S.help=e.target.checked;updWa()});
$('#note').addEventListener('input',e=>{S.note=e.target.value;updWa()});
$('#prev').addEventListener('click',()=>applySet(S.set-1));
$('#setlist').addEventListener('click',e=>{if(e.target.closest('[data-own]')){startCustom();return}const b=e.target.closest('[data-set]');if(b)applySet(+b.dataset.set)});
$('#ownBtn').addEventListener('click',startCustom);
/* ===== АВТО-СТИЛЬ: подобранные палитры, которые хорошо смотрятся вместе ===== */
const PAL=[
 {n:'Клубничный зефир',fg:'heart,bow,crown,flower',c:['pink','white','fuchsia'],bg:'#f8dbe6'},
 {n:'Мятная свежесть',fg:'cloud,butterfly,flower,bike',c:['sky','white','lime'],bg:'#dff3e9'},
 {n:'Морской бриз',fg:'whale,sail,boat,cloud',c:['navy','sky','white'],bg:'#cfe6f7'},
 {n:'Лимонад',fg:'cloud,heart,butterfly,bike',c:['yellow','white','sky'],bg:'#fff1b8'},
 {n:'Персик',fg:'flower,heart,bow,butterfly',c:['orange','pink','vanilla'],bg:'#ffe1cf'},
 {n:'Лаванда',fg:'butterfly,crown,flower,castle',c:['purple','pink','white'],bg:'#e6dcf8'},
 {n:'Сафари',fg:'dino,pickup,car,heli',c:['olive','beige','orange','cocoa'],bg:'#ece3d0'},
 {n:'Лесная поляна',fg:'dino,flower,butterfly,bike',c:['green','lime','beige'],bg:'#dcefd7'},
 {n:'Карамель',fg:'heart,bow,pumpkin,cloud',c:['beige','vanilla','orange','cocoa'],bg:'#f3e7d3'},
 {n:'Ягодный микс',fg:'heart,crown,bow,butterfly',c:['fuchsia','purple','pink','berry'],bg:'#f4d3e6'},
 {n:'Леденец',fg:'heart,bow,car,bus',c:['red','white'],bg:'#fbe0e0'},
 {n:'Космос',fg:'rocket,plane,cloud,heli',c:['navy','purple','yellow'],bg:'#d9dcf3'},
 {n:'Тропики',fg:'butterfly,flower,sail,whale',c:['orange','lime','fuchsia','yellow'],bg:'#fff0c9'},
 {n:'Сладкая вата',fg:'cloud,heart,bow,castle',c:['pink','sky','white','vanilla'],bg:'#f1e6f5'},
 {n:'Подсолнух',fg:'flower,butterfly,bike,bus',c:['yellow','green','orange'],bg:'#fbf0c6'},
 {n:'Радуга',fg:'cloud,heart,rocket,butterfly',c:['red','orange','yellow','lime','sky','blue','purple'],bg:'#ece6fb',keep:1},
 {n:'Пастель',fg:'cloud,heart,bow,flower',c:['vanilla','pink','sky','beige'],bg:'#f4efe6'},
 {n:'Чемпион',fg:'car,golf,rocket,plane',c:['blue','red','white'],bg:'#dbe7f6'},
 {n:'Принцесса',fg:'crown,castle,heart,bow',c:['pink','purple','white'],bg:'#f5ddeb'},
 {n:'Супергерой',fg:'rocket,car,heli,plane',c:['red','blue','yellow'],bg:'#e0e8f6'},
 {n:'Бохо',fg:'flower,butterfly,heart,pumpkin',c:['beige','olive','orange','white'],bg:'#efe7da'},
 {n:'Минимал',fg:'heart,cloud,crown',c:['white','beige'],bg:'#ece8e1'},
 {n:'Небо',fg:'plane,cloud,heli,rocket',c:['sky','blue','white'],bg:'#dceefa'},
 {n:'Арбуз',fg:'heart,flower,car,bike',c:['red','green','lime'],bg:'#e9f4df'},
 {n:'Коралл',fg:'flower,heart,bow,whale',c:['orange','pink','white'],bg:'#ffe4dc'},
 {n:'Закат',fg:'sail,plane,car,rocket',c:['red','orange','yellow'],bg:'#ffe7cf'},
 {n:'Черничный йогурт',fg:'cloud,butterfly,whale,heart',c:['purple','sky','white'],bg:'#e2e2f7'},
 {n:'Ванильное небо',fg:'cloud,plane,heart,sail',c:['sky','vanilla'],bg:'#e3f1f8'},
 {n:'Малина и лайм',fg:'flower,butterfly,car,dino',c:['fuchsia','lime'],bg:'#f3f6dd'},
 {n:'Морковный торт',fg:'pumpkin,dino,pickup,flower',c:['orange','beige','green'],bg:'#f6ead8'},
 {n:'Динозаврик',fg:'dino,car,bus,pickup',c:['green','lime','yellow'],bg:'#e2f2d6'},
 {n:'Глубокий синий',fg:'whale,boat,sail,rocket',c:['navy','blue','sky'],bg:'#d8e5f6'},
 {n:'Розовое золото',fg:'crown,heart,bow,castle',c:['pink','beige','white'],bg:'#f6e6e3'},
 {n:'Фруктовый лёд',fg:'heart,flower,cloud,car',c:['orange','yellow','pink','sky'],bg:'#fff0dc'},
 {n:'Хаки и песок',fg:'pickup,dino,heli,car',c:['olive','beige','white','gold'],bg:'#e9e6da'},
 {n:'Сирень и мята',fg:'butterfly,flower,cloud,castle',c:['purple','lime','white'],bg:'#ece6f6'},
 {n:'Шоколад',fg:'heart,bow,pickup,crown',c:['cocoa','beige','vanilla'],bg:'#efe4d8'},
 {n:'Ягодный десерт',fg:'heart,bow,flower,crown',c:['berry','pink','white'],bg:'#f6dbe3'},
 {n:'Золотая олива',fg:'crown,dino,flower,heart',c:['gold','cocoa','white'],bg:'#eeeccf'},
 {n:'Какао с молоком',fg:'cloud,heart,bow,crown',c:['cocoa','white','pink'],bg:'#f1e6dc'},
 {n:'Шоколад и ваниль',fg:'heart,flower,crown,bow',c:['cocoa','vanilla','beige'],bg:'#f4ecd9'},
 {n:'Мишка',fg:'heart,car,bike,cloud',c:['cocoa','beige','sky'],bg:'#e8eef3'},
 {n:'Вишня',fg:'heart,bow,flower,butterfly',c:['berry','red','pink'],bg:'#f7dde2'},
 {n:'Малиновое варенье',fg:'heart,crown,castle,bow',c:['berry','white','fuchsia'],bg:'#f7e1ea'},
 {n:'Ягоды и мята',fg:'flower,butterfly,heart,bike',c:['berry','lime','white'],bg:'#e9f3df'},
 {n:'Золото и сирень',fg:'crown,butterfly,castle,flower',c:['gold','purple','white'],bg:'#ece7f4'},
 {n:'Оливковая роща',fg:'dino,flower,butterfly,golf',c:['gold','green','vanilla'],bg:'#e9efd6'},
 {n:'Осенний лес',fg:'pumpkin,dino,flower,pickup',c:['gold','cocoa','orange'],bg:'#f3e8d4'},
 {n:'Ягоды и шоколад',fg:'heart,bow,crown,flower',c:['berry','cocoa','beige'],bg:'#f2e2dc'},
 {n:'Королевский',fg:'crown,castle,heart,butterfly',c:['berry','gold','white'],bg:'#f3e9e2'},
 {n:'Морская олива',fg:'sail,whale,boat,cloud',c:['gold','navy','white'],bg:'#e2e8f1'}];
const PAINTS=['горошек','сердечки','звёздочки','цветочки'];
const rI=n=>Math.floor(Math.random()*n),pickR=a=>a[rI(a.length)];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=rI(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
/* цвет буквы по схеме стиля: по кругу, «зеркало», акцент на первой букве, через одну */
function styleLetter(k,n){const st=S.style,c=st.c,m=st.mode;let id;
  if(m==='cycle')id=c[k%c.length];
  else if(m==='mirror'){const j=Math.min(k,Math.max(0,n-1-k));id=c[j%c.length]}
  else if(m==='accent')id=k===0?c[1]:c[0];
  else if(m==='ends')id=(k===0||k===n-1)?c[1]:c[0];
  else id=c[k%2];
  let d='none',pt=st.pt;
  if(st.dec==='paintAcc')d=id===c[1]&&m!=='cycle'||(m==='cycle'&&k%c.length===0)?'paint':'none';
  else if(st.dec==='alt')d=k%2?st.dk:'none';
  else if(st.dec==='all')d=st.dk;
  return{c:id,f:st.f,d,pt:pt||'цветочки'}}
/* Плавная смена: старые буквы мягко растворяются, новые появляются по очереди,
   когда их 3D-картинки уже готовы (без мигания плоских букв) */
let swapT=[];
/* Простая лёгкая смена: блок букв гаснет, меняется и плавно появляется (только прозрачность — не грузит телефон) */
function smoothSwap(fn,sels){swapT.forEach(clearTimeout);swapT=[];
  const els=sels.map(q=>$(q)).filter(Boolean);
  els.forEach(e=>e.classList.add('rs-fade'));
  swapT.push(setTimeout(()=>{fn();const t0=performance.now();
    const show=()=>{if(els.some(e=>e.querySelector('svg[data-k3]'))&&performance.now()-t0<700){swapT.push(setTimeout(show,80));return}
      sizeStage();els.forEach(e=>e.classList.remove('rs-fade'))};
    show()},160))}
function autoStyle(){pushHist();S.manual=false;
  let p;do{p=pickR(PAL)}while(PAL.length>1&&S.style&&p.n===S.style.name);
  const c=p.keep?p.c.slice():shuffle(p.c),modes=c.length>=3?['cycle','cycle','mirror','accent','ends']:['alt','accent','ends','cycle'];
  const mode=p.keep?'cycle':pickR(modes),r=Math.random();
  const dec=r<.45?'none':r<.65?'paintAcc':r<.85?'alt':'all';
  S.style={name:p.n,c,mode,bg:p.bg,f:Math.random()<.6?'gloss':'matte',dec,dk:pickR(['glitter','strass','paint']),pt:pickR(PAINTS)};
  if(!S.text.trim()){S.text='КИРА';$('#name').value='Кира'}
  const n=[...S.text].length;S.L=[...S.text].map((_,k)=>styleLetter(k,n));
  /* фигурки под тему стиля: 1–3 штуки, цвет подбирается под буквы */
  {const k=Math.random()<.2?1:Math.random()<.7?2:3,fit=id=>Math.min(...c.map(x=>figFit(id,x)));
   /* сначала фигурки темы, которым есть идеальный цвет среди букв, потом остальные подходящие */
   let ids=shuffle(p.fg.split(',')).filter(id=>FIGPREF[id]&&fit(id)<3).sort((a,b)=>(fit(a)>0)-(fit(b)>0));
   if(ids.length<k)ids=ids.concat(shuffle(Object.keys(FIGPREF)).filter(id=>!ids.includes(id)&&fit(id)<2));
   S.F=S.F.filter(isNum).map(f=>({...f,auto:true})).concat(ids.slice(0,k).map(id=>({id,c:'pink',auto:true})))}
  S.dirty=true;
  const j=[...S.text].findIndex(ch=>ch!==' ');S.sel={k:'L',i:Math.max(0,j)};smoothSwap(render,['#row','#frow']);
  const b=$('#autoBtn');b.classList.remove('spin');void b.offsetWidth;b.classList.add('spin');
  stageNote('✦ Авто-стиль «'+p.n+'»')}
$('#autoBtn').addEventListener('click',autoStyle);
/* «Авто» у фигурок: подбираем фигурки и цвет под уже выбранные буквы, буквы не трогаем */
function pickFigs(c,theme,k){const fit=id=>Math.min(...c.map(x=>figFit(id,x))),cur=S.F.map(f=>f.id).join(',');
  let pool=shuffle((theme||Object.keys(FIGPREF).join(',')).split(',')).filter(id=>FIGPREF[id]&&fit(id)<3).sort((a,b)=>(fit(a)>0)-(fit(b)>0));
  if(pool.length<k)pool=pool.concat(shuffle(Object.keys(FIGPREF)).filter(id=>!pool.includes(id)&&fit(id)<2));
  let ids=pool.slice(0,k);
  /* чтобы при повторном нажатии получался другой набор */
  for(let t=0;t<6&&ids.join(',')===cur;t++){pool=shuffle(pool);ids=pool.slice(0,k)}
  return ids}
function autoFigBtn(){const c=letterColors();if(!c.length){toast('Сначала впишите имя');return}pushHist();
  const k=Math.random()<.2?1:Math.random()<.7?2:3;
  const theme=S.style?PAL.find(p=>p.n===S.style.name)?.fg:null;
  /* для своих цветов: темы со всех палитр, где есть такие цвета */
  const ids=pickFigs(c,theme&&Math.random()<.7?theme:null,k);
  const keepN=S.F.filter(isNum);S.F=keepN.concat(ids.map(id=>({id,c:'pink',auto:true})));S.dirty=true;S.sel={k:'F',i:keepN.length};smoothSwap(render,['#frow']);
  const b=$('#autoFig');b.classList.remove('spin');void b.offsetWidth;b.classList.add('spin');
  stageNote('✦ Фигурки под цвет букв')}
$('#autoFig').addEventListener('click',autoFigBtn);
$('#resetBtn').addEventListener('click',resetExample);
/* любое изменение в конструкторе показывает кнопку «Вернуть готовые наборы» */
const DIRTY='[data-bulk],[data-dell],#nums [data-num],#opts #likeL,#opts [data-pc],#colors [data-c],#opts [data-v],#opts [data-pt],#opts #all,#opts #rm,.picker [data-add],[data-del]';
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest(DIRTY)){S.dirty=true;if(S.style)S.style.bg=null}},true);
document.addEventListener('input',e=>{if(e.target.id==='pt'||e.target.id==='note'){S.dirty=true;$('#resetBtn').hidden=false}},true);
document.addEventListener('change',e=>{if(e.target.id==='help'){S.dirty=true;$('#resetBtn').hidden=false}},true);
$('#items').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;S.picked=true;S.sel={k:b.dataset.k,i:+b.dataset.i};render()});
$('#next').addEventListener('click',()=>applySet(S.set+1));
$('#toIg').addEventListener('click',()=>{saveOrder('Instagram');copyOrder()});
$('#toWa').addEventListener('click',()=>saveOrder('WhatsApp'));
$('#form').addEventListener('submit',e=>e.preventDefault());
$('#modalClose').addEventListener('click',()=>$('#modal').classList.remove('show'));
$('#modalText').addEventListener('focus',e=>e.target.select());
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea'))return;if((e.key==='Delete'||e.key==='Backspace')&&S.sel.k==='F'&&S.F[S.sel.i]){e.preventDefault();delFig(S.sel.i);return}if(e.key==='ArrowLeft')applySet(S.set-1);if(e.key==='ArrowRight')applySet(S.set+1)});
const ro=new ResizeObserver(()=>sizeStage());ro.observe($('#stage'));


deco();ribbon();prices();setTimeout(priceCycle,2500);syncLetters();applySet(KIRA,true);S.ready=true;fit();
if(document.fonts){document.fonts.load('1000 200px Nunito').then(()=>fit()).catch(()=>{});document.fonts.ready.then(()=>fit())}
{let n=0,t;const f=document.getElementById('flogo');f&&f.addEventListener('click',()=>{n++;clearTimeout(t);t=setTimeout(()=>n=0,2500);n>4&&(n=0,location.href=atob('bTdreDJxOS5odG1s'))})}

/* ===== Цифры: добавляются в строку под буквами, рядом с фигурками ===== */
var MAXN=8;
const NUMC=['#f08cb4','#b49cf0','#8cc4f0','#f6c95c','#8fd16a','#f4a47c','#ee6fa0','#9a8cf0','#6fc3c9','#f0a35c'];
function numsUI(){const el=$('#nums');if(!el)return;el.innerHTML=[...'1234567890'].map((d,i)=>{const g=DM_GLYPHS[d];const w=g?g[0]:60;
  return`<button type="button" data-num="${d}" aria-label="Добавить цифру ${d}" title="Цифра ${d}">${g?`<svg viewBox="${-22} -22 ${w+44} 148"><path d="${g[1]}" fill="none" stroke="${NUMC[i]}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/></svg>`:d}</button>`}).join('')}
numsUI();
$('#nums').addEventListener('click',e=>{const b=e.target.closest('[data-num]');if(!b)return;
  if(S.F.filter(isNum).length>=MAXN){toast(`Можно добавить до ${MAXN} цифр`);return}
  const f0=S.L.find((l,i)=>l&&[...S.text][i]!==' ')||{f:'gloss',d:'none'};
  /* цифры встают перед фигурками, по порядку добавления */
  const at=S.F.filter(isNum).length;S.F.splice(at,0,{id:'n:'+b.dataset.num,...numCol(),f:f0.f||'gloss',d:'none',pt:'',pc:undefined});
  S.dirty=true;S.sel={k:'F',i:at};render();b.classList.remove('tap');void b.offsetWidth;b.classList.add('tap')});
document.addEventListener('click',e=>{if(!e.target.closest('#autoNum'))return;const N=S.F.filter(isNum);if(!N.length){toast('Сначала добавьте цифру');return}pushHist();
  const f0=S.L.find((l,i)=>l&&[...S.text][i]!==' ')||{f:'gloss'};
  N.forEach(f=>{f.auto=true;f.f=f0.f||'gloss'});S.dirty=true;smoothSwap(render,['#frow']);
  const b=$('#autoNum');b.classList.remove('spin');void b.offsetWidth;b.classList.add('spin');stageNote('✦ Цифры под цвет букв')});

$('#backBtn').addEventListener('click',goBack);updBack();

/* ===== Удаление буквы крестиком на картинке ===== */
function delLetter(i){const chars=[...S.text];if(i<0||i>=chars.length)return;const ch=chars[i];
  chars.splice(i,1);S.L.splice(i,1);
  let t=chars.join('');/* не оставляем двойных пробелов и пробела в начале */
  while(/  /.test(t)){const k=t.indexOf('  ');t=t.slice(0,k)+t.slice(k+1);S.L.splice(k,1)}
  if(t.startsWith(' ')){t=t.slice(1);S.L.splice(0,1)}
  S.text=t;S.typed=!!t.trim();const nm=$('#name');nm.value=t?t[0]+t.slice(1).toLowerCase():'';SI.value=t;
  const n=[...t].length,j=Math.min(i,n-1);S.sel=n?{k:'L',i:Math.max(0,[...t][j]===' '?j-1:j)}:(S.F.length?{k:'F',i:0}:{k:'L',i:0});
  S.dirty=true;syncLetters();render();stageNote('Буква «'+ch+'» убрана')}

/* ===== Цифры можно печатать прямо в нижней строке ===== */
var NI=document.createElement('input');NI.type='text';NI.id='numIn';NI.className='stagein';NI.setAttribute('inputmode','numeric');NI.setAttribute('autocomplete','off');NI.setAttribute('aria-label','Цифры в нижней строке');
$('#stage').appendChild(NI);
var NP=0;
function editNums(pos){NP=pos;render();NI.value='';NI.focus({preventScroll:true});placeNumCaret()}
function placeNumCaret(){const fr=$('#frow');if(!fr||!NI)return;fr.querySelectorAll('.caret').forEach(c=>c.remove());fr.classList.toggle('editing',document.activeElement===NI);
  if(document.activeElement!==NI)return;const nd=S.F.filter(isNum).length;NP=Math.max(0,Math.min(NP,nd));
  const c=document.createElement('i');c.className='caret';c.setAttribute('aria-hidden','true');
  const kids=[...fr.children].filter(k=>!k.classList.contains('caret')&&!k.classList.contains('fempty'));kids[NP]?fr.insertBefore(c,kids[NP]):fr.appendChild(c)}
function numInsert(d){if(S.F.filter(isNum).length>=MAXN){toast(`Можно добавить до ${MAXN} цифр`);return}
  const f0=S.L.find((l,i)=>l&&[...S.text][i]!==' ')||{f:'gloss'};
  S.F.splice(NP,0,{id:'n:'+d,...numCol(),f:f0.f||'gloss',d:'none',pt:'',pc:undefined});S.sel={k:'F',i:NP};NP++;S.dirty=true;render()}
function numRemove(at){if(at<0||at>=S.F.filter(isNum).length)return;S.F.splice(at,1);if(at<NP)NP--;
  const nd=S.F.filter(isNum).length;S.sel=nd?{k:'F',i:Math.max(0,Math.min(NP-1,nd-1))}:{k:'L',i:0};S.dirty=true;render()}
NI.addEventListener('input',()=>{const v=NI.value;NI.value='';let bad=false;
  [...v].forEach(ch=>{if(/\d/.test(ch))numInsert(ch);else bad=true});if(bad)stageNote('Здесь только цифры — буквы пишутся в верхней строке')});
NI.addEventListener('keydown',e=>{
  if(e.key==='Backspace'){e.preventDefault();numRemove(NP-1)}
  else if(e.key==='Delete'){e.preventDefault();numRemove(NP)}
  else if(e.key==='ArrowLeft'){e.preventDefault();NP=Math.max(0,NP-1);placeNumCaret()}
  else if(e.key==='ArrowRight'){e.preventDefault();NP=Math.min(S.F.filter(isNum).length,NP+1);placeNumCaret()}
  else if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();NI.blur()}});
NI.addEventListener('blur',()=>setTimeout(placeNumCaret,0));

/* прайс: картинки в карточках сами меняются — разные буквы, цвета, декор, цифры и фигурки */
function priceCycle(){const box=$('#prices');if(!box)return;
  const pick=a=>a[Math.random()*a.length|0],ABC=[...'АБВГДЕЖЗИКЛМНОПРСТУФЭЮЯ'].filter(c=>DM_GLYPHS[c]),CS=COLORS.map(c=>c.id).filter(c=>c!=='white'),
    tint=h=>{const n=parseInt(h.slice(1),16),m=v=>Math.round(v+(255-v)*.75);return`rgb(${m(n>>16)},${m(n>>8&255)},${m(n&255)})`};
  const last={};const fresh=(k,f)=>{let v;for(let t=0;t<6;t++){v=f();if(v.key!==last[k])break}last[k]=v.key;return v};
  /* берём те же гармоничные палитры, что у кнопки «Авто стиль» в конструкторе */
  const pal=()=>pick(PAL),nw=p=>pick(p.c.filter(x=>x!=='white'))||p.c[0],PT=['горошек','звёздочки','сердечки','цветочки'];
  const L=(ch,c,f,d,pt,pc,uid)=>letterArt(ch,{uid,hex:col(c).hex,cid:c,fin:f,dec:d,pt:pt||'',pc:pc||''});
  const GEN=[
    ()=>{const p=pal(),c=nw(p),ch=pick(ABC);return{key:ch+c,bg:p.bg,svg:L(ch,c,'matte','none','','','pa')}},
    ()=>{const p=pal(),c=nw(p),ch=pick(ABC);return{key:ch+c,bg:p.bg,svg:L(ch,c,'gloss','none','','','pm')}},
    ()=>{const p=pal(),c=pick(p.c.filter(x=>x!=='white'))||p.c[0],ch=pick(ABC),d=pick(['paint','paint','strass','glitter']),pc=d==='paint'?(c==='white'?pick(p.c.filter(x=>x!=='white')):'white'):'';
      const pt=d==='paint'?pick(PT):'';return{key:ch+c+d+pt,bg:p.bg,svg:L(ch,c,'gloss',d,pt,pc,'pk')}},
    ()=>{const p=pal(),c=nw(p),ch=String(Math.random()*10|0);return{key:ch+c,bg:p.bg,svg:L(ch,c,'gloss','none','','','pn')}},
    ()=>{const p=pal(),f=pick(p.fg.split(',')).trim();let c=p.c[0],bs=1e9;p.c.forEach(x=>{const v=figFit(f,x);if(v<bs){bs=v;c=x}});return{key:f+c,bg:p.bg,svg:figSVG(f,c,'pd')}}];
  let vis=false,k=0;
  new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(box);
  setInterval(()=>{if(!vis||document.hidden||window.__scrolling)return;
    const pic=box.querySelector(`[data-pk="${k}"]`),g=GEN[k];k=(k+1)%GEN.length;if(!pic||!g)return;
    const v=fresh(k,g);pic.classList.add('swap');
    setTimeout(()=>{pic.innerHTML=v.svg;pic.style.backgroundColor=v.bg;setTimeout(()=>pic.classList.remove('swap'),120)},260)},1800)}
