import { Link } from 'react-router';
import { allChapters, chapterLabel, chapterPath, editions } from '../content/curriculum';
import type { Edition } from '../content/types';
import { chapterStatus, progress, useProgress, type ProgressState } from '../progress/store';
import { Icon, StatusIcon, useTsProgress } from './Layout';

const CONCEPTS = [
  ['環境構築なしで始める', 'TypeScript編はブラウザだけで完結。Node.js やターミナルは周辺知識編で導入します。'],
  ['型は最初から書く', '変数の章から型注釈を入れます。型エラーは、間違いを教えてくれる味方です。'],
  ['技術は絞って一本道', 'TypeScript / React + Vite / Hono / Drizzle / Cloudflare / Tauri の順に学べます。'],
  ['学びが次につながる', 'Webアプリ編で作った画面をTauriでアプリ化し、型の考え方をRustで確かめます。'],
] as const;

export function HomePage() {
  const p = useProgress();
  const { done, total, percent } = useTsProgress();
  const ts = allChapters.filter((c) => c.edition === 'ts');
  const last = ts.find((c) => c.id === p.lastChapter);
  // 最後に開いた章が完了済みなら、その次の未完了の章へ
  const resume =
    last && chapterStatus(p, last) !== 'done'
      ? last
      : (ts.find((c) => chapterStatus(p, c) !== 'done') ?? ts[ts.length - 1]);
  const started = done > 0 || Object.keys(p.visited).length > 0;

  return (
    <div className="home">
      <section className="hero">
        <p className="hero-eyebrow">ブラウザだけで、型を書きながら学ぶ</p>
        <h1>
          TypeScriptから始める
          <br />
          アプリ開発大全
        </h1>
        <p className="lead">Webアプリ、データベース、ネイティブアプリまで。最初の環境構築は不要です。</p>
        <div className="hero-actions">
          <Link className="btn primary big" to={chapterPath(resume)}>
            {started ? '続きから学ぶ' : '第0章から学びはじめる'}
          </Link>
          <a className="text-link" href="#edition-ts">
            目次を見る <Icon name="chevron" size={14} />
          </a>
        </div>
      </section>

      <section className="resume-card" aria-label="学習の進捗">
        <Link to={chapterPath(resume)}>
          <ProgressRing percent={percent} />
          <div className="resume-body">
            <span className="resume-meta">
              {started ? '次に学ぶ章' : '最初の章'} · TypeScript編 {done} / {total} 章 完了
            </span>
            <span className="resume-title">
              {chapterLabel(resume)} {resume.title}
            </span>
            <span className="resume-goal">{resume.goal}</span>
          </div>
          <Icon name="chevron" className="chevron" />
        </Link>
      </section>

      <section className="home-section" aria-labelledby="concepts-title">
        <h2 id="concepts-title" className="section-title">
          学び方は、シンプルに。
        </h2>
        <div className="concepts">
          {CONCEPTS.map(([title, body]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>

      {editions.map((ed) =>
        ed.parts.some((part) => part.chapters.some((c) => c.load)) ? (
          <EditionList key={ed.id} edition={ed} p={p} />
        ) : (
          <section key={ed.id} id={`edition-${ed.id}`} className="home-section" aria-label={ed.title}>
            <div className="soon-card">
              <div>
                <h2>{ed.title}</h2>
                <p>{ed.description}</p>
                <p className="soon-parts">{ed.parts.map((part) => part.title).join('、')}</p>
              </div>
              <span className="pill">準備中</span>
            </div>
          </section>
        ),
      )}

      {started && (
        <div className="home-reset">
          <button
            className="btn ghost danger"
            onClick={() => window.confirm('進捗と保存したコードをすべて消しますか？') && progress.reset()}
          >
            進捗をリセット
          </button>
        </div>
      )}
    </div>
  );
}

/** 編の目次。部ごとに角丸のリストにまとめる */
function EditionList({ edition: ed, p }: { edition: Edition; p: ProgressState }) {
  const count = ed.parts.reduce((n, part) => n + part.chapters.length, 0);
  return (
    <section id={`edition-${ed.id}`} className="home-section" aria-labelledby={`edition-${ed.id}-title`}>
      <div className="section-head">
        <h2 id={`edition-${ed.id}-title`} className="section-title">
          {ed.title}
        </h2>
        <p>全{count}章 · {ed.description}</p>
      </div>
      <div className="part-grid">
        {ed.parts.map((part, i) => (
          <div key={part.title} id={`part-${ed.id}-${i}`} className="part-group">
            <h3>{part.title}</h3>
            <ul className="grouped-list">
              {part.chapters.map((ch) => (
                <li key={ch.id}>
                  {ch.load ? (
                    <Link className="grouped-row" to={chapterPath(ch)}>
                      <StatusIcon status={chapterStatus(p, ch)} />
                      <span className="num">{chapterLabel(ch)}</span>
                      <span className="title">{ch.title}</span>
                      <Icon name="chevron" size={14} className="chevron" />
                    </Link>
                  ) : (
                    <span className="grouped-row pending">
                      <span className="icon" style={{ width: 16 }} />
                      <span className="num">{chapterLabel(ch)}</span>
                      <span className="title">{ch.title}</span>
                      <span className="pill">準備中</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 27;
  const c = 2 * Math.PI * r;
  return (
    <svg className="progress-ring" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`TypeScript編の進捗 ${percent}%`}>
      <circle className="track" cx="32" cy="32" r={r} fill="none" strokeWidth="6" />
      {percent > 0 && (
        <circle
          className="value"
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${(c * percent) / 100} ${c}`}
          transform="rotate(-90 32 32)"
        />
      )}
      <text x="32" y="37" textAnchor="middle">
        {percent}%
      </text>
    </svg>
  );
}
