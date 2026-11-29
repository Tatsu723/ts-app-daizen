import type { Exercise } from '../content/types';
import { findBanned } from './banned';
import { analyze, checkHidden } from './compile';
import { execute } from './execute';
import { grade, withTypeTests, type Diagnostic, type Verdict } from './grade';
import type { monaco } from './monaco';
import type { RunResult } from './protocol';
import type { LogLine } from './sandbox';

export type NamedModel = { name: string; model: monaco.editor.ITextModel };

export type RunOutcome = { diagnostics: Diagnostic[]; run: RunResult };

/** 「実行」：型チェック → JavaScript へ変換 → Worker で実行 */
export async function runModels(models: NamedModel[], onLog?: (line: LogLine) => void): Promise<RunOutcome> {
  const { js, diagnostics } = await analyze(models);
  const run = await execute({ js, entry: models[0].name }, onLog);
  return { diagnostics, run };
}

/** 「提出」：型エラー・禁止事項・出力・テストケースを確認して正誤を判定する */
export async function submitExercise(ex: Exercise, models: NamedModel[]): Promise<RunOutcome & { verdict: Verdict }> {
  const entry = models[0];
  const { js, diagnostics } = await analyze(models);

  let typeTestDiagnostics: Diagnostic[] = [];
  if (ex.typeTests) {
    const { code, firstTestLine } = withTypeTests(entry.model.getValue(), ex.typeTests);
    typeTestDiagnostics = (await checkHidden(code)).filter((d) => d.line >= firstTestLine);
  }

  const banned = [...new Set(models.flatMap((m) => findBanned(m.model.getValue(), ex.forbid)))];
  const run = await execute({ js, entry: entry.name, tests: ex.tests });
  const verdict = grade(ex, { diagnostics, typeTestDiagnostics, banned, run });
  return { diagnostics, run, verdict };
}
