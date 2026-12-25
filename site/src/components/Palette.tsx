import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Link, useNavigate } from 'react-router';
import { toArtifactPath } from '../lib/catalog';
import { TYPE_LABELS } from '../lib/labels';
import { useSearch } from '../search/useSearch';
import { TypeDot } from './Badge';
import { SearchIcon } from './icons';
import styles from './Palette.module.css';

const LIMIT = 8;

function PaletteContent({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useSearch(useDeferredValue(query));
  const results = search.status === 'ready' ? search.data.hits.slice(0, LIMIT) : [];
  const selected = Math.min(active, results.length - 1);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  function handleKeys(event: KeyboardEvent) {
    if (event.key === 'Tab') {
      event.preventDefault();
      const isInput = document.activeElement === input.current;
      (isInput ? closeButton : input).current?.focus();
      return;
    }
    if (event.target !== input.current || event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      if (results.length > 0) setActive((selected + step + results.length) % results.length);
    }
    if (event.key === 'Enter' && results[selected]) {
      event.preventDefault();
      onClose();
      navigate(toArtifactPath(results[selected].artifact));
    }
  }

  return (
    <div className={styles.panel} onKeyDown={handleKeys}>
      <div className={styles.top}>
        <SearchIcon />
        <input
          ref={input}
          autoFocus
          role="combobox"
          aria-label="Go to an artifact"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-autocomplete="list"
          aria-activedescendant={results[selected] && `palette-${selected}`}
          placeholder="Go to an artifact…"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={({ target }) => {
            setQuery(target.value);
            setActive(0);
          }}
        />
        <button ref={closeButton} type="button" onClick={onClose}>
          Esc<span className="visually-hidden">, close the palette</span>
        </button>
      </div>
      <div
        id="palette-results"
        ref={list}
        role="listbox"
        aria-label="Artifacts"
        className={styles.list}
      >
        {results.map(({ artifact }, index) => (
          <Link
            key={artifact.id}
            id={`palette-${index}`}
            role="option"
            aria-selected={index === selected}
            tabIndex={-1}
            to={toArtifactPath(artifact)}
            className={styles.option}
            onMouseMove={() => setActive(index)}
            onClick={onClose}
          >
            <TypeDot type={artifact.type} />
            <span className={styles.name}>
              {artifact.displayName}
              {artifact.type !== 'plugin' && <span> · {artifact.plugin}</span>}
            </span>
            <span className={styles.type}>{TYPE_LABELS[artifact.type].one}</span>
          </Link>
        ))}
      </div>
      <p role="status" className={results.length > 0 ? 'visually-hidden' : styles.message}>
        {search.status === 'loading' && 'Loading…'}
        {search.status === 'error' && "Couldn't load the search index"}
        {search.status === 'ready' && (results.length > 0 ? `${results.length} results` : 'Nothing found')}
      </p>
    </div>
  );
}

export function Palette({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (isOpen) dialog.current?.showModal();
    else dialog.current?.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label="Command palette"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => !dialog.current?.open && onClose()}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      {isOpen && <PaletteContent onClose={onClose} />}
    </dialog>
  );
}
