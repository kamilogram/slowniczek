import test from 'node:test';
import assert from 'node:assert/strict';
import {videoId,videoLink,clock,parseCaptions,rankTerms,matchCards} from './movie.js';

test('strict YouTube links and exact timestamps',()=>{
  const id='abcde12345_';
  for(const url of ['youtu.be/','https://m.youtube.com/watch?v=','www.youtube.com/shorts/','https://youtube.com/embed/']) assert.equal(videoId(url+id),id);
  assert.equal(videoId('https://youtube.com.bad.org/watch?v='+id),'');
  assert.equal(videoLink('javascript:alert(1)',2),'');
  assert.equal(videoLink(id,61),'https://www.youtube.com/watch?v='+id+'&t=61s');
  assert.equal(clock(61),'1:01');
});
test('SRT VTT YouTube and plain text',()=>{
  const cues=parseCaptions('WEBVTT\n\n1\n00:01:02,030 --> 00:01:03,080\n<i>Unforgettable journey</i>\n\n01:04.500 --> 01:05.200 align:start\nTime flies\n[1:07] Indeed\n1:28\nNext scene');
  assert.deepEqual(cues.map(c=>c.time),[62,64,67,88]);
  assert.equal(cues[0].text,'Unforgettable journey');
  assert.equal(parseCaptions('Hello world. Thank you.')[1].time,null);
});
test('history, phrasal verbs, cloze hints, model output grounding',()=>{
  const rows=[{language:'en-US',answer:'JOURNEY',due:false}];
  const cards=rankTerms(parseCaptions('0:11 They run out of fuel on an unforgettable journey.'),rows,'en-US','B2');
  assert.ok(cards.some(c=>c.answer==='run out of'));
  assert.ok(!cards.some(c=>c.answer==='journey'));
  const verified=matchCards(cards,[{answer:'Unforgettable',hint:'niezapomniany'},{answer:'invented'},{answer:'unforgettable'}]);
  assert.equal(verified.length,1);
  assert.equal(verified[0].time,11);
  assert.equal(verified[0].hint,'niezapomniany');
  assert.ok(cards.find(c=>c.answer==='fuel').hint.includes('_____'));
});
