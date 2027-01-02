import {tenseFor} from '../services/tenseItems';
import React,{useMemo,useRef,useState} from 'react';
import {catalog,bands,stars,nextStep,unlockedThrough,placement,estimate,lessonDeck} from '../services/course';
import {choices,normalize} from '../services/arena';
import {record,languages,history} from '../services/learning';
import {loadFromStorage,saveToStorage} from '../services/storage';
import './Arena.css';
import './Course.css';

// Share the bundled sets with the package picker. Personal imports stay in free practice.
const sets=Object.values(import.meta.glob('/sets/*.json',{eager:true})).map(m=>m.default);
const prefix='slowkaCourse.v1.';
const read=lang=>loadFromStorage(prefix+lang)||{start:0,best:{}};
const label=step=>bands[step.band]+' · '+(step.test?'':'Lekcja '+step.number+' · ')+step.title;
const medal=n=>'★'.repeat(stars(n))+'☆'.repeat(3-stars(n));

function Question({card,bank,pick,answer,advance,last}){
  const options=useMemo(()=>{
    const same=bank.filter(x=>x.sentence===card.sentence && x.band===card.band);
    const values=choices(card,same);
    return values.length ? values : choices(card,bank);
  },[card,bank]);
  const tense=options.length ? tenseFor(card) : undefined;
  const [input,setInput]=useState('');
  return <>
    {tense&&<p>{tense.context}</p>}
    <h2>{card.hint}</h2>
    {options.length?options.map(value=><button key={value} disabled={!!pick}
      className={pick && value===card.answer?'correct':pick?.value===value?'wrong':''}
      onClick={()=>answer(value)}>{value}</button>):
      <form onSubmit={e=>{e.preventDefault();if(input.trim()&&!pick)answer(input);}}>
        <input aria-label="Twoja odpowiedź" value={input} disabled={!!pick} onChange={e=>setInput(e.target.value)}/>
        {!pick&&<button>Sprawdź</button>}
      </form>}
    {pick?<div role="status">
      <p>{pick.ok?'✓ Dobrze!':'Poprawna odpowiedź: '+card.answer}</p>
      {tense&&<p>{tense.why}</p>}
      <button className="accent" onClick={advance}>{last?'Zobacz wynik':'Dalej →'}</button>
    </div>:<button onClick={()=>answer('')}>Nie wiem</button>}
  </>;
}

