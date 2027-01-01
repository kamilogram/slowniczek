import { loadFromStorage, saveToStorage } from './storage';

const SETTINGS_KEY = 'slowkaAISettings';
const defaults = { endpoint: 'https://slowniczek.kamilgl.workers.dev', accessToken: '', provider: 'auto' };
export const getAISettings = () => ({ ...defaults, ...(loadFromStorage(SETTINGS_KEY) || {}) });

export function saveAISettings(settings) {
  const clean = {
    endpoint: String(settings.endpoint || '').trim().replace(/\/+$/, ''),
    accessToken: String(settings.accessToken || '').trim(),
    provider: ['auto','openrouter','free','groq'].includes(settings.provider) ? settings.provider : 'auto',
  };
  if (clean.endpoint) {
    const url = new URL(clean.endpoint);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
      throw new Error('Podaj adres HTTPS serwera AI, bez dodatkowej ścieżki.');
    }
  }
  saveToStorage(SETTINGS_KEY, clean);
  return clean;
}

export async function getCaptions(id, lang, signal) {
  const { endpoint, accessToken } = getAISettings();
  if (!accessToken) throw new Error('Najpierw ustaw kod dostępu w generatorze AI lub wklej napisy.');
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error('Sprawdź adres serwera AI.');
  const res = await fetch(new URL('/captions',url), {
    method:'POST', signal, headers:{Authorization:'Bearer '+accessToken,'Content-Type':'application/json'},
    body:JSON.stringify({id,lang})
  });
  const result = await res.json();
  if (!res.ok || !result.lines) throw new Error(result.error || 'Nie pobrano napisów.');
  return result.lines;
}

export async function generatePackage({ description, language, wordCount, type, level, complexity, lessonMode, packageName }, { signal, onProgress, onPartial } = {}) {
  const { endpoint, accessToken, provider } = getAISettings();
  if (!endpoint || !accessToken) throw new Error('Skonfiguruj adres i kod dostępu w ustawieniach AI.');
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('Nieprawidłowy adres HTTPS serwera AI.');
  }
  if (!Number.isInteger(wordCount) || wordCount < 1 || wordCount > 100) throw new Error('Nieprawidłowa liczba słówek.');
  const words = [], usedProviders = new Set();
  const batchSize = 5;
  const seconds = 120;
  const snapshot = () => ({
    name: packageName,
    language: language.charAt(0).toUpperCase() + language.slice(1),
    type, words: words.slice(), count: words.length,
    provider: [...usedProviders].join(' + '), level,
  });
  while (words.length < wordCount) {
    if (signal?.aborted) throw new DOMException('Anulowano', 'AbortError');
    const count = Math.min(batchSize, wordCount - words.length);
    onProgress?.({ done: words.length, count, total: wordCount, seconds, started: Date.now() });
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, seconds * 1000);
    let response, result;
    try {
      response = await fetch(new URL('/generate', url), {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ description, language, wordCount: count, type, level, complexity, lessonMode, provider, acceptPartial: true, exclude: words.map(w => w.answer) }),
        signal: controller.signal,
      });
      result = await response.json();
    } catch (err) {
      if (signal?.aborted) throw err;
      if (controller.signal.aborted) throw new Error('Brak odpowiedzi po ' + seconds + ' s. Spróbuj ponownie lub zmień model.');
      if (err instanceof SyntaxError) throw new Error('Nieprawidłowa odpowiedź serwera AI.');
      throw new Error('Przerwano połączenie z serwerem AI. Sprawdź połączenie z internetem.');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
    if (!response.ok) throw new Error(result?.error || 'Błąd serwera AI (' + response.status + ').');
    if (!Array.isArray(result?.words) || !result.words.length || result.words.length > count) throw new Error('Niepełny pakiet z AI.');
    const seen = new Set(words.map(w => w.answer.toLowerCase()));
    for (const item of result.words) {
      if (typeof item?.hint !== 'string' || typeof item?.answer !== 'string' || !item.hint.trim() || !item.answer.trim() || seen.has(item.answer.trim().toLowerCase())) {
        throw new Error('AI zwróciło nieprawidłowe lub powtarzające się słówka.');
      }
      seen.add(item.answer.trim().toLowerCase());
      words.push({ hint: item.hint.trim(), answer: item.answer.trim(), type });
    }
    usedProviders.add(result.provider === 'groq' ? 'Groq' : 'OpenRouter');
    if (lessonMode) break;
    if (words.length < wordCount) onPartial?.(snapshot());
  }
  return snapshot();
}
