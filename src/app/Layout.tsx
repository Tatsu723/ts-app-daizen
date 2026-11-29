import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router';
import { allChapters, chapterLabel, chapterPath, editions } from '../content/curriculum';
import type { ChapterMeta, ChapterStatus } from '../content/types';
import { chapterStatus, useProgress } from '../progress/store';
import { toggleTheme, useTheme } from '../theme/store';

export function Layout({ sidebar = true }: { sidebar?: boolean }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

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
            <aside className={`sidebar ${open ? 'open' : ''}`}>
              <Sidebar />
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
        <p className="footer-copy">© {new Date().getFullYear()} TypeScriptから始めるアプリ開発大全</p>
      </div>
    </footer>
  );
}

/** 編 → 部 → 章 の 3 階層の目次（仕様書 3.1） */
function Sidebar() {
  const p = useProgress();
  const { edition: currentEdition } = useParams();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <nav className="toc" aria-label="目次">
      {editions.map((ed) => {
        const isOpen = expanded[ed.id] ?? (currentEdition ? currentEdition === ed.id : ed.id === 'ts');
        return (
          <div key={ed.id} className="toc-edition">
            <button
              className="toc-edition-title"
              aria-expanded={isOpen}
              onClick={() => setExpanded((s) => ({ ...s, [ed.id]: !isOpen }))}
            >
              {isOpen ? '▾' : '▸'} {ed.title}
            </button>
            {isOpen &&
              ed.parts.map((part) => (
                <div key={part.title} className="toc-part">
                  <div className="toc-part-title">{part.title}</div>
                  <ul>
                    {part.chapters.map((ch) => (
                      <li key={ch.id}>
                        <ChapterLink ch={ch} status={chapterStatus(p, ch)} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        );
      })}
    </nav>
  );
}

function ChapterLink({ ch, status }: { ch: ChapterMeta; status: ChapterStatus }) {
  const ready = !!ch.load;
  return (
    <NavLink to={chapterPath(ch)} className={({ isActive }) => `toc-link ${isActive ? 'active' : ''} ${ready ? '' : 'pending'}`}>
      {ready ? <StatusIcon status={status} /> : <span className="status-icon soon">…</span>}
      <span className="toc-num">{chapterLabel(ch)}</span>
      <span className="toc-title">{ch.title}</span>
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
