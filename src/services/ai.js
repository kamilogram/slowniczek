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

export async function generatePackage({ description, language, wordCount, type, level, complexity, packageName }) {
  const { endpoint, accessToken, provider } = getAISettings();
  if (!endpoint || !accessToken) throw new Error('Skonfiguruj adres i kod dostępu w ustawieniach AI.');
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('Nieprawidłowy adres HTTPS serwera AI.');
  }
  if (!Number.isInteger(wordCount) || wordCount < 1 || wordCount > 100) throw new Error('Nieprawidłowa liczba słówek.');
  const words = [], usedProviders = new Set();
  while (words.length < wordCount) {
    const count = Math.min(25, wordCount - words.length);
    const response = await fetch(new URL('/generate', url), {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ description, language, wordCount: count, type, level, complexity, provider, exclude: words.map(w => w.answer) }),
      signal: AbortSignal.timeout(100000),
    });
    let result;
    try { result = await response.json(); } catch { throw new Error('Nieprawidłowa odpowiedź serwera AI.'); }
    if (!response.ok) throw new Error(result.error || 'Błąd serwera AI (' + response.status + ').');
    if (!Array.isArray(result.words) || result.words.length !== count) throw new Error('Niepełny pakiet z AI.');
    const seen = new Set(words.map(w => w.answer.toLocaleLowerCase()));
    for (const item of result.words) {
      if (typeof item?.hint !== 'string' || typeof item?.answer !== 'string' || !item.hint.trim() || !item.answer.trim() || seen.has(item.answer.trim().toLocaleLowerCase())) {
        throw new Error('AI zwróciło nieprawidłowe lub powtarzające się słówka.');
      }
      seen.add(item.answer.trim().toLocaleLowerCase());
      words.push({ hint: item.hint.trim(), answer: item.answer.trim(), type });
    }
    usedProviders.add(result.provider === 'groq' ? 'Groq' : 'OpenRouter');
  }
  return {
    name: packageName,
    language: language.charAt(0).toUpperCase() + language.slice(1),
    type,
    words,
    count: words.length,
    provider: [...usedProviders].join(' + '),
    level,
  };
}
