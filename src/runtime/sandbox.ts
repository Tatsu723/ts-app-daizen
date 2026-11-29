import { formatArgs } from './format';
import { isMockUrl, mockFetch } from './mockApi';

export type LogLevel = 'log' | 'info' | 'warn' | 'error';
export type LogLine = { level: LogLevel; text: string };

/**
 * 学習者のコードに渡す console / タイマー / fetch を作る。
 * タイマーや通信の「残り件数」を数えておき、すべて終わったら実行完了とみなす。
 * Web Worker（ブラウザ）と検証スクリプト（Node.js）の両方から使う。
 */
export function createSandbox(emit: (line: LogLine) => void, onUncaught: (err: unknown) => void) {
  const realSetTimeout = globalThis.setTimeout.bind(globalThis);
  const realClearTimeout = globalThis.clearTimeout.bind(globalThis);
  const realSetInterval = globalThis.setInterval.bind(globalThis);
  const realClearInterval = globalThis.clearInterval.bind(globalThis);
  const realFetch = globalThis.fetch?.bind(globalThis);

  let pending = 0;
  const timeouts = new Set<unknown>();
  const intervals = new Set<unknown>();

  const wait = (ms: number) => new Promise<void>((resolve) => realSetTimeout(resolve, ms));

  const guard =
    (fn: (...args: unknown[]) => unknown) =>
    (...args: unknown[]) => {
      try {
        const r = fn(...args);
        if (r instanceof Promise) r.catch(onUncaught);
      } catch (err) {
        onUncaught(err);
      }
    };

  const log =
    (level: LogLevel) =>
    (...args: unknown[]) =>
      emit({ level, text: formatArgs(args) });

  const sandboxConsole = {
    log: log('log'),
    info: log('info'),
    warn: log('warn'),
    error: log('error'),
    debug: log('log'),
    table: log('log'),
  };

  function setTimeout(fn: (...a: unknown[]) => unknown, ms = 0, ...args: unknown[]) {
    pending++;
    const id: unknown = realSetTimeout(() => {
      timeouts.delete(id);
      pending--;
      guard(fn)(...args);
    }, ms);
    timeouts.add(id);
    return id;
  }
  function clearTimeout(id: unknown) {
    if (timeouts.delete(id)) {
      pending--;
      realClearTimeout(id as number);
    }
  }
  function setInterval(fn: (...a: unknown[]) => unknown, ms = 0, ...args: unknown[]) {
    pending++;
    const id: unknown = realSetInterval(() => guard(fn)(...args), ms);
    intervals.add(id);
    return id;
  }
  function clearInterval(id: unknown) {
    if (intervals.delete(id)) {
      pending--;
      realClearInterval(id as number);
    }
  }

  function fetch(input: Parameters<typeof globalThis.fetch>[0], init?: RequestInit): Promise<Response> {
    pending++;
    const p = isMockUrl(input)
      ? mockFetch(input, wait)
      : realFetch
        ? realFetch(input, init)
        : Promise.reject(new TypeError('fetch is not available'));
    return p.finally(() => {
      pending--;
    });
  }

  /** タイマー・通信・Promise の連鎖が落ち着くまで待つ */
  async function waitIdle() {
    let idleTicks = 0;
    while (idleTicks < 3) {
      await wait(pending > 0 ? 5 : 0);
      idleTicks = pending === 0 ? idleTicks + 1 : 0;
    }
  }

  function dispose() {
    timeouts.forEach((id) => realClearTimeout(id as number));
    intervals.forEach((id) => realClearInterval(id as number));
  }

  return {
    globals: { console: sandboxConsole, setTimeout, clearTimeout, setInterval, clearInterval, fetch },
    waitIdle,
    dispose,
  };
}

export function describeError(err: unknown): string {
  if (err instanceof Error) return `${err.name}: ${err.message}`;
  return `Uncaught ${formatArgs([err])}`;
}
