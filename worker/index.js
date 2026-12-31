const providers = {
  openrouter: {
    key: 'OPENROUTER_API_KEY',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openai/gpt-oss-120b:free',
  },
  groq: {
    key: 'GROQ_API_KEY',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'openai/gpt-oss-120b',
  },
};
const languages = new Set(['polski', 'angielski', 'niemiecki', 'francuski', 'hiszpański', 'włoski', 'rosyjski', 'japoński', 'chiński']);
const levels = new Set(['A1','A2','B1','B2','C1','C2']);

function validate(body) {
  if (!body || typeof body !== 'object') return false;
  return typeof body.description === 'string' && body.description.trim().length > 0 &&
    body.description.length <= 2000 &&
    languages.has(body.language) && levels.has(body.level) &&
    ['word','sentence'].includes(body.type) && ['simple','complex'].includes(body.complexity) &&
    Number.isInteger(body.wordCount) && body.wordCount >= 1 && body.wordCount <= 25 &&
    ['auto','openrouter','groq'].includes(body.provider) &&
    Array.isArray(body.exclude) && body.exclude.length <= 100 &&
    body.exclude.every(v => typeof v === 'string' && v.length <= 500);
}

function prompt(body) {
  const format = body.type === 'word' ? 'words or short phrases' : 'sentences';
  const meaning = body.language === 'polski' ? 'A Polish definition or clear clue in hint; the Polish term in answer.' : 'Polish in hint; the translation in ' + body.language + ' in answer.';
  return [
    'Create exactly ' + body.wordCount + ' distinct ' + format + ' for language practice.',
    meaning, 'CEFR level: ' + body.level + '. Sentence complexity: ' + body.complexity + '.',
    'Topic: ' + JSON.stringify(body.description),
    'Avoid repeating these answers: ' + JSON.stringify(body.exclude),
    'Return only a JSON array with objects containing two nonempty string fields: "hint" and "answer". No Markdown or other text.',
  ].join('\n');
}

function parseWords(content, body) {
  if (typeof content !== 'string') throw new Error('Invalid response');
  const cleaned = content.trim().replace(/^\x60\x60\x60(?:json)?\s*/i, '').replace(/\s*\x60\x60\x60$/, '');
  const raw = JSON.parse(cleaned);
  if (!Array.isArray(raw) || raw.length !== body.wordCount) throw new Error('Invalid count');
  const seen = new Set(body.exclude.map(x => x.trim().toLocaleLowerCase()));
  return raw.map(item => {
    if (!item || typeof item.hint !== 'string' || typeof item.answer !== 'string') throw new Error('Invalid item');
    const hint = item.hint.trim(), answer = item.answer.trim(), id = answer.toLocaleLowerCase();
    if (!hint || !answer || hint.length > 500 || answer.length > 500 || seen.has(id)) throw new Error('Invalid or duplicate item');
    seen.add(id);
    return { hint, answer, type: body.type };
  });
}

// Compare digests without an early exit. The access code is independent of provider secrets.
async function authorized(request, env) {
  if (!env.APP_ACCESS_TOKEN || env.APP_ACCESS_TOKEN.length < 24) return false;
  const header = request.headers.get('Authorization') || '';
  if (!header.startsWith('Bearer ') || header.length > 512) return false;
  const encode = new TextEncoder();
  const [a,b] = await Promise.all([header.slice(7), env.APP_ACCESS_TOKEN].map(s => crypto.subtle.digest('SHA-256', encode.encode(s))));
  let different = 0;
  const aa = new Uint8Array(a), bb = new Uint8Array(b);
  for (let i=0; i<aa.length; i++) different |= aa[i] ^ bb[i];
  return different === 0;
}

async function generate(name, body, env) {
  const p = providers[name];
  const response = await fetch(p.url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env[p.key], 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: p.model,
      messages: [
        { role: 'system', content: 'You are a language tutor. Produce accurate, practical language flashcards in the requested JSON format.' },
        { role: 'user', content: prompt(body) },
      ],
      max_tokens: 6000,
    }),
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) {
    const err = new Error('Provider failed');
    err.status = response.status;
    throw err;
  }
  const data = await response.json();
  return parseWords(data?.choices?.[0]?.message?.content, body);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = origin && allowed.includes(origin) ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Vary': 'Origin',
    } : {};
    const json = (body, status=200) => Response.json(body, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });
    if (origin && !allowed.includes(origin)) return json({ error: 'Niedozwolone źródło.' }, 403);
    if (new URL(request.url).pathname !== '/generate') return json({ error: 'Nie znaleziono.' }, 404);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'Metoda niedozwolona.' }, 405);
    if (!await authorized(request, env)) return json({ error: 'Nieprawidłowy kod dostępu do serwera AI.' }, 401);
    let body;
    try {
      const raw = await request.text();
      if (raw.length > 55000) return json({ error: 'Zapytanie zbyt duże.' }, 413);
      body = JSON.parse(raw);
    } catch { return json({ error: 'Nieprawidłowy JSON.' }, 400); }
    if (!validate(body)) return json({ error: 'Nieprawidłowe parametry pakietu.' }, 400);
    const candidates = (body.provider === 'auto' ? ['openrouter','groq'] : [body.provider]).filter(p => env[providers[p].key]);
    if (!candidates.length) return json({ error: 'Brak klucza wybranego dostawcy na serwerze.' }, 503);
    let limited = false;
    for (const name of candidates) {
      try {
        const words = await generate(name, body, env);
        return json({ words, provider: name, model: providers[name].model });
      } catch (e) {
        limited ||= e.status === 429;
      }
    }
    return json({ error: limited ? 'Limit darmowego AI lub przeciążenie. Spróbuj później albo wybierz innego dostawcę.' : 'AI nie zwróciło poprawnego pakietu. Spróbuj ponownie lub wybierz mniej pozycji.' }, limited ? 429 : 502);
  },
};
