import { isValidElement, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import { Playground } from './Playground';

/* ---------- コールアウト：本筋から外れる補足やよりよい書き方を枠で囲む ---------- */

type CalloutProps = { title?: string; children: ReactNode };

function Callout({ kind, icon, title, children }: CalloutProps & { kind: string; icon: string }) {
  return (
    <aside className={`callout ${kind}`}>
      <div className="callout-title">
        {icon} {title}
      </div>
      <div className="callout-body">{children}</div>
    </aside>
  );
}

export const Hint = ({ title = 'ヒント', children }: CalloutProps) => (
  <Callout kind="hint" icon="💡" title={title}>
    {children}
  </Callout>
);
export const Note = ({ title = '補足', children }: CalloutProps) => (
  <Callout kind="note" icon="📝" title={title}>
    {children}
  </Callout>
);
export const Warning = ({ title = '注意', children }: CalloutProps) => (
  <Callout kind="warning" icon="⚠️" title={title}>
    {children}
  </Callout>
);
/** 「JavaScriptなら実行時エラー、TypeScriptなら書いた時点で気づける」比較用 */
export const TsPoint = ({ title = 'TypeScriptならではのポイント', children }: CalloutProps) => (
  <Callout kind="tspoint" icon="🛡️" title={title}>
    {children}
  </Callout>
);

/* ---------- エラーメッセージの表示（動かないコードとエラーを並べる） ---------- */

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <div className="error-message">
      <div className="error-message-title">エラーメッセージ</div>
      <pre>{children}</pre>
    </div>
  );
}

/* ---------- 確認問題（節の途中に置く小さな選択問題） ---------- */

type QuizProps = { q: string; choices: string[]; answer: number; explain?: string };

export function Quiz({ q, choices, answer, explain }: QuizProps) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="quiz">
      <div className="quiz-title">✅ 確認問題</div>
      <p className="quiz-q">{q}</p>
      <div className="quiz-choices">
        {choices.map((c, i) => (
          <button
            key={i}
            className={picked === null ? '' : i === answer ? 'correct' : picked === i ? 'wrong' : ''}
            onClick={() => setPicked(i)}
          >
            <span className="quiz-mark">{String.fromCharCode(65 + i)}</span> <code>{c}</code>
          </button>
        ))}
      </div>
      {picked !== null && (
        <p className={`quiz-result ${picked === answer ? 'ok' : 'ng'}`}>
          {picked === answer ? '正解！ ' : `不正解。正解は ${String.fromCharCode(65 + answer)} です。 `}
          {explain}
        </p>
      )}
    </div>
  );
}

/* ---------- 式の評価順などを 1 ステップずつ見せる図 ---------- */

type Step = { expr: string; note?: string };

export function EvalSteps({ title = '評価の順番', steps }: { title?: string; steps: Step[] }) {
  const [i, setI] = useState(0);
  return (
    <figure className="eval-steps">
      <figcaption>{title}</figcaption>
      <ol>
        {steps.map((s, k) => (
          <li key={k} className={k === i ? 'current' : k < i ? 'past' : 'future'}>
            <code>{s.expr}</code>
            {k <= i && s.note && <span className="step-note">{s.note}</span>}
          </li>
        ))}
      </ol>
      <div className="toolbar">
        <button className="btn ghost" onClick={() => setI((v) => Math.max(0, v - 1))} disabled={i === 0}>
          ◀ 戻る
        </button>
        <button
          className="btn"
          onClick={() => setI((v) => Math.min(steps.length - 1, v + 1))}
          disabled={i === steps.length - 1}
        >
          次へ ▶
        </button>
        <span className="toolbar-note">
          {i + 1} / {steps.length}
        </span>
      </div>
    </figure>
  );
}

/* ---------- 図（Figma で作成。PNG は2倍の解像度で書き出し、width / height は等倍のサイズ） ---------- */

type FigureProps = { src: string; alt: string; caption?: string; width?: number; height?: number };

export function Figure({ src, alt, caption, width, height }: FigureProps) {
  return (
    <figure className="figure">
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/* ---------- Markdown 要素の差し替え ---------- */

type CodeElement = ReactElement<{ className?: string; children?: ReactNode }>;

/**
 * ```ts のコードブロックは、その場で実行・書き換えできるエディタにする。
 * ```js / ```text など、それ以外の言語は普通のコード表示のまま。
 */
function Pre(props: ComponentProps<'pre'>) {
  const child = props.children;
  if (isValidElement(child)) {
    const code = child as CodeElement;
    const lang = code.props.className?.replace('language-', '') ?? '';
    const text = String(code.props.children ?? '').replace(/\n$/, '');
    if (lang === 'ts' || lang === 'typescript') return <Playground code={text} />;
    // ```error はエラーメッセージの表示（動かないコードとエラーを並べる）
    if (lang === 'error') return <ErrorMessage>{text}</ErrorMessage>;
    return (
      <pre className={`static-code lang-${lang || 'text'}`} data-lang={lang === 'js' ? 'JavaScript' : lang}>
        {text}
      </pre>
    );
  }
  return <pre {...props} />;
}

export const mdxComponents: MDXComponents = {
  pre: Pre,
  Hint,
  Note,
  Warning,
  TsPoint,
  ErrorMessage,
  Quiz,
  EvalSteps,
  Figure,
};
