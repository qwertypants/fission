import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';
import { searchMusic, type SearchResult } from '../lib/search';
import type { Root, ScaleId } from '../lib/music-theory';

const categories = [{ kind: 'chord', label: 'Chords' }, { kind: 'scale', label: 'Scales' }, { kind: 'progression', label: 'Progressions' }] as const;

export function GlobalSearch({ root, scale, onSelect }: { root: Root; scale: ScaleId; onSelect: (result: SearchResult) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState('');
  const results = searchMusic(query, root, scale);
  const open = () => {
    if (dialog.current?.open) { input.current?.focus(); return; }
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery('');
    dialog.current?.showModal();
    input.current?.focus();
  };
  useEffect(() => {
    const shortcut = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  const navigate = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Tab') {
      const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button, input') ?? []);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('.search-result') ?? []);
    if (!buttons.length) return;
    event.preventDefault();
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[event.key === 'ArrowDown' ? (index + 1) % buttons.length : (index < 0 ? buttons.length - 1 : (index - 1 + buttons.length) % buttons.length)].focus();
  };
  const choose = (result: SearchResult) => { onSelect(result); dialog.current?.close(); };
  return <>
    <button type="button" className="icon-button" aria-label="Search music" title="Search music (⌘/Ctrl+K)" onClick={open}><Search size={18}/></button>
    <dialog ref={dialog} className="search-dialog" aria-labelledby="search-title" onKeyDown={navigate} onClose={() => opener.current?.focus()}>
      <div className="search-heading"><h2 id="search-title">Search music</h2><button type="button" className="icon-button" aria-label="Close search" onClick={() => dialog.current?.close()}><X size={18}/></button></div>
      <label className="sr-only" htmlFor="global-search">Search chords, scales, and progressions</label>
      <input ref={input} id="global-search" type="search" placeholder="Chord, scale, or progression…" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => {
        if (event.key === 'Enter') { event.preventDefault(); const first = categories.flatMap(category => results.filter(result => result.kind === category.kind).slice(0, 8))[0]; if (first) choose(first); }
      }}/>
      <p className="search-status" role="status">{!query.trim() ? 'Try Cmaj7, F♯ minor, or Bittersweet.' : results.length ? `${results.length} results` : 'No matches. Try a chord, scale, or progression name.'}</p>
      <div className="search-results">{categories.map(category => {
        const matches = results.filter(result => result.kind === category.kind);
        return matches.length > 0 && <section key={category.kind} aria-label={category.label}><h3>{category.label}</h3>
          {matches.slice(0, 8).map(result => <button type="button" className="search-result" key={result.id} onClick={() => choose(result)}><strong>{result.label}</strong><span>{result.context}</span></button>)}
          {matches.length > 8 && <p className="search-status">Showing 8 of {matches.length}. Refine your search for more.</p>}
        </section>;
      })}</div>
    </dialog>
  </>;
}
