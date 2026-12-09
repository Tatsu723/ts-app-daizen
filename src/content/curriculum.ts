import type { ComponentType } from 'react';
import type { ChapterMeta, Edition, EditionId, Part } from './types';
import { exercisesByChapter } from './ts/exercises';

const mdxModules = import.meta.glob<{ default: ComponentType }>('./ts/chapters/*.mdx');
const extraMdxModules = import.meta.glob<{ default: ComponentType }>('./extra/chapters/*.mdx');

type Row = [number: number, title: string, goal: string];

function tsPart(title: string, rows: Row[]): Part {
  return {
    title,
    chapters: rows.map(([number, chTitle, goal]) => {
      const id = `ch${String(number).padStart(2, '0')}`;
      return {
        id,
        edition: 'ts',
        number,
        title: chTitle,
        goal,
        load: mdxModules[`./ts/chapters/${id}.mdx`],
        exercises: exercisesByChapter[id] ?? [],
      } satisfies ChapterMeta;
    }),
  };
}

function extraPart(title: string, rows: [number, string, string][]): Part {
  return {
    title,
    chapters: rows.map(([number, chTitle, goal]) => {
      const id = `x${String(number).padStart(2, '0')}`;
      return {
        id,
        edition: 'extra',
        number,
        title: chTitle,
        goal,
        load: extraMdxModules[`./extra/chapters/${id}.mdx`],
        exercises: [],
      } satisfies ChapterMeta;
    }),
  };
}

