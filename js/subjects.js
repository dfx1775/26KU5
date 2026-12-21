"use strict";
var TYPE = {'лб':'лабораторная','пр':'практика','лекция':'лекция','':'занятие'};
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
              teacher:o.p||'',room:o.r||''};
    });
  });
});


/* «8-807б» -> «ауд. 8-807б»; «л/б ПГУ» и пустое значение — без префикса «ауд.» */
function roomLabel(r){
  if(!r) return '';
  return /^\d/.test(r) ? 'ауд. '+r : r;
}
function keyParts(k){
  var parts=k.split(':');
  return {d:+parts[0],i:+parts[1],title:parts.slice(2,-3).join(':')};
}
