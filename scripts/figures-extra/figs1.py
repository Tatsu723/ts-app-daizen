from base import *


# ---------- x01 パス ----------
@fig('x01-path-tree', 1080)
def _():
    nodes = [  # (level, name, kind)
        (0, '/', 'dir'), (1, 'Users', 'dir'), (2, 'sato', 'dir'), (3, 'projects', 'dir'),
        (4, 'memo.txt', 'file'), (4, 'my-app', 'dir'), (5, 'main.ts', 'file'), (5, 'package.json', 'file'),
    ]
    x0, y0, ind, rh = 30, 34, 40, 50
    pos = [(x0 + lv * ind, y0 + i * rh) for i, (lv, _, _) in enumerate(nodes)]
    parent = {}
    for i, (lv, _, _) in enumerate(nodes):
        for j in range(i - 1, -1, -1):
            if nodes[j][0] == lv - 1:
                parent[i] = j
                break
    abs_path = {1, 2, 3, 5, 6}
    svg = []
    for i, j in parent.items():
        px, py = pos[j]
        cx, cy = pos[i]
        col, w = ('#2f6fc6', 4) if i in abs_path else ('#b8bfc7', 2)
        svg.append(f'<path d="M{px + 12} {py + 12} V{cy} H{cx - 4}" fill="none" stroke="{col}" stroke-width="{w}"/>')
    for i, (lv, name, kind) in enumerate(nodes):
        x, y = pos[i]
        if kind == 'dir':
            svg.append(f'<path d="M{x} {y - 9} h9 l3 3 h12 v16 h-24 z" fill="#f6c453" stroke="#d9a42c" stroke-width="1.2"/>')
        else:
            svg.append(f'<path d="M{x + 3} {y - 11} h12 l6 6 v18 h-18 z" fill="#fff" stroke="#8a94a0" stroke-width="1.5"/>')
        weight = 700 if name in ('my-app',) else 500
        svg.append(f'<text x="{x + 32}" y="{y + 7}" font-family="Noto Sans Mono CJK JP" font-size="19.5" font-weight="{weight}">{name}</text>')
    # 今いる場所
    mx, my = pos[5]
    svg.append(f'<rect x="{mx - 8}" y="{my - 18}" width="120" height="36" rx="8" fill="none" stroke="{GREEN}" stroke-width="2.5"/>')
    svg.append(f'<rect x="{mx + 124}" y="{my - 14}" width="104" height="28" rx="14" fill="{GREEN}"/>'
               f'<text x="{mx + 176}" y="{my + 6}" text-anchor="middle" fill="#fff" font-size="17" font-weight="700">今いる場所</text>')
    # 相対パス：たどる先にラベルを付ける
    fx, fy = pos[6]   # main.ts
    tx, ty = pos[4]   # memo.txt
    svg.append(f'<rect x="{350}" y="{fy - 15}" width="236" height="30" rx="15" fill="#eafaf0" stroke="{GREEN}" stroke-width="2"/>'
               f'<text x="{468}" y="{fy + 6}" text-anchor="middle" font-size="17" fill="{GREEN_TEXT}" font-weight="700">my-app から ./main.ts</text>')
    svg.append(f'<rect x="{350}" y="{ty - 15}" width="236" height="30" rx="15" fill="#fff6e5" stroke="#e08a00" stroke-width="2"/>'
               f'<text x="{468}" y="{ty + 6}" text-anchor="middle" font-size="17" fill="#c27400" font-weight="700">my-app から ../memo.txt</text>')
    defs = (f'<defs><marker id="mg" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="{GREEN}"/></marker>'
            f'<marker id="mo" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#e08a00"/></marker></defs>')
    tree = f'<svg width="600" height="{y0 + len(nodes) * rh}">{defs}{"".join(svg)}</svg>'
    legend = f'''
    <div class="col" style="gap:14px;width:410px">
      <div class="card blue"><div class="sub" style="color:{BLUE}">絶対パス：一番上（/）からたどる</div>
        <div class="code" style="font-size:16px;white-space:nowrap">/Users/sato/projects/my-app/main.ts</div>
        <div class="small muted" style="margin-top:4px">どこにいても同じ場所を指す</div></div>
      <div class="card good"><div class="sub ok">相対パス：今いる場所からたどる</div>
        <div class="code" style="font-size:16.5px"><span class="ok">./</span>main.ts <span class="muted" style="font-family:Noto Sans CJK JP">… 同じフォルダ</span></div>
        <div class="code" style="font-size:16.5px;margin-top:4px"><span style="color:#c27400;font-weight:700">../</span>memo.txt <span class="muted" style="font-family:Noto Sans CJK JP">… 1つ上のフォルダ</span></div></div>
      <div class="small muted"><code>.</code> は「今いるフォルダ」、<code>..</code> は「1つ上のフォルダ」</div>
    </div>'''
    return f'<div class="title">絶対パスと相対パス</div><div class="row" style="align-items:flex-start;gap:24px">{tree}{legend}</div>'


