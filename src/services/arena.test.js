import test from 'node:test';
import assert from 'node:assert/strict';
import {activity,stats,streak,finish,day,sunday,rank,choices,normalize,bossDeck,raceBonus,mastery} from './arena.js';
const map=new Map();
globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
const d=day(new Date(2027,0,1));
test('missions award exactly once, ordinary self-ratings never score verified hits',()=>{
  map.clear();
  for(let i=0;i<10;i++)activity({answer:String(i),language:'en',fresh:true,correct:true},d);
  assert.equal(stats(d).xp,50);
  assert.equal(stats(d).combo,0);
  for(let i=0;i<15;i++)activity({answer:String(i),language:'en',fresh:false,difficult:true},d);
  for(let i=0;i<10;i++)activity({answer:String(i),language:'en',verified:true,correct:true,difficult:true},d);
  assert.deepEqual(stats(d).counts,[10,15,10]);
  assert.equal(stats(d).xp,425);
  activity({answer:'a',language:'en',verified:true,correct:false},d);
  assert.equal(stats(d).combo,0);
  assert.equal(stats(d).xp,425);
  assert.deepEqual(stats(d+1).counts,[0,0,0]);
  assert.equal(stats(d+1).xp,425);
});
test('one protected day, second gap resets current run but preserves best',()=>{
  assert.deepEqual(streak({1:2,2:4,4:2},4),{length:3,best:3});
  assert.deepEqual(streak({1:2,2:4,4:2,6:1},6),{length:1,best:3});
  assert.equal(streak({4:1},7).length,0);
});
test('weekly selection and rewards',()=>{
  map.clear();
  assert.equal(sunday(d),day(new Date(2026,11,27)));
  const rows=Array.from({length:25},(_,i)=>({answer:String(i),errors:Array(i+1).fill(d)}));
  const boss=bossDeck([...rows,{errors:[d-14]}],d);
  assert.equal(boss.length,20);
  assert.equal(boss[0].answer,'24');
  finish('boss',0,true,sunday(d));
  assert.equal(finish('boss',0,true,sunday(d)).xp,250);
  assert.equal(finish('boss',0,true,sunday(d)+7).xp,500);
});
test('distinct choices in the same language, typed comparisons',()=>{
  const deck=['one','two','three','four','ONE','five'].map((answer,i)=>({answer,hint:String(i),language:i===5?'fr':'en'}));
  const list=choices(deck[0],deck);
  assert.equal(new Set(list.map(normalize)).size,4);
  assert.ok(!list.includes('five'));
  assert.deepEqual(choices(deck[0],deck.slice(0,3)),[]);
  assert.equal(normalize('  I’m   HERE! '),"i'm here");
  assert.notEqual(normalize('kąt'),normalize('kat'));
});
test('race high score, multiplier cap, mastery and levels',()=>{
  map.clear();
  assert.deepEqual(raceBonus(5),{seconds:2,points:20});
  assert.equal(raceBonus(50).points,50);
  finish('race',80,false);
  assert.equal(finish('race',30,false).best,80);
  assert.equal(mastery({hits:5,misses:1,due:false}),4);
  assert.deepEqual(rank(30000),{level:100,title:'Legenda'});
});
