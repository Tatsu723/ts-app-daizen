import type { Exercise } from '../../types';

const exercises: Exercise[] = [
  {
    id: 'ch09-1',
    title: '学生データの型を定義する',
    kind: 'type',
    prompt: `学生を表す型 \`Student\` を定義しましょう。\`Student\` は次のプロパティを持ちます。

- \`name\`：名前（文字列）
- \`age\`：年齢（数値）
- \`faculty\`：学部（文字列）

正しく定義できると型エラーがなくなり、次のように出力されます。

\`\`\`
佐藤花子（19歳・工学部）
\`\`\``,
    initial: `type Student = {
  // ここにプロパティの型を書こう
};

const hanako: Student = { name: "佐藤花子", age: 19, faculty: "工学部" };
console.log(\`\${hanako.name}（\${hanako.age}歳・\${hanako.faculty}）\`);
`,
    solution: `type Student = {
  name: string;
  age: number;
  faculty: string;
};

const hanako: Student = { name: "佐藤花子", age: 19, faculty: "工学部" };
console.log(\`\${hanako.name}（\${hanako.age}歳・\${hanako.faculty}）\`);
`,
    typeTests: `__expectType<__Equal<Student, { name: string; age: number; faculty: string }>>();`,
    expectedOutput: '佐藤花子（19歳・工学部）',
    hints: ['`プロパティ名: 型;` を1行ずつ書きます。', '`name: string;` `age: number;` `faculty: string;` の3行です。'],
  },
  {
    id: 'ch09-2',
    title: '平均年齢を求める',
    kind: 'function',
    prompt: `\`Student\` の配列を受け取り、平均年齢を返す関数 \`averageAge\` を完成させましょう。
配列には少なくとも1人が入っているものとします。`,
    initial: `type Student = { name: string; age: number };

const students: Student[] = [
  { name: "佐藤", age: 19 },
  { name: "鈴木", age: 22 },
  { name: "高橋", age: 19 },
];

function averageAge(list: Student[]): number {
  // ここに処理を書こう
  return 0;
}

console.log(averageAge(students));
`,
    solution: `type Student = { name: string; age: number };

const students: Student[] = [
  { name: "佐藤", age: 19 },
  { name: "鈴木", age: 22 },
  { name: "高橋", age: 19 },
];

function averageAge(list: Student[]): number {
  let total: number = 0;
  for (const s of list) {
    total += s.age;
  }
  return total / list.length;
}

console.log(averageAge(students));
`,
    tests: [
      { expr: 'averageAge(students)', expected: '20' },
      { expr: 'averageAge([{ name: "A", age: 18 }])', expected: '18' },
      { expr: 'averageAge([{ name: "A", age: 18 }, { name: "B", age: 21 }])', expected: '19.5' },
    ],
    hints: ['for...of で1人ずつ取り出し、`s.age` を足していきます。', '最後に `list.length` で割ります。'],
  },
  {
    id: 'ch09-3',
    title: 'オプショナルと readonly',
    kind: 'type',
    prompt: `本を表す型 \`Book\` を直しましょう。

- \`id\` は**あとから書き換えられない**ようにする
- \`subtitle\`（副題）は**なくてもよい**ようにする

正しく直すと、次のように出力されます。

\`\`\`
TypeScript入門 ― はじめての型
JavaScript基礎
\`\`\``,
    initial: `type Book = {
  id: number;
  title: string;
  subtitle: string;
};

const books: Book[] = [
  { id: 1, title: "TypeScript入門", subtitle: "はじめての型" },
  { id: 2, title: "JavaScript基礎" },
];

for (const book of books) {
  if (book.subtitle !== undefined) {
    console.log(\`\${book.title} ― \${book.subtitle}\`);
  } else {
    console.log(book.title);
  }
}
`,
    solution: `type Book = {
  readonly id: number;
  title: string;
  subtitle?: string;
};

const books: Book[] = [
  { id: 1, title: "TypeScript入門", subtitle: "はじめての型" },
  { id: 2, title: "JavaScript基礎" },
];

for (const book of books) {
  if (book.subtitle !== undefined) {
    console.log(\`\${book.title} ― \${book.subtitle}\`);
  } else {
    console.log(book.title);
  }
}
`,
    typeTests: `__expectType<__Equal<Book, { readonly id: number; title: string; subtitle?: string }>>();`,
    expectedOutput: 'TypeScript入門 ― はじめての型\nJavaScript基礎',
    hints: ['書き換えられないプロパティは、名前の前に `readonly` を付けます。', 'なくてもよいプロパティは、名前のあとに `?` を付けます（`subtitle?: string;`）。'],
  },
  {
    id: 'ch09-5',
    title: '合計金額を返すメソッド',
    kind: 'function',
    prompt: `買い物かごの1行を表すオブジェクト \`item\` に、合計金額（\`price × count\`）を返すメソッド \`total\` を完成させましょう。

\`this\` を使って、同じオブジェクトの \`price\` と \`count\` を使うこと。正しく書けると、次のように出力されます。

\`\`\`
ノート：450円
\`\`\``,
    initial: `type Item = {
  name: string;
  price: number;
  count: number;
  total(): number;
};

const item: Item = {
  name: "ノート",
  price: 150,
  count: 3,
  total() {
    // ここに処理を書こう
    return 0;
  },
};

console.log(\`\${item.name}：\${item.total()}円\`);
`,
    solution: `type Item = {
  name: string;
  price: number;
  count: number;
  total(): number;
};

const item: Item = {
  name: "ノート",
  price: 150,
  count: 3,
  total() {
    return this.price * this.count;
  },
};

console.log(\`\${item.name}：\${item.total()}円\`);
`,
    tests: [
      { expr: 'item.total()', expected: '450' },
      { expr: '({ name: "ペン", price: 120, count: 2, total: item.total }).total()', expected: '240' },
      { expr: '({ name: "消しゴム", price: 80, count: 0, total: item.total }).total()', expected: '0' },
    ],
    hints: [
      'メソッドの中では、`this.price` で「このオブジェクトの price」を取り出せます。',
      '`return this.price * this.count;` と書きます。',
    ],
  },
  {
    id: 'ch09-4',
    title: '最年長の学生を探す',
    kind: 'function',
    advanced: true,
    prompt: `\`Student\` の配列を受け取り、一番年齢が高い学生（オブジェクト）を返す関数 \`oldest\` を書きましょう。
同じ年齢の学生がいるときは、先に出てきた学生を返します。配列には少なくとも1人が入っているものとします。`,
    initial: `type Student = { name: string; age: number };

const students: Student[] = [
  { name: "佐藤", age: 19 },
  { name: "鈴木", age: 22 },
  { name: "高橋", age: 22 },
];

// ここに関数 oldest を書こう

`,
    solution: `type Student = { name: string; age: number };

const students: Student[] = [
  { name: "佐藤", age: 19 },
  { name: "鈴木", age: 22 },
  { name: "高橋", age: 22 },
];

function oldest(list: Student[]): Student {
  let result: Student = list[0];
  for (const s of list) {
    if (s.age > result.age) {
      result = s;
    }
  }
  return result;
}
`,
    tests: [
      { expr: 'oldest(students).name', expected: '"鈴木"' },
      { expr: 'oldest([{ name: "A", age: 30 }, { name: "B", age: 20 }])', expected: '({ name: "A", age: 30 })' },
      { expr: 'oldest([{ name: "A", age: 18 }])', expected: '({ name: "A", age: 18 })' },
    ],
    hints: [
      '第6章の「最高点を求める」と同じ考え方です。点数の代わりに、学生のオブジェクトを覚えておきます。',
      '`>=` ではなく `>` で比べると、同じ年齢のときに先の学生が残ります。',
    ],
  },
];

export default exercises;