# ---------- x02 Git ----------
@fig('x02-git-stages', 1060)
def _():
    def area(title, desc, body, cls='card'):
        return f'''<div class="{cls}" style="width:290px;align-self:stretch">
          <div class="sub">{title}</div><div class="small muted" style="margin-bottom:10px">{desc}</div>{body}</div>'''
    work = area('① 作業ツリー', 'ふだん編集しているファイル',
                '<div class="col" style="gap:6px"><div class="card white code" style="padding:6px 10px">main.ts <span class="ng" style="font-size:15px">変更あり</span></div>'
                '<div class="card white code" style="padding:6px 10px">style.css <span class="ng" style="font-size:15px">変更あり</span></div></div>'
                '<div class="small muted" style="margin-top:10px"><code>git status</code>・<code>git diff</code><br>で確かめる</div>')
    stage = area('② ステージ', '次の記録に含める変更を置く場所',
                 '<div class="card white code" style="padding:6px 10px">main.ts</div>'
                 '<div class="small muted" style="margin-top:10px">記録したい変更だけを選んで載せる</div>')
    hist = area('③ 履歴（コミット）', 'メッセージ付きで記録したもの',
                '<div class="col" style="gap:6px;font-size:16px">'
                f'<div class="card green" style="padding:6px 10px"><span class="code b">a1b2c3d</span> 合計金額を計算する関数を追加</div>'
                '<div class="card white" style="padding:6px 10px"><span class="code">9f8e7d6</span> 最初のコミット</div></div>'
                '<div class="small muted" style="margin-top:10px"><code>git log</code> で見る</div>')
    return (f'<div class="title">変更を記録するまでの3つの段階</div>'
            f'<div class="row" style="gap:8px;align-items:center">{work}{arrow("right", 96, label="<code style=\'color:#1a9a50\'>git add</code>")}'
            f'{stage}{arrow("right", 110, label="<code style=\'color:#1a9a50\'>git commit</code>")}{hist}</div>')


