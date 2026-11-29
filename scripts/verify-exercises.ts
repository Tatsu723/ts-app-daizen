/**
 * 練習問題の検証スクリプト（npm run verify）
 *
 * すべての練習問題について、ブラウザと同じ採点ロジックで次を確かめる。
 * - 解答例が正解と判定されること
 * - 初期コードが（そのままでは）不正解と判定されること
 *
 * ブラウザでは Monaco 内蔵の TypeScript で型チェックし、Web Worker で ES Modules として実行する。
 * ここでは typescript パッケージで型チェックし、CommonJS に変換して同じプロセス内で実行する。
 */
import ts from 'typescript';
import vm from 'node:vm';
import { exercisesByChapter } from '../src/content/ts/exercises';
import { normalizeFiles, type Exercise, type Files, type TestCase } from '../src/content/types';
import { findBanned } from '../src/runtime/banned';
import { grade, withTypeTests, type Diagnostic, type Verdict } from '../src/runtime/grade';
import { testsAppendix, type RunResult } from '../src/runtime/protocol';
import { createSandbox, describeError, type LogLine } from '../src/runtime/sandbox';
import { runTests } from '../src/runtime/testRunner';

/** src/runtime/monaco.ts の COMPILER_OPTIONS とそろえる */
const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Node10,
  lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
  strict: true,
  noEmit: true,
  moduleDetection: ts.ModuleDetectionKind.Force,
  types: [],
};

const baseHost = ts.createCompilerHost(options);

let reportUnhandled: (err: unknown) => void = () => {};
process.on('unhandledRejection', (err) => reportUnhandled(err));
const libCache = new Map<string, ts.SourceFile | undefined>();

function typecheck(files: Files): Diagnostic[] {
  const root = '/virtual/';
  const virtual = new Map(Object.entries(files).map(([n, c]) => [root + n, c]));
  const host: ts.CompilerHost = {
    ...baseHost,
    fileExists: (f) => virtual.has(f) || baseHost.fileExists(f),
    directoryExists: (d) => d === root.slice(0, -1) || d.startsWith(root) || (baseHost.directoryExists?.(d) ?? false),
    readFile: (f) => virtual.get(f) ?? baseHost.readFile(f),
    getSourceFile: (f, lang) => {
      const text = virtual.get(f);
      if (text !== undefined) return ts.createSourceFile(f, text, lang, true);
      if (!libCache.has(f)) libCache.set(f, baseHost.getSourceFile(f, lang));
      return libCache.get(f);
    },
  };
  const program = ts.createProgram([...virtual.keys()], options, host);
  const all = [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()];
  return all
    .filter((d) => d.category === ts.DiagnosticCategory.Error && d.file && virtual.has(d.file.fileName))
    .map((d) => {
      const { line, character } = d.file!.getLineAndCharacterOfPosition(d.start ?? 0);
      return {
        file: d.file!.fileName.slice(root.length),
        line: line + 1,
        column: character + 1,
        message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
        code: d.code,
      };
    });
}

