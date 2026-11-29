/**
 * 進捗の保存（仕様書 3.4）。初期版はログインなしで localStorage に保存する。
 * 端末間の引き継ぎ（Hono + D1）は今後の検討事項。
 */
import { useSyncExternalStore } from 'react';
import type { ChapterMeta, ChapterStatus, Files } from '../content/types';

const KEY = 'ts-daizen:progress:v1';
const CODE_KEY = (exerciseId: string) => `ts-daizen:code:v1:${exerciseId}`;

export type ProgressState = {
  /** 開いたことのある章 */
  visited: Record<string, true>;
  /** 練習問題のない章を「読み終えた」にしたもの */
  readDone: Record<string, true>;
  solved: Record<string, true>;
  submitted: Record<string, true>;
  hintsSeen: Record<string, number>;
  /** 最後に開いた章の ID（「続きから学ぶ」で使う） */
  lastChapter?: string;
};

const empty: ProgressState = { visited: {}, readDone: {}, solved: {}, submitted: {}, hintsSeen: {} };

function load(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

let state = load();
const listeners = new Set<() => void>();

function update(fn: (s: ProgressState) => ProgressState) {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 容量オーバーなどは無視する（進捗が保存されないだけ）
  }
  listeners.forEach((l) => l());
}

export const progress = {
  visit(chapterId: string) {
    if (state.visited[chapterId] && state.lastChapter === chapterId) return;
    update((s) => ({ ...s, visited: { ...s.visited, [chapterId]: true }, lastChapter: chapterId }));
  },
  markRead(chapterId: string, done: boolean) {
    update((s) => {
      const readDone = { ...s.readDone };
      if (done) readDone[chapterId] = true;
      else delete readDone[chapterId];
      return { ...s, readDone };
    });
  },
  markSubmitted(exerciseId: string, passed: boolean) {
    update((s) => ({
      ...s,
      submitted: { ...s.submitted, [exerciseId]: true },
      solved: passed ? { ...s.solved, [exerciseId]: true } : s.solved,
    }));
  },
  seeHint(exerciseId: string, count: number) {
    if ((state.hintsSeen[exerciseId] ?? 0) >= count) return;
    update((s) => ({ ...s, hintsSeen: { ...s.hintsSeen, [exerciseId]: count } }));
  },
  reset() {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('ts-daizen:'))
      .forEach((k) => localStorage.removeItem(k));
    update(() => empty);
  },
};

export function useProgress(): ProgressState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export function chapterStatus(s: ProgressState, ch: ChapterMeta): ChapterStatus {
  if (ch.exercises.length > 0) {
    if (ch.exercises.every((e) => s.solved[e.id])) return 'done';
  } else if (s.readDone[ch.id]) {
    return 'done';
  }
  const touched = s.visited[ch.id] || ch.exercises.some((e) => s.submitted[e.id]);
  return touched ? 'learning' : 'todo';
}

/** 入力中のコードを問題ごとに自動保存する */
export const codeStore = {
  load(exerciseId: string): Files | null {
    try {
      const raw = localStorage.getItem(CODE_KEY(exerciseId));
      return raw ? (JSON.parse(raw) as Files) : null;
    } catch {
      return null;
    }
  },
  save(exerciseId: string, files: Files) {
    try {
      localStorage.setItem(CODE_KEY(exerciseId), JSON.stringify(files));
    } catch {
      // 保存できなくても学習は続けられる
    }
  },
  clear(exerciseId: string) {
    localStorage.removeItem(CODE_KEY(exerciseId));
  },
};
