export function videoId(value) {
  try {
    const url = new URL(value.trim().replace(/^(?!https?:\/\/)/i,'https://'));
    const host = url.hostname.replace(/^(www|m|music)\./,'');
    const parts = url.pathname.split('/');
    const id = host === 'youtu.be' ? parts[1] : host !== 'youtube.com' ? '' :
      parts[1] === 'watch' ? url.searchParams.get('v') :
      ['shorts','live','embed'].includes(parts[1]) ? parts[2] : '';
    return /^[\w-]{11}$/.test(id || '') ? id : '';
  } catch { return ''; }
}
export function videoLink(id, time) {
  if (!/^[\w-]{11}$/.test(id || '')) return '';
  return 'https://www.youtube.com/watch?v='+id+(Number.isFinite(time)?'&t='+Math.floor(time)+'s':'');
}
export const clock = s => Math.floor(s/60)+':'+String(s%60).padStart(2,'0');

export function parseCaptions(raw) {
  const cues=[];
  let time=null, metadata=false;
  for (const line of raw.replace(/^\uFEFF/,'').split(/\r\n?|\n/)) {
    let text=line.trim();
    if (!text) { metadata=false; continue; }
    if (/^(NOTE|STYLE|REGION)\b/.test(text)) metadata=true;
    if (metadata || /^(WEBVTT|Kind:|Language:|\d+$)/.test(text)) continue;
    const stamp=text.match(/^\[?((?:\d{1,3}:)?\d{1,3}:\d{2})(?:[.,]\d+)?\]?(?:\s+|$)/);
    if (stamp) {
      time=stamp[1].split(':').reduce((n,v)=>n*60+Number(v),0);
      text=text.slice(stamp[0].length).replace(/^-->\s*\S+.*$/,'');
    }
    text=text.replace(/<[^>]*>|\[[^\]]*\]/g,' ').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/\s+/g,' ').trim();
    if (!text || text===cues.at(-1)?.text) continue;
    for (const part of text.split(/(?<=[.!?])\s+/)) cues.push({text:part,time});
  }
  return cues;
}
const common=new Set(('this that what with from they them their there here have been being some then about would could should were your just like into will when more only because where which people really going very also know time make than want these those something everything think thing things right first after before much every even through never always other over well thank thanks video channel subscribe music applause laughter yeah okay gonna dont does thats youre come take little down back again good great look around still powiedział jest było jestes przez które bardzo teraz tego się jeszcze będzie oraz jako żeby tylko wszystko auch nicht eine einen oder sich ist sind das que para como pero dans avec pour vous nous cette della come sono questo это чтобы когда').split(' '));
const normal = s=>s.toLowerCase().replaceAll('’',"'").trim();
export function rankTerms(cues, rows, language, level) {
  const known=new Set(), due=new Set(), terms=new Map();
  for (const r of rows) if (r.language===language) (r.due?due:known).add(normal(r.answer));
  const min={A1:3,A2:4,B1:5,B2:6,C1:7,C2:8}[level]||4;
  for(const {text,time} of cues) {
    const phrases = language==='en-US' ? text.matchAll(/\b(?:put up with|run out of|look forward to|come across|figure out|carry out|give up|break down|turn out|take over|take into account|on the verge of|in spite of|by and large|once in a while|get away with|catch up with|make up for|rule out|cope with|bring up|look after|pick up|set up|find out|end up|cut corners|break the ice|out of the blue)\b/gi) : [];
    const tokens = text.matchAll(/[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu);
    for(const match of [...phrases,...tokens]) {
      const term=normal(match[0]);
      if (term.length<3 || term.length>40 || common.has(term) || (known.has(term)&&!due.has(term))) continue;
      const prev=terms.get(term);
      if(prev){prev.freq++;continue;}
      const start=Math.max(0,match.index-54);
      const context=text.slice(start,match.index+term.length+54);
      const hint=context.replace(new RegExp("(?<![\\p{L}\\p{M}])"+term.replaceAll("'","['’]")+"(?![\\p{L}\\p{M}])",'giu'),'_____');
      terms.set(term,{answer:term,context,time,hint,freq:1});
    }
  }
  const score=x=>Math.min(x.answer.length,13) + (x.answer.length>=min?5:0) + (due.has(x.answer)?12:0) - Math.log2(x.freq);
  return [...terms.values()].sort((a,b)=>score(b)-score(a));
}

export function matchCards(candidates, words) {
  const map=new Map(candidates.map(x=>[x.answer,x]));
  return words.flatMap(w=>{
    const term=normal(w.answer);
    const card=map.get(term);
    if (!card) return [];
    map.delete(term);
    return [{...card,hint:w.hint}];
  });
}
