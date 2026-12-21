"use strict";
/* ── события ────────────────────────────────────────────── */
document.addEventListener('click',function(e){
  var t=e.target, b;
  if((b=t.closest('[data-d]'))){
    st.day=+b.dataset.d; st.view='day'; st.open=null; render();
    $('dy').children[st.day].focus({preventScroll:true});
    if(!b.classList.contains('dbtn')) window.scrollTo(0,0);
    return;
  }
  if(t.closest('[data-v="search"]')){ openSearch(); return }
  if((b=t.closest('[data-query]'))){
    st.q=b.dataset.query; $('q').value=st.q; renderSearch(); return;
  }
  if(t.closest('#cancel')){ closeSearch(); return }
  if(t.closest('#settings')){ updateDisplayOptions(); $('set').showModal(); return }
  if(t.closest('#bellBtn')){ $('bells').showModal(); return }
  if((b=t.closest('[data-dismiss]'))){ b.closest('dialog').close(); return }
  if(t.tagName==='DIALOG'){
    var r=t.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) t.close();
    return;
  }
  if((b=t.closest('#tabs [data-v]'))){
    if(st.view===b.dataset.v && window.scrollY<5) goToday();
    else { st.view=b.dataset.v; render() }
    window.scrollTo(0,0);
    return;
  }
  if(t.closest('#upcoming') && nxt){ showDate(nxt.ds); window.scrollTo(0,0); return }
  if(t.closest('#prevW')){ shiftWeek(-1); return }
  if(t.closest('#nextW')){ shiftWeek(1); return }
  if(t.closest('#todayBtn')){ goToday(); window.scrollTo(0,0); return }
  if((b=t.closest('#set [data-th]'))){ st.theme=b.getAttribute('data-th'); save('theme',st.theme); applyTheme(); return }
  if(t.closest('#ntf')){ toggleNotify(); return }
  if(t.closest('#exp')){
    copyText(JSON.stringify({notes:notes,theme:st.theme,sub:st.sub},null,2), t.closest('#exp')); return
  }
  if(t.closest('#rst')){
    if(confirm('Удалить все заметки и настройки?')){
      notes={}; saveNotes(notes); st.sub=0; st.theme='auto'; st.notify=false;
      save('sub',0); save('theme','auto'); save('notify','0'); st.open=null; computeNow(); applyTheme(); render();
    } return
  }
  // сетка недели
  if((b=t.closest('.gc'))){ gotoDay(+b.getAttribute('data-gd'),+b.getAttribute('data-gp'),+b.getAttribute('data-gj')); return }
  // результаты поиска
  if((b=t.closest('.res'))){
    var result=INDEX[+b.dataset.ix];
    var ds=+b.dataset.date;
    st.mon=mondayOf(ds); st.view='day'; st.day=result.d; st.open=nkey(result.d,result.i,result.x);
    render(); revealLesson();
    return
  }
  if((b=t.closest('.acts button'))){
    var act=b.getAttribute('data-act'), les=b.closest('.les');
    var k=les.getAttribute('data-k');
    if(act==='close'){ st.open=null; renderList(); paintStatus(); }
    if(act==='copy'){
      var kp=keyParts(k), dd=kp.d, ii=kp.i;
      var found=null;
      S[dd][ii].forEach(function(x){ if(nkey(dd,ii,x)===k) found=x });
      if(found) copyText(found.title+' — '+(found.teacher||'—')+(found.room?', '+roomLabel(found.room):'')+'\n'+
        fmtFull(selDate())+', '+(ii+1)+' пара, '+hm(T[ii][0],T[ii][1])+'–'+hm(Math.floor((T[ii][0]*60+T[ii][1]+PAIR)/60),(T[ii][0]*60+T[ii][1]+PAIR)%60),
        b);
    }
    if(act==='search'){
      var p2=keyParts(k); st.q=p2.title; $('q').value=p2.title; openSearch();
    }
    return
  }
  // раскрытие пары
  if((b=t.closest('.lesson'))){
    b=b.closest('.les');
    var k=b.getAttribute('data-k');
    st.open = st.open===k?null:k;
    renderList(); paintStatus();
    if(st.open) document.querySelector('.det').scrollIntoView({block:'nearest'});
    Array.from(document.querySelectorAll('.les')).find(function(el){return el.dataset.k===k}).querySelector('button').focus({preventScroll:true}); return
  }
},false);

document.addEventListener('input',function(e){
  var t=e.target;
  if(t.id==='q'){ st.q=t.value; renderSearch(); return }
  if(t.hasAttribute && t.hasAttribute('data-note')){
    var k=t.getAttribute('data-note');
    if(t.value.trim()) notes[k]=t.value; else delete notes[k];
    saveNotes(notes);

  }
},false);

function showDate(ds){
  st.mon=mondayOf(ds); st.day=dow(ds); st.view='day'; st.open=null; render();
}
$('dateInput').addEventListener('change',function(){
  var date=Date.parse(this.value+'T00:00:00Z');
  if(Number.isFinite(date)) showDate(date);
});
$('dateInput').addEventListener('click',function(){
  if(this.showPicker) { try{this.showPicker()}catch(e){} }
});
var previousView='day';
function openSearch(){
  if(st.view!=='search') previousView=st.view;
  st.view='search'; render(); window.scrollTo(0,0); $('q').focus();
}
function closeSearch(){
  st.view=previousView; render();
  document.querySelector('[data-v="'+st.view+'"]').focus({preventScroll:true});
}
$('group').addEventListener('change',function(){setSub(+this.value)});

