"use strict";

function esc(s){
  return String(s).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];
  });
}
function clockTime(ds){
  var date=new Date(ds);
  return hm(date.getUTCHours(),date.getUTCMinutes());
}
const pin='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/></svg>';
const expand='<svg class="expand" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const check='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>';
let focusKey='';
function paintStatus(){
  if(cur) maybeNotify(cur);
  if(st.view!=='day') return;
  const lesson=cur||nxt, now=nowF();
  $('focusLesson').hidden=!lesson;
  if(!lesson) return;
  const key=[todayDs,lesson.s,st.sub,!!cur].join('/');
  if(key!==focusKey){
    const previous=lessonsOf(todayDs).filter(l=>l.e<=now).pop();
    const breakTime=!cur&&previous&&lesson.ds===todayDs;
    const state=cur?'Сейчас · '+(cur.i+1)+'-я пара':breakTime?'Перемена':
      lesson.ds===todayDs?'Сегодня · первая пара':lesson.ds===todayDs+DAY?'Завтра, '+fmtD(lesson.ds):fmtFull(lesson.ds);
    $('focusState').textContent=state;
    $('focusLesson').classList.toggle('inClass',!!cur);
    $('focusTime').textContent=clockTime(lesson.s)+' – '+clockTime(lesson.e);
    const sameSubject=lesson.it.length>1&&lesson.it.every(x=>x.title===lesson.it[0].title);
    $('focusBody').innerHTML=sameSubject?
      '<strong class="sharedSubject">'+esc(lesson.it[0].title)+'</strong><span class="sharedRooms">'+
      lesson.it.map(x=>'<span>'+x.g+'-я подгр. <b>'+esc(x.room)+'</b></span>').join('')+'</span>':
      lesson.it.map(x=>
      '<span class="focusSubject">'+
      (lesson.it.length>1?'<span class="groupIndex" aria-label="Подгруппа '+x.g+'">'+x.g+'<small> подгр.</small></span>':'')+
      '<strong>'+esc(x.title)+'</strong><span class="place">'+pin+esc(x.room)+'</span></span>'+
      (lesson.it.length===1 && x.teacher?'<span class="focusTeacher">'+esc(x.teacher)+'</span>':'')
    ).join('');
    $('timerLabel').textContent=cur?'До конца':'До начала';
    $('focusLink').textContent='К паре';
    $('track').hidden=!cur&&!breakTime;
    $('focusLesson').dataset.start=cur?cur.s:breakTime?previous.e:lesson.s;
    if(focusKey) enter($('focusBody'),0,8);
    focusKey=key;
  }
  const end=cur?lesson.e:lesson.s;
  $('timer').textContent=fmtRemain(end-now);
  if(!$('track').hidden){
    const start=Number($('focusLesson').dataset.start);
    $('track').firstElementChild.style.transform='scaleX('+Math.min(1,Math.max(0,(now-start)/(end-start)))+')';
  }
  $('ls').querySelectorAll('.l').forEach(row=>{
    const i=+row.dataset.i, ds=selDate();
    const current=ds===lesson.ds && i===lesson.i;
    row.classList.toggle('now',current&&!!cur);
    row.classList.toggle('next',current&&!cur);
    row.classList.toggle('done',pairEnd(ds,i)<=now);
  });
}
function countLabel(n){
  const mod=n%10;
  return n+' '+(n%100>=11 && n%100<=14?'пар':mod===1?'пара':mod>=2&&mod<=4?'пары':'пар');
}

function weekButtons(mon,weekly){
  return days.map(function(name,i){
    var day=mon+i*DAY;
    return '<button aria-label="'+name+', '+dateTitle(day)+'" aria-pressed="'+(!weekly&&i===st.day)+'" '+
      (day===todayDs?'aria-current="date" ':'')+'class="dbtn" data-d="'+i+'">'+
      DN[i]+'<b>'+new Date(day).getUTCDate()+'</b></button>';
  }).join('');
}
function renderNav(){
  var ds=selDate(), weekly=st.view==='week';
  var date=weekly?st.mon:ds;
  $('dateTitle').textContent=weekTitle(st.mon);
  $('dateInput').value=new Date(date).toISOString().slice(0,10);
  $('dy').innerHTML=weekButtons(st.mon,weekly);
  var offset=(st.mon-mondayOf(todayDs))/(7*DAY);
  var title;
  if(weekly){
    title=offset===0?'Эта неделя':offset===1?'Следующая неделя':offset===-1?'Прошлая неделя':'Расписание';
  } else {
    title=days[st.day];
    if(Math.abs(ds-todayDs)<=DAY) title=relativeDate(ds)+', '+title.toLowerCase();
  }
  var year=new Date(date).getUTCFullYear();
  if(year!==new Date(todayDs).getUTCFullYear()) title+=' · '+year;
  $('dayInfo').textContent=title;
  const total=weekly?days.reduce((sum,_,i)=>sum+lessonsOf(st.mon+i*DAY).length,0):lessonsOf(ds).length;
  $('dayCount').textContent=total?countLabel(total):'';
  $('todayBtn').hidden=weekly?offset===0:ds===todayDs;
}

