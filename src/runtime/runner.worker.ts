/// <reference lib="webworker" />
/**
 * 学習者のコードを実行する Web Worker。
 * 実行のたびに新しい Worker を作り、終わったら（または時間切れなら）捨てる。
 * 無限ループはメインスレッド側のタイムアウトで terminate() して止める。
 */
import { createSandbox, describeError } from './sandbox';
import { testsAppendix, type RunRequest, type WorkerMessage } from './protocol';
import { runTests } from './testRunner';

const post = (m: WorkerMessage) => self.postMessage(m);

self.onmessage = async (e: MessageEvent<RunRequest>) => {
  const { js, entry, tests } = e.data;
  const reportError = (err: unknown) => post({ type: 'error', message: describeError(err) });
  const sandbox = createSandbox((line) => post({ type: 'log', line }), reportError);
  Object.assign(globalThis, sandbox.globals);
  self.addEventListener('unhandledrejection', (ev) => {
    ev.preventDefault();
    reportError(ev.reason);
  });

  let results: Awaited<ReturnType<typeof runTests>> = [];
  try {
    const urls = buildModuleUrls(js, entry, testsAppendix(tests, 'esm'));
    const mod = await import(/* @vite-ignore */ urls[entry]);
    await sandbox.waitIdle();
    if (tests?.length) {
      results = await runTests(tests, mod.__tests__ ?? [], mod.__expected__ ?? []);
      await sandbox.waitIdle();
    }
  } catch (err) {
    reportError(err);
  }
  post({ type: 'done', tests: results });
};

/**
 * 各ファイルを Blob URL のモジュールにする。
 * `import { add } from "./math"` のような相対 import は、対応する Blob URL に書き換える。
 */
function buildModuleUrls(js: Record<string, string>, entry: string, appendix: string): Record<string, string> {
  const urls: Record<string, string> = {};
  const visiting = new Set<string>();

  const resolve = (spec: string): string | undefined => {
    const base = spec.replace(/^\.\//, '').replace(/\.(js|ts|mjs)$/, '');
    return Object.keys(js).find((name) => name.replace(/\.ts$/, '') === base);
  };

  const build = (name: string): string => {
    if (urls[name]) return urls[name];
    if (visiting.has(name)) throw new Error(`循環 import には対応していません: ${name}`);
    visiting.add(name);
    let code = js[name].replace(
      /(\bfrom\s*|\bimport\s*\(?\s*)(["'])(\.\/[^"']+)\2/g,
      (_whole, head: string, q: string, spec: string) => {
        const target = resolve(spec);
        if (!target) throw new Error(`モジュール "${spec}" が見つかりません`);
        return `${head}${q}${build(target)}${q}`;
      },
    );
    if (name === entry) code += appendix;
    urls[name] = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    return urls[name];
  };

  build(entry);
  return urls;
}
