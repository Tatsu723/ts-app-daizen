import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { allChapters, chapterLabel, chapterPath, editions } from '../content/curriculum';
import { chapterStatus, progress, useProgress } from '../progress/store';
import { StatusIcon, useTsProgress } from './Layout';
import { CountUp, Marquee, Reveal, SplitText } from '../components/Motion';

const STACK = ['TypeScript', 'React', 'Vite', 'Hono', 'Drizzle', 'Cloudflare', 'Tauri', 'Rust', 'Node.js', 'Git'];

const CONCEPTS = [
  ['環境構築なしで始める', 'TypeScript編はブラウザだけで完結。Node.js やターミナルは周辺知識編で導入します。'],
  ['型は最初から書く', '変数の章から型注釈を入れます。型エラーは、間違いを教えてくれる味方です。'],
  ['技術は1〜2個に絞る', 'TypeScript / React + Vite / Hono / Drizzle / Cloudflare / Tauri の一本道で学べます。'],
  ['学んだことが次につながる', 'Webアプリ編で作った画面をTauriでアプリ化し、型の考え方をRustで再確認します。'],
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
        <h1>
          <SplitText text="TypeScriptから始める" />
          <br />
          <SplitText text="アプリ開発大全" className="accent" />
        </h1>
        <HubNav resumePath={chapterPath(resume)} percent={percent} />
        <p className="lead">
          TypeScriptを軸に、Webアプリ・データベース・ネイティブアプリまで作れるようになるための学習アプリです。
          最初の環境構築は不要。ブラウザだけで、型を書きながら学べます。
        </p>
        <div className="hero-progress">
          <div className="big-bar" aria-label={`TypeScript編の進捗 ${percent}%`}>
            <div style={{ width: `${percent}%` }} />
          </div>
          <div className="hero-progress-text">
            TypeScript編 <strong><CountUp value={percent} />%</strong>（{done} / {total} 章 完了）
          </div>
        </div>
        <Link className="btn primary big" to={chapterPath(resume)}>
          {started ? `続きから学ぶ：${chapterLabel(resume)} ${resume.title}` : '第0章から学びはじめる'}
        </Link>
      </section>

      <section className="stats" aria-label="この教材の規模">
        <div>
          <strong><CountUp value={total} /></strong>
          <span>TypeScript編の章</span>
        </div>
        <div>
          <strong><CountUp value={allChapters.length} /></strong>
          <span>全体の章数</span>
        </div>
        <div>
          <strong><CountUp value={editions.reduce((n, e) => n + e.parts.length, 0)} /></strong>
          <span>部（分野）</span>
        </div>
        <div>
          <strong><CountUp value={0} /></strong>
          <span>必要な環境構築</span>
        </div>
      </section>

      <Marquee items={STACK} label="この教材で扱う技術" />

      <section className="concepts">
        {CONCEPTS.map(([title, body], i) => (
          <Reveal key={title} delay={i * 80}>
            <h3>{title}</h3>
            <p>{body}</p>
          </Reveal>
        ))}
      </section>

      {editions.map((ed) => (
        <section key={ed.id} id={`edition-${ed.id}`} className="edition-overview">
          <Reveal>
            <h2>{ed.title}</h2>
            <p>{ed.description}</p>
          </Reveal>
          <div className="part-grid">
            {ed.parts.map((part, i) => (
              <div key={part.title} id={`part-${ed.id}-${i}`} className="part-card">
                <h3>{part.title}</h3>
                <ul>
                  {part.chapters.map((ch) => (
                    <li key={ch.id}>
                      {ch.load ? (
                        <Link to={chapterPath(ch)}>
                          <StatusIcon status={chapterStatus(p, ch)} /> {chapterLabel(ch)} {ch.title}
                        </Link>
                      ) : (
                        <span className="muted">
                          {chapterLabel(ch)}. {ch.title}（準備中）
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}

      <footer className="home-footer">
        <p>進捗はこのブラウザ（localStorage）に保存されます。</p>
        <button
          className="btn ghost danger"
          onClick={() => window.confirm('進捗と保存したコードをすべて消しますか？') && progress.reset()}
        >
          進捗をリセット
        </button>
      </footer>
    </div>
  );
}

/**
 * ホームの円形ナビ。中央が TypeScript編（続きの章へ）、周りに周辺知識編の各部を並べる。
 * 周辺知識編はまだ準備中なので、下の一覧の該当する部へスクロールする。
 */
function HubNav({ resumePath, percent }: { resumePath: string; percent: number }) {
  const extra = editions.find((e) => e.id === 'extra');
  const parts = extra?.parts ?? [];
  const n = parts.length;

  return (
    <nav className="hub" aria-label="編・分野を選ぶ">
      <Link className="hub-center" to={resumePath}>
        <span className="hub-center-title">TypeScript</span>
        <span className="hub-center-sub">{percent}% 完了</span>
      </Link>
      {parts.map((part, i) => {
        // 真上・真下を避けて左右対称に並べる（6個なら左上・右上・右・右下・左下・左）
        const angle = ((-90 + 180 / n + (360 / n) * i) * Math.PI) / 180;
        const style = {
          '--x': `${50 + 40 * Math.cos(angle)}%`,
          '--y': `${50 + 40 * Math.sin(angle)}%`,
        } as CSSProperties;
        const ready = part.chapters.some((c) => c.load);
        return (
          <a key={part.title} className="hub-node" href={`#part-extra-${i}`} style={style}>
            <span className="hub-node-title">{part.title}</span>
            <span className="hub-node-sub">{ready ? `${part.chapters.length}章` : '準備中'}</span>
          </a>
        );
      })}
    </nav>
  );
}
