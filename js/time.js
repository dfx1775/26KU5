"use strict";
/* ── время ──────────────────────────────────────────────── */
var DAY=86400000, MIN=60000, MSK=3*3600000;
function nowF(){return Date.now()+MSK}
function startOfDay(f){return Math.floor(f/DAY)*DAY}
function dow(ds){return (new Date(ds).getUTCDay()+6)%7}      // Пн=0 … Вс=6
function mondayOf(ds){return ds-dow(ds)*DAY}
function weekOf(ds){var n=Math.round((mondayOf(ds)-ANCH)/(7*DAY));return (((n%2)+2)%2)===0?1:2}
function hm(h,m){return (h<10?'0':'')+h+':'+(m<10?'0':'')+m}
function pairStart(ds,i){return ds+(T[i][0]*60+T[i][1])*MIN}
function pairEnd(ds,i){return pairStart(ds,i)+PAIR*MIN}
var MON=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
function fmtD(ds){var d=new Date(ds);return d.getUTCDate()+' '+MON[d.getUTCMonth()]}
function fmtFull(ds){var d=new Date(ds);return DN[dow(ds)]+', '+d.getUTCDate()+' '+MON[d.getUTCMonth()]}
function fmtRemain(ms){
  ms=Math.max(0,Math.ceil(ms/1000));
  var d=Math.floor(ms/86400),h=Math.floor(ms%86400/3600),m=Math.floor(ms%3600/60),s=ms%60;
  var p=function(n){return (n<10?'0':'')+n};
  return (d?d+' д ':'')+(d||h?p(h)+':':'')+p(m)+':'+p(s);
}
var DN=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];

var days=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
var months=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
function dateTitle(ds){
  var d=new Date(ds);
  return d.getUTCDate()+' '+months[d.getUTCMonth()];
}
function weekTitle(mon){
  var end=mon+6*DAY;
  if(new Date(mon).getUTCMonth()===new Date(end).getUTCMonth()){
    return new Date(mon).getUTCDate()+'–'+dateTitle(end);
  }
  return fmtD(mon)+' – '+fmtD(end);
}
function relativeDate(ds){
  if(ds===todayDs) return 'Сегодня';
  if(ds===todayDs+DAY) return 'Завтра';
  if(ds===todayDs-DAY) return 'Вчера';
  return fmtFull(ds);
}
