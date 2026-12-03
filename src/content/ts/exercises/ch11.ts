import type { Exercise } from '../../types';

const exercises: Exercise[] = [
  {
    id: 'ch11-1',
    title: '数値でも文字列でも受け取れる関数',
    kind: 'function',
    prompt: `ID を受け取って表示用の文字列を返す関数 \`formatId\` を完成させましょう。

- 数値のときは、先頭に \`#\` を付ける（\`formatId(42)\` → \`"#42"\`）
- 文字列のときは、大文字にする（\`formatId("ab-1")\` → \`"AB-1"\`）

文字列を大文字にするには \`文字列.toUpperCase()\` を使います。`,
    initial: `function formatId(id: string | number): string {
  return id.toUpperCase();
}

console.log(formatId(42));
console.log(formatId("ab-1"));
`,
    solution: `function formatId(id: string | number): string {
  if (typeof id === "number") {
    return \`#\${id}\`;
  }
  return id.toUpperCase();
}

console.log(formatId(42));
console.log(formatId("ab-1"));
`,
    tests: [
      { expr: 'formatId(42)', expected: '"#42"' },
      { expr: 'formatId("ab-1")', expected: '"AB-1"' },
      { expr: 'formatId(0)', expected: '"#0"' },
      { expr: 'formatId("XYZ")', expected: '"XYZ"' },
    ],
    hints: ['`typeof id === "number"` で、数値の場合を先に処理しましょう。', '数値の場合に `return` したあとは、`id` は `string` に絞り込まれます。'],
  },
  {
    id: 'ch11-2',
    title: '方向をリテラル型で表す',
    kind: 'type',
    prompt: `型 \`Direction\` が \`string\` になっているため、\`"forward"\` のような間違った値も受け付けてしまいます。
\`Direction\` を \`"up"\`・\`"down"\`・\`"left"\`・\`"right"\` の4つだけを表す型に直しましょう。

直したあと、間違っている呼び出しを1行消すと、次のように出力されます。

\`\`\`
up に動きます
left に動きます
\`\`\``,
    initial: `type Direction = string;

function move(dir: Direction): void {
  console.log(\`\${dir} に動きます\`);
}

move("up");
move("left");
move("forward");
`,
    solution: `type Direction = "up" | "down" | "left" | "right";

function move(dir: Direction): void {
  console.log(\`\${dir} に動きます\`);
}

move("up");
move("left");
`,
    typeTests: `__expectType<__Equal<Direction, "up" | "down" | "left" | "right">>();`,
    expectedOutput: 'up に動きます\nleft に動きます',
    hints: ['リテラル型を `|` でつなぎます。', '`type Direction = "up" | "down" | "left" | "right";` に直すと、`move("forward")` が型エラーになります。その行を消しましょう。'],
  },
  {
    id: 'ch11-3',
    title: '値の種類を説明する',
    kind: 'function',
    prompt: `文字列・数値・真偽値のどれかを受け取り、その説明を返す関数 \`describe\` を書きましょう。

- 文字列のとき：\`"文字列（N文字）"\`（N は文字数。\`文字列.length\` で求められます）
- 数値のとき：\`"数値（2倍すると M）"\`（M は2倍した値）
- 真偽値のとき：\`"真偽値（はい）"\` または \`"真偽値（いいえ）"\`（\`true\` なら「はい」）`,
    initial: `function describe(value: string | number | boolean): string {
  // ここに処理を書こう
  return "";
}

console.log(describe("hello"));
console.log(describe(21));
console.log(describe(true));
`,
    solution: `function describe(value: string | number | boolean): string {
  if (typeof value === "string") {
    return \`文字列（\${value.length}文字）\`;
  }
  if (typeof value === "number") {
    return \`数値（2倍すると \${value * 2}）\`;
  }
  if (value) {
    return "真偽値（はい）";
  }
  return "真偽値（いいえ）";
}

console.log(describe("hello"));
console.log(describe(21));
console.log(describe(true));
`,
    tests: [
      { expr: 'describe("hello")', expected: '"文字列（5文字）"' },
      { expr: 'describe("")', expected: '"文字列（0文字）"' },
      { expr: 'describe(21)', expected: '"数値（2倍すると 42）"' },
      { expr: 'describe(true)', expected: '"真偽値（はい）"' },
      { expr: 'describe(false)', expected: '"真偽値（いいえ）"' },
    ],
    hints: [
      '`typeof value === "string"`、`typeof value === "number"` の順に調べます。',
      '両方に当てはまらなければ、残りは `boolean` です。if 文で `true` か `false` かを調べましょう。',
    ],
  },
];

export default exercises;
