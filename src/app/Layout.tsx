import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router';
import { allChapters, chapterLabel, chapterPath, editions } from '../content/curriculum';
import type { ChapterMeta, ChapterStatus } from '../content/types';
import { chapterStatus, useProgress } from '../progress/store';
import { toggleTheme, useTheme } from '../theme/store';

const SIDEBAR_HIDDEN_KEY = 'ts-app-daizen:sidebar-hidden';

function loadHidden(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function Layout({ sidebar = true }: { sidebar?: boolean }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(loadHidden);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_HIDDEN_KEY, hidden ? '1' : '0');
    } catch {
      /* 保存できなくても動作には影響しない */
    }
  }, [hidden]);

  return (
    <div className="app">
      <header className="app-header">
        {sidebar && (
          <button className="menu-button" aria-label="目次を開く" onClick={() => setOpen((v) => !v)}>
            ☰
          </button>
        )}
        <Link to="/" className="brand">
          <span className="brand-mark">TS</span> TypeScriptから始めるアプリ開発大全
        </Link>
        <OverallProgress />
        <ThemeToggle />
      </header>
      <div className="app-body">
        {sidebar && (
          <>
            <aside className={`sidebar ${open ? 'open' : ''} ${hidden ? 'hidden' : ''}`}>
              <button className="sidebar-expand" onClick={() => setHidden(false)} aria-label="サイドバーを開く" title="サイドバーを開く">
                »
              </button>
              <div className="sidebar-scroll">
                <Sidebar />
              </div>
              <button className="sidebar-collapse" onClick={() => setHidden(true)} aria-label="サイドバーを閉じる" title="サイドバーを閉じる">
                «
              </button>
            </aside>
            {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
          </>
        )}
        <main className="app-main">
          <div className="app-content">
            <Outlet />
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export function useTsProgress() {
  const p = useProgress();
  const ts = allChapters.filter((c) => c.edition === 'ts');
  const done = ts.filter((c) => chapterStatus(p, c) === 'done').length;
  return { done, total: ts.length, percent: Math.round((done / ts.length) * 100) };
}

function OverallProgress() {
  const { percent } = useTsProgress();
  return (
    <div className="header-progress" title="TypeScript編の進捗">
      <div className="bar">
        <div style={{ width: `${percent}%` }} />
      </div>
      <span>{percent}%</span>
    </div>
  );
}

function ThemeToggle() {
  const theme = useTheme();
  const label = theme === 'dark' ? 'ライトモードにする' : 'ダークモードにする';
  return (
    <button className="theme-toggle" onClick={toggleTheme} aria-label={label} title={label}>
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  );
}

function Footer() {
  const firstTs = allChapters.find((c) => c.edition === 'ts');
  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="brand-mark">TS</span>
          <span>TypeScriptから始めるアプリ開発大全</span>
        </div>
        <nav className="footer-links" aria-label="フッター">
          <Link to="/">トップ</Link>
          {firstTs && <Link to={chapterPath(firstTs)}>TypeScript編を始める</Link>}
        </nav>
        <p className="footer-note">学習の進捗と書きかけのコードは、このブラウザ内（localStorage）にのみ保存されます。</p>
        <p className="footer-copy">© {new Date().getFullYear()} Tatsu723</p>
      </div>
    </footer>
  );
}

/** 編 → 部 → 章 の 3 階層の目次（仕様書 3.1）。見た目は ut.code(); Learn（Docusaurus）のサイドバーに合わせる */
function Sidebar() {
  const p = useProgress();
  const { edition: currentEdition, chapterId } = useParams();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggle = (key: string, now: boolean) => setExpanded((s) => ({ ...s, [key]: !now }));

  return (
    <nav className="toc" aria-label="目次">
      <ul className="toc-list">
        {editions.map((ed) => {
          const edActive = currentEdition === ed.id;
          const edOpen = expanded[ed.id] ?? (currentEdition ? edActive : ed.id === 'ts');
          return (
            <li key={ed.id}>
              <Category label={ed.title} open={edOpen} active={edActive} onToggle={() => toggle(ed.id, edOpen)} />
              {edOpen && (
                <ul className="toc-list toc-sub">
                  {ed.parts.map((part, i) => {
                    const key = `${ed.id}/${part.title}`;
                    const partActive = edActive && part.chapters.some((c) => c.id === chapterId);
                    // 開いている章を含む部だけを最初から開く（ページがないときは最初の部）
                    const partOpen = expanded[key] ?? (partActive || (!chapterId && edOpen && i === 0));
                    return (
                      <li key={part.title}>
                        <Category label={part.title} open={partOpen} active={partActive} onToggle={() => toggle(key, partOpen)} />
                        {partOpen && (
                          <ul className="toc-list toc-sub">
                            {part.chapters.map((ch) => (
                              <li key={ch.id}>
                                <ChapterLink ch={ch} status={chapterStatus(p, ch)} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Category({ label, open, active, onToggle }: { label: string; open: boolean; active: boolean; onToggle: () => void }) {
  return (
    <button className={`toc-category ${active ? 'active' : ''}`} aria-expanded={open} onClick={onToggle}>
      <span className="toc-category-label">{label}</span>
      <svg className={`toc-caret ${open ? 'open' : ''}`} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z" fill="currentColor" />
      </svg>
    </button>
  );
}

function ChapterLink({ ch, status }: { ch: ChapterMeta; status: ChapterStatus }) {
  const ready = !!ch.load;
  return (
    <NavLink to={chapterPath(ch)} className={({ isActive }) => `toc-link ${isActive ? 'active' : ''} ${ready ? '' : 'pending'}`}>
      <span className="toc-num">{chapterLabel(ch)}</span>
      <span className="toc-title">{ch.title}</span>
      {ready && status === 'done' && (
        <span className="toc-done" title="完了" aria-label="完了">
          ✓
        </span>
      )}
      {!ready && <span className="toc-soon">準備中</span>}
    </NavLink>
  );
}

const STATUS_TEXT: Record<ChapterStatus, string> = { todo: '未着手', learning: '学習中', done: '完了' };

export function StatusIcon({ status }: { status: ChapterStatus }) {
  return (
    <span className={`status-icon ${status}`} title={STATUS_TEXT[status]} aria-label={STATUS_TEXT[status]}>
      {status === 'done' ? '●' : status === 'learning' ? '◐' : '○'}
    </span>
  );
}

export { STATUS_TEXT };
