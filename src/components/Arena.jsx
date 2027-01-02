import {tenseFor} from '../services/tenseItems';
import React,{useEffect,useRef,useState} from 'react';
import {history,record,locale,languages} from '../services/learning';
import {stats,day,sunday,rank,targets,rewards,mastery,streak,bossDeck,normalize,choices,shuffled,finish,raceBonus} from '../services/arena';
import './Arena.css';

const modes={pick:'Wybór 1 z 4',write:'Wpisywanie',race:'Wyścig · 60 s',boss:'Boss tygodnia'};
const missions=['Poznaj nowe słowa','Powtórz trudne słowa','Odpowiedz poprawnie z rzędu'];
const stages=['Nieznane','Trudne','W nauce','Zapamiętane','Opanowane'];
const flatten=(data,language)=>data.filter(x=>typeof x?.hint==='string' && typeof x.answer==='string' && x.answer.trim() && x.hint.trim())
  .map(x=>({...x,language:x.studyLanguage||x.language||language}));
const stamp=d=>new Date(d*86400000).toLocaleDateString('pl-PL',{timeZone:'UTC',day:'numeric',month:'short'});
function Dashboard({state,rows}) {
  const d=state.date;
  const {length,best}=streak(state.calendar,d);
  const {level,title}=rank(state.xp);
  return <>
    <div className="xp-line"><strong>Poziom {level} · {title}</strong><b>{state.xp} XP</b></div>
    <progress aria-label="Postęp poziomu" max={300} value={level===100?300:state.xp%300}/>
    <p>Seria {length} dni · Rekord {best} · Odznaki bossa {state.wins.length}</p>
    <h3>Misje na dziś</h3>
    {missions.map((name,i)=><div className="quest" key={name}>
      <div className="xp-line"><span>{state.paid[i]?'✓ ':''}{name}</span><b>+{rewards[i]} XP</b></div>
      <div className="xp-line"><progress aria-label={name} max={targets[i]} value={Math.min(targets[i],state.counts[i])}/><small>{Math.min(targets[i],state.counts[i])}/{targets[i]}</small></div>
    </div>)}
    <p>{state.paid.every(Boolean)?'✓ Komplet misji! Zdobywasz':'Za komplet misji'} +150 XP</p>
    <details>
      <summary>Aktywność i znajomość słów</summary>
      <p>Ostatnie 28 dni · ciemniejszy kolor oznacza więcej ocen. Jedna jednodniowa przerwa w serii jest dozwolona.</p>
      <div className="days">{Array.from({length:28},(_,i)=>{
        const date=d-27+i,n=state.calendar[date]||0;
        const label=stamp(date)+' · '+n;
        return <span key={date} title={label} aria-label={label} data-step={n>=20?3:n>=5?2:n?1:0}>{new Date(date*86400000).getUTCDate()}</span>;
      })}</div>
      <p>Nieznane fiszki nie mają jeszcze oceny. Po pięciu trafieniach i przewadze nad błędami fiszka może uzyskać status „Opanowane”.</p>
      {stages.slice(1).map((name,i)=><div key={name} className="xp-line">{name}<strong>{rows.filter(x=>mastery(x)===i+1).length}</strong></div>)}
    </details>
  </>;
}

