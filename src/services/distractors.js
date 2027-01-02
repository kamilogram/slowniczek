import {tenseFor} from './tenseItems.js';
import {placementItems} from './placementItems.js';

const groups={
  en:[
    'Monday Tuesday Wednesday Thursday Friday Saturday Sunday',
    'January February March April May June July August September October November December',
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety',
    'red blue green yellow orange purple white black grey brown pink',
    'morning afternoon evening night midnight noon','spring summer autumn winter',
    'mother father sister brother daughter son cousin aunt uncle niece nephew',
    'ear eye arm hand leg foot neck head nose mouth chin knee wrist ankle elbow shoulder',
    'who where when why what how','left right straight backwards',
    'kitchen bathroom bedroom garden hallway garage balcony',
    'apple pear peach grape cherry banana lemon plum orange',
    'rain snow wind fog hail sunshine','sunny cloudy rainy snowy windy foggy',
    'cat dog horse bird fish rabbit mouse cow sheep goat','shirt skirt dress coat jacket sweater scarf',
    'water milk juice tea coffee','cheese bread butter rice sugar salt flour',
    'he she they we you','him them us me',
    'here there everywhere nowhere','yesterday tomorrow today recently',
    'before after until throughout','under behind above beside','always never sometimes rarely',
    'up down out away back off','buy sell borrow lend','increase decrease stabilize fluctuate',
  ],
  es:['lunes martes miércoles jueves viernes sábado domingo','uno dos tres cuatro cinco seis siete ocho nueve diez','madre padre hermano hermana hijo hija','rojo verde azul blanco negro amarillo','yo tú nosotros vosotros ellos','mi tu su nuestra','aquí allí cerca lejos','con sin para desde','el la los las','este esta estos estas','tengo tienes tenemos tienen','soy eres somos son','quiero quieres queremos quieren'],
  fr:['lundi mardi mercredi jeudi vendredi samedi dimanche','un deux trois quatre cinq six sept huit neuf dix','mère père frère sœur fils fille','rouge vert bleu blanc noir jaune','je tu nous vous ils','mon ton son notre votre','le la les des','ce cette ces cet','avec sans pour chez','suis es sommes êtes sont','ai as avons avez ont','vais vas allons allez vont'],
  it:['lunedì martedì mercoledì giovedì venerdì sabato domenica','uno due tre quattro cinque sei sette otto nove dieci','madre padre fratello sorella figlio figlia','rosso verde blu bianco nero giallo','uomo donna bambino bambina','cane gatto cavallo uccello','casa scuola chiesa stazione','acqua latte vino caffè'],
  pl:['poniedziałek wtorek środa czwartek piątek sobota niedziela','jeden dwa trzy cztery pięć sześć siedem osiem dziewięć dziesięć']
};

