import type { Exercise } from '../../types';

const exercises: Exercise[] = [
  {
    id: 'ch07-1',
    title: '2倍にする関数',
    kind: 'function',
    prompt: `数値を受け取り、その2倍を返す関数 \`double\` を完成させましょう。

例：\`double(4)\` は \`8\` を返す`,
    initial: `function double(n: number): number {
  return 0; // ここを書き換えよう
}

console.log(double(4));
`,
    solution: `function double(n: number): number {
  return n * 2;
}

console.log(double(4));
`,
    tests: [
      { expr: 'double(4)', expected: '8' },
      { expr: 'double(0)', expected: '0' },
      { expr: 'double(-3)', expected: '-6' },
      { expr: 'double(1.5)', expected: '3' },
    ],
    hints: ['引数 `n` を使って計算し、`return` で返します。', '`return n * 2;`'],
  },
  {
    id: 'ch07-2',
    title: '平均値を返す関数',
    kind: 'function',
    prompt: `数値の配列を受け取り、その平均値を返す関数 \`average\` を完成させましょう。
配列には少なくとも1つの要素が入っているものとします。

例：\`average([1, 2, 3])\` は \`2\` を返す`,
    initial: `function average(numbers: number[]): number {
  // ここに処理を書こう
  return 0;
}

console.log(average([72, 95, 88, 64, 91]));
`,
    solution: `function average(numbers: number[]): number {
  let total: number = 0;
  for (const n of numbers) {
    total += n;
  }
  return total / numbers.length;
}

console.log(average([72, 95, 88, 64, 91]));
`,
    tests: [
      { expr: 'average([1, 2, 3])', expected: '2' },
      { expr: 'average([10])', expected: '10' },
      { expr: 'average([72, 95, 88, 64, 91])', expected: '82' },
      { expr: 'average([1, 2])', expected: '1.5' },
    ],
    hints: ['まず合計を求め、要素の数 `numbers.length` で割ります。', '合計は本文の `sum` 関数と同じ方法で求められます。'],
  },
  {
    id: 'ch07-3',
    title: '成人かどうかを判定する',
    kind: 'function',
    prompt: `年齢を受け取り、18歳以上なら \`true\`、そうでなければ \`false\` を返す関数 \`isAdult\` を書きましょう。
戻り値の型も自分で書きます。`,
    initial: `function isAdult(age: number) {
  // ここに処理を書こう
}

console.log(isAdult(20));
console.log(isAdult(15));
`,
    solution: `function isAdult(age: number): boolean {
  return age >= 18;
}

console.log(isAdult(20));
console.log(isAdult(15));
`,
    tests: [
      { expr: 'isAdult(20)', expected: 'true' },
      { expr: 'isAdult(18)', expected: 'true' },
      { expr: 'isAdult(17)', expected: 'false' },
      { expr: 'isAdult(0)', expected: 'false' },
    ],
    typeTests: `__expectType<__Equal<ReturnType<typeof isAdult>, boolean>>();`,
    hints: [
      '戻り値の型は `): boolean` と書きます。',
      '`age >= 18` という比較そのものが `true` か `false` になるので、if 文を使わずに `return age >= 18;` と書けます。',
    ],
  },
  {
    id: 'ch07-5',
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
    id: 'ch07-4',
    title: '基準点以上の人数を数える',
    kind: 'function',
    advanced: true,
    prompt: `点数の配列 \`scores\` と基準点 \`line\` を受け取り、基準点**以上**の点数がいくつあるかを返す関数 \`countAbove\` を書きましょう。

例：\`countAbove([50, 70, 90], 70)\` は \`2\` を返す`,
    initial: `// ここに関数 countAbove を書こう

`,
    solution: `function countAbove(scores: number[], line: number): number {
  let count: number = 0;
  for (const score of scores) {
    if (score >= line) {
      count++;
    }
  }
  return count;
}
`,
    tests: [
      { expr: 'countAbove([50, 70, 90], 70)', expected: '2' },
      { expr: 'countAbove([50, 70, 90], 100)', expected: '0' },
      { expr: 'countAbove([], 60)', expected: '0' },
      { expr: 'countAbove([60, 60, 59], 60)', expected: '2' },
    ],
    hints: [
      '`function countAbove(scores: number[], line: number): number { ... }` の形で宣言します。',
      '数える用の変数を `0` で用意して、条件に合うたびに `count++` します。',
    ],
  },
];

export default exercises;
