import type { ComponentType } from 'react';

/** ファイル名 → コード。最初のキーがエントリー（実行を始めるファイル）になる */
export type Files = Record<string, string>;

/**
 * 練習問題の種類（仕様書 3.3）
 * - output:   指定どおりに console.log する → 出力を期待値と比較
 * - function: 指定の関数を完成させる     → 複数のテストケースを実行して比較
 * - type:     型注釈や型定義を書き足す   → 型エラー0件かつ、指定の型になっているか
 * - fix:      型エラーのあるコードを直す → 型エラー0件かつ出力が正しいか
 */
export type ExerciseKind = 'output' | 'function' | 'type' | 'fix';

export type TestCase = {
  /** 学習者のコードと同じスコープで評価される式（JavaScript として書く） */
  expr: string;
  /** 期待値を表す式。結果は表示用の文字列に変換して比較する */
  expected?: string;
  /** 例外が投げられることを期待する場合、メッセージに含まれるべき文字列 */
  throws?: string;
};

export type Exercise = {
  id: string;
  title: string;
  kind: ExerciseKind;
  /** 難しい問題には「（発展）」を付ける */
  advanced?: boolean;
  /** 問題文。空行で段落、`code` でインラインコード */
  prompt: string;
  initial: string | Files;
  solution: string | Files;
  /** 出力一致・型エラー修正で比較する出力 */
  expectedOutput?: string;
  /** 関数実装で使うテストケース */
  tests?: TestCase[];
  /**
   * 型を書く問題で使う型テスト。学習者のコードの末尾に足して型チェックする。
   * `__expectType<__Equal<A, B>>();` の形で書く。
   */
  typeTests?: string;
  /** 「ごまかし」の禁止（仕様書 3.3） */
  forbid?: { any?: boolean; assertion?: boolean };
  hints: string[];
  /** 初期コードのままで正解になる問題（「この教材の使い方」の章の練習用）。検証スクリプトが参照する */
  initialPasses?: boolean;
};

export type ChapterStatus = 'todo' | 'learning' | 'done';

export type ChapterMeta = {
  /** URL に使う ID（例: ch07） */
  id: string;
  edition: EditionId;
  number: number;
  title: string;
  /** この章でできるようになること（1〜2文） */
  goal: string;
  load?: () => Promise<{ default: ComponentType }>;
  exercises: Exercise[];
};

export type EditionId = 'ts' | 'extra';

export type Part = { title: string; chapters: ChapterMeta[] };

export type Edition = { id: EditionId; title: string; description: string; parts: Part[] };

export function normalizeFiles(code: string | Files): Files {
  return typeof code === 'string' ? { 'main.ts': code } : code;
}
