from base import *

ORANGE = '#c27400'


# ---------- x14 認証 ----------
@fig('x14-session', 1060)
def _():
    lanes = [('ブラウザ', 'pc', BLUE), ('サーバー（バックエンド）', 'server', DARK), ('データベース', 'db', GREEN_TEXT)]
    steps = [
        ('msg', 0, 1, '① ログイン', 'メールアドレスとパスワード', BLUE),
        ('note', 1, 'パスワードを確かめ、<br>セッション ID を作る<br><span class="code" style="font-size:15px">x7Kq9…</span>', DARK),
        ('msg', 1, 2, '② セッションを保存', '<span class="code">x7Kq9… → ユーザー 1、有効期限</span>', GREEN_TEXT),
        ('msg', 1, 0, '③ Cookie で渡す', '<span class="code">Set-Cookie: session=x7Kq9…</span>', DARK),
        ('gap', 10),
        ('msg', 0, 1, '④ 次のリクエスト', 'Cookie が自動で付く <span class="code">session=x7Kq9…</span>', BLUE),
        ('msg', 1, 2, '⑤ セッション ID で探す', '見つかった → ユーザー 1 のリクエストだとわかる', GREEN_TEXT),
        ('msg', 0, 1, '⑥ ログアウト', 'sessions テーブルから行を削除する', BLUE),
    ]
    return f'<div class="title">セッション：ログインしている状態をサーバーで覚えておく</div>{seq(lanes, steps, 990, lane_w=230, row_h=78)}'


@fig('x14-oauth', 1060)
def _():
    lanes = [('利用者（ブラウザ）', 'person', BLUE), ('アプリのサーバー', 'server', DARK), ('Google', 'globe', '#c27400')]
    steps = [
        ('msg', 0, 1, '1. 「Google でログイン」を押す', '', BLUE),
        ('msg', 1, 0, '2. Google のログイン画面へ移動させる', '', DARK),
        ('msg', 0, 2, '3. Google にログインして、許可する', '「このアプリに名前とメールアドレスを教えてよいか」', BLUE),
        ('msg', 2, 1, '4. 一時的な「コード」を渡す', '利用者をアプリに戻すときに', ORANGE),
        ('msg', 1, 2, '5. コードを送り、利用者の情報を受け取る', 'サーバーどうしで直接やり取りする', DARK),
        ('msg', 1, 0, '6. セッションを作り、Cookie で渡す', 'ここから先は「セッション」と同じ', DARK),
    ]
    note = f'''<div class="card good small" style="margin-top:6px"><span class="ok">アプリはパスワードを預からない。</span>
      パスワードを確かめる一番危険な仕事は Google に任せ、アプリは「誰か」の情報だけを受け取る</div>'''
    return f'<div class="title">OAuth：ほかのサービスのアカウントでログインする</div>{seq(lanes, steps, 990, lane_w=220, row_h=78)}{note}'


# ---------- x15 デプロイ ----------
@fig('x15-environments', 1220)
def _():
    env = lambda title, sub, cls, items, ic: f'''<div class="card {cls}" style="width:490px">
      <div class="row" style="gap:12px">{icon(ic, 44)}<div><div class="sub" style="margin:0">{title}</div><div class="small muted">{sub}</div></div></div>
      <div class="col" style="gap:10px;margin-top:14px">{items}</div></div>'''
    item = lambda k, v: f'<div class="row" style="gap:10px;align-items:flex-start"><span class="b small" style="width:140px;flex-shrink:0">{k}</span><span class="small">{v}</span></div>'
    dev = env('開発環境（local）', '自分のパソコン。壊しても問題ない', 'white', ''.join([
        item('動かす', '<code>npx wrangler dev</code>'),
        item('データベース', '<code>.wrangler/</code> の中の SQLite ファイル<br>（本番のデータには触れない）'),
        item('マイグレーション', '<code>… apply my-app-db --local</code>'),
        item('シークレット', '<code>.dev.vars</code> に書く（Git に入れない）'),
    ]), 'pc')
    prod = env('本番環境（production）', '実際の利用者が使う。壊してはいけない', 'green', ''.join([
        item('動かす', '<code>npx wrangler deploy</code> で Cloudflare へ'),
        item('データベース', '本番用の D1'),
        item('マイグレーション', '<code>… apply my-app-db --remote</code>'),
        item('シークレット', '<code>npx wrangler secret put</code> で登録<br>（暗号化され、あとから見られない）'),
    ]), 'globe')
    mid = f'<div class="col" style="align-items:center;gap:6px">{arrow("right", 120, label="デプロイ")}<div class="small muted center">コードだけを<br>本番へ送る</div></div>'
    return (f'<div class="title">開発環境と本番環境を分ける</div><div class="row" style="gap:20px;align-items:center">{dev}{mid}{prod}</div>'
            f'<div class="small muted" style="margin-top:12px">データベースとシークレットは環境ごとに別々。開発中のテストデータや試しに消したデータが、本番に影響しない</div>')


