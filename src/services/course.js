import {placementItems} from './placementItems.js';
import {anchors} from './courseAnchors.js';
import {normalize, shuffled} from './arena.js';
import {locale} from './learning.js';

export const bands=['A1','A2','B1','B2','C1','C2'];
const themes=[
  [/części ciała/i,0,'Ciało i zdrowie'],
  [/lotnisko/i,1,'Lotnisko i hotel'],
  [/podróż|transport/i,1,'Podróże i transport'],
  [/dom i rodzina|rodzina/i,0,'Dom i rodzina'],
  [/kuchnia|obiedzie/i,1,'Kuchnia i posiłki'],
  [/zakupy/i,1,'Zakupy i pieniądze'],
  [/czas wolny/i,1,'Czas wolny i hobby'],
  [/spacer/i,1,'Rozmowy na spacerze'],
  [/pianin/i,1,'Lekcje pianina'],
  [/daily/i,3,'Praca programisty'],
  [/pracy|biuro/i,2,'Praca i biuro'],
  [/sztucznej inteligencji/i,3,'Sztuczna inteligencja'],
  [/technologia/i,2,'Technologia i internet'],
  [/w końcu/i,2,'Finally, eventually, ultimately'],
  [/idiom/i,3,'Idiomy i wyrażenia'],
  [/o kocie/i,1,'Opowieść o kocie'],
  [/o lesie/i,1,'W lesie'],
  [/planety|clarke/i,3,'Literatura i wyobraźnia'],
  [/opowiadani/i,2,'Opowiadania'],
  [/codzienność 3/i,3,'Bardziej złożone rozmowy'],
  [/codzienność/i,1,'Codzienne rozmowy'],
  [/trochę dłuższe/i,1,'Codzienne rozmowy'],
  [/podstawowe|najprostsze/i,0,'Pierwsze kroki'],
  [/podr|kartk/i,2,'Słownictwo w kontekście']
];
const topics=[
  [/\b(hand|eye|arm|leg|foot|head|skin|shoulder|chest|sick|ill|wound|tired|hospital|blood|pain)\b|zdrow|chorob|medycz|lekar|narząd|mięśni|część ciała/i,'Ciało i zdrowie'],
  [/rodzin|przyjac|ojciec|matk|osoba|człowiek|zawód|ktoś|\b(friend|aunt|family|son|child|woman|man|married)\b/i,'Ludzie i relacje'],
  [/roślin|zwierz|drzew|pogod|ptak|owad|gatunek|przyrod|\b(tree|forest|river|sea|animal|mountain|weather)\b/i,'Przyroda'],
  [/jedzen|potraw|owoc|kuchni|warzyw|spożyw|\b(food|eat|drink|tasty|delicious|thirsty)\b/i,'Kuchnia i posiłki'],
  [/urządz|narzęd|przedmiot|mebel|budyn|pomieszcz|domow|\b(yard|candle|armchair|home|house|fence|door|room)\b/i,'Dom i przedmioty'],
  [/uczuci|emocj|zachowa|cecha|nastrój|charakter|\b(love|kind|friendly|happy|mood|angry|confused|adore)\b/i,'Emocje i charakter'],
  [/pienią|prawny|pracy|gospodar|finans|szkoł|nauki|\b(work|job|contract|money|financial|receipt|goods|classes|lecture)\b/i,'Praca i nauka'],
  [/podróż|miejsce|pojazd|transport|miast|drog|\b(town|transport|travel|arrive|train|car|carriage|street)\b/i,'Miejsca i podróże']
];
const basic=new Set('hand friend swing fence bench near by ask love pretty tall short thin tasty sick ill kind nice aunt tired wait before after everyone town call heavy light lose also make welcome leave order hide bad good clean house rain door family help time shirt school mother brother father'.split(' '));
const advanced=/hemorrhage|commodity|regulatory|monetary|indignant|entail|hypodermic|unprecedented|notwithstanding|inextricabl|subsequently|contempt|inadvertent|acquaintance|prerogatyw|paradygmat|egzemplifik|konstatac|abstrakcyj/i;
function classify(pack,card,language){
  const name=pack.name||'';
  const [,base,topic]=themes.find(([r])=>r.test(name))||[null,pack.id==='easiest'?1:pack.id==='allWords2'?3:2,'Słowa i znaczenia'];
  const explicit=String(pack.level||name).match(/\b[A-C][12]\b/i);
  const a=normalize(card.answer), n=a.split(/\s+/).length;
  const sentence=card.type==='sentence' || n>=6;
  let band=base;
  if(sentence){
    if(n>=12) band++;
    if(n>=18 || /\b(had it not|would have|if only|no sooner|had been|were it not|might have)\b/.test(a)) band++;
    if(n<=4 && base<3 && !/idiom|trochę dłuższe/i.test(name)) band--;
    if(n>=22 && /\b(despite|although|nonetheless|whereas|not only|even though|would have)\b/.test(a)) band=5;
  } else {
    if(language==='en-US' && basic.has(a)) band=0;
    else if(language==='en-US' && n===1 && a.length<=5 && band<3) band=Math.min(1,band);
    else if(n>=3 || a.length>=10) band++;
    if(a.length>=15 && n===1) band++;
  }
  if(advanced.test(a)) band=Math.max(3,band);
  const label=(!sentence && (!topic || /Słowa i znaczenia|Słownictwo w kontekście|Pierwsze kroki/.test(topic)))
    ? topics.find(([r])=>r.test(a+' '+card.hint))?.[1] || (n>1?'Zwroty i wyrażenia':topic) : topic;
  return {band:explicit?bands.indexOf(explicit[0].toUpperCase()):Math.max(0,Math.min(5,band)),topic:label,sentence};
}
function hash(value){
  let h=0;
  for(const char of value) h=(Math.imul(31,h)+char.codePointAt(0))>>>0;
  return h.toString(36);
}
export function catalog(packs) {
  const groups={};
  for(const pack of packs){
    const language=locale(pack.language);
    if(!language || !Array.isArray(pack.data||pack.words)) continue;
    const items=groups[language] ||= new Map();
    for(const entry of pack.data||pack.words||[]){
      if(typeof entry?.answer!=='string'||typeof entry.hint!=='string'||!entry.answer.trim()||!entry.hint.trim())continue;
      const card={hint:entry.hint.trim(),answer:entry.answer.trim(),type:entry.type||pack.type||'word',language};
      const key=normalize(card.answer);
      if(!key) continue;
      // Authored lessons have an explicit sequence and level in both practice packs.
      if(language==='en-US' && bands.includes(pack.level) && entry.lesson && Number.isInteger(entry.unit)){
        items.set(key,{...card,key,progressKey:key,source:pack.name,band:bands.indexOf(pack.level),
          sentence:card.type==='sentence',topic:entry.lesson,unit:entry.unit,order:entry.order});
        continue;
      }
      const anchor=anchors.get(language+':'+key);
      const sortAnswer=anchor?.answer ?? card.answer;
      const classified=classify(pack,{...card,answer:sortAnswer},language);
      if(anchor?.topic) classified.topic=anchor.topic;
      const old=items.get(key);
      if(!old || (old.topic==='Słowa i znaczenia' && classified.topic!==old.topic)) items.set(key,{...card,...classified,key,sortLength:sortAnswer.length,progressKey:normalize(sortAnswer),source:pack.name});
    }
  }
  return Object.fromEntries(Object.entries(groups).filter(([,items])=>items.size).map(([lang,items])=>[lang,build([...items.values()])]));
}
function build(cards){
  const authored=cards.filter(c=>c.unit!=null);
  if(!authored.length)return automaticCourse(cards);
  // Keep the original groups and their saved IDs independent of new lesson sizes.
  const legacy=automaticCourse(cards.filter(c=>c.unit==null));
  const steps=[];
  let number=0;
  for(let band=0;band<bands.length;band++){
    const block=authored.filter(c=>c.band===band).sort((a,b)=>a.unit-b.unit||a.order-b.order);
    const original=legacy.steps.filter(s=>s.band===band);
    const exam=original.find(s=>s.test);
    const lessons=original.filter(s=>!s.test);
    const additions=Array.from(new Set(block.map(c=>c.unit)),unit=>{
      const core=block.filter(c=>c.unit===unit);
      return {id:bands[band]+'-practice-'+unit,band,core,title:core[0].topic,authored:true};
    });
    for(const step of [...additions,...lessons])steps.push({...step,number:++number});
    if(!block.length){
      if(exam)steps.push(exam);
      continue;
    }
    // Sample across all new topics, keeping half the test for existing lessons.
    const count=Math.min(exam?10:20,block.length);
    const sample=Array.from({length:count},(_,i)=>block[Math.floor((i+.5)*block.length/count)]);
    const prior=exam?exam.core.filter((_,i)=>i%2===0):[];
    steps.push({band,id:exam?.id??'test-'+band+'-practice',core:[...sample,...prior],
      test:true,title:band%2?'Boss poziomu':'Test końcowy'});
  }
  return {cards,steps};
}
function automaticCourse(cards){
  const steps=[];
  // Fold sparse bands into their nearest neighbour before dividing into lessons.
  for(let band=0;band<bands.length;band++){
    const small=cards.filter(x=>x.band===band);
    if(!small.length || small.length>=15) continue;
    const target=cards.filter(x=>x.band!==band).sort((a,b)=>Math.abs(a.band-band)-Math.abs(b.band-band))[0];
    if(target) small.forEach(x=>{x.band=target.band;});
  }
  let number=0;
  for(let band=0;band<bands.length;band++){
    const block=cards.filter(x=>x.band===band).sort((a,b)=>a.topic.localeCompare(b.topic,'pl')||Number(a.sentence)-Number(b.sentence)||a.sortLength-b.sortLength||a.progressKey.localeCompare(b.progressKey,'pl'));
    if(!block.length)continue;
    const chunks=Math.ceil(block.length/20);
    const num=Math.max(1,Math.min(chunks,Math.floor(block.length/15)));
    const parts=Math.max(num,Math.ceil(block.length/25));
    const titles={};
    for(let i=0;i<parts;i++){
      const core=block.slice(Math.floor(i*block.length/parts),Math.floor((i+1)*block.length/parts));
      const topics=new Map();
      for(const x of core)topics.set(x.topic,(topics.get(x.topic)||0)+1);
      const name=[...topics].sort((a,b)=>b[1]-a[1])[0][0];
      const part=titles[name]=(titles[name]||0)+1;
      const id=bands[band]+'-'+hash(core.map(x=>x.progressKey).join('|'));
      steps.push({id,band,core,number:++number,title:name+(part>1?' · '+part:'')});
    }
    const sample=Array.from({length:Math.min(20,block.length)},(_,i)=>block[Math.floor(i*block.length/Math.min(20,block.length))]);
    steps.push({band,id:'test-'+band+'-'+hash(block.map(x=>x.progressKey).join('|')),core:sample,test:true,title:band%2?'Boss poziomu':'Test końcowy'});
  }
  return {cards,steps};
}
export function stars(percent){return percent===100?3:percent>=90?2:percent>=80?1:0;}
export function nextStep(steps,progress){
  const i=steps.findIndex(s=>s.band>=(progress.start||0) && !stars(progress.best?.[s.id]||0));
  return i===-1?steps.length:i;
}
// A new unit should not lock a lesson the learner had already reached.
export function unlockedThrough(steps,progress){
  const current=nextStep(steps,progress);
  let reached=current;
  for(let i=0;i<steps.length;i++){
    const score=progress.best?.[steps[i].id];
    if(score!=null)reached=Math.max(reached,i+Number(score>=80));
  }
  return reached;
}
export function placement(cards){
  return bands.flatMap((_,band)=>{
    const pool=cards.filter(c=>c.band===band);
    const reviewed=pool.filter(c=>c.language==='en-US' && placementItems.has(c.answer));
    return shuffled(reviewed.length>=4?reviewed:pool).slice(0,4);
  });
}
export function estimate(results){
  let last=0;
  for(let band=0;band<bands.length;band++){
    const group=results.filter(r=>r.card.band===band);
    if(!group.length)continue;
    last=band;
    if(group.filter(r=>r.ok).length/group.length<.75)break;
  }
  return last;
}
export function lessonDeck(course,step,rows,progress){
  if(step.test)return shuffled(step.core);
  const seen=new Set(step.core.map(c=>c.key));
  const previous=course.steps.slice(0,course.steps.indexOf(step)).filter(x=>!x.test && (progress.best?.[x.id]>=80 || x.band<progress.start)).flatMap(x=>x.core);
  const hard=new Map(rows.filter(r=>r.language===step.core[0].language && (r.due||r.misses)).map(r=>[normalize(r.answer),r.misses+Number(r.due)*10]));
  const review=previous.filter(x=>hard.has(x.key)&&!seen.has(x.key)).sort((a,b)=>hard.get(b.key)-hard.get(a.key)).slice(0,5);
  review.forEach(x=>seen.add(x.key));
  // The authored lessons already contain examples pitched at this level.
  if(step.authored)return [...step.core,...review.map(c=>({...c,extra:'Powtórka'}))];
  const vocabulary=new Set([...step.core,...review,...previous.slice(-40)].filter(x=>!x.sentence && x.key.length>2).map(x=>x.key));
  const examples=course.cards.filter(x=>x.sentence && !seen.has(x.key) && x.band<=step.band+1 && x.key.split(/[^\p{L}]+/u).some(w=>vocabulary.has(w))).slice(0,3);
  return [...step.core,...review.map(c=>({...c,extra:'Powtórka'})),...examples.map(c=>({...c,extra:'Przykład'}))];
}
