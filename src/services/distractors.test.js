import test from 'node:test';
import assert from 'node:assert/strict';
import {choices,normalize} from './arena.js';
import {placement} from './course.js';
import {placementItems} from './placementItems.js';
import {readdirSync,readFileSync} from 'node:fs';

const dir=new URL('../../sets/',import.meta.url);
const cards=readdirSync(dir).filter(f=>/^English-.*json$/.test(f)).flatMap(f=>{
  const pack=JSON.parse(readFileSync(new URL(f,dir)));
  return pack.words.map(w=>({...w,language:'en-US',band:['A1','A2','B1','B2','C1','C2'].indexOf(pack.level)}));
});
function verify(card,bank){
  const values=choices(card,bank);
  assert.equal(values.length,4,card.answer);
  assert.equal(new Set(values.map(normalize)).size,4,card.answer);
  assert.equal(values.filter(x=>normalize(x)===normalize(card.answer)).length,1);
  return values;
}
test('placement uses 4 of 8 reviewed items per band with a shared opening',()=>{
  const reviewed=cards.filter(c=>placementItems.has(c.answer));
  assert.equal(reviewed.length,48);
  const selected=placement([...cards,{language:'en-US',answer:'Other',band:1}]);
  for(let b=0;b<6;b++){
    assert.equal(reviewed.filter(c=>c.band===b).length,8);
    assert.equal(selected.filter(c=>c.band===b).length,4);
  }
  assert.ok(selected.every(c=>reviewed.includes(c)));
  for(const card of reviewed){
    const values=verify(card,cards);
    assert.ok(values.every(x=>x.split(' ')[0]===card.answer.split(' ')[0]));
    assert.deepEqual(values.filter(x=>x!==card.answer).sort(),[...placementItems.get(card.answer)].sort());
  }
});
test('days and phrasal verbs have close distractors across decks',()=>{
  const get=answer=>verify({language:'en-US',answer,hint:'test'},cards);
  assert.deepEqual(get('Tuesday').sort(),['Tuesday','Thursday','Tomand','Thorday'].sort());
  const options=get('We go out every Friday.');
  assert.ok(options.includes('We go down every Friday.'));
  assert.ok(options.every(v=>/^We go \w+ every Friday\.$/.test(v)));
});
test('other languages, punctuation and spelling fallback',()=>{
  for(const [language,answer] of [['es-ES','¿Dónde está la estación?'],['fr-FR','La fille est ici.'],['it-IT','martedì'],['pl-PL','pacyfista']]){
    const bank=cards.slice(0,5).map(c=>({...c,language}));
    const values=verify({language,answer,hint:'test'},bank);
    if(answer.includes(' '))assert.ok(values.every(v=>v.startsWith(answer.split(' ')[0]+' ')));
    else assert.ok(values.every(v=>!v.includes(' ')));
  }
});
