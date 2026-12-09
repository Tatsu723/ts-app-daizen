/**
 * 本文のコード例の検証スクリプト（npm run check:examples）
 *
 * - ```ts のコード例ごとに型チェックし、型エラーのある例を一覧にする（わざとエラーを見せる例かどうかを目で確認する）
 * - ```ts の直後にある ```error ブロックについて、書かれた英語のメッセージが実際の型エラーに含まれるかを確かめる
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';

const dirs = ['../src/content/ts/chapters', '../src/content/extra/chapters'].map((d) => path.resolve(import.meta.dirname, d));
const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
  strict: true,
  noEmit: true,
  moduleDetection: ts.ModuleDetectionKind.Force,
  types: [],
};
const baseHost = ts.createCompilerHost(options);
const cache = new Map<string, ts.SourceFile | undefined>();

function diagnose(code: string): string[] {
  const file = '/virtual/main.ts';
  const host: ts.CompilerHost = {
    ...baseHost,
    fileExists: (f) => f === file || baseHost.fileExists(f),
    readFile: (f) => (f === file ? code : baseHost.readFile(f)),
    getSourceFile: (f, lang) => {
      if (f === file) return ts.createSourceFile(f, code, lang, true);
      if (!cache.has(f)) cache.set(f, baseHost.getSourceFile(f, lang));
      return cache.get(f);
    },
  };
  const program = ts.createProgram([file], options, host);
  return [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()]
    .filter((d) => d.category === ts.DiagnosticCategory.Error)
    .map((d) => {
      const line = d.file ? d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1 : 0;
      return `L${line} TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`;
    });
}

let mismatches = 0;
const files = dirs.flatMap((dir) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.mdx')).sort().map((f) => path.join(dir, f)) : [],
);
for (const file of files) {
  const name = path.basename(file);
  const src = fs.readFileSync(file, 'utf8');
  const blocks = [...src.matchAll(/```(\w*)\n([\s\S]*?)\n```/g)].map((m) => ({ lang: m[1], body: m[2], index: m.index! }));
  blocks.forEach((b, i) => {
    if (b.lang !== 'ts') return;
    const diags = diagnose(b.body);
    const next = blocks[i + 1];
    const between = next ? src.slice(b.index, next.index) : '';
    const documented = next?.lang === 'error' && !/\n## /.test(between) ? next.body : null;
    if (diags.length) {
      const firstLine = b.body.split('\n')[0];
      console.log(`${name} [${firstLine.slice(0, 40)}]${documented ? ' (error 表示あり)' : ''}`);
      diags.forEach((d) => console.log(`    ${d.split('\n')[0]}`));
    }
    if (documented) {
      const all = diags.join('\n');
      for (const line of documented.split('\n')) {
        const l = line.trim();
        if (!l || l.startsWith('（') || /[ぁ-んァ-ン一-龥]/.test(l)) continue;
        if (!all.includes(l)) {
          mismatches++;
          console.log(`  ✗ ${name}: 本文のエラーメッセージが実際と違います: "${l}"`);
        }
      }
    }
  });
}
console.log(`\nエラーメッセージの不一致: ${mismatches}件`);
process.exit(mismatches ? 1 : 0);
