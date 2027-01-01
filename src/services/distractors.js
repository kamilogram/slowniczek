import {placementItems} from './placementItems.js';

const similarWords=[
    'medal metal model middle','price prize pride prime','quiet quite quit quick',
    'desert dessert desire deserve','accept except expect aspect','affect effect effort afford',
    'loose lose loss lost','breath breathe bread breed','weather whether leather feather',
    'through though thought thorough','bought brought fought sought','hear here hair heir',
    'bored board broad beard','advice advise device devise','borrow sorrow narrow arrow',
    'then than them thin','personal personnel person personality','sensitive sensible sensory sensational',
    'economic economical economy economics','beside besides between beyond',
    'custom customer costume customs','stationary stationery station status',
    'later latter letter ladder','form from firm farm','raise rise arise arouse',
    'train brain grain rain','retail retain detail entail','angel angle ankle anger',
];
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
    'for since until during','here there everywhere nowhere','yesterday tomorrow today tonight',
    'before after until throughout','under behind above beside','always never sometimes rarely',
    'up down out away back off','buy sell borrow lend','increase decrease stabilize fluctuate',
  ],
  es:['lunes martes miércoles jueves viernes sábado domingo','uno dos tres cuatro cinco seis siete ocho nueve diez','madre padre hermano hermana hijo hija','rojo verde azul blanco negro amarillo','yo tú nosotros vosotros ellos','mi tu su nuestra','aquí allí ayer mañana hoy','con sin para desde','el la los las','este esta estos estas','tengo tienes tenemos tienen','soy eres somos son','quiero quieres queremos quieren'],
  fr:['lundi mardi mercredi jeudi vendredi samedi dimanche','un deux trois quatre cinq six sept huit neuf dix','mère père frère sœur fils fille','rouge vert bleu blanc noir jaune','je tu nous vous ils','mon ton son notre votre','le la les des','ce cette ces cet','avec sans pour chez','suis es sommes êtes sont','ai as avons avez ont','vais vas allons allez vont'],
  it:['lunedì martedì mercoledì giovedì venerdì sabato domenica','uno due tre quattro cinque sei sette otto nove dieci','madre padre fratello sorella figlio figlia','rosso verde blu bianco nero giallo','uomo donna bambino bambina','cane gatto cavallo uccello','casa scuola chiesa stazione','acqua latte vino caffè'],
  pl:['poniedziałek wtorek środa czwartek piątek sobota niedziela','jeden dwa trzy cztery pięć sześć siedem osiem dziewięć dziesięć']
};
const lookup=new Map();
for(const [lang,rows] of Object.entries(groups)){
  for(const row of rows){
    const words=row.split(' ');
    for(const word of words)lookup.set(lang+':'+word.toLowerCase(),words);
  }
}
const inflections=[
  'is are am be','was were been being','has have having had','does do doing did',
  'go goes going went gone','get gets getting got','take takes took taken taking',
  'see sees seeing saw seen','make makes making made','come comes came coming',
  'give gives gave given giving','know knows knew known knowing','eat eats ate eaten eating',
  'write writes wrote written writing','run runs ran running','speak speaks spoke spoken speaking',
  'say says said saying','think thinks thought thinking','find finds found finding',
  'forget forgets forgot forgotten forgetting','bring brings brought bringing','lose loses lost losing',
  'stand stands stood standing',
  'pay pays paid paying',
  'work works worked working','want wants wanted wanting','need needs needed needing',
  'walk walks walked walking','look looks looked looking','play plays played playing',
  'feel feels felt feeling','keep keeps kept keeping','tell tells told telling',
  'meet meets met meeting','leave leaves left leaving','try tries tried trying',
  'help helps helped helping','buy buys bought buying','start starts started starting',
  'choose chooses chose chosen choosing','drive drives drove driven driving',
  'use uses used using','live lives lived living','wear wears wore worn wearing',
  'fall falls fell fallen falling','become becomes became becoming'
].map(row=>row.split(' '));
const verbs=new Map(inflections.flatMap(words=>words.map(w=>[w,words])));
const confusables=new Map();
for(const row of similarWords){
  const words=row.split(' ');
  for(const word of words)confusables.set(word,words);
}
const wordPattern=/\p{L}+(?:['’]\p{L}+)*/gu;
const caseLike=(word,source)=>source===source.toUpperCase()?word.toUpperCase():
  source[0]===source[0].toUpperCase()?word[0].toUpperCase()+word.slice(1):word.toLowerCase();

// Local word order errors, e.g. "She has been" -> "She been has".
function invertible(tokens,lang){
  const rules={
    en:/^(?:a|an|the|this|these|those|my|your|our|their|his|her|must|should|could|would|will|can|has|have|had|is|was|were|are|to)$/i,
    es:/^(?:el|los|la|las|un|una|mi|tu|su|he|has|hemos)$/i,
    fr:/^(?:le|la|les|une|un|mon|ma|mes|ton|ta|tes|est|ai|avons)$/i,
    it:/^(?:il|la|gli|le|lo|una|un)$/i,
  };
  return tokens.slice(1,-1).filter(t=>rules[lang]?.test(t[0]));
}
const prepositions={
  en:['in','on','at','to','from','with','of','by','for','into','about','through','over','under','against'],
  fr:['à','au','de','du','en','dans','sur','par'],
  es:['en','de','por','para','a','al','del','sobre'],
  it:['a','in','di','da','con','su','per'],
};
function spelling(word,add){
  const start=word.length>3?1:0;
  const variants=[];
  for(let i=word.length-2;i>=start;i--){
    if(word[i]!==word[i+1])variants.push(word.slice(0,i)+word[i+1]+word[i]+word.slice(i+2));
  }
  for(const candidate of variants.slice(0,1))add(candidate);
  const i=Math.floor(word.length/2);
  add(word.slice(0,i)+word[i]+word.slice(i));
  for(const candidate of variants.slice(1))add(candidate);
  for(const letter of 'trns')add(word+letter);
}

export function distractors(card,shuffle,normalize){
  const lang=String(card.language).toLowerCase().split('-')[0];
  const text=card.answer.trim();
  if(lang==='en' && placementItems.has(text))return placementItems.get(text);
  const tokens=Array.from(text.matchAll(wordPattern));
  if(!tokens.length){
    const digits=text.match(/[0-9]/g);
    if(!digits)return [];
    return [1,2,3].map(offset=>text.replace(/\d(?=\D*$)/,n=>String((Number(n)+offset)%10)));
  }
  const key=normalize(text);
  const options=new Map();
  function offer(result){
    const id=normalize(result);
    if(id && id!==key)options.set(id,result);
  }
  function add(token,value){
    const replacement=caseLike(value,token[0]);
    const result=text.slice(0,token.index)+replacement+text.slice(token.index+token[0].length);
    offer(result);
  }
  // Prefer one changed element inside a sentence, never the opening word.
  const pool=tokens.length===1?tokens:tokens.slice(1);
  const lower=t=>t[0].toLowerCase();
  const slot=token=>lang==='en' && tokens.length===1 && confusables.has(lower(token))
    ?confusables.get(lower(token)):lookup.get(lang+':'+lower(token));
  const particle=lang==='en' && pool.find(t=>/^(go|goes|went|going|gone)$/i.test(tokens[tokens.indexOf(t)-1]?.[0]) && /^(out|down|up|away|back|in)$/i.test(t[0]));
  const target=particle || shuffle(pool.filter(slot))[0];
  if(!particle && tokens.length>=4){
    for(const t of shuffle(invertible(tokens,lang))){
      const next=tokens[tokens.indexOf(t)+1];
      if(next.index!==t.index+t[0].length+1 || text[next.index-1]!==' ')continue;
      if(/^(?:not|also|just|only|never|often|always|usually|still|already|even|really|sometimes|both|all|ever|probably|almost|very|too|hardly|quite|rather|now|then|here|there|well|again|yet|indeed|soon|suddenly)$/i.test(next[0]) || /ly$/i.test(next[0]))continue;
      offer(text.slice(0,t.index)+next[0]+' '+t[0]+text.slice(next.index+next[0].length));
      break;
    }
  }
  if(target){
    const alternatives=shuffle((particle?['out','down','up','in','back','away']:slot(target)).filter(w=>w.toLowerCase()!==lower(target)));
    if(particle)alternatives.sort((a,b)=>Number(b==='down')-Number(a==='down'));
    if(lang==='en' && tokens.length===1 && lower(target)==='tuesday'){
      for(const value of ['Thursday','Tomand','Thorday'])add(target,value);
    }else{
      for(const value of alternatives)add(target,value);
    }
  }
  if(lang==='en' && options.size<3 && tokens.length>1){
    const token=shuffle(pool.filter(t=>verbs.has(lower(t))))[0];
    if(token)for(const value of shuffle(verbs.get(lower(token))))add(token,value);
  }
  if(options.size<3 && tokens.length>2){
    const prep=prepositions[lang]||[];
    const token=shuffle(pool.filter(t=>prep.includes(lower(t))))[0];
    if(token){
      // Avoid interchangeable pairs (e.g. at/in a hotel) by using incompatible forms.
      const wrong=lang==='en'?['during','despite','beneath','towards','against']:prep;
      for(const value of shuffle(wrong))add(token,value);
    }
  }
  if(options.size<3 && lang==='en' && tokens.length>=3){
    const past=pool.find(t=>/^[a-z]{3,}ed$/i.test(t[0]));
    if(past){
      const stem=lower(past).slice(0,-2).replace(/i$/,'y').replace(/([a-z])\1$/,'$1');
      for(const form of [stem+'s',stem+'ing',stem])add(past,form);
    }
  }
  if(options.size<3){
    const token=shuffle(pool).sort((a,b)=>b[0].length-a[0].length)[0];
    spelling(lower(token),value=>add(token,value));
  }
  return [...options.values()].slice(0,3);
}
