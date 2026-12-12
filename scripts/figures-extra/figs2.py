from base import *


# ---------- x08 ワイヤーフレーム ----------
@fig('x08-wireframe', 900)
def _():
    g = '#c9ced4'
    bar = lambda w, h=12, c='#c9ced4': f'<div style="width:{w}px;height:{h}px;border-radius:4px;background:{c}"></div>'
    item = lambda checked, w: f'''<div class="row" style="gap:12px;padding:12px 14px;border-bottom:1.5px solid #e3e6ea">
      <div style="width:20px;height:20px;border:2px solid #9aa3ad;border-radius:4px;background:{'#9aa3ad' if checked else '#fff'}"></div>{bar(w)}</div>'''
    phone = f'''<div style="width:300px;border:3px solid #4b5563;border-radius:26px;padding:14px 10px 18px;background:#fff">
      <div class="row" style="justify-content:space-between;padding:8px 10px 14px;border-bottom:2px solid #e3e6ea">
        <div class="col" style="gap:4px">{bar(22, 3, '#6b7280')}{bar(22, 3, '#6b7280')}{bar(22, 3, '#6b7280')}</div>
        <div style="font-weight:700;color:#4b5563">買い物リスト</div><div style="font-size:24px;color:#4b5563;line-height:1">＋</div></div>
      {item(False, 60)}{item(False, 40)}{item(True, 80)}
      <div style="height:150px"></div>
      <div class="row" style="gap:8px;padding:10px 4px 0;border-top:2px solid #e3e6ea">
        <div style="flex:1;height:38px;border:2px solid #9aa3ad;border-radius:8px;display:flex;align-items:center;padding-left:10px;color:#9aa3ad;font-size:16px">新しい項目を入力</div>
        <div style="width:64px;height:38px;border-radius:8px;background:#6b7280;color:#fff;display:grid;place-items:center;font-weight:700;font-size:16.5px">追加</div></div></div>'''
    note = lambda n, t, d: f'''<div class="row" style="align-items:flex-start;gap:12px"><span class="num">{n}</span>
      <div><div class="b">{t}</div><div class="small muted">{d}</div></div></div>'''
    notes = f'''<div class="col" style="gap:20px;width:440px">
      <div class="sub">ワイヤーフレームで決めること</div>
      {note(1, 'どの画面が必要か', '一覧画面、追加画面、設定画面……')}
      {note(2, '何の情報と、どの操作があるか', '品名とチェック／追加・チェック・メニュー')}
      {note(3, '優先順位', 'よく使うものほど大きく、目に入りやすい場所に')}
      <div class="card small" style="margin-top:6px">色・画像・フォントはまだ決めない。<br>灰色の四角と文字だけで、早くたくさん描いて比べる</div></div>'''
    return f'<div class="title">ワイヤーフレーム：画面の設計図</div><div class="row" style="gap:56px;align-items:center;padding-left:20px">{phone}{notes}</div>'


# ---------- x09 フロントエンド ----------
@fig('x09-props', 1040)
def _():
    app = f'''<div class="card" style="width:330px">
      <div class="pill">App</div>
      <div class="code" style="font-size:16px;margin-top:10px;line-height:1.8;white-space:pre">&lt;<span class="k">TodoItem</span>
  <span class="n">title</span>=<span class="s">"牛乳を買う"</span>
  <span class="n">done</span>={{<span class="k">false</span>}} /&gt;
&lt;<span class="k">TodoItem</span>
  <span class="n">title</span>=<span class="s">"部屋の掃除"</span>
  <span class="n">done</span>={{<span class="k">true</span>}} /&gt;</div></div>'''
    child = lambda t, d, mark: f'''<div class="card white" style="width:440px">
      <div class="col" style="gap:6px;align-items:flex-start"><div class="pill blue">TodoItem</div>
      <div class="code small muted">props = {{ title: <span class="s">"{t}"</span>, done: <span class="k">{d}</span> }}</div></div>
      <div style="margin-top:10px;padding:8px 12px;border:1.5px solid #dee1e4;border-radius:8px;font-size:17px">{mark} {t}</div></div>'''
    kids = f'<div class="col" style="gap:18px">{child("牛乳を買う", "false", "□")}{child("部屋の掃除", "true", "☑")}</div>'
    return (f'<div class="title">props：親から子へデータを渡す</div>'
            f'<div class="row" style="gap:16px">{app}{arrow("right", 110, label="props として<br>渡す")}{kids}</div>'
            f'<div class="small muted" style="margin-top:14px">同じ部品（TodoItem）に違う props を渡すと、違う中身が表示される。関数に違う引数を渡すのと同じ</div>')


