/* ===== Раздел «Работы»: увеличение фото, листание стрелками и свайпом ===== */
{
const grid=document.getElementById('worksGrid'),lb=document.getElementById('lb');
if(grid&&lb){
  const items=[...grid.querySelectorAll('.wk')],img=document.getElementById('lbImg'),cap=document.getElementById('lbCap'),cnt=document.getElementById('lbC');
  let cur=0,last=null;
  const show=i=>{cur=(i+items.length)%items.length;const f=items[cur],im=f.querySelector('img');
    img.src=im.dataset.full||im.src;img.alt=im.alt;cap.textContent=[...f.querySelectorAll('figcaption b,figcaption span')].map(e=>e.textContent).join(' · ');
    cnt.textContent=(cur+1)+' / '+items.length;img.style.animation='none';void img.offsetWidth;img.style.animation=''};
  const open=i=>{last=document.activeElement;show(i);lb.hidden=false;document.body.style.overflow='hidden';document.getElementById('lbX').focus()};
  const close=()=>{lb.hidden=true;document.body.style.overflow='';last&&last.focus&&last.focus()};
  items.forEach((f,i)=>{f.tabIndex=0;f.setAttribute('role','button');f.addEventListener('click',()=>open(i));f.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(i)}})});
  document.getElementById('lbX').addEventListener('click',close);
  document.getElementById('lbP').addEventListener('click',()=>show(cur-1));
  document.getElementById('lbN').addEventListener('click',()=>show(cur+1));
  lb.addEventListener('click',e=>{if(e.target===lb)close()});
  document.addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='Escape')close();if(e.key==='ArrowLeft'){e.stopPropagation();show(cur-1)}if(e.key==='ArrowRight'){e.stopPropagation();show(cur+1)}},true);
  let x0=null;lb.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
  lb.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)show(cur+(dx<0?1:-1));x0=null});
}
}
