"use strict";
/* ── состояние ──────────────────────────────────────────── */
var $ = function(id){return document.getElementById(id)};
var st = {mon:null,day:0,sub:0,view:'day',theme:'auto',notify:false,q:'',open:null};
try{
  var ls = localStorage;
  st.sub    = +ls.getItem('r26.sub')||0;
  st.theme  = ls.getItem('r26.theme')||'auto';
  st.notify = ls.getItem('r26.notify')==='1';
}catch(e){}
function save(k,v){try{localStorage.setItem('r26.'+k,v)}catch(e){}}
function loadNotes(){try{return JSON.parse(localStorage.getItem('r26.notes')||'{}')}catch(e){return {}}}
function saveNotes(o){try{localStorage.setItem('r26.notes',JSON.stringify(o))}catch(e){}}
var notes = loadNotes();
if(!notes || typeof notes!=='object' || Array.isArray(notes)) notes={};
if(![0,1,2].includes(st.sub)) st.sub=0;
if(!['auto','light','dark'].includes(st.theme)) st.theme='auto';


// Разделяем совпадающие пары, сохраняя прежнюю заметку у обеих подгрупп.
function nkey(d,i,it){
  return [d,i,it.title,it.teacher,it.w,it.g].join(':');
}
S.forEach(function(day,d){
  day.forEach(function(pair,i){
    pair.forEach(function(x){
      var old=[d,i,x.title,x.teacher].join(':');
      var key=nkey(d,i,x);
      if(typeof notes[old]==='string' && !(key in notes)) notes[key]=notes[old];
    });
    pair.forEach(function(x){ delete notes[[d,i,x.title,x.teacher].join(':')] });
  });
});

/* ── выборки ────────────────────────────────────────────── */
function items(d,i,wk){
  return ((S[d]||[])[i]||[]).filter(function(x){
    return (x.w===0||x.w===wk) && (st.sub===0||x.g===0||x.g===st.sub);
  });
}
function lessonsOf(ds){
  if(dow(ds)>5) return [];
  var d=dow(ds), wk=weekOf(ds), out=[];
  for(var i=0;i<T.length;i++){
    var it=items(d,i,wk);
    if(it.length) out.push({i:i,ds:ds,s:pairStart(ds,i),e:pairEnd(ds,i),it:it});
  }
  return out;
}
function flat(it){return it.title+(it.g?' ('+it.g+' подгр.)':'')+(it.room?' · '+roomLabel(it.room):'')}
function desc(l){return l.it.map(flat).join('  /  ')}
function selDate(){return st.mon+st.day*DAY}

/* ── текущий момент ─────────────────────────────────────── */
var cur=null,nxt=null,cntToday=0,todayDs=0,endedToday=false;
function computeNow(){
  var f=nowF(); todayDs=startOfDay(f);
  cur=null;nxt=null;cntToday=0;endedToday=false;
  for(var k=0;k<21;k++){
    var ds0=todayDs+k*DAY, day=lessonsOf(ds0);
    for(var j=0;j<day.length;j++){
      var l=day[j];
      if(f>=l.s&&f<l.e) cur=l;
      else if(l.s>f && !nxt) nxt=l;
      if(k===0){ cntToday++; if(l.e<=f) endedToday=true }
    }
    if(nxt) break;
  }
}

