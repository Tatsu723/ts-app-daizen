import { MDXProvider } from '@mdx-js/react';
import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ComponentType, type RefObject } from "react";
import { Link, useLocation, useParams } from 'react-router';
import { ChapterContext } from '../components/ChapterContext';
import { ExerciseCard } from '../components/ExerciseCard';
import { mdxComponents } from '../components/mdx';
import { chapterLabel, chapterPath, editions, findChapter } from '../content/curriculum';
import type { ChapterMeta } from '../content/types';
import { chapterStatus, progress, useProgress } from '../progress/store';
import { STATUS_TEXT, StatusIcon } from './Layout';
import type { SearchNavState } from './Search';

export default function ChapterPage() {
  const { edition, chapterId } = useParams();
  const found = findChapter(edition, chapterId);

  useEffect(() => {
    if (found?.chapter.load) progress.visit(found.chapter.id);
    window.scrollTo(0, 0);
  }, [found?.chapter]);

  if (!found) {
    return (
      <div className="not-found">
        <h1>章が見つかりません</h1>
        <Link to="/">トップへ戻る</Link>
      </div>
    );
  }
  return <ChapterView key={found.chapter.id} {...found} />;
}

type ViewProps = { chapter: ChapterMeta; prev: ChapterMeta | null; next: ChapterMeta | null };

function ChapterView({ chapter, prev, next }: ViewProps) {
  const p = useProgress();
  const status = chapterStatus(p, chapter);
  const articleRef = useRef<HTMLElement>(null);
  const Body = useMemo(() => (chapter.load ? lazy(chapter.load as () => Promise<{ default: ComponentType }>) : null), [chapter]);
  const partTitle = editions.find((e) => e.id === chapter.edition)?.parts.find((pt) => pt.chapters.includes(chapter))?.title;
  const solvedCount = chapter.exercises.filter((e) => p.solved[e.id]).length;
  useScrollToSearchHeading(articleRef);

  return (
    <ChapterContext.Provider value={{ chapterId: chapter.id }}>
      <div className="chapter-layout">
        <article className="chapter" ref={articleRef}>
          {/* 1. 章のタイトルと、この章でできるようになること */}
          <header className="chapter-header">
            <div className="chapter-kicker">
              <span>
                {chapterLabel(chapter)}
                {partTitle && ` · ${partTitle}`}
              </span>
              {chapter.load && (
                <span className={`status-chip ${status}`}>
                  <StatusIcon status={status} size={14} /> {STATUS_TEXT[status]}
                </span>
              )}
            </div>
            <h1>{chapter.title}</h1>
            <p className="chapter-goal">{chapter.goal}</p>
          </header>

          {Body ? (
            <>
              {/* 2〜3. 概念ごとの節、TypeScriptならではのポイント */}
              <MDXProvider components={mdxComponents}>
                <Suspense fallback={<div className="loading">読み込み中…</div>}>
                  <Body />
                </Suspense>
              </MDXProvider>

              {/* 4. 演習問題 */}
              {chapter.exercises.length > 0 ? (
                <section className="exercises">
                  <h2>演習問題</h2>
                  <p className="exercises-progress">
                    {solvedCount} / {chapter.exercises.length} 問 正解
                    {solvedCount === chapter.exercises.length && ' · この章は完了です'}
                  </p>
                  {chapter.exercises.map((ex, i) => (
                    <ExerciseCard key={ex.id} exercise={ex} index={i} />
                  ))}
                </section>
              ) : (
                <div className="read-done">
                  <button
                    className={`btn ${p.readDone[chapter.id] ? 'ghost' : 'primary'}`}
                    onClick={() => progress.markRead(chapter.id, !p.readDone[chapter.id])}
                  >
                    {p.readDone[chapter.id] ? '読み終えました（取り消す）' : 'この章を読み終えた'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="callout note">
              <div className="callout-title">準備中</div>
              <div className="callout-body">
                <p>この章は現在執筆中です。TypeScript編を先に進めましょう。</p>
              </div>
            </div>
          )}

          {/* 5. 前後の章へのナビゲーション */}
          <nav className="chapter-nav" aria-label="前後の章">
            {prev ? (
              <Link to={chapterPath(prev)} className="prev">
                <span>前の章</span>
                {chapterLabel(prev)} {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link to={chapterPath(next)} className="next">
                <span>次の章</span>
                {chapterLabel(next)} {next.title}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </article>
        <PageToc articleRef={articleRef} />
      </div>
    </ChapterContext.Provider>
  );
}

/**
 * 検索結果から来たときは、本文の読み込みを待ってから目的の見出しまでスクロールし、
 * どこに着いたかわかるよう見出しを少しの間だけ強調する
 */
function useScrollToSearchHeading(articleRef: RefObject<HTMLElement | null>) {
  const location = useLocation();
  const target = (location.state as SearchNavState | null)?.searchHeading;

  useEffect(() => {
    const el = articleRef.current;
    if (!el || target === undefined) return;
    const clean = (t: string | null) => (t ?? '').replace(/\s+/g, ' ').trim();
    const find = () =>
      target === null
        ? el.querySelector<HTMLElement>('.chapter-header')
        : [...el.querySelectorAll<HTMLElement>('h2, h3')].find((h) => clean(h.textContent) === clean(target));
    let done = false;
    const tryScroll = () => {
      const h = find();
      if (!h || done) return;
      done = true;
      mo.disconnect();
      requestAnimationFrame(() => {
        h.scrollIntoView({ block: 'start' });
        h.classList.remove('search-target');
        void h.offsetWidth;
        h.classList.add('search-target');
      });
    };
    const mo = new MutationObserver(tryScroll);
    mo.observe(el, { childList: true, subtree: true });
    tryScroll();
    const timer = setTimeout(() => mo.disconnect(), 8000);
    return () => {
      mo.disconnect();
      clearTimeout(timer);
    };
  }, [articleRef, location.key, target]);
}

type TocItem = { id: string; text: string; level: number };

/** 右側のページ内目次。本文の h2 / h3 を拾って作る */
function PageToc({ articleRef }: { articleRef: RefObject<HTMLElement | null> }) {
  const [items, setItems] = useState<TocItem[]>([]);

  useEffect(() => {
    const el = articleRef.current;
    if (!el) return;
    const collect = () => {
      const headings = [...el.querySelectorAll<HTMLHeadingElement>(':scope > h2, :scope > section > h2, :scope > h3')];
      const next = headings.map((h, i) => {
        if (!h.id) h.id = `sec-${i + 1}`;
        return { id: h.id, text: h.textContent ?? '', level: h.tagName === 'H2' ? 2 : 3 };
      });
      setItems((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    collect();
    const mo = new MutationObserver(collect);
    mo.observe(el, { childList: true, subtree: false });
    return () => mo.disconnect();
  }, [articleRef]);

  if (!items.length) return <aside className="page-toc" />;
  return (
    <aside className="page-toc" aria-label="ページ内の目次">
      <div className="page-toc-title">このページの内容</div>
      <ul>
        {items.map((it) => (
          <li key={it.id} className={`level-${it.level}`}>
            <a
              href={`#${it.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              {it.text}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
