"use strict";
/* ── отрисовка: статус ──────────────────────────────────── */
function paintHero(){
  var f=nowF();
  var lesson=cur||nxt;
  var same=lesson && lesson.ds===todayDs;
  $('st').textContent=cur ? 'Сейчас · '+(cur.i+1)+'-я пара' :
    same ? (endedToday?'Перемена':'Первая пара сегодня') : cntToday?'На сегодня всё':'Сегодня пар нет';
  var summary=lesson ? lesson.it.map(flat).join('\n') : '';
  if($('sub').textContent!==summary) $('sub').textContent=summary;
  var next=cur?nxt:lesson;
  var nextText=next ? (cur?'Далее · ':'')+
    (next.ds===todayDs?'':fmtFull(next.ds)+' · ')+hm(...T[next.i])+' МСК'+(cur?' · '+desc(next):'') : '';
  if($('nx').textContent!==nextText) $('nx').textContent=nextText;
  $('until').textContent=cur?'До конца':nxt?'До начала':'';
  $('cd').textContent=lesson?fmtRemain((cur?cur.e:nxt.s)-f):'';
  $('bar').classList.toggle('off',!cur);
  if(cur){
    $('barF').style.width=Math.max(0,Math.min(100,(f-cur.s)/(cur.e-cur.s)*100))+'%';
    maybeNotify(cur);
  }
  var title=lesson?lesson.it[0].title+' · 26КЮ5':'Расписание 26КЮ5';
  if(document.title!==title) document.title=title;
  // подсветка текущей пары в списке
  var nodes=document.querySelectorAll('#ls .l');
  for(var i=0;i<nodes.length;i++){
    var el=nodes[i];
    var on = !!cur && selDate()===todayDs && String(cur.i)===el.getAttribute('data-i');
    if(on!==el.classList.contains('now')) el.classList.toggle('now',on);
    var b=el.querySelector('.bar i');
    if(on&&!b){ el.querySelector('.b').insertAdjacentHTML('afterbegin','<div class="bar"><i></i></div>'); b=el.querySelector('.bar i') }
    if(!on&&b){ b.parentNode.remove(); b=null }
    if(on&&b) b.style.width=Math.min(100,Math.max(0,(f-cur.s)/(cur.e-cur.s)*100))+'%';
  }
}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* ── отрисовка: неделя/дни ──────────────────────────────── */
function renderNav(){
  var w=weekOf(st.mon);
  $('wl').textContent=fmtD(st.mon)+' – '+fmtD(st.mon+6*DAY)+' '+new Date(st.mon+6*DAY).getUTCFullYear();
  $('wr').textContent=w+'-я неделя · '+(w===1?'числитель':'знаменатель');
  $('todayBtn').disabled=st.view==='week'?st.mon===mondayOf(todayDs):selDate()===todayDs;
}
var days=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
function renderDays(){
  var ds=selDate();
  $('dy').innerHTML=days.map(function(name,i){
    var date=st.mon+i*DAY;
    return '<button aria-label="'+name+', '+fmtD(date)+'" aria-pressed="'+(i===st.day)+'" '+
      (date===todayDs?'aria-current="date" ':'')+'class="dbtn" data-d="'+i+'">'+
      DN[i]+'<b>'+new Date(date).getUTCDate()+'</b></button>';
  }).join('');
  $('dayInfo').textContent=(ds===todayDs?'Сегодня':days[st.day])+', '+fmtD(ds);
}
function renderList(){
  var ds=selDate(), wk=weekOf(ds), d=dow(ds), h='', isTod=ds===todayDs;
  var lessons=lessonsOf(ds);
  if(!lessons.length){ $('ls').innerHTML='<div class="muted">Занятий нет</div>'; return }
  for(var i=lessons[0].i;i<=lessons[lessons.length-1].i;i++){
    var it=items(d,i,wk);
    var now = isTod && cur && cur.i===i && cur.ds===ds;
    h+='<div class="l'+(it.length?'':' free')+(now?' now':'')+'" data-i="'+i+'">'+
       '<div class="t"><b>'+hm(T[i][0],T[i][1])+'</b><span>'+hm(Math.floor((T[i][0]*60+T[i][1]+PAIR)/60),(T[i][0]*60+T[i][1]+PAIR)%60)+'</span></div><div class="b">';
    if(!it.length){
      h+='<div class="none">Окно</div>';
    }else{
      for(var j=0;j<it.length;j++){
        var x=it[j], k=nkey(d,i,x), note=notes[k]||'';
        h+='<div class="les" style="--c:'+x.color+'" data-k="'+esc(k)+'">'+
             '<button class="lesson" aria-expanded="'+(st.open===k)+'">'+
             '<span class="subject">'+esc(x.title)+'</span><strong>'+esc(roomLabel(x.room))+'</strong>'+
             '<span class="meta">'+esc([x.g?x.g+'-я подгруппа':'',x.teacher,TYPE[x.type],x.note].filter(Boolean).join(' · '))+'</span>'+
             (note&&st.open!==k?'<span class="nb">'+esc(note)+'</span>':'')+'</button>'+
             (st.open===k?detail(x,note,k):'')+
           '</div>';
      }
    }
    h+='</div></div>';
  }
  $('ls').innerHTML=h;
  var bar='<div class="bar"><i style="width:0%"></i></div>';
  var nowEl=$('ls').querySelector('.l.now');
  if(nowEl) nowEl.querySelector('.b').insertAdjacentHTML('afterbegin',bar);
}
function detail(x,note,k){
  return '<div class="det" data-stop="1">'+
    '<div class="lbl">'+(x.w===0?'Каждую неделю':x.w+'-я неделя')+' · '+(x.g?x.g+'-я подгруппа':'Вся группа')+'</div>'+
    '<textarea aria-label="Заметка к паре" data-note="'+esc(k)+'" placeholder="Заметка или домашнее задание…">'+esc(note)+'</textarea>'+
    '<div class="acts">'+
      '<button data-act="copy">Скопировать</button>'+
      '<button data-act="search">Найти предмет</button>'+
      '<button data-act="close">Закрыть</button>'+
    '</div></div>';
}
function renderWeek(){
  var t=startOfDay(nowF()), rows='';
  rows+='<tr><th></th>';
  for(var i=0;i<6;i++){
    var ds=st.mon+i*DAY;
    rows+='<th class="'+(ds===t?'tod':'')+'">'+DN[i]+'<br><span style="font-weight:400">'+new Date(ds).getUTCDate()+'</span></th>';
  }
  rows+='</tr>';
  for(var p=0;p<T.length;p++){
    rows+='<tr><th>'+hm(T[p][0],T[p][1])+'</th>';
    for(var d=0;d<6;d++){
      var it=items(d,p,weekOf(st.mon+d*DAY));
      var ds2=st.mon+d*DAY, isNow = ds2===todayDs && cur && cur.i===p;
      var cls=(it.length?'':'empty')+(isNow?' cur':'');
      rows+='<td class="'+cls+'">';
      for(var j=0;j<it.length;j++){
        var x=it[j];
        rows+='<button class="gc" style="--c:'+x.color+'" data-gd="'+d+'" data-gp="'+p+'" data-gj="'+j+'">'+
              '<b>'+(x.g?x.g+' · ':'')+esc(x.title)+'</b>'+
              '<span>'+esc(x.room)+'</span></button>';
      }
      rows+='</td>';
    }
    rows+='</tr>';
  }
  $('grid').innerHTML=rows;
  var agenda='';
  for(var day=0;day<6;day++){
    var date=st.mon+day*DAY;
    agenda+='<h2>'+days[day]+', '+fmtD(date)+'</h2>';
    lessonsOf(date).forEach(function(l){
      l.it.forEach(function(x,j){
        agenda+='<button class="gc" data-gd="'+day+'" data-gp="'+l.i+'" data-gj="'+j+'">'+
          '<time>'+hm(...T[l.i])+'</time><b>'+esc(x.title)+(x.g?' · подгр. '+x.g:'')+'</b><span>'+esc(x.room)+'</span></button>';
      });
    });
  }
  $('agenda').innerHTML=agenda;
}
var INDEX=[];
S.forEach(function(day,d){day.forEach(function(pair,i){pair.forEach(function(x){INDEX.push({d:d,i:i,x:x})})})});
function renderSearch(){
  var q=st.q.trim().toLowerCase(), out=$('res');
  if(!q){ out.innerHTML='<div class="muted">Поиск по обеим неделям · '+(st.sub?'подгруппа '+st.sub:'обе подгруппы')+'</div>'; return }
  var hits=INDEX.filter(function(r){
    if(st.sub && r.x.g && r.x.g!==st.sub) return false;
    return (r.x.title+' '+r.x.teacher+' '+r.x.room+' '+TYPE[r.x.type]).toLowerCase().indexOf(q)>=0;
  });
  if(!hits.length){ out.innerHTML='<div class="muted">Ничего не нашлось.</div>'; return }
  hits.sort(function(a,b){return a.d-b.d||a.i-b.i});
  out.innerHTML=hits.map(function(r){
    var w=r.x.w===0?'каждая':r.x.w+'-я';
    return '<button class="res" data-ix="'+INDEX.indexOf(r)+'">'+
      '<span class="w"><b>'+DN[r.d]+'</b>'+hm(T[r.i][0],T[r.i][1])+'<br>'+(r.i+1)+' пара</span>'+
      '<span class="z"><b>'+hi(r.x.title,q)+'</b>'+
      '<span class="m">'+hi([r.x.teacher,r.x.room].filter(Boolean).join(' · '),q)+
      ' · '+w+' неделя'+(r.x.g?' · '+r.x.g+' подгр.':'')+'</span></span></button>';
  }).join('');
}
function hi(s,q){
  var i=s.toLowerCase().indexOf(q);
  if(i<0) return esc(s);
  return esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length));
}
function renderBells(){
  $('bellList').innerHTML=T.map(function(t,i){
    var e=(t[0]*60+t[1]+PAIR);
    return '<div class="bell"><span style="color:var(--tx)">'+(i+1)+' пара</span><span>'+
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
  var tb=document.querySelectorAll('#tabs button');
  for(var i=0;i<tb.length;i++) tb[i].setAttribute('aria-pressed',tb[i].dataset.v===st.view);
  renderNav(); renderDays();
  if(st.view==='day') renderList();
  if(st.view==='week') renderWeek();
  if(st.view==='search') renderSearch();
  renderSettings(); paintHero();
}

