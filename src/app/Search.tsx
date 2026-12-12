import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { chapterPath, editions } from '../content/curriculum';
import { loadIndex, normalize, search, splitTerms, type SearchHit } from '../search/search';
import { Icon } from './Layout';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** ページ内の見出しへ移動するときに、ChapterPage へ渡す state */
export type SearchNavState = { searchHeading: string | null };

type Entries = Awaited<ReturnType<typeof loadIndex>>;

/**
 * ヘッダーの右端の検索欄。そのまま文字を入力でき、検索欄の真下に結果を出す。
 * ⌘K / Ctrl+K、または / キーで検索欄に移れる（utcode learn と同じ）。
 * 狭い画面では虫めがねのボタンにしておき、押すとヘッダーいっぱいに検索欄を広げる
 */
export function SearchBox() {
  const navigate = useNavigate();
  const location = useLocation();
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [expanded, setExpanded] = useState(false); // 狭い画面で検索欄を広げているか
  const [entries, setEntries] = useState<Entries | null>(null);
  const [active, setActive] = useState(0);

  // 索引は検索欄を初めて使うときに読み込む
  useEffect(() => {
    if (!focused || entries) return;
    let alive = true;
    loadIndex().then((e) => alive && setEntries(e));
    return () => {
      alive = false;
    };
  }, [focused, entries]);

  // ショートカットで検索欄へ
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable="true"], .cm-editor, .monaco-editor');
      const shortcut = ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey);
      if (!shortcut) return;
      e.preventDefault();
      setExpanded(true);
      requestAnimationFrame(() => inputRef.current?.focus());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // 検索欄の外を押したら結果を閉じる
  useEffect(() => {
    if (!focused) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [focused]);

  // ページを移ったら閉じる
  useEffect(() => close(), [location.key]);

  const hits = useMemo(() => (entries ? search(entries, query) : []), [entries, query]);
  const terms = useMemo(() => splitTerms(query), [query]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  function close() {
    setFocused(false);
    setExpanded(false);
    inputRef.current?.blur();
  }

  const go = (hit: SearchHit) => {
    close();
    setQuery('');
    navigate(chapterPath(hit.chapter), { state: { searchHeading: hit.heading } satisfies SearchNavState });
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, hits.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (query) setQuery('');
      else close();
    } else if (e.key === 'Enter' && hits[active]) {
      e.preventDefault();
      go(hits[active]);
    }
  };

  const showPanel = focused && query.trim() !== '';

  return (
    <div className={`search-box ${expanded ? 'expanded' : ''}`} ref={boxRef}>
      <button
        type="button"
        className="search-toggle"
        aria-label="サイト内を検索"
        onClick={() => {
          setExpanded(true);
          requestAnimationFrame(() => inputRef.current?.focus());
        }}
      >
        <Icon name="search" />
      </button>
      <div className="search-field">
        <Icon name="search" size={16} />
        <input
          ref={inputRef}
          type="search"
          placeholder="検索"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-label="サイト内を検索"
          aria-expanded={showPanel && hits.length > 0}
          aria-controls={listId}
          aria-activedescendant={showPanel && hits.length ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
        />
        {!focused && <kbd className="search-key">{isMac ? '⌘K' : 'Ctrl K'}</kbd>}
        <button type="button" className="search-cancel" onClick={() => { setQuery(''); close(); }}>
          キャンセル
        </button>
      </div>

      {showPanel && (
        <div className="search-panel">
          {!entries ? (
            <p className="search-empty">読み込み中…</p>
          ) : hits.length === 0 ? (
            <p className="search-empty">「{query.trim()}」に一致する内容は見つかりませんでした。</p>
          ) : (
            <ul id={listId} ref={listRef} role="listbox" aria-label="検索結果">
              {hits.map((hit, i) => (
                <li
                  key={`${hit.chapter.edition}/${hit.chapter.id}/${hit.path.join('/')}`}
                  id={`${listId}-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={i === active}
                  className={`search-hit ${i === active ? 'active' : ''}`}
                  onMouseMove={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(hit)}
                >
                  <div className="search-hit-chapter">
                    {editions.find((ed) => ed.id === hit.chapter.edition)?.title} · {hit.chapter.title}
                  </div>
                  <div className="search-hit-title">
                    {hit.path.length ? (
                      hit.path.map((p, k) => (
                        <Fragment key={k}>
                          {k > 0 && <Icon name="chevron" size={12} className="search-hit-sep" />}
                          <span>
                            <Highlight text={p} terms={terms} />
                          </span>
                        </Fragment>
                      ))
                    ) : (
                      <span>
                        <Highlight text={hit.chapter.title} terms={terms} />
                      </span>
                    )}
                  </div>
                  {hit.snippet && (
                    <div className="search-hit-snippet">
                      <Highlight text={hit.snippet} terms={terms} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="search-footer" aria-hidden="true">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> 選択
            </span>
            <span>
              <kbd>Enter</kbd> 開く
            </span>
            <span>
              <kbd>Esc</kbd> 閉じる
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/** 検索語に一致した部分を <mark> で囲む */
function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  // 1 文字ずつ正規化して、元の文字列と位置がずれないようにする（「…」などは長さが変わるのでそのまま）
  const norm = text
    .split('')
    .map((ch) => {
      const n = normalize(ch);
      return n.length === 1 ? n : ch.toLowerCase();
    })
    .join('');
  const marks: [number, number][] = [];
  for (const t of terms) {
    for (let i = norm.indexOf(t); i !== -1; i = norm.indexOf(t, i + t.length)) marks.push([i, i + t.length]);
  }
  if (!marks.length) return <>{text}</>;
  marks.sort((a, b) => a[0] - b[0]);
  const parts: ReactNode[] = [];
  let pos = 0;
  for (const [s, e] of marks) {
    if (s < pos) continue;
    if (s > pos) parts.push(text.slice(pos, s));
    parts.push(<mark key={s}>{text.slice(s, e)}</mark>);
    pos = e;
  }
  parts.push(text.slice(pos));
  return <>{parts}</>;
}