function lessonButton(x,d,i){
  var k=nkey(d,i,x), note=notes[k]||'', open=st.open===k;
  var group=x.g&&!st.sub?x.g+'-я подгруппа':'';
  var meta=[x.teacher,TYPE[x.type]].filter(Boolean).join(' · ');
  return '<div class="les" data-k="'+esc(k)+'">'+
    '<button class="lesson" aria-expanded="'+open+'">'+
      '<span class="subject">'+esc(x.title)+'</span>'+expand+
      '<span class="location"><span class="room">'+pin+esc(roomLabel(x.room))+'</span>'+esc(group)+'</span>'+
      '<span class="meta">'+esc(meta)+'</span>'+
      (note&&!open?'<span class="nb">'+esc(note)+'</span>':'')+
    '</button>'+(open?detail(x,note,k):'')+'</div>';
}
function renderList(){ $('ls').innerHTML=listMarkup(selDate()) }
function listMarkup(ds){
  var lessons=lessonsOf(ds);
  if(!lessons.length){
    let next=ds+DAY;
    while(next<=ds+14*DAY&&!lessonsOf(next).length) next+=DAY;
    return '<div class="empty"><h3>Свободный день</h3>'+
      (next<=ds+14*DAY?'<button class="nextStudy" data-date="'+next+'">Пары на '+dateTitle(next)+' →</button>':'')+'</div>';
  }
  var html='';
  for(var i=lessons[0].i;i<=lessons[lessons.length-1].i;i++){
    var list=items(dow(ds),i,weekOf(ds));
    html+='<div class="l" data-i="'+i+'">'+
      '<div class="time">'+clockTime(pairStart(ds,i))+'<span>'+clockTime(pairEnd(ds,i))+'</span></div>'+
      '<div class="rail" aria-hidden="true"><i>'+check+'</i></div><div class="classes">'+
      (list.length?list.map(x=>lessonButton(x,dow(ds),i)).join(''):'<p>Окно</p>')+
      '</div></div>';
  }
  return html;
}
function detail(x,note,k){
  var info=[x.w?'Раз в две недели':'Каждую неделю',x.note,x.g?x.g+'-я подгруппа':'Вся группа'];
  return '<div class="det">'+
    '<div class="meta">'+esc(info.filter(Boolean).join(' · '))+'</div>'+
    '<textarea aria-label="Заметка к паре" data-note="'+esc(k)+'" placeholder="Задание или заметка…">'+esc(note)+'</textarea>'+
    '<div class="acts">'+
      '<button data-act="copy">Копировать</button>'+
      '<button data-act="search">Найти предмет</button>'+
      '<button data-act="close">Закрыть</button>'+
    '</div></div>';
}

function renderWeek(){ $('agenda').innerHTML=weekMarkup(st.mon) }
function weekMarkup(mon){
  return days.map(function(name,d){
    var ds=mon+d*DAY;
    var lessons=lessonsOf(ds);
    var html='<section class="weekDay"><h3><button data-d="'+d+'"'+(ds===todayDs?' aria-current="date"':'')+'>'+
      name+', '+fmtD(ds)+'<span>'+(lessons.length?countLabel(lessons.length):'')+expand+'</span></button></h3>';
    lessons.forEach(function(l){
      html+='<div class="slot'+(cur && l.s===cur.s?' live':'')+'"><time>'+clockTime(l.s)+'</time><div>';
      l.it.forEach(function(x,j){
        html+='<button class="gc" data-gd="'+d+'" data-gp="'+l.i+'" data-gj="'+j+'">'+
          '<span>'+esc(x.title)+(x.g&&!st.sub?' <small>· подгр. '+x.g+'</small>':'')+'</span>'+
          '<span class="room">'+esc(x.room)+'</span></button>';
      });
      html+='</div></div>';
    });
    if(!lessons.length) html+='<p>Свободный день</p>';
    return html+'</section>';
  }).join('');
}

