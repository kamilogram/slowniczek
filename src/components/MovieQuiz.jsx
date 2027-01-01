import React, {useState,useRef,useEffect} from 'react';
import {generatePackage,getCaptions} from '../services/ai';
import {languages,history,plan} from '../services/learning';
import {videoId,videoLink,clock,parseCaptions,rankTerms,matchCards} from '../services/movie';
import {loadFromStorage,saveToStorage} from '../services/storage';
import './MovieQuiz.css';

const key='slowkaMovie.v1';
export default function MovieQuiz({openSession}) {
  const [last,setLast]=useState(()=>loadFromStorage(key));
  const [link,setLink]=useState('');
  const [lang,setLang]=useState('en-US');
  const [level,setLevel]=useState(()=>plan(history(),'en-US','sentences').level);
  const [count,setCount]=useState(10);
  const [raw,setRaw]=useState('');
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const request=useRef(null);
  useEffect(()=>()=>request.current?.abort(),[]);
  const id=videoId(link);
  function open(quiz) {
    openSession({title:'Quiz z filmu · '+languages[quiz.lang], language:quiz.lang, pool:quiz.cards});
  }
  async function run(action) {
    if(request.current) return;
    const controller=new AbortController();
    request.current=controller;
    const {signal}=controller;
    let timer;
    setError('');
    try {
      if(link.trim() && !id) throw new Error('Sprawdź adres filmu na YouTube lub usuń link.');
      if(action==='fetch') {
        setStatus('Pobieram napisy…');
        timer=setTimeout(()=>controller.abort(),30000);
        const lines=await getCaptions(id,lang.slice(0,2),signal);
        if (!signal.aborted) setRaw(lines);
        return;
      }
      const ranked=rankTerms(parseCaptions(raw),history(),lang,level);
      if(!ranked.length) throw new Error('Nie znaleziono nowych słów. Sprawdź język lub dodaj więcej tekstu.');
      const limit=Math.min(count,ranked.length);
      const cards=[];
      function remember(items) {
        for(const x of items) cards.push({type:'word',answer:x.answer,hint:x.hint,movieContext:x.context,movieId:id,time:x.time,studyLanguage:lang});
        const quiz={lang,level,id,cards:[...cards],ai:action==='ai'};
        setLast(quiz);
        saveToStorage(key,quiz);
        return quiz;
      }
      if(action==='local') {
        const usable=ranked.filter(x=>x.hint.includes('_____') && /\p{L}/u.test(x.hint));
        if(!usable.length) throw new Error('Do luk potrzebuję pełnych zdań. Użyj tłumaczeń AI lub dodaj więcej tekstu.');
        open(remember(usable.slice(0,count)));
        return;
      }
      for(let i=0;i<limit;i+=5){
        setStatus('Tworzę quiz · gotowe '+cards.length+' z '+limit);
        const candidates=ranked.filter(x=>!cards.some(c=>c.answer===x.answer)).slice(0,12);
        const pairs=[];
        for (const x of candidates) {
          const pair=[x.answer,x.context];
          if(JSON.stringify([...pairs,pair]).length<=2000) pairs.push(pair);
        }
        const result=await generatePackage({description:JSON.stringify(pairs),language:languages[lang],wordCount:Math.min(5,limit-i,pairs.length),
          type:'word',level,complexity:'simple',lessonMode:'movie',packageName:'Film'},{signal});
        if(signal.aborted) return;
        const matched=matchCards(candidates,result.words);
        if(!matched.length) throw new Error('AI nie zwróciło słów z napisów. Spróbuj quizu z lukami.');
        remember(matched);
      }
    } catch(e) {
      setError(signal.aborted?'Przerwano. Gotowe fiszki znajdziesz w ostatnim quizie.':e.message);
    } finally {
      clearTimeout(timer);
      request.current=null;
      setStatus('');
    }
  }

  return <details className="movie">
    <summary><span aria-hidden="true">▶</span> Quiz z filmu <span aria-hidden="true">＋</span></summary>
    <div className="movie-body">
      <h3>Przygotuj się do oglądania</h3>
      <p>Wklej transkrypcję z YouTube albo wczytaj napisy. Dodaj link, by wracać do scen z quizu.</p>
      <fieldset disabled={!!status}>
        <label>Link do YouTube · opcjonalnie
          <input type="url" placeholder="https://youtu.be/…" value={link} onChange={e=>setLink(e.target.value)}/>
        </label>
        <div className="movie-grid">
          <label>Język filmu<select value={lang} onChange={e=>{setLang(e.target.value); setLevel(plan(history(),e.target.value,'sentences').level);}}>
            {Object.entries(languages).filter(([l])=>!['zh-CN','ja-JP'].includes(l)).map(([l,name])=><option key={l} value={l}>{name}</option>)}
          </select></label>
          <label>Poziom<select value={level} onChange={e=>setLevel(e.target.value)}>
            {['A1','A2','B1','B2','C1','C2'].map(l=><option key={l}>{l}</option>)}
          </select></label>
        </div>
        {id && <div>
          <a href={videoLink(id)} target="_blank" rel="noopener noreferrer">Otwórz film ↗</a>
          <p>W opisie filmu poszukaj „Pokaż transkrypcję”. Automatyczny import wymaga klucza Supadata i przekazuje tej usłudze adres filmu oraz język.</p>
          <button type="button" disabled={!!raw.trim()} onClick={()=>run('fetch')}>Pobierz napisy przez Supadata</button>
        </div>}
        <label>Napisy lub transkrypcja
          <textarea maxLength={500000} rows={4} value={raw} onChange={e=>setRaw(e.target.value)} placeholder="0:12 We reached a breathtaking waterfall."/>
        </label>
        <label className="movie-file">Wczytaj SRT, VTT lub TXT
          <input type="file" accept=".srt,.vtt,.txt" onChange={async e=>{
            const file=e.target.files[0]; e.target.value='';
            if(!file) return;
            if(file.size>500000) return setError('Wybierz plik do 500 kB.');
            try{setRaw(await file.text());setError('');} catch{setError('Nie udało się odczytać pliku.');}
          }}/>
        </label>
        <label>Liczba fiszek<select value={count} onChange={e=>setCount(Number(e.target.value))}>
          {[5,10,15,20].map(n=><option key={n}>{n}</option>)}
        </select></label>
        <p>Pomijam słowa oznaczone „Wiem”. Jeśli nowych słów jest mniej, quiz będzie krótszy.</p>
        <button type="button" disabled={!raw.trim()} onClick={()=>run('local')}>Rozpocznij quiz z lukami · bez AI</button>
        <p>AI otrzyma wybrane słowa i krótkie fragmenty napisów. Planowane partie po 5 fiszek: {count/5}.</p>
        <button className="primary" type="button" disabled={!raw.trim()} onClick={()=>run('ai')}>Przygotuj tłumaczenia z AI</button>
      </fieldset>
      {status && <div role="status">{status}<button type="button" onClick={()=>request.current?.abort()}>Anuluj</button></div>}
      {error && <p role="alert">{error}</p>}
      {last && !status && <section>
        <h3>Ostatni quiz · {last.cards.length} fiszek</h3>
        <p>{languages[last.lang]} · {last.level} · {last.ai?'Tłumaczenia':'Luki'}</p>
        <button className="primary" type="button" onClick={()=>open(last)}>Rozpocznij quiz</button>
        {last.id && <a target="_blank" rel="noopener noreferrer" href={videoLink(last.id)}>Obejrzyj film ↗</a>}
        <details><summary>Podgląd słów</summary>{last.cards.map(c=><p key={c.answer}><b>{c.answer}</b> · {c.hint} {last.id && Number.isFinite(c.time) && <a href={videoLink(last.id,c.time)} target="_blank" rel="noopener noreferrer">{clock(c.time)} ↗</a>}</p>)}</details>
      </section>}
    </div>
  </details>;
}
