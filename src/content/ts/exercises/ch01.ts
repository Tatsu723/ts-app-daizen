import type { Exercise } from '../../types';

const exercises: Exercise[] = [
  {
    id: 'ch01-1',
    title: '実行して提出してみよう',
    kind: 'output',
    initialPasses: true,
    prompt: `用意されたコードをそのまま「▶ 実行」して、出力を確かめましょう。
確かめたら「提出」を押してください。`,
    initial: `console.log("準備OK！");
`,
    solution: `console.log("準備OK！");
`,
    expectedOutput: '準備OK！',
    hints: ['何も書き換えずに「提出」を押すだけで正解です。'],
  },
  {
    id: 'ch01-2',
    title: 'コードを書き換えて提出しよう',
    kind: 'output',
    prompt: `コードを書き換えて、次のように出力されるようにしましょう。

\`\`\`
こんにちは、TypeScript！
\`\`\``,
    initial: `console.log("こんにちは");
`,
    solution: `console.log("こんにちは、TypeScript！");
`,
    expectedOutput: 'こんにちは、TypeScript！',
    hints: [
      '`"` と `"` の間の文字を書き換えます。',
      '「、」や「！」も含めて、1文字も違わないように書きましょう。全角・半角にも注意します。',
    ],
  },
  {
    id: 'ch01-3',
    title: 'エラーメッセージを読んで直そう',
    kind: 'fix',
    prompt: `このコードには型エラーがあります。赤い波線にマウスを乗せてエラーメッセージを読み、直しましょう。
直すと、次のように出力されます。

\`\`\`
1たす2は 3
\`\`\``,
    initial: `consle.log("1たす2は", 1 + 2);
`,
    solution: `console.log("1たす2は", 1 + 2);
`,
    expectedOutput: '1たす2は 3',
    hints: ['エラーメッセージは `Did you mean ...?`（〜のことですか？）と教えてくれています。', '`consle` を `console` に直します。'],
  },
];

export default exercises;
