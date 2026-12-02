"use strict";
/* ── оформление предметов ───────────────────────────────── */
var CLR = {
  'Математика':'#2f6fed','Физика':'#8b5cf6','Информатика':'#0ea5e9',
  'Иностранный язык':'#f59e0b','Литература':'#ec4899','Русский язык':'#e11d48',
  'История':'#a16207','Обществознание':'#0d9488','География':'#16a34a',
  'Физическая культура':'#ea580c','Кураторский час':'#64748b',
  'Индивидуальный проект':'#7c3aed'
};
function colorOf(t){
  if(CLR[t]) return CLR[t];
  var h=0,i; for(i=0;i<t.length;i++) h=(h*31+t.charCodeAt(i))%360;
  return 'hsl('+h+',62%,52%)';
}
var TYPE = {'лб':'лабораторная','пр':'практика','лекция':'лекция','':'занятие'};
var TYPS = {'лб':'лб','пр':'пр','лекция':'лек','':'—'};
function parseName(name){
  var m = /^([^(]+?)\s*\(([^)]*)\)\s*$/.exec(name);
  if(!m) return {title:name,type:'',note:''};
  var parts = m[2].split(',').map(function(s){return s.trim()});
  return {title:m[1].trim(), type:parts[0]||'', note:parts.slice(1).join(', ')};
}
/* разбор данных один раз */
var S = DATA.map(function(day){
  return day.map(function(pair){
    return pair.map(function(o){
      var p = parseName(o.n);
      return {w:o.w,g:o.g,full:o.n,title:p.title,type:p.type,note:p.note,
              teacher:o.p||'',room:o.r||'',color:colorOf(p.title)};
    });
  });
});


/* «8-807б» -> «ауд. 8-807б»; «л/б ПГУ» и пустое значение — без префикса «ауд.» */
function roomLabel(r){
  if(!r) return '';
  return /^\d/.test(r) ? 'ауд. '+r : r;
}
/* ключ заметки: день:пара:предмет:преподаватель (предмет может содержать «:») */
function keyParts(k){
  var a=k.indexOf(':'), b=k.indexOf(':',a+1), c=k.lastIndexOf(':');
  return {d:+k.slice(0,a), i:+k.slice(a+1,b), title:k.slice(b+1,c), teacher:k.slice(c+1)};
}
