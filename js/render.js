"use strict";
/* ── отрисовка: статус ──────────────────────────────────── */
function paintHero(){
  var f=nowF();
  var eSt=$('st'),eCd=$('cd'),eSub=$('sub'),eNx=$('nx'),eBar=$('bar'),eBarF=$('barF');
  var d=new Date(f);
  $('hd').textContent=fmtFull(todayDs)+' · '+hm(d.getUTCHours(),d.getUTCMinutes())+':'+('0'+(d.getUTCSeconds())).slice(-2);

  var title='Расписание 26КЮ5';
  if(cur){
    eSt.textContent='Идёт '+(cur.i+1)+' пара';
    eCd.className='live';
    eCd.textContent=fmtRemain(cur.e-f);
    eSub.innerHTML='До конца пары · <b>'+esc(desc(cur))+'</b>';
    eNx.textContent = nxt ? 'Дальше: '+(nxt.ds===todayDs?'':DN[dow(nxt.ds)]+', ')+hm(T[nxt.i][0],T[nxt.i][1])+' — '+desc(nxt)
                          : 'Это последняя пара на ближайшее время';
    eBar.className='bar';
    eBarF.style.width=Math.min(100,Math.max(0,(f-cur.s)/(cur.e-cur.s)*100))+'%';
    title=fmtRemain(cur.e-f)+' · '+cur.it[0].title;
    maybeNotify(cur);
  }else if(nxt){
    var same=nxt.ds===todayDs, allDone=cntToday>0&&f>=lastEnd, what;
    if(same) what = endedToday ? 'Перемена' : 'До первой пары';
    else if(allDone) what = 'На сегодня всё';
    else if(cntToday===0) what = 'Сегодня пар нет';
    else what = 'Пар сейчас нет';
    eSt.textContent=what;
    eCd.className='free';
    eCd.textContent=fmtRemain(nxt.s-f);
    eSub.innerHTML='До начала '+(nxt.i+1)+' пары'+(same?'':' ('+DN[dow(nxt.ds)]+', '+fmtD(nxt.ds)+')')+
                   ' в '+hm(T[nxt.i][0],T[nxt.i][1])+' · <b>'+esc(desc(nxt))+'</b>';
    eNx.textContent = after ? 'Потом: '+(after.ds===nxt.ds?'':DN[dow(after.ds)]+', ')+hm(T[after.i][0],T[after.i][1])+' — '+desc(after) : '';
    eBar.className='bar off'; eBarF.style.width='0%';
    title=fmtRemain(nxt.s-f)+' · '+nxt.it[0].title;
  }else{
    eSt.textContent='Пар нет';
    eCd.className='free'; eCd.textContent='Свободно';
    eSub.textContent=''; eNx.textContent='';
    eBar.className='bar off'; eBarF.style.width='0%';
  }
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
  $('wl').textContent='Неделя '+w;
  $('wr').textContent=fmtD(st.mon)+' – '+fmtD(st.mon+5*DAY)+' · '+(w===1?'числитель':'знаменатель');
  $('wk').innerHTML=
    '<button class="chip'+(w===1?' on':'')+'" data-w="1"><i class="dot" style="background:var(--y)"></i>1 неделя</button>'+
    '<button class="chip'+(w===2?' on':'')+'" data-w="2"><i class="dot" style="background:var(--g)"></i>2 неделя</button>';
}
function renderDays(){
  var t=startOfDay(nowF()), h='';
  for(var i=0;i<6;i++){
    var ds=st.mon+i*DAY, sel=i===st.day, tod=ds===t;
    h+='<button class="dbtn'+(sel?' on':'')+(tod?' tod':'')+'" data-d="'+i+'">'+
       '<b>'+DN[i]+'</b><span>'+new Date(ds).getUTCDate()+'</span></button>';
  }
  $('dy').innerHTML=h;
  var i2=st.mon+st.day*DAY;
  $('dayInfo').textContent=fmtFull(i2)+' · '+(i2===t?'сегодня':(i2<t?'прошло':'скоро'));
  $('todayBtn').disabled = st.mon===baseMonday() && st.day===(dow(t)>5?0:dow(t));
}
function renderList(){
  var ds=selDate(), wk=weekOf(ds), d=dow(ds), h='', isTod=ds===todayDs;
  if(d>5){ $('ls').innerHTML='<div class="muted">Воскресенье — пар нет.</div>'; return }
  for(var i=0;i<T.length;i++){
    var it=items(d,i,wk);
    var now = isTod && cur && cur.i===i && cur.ds===ds;
    h+='<div class="l'+(it.length?'':' free')+(now?' now':'')+'" data-i="'+i+'">'+
       '<div class="t"><b>'+hm(T[i][0],T[i][1])+'</b><span>'+hm(Math.floor((T[i][0]*60+T[i][1]+PAIR)/60),(T[i][0]*60+T[i][1]+PAIR)%60)+'</span></div><div class="b">';
    if(!it.length){
      h+='<div class="none">нет пары</div>';
    }else{
      for(var j=0;j<it.length;j++){
        var x=it[j], k=nkey(d,i,x), note=notes[k]||'';
        h+='<div class="les" style="--c:'+x.color+'" data-k="'+esc(k)+'">'+
             '<div class="n">'+(x.g?'<span class="tag s">'+x.g+' подгр.</span>':'')+esc(x.title)+
               (x.type?'<span class="tag">'+TYPS[x.type]+'</span>':'')+
               (x.note?'<span class="tag n">'+esc(x.note)+'</span>':'')+'</div>'+
             '<div class="m">'+esc([x.teacher,roomLabel(x.room)].filter(Boolean).join(' · '))+'</div>'+
             (note&&st.open!==k?'<div class="nb">📝 '+esc(note)+'</div>':'')+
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
    '<dl>'+
      '<dt>Предмет</dt><dd>'+esc(x.title)+'</dd>'+
      '<dt>Вид</dt><dd>'+esc(TYPE[x.type]||'занятие')+(x.note?' · '+esc(x.note):'')+'</dd>'+
      '<dt>Преподаватель</dt><dd>'+esc(x.teacher||'—')+'</dd>'+
      '<dt>Аудитория</dt><dd>'+esc(x.room||'—')+'</dd>'+
      '<dt>Подгруппа</dt><dd>'+(x.g?x.g+' из 2':'вся группа')+'</dd>'+
      '<dt>Недели</dt><dd>'+(x.w===0?'каждую неделю':x.w+'-я неделя')+'</dd>'+
    '</dl>'+
    '<div class="lbl">Заметка / ДЗ</div>'+
    '<textarea data-note="'+esc(k)+'" placeholder="Что задали, что взять с собой…">'+esc(note)+'</textarea>'+
    '<div class="acts">'+
      '<button data-act="copy">Скопировать</button>'+
      '<button data-act="search">Похожие</button>'+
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
        rows+='<span class="gc" style="--c:'+x.color+'" data-gd="'+d+'" data-gp="'+p+'" data-gj="'+j+'">'+
              '<b>'+(x.g?x.g+'│':'')+esc(x.title)+'</b>'+
              '<span>'+esc(x.room)+'</span></span>';
      }
      rows+='</td>';
    }
    rows+='</tr>';
  }
  $('grid').innerHTML=rows;
  var seen={},lg='';
  S.forEach(function(day){day.forEach(function(pair){pair.forEach(function(x){
    if(seen[x.title])return; seen[x.title]=1;
    lg+='<span><i class="dot" style="background:'+x.color+'"></i>'+esc(x.title)+'</span>';
  })})});
  $('legend').innerHTML=lg;
}
var INDEX=[];
S.forEach(function(day,d){day.forEach(function(pair,i){pair.forEach(function(x){INDEX.push({d:d,i:i,x:x})})})});
function renderSearch(){
  var q=st.q.trim().toLowerCase(), out=$('res');
  if(!q){ out.innerHTML='<div class="muted">Введите запрос — поиск идёт по обоим неделям, всем дням и подгруппам.</div>'; return }
  var hits=INDEX.filter(function(r){
    return (r.x.title+' '+r.x.teacher+' '+r.x.room+' '+r.x.type).toLowerCase().indexOf(q)>=0;
  });
  if(!hits.length){ out.innerHTML='<div class="muted">Ничего не нашлось.</div>'; return }
  hits.sort(function(a,b){return a.d-b.d||a.i-b.i});
  out.innerHTML=hits.map(function(r){
    var w=r.x.w===0?'каждую':r.x.w+'-ю';
    return '<div class="res" data-ix="'+INDEX.indexOf(r)+'">'+
      '<div class="w"><b>'+DN[r.d]+'</b>'+hm(T[r.i][0],T[r.i][1])+'<br>'+(r.i+1)+' пара</div>'+
      '<div class="z"><div class="n">'+hi(r.x.title,q)+'</div>'+
      '<div class="m">'+hi([r.x.teacher,r.x.room].filter(Boolean).join(' · '),q)+
      ' · '+w+' неделя'+(r.x.g?' · '+r.x.g+' подгр.':'')+'</div></div></div>';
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
  var sb=document.querySelectorAll('#set [data-sub]');
  for(var j=0;j<sb.length;j++) sb[j].className='sbtn'+(+sb[j].getAttribute('data-sub')===st.sub?' on':'');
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
  for(var i=0;i<tb.length;i++) tb[i].className = tb[i].getAttribute('data-v')===st.view?'on':'';
  renderNav(); renderDays();
  if(st.view==='day') renderList();
  if(st.view==='week') renderWeek();
  if(st.view==='search') renderSearch();
  renderSettings(); paintHero();
}

