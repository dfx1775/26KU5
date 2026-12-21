"use strict";

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const playing = new WeakMap();
const easeOut = 'cubic-bezier(.2,.8,.2,1)';

function motionEnabled(){
  return !reducedMotion.matches && !!Element.prototype.animate;
}

// Новое действие сразу заменяет предыдущий переход на том же элементе.
function stopMotion(el){
  const current=playing.get(el);
  if(current) current.cancel();
  playing.delete(el);
}
function move(el,frames,duration,delay=0){
  stopMotion(el);
  if(!motionEnabled()) return null;
  const animation=el.animate(frames,{duration,delay,easing:easeOut,fill:'backwards'});
  playing.set(el,animation);
  animation.onfinish=()=>{ if(playing.get(el)===animation) playing.delete(el) };
  return animation;
}
function enter(el,x,y,delay=0){
  return move(el,[
    {opacity:.25,transform:'translate3d('+x+'px,'+y+'px,0)'},
    {opacity:1,transform:'translate3d(0,0,0)'}
  ],250,delay);
}

let lastFrame=null;
function animateSchedule(){
  const before=lastFrame;
  lastFrame={date:selDate(),mon:st.mon,view:st.view,sub:st.sub};
  const marker=$('selection');
  marker.style.transform='translateX('+st.day*100+'%)';
  marker.hidden=st.view!=='day';
  if(!motionEnabled()) return;

  const panel=$('v-'+st.view);
  if(!before){
    enter($('navCard'),0,-8);
    $('ls').querySelectorAll('.l').forEach((row,i)=>enter(row,0,14,30+i*32));
    return;
  }
  if(before.view!==st.view){
    enter(panel,0,14);
    if(before.view==='search') enter($('navCard'),0,-8);
    const icon=document.querySelector('#tabs [aria-pressed="true"] svg');
    if(icon) move(icon,[
      {transform:'scale(.83)'},{transform:'scale(1.12)',offset:.54},{transform:'scale(1)'}
    ],310);
    return;
  }
  if(before.date!==selDate()){
    const direction=Math.sign(selDate()-before.date);
    enter(panel,36*direction,0);
    enter($('dateTitle'),10*direction,0);
    enter($('dayInfo'),8*direction,0);
    if(before.mon!==st.mon) enter($('strip'),26*direction,0);
  } else if(before.sub!==st.sub){
    enter(panel,0,8);
  }
}

// Измеряем видимую высоту перед перерисовкой. Это позволяет сменить
// раскрытую пару даже в середине перехода, не задерживая ввод заметки.
function toggleLesson(key){
  const heights=new Map();
  if(motionEnabled()){
    $('ls').querySelectorAll('.les').forEach(el=>heights.set(el.dataset.k,el.getBoundingClientRect().height));
  }
  st.open=st.open===key?null:key;
  renderList();
  paintStatus();
  const lessons=Array.from($('ls').querySelectorAll('.les'));
  const selected=lessons.find(el=>el.dataset.k===key);
  if(!selected) return;
  selected.querySelector('button').focus({preventScroll:true});
  const changes=lessons.map(el=>({el,from:heights.get(el.dataset.k),to:el.getBoundingClientRect().height}));
  changes.forEach(({el,from,to})=>{
    if(!from||Math.abs(from-to)<1) return;
    move(el,[{height:from+'px',overflow:'hidden'},{height:to+'px',overflow:'hidden'}],245);
  });
  const detail=selected.querySelector('.det');
  if(detail){
    const animation=enter(detail,0,-6,25);
    function reveal(){
      if(detail.isConnected && document.activeElement===selected.querySelector('button')){
        detail.scrollIntoView({block:'nearest',behavior:motionEnabled()?'smooth':'instant'});
      }
    }
    if(animation) animation.addEventListener('finish',reveal);
    else reveal();
  }
}

function dismissSheet(dialog){
  if(!dialog.open || dialog.classList.contains('closing')) return;
  if(!motionEnabled()){ dialog.close(); return }
  const start={transform:getComputedStyle(dialog).transform,opacity:getComputedStyle(dialog).opacity};
  dialog.classList.add('closing');
  const mobile=matchMedia('(max-width:600px), (pointer:coarse) and (max-height:520px)').matches;
  const exit=move(dialog,[
    start,
    {transform:mobile?'translateY(100%)':'translateY(12px) scale(.98)',opacity:0}
  ],175);
  function close(){
    dialog.classList.remove('closing');
    if(dialog.open) dialog.close();
  }
  exit.addEventListener('finish',close);
  exit.addEventListener('cancel',close);
}
document.querySelectorAll('dialog').forEach(dialog=>{
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    dismissSheet(dialog);
  });
});

// Горизонтальный жест управляет списком. Вертикальная прокрутка,
// масштабирование и жест назад у края остаются у браузера.
(function(){
  let touch=null;
  const app=$('app');
  function release(restore){
    if(!touch) return;
    const {el,offset}=touch;
    touch=null;
    el.style.removeProperty('transform');
    if(restore && offset) move(el,[{transform:'translateX('+offset+'px)'},{transform:'none'}],210);
  }
  app.addEventListener('touchstart',event=>{
    release(true);
    if(event.touches.length!==1 || st.view==='search') return;
    const start=event.touches[0];
    const strip=event.target.closest('#strip');
    if(!strip && !event.target.closest('#v-day,#v-week')) return;
    if(event.target.closest('textarea,input,select,.det') || start.clientX<=24 || start.clientX>=innerWidth-24) return;
    touch={x:start.clientX,y:start.clientY,el:strip?$('strip'):$('v-'+st.view),
      week:!!strip||st.view==='week',offset:0,locked:false};
  },{passive:true});
  app.addEventListener('touchmove',event=>{
    if(!touch) return;
    if(event.touches.length!==1){ release(true); return }
    const dx=event.touches[0].clientX-touch.x;
    const dy=event.touches[0].clientY-touch.y;
    if(!touch.locked){
      if(Math.max(Math.abs(dx),Math.abs(dy))<8) return;
      if(Math.abs(dx)<Math.abs(dy)*1.5){ release(false); return }
      touch.locked=true;
      stopMotion(touch.el);
    }
    if(motionEnabled()){
      touch.offset=58*Math.tanh(dx/132);
      touch.el.style.transform='translate3d('+touch.offset+'px,0,0)';
    }
  },{passive:true});
  app.addEventListener('touchcancel',()=>release(true),{passive:true});
  app.addEventListener('touchend',event=>{
    if(!touch) return;
    const {x,y,week,locked}=touch;
    const dx=event.changedTouches[0].clientX-x;
    const dy=event.changedTouches[0].clientY-y;
    if(!locked || Math.abs(dx)<56 || Math.abs(dx)<Math.abs(dy)*1.5){
      release(true); return;
    }
    release(false);
    if(event.cancelable) event.preventDefault();
    if(week) shiftWeek(dx<0?1:-1);
    else shiftDay(dx<0?1:-1);
    if(st.view==='week') window.scrollTo(0,0);
  },{passive:false});
})();