// These groups are for whole answers only. They are never substituted into
// an arbitrary sentence, where articles or agreement could change.
const vocabulary={
  en:[
    'happy sad angry scared nervous excited surprised disappointed proud',
    'hungry thirsty tired sleepy sick','beautiful ugly plain elegant',
    'long short wide narrow deep shallow thick thin tall','hot cold warm cool',
    'expensive cheap free priceless','heavy light hard soft','fast slow early late',
    'quiet loud silent deafening','small huge medium narrow','good bad excellent terrible',
    'chair table desk shelf sofa bed cupboard','window door wall floor ceiling roof',
    'school hospital bank station hotel museum library pharmacy airport restaurant',
    'car train plane bus tram bicycle boat taxi','ticket passport luggage suitcase reservation',
    'teacher doctor nurse lawyer driver cook engineer farmer dentist musician',
    'friend neighbor colleague stranger guest customer','bread butter cheese meat fish rice',
    'breakfast lunch dinner snack','spoon fork knife plate bowl cup',
    'medal trophy certificate prize','money price cost profit debt income tax',
    'minute hour day week month year','first second third fourth fifth',
    'read write speak listen','remember forget understand believe doubt',
    'accept reject postpone cancel','ask answer explain repeat','open close lock unlock',
    'walk run jump swim fly','arrive leave return wait','sit stand lie kneel',
    'begin finish continue pause','laugh cry smile shout','bring take carry send',
    'problem solution reason result example','advantage drawback risk opportunity',
    'agreement dispute compromise refusal','evidence assumption conclusion objection',
    'report proposal contract invoice receipt','computer keyboard mouse screen printer',
    'forest river lake mountain beach desert island','piano guitar violin trumpet flute',
  ],
  pl:[
    'pacyfista militarysta anarchista monarchista','optymista pesymista realista idealista',
    'ironia metafora hiperbola alegoria personifikacja','epitet porównanie przenośnia oksymoron',
    'powieść nowela opowiadanie dramat wiersz','narracja fabuła dialog monolog',
    'stolica województwo powiat gmina','konfrontacja kompromis mediacja negocjacje',
    'hipoteza wniosek argument przesłanka','antypatia sympatia obojętność pogarda',
    'euforia apatia melancholia frustracja','agnostyk ateista deista politeista',
    'syndrom objaw diagnoza terapia','przyczyna skutek cel warunek',
    'marcepan karmel lukier nugat','gitara harfa mandolina skrzypce',
  ],
  es:['agua café leche zumo','casa hotel escuela tienda','perro gato pájaro caballo','avión tren coche autobús','pan arroz queso carne','enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'],
  fr:['eau café lait thé','maison école hôtel magasin','chien chat cheval oiseau','train avion voiture bus','pain fromage viande riz','janvier février mars avril mai juin juillet août septembre octobre novembre décembre'],
  it:['pane formaggio riso carne','treno autobus macchina aereo','gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'],
};
const expressions=[
  'first name|last name|middle name|nickname',
  'thank you|excuse me|you’re welcome|see you later',
  'one hundred|one thousand|ten thousand|one million',
  'living room|dining room|bedroom|bathroom',
  'When is your birthday?|When is your wedding?|When is your party?|When is your appointment?',
  "It's on May first.|It's on June first.|It's on May fifth.|It's on March first.",
  'There are twelve months in a year.|There are twelve weeks in a year.|There are ten months in a year.|There are twelve days in a year.',
  'My birthday is in June.|My birthday is in July.|My birthday is in January.|My birthday is in May.',
  'School starts in September.|School starts in October.|School starts in August.|School starts in November.',
  'Is it March already?|Is it May already?|Is it April already?|Is it June already?',
  'cheaper|more expensive|faster|slower','better|worse|easier|harder',
  'between|above|behind|below','tonight|last night|tomorrow morning|this afternoon',
  'unless|even if|as soon as|because','otherwise|therefore|however|moreover',
  'meanwhile|previously|afterwards|eventually','whereas|although|because|unless',
  'arguably|undoubtedly|reportedly|supposedly','notwithstanding|because of|in addition to|instead of',
  'to put off|to bring forward|to call off|to carry on',
  'to go out|to go down|to go back|to go upstairs',
  'to run out of|to stock up on|to cut down on|to pay for',
  'to give up|to give in|to give away|to give back',
];
const exact=new Map();
for(const line of expressions){
  const list=line.split('|');
  for(const entry of list)exact.set(entry,list.filter(x=>x!==entry));
}
const families=new Map();
for(const lang of Object.keys(groups)){
  for(const row of [...groups[lang],...vocabulary[lang]]){
    const words=row.split(' ');
    for(const word of words)families.set(lang+':'+word.toLowerCase(),words);
  }
}

