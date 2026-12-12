import { useEffect, useRef, useState } from 'react';

/** クリップボードに文字を書き込む（使えない環境では textarea を使う古い方法に切り替える） */
async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/**
 * コードの右上に置くコピーボタン。押すと「コピーしました」に変わる。
 * getText は押した時点の内容を返す（エディタで書き換えた内容もそのままコピーできる）
 */
export function CopyButton({ getText, className = '' }: { getText: () => string; className?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'error'>('idle');
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    const ok = await writeClipboard(getText());
    setState(ok ? 'done' : 'error');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 1800);
  }

  const label = state === 'done' ? 'コピーしました' : state === 'error' ? 'コピーできませんでした' : 'コピー';
  return (
    <button type="button" className={`copy-button ${state} ${className}`} onClick={copy} aria-label={state === 'idle' ? 'コードをコピー' : label}>
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
        {state === 'done' ? (
          <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path
            d="M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM16 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span aria-live="polite">{label}</span>
    </button>
  );
}

/**
 * コマンドの例（$ から始まる行）があるときは、コマンドだけをコピーする。
 * 「$ 」と、その下の実行結果の行は貼り付けても動かないので取り除く
 */
export function copyableShell(text: string) {
  const lines = text.split('\n');
  const commands = lines.filter((l) => /^\s*\$ /.test(l)).map((l) => l.replace(/^\s*\$ /, ''));
  return commands.length ? commands.join('\n') : text;
}