# ---------- x16 セキュリティ ----------
@fig('x16-xss', 1060)
def _():
    lanes = [('攻撃者', 'evil', RED), ('掲示板のサーバー', 'server', DARK), ('ほかの利用者のブラウザ', 'pc', BLUE)]
    steps = [
        ('msg', 0, 1, '① スクリプトを含む文字を投稿', '<span class="code">&lt;img onerror="…"&gt;</span> のような文字', RED),
        ('note', 1, 'そのまま保存する', DARK),
        ('msg', 1, 2, '② 投稿の一覧を返す', '', DARK),
        ('note', 2, '<span class="code">innerHTML</span> で表示すると<br><span class="ng">スクリプトとして<br>実行される</span>', RED),
        ('msg', 2, 0, '③ Cookie が攻撃者に送られる', 'なりすまされて、勝手に操作される', RED),
    ]
    good = f'''<div class="card good small" style="margin-top:4px"><span class="ok">防ぎ方：</span>文字は文字として表示する（<code>textContent</code>、React の <code>{{ }}</code>）。
      すると <code>&lt;img …&gt;</code> は、ただの文字として画面に出るだけになる。Cookie に <code>HttpOnly</code> を付けて、JavaScript から読めなくする</div>'''
    return f'<div class="title">XSS：攻撃者のスクリプトを、ほかの人のブラウザで実行させる</div>{seq(lanes, steps, 990, lane_w=240, row_h=80)}{good}'


@fig('x16-csrf', 1060)
def _():
    lanes = [('利用者のブラウザ', 'pc', BLUE), ('攻撃者のページ evil.example', 'evil', RED), ('銀行 bank.example', 'server', DARK)]
    steps = [
        ('note', 0, 'bank.example に<br>ログインしている<br>（Cookie を持っている）', BLUE),
        ('msg', 0, 1, '① 攻撃者のページを開く', 'リンクや広告などから', BLUE),
        ('msg', 1, 0, '② 隠れたフォームが入ったページ', '開いた瞬間に自動で送信される', RED),
        ('msg', 0, 2, '③ POST /api/transfer（送金）', 'ブラウザが bank.example の Cookie を<span class="ng">自動で付けて</span>送ってしまう', RED),
        ('note', 2, '本人の操作と<br>区別がつかない', RED),
    ]
    good = f'''<div class="card good small" style="margin-top:4px"><span class="ok">防ぎ方：</span>Cookie に <code>SameSite=Lax</code> を付ける（ほかのサイトから送られる POST には Cookie が付かない）。
      <code>Origin</code> ヘッダーを確かめる（Hono の <code>csrf()</code>）。データを変える操作に GET を使わない</div>'''
    return f'<div class="title">CSRF：気づかないうちに、ログイン中のサービスへリクエストを送らせる</div>{seq(lanes, steps, 990, lane_w=250, row_h=80)}{good}'


@fig('x16-sql-injection', 1060)
def _():
    inp = f'<span style="background:#fdecec;border:2px solid {RED};border-radius:5px;padding:1px 4px;color:{RED};font-weight:700">\' OR \'1\'=\'1</span>'
    bad = f'''<div class="card bad" style="width:100%">
      <div class="row" style="gap:10px"><span class="pill red">悪い例</span><span class="b">入力を SQL の文字列につなげる</span></div>
      <div class="code" style="margin-top:12px;font-size:16.5px">`SELECT * FROM users WHERE email = '<span class="s">${{email}}</span>'`</div>
      <div class="row" style="gap:12px;margin-top:10px">{arrow("down", 30, color=RED, thick=7, head=16)}<span class="small">email に {inp} と入力されると</span></div>
      <div class="code" style="margin-top:8px;font-size:16.5px">SELECT * FROM users WHERE email = '<span style="color:{RED};font-weight:700">' OR '1'='1</span>'</div>
      <div class="small" style="margin-top:8px"><span class="ng">入力の一部が SQL の命令として読まれる。</span> '1'='1' はいつも正しいので、すべての利用者のデータが返る</div></div>'''
    good = f'''<div class="card good" style="width:100%">
      <div class="row" style="gap:10px"><span class="pill green">よい例</span><span class="b">値はプレースホルダー（?）で別に渡す</span></div>
      <div class="row" style="gap:18px;margin-top:12px;align-items:center">
        <div class="card white code" style="font-size:16.5px;padding:8px 12px">SELECT * FROM users WHERE email = <span style="background:#eafaf0;border:2px solid {GREEN};border-radius:5px;padding:0 6px;font-weight:700">?</span></div>
        <span class="b">＋</span>
        <div class="card white code" style="font-size:16.5px;padding:8px 12px">値：{inp}</div></div>
      <div class="small" style="margin-top:10px"><span class="ok">命令と値が別々に届くので、どんな文字が入っていても「ただの文字列」として扱われる。</span>Drizzle ORM は自動でこの形にする</div></div>'''
    return f'<div class="title">SQL インジェクション：入力に SQL を紛れ込ませる</div><div class="col" style="gap:18px">{bad}{good}</div>'


