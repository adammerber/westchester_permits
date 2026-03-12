import React, { useCallback, useEffect, useRef, useState } from 'react';
import { lookupPlace, searchPlaces, SearchSuggestion } from './westchester-lookup';

interface Props {
  onSelect: (town: string, note?: string) => void;
}

const SearchBox: React.FC<Props> = ({ onSelect }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const errorTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showError = useCallback((msg: string) => {
    setError(msg);
    clearTimeout(errorTimer.current);
    errorTimer.current = setTimeout(() => setError(null), 3000);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || /^\d+$/.test(trimmed)) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    const matches = searchPlaces(trimmed);
    setSuggestions(matches);
    setOpen(matches.length > 0);
    setActiveIndex(-1);
    setError(null);
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selectResult = useCallback((municipality: string, place: string, isDirect: boolean) => {
    setQuery('');
    setSuggestions([]);
    setOpen(false);
    setError(null);
    const note = isDirect ? undefined : `Showing Town of ${municipality} (contains ${place})`;
    onSelect(municipality, note);
  }, [onSelect]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    // If a suggestion is highlighted, use it
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      const s = suggestions[activeIndex];
      selectResult(s.municipality, s.place, s.isDirect);
      return;
    }

    // Look up the query (handles both place names and zip codes)
    const result = lookupPlace(trimmed);
    if (result) {
      selectResult(result.municipality, result.place, result.isDirect);
      return;
    }

    // If there's exactly one suggestion, use it
    if (suggestions.length === 1) {
      const s = suggestions[0];
      selectResult(s.municipality, s.place, s.isDirect);
      return;
    }

    showError('Location not found in Westchester County');
  }, [query, activeIndex, suggestions, selectResult, showError]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    }
  }, [open, suggestions.length]);

  return (
    <div className="search-box" ref={wrapperRef}>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search town or zip code..."
          className="search-input"
        />
      </form>
      {open && suggestions.length > 0 && (
        <ul className="search-dropdown">
          {suggestions.map((s, i) => (
            <li
              key={`${s.place}-${s.municipality}`}
              className={`search-option ${i === activeIndex ? 'active' : ''}`}
              onMouseDown={() => selectResult(s.municipality, s.place, s.isDirect)}
              onMouseEnter={() => setActiveIndex(i)}
            >
              <span className="search-option-place">{s.place}</span>
              {!s.isDirect && (
                <span className="search-option-parent">Town of {s.municipality}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <div className="search-error">{error}</div>}
    </div>
  );
};

export default SearchBox;
