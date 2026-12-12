import type { SearchDoc } from './types';
import { allChapters } from '../content/curriculum';
import type { ChapterMeta } from '../content/types';

export type SearchHit = {
  chapter: ChapterMeta;
  /** 見出しへのパンくず（例：["条件分岐", "if 文"]）。章そのものに一致したときは空 */
  path: string[];
  /** ページ内で移動先にする見出しの文字 */
  heading: string | null;
  /** 一致した部分の前後を切り出した本文 */
  snippet: string;
  score: number;
};

type Entry = { chapter: ChapterMeta; path: string[]; heading: string | null; text: string; norm: string; headNorm: string };

let entriesPromise: Promise<Entry[]> | null = null;

/** 索引は検索を初めて開いたときに読み込む */
export function loadIndex() {
  entriesPromise ??= import('virtual:search-index').then(({ default: docs }) => toEntries(docs));
  return entriesPromise;
}

function toEntries(docs: SearchDoc[]): Entry[] {
  const entries: Entry[] = [];
  for (const doc of docs) {
    const chapter = allChapters.find((c) => c.edition === doc.edition && c.id === doc.id);
    if (!chapter?.load) continue;
    // 章のタイトルと「できるようになること」も、章の冒頭として検索できるようにする
    const intro = doc.sections.find((s) => s.heading === null)?.text ?? '';
    const head = `${chapter.title} ${chapter.goal} ${intro}`;
    entries.push({ chapter, path: [], heading: null, text: `${chapter.goal} ${intro}`.trim(), norm: normalize(head), headNorm: normalize(chapter.title) });
    for (const s of doc.sections) {
      if (s.heading === null) continue;
      const path = s.parent ? [s.parent, s.heading] : [s.heading];
      entries.push({ chapter, path, heading: s.heading, text: s.text, norm: normalize(`${s.heading} ${s.text}`), headNorm: normalize(s.heading) });
    }
  }
  return entries;
}

/** 全角・半角や大文字・小文字の違いを無視して比べる */
export function normalize(s: string) {
  return s.normalize('NFKC').toLowerCase();
}

export function splitTerms(query: string) {
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean);
}

/** 空白で区切ったすべての語を含む節を探す（AND 検索）。見出しに含まれるものを上に出す */
export function search(entries: Entry[], query: string, limit = 30): SearchHit[] {
  const terms = splitTerms(query);
  if (!terms.length) return [];
  const hits: SearchHit[] = [];
  for (const e of entries) {
    if (!terms.every((t) => e.norm.includes(t))) continue;
    let score = 0;
    for (const t of terms) {
      if (e.headNorm === t) score += 60;
      else if (e.headNorm.includes(t)) score += 30;
      if (e.heading === null && normalize(e.chapter.title).includes(t)) score += 40;
      score += Math.min(countOf(e.norm, t), 10);
    }
    if (e.path.length === 1) score += 2;
    hits.push({ chapter: e.chapter, path: e.path, heading: e.heading, snippet: makeSnippet(e.text, terms), score });
  }
  return hits.sort((a, b) => b.score - a.score || order(a) - order(b)).slice(0, limit);
}

function order(h: SearchHit) {
  return allChapters.indexOf(h.chapter);
}

function countOf(haystack: string, needle: string) {
  let n = 0;
  for (let i = haystack.indexOf(needle); i !== -1; i = haystack.indexOf(needle, i + needle.length)) n++;
  return n;
}

/** 最初に一致した語の前後を切り出す */
function makeSnippet(text: string, terms: string[], before = 24, length = 96) {
  const norm = normalize(text);
  const positions = terms.map((t) => norm.indexOf(t)).filter((i) => i >= 0);
  const at = positions.length ? Math.min(...positions) : 0;
  const start = Math.max(0, at - before);
  const end = Math.min(text.length, start + length);
  return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
}