@fig('x02-branch-merge', 1000)
def _():
    W = 900
    ym, yb = 70, 190
    main_x = [60, 180, 720]
    br_x = [320, 450, 580]
    s = []
    # 線
    s.append(f'<line x1="60" y1="{ym}" x2="{W - 60}" y2="{ym}" stroke="{BLUE}" stroke-width="5"/>')
    s.append(f'<path d="M180 {ym} C 240 {ym}, 250 {yb}, 320 {yb} H 580 C 650 {yb}, 660 {ym}, 720 {ym}" fill="none" stroke="{GREEN}" stroke-width="5"/>')
    for x in main_x:
        s.append(f'<circle cx="{x}" cy="{ym}" r="15" fill="#fff" stroke="{BLUE}" stroke-width="5"/>')
    s.append(f'<circle cx="720" cy="{ym}" r="15" fill="{BLUE}" stroke="{BLUE}" stroke-width="5"/>')
    for x in br_x:
        s.append(f'<circle cx="{x}" cy="{yb}" r="15" fill="#fff" stroke="{GREEN}" stroke-width="5"/>')
    s.append(f'<polygon points="{W - 60},{ym - 12} {W - 36},{ym} {W - 60},{ym + 12}" fill="{BLUE}"/>')
    # ラベル
    s.append(f'<text x="10" y="{ym - 30}" font-family="Noto Sans Mono CJK JP" font-size="20" font-weight="700" fill="{BLUE}">main</text>')
    s.append(f'<text x="320" y="{yb + 48}" font-family="Noto Sans Mono CJK JP" font-size="20" font-weight="700" fill="{GREEN_TEXT}">add-login</text>')
    s.append(f'<text x="450" y="{yb + 48}" font-size="18" fill="#4b5563">ログイン機能を作る（コミットを重ねる）</text>')
    s.append(f'<text x="180" y="{ym - 30}" text-anchor="middle" font-size="17" fill="#4b5563">ここから枝分かれ</text>')
    s.append(f'<text x="720" y="{ym - 30}" text-anchor="middle" font-size="17" font-weight="700" fill="{DARK}">合流（マージ）</text>')
    s.append(f'<text x="450" y="{ym - 30}" text-anchor="middle" font-size="17" fill="#4b5563">main は壊れないまま</text>')
    svg = f'<svg width="{W}" height="260">{"".join(s)}</svg>'
    cmds = f'''<div class="row" style="gap:18px;margin-top:4px;font-size:16.5px">
      <div class="card white" style="padding:8px 14px"><code>git switch -c add-login</code> 枝を作って移る</div>
      <div class="card white" style="padding:8px 14px"><code>git switch main</code> → <code>git merge add-login</code> 取り込む</div></div>'''
    return f'<div class="title">ブランチとマージ</div>{svg}{cmds}'


# ---------- x04 HTML / CSS ----------
@fig('x04-box-model', 980)
def _():
    def layer(label, value, color, fill, inner, pad, dashed=False):
        st = 'dashed' if dashed else 'solid'
        return f'''<div style="position:relative;border:2.5px {st} {color};background:{fill};border-radius:10px;padding:{pad}">
          <div style="position:absolute;top:6px;left:12px;font-size:16.5px;font-weight:700;color:{color}">{label}
          <span class="code" style="font-weight:500;font-size:16px;margin-left:6px">{value}</span></div>{inner}</div>'''
    content = f'<div style="background:#dbe8f8;border:2px solid {BLUE};border-radius:6px;padding:22px;text-align:center;font-weight:700;color:{BLUE}">content（中身）<div class="small" style="font-weight:500;color:#1f2937">文字や画像</div></div>'
    padding = layer('padding', '16px … 中身と枠線の間', GREEN_TEXT, '#e4f7ec', content, '40px 30px 26px')
    border = layer('border', '1px solid #ddd … 枠線', DARK, '#fff', padding, '40px 26px 22px')
    margin = layer('margin', '24px auto … 外側の余白（ほかの要素との間）', '#c27400', '#fff6e5', border, '40px 34px 30px', dashed=True)
    note = f'''<div class="card" style="margin-top:16px;font-size:16.5px"><span class="b">box-sizing: border-box</span> にすると、
      <code>width: 300px</code> が <span class="b">枠線まで含めた幅</span>（border の外側まで）になる。指定しないと中身だけの幅になり、padding と border の分だけ大きくなる</div>'''
    return f'<div class="title">ボックスモデル：要素は4層の箱</div>{margin}{note}'


