import type { Exercise } from '../../types';

const exercises: Exercise[] = [
  {
    id: 'ch08-1',
    title: 'アロー関数で書く',
    kind: 'function',
    prompt: `数値を受け取り、その2乗を返す関数 \`square\` を、**アロー関数**で書きましょう。

例：\`square(3)\` は \`9\` を返す`,
    initial: `// アロー関数で書こう
const square =

console.log(square(3));
`,
    solution: `const square = (n: number): number => n * n;

console.log(square(3));
`,
    tests: [
      { expr: 'square(3)', expected: '9' },
      { expr: 'square(0)', expected: '0' },
      { expr: 'square(-4)', expected: '16' },
    ],
    hints: ['`const 名前 = (引数: 型): 戻り値の型 => 式;` の形で書きます。', '`const square = (n: number): number => n * n;`'],
  },
  {
    id: 'ch08-2',
    title: '関数を2回適用する',
    kind: 'function',
    prompt: `「数値を受け取って数値を返す関数」\`f\` と数値 \`x\` を受け取り、\`x\` に \`f\` を**2回**適用した結果を返す関数 \`applyTwice\` を完成させましょう。

例：\`applyTwice((n) => n + 3, 10)\` は \`(10 + 3) + 3\` で \`16\` を返す`,
    initial: `function applyTwice(f, x: number): number {
  return 0; // ここを書き換えよう
}

console.log(applyTwice((n) => n + 3, 10));
`,
    solution: `function applyTwice(f: (n: number) => number, x: number): number {
  return f(f(x));
}

console.log(applyTwice((n) => n + 3, 10));
`,
    tests: [
      { expr: 'applyTwice((n) => n + 3, 10)', expected: '16' },
      { expr: 'applyTwice((n) => n * 2, 5)', expected: '20' },
      { expr: 'applyTwice((n) => n - 1, 0)', expected: '-2' },
    ],
    hints: [
      '引数 `f` に型注釈がないため、型エラー（暗黙の any）になっています。関数の型は `(n: number) => number` と書きます。',
      '1回適用した結果 `f(x)` に、もう一度 `f` を適用します。',
      '`return f(f(x));`',
    ],
  },
  {
    id: 'ch08-3',
    title: 'あいさつ文を作る（デフォルト引数）',
    kind: 'function',
    prompt: `名前とあいさつの言葉を受け取り、\`"あいさつ、名前さん"\` という文字列を返す関数 \`greet\` を書きましょう。
あいさつの言葉が省略されたときは \`"こんにちは"\` を使います。

例：
- \`greet("佐藤")\` は \`"こんにちは、佐藤さん"\` を返す
- \`greet("佐藤", "おはよう")\` は \`"おはよう、佐藤さん"\` を返す`,
    initial: `function greet(name: string, greeting: string): string {
  return \`\${greeting}、\${name}さん\`;
}

console.log(greet("佐藤"));
console.log(greet("佐藤", "おはよう"));
`,
    solution: `function greet(name: string, greeting: string = "こんにちは"): string {
  return \`\${greeting}、\${name}さん\`;
}

console.log(greet("佐藤"));
console.log(greet("佐藤", "おはよう"));
`,
    tests: [
      { expr: 'greet("佐藤")', expected: '"こんにちは、佐藤さん"' },
      { expr: 'greet("佐藤", "おはよう")', expected: '"おはよう、佐藤さん"' },
      { expr: 'greet("鈴木", "こんばんは")', expected: '"こんばんは、鈴木さん"' },
    ],
    hints: ['引数に `= 値` を付けると、デフォルト引数になります。', '`greeting: string = "こんにちは"`'],
  },
  {
    id: 'ch08-4',
    title: 'カウンターを作る関数',
    kind: 'function',
    advanced: true,
    prompt: `呼び出すたびに 1, 2, 3, ... と1ずつ大きい数を返す関数を作って返す関数 \`makeCounter\` を書きましょう。
\`makeCounter\` を呼ぶたびに、新しいカウンターが作られます（それぞれ 1 から数え始めます）。

\`\`\`ts
const counter = makeCounter();
counter(); // 1
counter(); // 2
counter(); // 3
\`\`\``,
    initial: `function makeCounter(): () => number {
  // ここに処理を書こう
}

const counter = makeCounter();
console.log(counter());
console.log(counter());
`,
    solution: `function makeCounter(): () => number {
  let count: number = 0;
  return () => {
    count++;
    return count;
  };
}

const counter = makeCounter();
console.log(counter());
console.log(counter());
`,
    tests: [
      { expr: '(() => { const c = makeCounter(); return c(); })()', expected: '1' },
      { expr: '(() => { const c = makeCounter(); c(); c(); return c(); })()', expected: '3' },
      { expr: '(() => { const a = makeCounter(); const b = makeCounter(); a(); a(); return b(); })()', expected: '1' },
    ],
    hints: [
      '戻り値の型 `() => number` は「引数なしで数値を返す関数」です。',
      '`makeCounter` の中で `let count = 0;` を用意し、`count` を1増やして返すアロー関数を `return` します。',
      '内側の関数は、外側の変数 `count` を覚え続けます（スコープの性質です）。',
    ],
  },
];

export default exercises;
