/**
 * 教材アプリのバックエンド（Cloudflare Workers + Hono + D1）。
 *
 * - /api/auth/google/login    … Google のログイン画面へ移動させる（OAuth 2.0 / OpenID Connect、PKCE 付き）
 * - /api/auth/google/callback … Google から戻ってきたら、利用者を登録・特定してセッションを作る
 * - /api/auth/logout          … セッションを消す
 * - /api/me                   … ログイン中の利用者（未ログインなら user: null）。DELETE でアカウントを削除
 * - /api/progress             … 進捗と書きかけのコードを取得（GET）・保存（PUT）
 *
 * それ以外のパスは、ビルドした画面（dist）をそのまま返す（wrangler.jsonc の assets）。
 * 仕組みは周辺知識編「認証」「セキュリティ」「デプロイ」の章の内容と同じ。
 */
import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { csrf } from 'hono/csrf';

type Bindings = {
  DB: D1Database;
  ASSETS: Fetcher;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
};
type User = { id: number; email: string; name: string; picture: string | null };
type Env = { Bindings: Bindings; Variables: { user: User | null } };

const SESSION_COOKIE = 'session';
const OAUTH_COOKIE = 'oauth';
const SESSION_DAYS = 30;
/** 進捗とコードをまとめた JSON の上限（D1 の 1 行に収まる大きさ） */
const MAX_PROGRESS_BYTES = 1_000_000;

const app = new Hono<Env>().basePath('/api');

// データを変える操作は、自分のサイトからのリクエストだけを受け付ける（CSRF 対策）
app.use('*', csrf());

// Cookie のセッション ID から、ログイン中の利用者を調べる
app.use('*', async (c, next) => {
  c.set('user', await findUserBySession(c));
  await next();
});

/* ---------- ログイン ---------- */

app.get('/auth/google/login', async (c) => {
  if (!c.env.GOOGLE_CLIENT_ID || !c.env.GOOGLE_CLIENT_SECRET) return c.text('Google ログインの設定がまだありません', 503);
  const state = randomToken();
  const verifier = randomToken(48);
  const returnTo = safeReturnPath(c.req.query('returnTo'));
  // state・PKCE の verifier・戻り先は、10 分だけ有効な Cookie に入れておき、戻ってきたときに照らし合わせる
  setCookie(c, OAUTH_COOKIE, JSON.stringify({ state, verifier, returnTo }), cookieOptions(c, 60 * 10));

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(c),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: await sha256Base64Url(verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return c.redirect(url.toString());
});

app.get('/auth/google/callback', async (c) => {
  const saved = parseJson<{ state: string; verifier: string; returnTo: string }>(getCookie(c, OAUTH_COOKIE));
  deleteCookie(c, OAUTH_COOKIE, { path: '/' });
  const code = c.req.query('code');
  if (!saved || !code || c.req.query('state') !== saved.state) {
    return c.redirect('/?login=failed');
  }

  // コードを Google に送り、ID トークンを受け取る（サーバーどうしで直接やり取りする）
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID,
      client_secret: c.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(c),
      grant_type: 'authorization_code',
      code_verifier: saved.verifier,
    }),
  });
  if (!tokenRes.ok) return c.redirect('/?login=failed');
  const token = (await tokenRes.json()) as { id_token?: string };
  // TLS で Google のトークンエンドポイントから直接受け取った ID トークンなので、署名の検証は省略できる
  // （OpenID Connect Core 3.1.3.7）。宛先・発行元・期限は確かめる
  const claims = token.id_token ? decodeJwtPayload(token.id_token) : null;
  if (
    !claims ||
    claims.aud !== c.env.GOOGLE_CLIENT_ID ||
    !['accounts.google.com', 'https://accounts.google.com'].includes(String(claims.iss)) ||
    Number(claims.exp) * 1000 < Date.now() ||
    !claims.sub
  ) {
    return c.redirect('/?login=failed');
  }

  // 初めてなら登録、2 回目以降は名前やアイコンを更新する
  const user = await c.env.DB.prepare(
    `INSERT INTO users (google_sub, email, name, picture) VALUES (?, ?, ?, ?)
     ON CONFLICT (google_sub) DO UPDATE SET email = excluded.email, name = excluded.name, picture = excluded.picture
     RETURNING id`,
  )
    .bind(String(claims.sub), String(claims.email ?? ''), String(claims.name ?? claims.email ?? ''), claims.picture ? String(claims.picture) : null)
    .first<{ id: number }>();
  if (!user) return c.redirect('/?login=failed');

  // セッション ID はランダムな文字列。データベースにはそのハッシュだけを保存する
  const sessionId = randomToken();
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  await c.env.DB.prepare('INSERT INTO sessions (id_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256Hex(sessionId), user.id, expiresAt)
    .run();
  setCookie(c, SESSION_COOKIE, sessionId, cookieOptions(c, SESSION_DAYS * 24 * 60 * 60));
  return c.redirect(saved.returnTo);
});