async function execute(files: Files, tests: TestCase[] | undefined): Promise<RunResult> {
  const logs: LogLine[] = [];
  const errors: string[] = [];
  const sandbox = createSandbox((l) => logs.push(l), (e) => errors.push(describeError(e)));
  // 学習者のコードで起きた未処理の Promise の失敗は、この実行のエラーとして記録する
  reportUnhandled = (e) => errors.push(describeError(e));
  const g = sandbox.globals;
  const names = Object.keys(files);
  const entry = names[0];
  const js = Object.fromEntries(
    names.map((n) => [
      n,
      ts.transpileModule(files[n], {
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
      }).outputText + (n === entry ? testsAppendix(tests, 'cjs') : ''),
    ]),
  );
  const cache = new Map<string, Record<string, unknown>>();
  const params = 'exports, require, module, console, setTimeout, clearTimeout, setInterval, clearInterval, fetch';

  const load = (name: string, isEntry: boolean): { exports: Record<string, unknown>; done: Promise<unknown> } => {
    const exports: Record<string, unknown> = {};
    cache.set(name, exports);
    const require = (spec: string) => {
      const base = spec.replace(/^\.\//, '').replace(/\.(js|ts)$/, '');
      const target = names.find((n) => n.replace(/\.ts$/, '') === base);
      if (!target) throw new Error(`Cannot find module '${spec}'`);
      return cache.get(target) ?? load(target, false).exports;
    };
    const wrapper = isEntry ? `(async function (${params}) {\n${js[name]}\n})` : `(function (${params}) {\n${js[name]}\n})`;
    (globalThis as Record<string, unknown>).__verify_args__ = [exports, require, { exports }, g.console, g.setTimeout, g.clearTimeout, g.setInterval, g.clearInterval, g.fetch];
    // 同期的に動く部分（無限ループなど）は timeout で止める
    const done = vm.runInThisContext(`${wrapper}(...globalThis.__verify_args__)`, { filename: name, timeout: 2000 }) as unknown;
    return { exports, done: Promise.resolve(done) };
  };

  let testResults: RunResult['tests'] = [];
  let timedOut = false;
  try {
    const { exports, done } = load(entry, true);
    await done;
    await sandbox.waitIdle();
    if (tests?.length) {
      testResults = await runTests(tests, (exports.__tests__ as []) ?? [], (exports.__expected__ as []) ?? []);
      await sandbox.waitIdle();
    }
  } catch (err) {
    if (String(err).includes('Script execution timed out')) timedOut = true;
    errors.push(describeError(err));
  } finally {
    sandbox.dispose();
  }
  return { logs, tests: testResults, errors, timedOut };
}

async function judge(ex: Exercise, files: Files) {
  const diagnostics = typecheck(files);
  let typeTestDiagnostics: Diagnostic[] = [];
  if (ex.typeTests) {
    const entry = Object.keys(files)[0];
    const { code, firstTestLine } = withTypeTests(files[entry], ex.typeTests);
    typeTestDiagnostics = typecheck({ ...files, [entry]: code }).filter((d) => d.file === entry && d.line >= firstTestLine);
  }
  const banned = [...new Set(Object.values(files).flatMap((c) => findBanned(c, ex.forbid)))];
  const run = await execute(files, ex.tests);
  return { verdict: grade(ex, { diagnostics, typeTestDiagnostics, banned, run }), diagnostics, run, typeTestDiagnostics };
}

function describe(v: Verdict, d: Diagnostic[], run: RunResult, tt: Diagnostic[]) {
  const lines = v.checks.filter((c) => !c.ok).map((c) => `    ✗ ${c.label}${c.detail ? `: ${c.detail}` : ''}`);
  d.forEach((x) => lines.push(`      ${x.file}:${x.line}:${x.column} TS${x.code} ${x.message.split('\n')[0]}`));
  tt.forEach((x) => lines.push(`      [型テスト] ${x.line}行目 ${x.message.split('\n')[0]}`));
  if (v.output && v.output.expected !== v.output.actual) {
    lines.push(`      期待: ${JSON.stringify(v.output.expected)}`, `      実際: ${JSON.stringify(v.output.actual)}`);
  }
  run.tests.filter((t) => !t.ok).forEach((t) => lines.push(`      テスト ${t.expr}: 期待 ${t.expected} / 実際 ${t.actual}`));
  return lines.join('\n');
}

const filter = process.argv[2];
let failures = 0;
let count = 0;
const ids = new Set<string>();

for (const [chapterId, list] of Object.entries(exercisesByChapter)) {
  if (filter && !chapterId.startsWith(filter)) continue;
  for (const ex of list) {
    count++;
    const problems: string[] = [];
    if (ids.has(ex.id)) problems.push('  ID が重複しています');
    ids.add(ex.id);
    if (!ex.hints.length) problems.push('  ヒントがありません');
    if (ex.kind === 'output' || ex.kind === 'fix') {
      if (ex.expectedOutput === undefined) problems.push('  expectedOutput がありません');
    }
    if (ex.kind === 'function' && !ex.tests?.length) problems.push('  tests がありません');
    if (ex.kind === 'type' && !ex.typeTests) problems.push('  typeTests がありません');

    const sol = await judge(ex, normalizeFiles(ex.solution));
    if (!sol.verdict.passed) problems.push(`  解答例が不正解になります\n${describe(sol.verdict, sol.diagnostics, sol.run, sol.typeTestDiagnostics)}`);

    const init = await judge(ex, normalizeFiles(ex.initial));
    if (ex.initialPasses && !init.verdict.passed) {
      problems.push(`  初期コードが正解になるはずですが不正解です\n${describe(init.verdict, init.diagnostics, init.run, init.typeTestDiagnostics)}`);
    }
    if (!ex.initialPasses && init.verdict.passed) problems.push('  初期コードのままで正解になってしまいます');
    if (ex.kind === 'fix' && init.diagnostics.length === 0) problems.push('  型エラーを直す問題なのに、初期コードに型エラーがありません');

    if (problems.length) {
      failures++;
      console.log(`✗ ${ex.id} ${ex.title}\n${problems.join('\n')}`);
    } else {
      console.log(`✓ ${ex.id} ${ex.title}`);
    }
  }
}

console.log(`\n${count} 問中 ${count - failures} 問 OK`);
process.exit(failures ? 1 : 0);