@fig('x09-state-rerender', 1100)
def _():
    step = lambda n, t, body: f'''<div class="card" style="width:300px;align-self:stretch"><div class="row" style="gap:10px"><span class="num">{n}</span><span class="b" style="white-space:nowrap">{t}</span></div>
      <div style="margin-top:10px">{body}</div></div>'''
    btn = lambda c: f'<div style="display:inline-block;margin-top:6px;padding:8px 16px;border-radius:10px;background:{BLUE};color:#fff;font-weight:700">{c} 回押されました</div>'
    s1 = step(1, '画面を表示', f'<div class="code small">count は <span class="n b">0</span></div>{btn(0)}')
    s2 = step(2, 'ボタンが押される', '<div class="code small" style="line-height:1.7"><span class="k">setCount</span>(count + 1)<br><span class="c">// 「1 にして」と React に頼む</span></div>')
    s3 = step(3, 'React がもう一度呼ぶ', f'<div class="code small">Counter() が再び実行され<br>count は <span class="n b">1</span></div>{btn(1)}')
    loop = f'''<div style="margin:6px 0 0 150px;width:760px;height:46px;border:3px solid {GREEN};border-top:none;border-radius:0 0 16px 16px;position:relative">
      <div style="position:absolute;left:-12px;top:-14px;width:0;height:0;border-left:11px solid transparent;border-right:11px solid transparent;border-bottom:16px solid {GREEN}"></div>
      <div class="small ok" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-26px;background:#fff;padding:0 8px">押すたびにくり返す</div></div>'''
    ng = f'''<div class="card bad small" style="margin-top:40px"><span class="ng">×</span> <code>count++</code> のように直接書き換えると、React は変化に気づけず、画面は描き直されない。
      配列やオブジェクトの状態も、<code>push</code> で書き換えず、新しい値を作って <code>setTodos</code> に渡す</div>'''
    return (f'<div class="title">状態が変わると、画面が描き直される</div>'
            f'<div class="row" style="gap:6px">{s1}{arrow("right", 64)}{s2}{arrow("right", 64)}{s3}</div>{loop}{ng}')


# ---------- x10 バックエンド ----------
@fig('x10-request-flow', 1180)
def _():
    req = f'''<div class="card blue" style="width:210px"><div class="b" style="color:{BLUE}">リクエスト</div>
      <div class="code small" style="margin-top:6px">POST /api/todos</div><div class="code small"><span class="c">{{"title":<br>&nbsp;"牛乳を買う"}}</span></div></div>'''
    box = lambda t, d, extra='': f'''<div class="card white" style="width:196px;height:200px"><div class="b">{t}</div><div class="small muted" style="margin-top:4px">{d}</div>{extra}</div>'''
    mw = box('ミドルウェア', 'すべてのリクエストに共通の処理', '<div class="code small" style="margin-top:8px">logger()<br>cors()<br><span class="c">ログイン確認</span></div>')
    rt = box('ルーティング', 'メソッドとパスで振り分ける',
             '<div class="code" style="font-size:14.5px;margin-top:8px;line-height:1.8"><span class="muted">GET /api/todos</span><br><span class="muted">GET /api/todos/:id</span><br>'
             f'<span style="background:#eafaf0;color:{GREEN_TEXT};font-weight:700;padding:1px 4px;border-radius:4px">POST /api/todos ✓</span></div>')
    zv = box('zValidator', 'Zod で形を確かめる', f'<div class="small" style="margin-top:8px">合わない → <span class="ng">400</span> を返して終わり</div>')
    fn = box('処理する関数', '正しいデータだけが届く', '<div class="code small" style="margin-top:8px">todos.push(todo)</div>')
    res = f'''<div class="card good" style="width:196px"><div class="ok">レスポンス</div><div class="code small" style="margin-top:6px">201 Created</div><div class="small muted">戻り値を返す</div></div>'''
    fn = f'<div class="col" style="gap:6px;align-items:center">{fn}{arrow("down", 34, thick=7, head=16)}{res}</div>'
    a = arrow('right', 30, thick=7, head=16)
    return (f'<div class="title">リクエストが処理される順番（Hono）</div>'
            f'<div class="row" style="gap:4px;align-items:flex-start"><div style="margin-top:40px">{req}</div><div style="margin-top:80px">{a}</div>{mw}<div style="margin-top:80px">{a}</div>{rt}<div style="margin-top:80px">{a}</div>{zv}<div style="margin-top:80px">{a}</div>{fn}</div>')


