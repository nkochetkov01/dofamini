/* Сайт всегда открывается сверху (без перескока к разделу) */
/* Сайт всегда открывается с самого начала, даже если в ссылке есть #how, #works и т.п. */
try{if('scrollRestoration' in history)history.scrollRestoration='manual';
if(location.hash){history.replaceState(null,'',location.pathname+location.search)}}catch(e){}
addEventListener('load',()=>{scrollTo(0,0);setTimeout(()=>scrollTo(0,0),60)});