@fig('x04-flexbox', 1000)
def _():
    item = lambda t, w: f'<div style="border:2px solid {BLUE};background:#dbe8f8;border-radius:6px;padding:8px 16px;font-weight:700;width:{w}">{t}</div>'
    before = f'''<div class="col" style="gap:8px;width:330px">
      <div class="sub">指定なし</div>
      <div style="border:2px dashed #9aa3ad;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px;align-items:flex-start">
        {item("ToDo", "auto")}{item("追加", "auto")}</div>
      <div class="small muted">要素は縦に積み重なる</div></div>'''
    after = f'''<div class="col" style="gap:8px;width:520px">
      <div class="sub"><code>display: flex</code></div>
      <div style="position:relative;padding:0 0 0 40px">
        <div style="border:2px solid {GREEN};border-radius:8px;padding:14px 12px;display:flex;justify-content:space-between;align-items:center;height:96px;background:#f6fdf9">
          <div style="border:2px solid {BLUE};background:#dbe8f8;border-radius:6px;padding:4px 16px;font-weight:700;font-size:22px">ToDo</div>
          <div style="flex:1;margin:0 10px;border-top:2px dashed #9aa3ad;position:relative;top:0"><div class="small muted center" style="margin-top:-24px">間を均等に</div></div>
          <div style="border:2px solid {BLUE};background:#dbe8f8;border-radius:6px;padding:4px 16px;font-weight:700">追加</div>
        </div>
        <div style="position:absolute;left:0;top:0;height:96px;display:flex;align-items:center">{arrow("vboth", 96, color="#c27400", thick=6, head=14)}</div>
      </div>
      <div style="padding-left:34px">{arrow("both", 486, color=GREEN, thick=6, head=14)}</div>
      <div class="small" style="padding-left:34px"><span class="ok">横方向（主軸）</span> <code>justify-content: space-between</code> 両端に寄せる<br>
        <span style="color:#c27400;font-weight:700">縦方向（交差軸）</span> <code>align-items: center</code> 中央にそろえる</div></div>'''
    return f'<div class="title">Flexbox：子要素を横に並べてそろえる</div><div class="row" style="align-items:flex-start;gap:40px">{before}{after}</div>'


# ---------- x05 DOM ----------
@fig('x05-dom-tree', 1080)
def _():
    html = '''<div class="card code" style="font-size:16px;line-height:1.75;width:330px;white-space:pre">&lt;<span class="k">html</span>&gt;
  &lt;<span class="k">head</span>&gt;
    &lt;<span class="k">title</span>&gt;買い物リスト&lt;/<span class="k">title</span>&gt;
  &lt;/<span class="k">head</span>&gt;
  &lt;<span class="k">body</span>&gt;
    &lt;<span class="k">h1</span>&gt;買い物リスト&lt;/<span class="k">h1</span>&gt;
    &lt;<span class="k">ul</span>&gt;
      &lt;<span class="k">li</span>&gt;りんご&lt;/<span class="k">li</span>&gt;
      &lt;<span class="k">li</span>&gt;牛乳&lt;/<span class="k">li</span>&gt;
    &lt;/<span class="k">ul</span>&gt;
    &lt;<span class="k">button</span>&gt;追加&lt;/<span class="k">button</span>&gt;
  &lt;/<span class="k">body</span>&gt;
&lt;/<span class="k">html</span>&gt;</div>'''
    # 木（上から下）
    N = {
        'document': (270, 30, 'document', ''), 'html': (270, 105, 'html', ''),
        'head': (100, 180, 'head', ''), 'body': (390, 180, 'body', ''),
        'title': (100, 260, 'title', '買い物リスト'),
        'h1': (240, 260, 'h1', '買い物リスト'), 'ul': (390, 260, 'ul', ''), 'button': (540, 260, 'button', '追加'),
        'li1': (330, 350, 'li', 'りんご'), 'li2': (450, 350, 'li', '牛乳'),
    }
    E = [('document', 'html'), ('html', 'head'), ('html', 'body'), ('head', 'title'), ('body', 'h1'),
         ('body', 'ul'), ('body', 'button'), ('ul', 'li1'), ('ul', 'li2')]
    s = []
    for a, b in E:
        ax, ay, _, _ = N[a]
        bx, by, _, _ = N[b]
        s.append(f'<path d="M{ax} {ay + 18} V{(ay + by) / 2} H{bx} V{by - 18}" fill="none" stroke="#9aa3ad" stroke-width="2"/>')
    for k, (x, y, tag, text) in N.items():
        w = 108 if tag != 'document' else 130
        fill, stroke = ('#1f2937', '#1f2937') if k == 'document' else ('#ebf2f9', BLUE)
        tc = '#fff' if k == 'document' else BLUE
        s.append(f'<rect x="{x - w / 2}" y="{y - 18}" width="{w}" height="36" rx="8" fill="{fill}" stroke="{stroke}" stroke-width="2"/>')
        s.append(f'<text x="{x}" y="{y + 6}" text-anchor="middle" font-family="Noto Sans Mono CJK JP" font-size="18" font-weight="700" fill="{tc}">{tag}</text>')
        if text:
            s.append(f'<text x="{x}" y="{y + 40}" text-anchor="middle" font-size="16" fill="#4b5563">「{text}」</text>')
    tree = f'<svg width="610" height="400">{"".join(s)}</svg>'
    return (f'<div class="title">DOM：HTML をオブジェクトの木として持つ</div>'
            f'<div class="row" style="gap:6px;align-items:center">{html}{arrow("right", 70, label="読み込む")}{tree}</div>'
            f'<div class="small muted" style="margin-top:4px">1つ1つの箱がオブジェクト。TypeScript から読み書きすると、ページを読み込み直さずに画面が変わる</div>')


