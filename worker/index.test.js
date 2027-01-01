import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';

const env = { APP_ACCESS_TOKEN: 'test-secret-token-1234567890', OPENROUTER_API_KEY: 'test-openrouter', GROQ_API_KEY: 'test-groq', ALLOWED_ORIGINS: 'https://kamilogram.github.io' };
const body = { description: 'podróże', language: 'angielski', level: 'B1', type: 'word', complexity: 'simple', wordCount: 2, provider: 'auto', exclude: [] };
const make = (data=body, token=env.APP_ACCESS_TOKEN, origin=env.ALLOWED_ORIGINS) => new Request('https://worker.example/generate', { method:'POST', headers:{ Origin: origin, Authorization: 'Bearer '+token, 'Content-Type':'application/json' }, body: JSON.stringify(data) });
const success = () => Response.json({ choices: [{ message: { content: JSON.stringify([{hint:'pociąg',answer:'train'},{hint:'lotnisko',answer:'airport'}]) } }] });

test('rejects unauthorized and incorrect origins without requesting AI', async () => {
  assert.equal((await worker.fetch(make(body,'invalid'), env)).status,401);
  assert.equal((await worker.fetch(make(body,env.APP_ACCESS_TOKEN,'https://other.example'),env)).status,403);
  assert.equal((await worker.fetch(make({...body,wordCount:100}),env)).status,400);
});
test('handles CORS preflight', async () => {
  const r = await worker.fetch(new Request('https://worker.example/generate',{method:'OPTIONS',headers:{Origin:env.ALLOWED_ORIGINS}}),env);
  assert.equal(r.status,204);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'),env.ALLOWED_ORIGINS);
});
test('OpenRouter only requests the free model and returns validated cards', async t => {
  t.mock.method(globalThis,'fetch',async (url, opts) => {
    assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(JSON.parse(opts.body).model,'openai/gpt-oss-120b:free');
    return success();
  });
  const r = await worker.fetch(make({...body,provider:'openrouter'}),env);
  assert.equal(r.status,200);
  assert.equal((await r.json()).provider,'openrouter');
});
test('automatic fallback on rate limit', async t => {
  t.mock.method(globalThis,'fetch',async url => url.includes('openrouter') ? new Response(null,{status:429}) : success());
  const r = await worker.fetch(make(),env);
  assert.equal(r.status,200);
  assert.equal((await r.json()).provider,'groq');
});
test('no fallback for manual provider and no secret in errors', async t => {
  t.mock.method(globalThis,'fetch',async () => Response.json({error:'secret test-openrouter'},{status:429}));
  const r = await worker.fetch(make({...body,provider:'openrouter'}),env);
  assert.equal(r.status,429);
  assert.ok(!(await r.text()).includes('test-openrouter'));
  assert.equal(globalThis.fetch.mock.callCount(),1);
});
test('rejects duplicate or partial AI responses', async t => {
  t.mock.method(globalThis,'fetch',async () => Response.json({choices:[{message:{content:'[{"hint":"kot","answer":"cat"}]'}}]}));
  assert.equal((await worker.fetch(make({...body,provider:'openrouter'}),env)).status,502);
});

test('fills missing pairs after removing duplicates in wrapped JSON', async t => {
  const entries = [{hint:'kot',answer:'cat'},{hint:'kot',answer:'CAT'}];
  let calls = 0;
  t.mock.method(globalThis,'fetch',async () => Response.json({choices:[{message:{content:JSON.stringify({words: calls++ ? [{hint:'pies',answer:'dog'}] : entries})}}]}));
  const r = await worker.fetch(make({...body,provider:'free'}),env);
  const result = await r.json();
  assert.equal(result.model,'openrouter/free');
  assert.deepEqual(result.words.map(w=>w.answer),['cat','dog']);
  assert.equal(calls,2);
});
test('reports provider errors without echoing credentials', async t => {
  t.mock.method(globalThis,'fetch',async () => Response.json({error:{code:401,message:'test-openrouter'}}));
  const r = await worker.fetch(make({...body,provider:'openrouter'}),env);
  const msg = (await r.json()).error;
  assert.match(msg,/HTTP 401/);
  assert.ok(!msg.includes('test-openrouter'));
});

test('returns usable cards immediately when the client accepts partial results', async t => {
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    assert.equal(JSON.parse(options.body).reasoning.enabled, false);
    return Response.json({ choices: [{ finish_reason: 'length', message: {
      content: '{"words":[{"hint":"kot","answer":"cat"},{"hint":"pies"'
    } }] });
  });
  const result = await worker.fetch(make({...body, provider:'free', acceptPartial:true}), env);
  assert.deepEqual((await result.json()).words.map(w => w.answer), ['cat']);
  assert.equal(globalThis.fetch.mock.callCount(), 1);
});

test('does not present an empty truncated response as success', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    choices: [{ finish_reason:'length', message:{content:''} }]
  }));
  const r = await worker.fetch(make({...body, provider:'free', acceptPartial:true}), env);
  assert.equal(r.status, 502);
  assert.match((await r.json()).error, /limitu tokenów/);
});


test('teacher modes have distinct tasks and reject arbitrary modes', async t => {
  const prompts = [];
  t.mock.method(globalThis,'fetch',async (_,opts)=>{
    prompts.push(JSON.parse(opts.body).messages[1].content);
    return success();
  });
  for (const lessonMode of ['grammar','story','compare','sentences']) {
    const response = await worker.fetch(make({...body,lessonMode,provider:'free'}),env);
    assert.equal(response.status,200);
  }
  assert.equal(new Set(prompts).size,4);
  assert.ok(prompts.every(p=>p.includes(body.description) && p.includes(body.level)));
  assert.equal((await worker.fetch(make({...body,lessonMode:'constructor'}),env)).status,400);
});

test('captions endpoint restricts URLs, requires credentials, uses native timed subtitles', async t=>{
  const data={id:'AbC12345678',lang:'en'};
  const req=(payload=data,token)=>new Request('https://worker.example/captions',make(payload,token));
  const configured={...env,SUPADATA_API_KEY:'fake'};
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.equal(url.host,'api.supadata.ai');
    assert.equal(url.searchParams.get('mode'),'native');
    assert.equal(url.searchParams.get('url'),'https://www.youtube.com/watch?v='+data.id);
    assert.equal(opts.headers['x-api-key'],'fake');
    return Response.json({lang:'en',content:[{text:'Fresh water',offset:62100}]});
  });
  assert.equal((await worker.fetch(req(data,'bad'),configured)).status,401);
  assert.equal((await worker.fetch(req(),env)).status,503);
  assert.equal((await worker.fetch(req({...data,id:'https://abc'}),configured)).status,400);
  const result=await worker.fetch(req(),configured);
  assert.equal((await result.json()).lines,'1:02 Fresh water');
  assert.equal(globalThis.fetch.mock.callCount(),1);
});
