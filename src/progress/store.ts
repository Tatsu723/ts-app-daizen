/**
 * 進捗の保存（仕様書 3.4）。まずはこのブラウザの localStorage に保存し、
 * Google でログインしているときは sync.ts がアカウント（Hono + D1）にも送って、ほかの端末と合わせる。
 */
import { useSyncExternalStore } from 'react';
import type { ChapterMeta, ChapterStatus, Files } from '../content/types';

const KEY = 'ts-daizen:progress:v1';
const CODE_PREFIX = 'ts-daizen:code:v1:';
const CODE_KEY = (exerciseId: string) => `${CODE_PREFIX}${exerciseId}`;
/** 問題ごとのコードを最後に書き換えた時刻（端末どうしで新しいほうを残すために使う） */
const CODE_TIME_KEY = 'ts-daizen:code-time:v1';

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
/** 進捗かコードが変わったときに呼ぶ（アカウントへの保存に使う） */
const changeListeners = new Set<() => void>();
const notifyChange = () => changeListeners.forEach((l) => l());

function update(fn: (s: ProgressState) => ProgressState) {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 容量オーバーなどは無視する（進捗が保存されないだけ）
  }
  listeners.forEach((l) => l());
  notifyChange();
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
      .filter((k) => k.startsWith('ts-daizen:progress') || k.startsWith('ts-daizen:code'))
      .forEach((k) => localStorage.removeItem(k));
    update(() => empty);
  },
};

/* ---------- アカウントとの同期（sync.ts）のための道具 ---------- */

export type SavedCode = { files: Files; t: number };
export type Snapshot = { progress: ProgressState; codes: Record<string, SavedCode> };

export const progressSync = {
  /** 今の進捗と、保存されているすべてのコード */
  snapshot(): Snapshot {
    const times = loadCodeTimes();
    const codes: Record<string, SavedCode> = {};
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(CODE_PREFIX)) continue;
      const id = key.slice(CODE_PREFIX.length);
      const files = codeStore.load(id);
      if (files) codes[id] = { files, t: times[id] ?? 0 };
    }
    return { progress: state, codes };
  },
  /** 合わせた結果で置き換える（置き換えたことはアカウントへの保存のきっかけにしない） */
  replace(next: Snapshot) {
    state = { ...empty, ...next.progress };
    const times: Record<string, number> = {};
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      for (const [id, code] of Object.entries(next.codes)) {
        localStorage.setItem(CODE_KEY(id), JSON.stringify(code.files));
        times[id] = code.t;
      }
      localStorage.setItem(CODE_TIME_KEY, JSON.stringify(times));
    } catch {
      // 保存できなくても学習は続けられる
    }
    listeners.forEach((l) => l());
  },
  /** このブラウザの進捗とコードを消す（ログアウトしたとき） */
  clearLocal() {
    progress.reset();
  },
  onChange(cb: () => void) {
    changeListeners.add(cb);
    return () => {
      changeListeners.delete(cb);
    };
  },
};

function loadCodeTimes(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(CODE_TIME_KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function touchCodeTime(exerciseId: string, remove = false) {
  const times = loadCodeTimes();
  if (remove) delete times[exerciseId];
  else times[exerciseId] = Date.now();
  try {
    localStorage.setItem(CODE_TIME_KEY, JSON.stringify(times));
  } catch {
    // 無視してよい
  }
}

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
      touchCodeTime(exerciseId);
    } catch {
      // 保存できなくても学習は続けられる
    }
    notifyChange();
  },
  clear(exerciseId: string) {
    localStorage.removeItem(CODE_KEY(exerciseId));
    touchCodeTime(exerciseId, true);
    notifyChange();
  },
};