app.post('/auth/logout', async (c) => {
  const sessionId = getCookie(c, SESSION_COOKIE);
  if (sessionId) await c.env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256Hex(sessionId)).run();
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

app.get('/me', (c) => {
  c.header('Cache-Control', 'no-store');
  return c.json({ user: c.get('user') });
});

// アカウントと、保存されたデータをすべて消す（プライバシーポリシー「保存期間と削除」）
app.delete('/me', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'ログインしてください' }, 401);
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM progress WHERE user_id = ?').bind(user.id),
    c.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
    c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
  ]);
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

/* ---------- 進捗 ---------- */

app.get('/progress', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'ログインしてください' }, 401);
  const row = await c.env.DB.prepare('SELECT data, updated_at FROM progress WHERE user_id = ?').bind(user.id).first<{ data: string; updated_at: number }>();
  c.header('Cache-Control', 'no-store');
  return c.json({ data: row ? JSON.parse(row.data) : null, updatedAt: row?.updated_at ?? null });
});

app.put('/progress', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'ログインしてください' }, 401);
  const text = await c.req.text();
  if (text.length > MAX_PROGRESS_BYTES) return c.json({ error: 'データが大きすぎます' }, 413);
  const body = parseJson<{ progress?: unknown; codes?: unknown }>(text);
  // 形だけを確かめる（中身は画面側の型で扱う）
  if (!body || typeof body.progress !== 'object' || body.progress === null || typeof body.codes !== 'object' || body.codes === null) {
    return c.json({ error: '形が正しくありません' }, 400);
  }
  const now = Date.now();
  await c.env.DB.prepare(
    `INSERT INTO progress (user_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
  )
    .bind(user.id, JSON.stringify({ progress: body.progress, codes: body.codes }), now)
    .run();
  return c.json({ ok: true, updatedAt: now });
});

app.notFound((c) => c.json({ error: 'Not Found' }, 404));

export default {
  fetch(req: Request, env: Bindings, ctx: ExecutionContext) {
    // /api 以外は画面のファイルを返す（wrangler.jsonc の run_worker_first で /api/* だけがここに来る）
    if (!new URL(req.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    return app.fetch(req, env, ctx);
  },
};

/* ---------- 小さな道具 ---------- */

async function findUserBySession(c: Context<Env>): Promise<User | null> {
  const sessionId = getCookie(c, SESSION_COOKIE);
  if (!sessionId) return null;
  const row = await c.env.DB.prepare(
    `SELECT users.id, users.email, users.name, users.picture, sessions.expires_at
     FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.id_hash = ?`,
  )
    .bind(await sha256Hex(sessionId))
    .first<User & { expires_at: number }>();
  if (!row || row.expires_at < Date.now()) return null;
  const { expires_at: _, ...user } = row;
  return user;
}

function cookieOptions(c: Context<Env>, maxAge: number) {
  const secure = new URL(c.req.url).protocol === 'https:';
  return { path: '/', httpOnly: true, secure, sameSite: 'Lax' as const, maxAge };
}

function redirectUri(c: Context<Env>) {
  return `${new URL(c.req.url).origin}/api/auth/google/callback`;
}

/** 戻り先は自分のサイトの中のパスだけにする（ほかのサイトへ飛ばされないように） */
function safeReturnPath(path: string | undefined) {
  return path && path.startsWith('/') && !path.startsWith('//') ? path : '/';
}

function randomToken(bytes = 32) {
  return base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

function base64Url(bytes: Uint8Array) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256Base64Url(text: string) {
  return base64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
}

async function sha256Hex(text: string) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...hash].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  const part = jwt.split('.')[1];
  if (!part) return null;
  try {
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(json, (ch) => ch.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function parseJson<T>(text: string | undefined): T | null {
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
