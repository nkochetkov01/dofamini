/* ===== АНИМАЦИИ Dofa Mini =====
   Работает поверх js/script.js: логику заказа не трогает,
   только добавляет движение. Стили — в css/animations.css */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch=matchMedia('(hover: none)').matches;
const CANDY=['#ee3f86','#ffcf2e','#9fdc4f','#8ccdf3','#8e6cdf','#ff7420','#f7b3cb'];
const again=(el,cls)=>{if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)};

/* 1. Полоса прогресса прокрутки и тень меню */
const bar=document.createElement('div');bar.className='progress';document.body.append(bar);
const nav=$('nav');
/* лёгкая версия: размеры страницы считаем только при изменении окна, обновляем не чаще кадра */
let maxS=1,ticking=false,wasScrolled=null;
const measure=()=>{const h=document.documentElement;maxS=Math.max(1,h.scrollHeight-h.clientHeight)};
const onScroll=()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;const y=scrollY;
  bar.style.transform=`scaleX(${Math.min(1,y/maxS)})`;const sc=y>10;if(sc!==wasScrolled){wasScrolled=sc;nav.classList.toggle('scrolled',sc)}})};
measure();addEventListener('resize',measure,{passive:true});addEventListener('load',measure);new ResizeObserver(measure).observe(document.body);
addEventListener('scroll',onScroll,{passive:true});onScroll();
/* пока страница прокручивается: анимации на паузе, наведения мышью не пересчитываются — прокрутка идёт ровно */
{const root=document.documentElement;let st=0;
 addEventListener('scroll',()=>{window.__scrolling=true;clearTimeout(st);st=setTimeout(()=>{window.__scrolling=false},160)},{passive:true})} /* без класса на <html>: смена класса пересчитывала стили всей страницы */
/* бесконечные анимации ставим на паузу, пока блок не виден на экране — меньше работы при прокрутке */
{const io2=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('is-off',!e.isIntersecting)),{rootMargin:'100px'});
 document.querySelectorAll('.hero,#panel,.ribbon,#ship,footer,.works,.prices,#how,nav').forEach(el=>io2.observe(el))}

/* 2. Заголовок: слова выезжают по очереди */
const h1=$('.hero h1');
if(h1&&!calm){h1.innerHTML=h1.textContent.trim().split(/\s+/).map((w,i)=>`<span class="word" style="--wd:${(i*.09).toFixed(2)}s">${w}</span>`).join(' ')}

/* 3. Блоки появляются при прокрутке */
const toReveal=[$('.works-head'),...$$('.wk'),...$$('.band h2'),...$$('.band .sub'),...$$('.pc'),...$$('.step'),$('.ship'),$('footer .wrap')].filter(Boolean);
toReveal.forEach(el=>{el.classList.add('reveal');const sib=[...el.parentElement.children].indexOf(el);el.style.setProperty('--rd',(Math.min(sib,4)*.1)+'s')});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const t=e.target;t.classList.add('in');io.unobserve(t);setTimeout(()=>t.classList.add('done'),900)}}),{threshold:.05,rootMargin:'0px 0px 120px 0px'});
toReveal.forEach(el=>io.observe(el));
/* прайс рисуется скриптом — ловим карточки, когда они появятся */
const pricesBox=$('#prices');
new MutationObserver(()=>$$('#prices .pc:not(.reveal)').forEach((el,i)=>{el.classList.add('reveal');el.style.setProperty('--rd',i*.1+'s');io.observe(el)})).observe(pricesBox,{childList:true});

/* 4. Пузыри поднимаются на фоне панели */
const panel=$('#panel');
/* пузыри убраны — они нагружали прокрутку */

/* 5. Звёздочки мерцают и чуть двигаются за мышью */
$$('#deco svg').forEach((s,i)=>s.style.setProperty('--td',(i*.37%2.6).toFixed(2)+'s'));
const stage=$('#stage'),deco=$('#deco');
if(!touch&&!calm){stage.addEventListener('mousemove',e=>{const r=stage.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;deco.style.transform=`translate(${(x*-24).toFixed(1)}px,${(y*-18).toFixed(1)}px)`});
  stage.addEventListener('mouseleave',()=>deco.style.transform='')}

/* 6. Новая буква выпрыгивает, когда клиент печатает имя */
let prevLen=[...$('#name').value].length;
$('#name').addEventListener('input',()=>{const n=[...$('#name').value].length;
  if(n>prevLen){const ls=$$('#row .lt');again(ls[ls.length-1],'pop')}prevLen=n});

/* 7. Буква подпрыгивает при смене цвета, отделки или декора */
const boing=()=>requestAnimationFrame(()=>again($('#stage .it.on'),'boing'));
$('#colors').addEventListener('click',e=>{if(e.target.closest('[data-c]'))boing()});
$('#opts').addEventListener('click',e=>{if(e.target.closest('[data-v],[data-pt]'))boing()});

/* 8. Новая фигурка падает сверху */
document.querySelector('.picker').addEventListener('click',e=>{if(!e.target.closest('[data-add]'))return;
  requestAnimationFrame(()=>{const fs=$$('#frow .ft');again(fs[fs.length-1],'pop')})});