function Round({mode,source,bank,onUpdate,onClose,week}) {
  const race=mode==='race',boss=mode==='boss';
  const [deck,setDeck]=useState(()=>shuffled(source));
  const [index,setIndex]=useState(0);
  const [result,setResult]=useState(null);
  const [grade,setGrade]=useState(null);
  const [entry,setEntry]=useState('');
  const [report,setReport]=useState(null);
  const [seconds,setSeconds]=useState(60);
  const data=useRef({right:0,total:0,combo:0,score:0,deadline:Date.now()+60000,start:stats().xp,locked:false,done:false});
  const run=data.current;
  const target=Math.ceil(deck.length*.8);
  const card=deck[index];
  const [options,setOptions]=useState(()=>mode==='write'?[]:choices(card,bank));
  const tense=options.length ? tenseFor(card) : undefined;
  const input=useRef(null);
  const conclude=()=>{
    if(run.done) return;
    run.done=true;
    const before=stats();
    const won=boss && run.right>=target;
    const state=finish(mode,run.score,won,week);
    onUpdate(state);
    setReport({won,record:run.score>before.best,xp:state.xp-run.start,first:won&&!before.wins.includes(week)});
  };
  useEffect(()=>{
    if(!race || report) return;
    const timer=setInterval(()=>{
      const left=Math.max(0,Math.ceil((run.deadline-Date.now())/1000));
      setSeconds(left);
      if(!left) conclude();
    },200);
    return ()=>clearInterval(timer);
  },[race,report]);
  useEffect(()=>{if(!result) input.current?.focus();},[result,index]);
  function advance(){
    if(run.done) return;
    if(!race && (index+1===deck.length || (boss && run.right>=target))) return conclude();
    const next=index+1===deck.length?0:index+1;
    const list=next?deck:shuffled(deck);
    setDeck(list);
    setIndex(next);
    setOptions(mode==='write'||(race && run.right>=10)?[]:choices(list[next],bank));
    setGrade(null);setEntry('');setResult(null);run.locked=false;
  }
  useEffect(()=>{
    if(!result || !race) return;
    const id=setTimeout(advance,850);
    return ()=>clearTimeout(id);
  },[result,race]);
  function answer(value){
    if(run.done || run.locked) return;
    if(race && Date.now()>=run.deadline) return conclude();
    run.locked=true;
    const ok=!!normalize(value) && normalize(value)===normalize(card.answer);
    run.total++;
    run.combo=ok?run.combo+1:0;
    if(ok) run.right++;
    const bonus=raceBonus(run.combo);
    if(ok && race){run.score+=bonus.points;run.deadline+=bonus.seconds*1000;}
    const before=stats().xp;
    const state=record(card,card.language,ok,false,true);
    setGrade(mastery(history()[0]));
    onUpdate(state);
    setResult({ok,xp:state.xp-before,seconds:ok && race?bonus.seconds:0});
  }
  if(report) return <div role="status">
    <h2>{boss?(report.won?'Boss pokonany!':'Boss przetrwał'):'Koniec rundy'}</h2>
    <p>Poprawne odpowiedzi: {run.right}/{run.total} · +{report.xp} XP</p>
    {race && <p>{run.score} pkt {report.record?'· Nowy rekord!':''}</p>}
    {report.first && <p>🏅 Odznaka tygodnia · +250 XP wliczone do wyniku</p>}
    <button className="accent" onClick={onClose}>Wróć do wyzwań</button>
  </div>;
  return <>
    <div className="xp-line"><strong>{modes[mode]}</strong><b>{race?seconds+' s · '+run.score+' pkt':(index+1)+' / '+deck.length}</b></div>
    {boss && <><p>Życie bossa · {Math.max(0,target-run.right)}/{target}</p><progress aria-label="Życie bossa" max={target} value={Math.max(0,target-run.right)}/></>}
    <p>{languages[card.language]} · Seria {run.combo} {race?'· ×'+raceBonus(run.combo).points/10:''}</p>
    {tense&&<p>{tense.context}</p>}
    <h2>{card.hint}</h2>
    {options.length ? <div className="answers">{options.map(value=>
      <button key={value} disabled={!!result} className={result && normalize(value)===normalize(card.answer)?'correct':''} onClick={()=>answer(value)}>{value}</button>)}</div> :
      <form onSubmit={e=>{e.preventDefault();if(!result && entry.trim())answer(entry);}}>
        <input ref={input} aria-label="Twoja odpowiedź" placeholder="Wpisz odpowiedź" autoComplete="off" autoCapitalize="off" spellCheck={false} value={entry} disabled={!!result} onChange={e=>setEntry(e.target.value)}/>
        {!result && <button className="accent" disabled={!entry.trim()}>Sprawdź</button>}
      </form>}
    {!result && <button onClick={()=>answer('')}>Nie wiem</button>}
    {result && <div role="status">
      <p><strong>{result.ok?'Dobrze! +'+result.xp+' XP':'Poprawna odpowiedź: '+card.answer}</strong> {result.seconds?' +2 s':''}</p>
      {tense&&!race&&<p>{tense.why}</p>}
      <p>{stages[grade]}</p>
      {!race && <button className="accent" onClick={advance}>Dalej →</button>}
    </div>}
  </>;
}

