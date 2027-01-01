import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {catalog,lessonDeck,placement,unlockedThrough} from './course.js';
import {choices,normalize} from './arena.js';
import easiest from '../data/english/easiest.js';
import sentences from '../data/zdania.js';

const dir=new URL('../../sets/',import.meta.url);
const sets=readdirSync(dir).filter(name=>name.endsWith('.json')).map(name=>JSON.parse(readFileSync(new URL(name,dir),'utf8')));
const local=[{id:'easiest',language:'en',data:easiest},{type:'sentence',language:'en',data:sentences.pierwsze}];
const before=catalog([...local,...sets.filter(p=>!p.words.some(w=>w.unit))])['en-US'];
const course=catalog([...local,...sets])['en-US'];
const added=course.steps.filter(s=>s.authored);

test('authored units preserve every existing lesson and test ID',()=>{
  const byId=new Map(course.steps.map(s=>[s.id,s]));
  assert.equal(byId.size,course.steps.length);
  for(const s of before.steps){
    assert.ok(byId.has(s.id));
    if(!s.test)assert.deepEqual(byId.get(s.id).core,s.core);
  }
  const done=before.steps[5];
  assert.ok(unlockedThrough(course.steps,{best:{[done.id]:90}})>=course.steps.indexOf(byId.get(before.steps[6].id)));
});

test('both practice packs form ordered, distinct, playable lessons',()=>{
  const keys=new Set(before.cards.map(c=>c.key));
  assert.equal(added.length,43);
  for(const s of added){
    assert.equal(s.core.length,15);
    assert.deepEqual(lessonDeck(course,s,[],{best:{}}),s.core);
    assert.equal(s.core[0].sentence,false);
    assert.equal(s.core.at(-1).sentence,true);
    for(const [i,c] of s.core.entries()){
      assert.equal(c.order,i);
      assert.equal(c.topic,s.title);
      assert.ok(!keys.has(c.key));
      keys.add(c.key);
      const options=choices(c,s.core);
      assert.equal(options.filter(o=>normalize(o)===c.key).length,1);
    }
  }
  assert.equal(keys.size,course.cards.length);
});

test('six levels are represented in placement and final assessments',()=>{
  assert.equal(placement(course.cards).length,24);
  for(let b=0;b<6;b++){
    const steps=course.steps.filter(s=>s.band===b);
    const exam=steps.at(-1);
    assert.ok(exam.test);
    assert.equal(exam.core.length,20);
    assert.equal(new Set(exam.core.map(c=>c.key)).size,20);
    assert.ok(exam.core.some(c=>c.unit));
    assert.ok(exam.core.every(c=>c.band===b));
    assert.ok(exam.core.some(c=>c.sentence)&&exam.core.some(c=>!c.sentence));
  }
});