# ---------- x17 チーム開発 ----------
@fig('x17-issue-pr-flow', 1220)
def _():
    st = lambda n, t, d, extra='', cls='card': f'''<div class="{cls}" style="width:206px;align-self:stretch"><div class="row" style="gap:8px"><span class="num">{n}</span><span class="b" style="white-space:nowrap">{t}</span></div>
      <div class="small muted" style="margin-top:6px">{d}</div>{extra}</div>'''
    a = arrow('right', 30, thick=7, head=16)
    s1 = st(1, 'Issue を作る', 'やりたいことと完了の条件を書く', '<div class="code small" style="margin-top:6px">#12 完了した ToDo をまとめて消す</div>')
    s2 = st(2, 'ブランチで作業', 'main を壊さずに作る', '<div class="code" style="font-size:14.5px;margin-top:6px">git switch -c<br>delete-done-todos</div>')
    s3 = st(3, 'PR を作る', '何を・なぜ・どう確かめたか', '<div class="code small" style="margin-top:6px">Closes #12</div>')
    s4 = st(4, 'レビュー', '直して、また見てもらう',
            f'<div class="small" style="margin-top:6px">GitHub Actions が<br><span class="ok">型チェック・ESLint・<br>テストを自動で実行</span></div>')
    s5 = st(5, 'マージ', 'Issue #12 が自動で閉じる', '<div class="small" style="margin-top:6px">（設定すれば）本番へ自動でデプロイ</div>', 'card green')
    return (f'<div class="title">Issue から PR、マージまでの流れ</div>'
            f'<div class="row" style="gap:4px">{s1}{a}{s2}{a}{s3}{a}{s4}{a}{s5}</div>'
            f'<div class="small muted" style="margin-top:12px">1つの PR では1つのこと。小さく分けるほど、レビューで見落としが減る</div>')


# ---------- x18 Tauri ----------
@fig('x18-tauri-arch', 1140)
def _():
    front = f'''<div class="card blue" style="width:640px"><div class="row" style="gap:10px"><span class="pill blue">画面（フロントエンド）</span></div>
      <div style="margin-top:10px"><span class="b">React + Vite + TypeScript</span></div>
      <div class="small muted">OS にもともと入っている WebView（Web ページを表示する部品）で表示</div></div>'''
    back = f'''<div class="card" style="width:640px;border-color:#e0a27a;background:#fff4ec"><div class="row" style="gap:10px"><span class="pill" style="background:#b7410e">裏側（バックエンド）：Rust</span></div>
      <div style="margin-top:10px" class="small">ファイルの読み書き、通知・カメラ・メニューなどの OS の機能、重い計算</div></div>'''
    mid = f'''<div class="row" style="gap:28px;margin:8px 0 8px 120px">
      <div class="row" style="gap:8px">{arrow("down", 56, color=BLUE)}<span class="small" style="white-space:nowrap"><code>invoke("greet", {{ name }})</code><br>で呼び出す</span></div>
      <div class="row" style="gap:8px">{arrow("up", 56, color="#b7410e")}<span class="small" style="white-space:nowrap">戻り値を Promise で<br>受け取る（await）</span></div></div>'''
    os_ = f'''<div class="card white center" style="width:240px;white-space:nowrap"><div class="b">OS</div><div class="small muted">デスクトップ<br>Windows / macOS / Linux</div><div class="small muted" style="margin-top:4px">モバイル<br>iOS / Android</div></div>'''
    app = f'''<div style="border:3px solid {DARK};border-radius:16px;padding:16px 20px 20px;position:relative">
      <div class="pill" style="position:absolute;top:-16px;left:20px">Tauri アプリ</div>
      <div style="height:6px"></div>{front}{mid}{back}</div>'''
    return (f'<div class="title">Tauri の仕組み：Web の画面 ＋ Rust の裏側で、ネイティブアプリを作る</div>'
            f'<div class="row" style="gap:16px;align-items:flex-end">{app}<div class="col" style="align-items:center;gap:4px;margin-bottom:52px">{arrow("both", 80, color="#9aa3ad", thick=7, head=16)}</div>'
            f'<div style="margin-bottom:28px">{os_}</div></div>')