# ---------- x11 フロントとバックをつなぐ ----------
@fig('x11-type-gap', 1120)
def _():
    side = lambda t, code, cls='card': f'''<div class="{cls}" style="width:330px"><div class="pill">{t}</div>
      <div class="code" style="font-size:15.5px;margin-top:10px;line-height:1.75;white-space:pre">{code}</div></div>'''
    be = side('バックエンド', '<span class="k">type</span> Todo = {\n  id: number;\n  <span class="ng" style="font-weight:700">name</span>: string; <span class="c">// title から変更</span>\n};')
    fe1 = side('フロントエンド', '<span class="k">const</span> todos: Todo[] =\n  <span class="k">await</span> res.json();\ntodos[0].<span style="text-decoration:underline wavy {RED}">title</span>\n<span class="c">// 実行するまで気づけない</span>'.replace('{RED}', RED))
    fe2 = side('フロントエンド', '<span class="k">const</span> res = <span class="k">await</span>\n  client.api.todos.$get();\n<span class="k">const</span> todos = <span class="k">await</span> res.json();\ntodos[0].<span style="text-decoration:underline wavy {RED}">title</span>\n<span class="ng">// その場で型エラー</span>'.replace('{RED}', RED))
    gap = f'''<div class="col" style="align-items:center;gap:4px;width:250px">
      <div class="code small">fetch("/api/todos")</div>
      <div style="width:220px;border-top:3px dashed {RED}"></div>
      <div class="ng small center">型がつながらない<br>（本当に Todo[] かは<br>誰も保証していない）</div></div>'''
    link = f'''<div class="col" style="align-items:center;gap:4px;width:250px">
      <div class="code small">import type {{ AppType }}</div>
      {arrow("right", 220)}
      <div class="ok small center">バックエンドの型が<br>そのまま届く</div></div>'''
    return (f'<div class="title">フロントとバックの「型の断絶」と Hono RPC</div>'
            f'<div class="sub ng" style="margin-bottom:8px">ふつうに fetch すると</div>'
            f'<div class="row" style="gap:16px">{be}{gap}{fe1}</div>'
            f'<div class="sub ok" style="margin:22px 0 8px">Hono RPC を使うと</div>'
            f'<div class="row" style="gap:16px">{be.replace("// title から変更", "// title から変更")}{link}{fe2}</div>')


# ---------- x12 データベース ----------
@fig('x12-table', 900)
def _():
    rows = [('1', '佐藤', 'sato@example.com'), ('2', '鈴木', 'suzuki@example.com')]
    hl = f'border-left:3px solid {GREEN};border-right:3px solid {GREEN}'
    trs = ''.join(f'<tr><td class="code b" style="background:#fff8e6">{a}</td><td>{b}</td><td class="code" style="{hl}{";border-bottom:3px solid " + GREEN if i == 1 else ""}">{c}</td></tr>' for i, (a, b, c) in enumerate(rows))
    table = f'''<div style="position:relative;padding:44px 0 0 0">
      <div class="small b" style="position:absolute;top:0;left:0">users テーブル</div>
      <table class="t" style="font-size:17px"><tr><th>id</th><th>name</th><th style="{hl};border-top:3px solid {GREEN};background:#1aa85a">email</th></tr>{trs}</table></div>'''
    notes = f'''<div class="col" style="gap:16px;width:330px">
      <div class="row" style="gap:10px;align-items:flex-start"><span class="pill green">列（カラム）</span><span class="small">縦の並び。それぞれに型がある（整数、文字列……）</span></div>
      <div class="row" style="gap:10px;align-items:flex-start"><span class="pill blue">行（レコード）</span><span class="small">横の並び。1行がオブジェクト1つ分のデータ</span></div>
      <div class="row" style="gap:10px;align-items:flex-start"><span class="pill" style="background:#e08a00">主キー</span><span class="small">行を1つに決められる列（ここでは id）。同じ値は2つとない</span></div>
      <div class="card small code" style="line-height:1.7">{{ id: <span class="n">1</span>, name: <span class="s">"佐藤"</span>,<br>&nbsp;&nbsp;email: <span class="s">"sato@example.com"</span> }}<div class="muted" style="font-family:Noto Sans CJK JP">↑ 1行を TypeScript で表すと</div></div></div>'''
    # 行の強調
    return (f'<div class="title">テーブル：列と行でできた表</div>'
            f'<div class="row" style="gap:40px;align-items:flex-start">'
            f'<div style="position:relative">{table}'
            f'<div style="position:absolute;left:-8px;right:-8px;top:{44 + 44}px;height:44px;border:3px solid {BLUE};border-radius:8px"></div>'
            f'</div>{notes}</div>')