// Only replace complete phrases whose alternatives share a grammatical frame.
const phrases={
  en:[
    'go out|go down|go upstairs|go back','went out|went down|went upstairs|went home',
    'goes out|goes down|goes upstairs|goes home',
    'by train|by bus|by car|by plane|on foot','at home|at school|at work|at the office',
    'in the morning|in the afternoon|in the evening|at night',
    'last week|last month|last year|last weekend','next week|next month|next year|next weekend',
    'on the left|on the right|in the middle|at the back',
    'in front of the house|behind the house|next to the house|inside the house',
    'a cup of tea|a cup of coffee|a glass of water|a glass of milk',
    'my brother|my sister|my father|my mother','my phone|my wallet|my bag|my watch',
    'the kitchen|the bathroom|the bedroom|the living room',
    'the bus stop|the airport|the train station|the hotel',
    'on Monday|on Tuesday|on Wednesday|on Thursday|on Friday|on Saturday|on Sunday',
    'at six|at seven|at eight|at nine|at ten',
  ],
  es:['la estación|la farmacia|la biblioteca|la playa','el hotel|el banco|el museo|el restaurante','en tren|en coche|en avión|a pie'],
  fr:['ici|là-bas|dehors|à côté','la gare|la pharmacie|la bibliothèque|la plage','en train|en voiture|en avion|à pied'],
  it:['in treno|in macchina|in aereo|a piedi'],
};
const frames=Object.fromEntries(Object.entries(phrases).map(([lang,rows])=>[lang,rows.map(row=>{
  const parts=row.split('|');
  return {parts,pattern:new RegExp('(?<![\\p{L}\\p{N}])('+row+')(?![\\p{L}\\p{N}])','iu')};
})]));
const initial=(word,source)=>source[0]===source[0].toUpperCase()?word[0].toUpperCase()+word.slice(1):word;

// Retrieve intact cards by topic, shared concepts and sentence context.
// Cache only immutable card features, not a particular question's choices.
// Map Polish definitions and translations to overlapping subject areas, even
// when two cards share no literal terms (e.g. train and plane).
const themes=[
  /podróż|pociąg|samolot|bilet|lotnisk|peron|wagon|autobus|tramwaj|samochód|pojazd|transport|przejazd|dworzec|bagaż|pasażer/,
  /lekar|chorob|leczeni|medycz|ból|szpital|pacjent|zdrow|zabieg|objaw|terapi|diagno|leków|apteka/,
  /rodzin|brat|siostr|ojciec|matk|babci|dziad|wujek|cioci|kuzyn|rodzic|małżeń|żonę|dzieck/,
  /posił|jedzen|potraw|jedzeni|mięso|obiad|gotow|kolacj|śniadan|kuchni|zupę|warzyw|owoc|chleb|ciast|słodycz|deser|napój|kawę/,
  /pienią|bank|kredyt|finans|koszt|płaci|zapła|cenę|zakup|sklep|walut|rachun|zysk|sprzeda|kupi|handel|towar/,
  /słow|język|zdani|gramat|wyrażeni|wymow|znaczeni|tłumacz|wyraz/,
  /szkoł|naucz|uczeń|student|uczeln|lekcj|wykład|egzamin|uczyć|nauk/,
  /emocj|odczuw|nastrój|zachowan|uczuci|radoś|smut|strach|obaw|złoś|gniew|przeraż|szczęś/,
  /pracy|pracown|firm|biur|projekt|zespół|szef|spotkan|termin|zatrud|obowiąz/,
  /danych|program|komputer|aplikacj|technolog|internet|oprogramow|algorytm|sieci|urządzen|sprzęt|kod(u|zie)/,
  /rząd|polity|państw|wybor|obywatel|władz|społecz|ideolog|ustrój|zwolennik|przeciwnik/,
  /prawny|prawa|przepis|sąd|przestęp|karę|umow|ustaw|dowód|wyrok|prawnik/,
  /muzy|instrumen|dźwięk|koncert|śpiew|piosen|fortepian|melodi|pianin/,
  /literac|literatur|książ|opowiada|powieś|pisarz|autor|film|aktor|wiersz|poezj|obraz|sztuk/,
  /zwierzę|zwierząt|ryb[ayę]|ptak|ssak|owad|gatunek|pies|psa|kot[ae ]/,
  /roślin|drzew|kwiat|krzew|ogród|lesie|lasu|przyrod/,
  /pogod|temperatur|deszcz|śnieg|wiatr|słoń|burz|klimat/,
  /budynek|pomieszczen|mebel|mieszkani|sypialn|łazien|salon|pokoju|domu|budow|drzwi|okno/,
  /osoba|człowiek|ktoś|kogoś|czyjś|cecha/,
];
const features=new WeakMap();
const ignore=new Set('a an the and of to in on at for is are was were do did i you he she it we they my your this that się nie jak jest czy ten ta to i z w na po do od dla o'.split(' '));
function describe(card,normalize){
  if(features.has(card))return features.get(card);
  const key=normalize(card.answer),hint=normalize(card.hint);
  const words=key.split(/\s+/);
  const concepts=new Set((hint+' '+key).match(/[\p{L}]+/gu)?.filter(w=>!ignore.has(w))||[]);
  const type=words.length===1?'single':card.sentence||card.type==='sentence'||/[.!?…]$/.test(card.answer)||words.length>=6?'sentence':'phrase';
  const topics=themes.flatMap((rule,i)=>rule.test(hint)?[i]:[]);
  const form=/^to /.test(key)||/^[a-ząćęłńóśźż]+ć$/u.test(hint.split(' ')[0])?'verb':
    /^(an?|the) /.test(key)?'noun':'';
  const data={key,hint,words,concepts,type,topics,form,question:card.answer.trim().endsWith('?')};
  features.set(card,data);
  return data;
}
function related(card,deck,normalize,shuffle){
  const q=describe(card,normalize);
  const best=[];
  for(const item of deck){
    if(item.language!==card.language || item===card)continue;
    const x=describe(item,normalize);
    if(!x.key || x.hint===q.hint || x.key===q.key || x.type!==q.type)continue;
    if(best.some(v=>v.key===x.key))continue;
    let score=0;
    for(const topic of q.topics)if(x.topics.includes(topic))score+=8;
    if(q.form && q.form===x.form)score+=4;
    if(card.topic && item.topic===card.topic)score+=5;
    if(card.lesson && item.lesson===card.lesson)score+=6;
    if(card.source && item.source===card.source)score+=2;
    if(card.band!=null && card.band===item.band)score++;
    if(q.type!=='single'){
      if(x.question===q.question)score+=3;
      if(x.words[0]===q.words[0])score+=8;
      if(x.words[1]===q.words[1])score+=2;
    }
    for(const concept of q.concepts)if(x.concepts.has(concept))score+=5;
    score+=Math.random();
    if(best.length===3 && best[2].score>=score)continue;
    best.push({score,key:x.key,value:item.answer});
    best.sort((a,b)=>b.score-a.score);
    if(best.length>3)best.pop();
  }
  return shuffle(best.map(x=>x.value));
}

