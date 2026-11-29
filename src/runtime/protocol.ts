import type { TestCase } from '../content/types';
import type { LogLine } from './sandbox';

/** 実行に必要なもの：変換済みの JavaScript とテストケース */
export type RunRequest = {
  /** ファイル名 → 変換済み JavaScript（ES Modules） */
  js: Record<string, string>;
  entry: string;
  tests?: TestCase[];
};

export type TestResult = {
  expr: string;
  ok: boolean;
  actual: string;
  expected: string;
};

export type RunResult = {
  logs: LogLine[];
  tests: TestResult[];
  /** 実行時エラー（例外）のメッセージ */
  errors: string[];
  timedOut: boolean;
};

export type WorkerMessage =
  | { type: 'log'; line: LogLine }
  | { type: 'error'; message: string }
  | { type: 'done'; tests: TestResult[] };

/** エントリーファイルの末尾に足して、テスト用の式を同じスコープで評価できるようにする */
export function testsAppendix(tests: TestCase[] | undefined, style: 'esm' | 'cjs'): string {
  if (!tests?.length) return '';
  const actual = tests.map((t) => `() => (${t.expr})`).join(',\n');
  const expected = tests.map((t) => (t.expected ? `() => (${t.expected})` : 'null')).join(',\n');
  const body = `[\n${actual}\n]`;
  const exp = `[\n${expected}\n]`;
  return style === 'esm'
    ? `\n;export const __tests__ = ${body};\nexport const __expected__ = ${exp};\n`
    : `\n;exports.__tests__ = ${body};\nexports.__expected__ = ${exp};\n`;
}
