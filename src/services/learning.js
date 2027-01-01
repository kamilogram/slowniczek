import { activity, day } from './arena.js';
import { loadFromStorage, saveToStorage } from './storage.js';

export const languages = {
  'en-US':'angielski', 'pl-PL':'polski', 'de-DE':'niemiecki', 'es-ES':'hiszpański',
  'it-IT':'włoski', 'fr-FR':'francuski', 'ru-RU':'rosyjski', 'ja-JP':'japoński', 'zh-CN':'chiński'
};
export function locale(name) {
  const value = String(name).toLowerCase();
  return Object.keys(languages).find(code => [languages[code], code.slice(0,2), code.toLowerCase()].includes(value));
}

const key = 'slowkaLearning.v1';
export const history = () => loadFromStorage(key) || [];
export const resumeData = () => loadFromStorage('slowkaResume.v1');
export function record(card, language, known, undo = false, verified = false) {
  if (!card?.answer || !card.hint) return;
  const rows = history();
  const id = JSON.stringify([language,card.hint,card.answer]);
  const old = rows.find(row => row.id === id);
  const hits = Math.max(0,(old?.hits || 0) + Number(known) - Number(undo));
  const misses = (old?.misses || 0) + Number(!known);
  const errors = (old?.errors||[]).filter(n=>n>=day()-13);
  if(!known) errors.push(day());
  const row = { id, errors, language, hint:card.hint, answer:card.answer, type:card.type,
    hits, misses, due:!known, at:Date.now() };
  const result=activity({answer:card.answer,language,correct:known,verified,
    fresh:!rows.some(x=>x.language===language && x.answer.toLowerCase()===card.answer.toLowerCase()),
    difficult:old?.due || old?.misses>0});
  const rest = rows.filter(item => item.id !== id);
  saveToStorage(key, [row,...rest.filter(x=>x.due),...rest.filter(x=>!x.due)].slice(0,1500));
  return result;
}

export function plan(rows, language, mode) {
  const mine = rows.filter(row => row.language === language);
  const recent = [...mine].sort((a,b)=>b.at-a.at).slice(0,30);
  const hits = recent.reduce((n,x)=>n+x.hits,0);
  const total = recent.reduce((n,x)=>n+x.hits+x.misses,0);
  const score = hits / (total || 1);
  const level = total < 5 ? 'A2' : score < .4 ? 'A1' : score < .65 ? 'A2' : score < .85 ? 'B1' : 'B2';
  const ranked = mode === 'story' ? mine.filter(x=>x.hits) :
    mine.sort((a,b)=>Number(b.due)-Number(a.due) || b.misses-a.misses);
  const terms = [...new Set(ranked.map(x=>x.answer))].slice(0,5);
  return { level, terms, total, hits };
}
