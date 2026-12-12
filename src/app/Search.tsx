import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { chapterLabel, chapterPath, editions } from '../content/curriculum';
import { loadIndex, normalize, search, splitTerms, type SearchHit } from '../search/search';
import { Icon } from './Layout';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** ページ内の見出しへ移動するときに、ChapterPage へ渡す state */
export type SearchNavState = { searchHeading: string | null };

/**
 * ヘッダーの検索欄。押すと検索画面（シート）が開く。
 * どのページでも ⌘K / Ctrl+K、または / キーで開ける（utcode learn と同じ）
 */
export function SearchButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable="true"], .cm-editor');
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <button className="search-button" onClick={() => setOpen(true)} aria-label="サイト内を検索" aria-haspopup="dialog">
        <Icon name="search" size={16} />
        <span className="search-button-label">検索</span>
        <kbd className="search-button-key">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>
      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const navigate = useNavigate();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState<Awaited<ReturnType<typeof loadIndex>> | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    dialogRef.current?.showModal();
    inputRef.current?.focus();
    let alive = true;
    loadIndex().then((e) => alive && setEntries(e));
    return () => {
      alive = false;
    };
  }, []);

  const hits = useMemo(() => (entries ? search(entries, query) : []), [entries, query]);
  const terms = useMemo(() => splitTerms(query), [query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (hit: SearchHit) => {
    onClose();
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
      // 検索欄の Esc は「文字を消す」に使われ、ダイアログが閉じないことがあるので自分で閉じる
      e.preventDefault();
      onClose();
    } else if (e.key === 'Enter' && hits[active]) {
      e.preventDefault();
      go(hits[active]);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="search-dialog"
      aria-label="サイト内検索"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && onClose()}
    >
      <div className="search-panel">
        <div className="search-field">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            type="search"
            placeholder="キーワードで検索（例：型推論、配列、useState）"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls={listId}
            aria-activedescendant={hits.length ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
          />
          <button className="search-cancel" onClick={onClose}>
            キャンセル
          </button>
        </div>

        <div className="search-results">
          {!query.trim() ? (
            <p className="search-empty">空白で区切ると、すべての語を含む節を探します。</p>
          ) : !entries ? (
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
                  onClick={() => go(hit)}
                >
                  <div className="search-hit-chapter">
                    {editions.find((ed) => ed.id === hit.chapter.edition)?.title} · {chapterLabel(hit.chapter)} {hit.chapter.title}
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
        </div>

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
    </dialog>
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
