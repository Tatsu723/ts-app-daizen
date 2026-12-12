import type { Exercise } from '../../types';

const exercises: Exercise[] = [
  {
    id: 'ch22-1',
    title: '指定した時間だけ待つ Promise',
    kind: 'function',
    prompt: `指定したミリ秒だけ待ってから完了する Promise を返す関数 \`wait\` を書きましょう。

\`\`\`ts
await wait(100); // 0.1秒待つ
\`\`\``,
    initial: `function wait(ms: number): Promise<void> {
  // new Promise と setTimeout を使って書こう
}

async function main(): Promise<void> {
  console.log("スタート");
  await wait(300);
  console.log("0.3秒たちました");
}

main();
`,
    solution: `function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(), ms);
  });
}

async function main(): Promise<void> {
  console.log("スタート");
  await wait(300);
  console.log("0.3秒たちました");
}

main();
`,
    tests: [
      { expr: 'wait(10).then(() => "完了")', expected: '"完了"' },
      {
        expr: '(async () => { const start = Date.now(); await wait(100); return Date.now() - start >= 90; })()',
        expected: 'true',
      },
    ],
    hints: ['`return new Promise((resolve) => { ... });` の形で書きます。', '`setTimeout` で `ms` ミリ秒後に `resolve()` を呼びます。'],
  },
  {
    id: 'ch22-2',
    title: 'await の書き忘れを直す',
    kind: 'fix',
    prompt: `API からユーザーを取得して名前を表示するプログラムですが、型エラーがあります。
エラーメッセージを読んで直し、次のように出力されるようにしましょう。

\`\`\`
佐藤 花子
\`\`\``,
    initial: `type User = { id: number; name: string; email: string; age: number };

async function main(): Promise<void> {
  const res = fetch("https://api.example.com/users/1");
  const user: User = res.json();
  console.log(user.name);
}

main();
`,
    solution: `type User = { id: number; name: string; email: string; age: number };

async function main(): Promise<void> {
  const res = await fetch("https://api.example.com/users/1");
  const user: User = await res.json();
  console.log(user.name);
}

main();
`,
    expectedOutput: '佐藤 花子',
    hints: ['`fetch` も `res.json()` も Promise を返します。', '2か所に `await` を付けます。'],
  },
  {
    id: 'ch22-3',
    title: '取得したデータに型を付けて表示する',
    kind: 'output',
    prompt: `API から、ユーザー 1 の ToDo の一覧を取得して表示しましょう。

- URL は \`https://api.example.com/todos?userId=1\`
- 返ってくるデータは \`Todo\` の配列（\`Todo\` 型は用意済み）
- 完了していれば \`[x]\`、していなければ \`[ ]\` を先頭に付ける

\`\`\`
[x] レポートを書く
[ ] 教材の「非同期処理」の章を読む
\`\`\``,
    initial: `type Todo = { id: number; userId: number; title: string; completed: boolean };

async function main(): Promise<void> {
  // ここに処理を書こう
}

main();
`,
    solution: `type Todo = { id: number; userId: number; title: string; completed: boolean };

async function main(): Promise<void> {
  const res = await fetch("https://api.example.com/todos?userId=1");
  const todos: Todo[] = await res.json();
  for (const todo of todos) {
    console.log(\`\${todo.completed ? "[x]" : "[ ]"} \${todo.title}\`);
  }
}

main();
`,
    expectedOutput: '[x] レポートを書く\n[ ] 教材の「非同期処理」の章を読む',
    hints: [
      '`const res = await fetch(URL);` のあと、`const todos: Todo[] = await res.json();` で型を付けます。',
      'for...of で1件ずつ表示します。`todo.completed ? "[x]" : "[ ]"` で印を選べます。',
    ],
  },
  {
    id: 'ch22-4',
    title: '見つからない場合に備える',
    kind: 'function',
    advanced: true,
    prompt: `ユーザーの ID を受け取り、そのユーザーの名前を返す \`async\` 関数 \`fetchUserName\` を書きましょう。

- URL は \`https://api.example.com/users/ID\`
- ユーザーが見つからない（\`res.ok\` が \`false\`）ときは \`"見つかりません"\` を返す

戻り値の型は \`Promise<string>\` です。`,
    initial: `type User = { id: number; name: string; email: string; age: number };

async function fetchUserName(id: number): Promise<string> {
  // ここに処理を書こう
  return "";
}

async function main(): Promise<void> {
  console.log(await fetchUserName(2));
  console.log(await fetchUserName(99));
}

main();
`,
    solution: `type User = { id: number; name: string; email: string; age: number };

async function fetchUserName(id: number): Promise<string> {
  const res = await fetch(\`https://api.example.com/users/\${id}\`);
  if (!res.ok) {
    return "見つかりません";
  }
  const user: User = await res.json();
  return user.name;
}

async function main(): Promise<void> {
  console.log(await fetchUserName(2));
  console.log(await fetchUserName(99));
}

main();
`,
    tests: [
      { expr: 'fetchUserName(1)', expected: '"佐藤 花子"' },
      { expr: 'fetchUserName(2)', expected: '"鈴木 太郎"' },
      { expr: 'fetchUserName(99)', expected: '"見つかりません"' },
    ],
    hints: [
      'URL はテンプレートリテラルで `` `https://api.example.com/users/${id}` `` と作れます。',
      '`if (!res.ok) { return "見つかりません"; }` を、`res.json()` より前に書きます。',
    ],
  },
];

export default exercises;
