import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog,stars,placement,estimate,nextStep,lessonDeck} from './course.js';
const pack=(name,n)=>({name,language:'Angielski',words:Array.from({length:n},(_,i)=>({answer:name+' '+i,hint:String(i)}))});
const packs=[pack('A1',40),pack('B1',20),pack('C1',2)];
const course=catalog(packs)['en-US'];
test('stable lessons, unique answers per language, small bands folded',()=>{
  const copy=structuredClone(packs);
  const c=catalog([...packs,pack('A1',5),{...pack('A1',5),language:'it'}]);
  assert.deepEqual(copy,packs);
  assert.deepEqual(c['en-US'],course);
  assert.equal(c['it-IT'].cards.length,5);
  assert.equal(course.cards.length,62);
  assert.deepEqual(course.steps.map(s=>s.core.length),[20,20,20,22,20]);
});
test('final test must be passed before advancing',()=>{
  assert.deepEqual([59,60,79,80,89,90,99,100].map(stars),[0,0,0,1,1,2,2,3]);
  const best={};
  course.steps.forEach((s,i)=>{
    best[s.id]=79;
    assert.equal(nextStep(course.steps,{best}),i);
    best[s.id]=80;
    assert.equal(nextStep(course.steps,{best}),i+1);
  });
  assert.equal(nextStep(course.steps,{start:2}),3);
});
test('placement finds first weak available level',()=>{
  const deck=placement(course.cards);
  assert.equal(deck.length,8);
  assert.equal(estimate(deck.map(card=>({card,ok:card.band===0}))),2);
  assert.equal(estimate(deck.map(card=>({card,ok:false}))),0);
});
test('reviews at most five difficult words, in the same language only',()=>{
  const [first,second]=course.steps;
  const rows=first.core.map(x=>({...x,due:true,misses:1}));
  const state={best:{[first.id]:88}};
  assert.equal(lessonDeck(course,second,rows,state).length,25);
  assert.equal(lessonDeck(course,second,rows.map(r=>({...r,language:'it-IT'})),state).length,20);
});
test('English proofreading preserves lesson and test IDs but grades the revised answer',()=>{
  const build=answer=>catalog([{language:'en',type:'sentence',words:[{hint:'Przetrzyj stół, bo jest brudny.',answer}]}])['en-US'];
  const old=build('Wipe the table, it’s dirty.');
  const revised=build('Wipe the table because it’s dirty.');
  assert.deepEqual(old.steps.map(s=>s.id),revised.steps.map(s=>s.id));
  assert.equal(revised.steps[0].core[0].key,"wipe the table because it's dirty");
  assert.notEqual(old.cards[0].key,revised.cards[0].key);
});
test('proofreading preserves Spanish progress and scopes historical answers by language',()=>{
  const answer='Hace mal tiempo.';
  const pack={language:'es',type:'sentence',words:[{hint:'Jest brzydka pogoda.',answer}]};
  const courses=catalog([pack,{...pack,language:'it'}]);
  const card=courses['es-ES'].cards[0];
  assert.equal(card.answer,answer);
  assert.equal(card.key,'hace mal tiempo');
  assert.equal(card.progressKey,'este es un clima feo');
  assert.equal(courses['it-IT'].cards[0].progressKey,card.key);
});