# ---------- x06 Web の仕組み ----------
@fig('x06-client-server', 1080)
def _():
    client = f'''<div class="card" style="width:290px;text-align:center">{icon('pc')}
      <div class="sub" style="margin:4px 0">クライアント</div><div class="small muted">お願いする側<br>（ブラウザ、スマホのアプリ）</div></div>'''
    server = f'''<div class="card" style="width:290px;text-align:center">{icon('server')}
      <div class="sub" style="margin:4px 0">サーバー</div><div class="small muted">お願いに応えて<br>データを返すコンピュータ</div></div>'''
    mid = f'''<div class="col" style="gap:26px;width:380px">
      <div><div class="row" style="justify-content:space-between"><span class="b" style="color:{BLUE}">リクエスト</span><code>GET /products</code></div>
        {arrow("right", 380, color=BLUE)}<div class="small muted">「/products のページをください」</div></div>
      <div><div class="row" style="justify-content:space-between"><span class="ok">レスポンス</span><code>200 OK</code></div>
        {arrow("left", 380)}<div class="small muted" style="text-align:right">「はい、HTML です」</div></div></div>'''
    return (f'<div class="title">クライアントとサーバー</div><div class="row" style="gap:24px">{client}{mid}{server}</div>'
            f'<div class="small muted center" style="margin-top:14px">このやり取りの決まりが <span class="b" style="color:#1f2937">HTTP</span></div>')


@fig('x06-url-parts', 1060)
def _():
    parts = [('https', '://', 'スキーム', '通信の方法', '#7c3aed'),
             ('shop.example.com', '', 'ホスト名', 'どのサーバーか', BLUE),
             (':443', '', 'ポート', 'サーバーの窓口', '#0e7490'),
             ('/products/42', '', 'パス', 'サーバーの中の場所', GREEN_TEXT),
             ('?color=red&amp;size=M', '', 'クエリ', '追加の条件', '#c27400'),
             ('#reviews', '', 'フラグメント', 'ページの中の位置', '#b42318')]
    cells = []
    for text, after, name, desc, color in parts:
        low = name == 'ポート'
        cells.append(f'''<div style="display:flex;flex-direction:column;align-items:stretch">
          <div class="code" style="font-size:23px;font-weight:700;color:{color};white-space:nowrap;padding:0 1px">{text}<span style="color:#9aa3ad">{after}</span></div>
          <div style="height:12px;border:2.5px solid {color};border-top:none;border-radius:0 0 6px 6px;margin:2px 3px 0"></div>
          <div style="position:relative;height:{118 if low else 64}px">{f'<div style="position:absolute;left:50%;top:2px;height:56px;border-left:2px solid {color}"></div>' if low else ''}<div style="position:absolute;left:50%;transform:translateX(-50%);width:170px;text-align:center;margin-top:{62 if low else 8}px">
          <div class="b" style="color:{color};font-size:16px">{name}</div>
          <div class="small muted" style="line-height:1.35">{desc}</div></div></div></div>''')
    return f'<div class="title">URL の各部分</div><div class="row" style="gap:0;align-items:flex-start;justify-content:center">{"".join(cells)}</div>'


if __name__ == '__main__':
    render(sys.argv[1:] or None)
