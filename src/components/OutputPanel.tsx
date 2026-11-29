import type { Diagnostic } from '../runtime/grade';
import type { RunResult } from '../runtime/protocol';
import type { LogLine } from '../runtime/sandbox';

export type OutputState =
  | { status: 'idle' }
  | { status: 'running'; logs: LogLine[] }
  | { status: 'done'; diagnostics: Diagnostic[]; run: RunResult };

/** 実行結果の表示：型エラー → console の出力 → 実行時エラー の順に並べる */
export function OutputPanel({ state }: { state: OutputState }) {
  if (state.status === 'idle') {
    return <div className="output empty">「実行」を押すと、ここに出力が表示されます。</div>;
  }
  if (state.status === 'running') {
    return (
      <div className="output" aria-live="polite">
        <LogLines lines={state.logs} />
        <div className="output-muted">実行中…</div>
      </div>
    );
  }
  const { diagnostics, run } = state;
  const nothing = !diagnostics.length && !run.logs.length && !run.errors.length;
  return (
    <div className="output" aria-live="polite">
      {diagnostics.length > 0 && <Diagnostics items={diagnostics} />}
      <LogLines lines={run.logs} />
      {run.errors.map((e, i) => (
        <div key={i} className="log-line runtime-error">
          {e}
        </div>
      ))}
      {nothing && <div className="output-muted">（出力はありません）</div>}
    </div>
  );
}

export function Diagnostics({ items }: { items: Diagnostic[] }) {
  return (
    <div className="diagnostics">
      <div className="diagnostics-title">型エラー {items.length}件（実行はできますが、直しておきましょう）</div>
      <ul>
        {items.map((d, i) => (
          <li key={i}>
            <span className="diag-pos">
              {d.file}:{d.line}:{d.column}
            </span>{' '}
            <span className="diag-code">TS{d.code}</span>
            <pre>{d.message}</pre>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LogLines({ lines }: { lines: LogLine[] }) {
  return (
    <>
      {lines.map((l, i) => (
        <div key={i} className={`log-line ${l.level}`}>
          {l.text}
        </div>
      ))}
    </>
  );
}