# ---------- x19 Rust ----------
@fig('x19-ownership', 1100)
def _():
    val = lambda t='"りんご"': f'<div class="code b" style="display:inline-block;padding:8px 14px;border-radius:10px;background:#fff8e6;border:2px solid #e08a00;color:#b42318">{t}</div>'
    var = lambda n, state='', col=BLUE: f'<div class="code b" style="display:inline-block;padding:4px 12px;border-radius:8px;border:2px solid {col};color:{col};background:#fff;{state}">{n}</div>'
    panel = lambda title, code, pic, note, cls='card': f'''<div class="{cls}" style="width:330px;align-self:stretch">
      <div class="sub">{title}</div><div class="code small" style="white-space:pre;line-height:1.7;background:#fff;border-radius:8px;padding:8px 10px">{code}</div>
      <div style="height:130px;position:relative;margin-top:12px">{pic}</div><div class="small">{note}</div></div>'''
    p1 = panel('移動：持ち主が変わる', 'let a = String::from(<span class="s">"りんご"</span>);\nlet b = a;\n<span class="ng">println!("{}", a); // エラー</span>',
               f'''<div style="position:absolute;left:10px;top:4px">{var("a", "text-decoration:line-through;opacity:.55", "#9aa3ad")}</div>
               <div style="position:absolute;left:10px;top:70px">{var("b")}</div>
               <div style="position:absolute;left:150px;top:62px">{val()}</div>
               <svg style="position:absolute;left:0;top:0" width="300" height="130"><path d="M52 20 C 110 20, 120 70, 146 80" stroke="#9aa3ad" stroke-width="2.5" stroke-dasharray="5 5" fill="none"/>
               <line x1="56" y1="84" x2="140" y2="84" stroke="{BLUE}" stroke-width="3.5"/><polygon points="146,84 134,77 134,91" fill="{BLUE}"/></svg>''',
               '持ち主はいつも1人。<b>a はもう使えない</b>')
    p2 = panel('借用：& で貸す', 'let n = length(<span class="k">&amp;</span>fruit);\nprintln!("{}", fruit); <span class="c">// OK</span>',
               f'''<div style="position:absolute;left:10px;top:10px">{var("fruit")}</div>
               <div style="position:absolute;left:170px;top:4px">{val()}</div>
               <div style="position:absolute;left:10px;top:84px">{var("s: &amp;String", "", GREEN_TEXT)}</div>
               <svg style="position:absolute;left:0;top:0" width="300" height="130"><line x1="76" y1="25" x2="162" y2="25" stroke="{BLUE}" stroke-width="3.5"/><polygon points="168,25 156,18 156,32" fill="{BLUE}"/>
               <path d="M140 98 C 200 98, 210 60, 210 46" stroke="{GREEN}" stroke-width="3" stroke-dasharray="6 4" fill="none"/><polygon points="210,40 203,52 217,52" fill="{GREEN}"/></svg>''',
               '見るだけの貸し出し。返してもらえるので、<b>fruit はまだ使える</b>')
    p3 = panel('&amp;mut：書き換えも許して貸す', 'add_mark(<span class="k">&amp;mut</span> text);\n<span class="c">// text は "完了！" になる</span>',
               f'''<div style="position:absolute;left:10px;top:10px">{var("text")}</div>
               <div style="position:absolute;left:150px;top:4px">{val('"完了！"')}</div>
               <div style="position:absolute;left:10px;top:84px">{var("s: &amp;mut String", "", "#b7410e")}</div>
               <svg style="position:absolute;left:0;top:0" width="300" height="130"><line x1="70" y1="25" x2="142" y2="25" stroke="{BLUE}" stroke-width="3.5"/><polygon points="148,25 136,18 136,32" fill="{BLUE}"/>
               <path d="M170 98 C 210 98, 205 60, 200 48" stroke="#b7410e" stroke-width="3" fill="none"/><polygon points="198,42 193,55 206,53" fill="#b7410e"/></svg>''',
               '書き換え用の貸し出しは<b>同時に1つだけ</b>。同時に書き換えて壊れるのを防ぐ')
    return f'<div class="title">所有権と借用</div><div class="row" style="gap:16px">{p1}{p2}{p3}</div>'


if __name__ == '__main__':
    render(sys.argv[1:] or None)