export default function Arena({packages,active,language,onExit}) {
  const dialog=useRef(null);
  const [state,setState]=useState(()=>stats());
  const [rows,setRows]=useState(history);
  const [selection,setSelection]=useState(active?'active':'easiest');
  const [round,setRound]=useState(null);
  const [visible,setVisible]=useState(false);
  const [notice,setNotice]=useState('');
  const level=rank(state.xp).level;
  const week=sunday(state.date);
  const bosses=bossDeck(rows,state.date);
  const refresh=()=>{setState(stats());setRows(history());};
  useEffect(()=>{
    const tick=setInterval(()=>{if(!round && day()!==state.date)refresh();},30000);
    return ()=>clearInterval(tick);
  },[round,state.date]);
  function start(mode){
    const all=packages.flatMap(p=>flatten(p.data,locale(p.language)));
    const source=mode==='boss'?bosses:selection==='active'?flatten(active,language):
      selection==='hard'?rows.filter(x=>x.due||x.misses):selection==='seen'?rows:
      packages.filter(p=>p.id===selection).flatMap(p=>flatten(p.data,locale(p.language)));
    if(!source.length) return setNotice('Brakuje fiszek w tym zestawie. Wybierz inny pakiet.');
    const bank=[...source,...rows,...all];
    const list=mode==='boss'||mode==='race'?source:shuffled(source).slice(0,20);
    setRound({mode,source:list,bank,week});setNotice('');
    dialog.current.scrollTop=0;
  }
  function stop(){
    setRound(null);refresh();if(dialog.current) dialog.current.scrollTop=0;
  }
  return <div className="arena">
    <button className="arena-launch" onClick={()=>{refresh();setVisible(true);dialog.current.showModal();}}>
      <span>🏆 Wyzwania</span><small>Poz. {level} · {state.xp} XP</small>
    </button>
    <dialog ref={dialog} aria-label="Wyzwania" onClose={()=>{stop();setVisible(false);onExit?.();}}>
      <div className="xp-line"><strong>Wyzwania</strong><button className="close" aria-label="Zamknij" onClick={()=>dialog.current.close()}>×</button></div>
      {visible && (round?<Round {...round} onUpdate={setState} onClose={stop}/>:<>
        <Dashboard state={state} rows={rows}/>
        <h3>Trening</h3>
        <label>Zestaw do gry<select value={selection} onChange={e=>{setSelection(e.target.value);setNotice('');}}>
          {active && <option value="active">Bieżący quiz</option>}
          <option value="hard">Trudne słowa z historii</option>
          <option value="seen">Wszystkie ocenione fiszki</option>
          {packages.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
        </select></label>
        <p>+5 XP za trafienie. Przy mniej niż czterech opcjach wpisz odpowiedź. „Wiem” w zwykłym quizie nie zwiększa serii trafień.</p>
        <div className="answers">{['pick','write'].map(mode=><button key={mode} onClick={()=>start(mode)}>{modes[mode]}</button>)}</div>
        <button className="accent" onClick={()=>start('race')}>Wyścig · 60 s</button>
        <p>Rekord {state.best} pkt · Co 5 trafień z rzędu +2 s i wyższy mnożnik. Po 10 trafieniach wpisujesz odpowiedzi.</p>
        {notice && <p role="alert">{notice}</p>}
        <h3>Boss tygodnia {state.wins.includes(week)?'🏅':''}</h3>
        <p>Od {stamp(week)} · do 20 najtrudniejszych fiszek z błędami. Zdobądź 80% trafień. Pierwsze zwycięstwo w tygodniu daje odznakę i 250 XP.</p>
        <button className="boss" disabled={!bosses.length} onClick={()=>start('boss')}>{bosses.length?'Podejmij walkę · '+bosses.length:'Brak błędów do powtórki'}</button>
      </>)}
    </dialog>
  </div>;
}
