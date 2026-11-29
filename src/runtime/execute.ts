import type { RunRequest, RunResult, WorkerMessage } from './protocol';
import type { LogLine } from './sandbox';
import RunnerWorker from './runner.worker?worker';

export const RUN_TIMEOUT_MS = 3000;

/**
 * 変換済みのコードを新しい Web Worker で実行する。
 * RUN_TIMEOUT_MS を過ぎたら Worker ごと止める（無限ループ対策）。
 */
export function execute(req: RunRequest, onLog?: (line: LogLine) => void): Promise<RunResult> {
  return new Promise((resolve) => {
    const worker = new RunnerWorker();
    const result: RunResult = { logs: [], tests: [], errors: [], timedOut: false };
    const finish = () => {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(() => {
      result.timedOut = true;
      result.errors.push(`${RUN_TIMEOUT_MS / 1000}秒以内に終わらなかったため、実行を止めました（無限ループの可能性があります）`);
      finish();
    }, RUN_TIMEOUT_MS);

    worker.onmessage = (e: MessageEvent<WorkerMessage>) => {
      const m = e.data;
      if (m.type === 'log') {
        result.logs.push(m.line);
        onLog?.(m.line);
      } else if (m.type === 'error') {
        result.errors.push(m.message);
      } else {
        result.tests = m.tests;
        finish();
      }
    };
    worker.onerror = (e) => {
      e.preventDefault();
      result.errors.push(e.message || 'Worker でエラーが起きました');
      finish();
    };
    worker.postMessage(req);
  });
}