/* 9. Смена набора цветов: волна по панели и все буквы выпрыгивают */
const setWave=(btn)=>{const r=panel.getBoundingClientRect(),b=btn.getBoundingClientRect();
  panel.style.setProperty('--wx',((b.left+b.width/2-r.left)/r.width*100).toFixed(0)+'%');
  panel.style.setProperty('--wy',((b.top+b.height/2-r.top)/r.height*100).toFixed(0)+'%');
  again(panel,'wave');again($('#setname'),'swap');
  requestAnimationFrame(()=>$$('#stage .it').forEach((el,i)=>{el.style.setProperty('--pd',(i*.06).toFixed(2)+'s');again(el,'pop')}))};
$('#prev').addEventListener('click',e=>setWave(e.currentTarget));
$('#next').addEventListener('click',e=>setWave(e.currentTarget));
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea'))return;if(e.key==='ArrowLeft')setWave($('#prev'));if(e.key==='ArrowRight')setWave($('#next'))});

/* 10. Сумма «Итого» плавно пересчитывается */
const sumBox=$('#sum');let shown=null,raf=0;
const num=t=>+String(t).replace(/\D/g,'')||0,fmt=n=>n.toLocaleString('ru-RU').replace(/[  ]/g,' ')+' ₸';
new MutationObserver(()=>{const b=sumBox.querySelector('.tot b');if(!b)return;const target=num(b.textContent);
  if(shown===null||calm){shown=target;return}
  if(target===shown)return;const from=shown,t0=performance.now();shown=target;again(b,'bump');cancelAnimationFrame(raf);
  const step=t=>{const k=Math.min(1,(t-t0)/450),v=Math.round(from+(target-from)*(1-Math.pow(1-k,3)));const cur=sumBox.querySelector('.tot b');
    if(cur)cur.textContent=fmt(v);if(k<1)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step);
}).observe(sumBox,{childList:true});

/* 11. Волна от клика на кнопках */
document.addEventListener('click',e=>{const p=e.target.closest('.pill');if(!p||calm)return;
  const r=p.getBoundingClientRect(),z=Math.max(r.width,r.height),s=document.createElement('span');
  s.className='ripple';s.style.cssText=`width:${z}px;height:${z}px;left:${e.clientX-r.left-z/2}px;top:${e.clientY-r.top-z/2}px`;
  p.append(s);setTimeout(()=>s.remove(),650)});

/* 12. Конфетти при нажатии «Заказать» */
function confetti(x,y){if(calm)return;
  for(let i=0;i<44;i++){const c=document.createElement('i');c.className='confetti';
    const a=Math.random()*Math.PI*2,d=120+Math.random()*260;
    c.style.cssText=`left:${x}px;top:${y}px;background:${CANDY[i%CANDY.length]};--x:${(Math.cos(a)*d).toFixed(0)}px;--y:${(Math.sin(a)*d+160).toFixed(0)}px;--r:${(Math.random()*720-360).toFixed(0)}deg;--t:${(1+Math.random()*.8).toFixed(2)}s;${i%3?'':'border-radius:50%;'}`;
    document.body.append(c);setTimeout(()=>c.remove(),2000)}}
['#toIg','#toWa'].forEach(id=>$(id).addEventListener('click',e=>{const r=e.currentTarget.getBoundingClientRect();confetti(r.left+r.width/2,r.top+r.height/2)}));

/* 13. 3D-наклон карточек прайса за курсором */
if(!touch&&!calm){pricesBox.addEventListener('mousemove',e=>{const c=e.target.closest('.pc');if(!c)return;
    const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    c.style.transform=`perspective(700px) rotateY(${(x*14).toFixed(1)}deg) rotateX(${(y*-14).toFixed(1)}deg) translateY(-4px)`});
  pricesBox.addEventListener('mouseout',e=>{const c=e.target.closest('.pc');if(c&&!c.contains(e.relatedTarget))c.style.transform=''})}

/* 14. Шлейф из звёздочек за мышкой — на всём сайте (кроме увеличенного фото) */
if(!touch&&!calm){let last=0;
  document.addEventListener('mousemove',e=>{if(e.target.closest&&e.target.closest('#lb'))return;spark(e)});
  const spark=e=>{const now=performance.now();if(now-last<60||window.__scrolling)return;last=now;
    const s=document.createElement('span');s.className='spark';s.style.left=e.clientX-6+'px';s.style.top=e.clientY-6+'px';
    s.innerHTML=`<svg viewBox="-10 -10 20 20" width="12" height="12"><path d="M0-10C1.5-1.5 1.5-1.5 10 0 1.5 1.5 1.5 1.5 0 10-1.5 1.5-1.5 1.5-10 0-1.5-1.5-1.5-1.5 0-10Z" fill="${CANDY[Math.floor(Math.random()*CANDY.length)]}"/></svg>`;
    document.body.append(s);setTimeout(()=>s.remove(),720)}}

/* 15. Первая загрузка: буквы выпрыгивают по очереди */
addEventListener('load',()=>$$('#stage .it').forEach((el,i)=>{el.style.setProperty('--pd',(i*.08).toFixed(2)+'s');again(el,'pop')}));
}
