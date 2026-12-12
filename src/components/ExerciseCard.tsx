import { useMemo, useRef, useState } from 'react';
import { normalizeFiles, type Exercise, type ExerciseKind, type Files } from '../content/types';
import { codeStore, progress, useProgress } from '../progress/store';
import type { Verdict } from '../runtime/grade';
import type { TestResult } from '../runtime/protocol';
import { runModels, submitExercise, type NamedModel } from '../runtime/session';
import { CodeEditor, resetModels } from './CodeEditor';
import { InlineMd } from './InlineMd';
import { LazyMount } from './LazyMount';
import { OutputPanel, type OutputState } from './OutputPanel';

const KIND_LABEL: Record<ExerciseKind, string> = {
  output: '出力一致',
  function: '関数実装',
  type: '型を書く',
  fix: '型エラーを直す',
};

type Props = { exercise: Exercise; index: number };

export function ExerciseCard({ exercise: ex, index }: Props) {
  const p = useProgress();
  const initial = useMemo(() => normalizeFiles(ex.initial), [ex.initial]);
  const saved = useMemo(() => codeStore.load(ex.id), [ex.id]);
  const startFiles = useMemo<Files>(() => mergeSaved(initial, saved), [initial, saved]);
  const models = useRef<NamedModel[]>([]);
  const saveTimer = useRef<number>(undefined);

  const [output, setOutput] = useState<OutputState>({ status: 'idle' });
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [tests, setTests] = useState<TestResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const hintsSeen = p.hintsSeen[ex.id] ?? 0;
  const solved = !!p.solved[ex.id];
  // 解答例は一度提出するか、ヒントを見たあとに開ける（仕様書 3.2）
  const canOpenSolution = !!p.submitted[ex.id] || hintsSeen > 0;

  function handleChange(files: Files) {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => codeStore.save(ex.id, files), 300);
  }

  async function run() {
    setBusy(true);
    setVerdict(null);
    setOutput({ status: 'running', logs: [] });
    const result = await runModels(models.current, (line) =>
      setOutput((s) => (s.status === 'running' ? { status: 'running', logs: [...s.logs, line] } : s)),
    );
    setOutput({ status: 'done', ...result });
    setBusy(false);
  }

  async function submit() {
    setBusy(true);
    setOutput({ status: 'running', logs: [] });
    const result = await submitExercise(ex, models.current);
    setOutput({ status: 'done', diagnostics: result.diagnostics, run: result.run });
    setVerdict(result.verdict);
    setTests(result.run.tests);
    progress.markSubmitted(ex.id, result.verdict.passed);
    setBusy(false);
  }

  function reset() {
    if (!window.confirm('この問題のコードを初期状態に戻しますか？（書いたコードは消えます）')) return;
    resetModels(models.current, initial);
    codeStore.clear(ex.id);
    setVerdict(null);
    setOutput({ status: 'idle' });
  }

  return (
    <section className={`exercise ${solved ? 'solved' : ''}`} id={`exercise-${ex.id}`}>
      <header className="exercise-header">
        <h3>
          問題{index + 1}
          {ex.advanced && <span className="advanced">（発展）</span>}　{ex.title}
        </h3>
        <span className="badge kind">{KIND_LABEL[ex.kind]}</span>
        {solved && <span className="badge ok">✓ 正解済み</span>}
      </header>
      <InlineMd text={ex.prompt} />
      {ex.forbid && (
        <div className="forbid-note">
          <InlineMd
            text={`この問題では ${[ex.forbid.any && '`any`', ex.forbid.assertion && '型アサーション `as`']
              .filter(Boolean)
              .join(' と ')} を使えません。`}
          />
        </div>
      )}

      <LazyMount placeholder={<pre className="editor-placeholder">{Object.values(startFiles)[0]}</pre>}>
        <CodeEditor
          basePath={`file:///exercises/${ex.id}/`}
          files={startFiles}
          onReady={(m) => (models.current = m)}
          onChange={handleChange}
        />
      </LazyMount>

      <div className="toolbar">
        <button className="btn" onClick={run} disabled={busy}>
          実行
        </button>
        <button className="btn primary" onClick={submit} disabled={busy}>
          提出
        </button>
        <button
          className="btn ghost"
          onClick={() => progress.seeHint(ex.id, Math.min(hintsSeen + 1, ex.hints.length))}
          disabled={hintsSeen >= ex.hints.length}
        >
          ヒント（{hintsSeen}/{ex.hints.length}）
        </button>
        <button
          className="btn ghost"
          onClick={() => setShowSolution((v) => !v)}
          disabled={!canOpenSolution}
          aria-describedby={canOpenSolution ? undefined : `${ex.id}-solution-note`}
        >
          {showSolution ? '解答例を閉じる' : '解答例'}
        </button>
        <button className="btn ghost danger" onClick={reset} disabled={busy}>
          初期状態に戻す
        </button>
      </div>
      {!canOpenSolution && (
        <p className="solution-lock-note" id={`${ex.id}-solution-note`}>
          解答例は、一度提出するかヒントを見ると開けます。
        </p>
      )}

      {hintsSeen > 0 && (
        <ol className="hints">
          {ex.hints.slice(0, hintsSeen).map((h, i) => (
            <li key={i}>
              <InlineMd text={h} />
            </li>
          ))}
        </ol>
      )}

      {verdict && <VerdictView verdict={verdict} tests={tests} />}
      {output.status !== 'idle' && <OutputPanel state={output} />}

      {showSolution && canOpenSolution && (
        <div className="solution">
          <div className="solution-title">解答例</div>
          {Object.entries(normalizeFiles(ex.solution)).map(([name, code]) => (
            <div key={name}>
              {Object.keys(normalizeFiles(ex.solution)).length > 1 && <div className="file-name">{name}</div>}
              <pre>{code}</pre>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function VerdictView({ verdict, tests }: { verdict: Verdict; tests: TestResult[] }) {
  return (
    <div className={`verdict ${verdict.passed ? 'pass' : 'fail'}`} role="status">
      <div className="verdict-title">{verdict.passed ? '正解です' : 'もう少し！ 下の項目を確認しましょう'}</div>
      <ul className="checks">
        {verdict.checks.map((c, i) => (
          <li key={i} className={c.ok ? 'ok' : 'ng'}>
            {c.ok ? '✓' : '✗'} {c.label}
            {!c.ok && c.detail && <div className="check-detail">{c.detail}</div>}
          </li>
        ))}
      </ul>
      {!verdict.passed && verdict.output && verdict.output.expected !== verdict.output.actual && (
        <div className="compare">
          <div>
            <div className="compare-title">期待した出力</div>
            <pre>{verdict.output.expected || '（なし）'}</pre>
          </div>
          <div>
            <div className="compare-title">実際の出力</div>
            <pre>{verdict.output.actual || '（なし）'}</pre>
          </div>
        </div>
      )}
      {!verdict.passed && tests.some((t) => !t.ok) && (
        <table className="tests">
          <thead>
            <tr>
              <th>テスト</th>
              <th>期待した値</th>
              <th>実際の値</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((t, i) => (
              <tr key={i} className={t.ok ? 'ok' : 'ng'}>
                <td>
                  <code>{t.expr}</code>
                </td>
                <td>
                  <code>{t.expected}</code>
                </td>
                <td>
                  <code>{t.actual}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** 保存済みのコードを初期コードに重ねる（問題のファイル構成が変わっても壊れないように） */
function mergeSaved(initial: Files, saved: Files | null): Files {
  if (!saved) return initial;
  return Object.fromEntries(Object.entries(initial).map(([name, code]) => [name, saved[name] ?? code]));
}
