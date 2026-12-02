"use strict";
/* ── старт ──────────────────────────────────────────────── */
applyTheme();
renderBells();
computeNow();            // сначала «текущий момент», потом первая отрисовка
goToday();
st.view='day';
render();

var lastCur=cur?cur.s:null;
setInterval(function(){
  var before=todayDs;
  computeNow();
  var cs=cur?cur.s:null;
  if(before!==todayDs || cs!==lastCur){   // сменились сутки или началась/закончилась пара
    lastCur=cs;
    if(!document.activeElement || document.activeElement.tagName!=='TEXTAREA') render();
    else paintHero();
  } else paintHero();
},1000);

/* офлайн-режим (только по http/https) */
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register('sw.js').catch(function(){});
}
