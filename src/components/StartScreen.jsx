import Course from './Course';
import Arena from './Arena';
import MovieQuiz from './MovieQuiz';
import './PackageTools.css';
import Daily from './Daily';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { saveSet, deleteSet, getSet } from '../services/api';
import { saveToStorage, loadFromStorage } from '../services/storage';
import PackageEditor from './PackageEditor';
import AIPackageGenerator from './AIPackageGenerator';

// Mapowanie kodów języków na pełne nazwy
const LANGUAGE_MAP = {
  'en': 'Angielski',
  'pl': 'Polski',
  'es': 'Hiszpański',
  'it': 'Włoski',
  'fr': 'Francuski'
};

// Funkcja normalizująca nazwę języka
const normalizeLanguage = (lang) => {
  if (!lang) return 'Nieokreślony';
  // Jeśli to dwuliterowy kod, zmapuj na pełną nazwę
  if (lang.length === 2 && LANGUAGE_MAP[lang.toLowerCase()]) {
    return LANGUAGE_MAP[lang.toLowerCase()];
  }
  // Jeśli to już pełna nazwa, zwróć ją
  return lang;
};

export default function StartScreen({
  localPackagesConfig,
  remoteSets,
  refreshRemoteSets,
  onStart, openSession, toggleTheme,
  selectedPackages,
  setSelectedPackages,
  customWordsInput,
  setCustomWordsInput
}) {
  const [revision,setRevision]=useState(0);
  const [showAIGenerator, setShowAIGenerator] = useState(false);
  // Group Packages - normalizuj języki z backendu
  const allPackages = useMemo(() => [
    ...localPackagesConfig.map(p => ({ ...p, isLocal: true })),
    ...remoteSets.map(p => ({
      ...p,
      isLocal: false,
      language: normalizeLanguage(p.language) // Normalizuj język
    }))
  ], [localPackagesConfig, remoteSets]);

  const [expandedCategories, setExpandedCategories] = useState({});
  const [expandedTypes, setExpandedTypes] = useState({});
  const [remoteSearch, setRemoteSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sortBy, setSortBy] = useState({});
  const [remoteCounts, setRemoteCounts] = useState({});
  const [editingPackage, setEditingPackage] = useState(null);
  const [packageWords, setPackageWords] = useState(null);
  const [starredPackages, setStarredPackages] = useState(() => loadFromStorage('slowkaStarredPackages') || []);
  const longPressTimer = useRef(null);

  // Remote Set Management State
  const [newSetName, setNewSetName] = useState('');
  const [newSetLang, setNewSetLang] = useState('');
  const [newSetType, setNewSetType] = useState('');

  // Toggle Category
  const toggleCategory = (lang) => {
    setExpandedCategories(prev => ({ ...prev, [lang]: !prev[lang] }));
  };

  // Toggle Type
  const toggleType = (lang, type) => {
    const key = `${lang}-${type}`;
    setExpandedTypes(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Auto-expand categories and types with selected packages
  useEffect(() => {
    if (selectedPackages.length > 0) {
      const newExpandedCategories = {};
      const newExpandedTypes = {};

      selectedPackages.forEach(pkgId => {
        const pkg = allPackages.find(p => (p.isLocal ? p.id : `remote-${p.name}`) === pkgId);
        if (pkg) {
          const lang = pkg.language || 'Nieokreślony';
          const type = pkg.type || 'Nieokreślony typ';
          newExpandedCategories[lang] = true;
          newExpandedTypes[`${lang}-${type}`] = true;
        }
      });

      setExpandedCategories(newExpandedCategories);
      setExpandedTypes(newExpandedTypes);
    }
  }, []); // Run only once on mount

  // Fetch counts for remote packages with count=0
  useEffect(() => {
    // Removed - count is now always provided by backend
  }, [remoteSets]);

  const query = remoteSearch.trim().toLowerCase();
  const filteredPackages = allPackages.filter(p => !query || p.name.toLowerCase().includes(query));
  const [collapsed, setCollapsed] = useState({});
  const isExpanded = (key, normal) => query ? !collapsed[key] : normal;
  const toggleResult = key => setCollapsed(prev=>({...prev,[key]:!prev[key]}));

  // Check if all packages in a type are selected
  const areAllPackagesInTypeSelected = (lang, type) => {
    const packagesInType = filteredPackages.filter(pkg => {
      const pkgLang = pkg.language || 'Nieokreślony';
      const pkgType = pkg.type || 'Nieokreślony typ';
      return pkgLang === lang && pkgType === type;
    });
    if (packagesInType.length === 0) return false;
    return packagesInType.every(pkg => {
      const id = pkg.isLocal ? pkg.id : `remote-${pkg.name}`;
      return selectedPackages.includes(id);
    });
  };

  // Check if some (but not all) packages in a type are selected
  const areSomePackagesInTypeSelected = (lang, type) => {
    const packagesInType = filteredPackages.filter(pkg => {
      const pkgLang = pkg.language || 'Nieokreślony';
      const pkgType = pkg.type || 'Nieokreślony typ';
      return pkgLang === lang && pkgType === type;
    });
    if (packagesInType.length === 0) return false;
    const selectedCount = packagesInType.filter(pkg => {
      const id = pkg.isLocal ? pkg.id : `remote-${pkg.name}`;
      return selectedPackages.includes(id);
    }).length;
    return selectedCount > 0 && selectedCount < packagesInType.length;
  };

  // Update indeterminate state for type checkboxes
  useEffect(() => {
    // Update all type checkboxes after render
    const checkboxes = document.querySelectorAll('input.type-checkbox');
    checkboxes.forEach(checkbox => {
      const lang = checkbox.getAttribute('data-lang');
      const type = checkbox.getAttribute('data-type');
      if (lang && type) {
        checkbox.indeterminate = areSomePackagesInTypeSelected(lang, type);
      }
    });
  }, [selectedPackages, filteredPackages]);

  // Handle Type Checkbox - toggle all packages in type
  const handleTypeCheckboxChange = (lang, type, e) => {
    e.stopPropagation(); // Prevent type toggle
    const packagesInType = filteredPackages.filter(pkg => {
      const pkgLang = pkg.language || 'Nieokreślony';
      const pkgType = pkg.type || 'Nieokreślony typ';
      return pkgLang === lang && pkgType === type;
    });
    const allSelected = areAllPackagesInTypeSelected(lang, type);

    setSelectedPackages(prev => {
      let newSelected;
      if (allSelected) {
        // Deselect all packages in this type
        const packageIds = packagesInType.map(pkg => pkg.isLocal ? pkg.id : `remote-${pkg.name}`);
        newSelected = prev.filter(id => !packageIds.includes(id));
      } else {
        // Select all packages in this type
        // First, remove packages from other languages (enforce single language)
        const keptPackages = prev.filter(prevId => {
          const pkg = allPackages.find(p => (p.isLocal ? p.id : `remote-${p.name}`) === prevId);
          if (!pkg) return false;
          return pkg.language === lang;
        });
        const packageIds = packagesInType.map(pkg => pkg.isLocal ? pkg.id : `remote-${pkg.name}`);
        newSelected = [...keptPackages, ...packageIds.filter(id => !keptPackages.includes(id))];
      }

      // Save to localStorage
      saveToStorage('slowkaSelectedPackages', newSelected);
      return newSelected;
    });
  };

  // Handle Checkbox
  const handleCheckboxChange = (id, isLocal, lang, type) => {
    setSelectedPackages(prev => {
      let newSelected;
      if (prev.includes(id)) {
        newSelected = prev.filter(p => p !== id);
      } else {
        // Enforce single language: remove packages from other languages
        const keptPackages = prev.filter(prevId => {
          const pkg = allPackages.find(p => (p.isLocal ? p.id : `remote-${p.name}`) === prevId);
          if (!pkg) return false; // Remove if not found (stale)
          return pkg.language === lang;
        });
        newSelected = [...keptPackages, id];
      }

      // Save to localStorage
      saveToStorage('slowkaSelectedPackages', newSelected);
      return newSelected;
    });
  };

  const toggleStar = (pkgId, e) => {
    e.stopPropagation();
    e.preventDefault();
    setStarredPackages(prev => {
      const newStarred = prev.includes(pkgId) ? prev.filter(id => id !== pkgId) : [...prev, pkgId];
      saveToStorage('slowkaStarredPackages', newStarred);
      return newStarred;
    });
  };

  const grouped = filteredPackages.reduce((acc, pkg) => {
    const lang = pkg.language || 'Nieokreślony';
    const type = pkg.type || 'Nieokreślony typ';
    if (!acc[lang]) acc[lang] = {};
    if (!acc[lang][type]) acc[lang][type] = [];
    acc[lang][type].push(pkg);
    return acc;
  }, {});

  const handleStartQuiz = async (packageData) => {
    try {
      // Save to localStorage in background
      await saveSet(packageData.name, packageData.words, packageData.language, packageData.type);
      
      await refreshRemoteSets();
      await onStart([], '', [packageData.name]);
    } catch (error) {
      alert(`Błąd uruchamiania quizu: ${error.message}`);
    }
  };

  const handleAddPackage = async (packageData) => {
    try {
      // Save to localStorage via api.js
      await saveSet(packageData.name, packageData.words, packageData.language, packageData.type);
      
      // Refresh remote sets to show the new package
      await refreshRemoteSets();
      
      // Set as only selected package
      const newId = `remote-${packageData.name}`;
      setSelectedPackages([newId]);
      saveToStorage('slowkaSelectedPackages', [newId]);

      alert(`✓ Pakiet "${packageData.name}" został dodany!`);
    } catch (error) {
      alert(`Błąd dodawania pakietu: ${error.message}`);
    }
  };

  const handleStart = async () => {
    // Separate local IDs and remote names
    const localIds = selectedPackages.filter(id => localPackagesConfig.some(p => p.id === id));
    const remoteNames = selectedPackages.filter(id => !localPackagesConfig.some(p => p.id === id))
      .map(id => id.replace('remote-', '')); // Assuming remote IDs are prefixed

    setIsLoading(true);
    try {
      await onStart(localIds, customWordsInput, remoteNames);
    } catch (error) {
      console.error('Error starting game:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveRemote = async () => {
    if (!newSetName || !newSetLang || !newSetType) {
      alert('Wypełnij wszystkie pola (nazwa, język, typ).');
      return;
    }

    // Parse custom words
    let words = [];
    try {
      words = JSON.parse(customWordsInput);
    } catch {
      words = customWordsInput.split('\n')
        .map(line => line.split(/ - |;|\t/))
        .filter(parts => parts.length >= 2)
        .map(parts => ({ hint: parts[0].trim(), answer: parts.slice(1).join(' ').trim() }));
    }

    if (!words || words.length === 0) {
      alert('Brak poprawnych słówek w polu "Własne słówka".');
      return;
    }

    try {
      await saveSet(newSetName, words, newSetLang, newSetType);
      alert('Zapisano zestaw!');
      setNewSetName('');
      setNewSetLang('');
      setNewSetType('');
      refreshRemoteSets();
    } catch (e) {
      alert('Błąd zapisu: ' + e.message);
    }
  };

  const handleDeleteRemote = async () => {
    if (!newSetName) return alert('Wpisz nazwę zestawu do usunięcia.');
    if (!confirm(`Usunąć zestaw "${newSetName}"?`)) return;
    try {
      await deleteSet(newSetName);
      alert('Usunięto.');
      setNewSetName('');
      refreshRemoteSets();
    } catch (e) {
      alert('Błąd usuwania: ' + e.message);
    }
  };

  const handleLongPressStart = async (pkg) => {
    if (pkg.isLocal) return;
    longPressTimer.current = setTimeout(async () => {
      try {
        const data = await getSet(pkg.name);
        if (data?.words) {
          setPackageWords(data.words);
          setEditingPackage(pkg);
        }
      } catch (e) {
        console.error('Failed to load package words', e);
      }
    }, 800);
  };

  const handleLongPressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleSavePackage = async (words, newName) => {
    try {
      if (newName !== editingPackage.name) {
        await deleteSet(editingPackage.name);
      }
      await saveSet(newName, words, editingPackage.language, editingPackage.type);
      await refreshRemoteSets();
      handleCloseEditor();
    } catch (e) {
      alert('Błąd zapisu: ' + e.message);
    }
  };

  const handleCloseEditor = () => {
    setEditingPackage(null);
    setPackageWords(null);
  };

  return (
    <div className="start-screen">

      <div className="start-card">
        <Daily revision={revision} openSession={openSession} toggleTheme={toggleTheme}/>
        <Course packages={localPackagesConfig} onExit={()=>setRevision(n=>n+1)}/>
        <Arena key={revision} packages={localPackagesConfig} onExit={()=>setRevision(n=>n+1)}/>
        <MovieQuiz openSession={openSession}/>
        <h2 className="library-title" id="packages">Pakiety słówek</h2>
        <p className="start-description">Wybierz pakiet, wygeneruj nowy lub wklej własne słówka.</p>

        <div className="pack-search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
          <input type="search" aria-label="Szukaj pakietów" placeholder="Szukaj pakietów" value={remoteSearch}
            onChange={e=>{setRemoteSearch(e.target.value); setCollapsed({});}}/>
        </div>
        {query && <p role="status" className="search-count">{filteredPackages.length ? 'Znalezione pakiety: ' + filteredPackages.length : 'Brak wyników. Spróbuj innej nazwy.'}</p>}
        <div className="package-categories">
          {Object.keys(grouped).sort().map(lang => (
            <div key={lang} className="category">
              <div className="category-header">
                <button className="category-toggle" onClick={() => query ? toggleResult(lang) : toggleCategory(lang)}>
                  <span className="toggle-icon">{isExpanded(lang, expandedCategories[lang]) ? '▼' : '▶'}</span>
                  <span className="category-title">{lang}</span>
                </button>
              </div>
              {isExpanded(lang, expandedCategories[lang]) && (
                <div className="category-content">
                  {Object.keys(grouped[lang]).sort().map(type => (
                    <div key={type} className="type-section">
                      <div className="type-header">
                        <button className="type-toggle" onClick={() => query ? toggleResult(`${lang}-${type}`) : toggleType(lang, type)}>
                          <span className="toggle-icon">{isExpanded(`${lang}-${type}`, expandedTypes[`${lang}-${type}`]) ? '▼' : '▶'}</span>
                          <span className="type-title">{type === 'word' ? 'Słówka' : type === 'sentence' ? 'Zdania' : type}</span>
                        </button>
                        <input
                          type="checkbox"
                          className="type-checkbox"
                          data-lang={lang}
                          data-type={type}
                          checked={areAllPackagesInTypeSelected(lang, type)}
                          onChange={(e) => handleTypeCheckboxChange(lang, type, e)}
                          onClick={(e) => e.stopPropagation()}
                          ref={(el) => {
                            if (el) {
                              el.indeterminate = areSomePackagesInTypeSelected(lang, type);
                            }
                          }}
                        />
                      </div>
                      {isExpanded(`${lang}-${type}`, expandedTypes[`${lang}-${type}`]) && (
                        <div className="type-content">
                          <select 
                            value={sortBy[`${lang}-${type}`] || 'date-desc'} 
                            onChange={(e) => setSortBy(prev => ({...prev, [`${lang}-${type}`]: e.target.value}))}
                            className="sort-select"
                          >
                            <option value="alpha-asc">Alfabetycznie A-Z</option>
                            <option value="alpha-desc">Alfabetycznie Z-A</option>
                            <option value="date-asc">Data utworzenia (najstarsze)</option>
                            <option value="date-desc">Data utworzenia (najnowsze)</option>
                          </select>
                          <div className="package-list">
                            {[...grouped[lang][type]].sort((a, b) => {
                              const sort = sortBy[`${lang}-${type}`] || 'date-desc';
                              const aId = a.isLocal ? a.id : `remote-${a.name}`;
                              const bId = b.isLocal ? b.id : `remote-${b.name}`;
                              const aStarred = starredPackages.includes(aId);
                              const bStarred = starredPackages.includes(bId);
                              
                              // Starred packages first
                              if (aStarred && !bStarred) return -1;
                              if (!aStarred && bStarred) return 1;
                              
                              // Then sort by selected criteria
                              if (sort === 'alpha-asc') return a.name.localeCompare(b.name);
                              if (sort === 'alpha-desc') return b.name.localeCompare(a.name);
                              if (sort === 'date-asc') {
                                if (!a.created_at && !b.created_at) return 0;
                                if (!a.created_at) return 1;
                                if (!b.created_at) return -1;
                                return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                              }
                              if (sort === 'date-desc') {
                                if (!a.created_at && !b.created_at) return 0;
                                if (!a.created_at) return 1;
                                if (!b.created_at) return -1;
                                return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                              }
                              return 0;
                            }).map(pkg => {
                              const id = pkg.isLocal ? pkg.id : `remote-${pkg.name}`;
                              const isStarred = starredPackages.includes(id);
                              return (
                                <label 
                                  key={id} 
                                  className="package-item"
                                  onMouseDown={() => handleLongPressStart(pkg)}
                                  onMouseUp={handleLongPressEnd}
                                  onMouseLeave={handleLongPressEnd}
                                  onTouchStart={() => handleLongPressStart(pkg)}
                                  onTouchEnd={handleLongPressEnd}
                                >
                                  <input
                                    type="checkbox"
                                    checked={selectedPackages.includes(id)}
                                    onChange={() => handleCheckboxChange(id, pkg.isLocal, lang, type)}
                                  />
                                  <span className="package-name">{pkg.name}</span>
                                  <span className="package-count">{pkg.isLocal ? pkg.data.length : (pkg.count || 0)}</span>
                                  <button 
                                    className={`star-btn ${isStarred ? 'starred' : 'unstarred'}`}
                                    onClick={(e) => toggleStar(id, e)}
                                    title={isStarred ? 'Usuń gwiazdkę' : 'Dodaj gwiazdkę'}
                                  >
                                    ★
                                  </button>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="custom-words-container" style={{ marginBottom: '16px' }}>
          <AIPackageGenerator 
            onAddPackage={handleAddPackage} 
            onStartQuiz={handleStartQuiz}
            onToggleGenerator={setShowAIGenerator}
          />
        </div>

        <section className="word-tools" aria-labelledby="own-title">
          <h2 id="own-title">Własne fiszki</h2>
          <label htmlFor="custom-words-input">Wpisz lub wklej po jednej parze w każdym wierszu.</label>
          <textarea id="custom-words-input" rows={4} aria-describedby="pair-help"
            placeholder={'pies - dog\nkot - cat\nptak - bird'}
            value={customWordsInput} onChange={e=>setCustomWordsInput(e.target.value)} />
          <small id="pair-help">Możesz też wkleić dwie kolumny z arkusza lub JSON z polami hint i answer.</small>
          <details className="set-options">
            <summary>Zarządzaj zestawami na serwerze</summary>
            <label>Nazwa zestawu
              <input type="text" placeholder="np. Zwierzęta" value={newSetName}
                onChange={e=>setNewSetName(e.target.value)} />
            </label>
            <div className="set-fields">
              <label>Język
                <select value={newSetLang} onChange={e=>setNewSetLang(e.target.value)}>
                  <option value="">Wybierz</option>
                  {['Polski','Angielski','Hiszpański','Włoski','Francuski'].map(lang=><option key={lang}>{lang}</option>)}
                </select>
              </label>
              <label>Rodzaj
                <select value={newSetType} onChange={e=>setNewSetType(e.target.value)}>
                  <option value="">Wybierz</option>
                  <option value="word">Słówka</option>
                  <option value="sentence">Zdania</option>
                </select>
              </label>
            </div>
            <button type="button" className="save-set" onClick={handleSaveRemote}>Zapisz zestaw na serwerze</button>
            <div className="set-fields">
              <button type="button" onClick={refreshRemoteSets}>Odśwież listę</button>
              <button type="button" className="delete-set" disabled={!newSetName.trim()} onClick={handleDeleteRemote}>Usuń zestaw</button>
            </div>
          </details>
        </section>

        <div className={`start-actions sticky-start-actions ${showAIGenerator ? 'hidden' : ''}`}>
          <button
            className="start-btn"
            disabled={(selectedPackages.length === 0 && !customWordsInput.trim()) || isLoading}
            onClick={handleStart}
          >
            {isLoading ? (
              <>
                <span className="spinner"></span>
                <span style={{ marginLeft: '8px' }}>Ładowanie...</span>
              </>
            ) : (
              'Rozpocznij'
            )}
          </button>
          <p className="selected-info">
            {selectedPackages.length ? 'Wybrane pakiety: ' + selectedPackages.length + (customWordsInput.trim() ? ' + własne fiszki' : '') : customWordsInput.trim() ? 'Własne fiszki' : 'Wybierz pakiet lub wpisz własne fiszki.'}
          </p>
        </div>
      </div>
      {editingPackage && packageWords && (
        <PackageEditor
          pkg={{...editingPackage, words: packageWords}}
          onSave={handleSavePackage}
          onClose={handleCloseEditor}
        />
      )}
    </div>
  );
}