export function distractors(card,deck,shuffle,normalize){
  const lang=String(card.language).toLowerCase().split('-')[0];
  const text=card.answer.trim();
  const tense=tenseFor(card);
  if(tense)return tense.wrong;
  if(lang==='pl' && normalize(text)==='wizyta adaptacyjna')return ['wizyta kontrolna','wizyta konsultacyjna','wizyta patronażowa'];
  if(lang==='en' && placementItems.has(text))return placementItems.get(text);
  if(lang==='en' && exact.has(text))return exact.get(text);
  const key=normalize(text);
  const family=families.get(lang+':'+key);
  if(family){
    const other=family.filter(w=>normalize(w)!==key);
    const known=new Set(deck.filter(c=>c.language===card.language).map(c=>c.answer.trim().toLowerCase()));
    const familiar=other.filter(w=>known.has(w.toLowerCase()));
    return shuffle(familiar.length>=3?familiar:other).slice(0,3).map(w=>initial(w,text));
  }
  for(const {parts,pattern} of frames[lang]||[]){
    const match=pattern.exec(text);
    if(!match)continue;
    const tail=text.slice(match.index+match[0].length);
    if(!/^[.,?!;:]?\s*$/.test(tail) && !/^ (every|on|at|with|after|before|and|to|from)\b/i.test(tail))continue;
    return shuffle(parts.filter(w=>normalize(w)!==normalize(match[0]))).slice(0,3)
      .map(w=>text.slice(0,match.index)+initial(w,match[0])+tail);
  }
  return related(card,deck,normalize,shuffle);
}
