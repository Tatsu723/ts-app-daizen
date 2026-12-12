/**
 * 「非同期処理」の章の練習用 API。アプリ内のモックとして実装している。
 * 仕様書 7「今後の検討事項」：外部サービスにするかモックにするかは未決定。
 * まずはオフラインでも動き、採点結果が安定するモックを採用する。
 */
export const MOCK_API_ORIGIN = 'https://api.example.com';

export type MockUser = { id: number; name: string; email: string; age: number };
export type MockTodo = { id: number; userId: number; title: string; completed: boolean };

export const mockUsers: MockUser[] = [
  { id: 1, name: '佐藤 花子', email: 'hanako@example.com', age: 20 },
  { id: 2, name: '鈴木 太郎', email: 'taro@example.com', age: 22 },
  { id: 3, name: '高橋 健', email: 'ken@example.com', age: 19 },
];

export const mockTodos: MockTodo[] = [
  { id: 1, userId: 1, title: 'レポートを書く', completed: true },
  { id: 2, userId: 1, title: '教材の「非同期処理」の章を読む', completed: false },
  { id: 3, userId: 2, title: 'サークルの会議', completed: false },
  { id: 4, userId: 3, title: '買い物', completed: true },
];

type MockResult = { status: number; body: unknown };

function route(url: URL): MockResult {
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'users') {
    if (parts.length === 1) return { status: 200, body: mockUsers };
    const user = mockUsers.find((u) => u.id === Number(parts[1]));
    if (parts.length === 2) return user ? { status: 200, body: user } : notFound();
  }
  if (parts[0] === 'todos') {
    if (parts.length === 1) {
      const userId = url.searchParams.get('userId');
      return { status: 200, body: userId ? mockTodos.filter((t) => t.userId === Number(userId)) : mockTodos };
    }
    const todo = mockTodos.find((t) => t.id === Number(parts[1]));
    if (parts.length === 2) return todo ? { status: 200, body: todo } : notFound();
  }
  return notFound();
}

function notFound(): MockResult {
  return { status: 404, body: { error: 'Not Found' } };
}

export function isMockUrl(input: unknown): boolean {
  return String(input instanceof Request ? input.url : input).startsWith(MOCK_API_ORIGIN);
}

/** モック API への fetch。少し待ってから Response を返す */
export function mockFetch(input: unknown, wait: (ms: number) => Promise<void>): Promise<Response> {
  const url = new URL(String(input instanceof Request ? input.url : input));
  const { status, body } = route(url);
  return wait(30).then(
    () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );
}
