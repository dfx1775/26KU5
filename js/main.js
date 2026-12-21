"use strict";
/* ── старт ──────────────────────────────────────────────── */
applyTheme();
renderBells();
computeNow();            // сначала «текущий момент», потом первая отрисовка
goToday();

var lastCur=cur?cur.s:null;
setInterval(function(){
  var before=todayDs;
  computeNow();
  var cs=cur?cur.s:null;
  if(before!==todayDs || cs!==lastCur){   // сменились сутки или началась/закончилась пара
    lastCur=cs;
    if(st.view==='day' && before!==todayDs && selDate()===before && document.activeElement.tagName!=='TEXTAREA'){
      goToday();
      return;
    }
    if(before!==todayDs){renderDays();renderNav()}
    if(st.view==='week') renderWeek();
  }
  paintHero();
},1000);

/* офлайн-режим (только по http/https) */
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register('sw.js').catch(function(){});
}
