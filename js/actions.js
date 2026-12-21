"use strict";
/* ── переходы ───────────────────────────────────────────── */
function gotoDay(day,pair,idx){
  st.day=day; st.view='day'; st.open=null;
  var it=items(day,pair,weekOf(st.mon+day*DAY));
  if(it.length) st.open=nkey(day,pair,it[Math.min(idx||0,it.length-1)]);          // раскрыть ту самую пару из сетки
  render();
  revealLesson();
}
function revealLesson(){
  var button=document.querySelector('.lesson[aria-expanded="true"]');
  if(button){ button.focus({preventScroll:true}); button.scrollIntoView({block:'center'}) }
}
function shiftWeek(n){ st.open=null; st.mon+=n*7*DAY; render() }
function shiftDay(n){
  var ds=selDate()+n*DAY;
  st.mon=mondayOf(ds); st.day=dow(ds); st.open=null;
  render();
}
function goToday(){
  var t=startOfDay(nowF());
  st.mon=mondayOf(t); st.day=dow(t);
  if(st.view!=='week') st.view='day';
  st.open=null; render();
}

/* ── тема ───────────────────────────────────────────────── */
function applyTheme(){
  var r=document.documentElement;
  if(st.theme==='auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme',st.theme);
  var dark = st.theme==='dark' || (st.theme==='auto' && window.matchMedia && matchMedia('(prefers-color-scheme:dark)').matches);
  var tc=$('tc'); if(tc) tc.setAttribute('content', dark?'#141b1a':'#f5f6f3');
  $('thm').textContent = st.theme==='auto'?'◐':(st.theme==='dark'?'☾':'☀');
  $('thm').title='Тема: '+({auto:'системная',dark:'тёмная',light:'светлая'})[st.theme];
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
    try{if(!document.execCommand('copy')) throw Error(); done()}catch(e){ alert('Не удалось скопировать:\n\n'+txt) }
    document.body.removeChild(ta);
  }
}


function setSub(n){
  st.sub=n; save('sub',n); st.open=null;
  computeNow(); render();
}
