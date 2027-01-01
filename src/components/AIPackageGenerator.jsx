import React, { useEffect, useRef, useState } from 'react';
import { generatePackage, getAISettings, saveAISettings } from '../services/ai';
import './AIPackageGenerator.css';

export default function AIPackageGenerator({ onAddPackage, onStartQuiz, onToggleGenerator }) {
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('angielski');
  const [wordCount, setWordCount] = useState('10');
  const [type, setType] = useState('sentence');
  const [level, setLevel] = useState('A1');
  const [complexity, setComplexity] = useState('simple');
  const [packageName, setPackageName] = useState('');
  const [preview, setPreview] = useState(null);
  const request = useRef(null);
  const [progress, setProgress] = useState(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!progress) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [progress]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showGenerator, setShowGenerator] = useState(false);
  const [settings, setSettings] = useState(getAISettings);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState('');
  const saveSettings = () => {
    try {
      setSettings(saveAISettings(settings));
      setSettingsStatus('Zapisano ustawienia AI na tym urządzeniu.');
    } catch (err) { setSettingsStatus(err.message); }
  };

  const languages = [
    'polski',
    'angielski',
    'niemiecki',
    'francuski',
    'hiszpański',
    'włoski',
    'rosyjski',
    'japoński',
    'chiński',
  ];

  const wordCounts = ['10', '20', '30', '50', '100'];
  const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  const handleGenerate = async () => {
    if (!description.trim()) {
      setError('Opisz czego chcesz się nauczyć');
      return;
    }

    if (!packageName.trim()) {
      setError('Wpisz nazwę pakietu');
      return;
    }

    if (request.current) return;
    setLoading(true);
    setError(null);
    try { saveAISettings(settings); } catch (err) { setLoading(false); setError(err.message); return; }
    const controller = new AbortController();
    request.current = controller;
    setPreview(null);
    setNow(Date.now());

    try {
      const generated = await generatePackage({
        description: description.trim(),
        language,
        wordCount: parseInt(wordCount),
        type,
        level,
        complexity,
        packageName: packageName.trim(),
      }, { signal: controller.signal, onProgress: setProgress, onPartial: part => setPreview({ ...part, targetCount: Number(wordCount) }) });

      if (!controller.signal.aborted) setPreview(generated);
    } catch (err) {
      if (!controller.signal.aborted) setError('Błąd: ' + err.message);
    } finally {
      request.current = null;
      setProgress(null);
      setLoading(false);
    }
  };

  const handleAddPackage = () => {
    if (!preview) return;

    onAddPackage(preview);
    
    // Reset form
    setDescription('');
    setPackageName('');
    setPreview(null);
    setShowGenerator(false);
    onToggleGenerator?.(false);
  };

  const handleStartQuiz = () => {
    if (!preview) return;
    onStartQuiz(preview);
    // Reset form
    setDescription('');
    setPackageName('');
    setPreview(null);
    setShowGenerator(false);
    onToggleGenerator?.(false);
  };

  const handleToggle = () => {
    const newState = !showGenerator;
    setShowGenerator(newState);
    if (onToggleGenerator) {
      onToggleGenerator(newState);
    }
  };

  return (
    <div className="ai-generator">
      <button 
        className="btn-toggle-generator"
        onClick={handleToggle}
      >
        🤖 {showGenerator ? 'Ukryj' : 'Generuj pakiet z AI'}
      </button>

      {showGenerator && (
        <div className="generator-form">
          <h3>Generuj pakiet z AI</h3>
          <div className="form-group">
            <label htmlFor="ai-provider">Dostawca AI</label>
            <select id="ai-provider" value={settings.provider} disabled={loading} onChange={e => setSettings(s => ({ ...s, provider: e.target.value }))}>
              <option value="auto">Automatycznie — OpenRouter, potem Groq</option>
              <option value="openrouter">OpenAI GPT-OSS-120B (OpenRouter, darmowy)</option>
              <option value="free">OpenRouter — dowolny darmowy model</option>
              <option value="groq">GPT-OSS-120B (Groq)</option>
            </select>
            <button type="button" disabled={loading} onClick={() => setShowSettings(v => !v)} aria-expanded={showSettings}>Ustawienia połączenia AI</button>
            {(!settings.endpoint || !settings.accessToken || showSettings) && (
              <>
                <label htmlFor="ai-endpoint">Adres serwera AI (HTTPS)</label>
                <input id="ai-endpoint" type="url" placeholder="https://slowappka-ai…workers.dev" value={settings.endpoint} onChange={e => setSettings(s => ({ ...s, endpoint: e.target.value }))} disabled={loading} />
                <label htmlFor="ai-token">Osobisty kod dostępu do serwera (nie klucz API)</label>
                <input id="ai-token" type="password" autoComplete="off" value={settings.accessToken} onChange={e => setSettings(s => ({ ...s, accessToken: e.target.value }))} disabled={loading} />
                <p>Kod dostępu jest zapisywany lokalnie na tym urządzeniu. Klucze dostawców pozostają na serwerze.</p>
                <button type="button" onClick={saveSettings} disabled={loading}>Zapisz ustawienia</button>
                {settingsStatus && <p role="status">{settingsStatus}</p>}
              </>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description">Opisz czego chcesz się nauczyć:</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="np. Słówka o zwierzętach, Kolory, Rozmowy w restauracji..."
              rows="3"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="package-name">Nazwa pakietu:</label>
            <input
              id="package-name"
              type="text"
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              placeholder="np. Zwierzęta A1"
              disabled={loading}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="language">Język:</label>
              <select
                id="language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                disabled={loading}
              >
                {languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang.charAt(0).toUpperCase() + lang.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="word-count">Ilość słówek/zdań:</label>
              <select
                id="word-count"
                value={wordCount}
                onChange={(e) => setWordCount(e.target.value)}
                disabled={loading}
              >
                {wordCounts.map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="type">Typ:</label>
              <select
                id="type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={loading}
              >
                <option value="word">Słówka</option>
                <option value="sentence">Zdania</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="level">Poziom:</label>
              <select
                id="level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                disabled={loading}
              >
                {levels.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            {type === 'sentence' && (
              <div className="form-group">
                <label htmlFor="complexity">Złożoność zdań:</label>
                <select
                  id="complexity"
                  value={complexity}
                  onChange={(e) => setComplexity(e.target.value)}
                  disabled={loading}
                >
                  <option value="simple">Proste</option>
                  <option value="complex">Złożone</option>
                </select>
              </div>
            )}
          </div>

          {error && <div role="alert" className="error-message">{error}</div>}

          <button
            className="btn-generate"
            onClick={handleGenerate}
            disabled={loading || !!preview?.targetCount || !description.trim()}
          >
            {loading ? '⏳ Generuję...' : '✨ Generuj'}
          </button>

          {loading && progress && (
            <div>
              <p role="status">Gotowe {progress.done} z {progress.total}. Czekam na pozycje {progress.done + 1}–{progress.done + progress.count}.</p>
              <p>Czas tej części: {Math.max(0, Math.floor((now - progress.started) / 1000))} s (limit {progress.seconds} s)</p>
              <button type="button" className="btn-cancel" onClick={() => request.current?.abort()}>Anuluj</button>
            </div>
          )}

          {preview && !loading && (
            <div className="preview-section">
              <h4>Podgląd pakietu</h4>
              {preview.targetCount && (
                <p role="status">Zachowano {preview.count} z {preview.targetCount} pozycji. Przed kolejną próbą dodaj tę część do pakietów lub ją odrzuć.</p>
              )}
              <p>Wygenerowano przez: {preview.provider}</p>
              <div className="preview-info">
                <p>
                  <strong>{preview.name}</strong> - {preview.language} ({preview.count} {preview.type === 'word' ? 'słówek' : 'zdań'})
                </p>
              </div>

              <div className="preview-items">
                {preview.words.slice(0, 5).map((item, idx) => (
                  <div key={idx} className="preview-item">
                    <span className="front">{item.hint}</span>
                    <span className="separator">→</span>
                    <span className="back">{item.answer}</span>
                  </div>
                ))}
                {preview.words.length > 5 && (
                  <p className="more-items">... i {preview.words.length - 5} więcej</p>
                )}
              </div>

              <div className="preview-actions">
                <button
                  className="btn-start"
                  onClick={handleStartQuiz}
                >
                  ▶ Zacznij
                </button>
              </div>
              <div className="preview-actions-secondary">
                <button
                  className="btn-add"
                  onClick={handleAddPackage}
                >
                  ✓ Dodaj do pakietów
                </button>
                <button
                  className="btn-cancel"
                  onClick={() => setPreview(null)}
                >
                  ✗ Odrzuć
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
