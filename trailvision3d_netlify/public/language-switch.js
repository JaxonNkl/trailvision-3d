// Public HTML remains readable and all language links work without JavaScript.
const language=document.documentElement.lang;
try{localStorage.setItem('trailvision-language-v1',language);}catch{}
document.querySelectorAll('a[href^="/mapa/"]').forEach(anchor=>{const url=new URL(anchor.href);url.searchParams.set('lang',language);anchor.href=url.pathname+url.search+url.hash;});
