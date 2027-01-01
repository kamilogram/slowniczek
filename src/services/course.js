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
// Text corrections must not reshuffle lessons or invalidate saved stars.
// Historical text is used only for sorting, classification and progress IDs.
const anchors=new Map([
  ["he furrowed his brow in surprise", {"answer": "He furrowed his forehead in surprise."}],
  ["he gave a thumbs-up to show approval", {"answer": "He gave a thumbs up to show approval."}],
  ["his navel was visible below the hem of his t-shirt", {"answer": "His navel was showing under the shirt."}],
  ["wipe the table because it's dirty", {"answer": "Wipe the table, it’s dirty."}],
  ["my godmother gave me a religious medal", {"answer": "My godmother gave me a medal."}],
  ["the married couple went on vacation", {"answer": "The spouses went on vacation."}],
  ["my mom and dad met in college", {"answer": "My dad and mom met in college."}],
  ["close the door because there's a draft", {"answer": "Close the door, there’s a draft."}],
  ["my godfather came to my first communion", {"answer": "My godfather came to the communion."}],
  ["we need to sort the laundry by color", {"answer": "We need to sort the laundry by colors."}],
  ["close the windows because it's starting to rain", {"answer": "Close the windows, it’s starting to rain."}],
  ["my cousin plays football for a local club", {"answer": "My cousin plays football in a local club."}],
  ["tomorrow i need to iron my shirt for work", {"answer": "I need to iron my shirt for work tomorrow."}],
  ["i'm practicing the fingering for fast passages", {"answer": "I'm practicing fingering runs."}],
  ["i love talking to you", {"answer": "I love talking together."}],
  ["can you close the balcony door before bed", {"answer": "Can you close the balcony before bed?"}],
  ["i made you some tea. it's on the table", {"answer": "I made you some tea, it’s on the table."}],
  ["i'd like to go cycling. will you join me", {"answer": "I’d like to go cycling, will you join me?"}],
  ["could you open the window? it's a bit stuffy", {"answer": "Could you open the window, it’s a bit stuffy."}],
  ["don't forget to take an umbrella because it might rain", {"answer": "Don’t forget to take an umbrella, it might rain."}],
  ["i can't find the phone charger. have you seen it", {"answer": "I can’t find the phone charger, have you seen it?"}],
  ["i don't feel like cooking today. maybe we could eat out", {"answer": "I don’t feel like cooking today, maybe we could eat out?"}],
  ["my hobby is cooking asian dishes", {"answer": "My hobby is cooking Asian cuisine."}],
  ["i love playing rpgs with my friends", {"answer": "I love playing RPG games with my friends."}],
  ["on our free evenings, we like to listen to jazz", {"answer": "In free evenings we like to listen to jazz music."}],
  ["bar", {"topic": "Dom i przedmioty"}],
  ["airtight", {"topic": "Dom i przedmioty"}],
  ["did you enjoy dinner", {"answer": "Did you like the dinner?"}],
  ["do you like dishes like this", {"answer": "Do you like such dishes?"}],
  ["can you make some tea", {"answer": "Can you make tea, please?"}],
  ["are you enjoying yourself this evening", {"answer": "Do you like this evening?"}],
  ["this pizza tastes just like the pizza in italy", {"answer": "This pizza tastes like in Italy."}],
  ["did you remember the bills", {"answer": "Did you remember about the bills?"}],
  ["can i top up your glass", {"answer": "Can I pour you some more to drink?"}],
  ["did you have a lot to do today", {"answer": "Did you have a lot of duties today?"}],
  ["let's get something to go today", {"answer": "Let's buy something takeaway today."}],
  ["what book have you been reading lately", {"answer": "What book are you reading recently?"}],
  ["don't eat everything. leave some for me", {"answer": "Don't eat everything, leave some for me."}],
  ["maybe we could go out somewhere on saturday", {"answer": "Maybe we will go out somewhere on Saturday?"}],
  ["what should i prepare for work tomorrow", {"answer": "What should I prepare for tomorrow at work?"}],
  ["i have to practice this piece for homework", {"answer": "I have homework to practice."}],
  ["i'm practicing the left-hand part", {"answer": "I'm practicing my left hand."}],
  ["i got a new music manuscript book", {"answer": "I got a new sheet music notebook."}],
  ["i adjust the height of the piano bench before playing", {"answer": "I adjust the bench before playing."}],
  ["we're working on the tempo of the piece", {"answer": "We improve the tempo of the piece."}],
  ["i use a voice recorder to record my practice sessions", {"answer": "I record my practice on a recorder."}],
  ["i have a chart of musical notes on the wall", {"answer": "I have a sheet music chart on the wall."}],
  ["i'm learning the names of the notes in english and polish", {"answer": "I'm learning notes in English and Polish."}],
  ["i also do simple stretches for my fingers", {"answer": "I also practice simple finger stretching exercises."}],
  ["descent", {"topic": "Miejsca i podróże"}],
  ["get off", {"topic": "Miejsca i podróże"}],
  ["driveway", {"topic": "Miejsca i podróże"}],
  ["the cat gave me an offended look", {"answer": "The cat looked at me offended."}],
  ["the cat didn't run away but just meowed", {"answer": "The cat didn’t run away, he just meowed."}],
  ["i bought a return ticket", {"answer": "I ordered a return ticket."}],
  ["do we have to pay a toll on this highway", {"answer": "Do we have to pay for the highway?"}],
  ["i need to find the luggage storage area", {"answer": "I need to find the luggage storage."}],
  ["i left my train ticket at the hotel", {"answer": "I forgot the train ticket at the hotel."}],
  ["the plane arrives at a different terminal", {"answer": "The plane lands at a different terminal."}],
  ["are we flying direct, or do we have to change planes", {"answer": "Is this flight direct or with a stopover?"}],
  ["do you have your driver's license with you", {"answer": "Do you have your driving license with you?"}],
  ["which platform does the train to berlin leave from", {"answer": "Which platform is for the train to Berlin?"}],
  ["we need to check in our luggage before boarding", {"answer": "We need to check in the luggage before boarding."}],
  ["give me the hotel address and i'll enter it into the gps", {"answer": "Give me the hotel address, I'll put it in the GPS."}],
  ["the train is going so fast that i can't look out the window", {"answer": "The train goes too fast, I can't look out the window."}],
  ["let's buy tickets early because they might cost more later", {"answer": "Let's buy tickets earlier because they might be expensive."}],
  ["i feel my best when i'm with you", {"answer": "I feel best with you."}],
  ["shall we take this path", {"answer": "Maybe we’ll take this path?"}],
  ["shall we have a picnic next time", {"answer": "Shall we take a picnic next time?"}],
  ["i'd like to hold on to this moment a little longer", {"answer": "I’d like to keep this moment longer."}],
  ["you're my biggest source of support", {"answer": "You are the greatest support for me."}],
  ["our moments together are the most precious to me", {"answer": "Our moments together are most precious."}],
  ["i love it when you tell me about your dreams", {"answer": "I love when you tell me about your dreams."}],
  ["let me support you just as you support me", {"answer": "Let me be your support, just as you are for me."}],
  ["i wish we could always have this time to ourselves", {"answer": "I wish we could always have this time just for us."}],
  ["what interesting things have you read or watched recently", {"answer": "What interesting have you read or watched recently?"}],
  ["do you have any new ideas you'd like to put into practice soon", {"answer": "Do you have any new ideas you'd like to realize soon?"}],
  ["if you could be anywhere right now, where would you want to be", {"answer": "If you could be anywhere right now, where would you go?"}],
  ["kept", {"topic": "Słowa i znaczenia"}],
  ["organ", {"topic": "Słowa i znaczenia"}],
  ["afford", {"topic": "Słowa i znaczenia"}],
  ["entrance", {"topic": "Słowa i znaczenia"}],
  ["gathering", {"topic": "Słowa i znaczenia"}],
  ["water is leaking from the pipe", {"answer": "The pipe leaks water."}],
  ["it's a thousand-year-old tradition", {"answer": "It’s a millennial tradition."}],
  ["they decided to follow the tracks", {"answer": "They decided to follow them."}]
]);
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
      const anchor=language==='en-US' ? anchors.get(key) : undefined;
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
export function placement(cards){
  return bands.flatMap((_,band)=>shuffled(cards.filter(c=>c.band===band)).slice(0,4));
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
  const vocabulary=new Set([...step.core,...review,...previous.slice(-40)].filter(x=>!x.sentence && x.key.length>2).map(x=>x.key));
  const examples=course.cards.filter(x=>x.sentence && !seen.has(x.key) && x.band<=step.band+1 && x.key.split(/[^\p{L}]+/u).some(w=>vocabulary.has(w))).slice(0,3);
  return [...step.core,...review.map(c=>({...c,extra:'Powtórka'})),...examples.map(c=>({...c,extra:'Przykład'}))];
}