@fig('x12-relation-join', 1080)
def _():
    users = '''<table class="t"><tr><th>id</th><th>name</th></tr>
      <tr><td class="code b" style="background:#fff8e6">1</td><td>佐藤</td></tr><tr><td class="code b" style="background:#fff8e6">2</td><td>鈴木</td></tr></table>'''
    posts = '''<table class="t"><tr><th>id</th><th style="background:#e08a00">user_id</th><th>title</th></tr>
      <tr><td class="code">10</td><td class="code b" style="background:#fff8e6">1</td><td>はじめまして</td></tr>
      <tr><td class="code">11</td><td class="code b" style="background:#fff8e6">1</td><td>2日目</td></tr>
      <tr><td class="code">12</td><td class="code b" style="background:#fff8e6">2</td><td>こんにちは</td></tr></table>'''
    left = f'''<div class="col" style="gap:6px"><div class="small b">users（主キー：id）</div>{users}</div>'''
    right = f'''<div class="col" style="gap:6px"><div class="small b">posts（外部キー：<span style="color:#c27400">user_id</span>）</div>{posts}</div>'''
    rel = f'''<div class="col" style="align-items:center;gap:6px;width:230px">{arrow("left", 200, color="#e08a00")}
      <div class="small center"><span class="b" style="color:#c27400">user_id</span> が users の id を指す<br><span class="muted">1人がたくさんの記事を書ける<br>（1対多）</span></div></div>'''
    join = f'''<div class="card" style="margin-top:22px">
      <div class="row" style="gap:20px;align-items:center">
        <div class="code small" style="line-height:1.8;white-space:pre"><span class="k">SELECT</span> posts.title, users.name
<span class="k">FROM</span> posts
<span class="k">JOIN</span> users <span class="k">ON</span> posts.user_id = users.id
<span class="k">WHERE</span> users.id = <span class="n">1</span>;</div>
        {arrow("right", 70)}
        <table class="t"><tr><th>title</th><th>name</th></tr><tr><td>はじめまして</td><td>佐藤</td></tr><tr><td>2日目</td><td>佐藤</td></tr></table>
        <div class="small muted" style="width:170px">user_id と id が同じ行どうしをつなげて取り出す</div></div></div>'''
    return (f'<div class="title">リレーションと JOIN</div>'
            f'<div class="row" style="gap:20px;align-items:center">{left}{rel}{right}</div>{join}')


# ---------- x13 マイグレーション ----------
@fig('x13-migration', 1220)
def _():
    step = lambda n, t, body: f'''<div class="card" style="width:354px;align-self:stretch"><div class="row" style="gap:10px"><span class="num">{n}</span><span class="b" style="white-space:nowrap">{t}</span></div>
      <div style="margin-top:10px">{body}</div></div>'''
    s1 = step(1, 'スキーマを書き換える', '<div class="code small" style="line-height:1.7"><span class="c">// db/schema.ts</span><br>users = sqliteTable("users", {<br>&nbsp;&nbsp;…<br>'
              f'&nbsp;&nbsp;<span style="background:#eafaf0;color:{GREEN_TEXT};font-weight:700">avatarUrl: text("avatar_url"),</span><br>}})</div>')
    s2 = step(2, '差分から SQL ファイルを作る', '<div class="code small">$ npx drizzle-kit generate</div>'
              '<div class="col" style="gap:4px;margin-top:10px;font-size:15px" class="code">'
              '<div class="card white code" style="padding:4px 8px">drizzle/0000_init.sql</div>'
              f'<div class="card green code" style="padding:4px 8px">drizzle/0001_add_avatar_url.sql</div></div>'
              '<div class="small muted" style="margin-top:6px">順番付きで Git に入れる</div>')
    db = lambda t, flag, col: f'''<div class="row" style="gap:8px">{icon("db", 38, col)}<div><div class="b small">{t}</div><div class="code" style="font-size:14.5px">{flag}</div></div></div>'''
    s3 = step(3, 'データベースに適用する', f'<div class="col" style="gap:10px">{db("手元の開発用 DB", "--local", BLUE)}{db("本番の DB", "--remote", RED)}</div>'
              '<div class="small muted" style="margin-top:8px">データを残したまま、まだ適用していない SQL だけを順に実行</div>')
    return (f'<div class="title">マイグレーション：テーブルの形の変更を順番に記録して適用する</div>'
            f'<div class="row" style="gap:6px">{s1}{arrow("right", 44)}{s2}{arrow("right", 44)}{s3}</div>')


if __name__ == '__main__':
    render(sys.argv[1:] or None)
