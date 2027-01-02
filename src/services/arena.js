import {distractors} from './distractors.js';
import {loadFromStorage, saveToStorage} from './storage.js';

const key='slowkaArena.v1';
export const day = (date=new Date())=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
export const sunday = d=>d-new Date(d*86400000).getUTCDay();
export const normalize = value=>String(value).normalize('NFC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[.!?…]+$/,'').trim();
export const rewards=[50,75,100];
export const targets=[10,15,10];
export const titles=['Początkujący','Odkrywca','Podróżnik','Lingwista','Mistrz języka','Poliglota','Profesor','Legenda'];
export function rank(xp) {
  const level=Math.min(100,1+Math.floor(xp/300));
  return {level,title:titles[[5,10,20,35,50,75,99,100].findIndex(x=>level<=x)]};
}
export function mastery(row) {
  if(!row) return 0;
  if(row.due) return 1;
  return row.hits>=5 && row.hits>row.misses*2 ? 4 : row.hits>=3 ? 3 : 2;
}
export function stats(d=day()) {
  const state=loadFromStorage(key)||{xp:0,calendar:{},wins:[],best:0};
  if(state.date!==d) Object.assign(state,{date:d,counts:[0,0,0],combo:0,seen:[],reviewed:[],paid:[false,false,false]});
  return state;
}
export function streak(calendar,d=day()) {
  const dates=Object.keys(calendar).map(Number).sort((a,b)=>a-b);
  let length=0,best=0,prev,grace=false;
  for(const date of dates) {
    if(date-prev===2 && !grace) grace=true;
    else if(date-prev!==1){length=0;grace=false;}
    length++; best=Math.max(best,length);prev=date;
  }
  return {best,length:d-prev> (grace?1:2)?0:length};
}
export function activity({answer,language,fresh,difficult,verified,correct},d=day()) {
  const state=stats(d);
  state.calendar[d]=(state.calendar[d]||0)+1;
  const id=language+'|'+normalize(answer);
  if(!state.seen.includes(id)){
    state.seen.push(id);
    if(fresh) state.counts[0]++;
  }
  if(difficult && !fresh){
    state.reviewed ||= [];
    if(!state.reviewed.includes(id)){
      state.reviewed.push(id);
      state.counts[1]++;
    }
  }
  if(verified) {
    state.combo=correct?state.combo+1:0;
    state.counts[2]=Math.max(state.combo,state.counts[2]);
    if(correct) state.xp+=5;
  }
  targets.forEach((goal,i)=>{
    if(!state.paid[i] && state.counts[i]>=goal){
      state.paid[i]=true;
      state.xp+=rewards[i];
      if(state.paid.every(Boolean)) state.xp+=150;
    }
  });
  saveToStorage(key,state);
  return state;
}
export function finish(mode,score,won,week) {
  const s=stats();
  if(mode==='race') s.best=Math.max(s.best,score);
  if(mode==='boss' && won && !s.wins.includes(week)){
    s.wins.push(week);
    s.xp+=250;
  }
  saveToStorage(key,s);
  return s;
}
export function bossDeck(rows,d=day()) {
  const start=sunday(d)-6;
  return rows.map(r=>({...r,weight:(r.errors||[]).filter(n=>n>=start && n<=d).length}))
    .filter(r=>r.weight).sort((a,b)=>b.weight-a.weight||b.at-a.at).slice(0,20);
}
export function shuffled(list) {
  const arr=[...list];
  for(let i=arr.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}
export function choices(card,deck) {
  const seen=new Set([normalize(card.answer)]);
  const hint=normalize(card.hint);
  for(const other of deck){
    if(other.language===card.language && normalize(other.hint)!==hint)seen.add(normalize(other.answer));
    if(seen.size===4)break;
  }
  if(seen.size<4)return [];
  const wrong=distractors(card,deck,shuffled,normalize);
  return wrong.length===3?shuffled([card.answer,...wrong]):[];
}
export function raceBonus(combo) {
  return {points:10*Math.min(5,1+Math.floor(combo/5)),seconds:combo>0 && combo%5===0?2:0};
}