export default function Course({packages,onExit}){
  const modal=useRef(null);
  const [courses,setCourses]=useState(null);
  const [lang,setLang]=useState(()=>loadFromStorage(prefix+'language')||'en-US');
  const [progress,setProgress]=useState(()=>read(lang));
  const [map,setMap]=useState(false);
  const course=courses?.[lang];
  const steps=course?.steps||[];
  const current=nextStep(steps,progress);
  const unlocked=unlockedThrough(steps,progress);
  const next=steps[current];
  const run=progress.run;
  const step=steps.find(x=>x.id===run?.id);
  const card=run?.deck[run.index];
  const wrong=run?.deck.filter((_,i)=>run.picks[i]?.ok===false);
  const percent=run?Math.floor(100*(run.deck.length-wrong.length)/run.deck.length):0;
  const testing=run?.id==='placement';
  const drill=run?.id==='drill';
  const suggested=testing&&!card?estimate(run.deck.map((item,i)=>({card:item,ok:run.picks[i].ok}))):0;
  const total=steps.filter(s=>s.band>=progress.start);
  const done=total.filter(s=>progress.best[s.id]>=80).length;
  function save(changes){
    const value={...progress,...changes};
    setProgress(value);
    saveToStorage(prefix+lang,value);
  }
  function top(){modal.current.scrollTop=0;}
  function open(){
    if(!courses)setCourses(catalog([...packages,...sets]));
    setMap(false);
    modal.current.showModal();
    top();
  }
  function start(id,deck){
    save({run:{id,deck,index:0,picks:[]}});
    setMap(false);
    top();
  }
  function play(item){start(item.id,lessonDeck(course,item,history(),progress));}
  function answer(value){
    if(run.picks[run.index])return;
    const ok=normalize(value)===card.key;
    if(!testing)record(card,lang,ok,false,true);
    const picks=[...run.picks,{ok,value}];
    const changes={run:{...run,picks}};
    if(step&&picks.length===run.deck.length){
      const score=Math.floor(100*picks.filter(p=>p.ok).length/picks.length);
      changes.best={...progress.best,[step.id]:Math.max(progress.best[step.id]||0,score)};
    }
    save(changes);
  }
  const paused=run&&!!card;
  return <section className="arena course">
    <button className="arena-launch" onClick={open}>
      <span>Moja ścieżka nauki<small>{languages[lang]} · {paused?'Wznów '+(run.index+1)+'/'+run.deck.length:Object.keys(progress.best).length?'Kontynuuj moją ścieżkę':'Wybierz poziom i zacznij'}</small></span>
      <span aria-hidden="true">→</span>
    </button>
    <dialog aria-label="Moja ścieżka nauki" ref={modal} onClose={onExit}>
      <div className="xp-line"><strong>Moja ścieżka nauki</strong><button className="close" aria-label="Zamknij ścieżkę" onClick={()=>modal.current.close()}>×</button></div>
      {course&&(!run||map?<>
        <select aria-label="Język ścieżki" value={lang} onChange={e=>{
          const code=e.target.value;
          saveToStorage(prefix+'language',code);setLang(code);setProgress(read(code));setMap(true);
        }}>
          {Object.keys(courses).map(code=><option key={code} value={code}>{languages[code]}</option>)}
        </select>
        <p>Ukończone etapy {done}/{total.length} · {course.cards.length} haseł</p>
        <progress value={done} max={total.length} aria-label="Ukończone etapy"/>
        {paused?<><button className="accent" onClick={()=>{setMap(false);top();}}>Wznów · {step?label(step):testing?'Test startowy':'Ćwiczenie'} ({run.index+1}/{run.deck.length})</button>
          <button onClick={()=>save({run:null})}>Porzuć bieżącą próbę</button></>:
          next?<button className="accent" onClick={()=>play(next)}>Kontynuuj moją ścieżkę<small>{label(next)}</small></button>:<h2>Cała ścieżka ukończona!</h2>}
        {!paused&&steps.some(s=>s.band!==steps[0].band)&&<button onClick={()=>start('placement',placement(course.cards))}>Dobierz poziom · krótki test</button>}
        <p>Poziomy są orientacyjne. Zdobądź 80%, żeby przejść dalej. Gwiazdki dostajesz za 80%, 90% i 100%. Pakiety możesz ćwiczyć swobodnie na ekranie głównym.</p>
        {bands.map((name,b)=>{
          const list=steps.filter(s=>s.band===b);
          if(!list.length)return null;
          return <details key={lang+name} open={b===next?.band}>
            <summary>{name} · {list.filter(x=>!x.test).length} lekcji {b<progress.start?'· pominięto':''}</summary>
            <div className="trail">{list.map(s=>{
              const locked=steps.indexOf(s)>unlocked;
              const best=progress.best[s.id];
              return <button key={s.id} disabled={!!paused||locked} className={s===next?'accent':s.test?'boss':''} onClick={()=>play(s)}>
                {s.test?'◆':s.number+'.'} {s.title}
                <small>{locked?'🔒 · ':''}{s.core.length} pytań {best!=null?'· '+best+'% '+medal(best):''}</small>
              </button>;
            })}</div>
          </details>;
        })}
      </>:card?<>
        <p>{testing?'Test startowy':drill?'Ćwiczenie błędów':step&&label(step)}</p>
        <progress max={run.deck.length} value={run.picks.length} aria-label="Postęp lekcji"/>
        <p>{card.extra||'Pytanie'} {run.index+1}/{run.deck.length} · {languages[lang]}</p>
        <Question key={run.index} card={card} bank={course.cards} pick={run.picks[run.index]} answer={answer}
          last={run.index+1===run.deck.length} advance={()=>{save({run:{...run,index:run.index+1}});top();}}/>
        <button onClick={()=>{setMap(true);top();}}>Wróć do mapy</button>
      </>:<>
        <h2>{percent}% {step&&medal(percent)}</h2>
        <p>Poprawne odpowiedzi {run.deck.length-wrong.length}/{run.deck.length}</p>
        {testing?<><p>Proponowany start · {bands[suggested]}. Możesz wrócić do wcześniejszych lekcji w każdej chwili.</p>
          <button className="accent" onClick={()=>{save({start:suggested,run:null});top();}}>Zacznij od {bands[suggested]}</button></>:
          <>
            {step&&<p>{percent>=80?next?'Zaliczone!':'Brawo! Ścieżka ukończona.':percent>=60?'Poćwicz błędy i spróbuj ponownie.':'Powtórz lekcję, żeby zdobyć gwiazdkę.'}</p>}
            {wrong.length>0&&<button onClick={()=>start('drill',wrong)}>Przećwicz błędy · {wrong.length}</button>}
            {next&&<button className="accent" onClick={()=>play(next)}>{step===next?'Spróbuj ponownie':'Kontynuuj'}<small>{label(next)}</small></button>}
            {step&&step!==next&&<button onClick={()=>play(step)}>Popraw wynik</button>}
          </>}
        <button onClick={()=>{save({run:null});top();}}>Wróć do mapy</button>
        {wrong.map(x=><p key={x.key}>{x.hint} → <strong>{x.answer}</strong></p>)}
      </>)}
    </dialog>
  </section>;
}
