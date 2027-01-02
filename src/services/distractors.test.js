import {tenseItems,tenseFor} from './tenseItems.js';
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
    // An auxiliary can be contracted into the subject (I've / I'd / I'll).
    const opening=x=>x.replace(/^I'(ve|d|ll) /,"I ").split(' ')[0];
    assert.ok(values.every(x=>opening(x)===opening(card.answer)));
    assert.deepEqual(values.filter(x=>x!==card.answer).sort(),[...placementItems.get(card.answer)].sort());
  }
});
test('days and phrasal verbs have close distractors across decks',()=>{
  const get=answer=>verify({language:'en-US',answer,hint:'test'},cards);
  assert.ok(get('Tuesday').every(x=>['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].includes(x)));
  const options=get('We go out every Friday.');
  assert.ok(options.includes('We go down every Friday.'));
  assert.ok(options.every(v=>/^We go \w+ every Friday\.$/.test(v)));
});
test('semantic options across languages',()=>{
  for(const [language,answer] of [['es-ES','¿Dónde está la estación?'],['fr-FR','La fille est ici.'],['it-IT','martedì'],['pl-PL','pacyfista']]){
    const bank=cards.slice(0,5).map(c=>({...c,language}));
    const values=verify({language,answer,hint:'test'},bank);
    if(answer.includes(' '))assert.ok(values.every(v=>v.startsWith(answer.split(' ')[0]+' ')));
    else assert.ok(values.every(v=>!v.includes(' ')));
  }
});
test('meaning changes inside a grammatically stable sentence',()=>{
  const question=cards.find(c=>c.answer==='He goes to school by bus.');
  const bank=cards.map(c=>({...c,language:'en-US'}));
  assert.deepEqual(verify({...question,language:'en-US'},bank).sort(),
    ['by bus','by train','on foot','by bike'].map(mode=>'He goes to school '+mode+'.').sort());
});
test('unknown words use intact answers from the same subject and language',()=>{
  const words=['boarding pass','flight attendant','departure gate','luggage claim','data center','file system'];
  const bank=words.map((answer,i)=>({language:'en-US',answer,hint:'definicja '+i,topic:i<4?'Airport':'Computers'}));
  bank.push({...bank[0],answer:'travel document'},{...bank[1],answer:'bilet',language:'pl-PL'});
  assert.deepEqual(verify(bank[0],bank).sort(),words.slice(0,4).sort());
});
test('an unrelated sentence never supplies a word or creates a spelling exercise',()=>{
  const words=['cobalt','nickel','copper','Silver is a metal.'];
  const bank=words.map((answer,i)=>({answer,language:'en-US',hint:String(i)}));
  assert.deepEqual(choices(bank[0],bank),[]);
});
test('time contrasts are linked to real cards and include context and feedback',()=>{
  assert.equal(tenseItems.size,24);
  for(const [answer,item] of tenseItems){
    const card=cards.find(c=>c.answer===answer);
    assert.ok(card,answer);
    assert.equal(tenseFor(card),item);
    assert.ok(item.context && item.why);
    assert.equal(tenseFor({...card,language:'fr-FR'}),undefined);
    assert.deepEqual(verify(card,cards).sort(),[answer,...item.wrong].sort());
  }
  const shop='By the time I arrived, the shop had closed.';
  assert.ok(placementItems.get(shop).some(x=>x.includes('has closed')));
  assert.ok(tenseItems.get(shop).why.includes('Past Perfect'));
});