var INDEX=[];
S.forEach(function(day,d){
  day.forEach(function(pair,i){
    pair.forEach(function(x){ INDEX.push({d:d,i:i,x:x}) });
  });
});
function renderSearch(){
  var q=st.q.trim().toLowerCase(), out=$('res');
  var start=st.view==='search'&&previousView==='week'?st.mon:selDate();
  var range=fmtD(start)+' – '+fmtD(start+13*DAY);
  var caption='<p class="meta">'+range+' · '+(st.sub?'подгруппа '+st.sub:'обе подгруппы')+'</p>';
  if(!q){
    var subjects=Array.from(new Set(INDEX.filter(r=>!st.sub||!r.x.g||st.sub===r.x.g).map(r=>r.x.title)));
    out.innerHTML=caption+'<h2>Предметы</h2><div class="suggestions">'+subjects.sort((a,b)=>a.localeCompare(b,'ru')).map(function(title){
      return '<button data-query="'+esc(title)+'">'+esc(title)+'</button>';
    }).join('')+'</div>';
    return;
  }
  var results=[];
  for(var day=0;day<14;day++){
    var ds=start+day*DAY;
    lessonsOf(ds).forEach(function(l){
      l.it.forEach(function(x){
        if(![x.title,x.teacher,x.room,TYPE[x.type]].join(' ').toLowerCase().includes(q)) return;
        var index=INDEX.findIndex(r=>r.x===x);
        var meta=[x.teacher,roomLabel(x.room),x.g&&!st.sub?x.g+'-я подгруппа':''].filter(Boolean).join(' · ');
        results.push('<button class="res" data-ix="'+index+'" data-date="'+ds+'">'+
          '<span>'+fmtFull(ds)+'<span class="meta">'+clockTime(l.s)+'</span></span>'+
          '<span><b>'+hi(x.title,q)+'</b><span class="meta">'+hi(meta,q)+'</span></span></button>');
      });
    });
  }
  out.innerHTML=caption+(results.join('')||'<p class="empty">Ничего не найдено</p>');
}

function hi(s,q){
  var i=s.toLowerCase().indexOf(q);
  if(i<0) return esc(s);
  return esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length));
}
function renderBells(){
  $('bellList').innerHTML=T.map(function(t,i){
    var e=(t[0]*60+t[1]+PAIR);
    return '<div class="bell"><span>'+(i+1)+' пара</span><span>'+
           hm(t[0],t[1])+' – '+hm(Math.floor(e/60),e%60)+'</span></div>';
  }).join('');
  $('desktopBells').innerHTML=$('bellList').innerHTML;
}
function renderSettings(){
  var bs=document.querySelectorAll('#set [data-th]');
  for(var i=0;i<bs.length;i++) bs[i].className='sbtn'+(bs[i].getAttribute('data-th')===st.theme?' on':'');
  $('group').value=st.sub;
  var N=window.Notification;
  var ok = !!N && N.permission==='granted';
  var b=$('ntf');
  b.textContent = st.notify&&ok ? 'Включены' : 'Выключены';
  b.className='sbtn'+(st.notify&&ok?' on':'');
}

/* ── полная перерисовка ─────────────────────────────────── */
function render(){
  $('v-day').hidden   = st.view!=='day';
  $('v-week').hidden  = st.view!=='week';
  $('v-search').hidden= st.view!=='search';
  $('liveArea').hidden=st.view!=='day';
  $('navCard').hidden = st.view==='search';
  $('app').dataset.view=st.view;
  var tb=document.querySelectorAll('#tabs [data-v]');
  for(var i=0;i<tb.length;i++) tb[i].setAttribute('aria-pressed',tb[i].dataset.v===st.view);
  renderNav();
  if(st.view==='day') renderList();
  if(st.view==='week') renderWeek();
  if(st.view==='search') renderSearch();
  renderSettings(); paintStatus();
  animateSchedule();
}

