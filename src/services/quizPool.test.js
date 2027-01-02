import test from 'node:test';
import assert from 'node:assert/strict';
import {takeCard} from './quizPool.js';
import {history,record,plan} from './learning.js';

const en='en-US';
const card={hint:'Jest zimno.',answer:'It is cold.',studyLanguage:en};
const next={hint:'ptak',answer:'bird',studyLanguage:en};
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};

test('a revealed sentence leaves the round and stays available to AI',()=>{
  store.clear();
  const deck=[card,next,{...card,source:'duplicate'}];
  record(card,en,false);
  const {remaining,taken}=takeCard(deck,card,en);
  assert.deepEqual(remaining,[next]);
  assert.equal(taken.length,2);
  assert.equal(deck.length,3);
  assert.equal(history()[0].due,true);
  assert.deepEqual(plan(history(),en,'grammar').terms,[card.answer]);
});

test('correcting a known rating does not put it back in the remaining deck',()=>{
  store.clear();
  record(next,en,true);
  const {remaining,taken}=takeCard([next,card],next,en);
  record(next,en,false,true);
  const correction=takeCard(taken,next,en);
  assert.deepEqual(correction.remaining,[]);
  assert.deepEqual(correction.taken,[next]);
  assert.deepEqual(remaining,[card]);
  assert.equal(history()[0].hits,0);
  assert.equal(history()[0].misses,1);
  assert.deepEqual(plan(history(),en,'compare').terms,[next.answer]);
});

test('last card ends the round, other languages and meanings stay distinct',()=>{
  const other={...card,studyLanguage:'fr-FR'};
  const meaning={...card,hint:'Jest chłodno.'};
  assert.deepEqual(takeCard([card],card,en).remaining,[]);
  assert.deepEqual(takeCard([card,other,meaning],card,en).remaining,[other,meaning]);
});
