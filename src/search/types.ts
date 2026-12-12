/** 検索索引の 1 節ぶん。scripts/search-index.ts（ビルド時）と画面側の両方で使う */
export type SearchSection = {
  /** 見出しの文字（h2 / h3）。章の冒頭（最初の見出しより前）は null */
  heading: string | null;
  /** h3 のときは親の h2 */
  parent: string | null;
  level: 2 | 3 | null;
  text: string;
};
export type SearchDoc = { edition: 'ts' | 'extra'; id: string; sections: SearchSection[] };
