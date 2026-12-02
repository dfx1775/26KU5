"use strict";
/* ── переходы ───────────────────────────────────────────── */
function gotoDay(day,pair,idx){
  st.mon=mondayOf(st.mon+day*DAY); st.day=day; st.view='day'; st.open=null;
  var it=items(day,pair,weekOf(st.mon+day*DAY));
  if(it.length) st.open=nkey(day,pair,it[Math.min(idx||0,it.length-1)]);          // раскрыть ту самую пару из сетки
  render();
  window.scrollTo({top:0,behavior:'smooth'});
}
function gotoWeekParity(w){
  if(w===0) return;
  var t=startOfDay(nowF()), mon=mondayOf(t);
  for(var k=0;k<8;k++){
    var m1=mon+k*7*DAY, m2=mon-k*7*DAY;
    if(weekOf(m1)===w){st.mon=m1;break}
    if(weekOf(m2)===w){st.mon=m2;break}
  }
  render();
}
function shiftWeek(n){ st.mon+=n*7*DAY; render() }
function shiftDay(n){
  var d=st.day+n;
  if(d<0){ st.mon-=7*DAY; st.day=5 }
  else if(d>5){ st.mon+=7*DAY; st.day=0 }
  else st.day=d;
  render();
}
function goToday(){
  var t=startOfDay(nowF()), wd=dow(t);
  if(wd>5){ st.mon=mondayOf(t)+7*DAY; st.day=0 } else { st.mon=mondayOf(t); st.day=wd }
  st.view='day'; render();
}

/* ── тема ───────────────────────────────────────────────── */
function applyTheme(){
  var r=document.documentElement;
  if(st.theme==='auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme',st.theme);
  var dark = st.theme==='dark' || (st.theme==='auto' && window.matchMedia && matchMedia('(prefers-color-scheme:dark)').matches);
  var tc=$('tc'); if(tc) tc.setAttribute('content', dark?'#0f1116':'#f4f5f7');
  $('thm').textContent = st.theme==='auto'?'◐':(st.theme==='dark'?'☾':'☀');
  renderSettings();
}
function cycleTheme(){
  st.theme = st.theme==='auto'?'light':(st.theme==='light'?'dark':'auto');
  save('theme',st.theme); applyTheme();
}

/* ── уведомления ────────────────────────────────────────── */
function maybeNotify(l){
  var N=window.Notification;
  if(!st.notify || !N || N.permission!=='granted') return;
  var f=nowF(); if(f-l.s>60000) return;
  var k='n'+l.s;
  try{ if(localStorage.getItem('r26.lastN')===k) return; localStorage.setItem('r26.lastN',k) }catch(e){}
  try{ new N('Началась '+(l.i+1)+' пара', {body:desc(l),tag:k}) }catch(e){}
}
function toggleNotify(){
  var N=window.Notification;
  if(!N){ alert('Браузер не поддерживает уведомления.'); return }
  if(st.notify){ st.notify=false; save('notify','0'); renderSettings(); return }
  var called=false;
  var done=function(p){ if(called) return; called=true; if(p==='granted'){st.notify=true;save('notify','1')} else {st.notify=false;save('notify','0');alert('Разрешение на уведомления не выдано.')} renderSettings() };
  if(N.permission==='granted') done('granted');
  else { try{ var r=N.requestPermission(done); if(r&&r.then) r.then(done) }catch(e){} }
}

/* ── копирование / экспорт ──────────────────────────────── */
function copyText(txt,btn){
  var done=function(){ if(!btn)return; var o=btn.textContent; btn.textContent='Скопировано'; setTimeout(function(){btn.textContent=o},1200) };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(done,function(){fallback()});
  } else fallback();
  function fallback(){
    var ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select();
    try{document.execCommand('copy'); done()}catch(e){ alert('Не удалось скопировать:\n\n'+txt) }
    document.body.removeChild(ta);
  }
}


function setSub(n){
  st.sub=n; save('sub',n); st.open=null;
  computeNow(); render();
}