export const editions: Edition[] = [
  {
    id: 'ts',
    title: 'TypeScript編',
    description: 'ブラウザだけで完結。環境構築なしで、型を書きながら言語そのものを学びます。',
    parts: [
      tsPart('第0部 はじめに', [
        [0, 'プログラミングとTypeScript', 'プログラムとは何か、そしてTypeScriptで学ぶ理由を説明できるようになります。'],
        [1, 'この教材の使い方', 'エディタでコードを実行・提出でき、エラーメッセージを落ち着いて読めるようになります。'],
      ]),
      tsPart('第1部 基本の文法', [
        [2, 'はじめてのプログラム', 'console.log で文字を出力し、コメントでコードに説明を書けるようになります。'],
        [3, '値と演算', '数値・文字列・真偽値を使って計算し、結果を読みやすく出力できるようになります。'],
        [4, '変数と型', 'const と let で値に名前を付け、型注釈と型推論を使い分けられるようになります。'],
        [5, '制御構文', '条件分岐と繰り返しで、状況に応じて動きが変わるプログラムを書けるようになります。'],
        [6, '配列', '複数の値を配列にまとめ、ループで1つずつ処理できるようになります。'],
        [7, '関数', '処理に名前を付けて関数にまとめ、引数と戻り値に型を付け、スコープを理解できるようになります。'],
        [8, 'オブジェクト', '関連するデータをオブジェクトにまとめ、プロパティとメソッドを使い分けられるようになります。'],
        [9, '型エイリアス', 'type で型に名前を付け、オブジェクト型・配列型・関数型を書き、| と & で型を組み合わせられるようになります。'],
      ]),
      tsPart('第2部 データを型で表す', [
        [10, '型の絞り込み', 'typeof や値の比較でユニオン型を絞り込み、型ごとに安全に使い分けられるようになります。'],
        [11, 'null と undefined', '「値がないかもしれない」ことを型で表し、?. と ?? で安全に扱えるようになります。'],
        [12, '配列メソッドとコールバック', 'map / filter / find / reduce で、配列の処理を短く読みやすく書けるようになります。'],
        [13, 'ジェネリクス入門', 'Array<T> のような型の読み方がわかり、どんな型にも使える関数を書けるようになります。'],
        [14, '値と参照', 'コピーと共有の違いを理解し、元のデータを壊さずに更新できるようになります。'],
        [15, '判別可能なユニオン', 'タグ付きのユニオン型で状態を表し、場合分けの漏れを型で防げるようになります。'],
        [16, 'interface とクラス', 'interface で約束を決め、それを満たすクラスを書けるようになります。'],
        [17, '型の抜け穴と道具', 'any や as の危険を知り、unknown と Utility Types で安全に型を付けられるようになります。'],
        [18, '演習：コンソール版ToDo管理', 'これまでの知識を組み合わせて、小さなアプリを段階的に作れるようになります。'],
      ]),
      tsPart('第3部 実用的なプログラムへ', [
        [19, 'エラー処理', '例外を投げて受け止め、失敗の可能性を型で表現できるようになります。'],
        [20, '組み込みオブジェクト', 'Map / Set / Date / JSON を使い、よくある処理を短く書けるようになります。'],
        [21, 'モジュール', 'import / export でコードを複数のファイルに分けられるようになります。'],
        [22, '非同期処理', 'Promise と async / await を理解し、fetch で取得したデータに型を付けられるようになります。'],
      ]),
    ],
  },
  {
    id: 'extra',
    title: '周辺知識編',
    description: 'コマンド・Git・デザイン・Webアプリ・DB・ネイティブアプリ・AIの活用まで。',
    parts: [
      extraPart('開発の土台', [
        [1, 'コマンドライン', 'ターミナル、Node.js と npm、tsc / tsconfig.json'],
        [2, 'Git / GitHub', 'コミット、ブランチ、マージ、プルリクエスト'],
        [3, '開発ツール', 'VS Code、ESLint + Prettier、Vitest'],
      ]),
      extraPart('Webの基礎', [
        [4, 'HTML / CSS', '文書構造、ボックスモデル、Flexbox / Grid'],
        [5, 'ブラウザとDOM', 'DOM操作、イベント、開発者ツール'],
        [6, 'Webの仕組み', 'HTTP、URL、ステータスコード、REST API'],
      ]),
      extraPart('デザイン', [
        [7, 'UI/UXデザイン', 'レイアウト、配色、タイポグラフィ、アクセシビリティ'],
        [8, 'Figma', 'ワイヤーフレーム、プロトタイプ、デザインからの実装'],
      ]),
      extraPart('Webアプリ', [
        [9, 'フロントエンド', 'React + Vite、コンポーネント、フック、CSS Modules'],
        [10, 'バックエンド', 'Hono、ルーティング、Zod によるバリデーション'],
        [11, 'フロントとバックをつなぐ', 'Hono RPC で型を共有、Cloudflare Workers へのデプロイ'],
      ]),
      extraPart('データベース', [
        [12, 'データベースの基礎', 'SQLite、テーブル設計、正規化、SQL'],
        [13, 'TypeScriptから使う', 'Drizzle ORM + Cloudflare D1、マイグレーション'],
        [14, '認証', 'セッション、Cookie、OAuth、パスワードの安全な扱い'],
      ]),
      extraPart('公開と運用', [
        [15, 'デプロイ', 'Cloudflare Workers、本番用D1、シークレット管理'],
        [16, 'セキュリティ', 'XSS、CSRF、SQLインジェクション'],
        [17, 'チーム開発', 'Issue運用、コードレビュー、GitHub Actions'],
      ]),
      extraPart('ネイティブアプリ', [
        [18, 'Tauri入門', 'React + Vite の画面をアプリ化する'],
        [19, 'Rust入門（Tauriに必要な範囲）', '所有権と借用、Result、enum、Tauriコマンド'],
        [20, 'Tauriでモバイルへ', 'iOS / Android 向けのビルド'],
      ]),
      extraPart('コンピュータの基礎知識', [
        [21, 'コンピュータの仕組み', 'CPU・メモリ・ストレージ、2進数、文字コード'],
        [22, 'アルゴリズムとデータ構造', '探索とソート、スタック・キュー・ハッシュ表・木'],
        [23, '計算量', 'O記法、処理が遅くなる原因の見つけ方'],
        [24, 'ネットワーク', 'IPアドレス、DNS、TCP/IP、HTTPS'],
        [25, 'OS', 'プロセスとスレッド、ファイルシステム、権限'],
      ]),
      extraPart('AIの活用', [
        [26, 'AIでアプリを作る全体像', '生成AIの得意・不得意、無料ツールで作る流れ（Stitch → AI Studio → Antigravity CLI）'],
        [27, 'Google Stitchで画面を設計する', 'プロンプトから画面デザインを生成、修正の指示、コードやFigmaへの書き出し'],
        [28, 'Google AI Studioで試作する', 'Gemini との対話、Build モードでのアプリ生成、APIキーの取得'],
        [29, 'Antigravity CLIで開発する', 'ローカルでのエージェント開発、指示の出し方、変更のレビューとGitでの管理'],
        [30, '演習：3つのツールでアプリを作る', 'Stitchの設計とAI Studioの試作を手元に持ち込み、Antigravity CLIで完成・公開まで'],
        [31, 'MCPでAIを拡張する', 'MCPの仕組み、Stitch や GitHub などのMCPサーバーをCLIに接続する'],
        [32, 'AIと安全に付き合う', '生成コードの確認、APIキーと個人情報の扱い、無料枠と利用規約'],
      ]),
    ],
  },
];

export const allChapters: ChapterMeta[] = editions.flatMap((e) => e.parts.flatMap((p) => p.chapters));

export function findChapter(edition: string | undefined, id: string | undefined) {
  const list = allChapters.filter((c) => c.edition === (edition as EditionId));
  const index = list.findIndex((c) => c.id === id);
  if (index === -1) return null;
  return { chapter: list[index], prev: list[index - 1] ?? null, next: list[index + 1] ?? null };
}

export function chapterPath(ch: Pick<ChapterMeta, 'edition' | 'id'>) {
  return `/learn/${ch.edition}/${ch.id}`;
}

export function chapterLabel(ch: Pick<ChapterMeta, 'edition' | 'number'>) {
  return ch.edition === 'ts' ? `第${ch.number}章` : `${ch.number}`;
}