document.addEventListener('keydown',function(e){
  if(document.querySelector('dialog[open]')) return;
  if(st.view==='search' && e.key==='Escape'){ e.preventDefault(); closeSearch(); return }
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { if(e.key==='Escape') e.target.blur(); return }
  if(st.view==='search' && e.key.startsWith('Arrow')) return;
  if(e.key==='Escape'&&st.open){ st.open=null; render() }
  else if(e.key==='ArrowRight'){ if(st.view==='week') shiftWeek(1); else shiftDay(1); e.preventDefault() }
  else if(e.key==='ArrowLeft'){ if(st.view==='week') shiftWeek(-1); else shiftDay(-1); e.preventDefault() }
  else if(e.key==='ArrowDown'){ shiftWeek(1); e.preventDefault() }
  else if(e.key==='ArrowUp'){ shiftWeek(-1); e.preventDefault() }
  else if(e.key==='t'||e.key==='T'||e.key==='е'||e.key==='Е'){ goToday() }
  else if(e.key==='/'){ openSearch(); e.preventDefault() }
});

/* свайпы */
(function(){
  var x0=0,y0=0,ok=false,app=$('app');
  app.addEventListener('touchstart',function(e){
    if(e.touches.length!==1){ok=false;return}
    x0=e.touches[0].clientX; y0=e.touches[0].clientY;
    ok=x0>24 && x0<innerWidth-24;
  },{passive:true});
  app.addEventListener('touchend',function(e){
    if(!ok||e.target.closest('input,textarea,select,dialog,#tabs')) return;
    var t=e.changedTouches[0], dx=t.clientX-x0, dy=t.clientY-y0;
    if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.8){
      if(st.view==='week'||e.target.closest('#strip')){
        shiftWeek(dx<0?1:-1);
        if(st.view==='week') window.scrollTo(0,0);
      }
      else if(st.view==='day') shiftDay(dx<0?1:-1);
    }
  },{passive:true});
})();

if(window.matchMedia){
  var mq=matchMedia('(prefers-color-scheme:dark)');
  var on=function(){ if(st.theme==='auto') applyTheme() };
  mq.addEventListener?mq.addEventListener('change',on):mq.addListener(on);
}


/* Режимы приложения доступны только по явному нажатию. */
var installPrompt=null;
var installed=matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
var appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
function updateDisplayOptions(){
  $('fullscreen').hidden=!document.fullscreenEnabled;
  $('fullscreen').textContent=document.fullscreenElement?'Выйти из полного экрана':'На весь экран';
  $('install').hidden=installed || !(installPrompt || appleMobile || /Android/.test(navigator.userAgent));
  $('installHelp').hidden=true;
  $('displayOptions').hidden=$('fullscreen').hidden && $('install').hidden;
}
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();
  installPrompt=e;
  updateDisplayOptions();
});
window.addEventListener('appinstalled',function(){
  installed=true;
  installPrompt=null;
  updateDisplayOptions();
});
$('install').addEventListener('click',async function(){
  if(installPrompt){
    var prompt=installPrompt;
    installPrompt=null;
    try{ await prompt.prompt(); return }catch(e){}
  }
  $('installHelp').textContent=appleMobile ?
    'Откройте страницу в Safari, нажмите «Поделиться» → «На экран Домой». Включите «Открывать как веб-приложение» и нажмите «Добавить».' :
    'В меню Chrome выберите «Установить приложение» или «Добавить на главный экран».';
  $('installHelp').hidden=false;
  $('installHelp').scrollIntoView({block:'nearest'});
});
$('fullscreen').addEventListener('click',async function(){
  $('set').close();
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({navigationUI:'hide'});
  }catch(e){
    $('set').showModal();
    $('installHelp').textContent='Браузер не разрешил полноэкранный режим. Попробуйте открыть расписание с главного экрана.';
    $('installHelp').hidden=false;
  }
});


// Если браузер не предоставляет системный календарь, используем три списка.
if($('dateInput').type!=='date'){
  var dateButton=document.createElement('button');
  dateButton.type='button';
  dateButton.id='chooseDate';
  dateButton.setAttribute('aria-label','Выбрать дату');
  $('dateInput').hidden=true;
  $('dateInput').after(dateButton);
  dateButton.addEventListener('click',function(){
    var date=new Date(st.view==='week'?st.mon:selDate());
    var picker=$('datePicker');
    var year=$('pickerYear'), month=$('pickerMonth'), day=$('pickerDay');
    function updateDays(){
      var last=new Date(Date.UTC(+year.value,+month.value+1,0)).getUTCDate();
      var selected=day.value||date.getUTCDate();
      day.replaceChildren();
      for(var d=1;d<=last;d++) day.add(new Option(d,d));
      day.value=Math.min(last,+selected);
    }
    month.replaceChildren();
    months.forEach(function(name,i){month.add(new Option(name,i))});
    month.value=date.getUTCMonth();
    year.replaceChildren();
    for(var y=date.getUTCFullYear()-10;y<=date.getUTCFullYear()+10;y++) year.add(new Option(y,y));
    year.value=date.getUTCFullYear();
    day.replaceChildren();
    month.onchange=year.onchange=updateDays;
    updateDays();
    picker.showModal();
  });
  $('pickDate').addEventListener('click',function(){
    $('datePicker').close();
    showDate(Date.UTC(+$('pickerYear').value,+$('pickerMonth').value,+$('pickerDay').value));
  });
}
