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
function paintStatus(){
  if(cur) maybeNotify(cur);
  if(st.view!=='day') return;
  var today=selDate()===todayDs;
  var active=cur||nxt;
  var now=nowF();
  var nextDay=today && !cur && nxt && nxt.ds!==todayDs;
  $('upcoming').hidden=!nextDay;
  if(nextDay){
    var label=relativeDate(nxt.ds)+' в '+clockTime(nxt.s);
    var titles=Array.from(new Set(nxt.it.map(x=>x.title)));
    var text=label+' · через '+fmtRemain(nxt.s-now);
    var subjects=titles.join(' / ');
    if($('nextSubjects').textContent!==subjects) $('nextSubjects').textContent=subjects;
    if($('nextLabel').textContent!==text) $('nextLabel').textContent=text;
  }
  document.querySelectorAll('#ls .l').forEach(function(row){
    var slot=today && active && active.ds===todayDs && active.i===+row.dataset.i;
    var status=row.querySelector('.status');
    row.classList.toggle('now',!!slot && !!cur);
    status.hidden=!slot;
    if(slot){
      status.textContent=cur ? 'До конца '+fmtRemain(cur.e-now) : 'Начало через '+fmtRemain(nxt.s-now);
      if(cur) row.style.setProperty('--progress',Math.max(0,Math.min(100,(now-cur.s)/(cur.e-cur.s)*100))+'%');
    }
  });
}

function renderNav(){
  var ds=selDate(), weekly=st.view==='week';
  var date=weekly?st.mon:ds;
  $('dateTitle').textContent=weekly?weekTitle(st.mon):dateTitle(ds);
  $('dateInput').value=new Date(date).toISOString().slice(0,10);
  $('dy').innerHTML=days.map(function(name,i){
    var day=st.mon+i*DAY;
    return '<button aria-label="'+name+', '+dateTitle(day)+'" aria-pressed="'+(!weekly&&i===st.day)+'" '+
      (day===todayDs?'aria-current="date" ':'')+'class="dbtn" data-d="'+i+'">'+
      DN[i]+'<b>'+new Date(day).getUTCDate()+'</b></button>';
  }).join('');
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
  $('todayBtn').hidden=weekly?offset===0:ds===todayDs;
}

function lessonButton(x,d,i){
  var k=nkey(d,i,x), note=notes[k]||'', open=st.open===k;
  var group=x.g&&!st.sub?x.g+'-я подгр.':'';
  var meta=[group,x.teacher,TYPE[x.type]].filter(Boolean).join(' · ');
  return '<div class="les" data-k="'+esc(k)+'">'+
    '<button class="lesson" aria-expanded="'+open+'">'+
      '<span class="subject">'+esc(x.title)+'</span>'+
      '<span class="room" aria-label="'+esc(roomLabel(x.room))+'">'+esc(x.room)+'</span>'+
      '<span class="meta">'+esc(meta)+'</span>'+
      (note&&!open?'<span class="nb">'+esc(note)+'</span>':'')+
    '</button>'+(open?detail(x,note,k):'')+'</div>';
}
function renderList(){
  var ds=selDate(), lessons=lessonsOf(ds);
  if(!lessons.length){ $('ls').innerHTML='<p class="empty">Занятий нет</p>'; return }
  var html='';
  for(var i=lessons[0].i;i<=lessons[lessons.length-1].i;i++){
    var list=items(st.day,i,weekOf(ds));
    html+='<div class="l" data-i="'+i+'">'+
      '<div class="time">'+clockTime(pairStart(ds,i))+'<span>'+clockTime(pairEnd(ds,i))+'</span></div>'+
      '<div class="classes"><div class="status" hidden></div>'+
      (list.length?list.map(x=>lessonButton(x,st.day,i)).join(''):'<p>Окно</p>')+
      '</div></div>';
  }
  $('ls').innerHTML=html;
}
function detail(x,note,k){
  var info=[x.w?'Раз в две недели':'Каждую неделю',x.note,x.g?x.g+'-я подгруппа':'Вся группа'];
  return '<div class="det">'+
    '<div class="meta">'+esc(info.filter(Boolean).join(' · '))+'</div>'+
    '<textarea aria-label="Заметка к паре" data-note="'+esc(k)+'" placeholder="Заметка к паре">'+esc(note)+'</textarea>'+
    '<div class="acts">'+
      '<button data-act="copy">Копировать</button>'+
      '<button data-act="search">Найти предмет</button>'+
      '<button data-act="close">Закрыть</button>'+
    '</div></div>';
}

function renderWeek(){
  $('agenda').innerHTML=days.map(function(name,d){
    var ds=st.mon+d*DAY;
    var lessons=lessonsOf(ds);
    var html='<section class="weekDay"><h3><button data-d="'+d+'"'+(ds===todayDs?' aria-current="date"':'')+'>'+
      name+', '+fmtD(ds)+'</button></h3>';
    lessons.forEach(function(l){
      html+='<div class="slot'+(cur && l.s===cur.s?' live':'')+'"><time>'+clockTime(l.s)+'</time><div>';
      l.it.forEach(function(x,j){
        html+='<button class="gc" data-gd="'+d+'" data-gp="'+l.i+'" data-gj="'+j+'">'+
          '<span>'+esc(x.title)+(x.g&&!st.sub?' <small>('+x.g+')</small>':'')+'</span>'+
          '<span class="room">'+esc(x.room)+'</span></button>';
      });
      html+='</div></div>';
    });
    if(!lessons.length) html+='<p>Занятий нет</p>';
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

