/**
 * ライト / ダークモードの切り替え。
 * 選んだテーマは localStorage に保存し、未選択ならOSの設定に従う。
 * 読み込み直後のちらつきを防ぐため、最初の適用は index.html のインラインスクリプトで行う。
 */
import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const KEY = 'ts-daizen:theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');

function saved(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

let theme: Theme = saved() ?? (media.matches ? 'dark' : 'light');
const listeners = new Set<() => void>();

function apply(next: Theme) {
  theme = next;
  document.documentElement.dataset.theme = next;
  listeners.forEach((l) => l());
}

apply(theme);

// 自分で選んでいないあいだは、OSの設定の変更に追従する
media.addEventListener('change', (e) => {
  if (!saved()) apply(e.matches ? 'dark' : 'light');
});

export function setTheme(next: Theme) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // 保存できなくても、このページでは切り替える
  }
  apply(next);
}

export function toggleTheme() {
  setTheme(theme === 'dark' ? 'light' : 'dark');
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => theme,
  );
}
