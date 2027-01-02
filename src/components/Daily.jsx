import React, { useEffect, useRef, useState } from 'react';
import { generatePackage, getAISettings } from '../services/ai';
import { history, languages, plan, resumeData } from '../services/learning';
import { loadFromStorage, saveToStorage } from '../services/storage';
import './Daily.css';

const modes = {
  sentences: 'Zdania w kontekście', compare: 'Podobne słowa',
  grammar: 'Gramatyka', story: 'Opowiadanie'
};
const lessonKey = 'slowkaLesson.v1';
const countLabel = n => n === 1 ? '1 fiszkę' : n + (n%10 >= 2 && n%10 <= 4 && (n%100 < 12 || n%100 > 14) ? ' fiszki' : ' fiszek');

function Teacher({rows, openSession}) {
  const [language,setLanguage] = useState(rows[0]?.language || 'en-US');
  const [mode,setMode] = useState('sentences');
  const [manual,setManual] = useState(null);
  const [level,setLevel] = useState('');
  const [lesson,setLesson] = useState(()=>loadFromStorage(lessonKey));
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const request = useRef(null);
  useEffect(()=>()=>request.current?.abort(),[]);
  const suggestion = plan(rows,language,mode);
  const terms = (manual ?? suggestion.terms.join(', ')).trim();
  const target = level || suggestion.level;

  async function createLesson() {
    if (request.current || !terms) return;
    if (!getAISettings().accessToken) {
      setError('Ustaw kod dostępu poniżej w „Generuj pakiet z AI” → „Ustawienia połączenia AI”.');
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    try {
      const result = await generatePackage({
        description:terms, lessonMode:mode, language:languages[language], wordCount:5,
        type:'sentence', level:target, complexity:target.startsWith('A')?'simple':'complex',
        packageName:modes[mode]
      },{signal:controller.signal});
      if (controller.signal.aborted) return;
      const next = {...result,mode,locale:language};
      saveToStorage(lessonKey,next);
      setLesson(next);
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message);
    } finally { request.current = null; setBusy(false); }
  }

  return <section className="tutor" aria-label="Ustawienia nauczyciela">
    <fieldset disabled={busy}>
      <div className="daily-row">
        <label>Język<select value={language} onChange={e=>{setLanguage(e.target.value);setManual(null);}}>
          {Object.entries(languages).map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select></label>
        <label>Poziom<select value={level} onChange={e=>setLevel(e.target.value)}>
          <option value="">Auto · {suggestion.level}</option>
          {['A1','A2','B1','B2','C1','C2'].map(l=><option key={l}>{l}</option>)}
        </select></label>
      </div>
      <p>{suggestion.total ? 'Wiem: ' + suggestion.hits + ' z ' + suggestion.total + ' ocen dla ostatnich fiszek.' : 'Na początek proponuję A2. Po pięciu ocenach dostosuję poziom.'}</p>
      <div className="modes">
        {Object.entries(modes).map(([id,name])=><button type="button" key={id} aria-pressed={id===mode} onClick={()=>setMode(id)}>{name}</button>)}
      </div>
      <label>{mode==='story'?'Poznane słowa':'Słowa do przećwiczenia'}
        <textarea rows="2" maxLength={2000} placeholder="np. eventually, finally, ultimately" value={manual ?? suggestion.terms.join(', ')}
          onChange={e=>setManual(e.target.value)}/>
      </label>
      {manual !== null && <button className="reset-terms" type="button" onClick={()=>setManual(null)}>Przywróć propozycje</button>}
      <p>Wpisz własne słowa lub użyj propozycji z historii. Do AI trafią słowa z pola, język, poziom i rodzaj ćwiczenia.</p>
      <button className="daily-action" type="button" disabled={!terms || terms.length>2000} onClick={createLesson}>{busy?'Przygotowuję lekcję…':'Utwórz lekcję'}</button>
    </fieldset>
    {busy && <button type="button" onClick={()=>request.current?.abort()}>Anuluj</button>}
    {error && <p role="alert">{error}</p>}
    {lesson && !busy && <article className="lesson" key={JSON.stringify(lesson.words)}>
      <h3>Ostatnia lekcja · {lesson.name} · {lesson.level}</h3>
      <p>{lesson.mode==='story'?'Dotknij zdania, aby zobaczyć tłumaczenie.':'Najpierw odpowiedz, potem dotknij zadania, aby sprawdzić wynik.'}</p>
      <p>{lesson.language} · {lesson.provider}</p>
      {lesson.words.map((card,i)=><details key={i}>
        <summary>{lesson.mode==='story'?card.answer:card.hint}</summary>
        <p>{lesson.mode==='story'?card.hint:card.answer}</p>
      </details>)}
      <button type="button" className="daily-action" onClick={()=>openSession({pool:lesson.words,language:lesson.locale,title:lesson.name, review:true})}>Ćwicz z fiszkami</button>
    </article>}
  </section>;
}

export default function Daily({openSession,toggleTheme,revision}) {
  const rows = React.useMemo(history,[revision]);
  const [last] = useState(resumeData);
  const [expanded,setExpanded] = useState(false);
  const due = rows.filter(r=>r.due);
  const progress = (last?.used?.length || 0) + (last?.missed?.length || 0);
  const total = progress + (last?.pool?.length || 0);
  const review = () => openSession({review:true,title:'Powtórka',language:due[0].language,
    pool:due.map(({hint,answer,type,language})=>({hint,answer,type,studyLanguage:language}))});
  return <section className="daily" aria-label="Twoja codzienna nauka">
    <header>
      <svg aria-hidden="true" viewBox="0 0 42 42" width="40" height="40">
        <rect x="3" y="6" width="28" height="32" rx="6" fill="#68d9c0" transform="rotate(-10 17 22)"/>
        <rect x="11" y="4" width="28" height="32" rx="6" fill="#5147c6" transform="rotate(7 25 20)"/>
        <path d="m18 19 5 5 9-10" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <h1>Słowappka</h1>
      <button type="button" aria-label="Przełącz jasny i ciemny motyw" onClick={toggleTheme}>◐</button>
    </header>
    <div className="today">
      <span>Twoja codzienna nauka</span>
      <h2>{due.length?'Masz '+countLabel(due.length)+' do powtórki':rows.length?'Wszystko powtórzone!':'Zacznij od kilku słówek'}</h2>
      <p>{due.length?'Wybierz „Wiem”, gdy pamiętasz odpowiedź.':'W quizie wybierz „Pokaż”, a fiszka trafi do powtórek.'}</p>
      {due.length ? <button type="button" onClick={review}>Rozpocznij powtórkę →</button> : <a href="#packages">Wybierz pakiet ↓</a>}
    </div>
    {last?.pool?.length>0 && <button type="button" className="resume" onClick={()=>openSession(last)}>
      <strong>Kontynuuj naukę <span>→</span></strong>
      <small>{last.title} · {progress}/{total}</small>
      <progress aria-label="Postęp ostatniego quizu" value={progress} max={total}/>
    </button>}
    <button className="teacher-switch" type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      <span aria-hidden="true">✦</span> Inteligentny nauczyciel AI <span>{expanded?'−':'+'}</span>
    </button>
    <div hidden={!expanded}><Teacher rows={rows} openSession={openSession}/></div>
  </section>;
}
