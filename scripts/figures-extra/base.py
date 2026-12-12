"""周辺知識編の図を HTML で組み、Playwright で 2 倍の PNG に書き出す共通部品。
使い方：pip install playwright && playwright install chromium のあと、
  python3 scripts/figures-extra/figs1.py               # figs1.py の図をすべて書き出す
  python3 scripts/figures-extra/figs3.py x14-session   # 1枚だけ書き出す
書き出したサイズ（等倍）を、MDX の <Figure width height> に合わせること。
フォント：Noto Sans CJK JP / Noto Sans Mono CJK JP
スタイルは既存の x26-ai-dev-flow.png（グレーのカード・緑のアクセント・濃紺のピル）と
TypeScript編の図（白地・緑ヘッダーの表・緑/赤の太矢印・コードは等幅で色分け）に合わせる。"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parents[2] / 'src/content/extra/figures'
GREEN = '#26c96e'
GREEN_TEXT = '#1a9a50'
RED = '#e5484d'
BLUE = '#2f6fc6'
DARK = '#1f2937'

CSS = f"""
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: #fff; }}
.fig {{ display: inline-block; background: #fff; color: #1f2937; padding: 28px 32px 32px;
  font-family: 'Noto Sans CJK JP', 'Noto Sans JP', sans-serif; font-size: 19px; line-height: 1.5; }}
.title {{ color: {GREEN_TEXT}; font-weight: 700; font-size: 25px; margin: 0 0 22px; }}
.sub {{ font-weight: 700; font-size: 19px; margin: 0 0 10px; }}
.muted {{ color: #6b7280; }}
.small {{ font-size: 16px; }}
.code, code {{ font-family: 'Noto Sans Mono CJK JP', monospace; }}
code {{ background: #eef1f4; border-radius: 5px; padding: 1px 6px; font-size: 0.92em; }}
.card {{ background: #f3f4f6; border: 1.5px solid #dee1e4; border-radius: 12px; padding: 14px 18px; }}
.card.white {{ background: #fff; }}
.card.green {{ border: 2.5px solid {GREEN}; background: #fff; }}
.card.good {{ background: #eafaf0; border-color: {GREEN}; }}
.card.bad {{ background: #fdecec; border-color: {RED}; }}
.card.blue {{ background: #ebf2f9; border-color: #b9d0ee; }}
.card.dash {{ border-style: dashed; background: #fff; }}
.pill {{ display: inline-block; background: {DARK}; color: #fff; border-radius: 999px; padding: 3px 14px;
  font-weight: 700; font-size: 16px; white-space: nowrap; }}
.pill.green {{ background: {GREEN}; }}
.pill.red {{ background: {RED}; }}
.pill.blue {{ background: {BLUE}; }}
.pill.line {{ background: #fff; color: {BLUE}; border: 1.5px solid {BLUE}; }}
.num {{ display: inline-grid; place-items: center; width: 30px; height: 30px; border-radius: 50%;
  background: {GREEN}; color: #fff; font-weight: 700; font-size: 16px; flex-shrink: 0; }}
.num.blue {{ background: {BLUE}; }}
.num.gray {{ background: #9aa3ad; }}
.ok {{ color: {GREEN_TEXT}; font-weight: 700; }}
.ng {{ color: {RED}; font-weight: 700; }}
.b {{ font-weight: 700; }}
.k {{ color: {BLUE}; }} .s {{ color: #b42318; }} .n {{ color: #067a52; }} .c {{ color: #8a94a0; }}
.row {{ display: flex; align-items: center; gap: 16px; }}
.col {{ display: flex; flex-direction: column; gap: 12px; }}
.center {{ text-align: center; }}
.grid {{ display: grid; gap: 16px; }}
table.t {{ border-collapse: collapse; font-size: 18px; }}
table.t th {{ background: {GREEN}; color: #fff; font-weight: 700; padding: 8px 16px; border: 2px solid #fff; }}
table.t td {{ padding: 8px 16px; border: 1.5px solid #c9ced4; background: #fff; }}
.arrow {{ display: inline-flex; align-items: center; justify-content: center; gap: 6px; color: {GREEN_TEXT};
  font-weight: 700; font-size: 16px; }}
"""


def arrow(direction='right', length=56, color=GREEN, label='', thick=10, head=22, label_side='top'):
    """太い矢印（SVG）。direction: right / left / down / up / both（左右）"""
    if direction in ('right', 'left', 'both'):
        w, h = length, head + 4
        y = h / 2
        if direction == 'right':
            d = f'M0 {y - thick/2} H{w - head} V{y - head/2} L{w} {y} L{w - head} {y + head/2} V{y + thick/2} H0 Z'
        elif direction == 'left':
            d = f'M{w} {y - thick/2} H{head} V{y - head/2} L0 {y} L{head} {y + head/2} V{y + thick/2} H{w} Z'
        else:
            d = (f'M{head} {y - thick/2} H{w - head} V{y - head/2} L{w} {y} L{w - head} {y + head/2} V{y + thick/2} '
                 f'H{head} V{y + head/2} L0 {y} L{head} {y - head/2} Z')
    else:
        w, h = head + 4, length
        x = w / 2
        if direction == 'vboth':
            d = (f'M{x - thick/2} {head} V{h - head} H{x - head/2} L{x} {h} L{x + head/2} {h - head} H{x + thick/2} '
                 f'V{head} H{x + head/2} L{x} 0 L{x - head/2} {head} Z')
        elif direction == 'down':
            d = f'M{x - thick/2} 0 V{h - head} H{x - head/2} L{x} {h} L{x + head/2} {h - head} H{x + thick/2} V0 Z'
        else:
            d = f'M{x - thick/2} {h} V{head} H{x - head/2} L{x} 0 L{x + head/2} {head} H{x + thick/2} V{h} Z'
    svg = f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}"><path d="{d}" fill="{color}"/></svg>'
    if not label:
        return f'<span class="arrow">{svg}</span>'
    col = 'column' if direction in ('right', 'left', 'both') else 'row'
    lab = f'<span style="color:{color if color != GREEN else GREEN_TEXT}">{label}</span>'
    inner = (lab + svg) if label_side in ('top', 'left') else (svg + lab)
    return f'<span class="arrow" style="flex-direction:{col}">{inner}</span>'


def line_arrow(direction='right', length=60, color='#6b7280', label='', dashed=False, width=2.5):
    """細い線の矢印（やり取りの向きなど）"""
    dash = 'stroke-dasharray="6 5"' if dashed else ''
    if direction in ('right', 'left'):
        w, h = length, 14
        x1, x2 = (0, w - 2) if direction == 'right' else (w, 2)
        tip = f'{x2},{h/2} {x2 - 12 if direction == "right" else x2 + 12},{h/2 - 6} {x2 - 12 if direction == "right" else x2 + 12},{h/2 + 6}'
        svg = (f'<svg width="{w}" height="{h}"><line x1="{x1}" y1="{h/2}" x2="{x2 - (10 if direction == "right" else -10)}" y2="{h/2}" '
               f'stroke="{color}" stroke-width="{width}" {dash}/><polygon points="{tip}" fill="{color}"/></svg>')
    else:
        w, h = 14, length
        y1, y2 = (0, h - 2) if direction == 'down' else (h, 2)
        tip = f'{w/2},{y2} {w/2 - 6},{y2 - 12 if direction == "down" else y2 + 12} {w/2 + 6},{y2 - 12 if direction == "down" else y2 + 12}'
        svg = (f'<svg width="{w}" height="{h}"><line x1="{w/2}" y1="{y1}" x2="{w/2}" y2="{y2 - (10 if direction == "down" else -10)}" '
               f'stroke="{color}" stroke-width="{width}" {dash}/><polygon points="{tip}" fill="{color}"/></svg>')
    if not label:
        return svg
    return f'<span class="arrow" style="flex-direction:column;color:{color};font-weight:500">{label}{svg}</span>'


FIGS = {}


def fig(name, width):
    """@fig('x01-path-tree', 1000) のように付けて、HTML を返す関数を登録する"""
    def deco(fn):
        FIGS[name] = (width, fn)
        return fn
    return deco


def render(names=None):
    sizes = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1400, 'height': 900}, device_scale_factor=2)
        for name, (width, fn) in FIGS.items():
            if names and name not in names:
                continue
            html = f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>' \
                   f'<div class="fig" id="fig" style="width:{width}px">{fn()}</div></body></html>'
            pg.set_content(html)
            pg.evaluate('document.fonts.ready')
            box = pg.locator('#fig').bounding_box()
            w, h = round(box['width']), round(box['height'])
            # 高さを偶数 px にそろえる（2 倍で書き出したときに等倍のサイズが整数になるように）
            pg.evaluate(f"document.getElementById('fig').style.height = '{h + (h % 2)}px'")
            h = h + (h % 2)
            pg.locator('#fig').screenshot(path=str(OUT / f'{name}.png'))
            sizes[name] = (w, h)
            print(f'{name}: {w}x{h}')
        b.close()
    return sizes


def icon(kind, size=56, color='#4b5563'):
    """簡単な線画のアイコン"""
    c = color
    if kind == 'pc':
        body = (f'<rect x="6" y="8" width="44" height="30" rx="3" fill="#fff" stroke="{c}" stroke-width="3"/>'
                f'<path d="M22 38 v8 M34 38 v8 M16 47 h24" stroke="{c}" stroke-width="3" stroke-linecap="round"/>')
    elif kind == 'phone':
        body = (f'<rect x="16" y="4" width="24" height="46" rx="5" fill="#fff" stroke="{c}" stroke-width="3"/>'
                f'<path d="M25 44 h6" stroke="{c}" stroke-width="3" stroke-linecap="round"/>')
    elif kind == 'server':
        body = ''.join(f'<rect x="8" y="{6 + i * 15}" width="40" height="12" rx="3" fill="#fff" stroke="{c}" stroke-width="3"/>'
                       f'<circle cx="16" cy="{12 + i * 15}" r="2" fill="{c}"/>' for i in range(3))
    elif kind == 'db':
        body = (f'<ellipse cx="28" cy="12" rx="18" ry="6" fill="#fff" stroke="{c}" stroke-width="3"/>'
                f'<path d="M10 12 v30 a18 6 0 0 0 36 0 v-30" fill="#fff" stroke="{c}" stroke-width="3"/>'
                f'<path d="M10 27 a18 6 0 0 0 36 0" fill="none" stroke="{c}" stroke-width="3"/>')
    elif kind == 'person':
        body = (f'<circle cx="28" cy="17" r="9" fill="#fff" stroke="{c}" stroke-width="3"/>'
                f'<path d="M11 49 a17 15 0 0 1 34 0" fill="#fff" stroke="{c}" stroke-width="3"/>')
    elif kind == 'evil':
        body = (f'<circle cx="28" cy="17" r="9" fill="#fdecec" stroke="{RED}" stroke-width="3"/>'
                f'<path d="M11 49 a17 15 0 0 1 34 0" fill="#fdecec" stroke="{RED}" stroke-width="3"/>'
                f'<path d="M22 15 l4 2 M34 15 l-4 2" stroke="{RED}" stroke-width="2.5" stroke-linecap="round"/>')
    elif kind == 'file':
        body = f'<path d="M14 6 h20 l10 10 v34 h-30 z" fill="#fff" stroke="{c}" stroke-width="3"/><path d="M34 6 v10 h10" fill="none" stroke="{c}" stroke-width="3"/>'
    elif kind == 'key':
        body = (f'<circle cx="18" cy="28" r="9" fill="#fff" stroke="{c}" stroke-width="3"/>'
                f'<path d="M27 28 h20 M40 28 v7 M46 28 v6" stroke="{c}" stroke-width="3" stroke-linecap="round"/>')
    elif kind == 'robot':
        body = (f'<rect x="10" y="16" width="36" height="28" rx="7" fill="#fff" stroke="{c}" stroke-width="3"/>'
                f'<circle cx="21" cy="29" r="3" fill="{c}"/><circle cx="35" cy="29" r="3" fill="{c}"/>'
                f'<path d="M28 16 v-7" stroke="{c}" stroke-width="3"/><circle cx="28" cy="7" r="3" fill="{c}"/>')
    elif kind == 'globe':
        body = (f'<circle cx="28" cy="28" r="20" fill="#fff" stroke="{c}" stroke-width="3"/>'
                f'<ellipse cx="28" cy="28" rx="9" ry="20" fill="none" stroke="{c}" stroke-width="2.5"/>'
                f'<path d="M8 28 h40 M12 18 h32 M12 38 h32" stroke="{c}" stroke-width="2.5"/>')
    else:
        body = ''
    return f'<svg width="{size}" height="{size}" viewBox="0 0 56 56">{body}</svg>'


def seq(lanes, steps, width, lane_w=200, row_h=64, top=136):
    """シーケンス図。lanes: [(名前, アイコン, 色)]、steps: 
       ('msg', from, to, ラベル, 補足, 色) / ('note', lane, 文字, 色) / ('gap', 高さ)"""
    n = len(lanes)
    xs = [lane_w / 2 + i * (width - lane_w) / (n - 1) for i in range(n)]
    y = top
    body = []
    rows = []
    for st in steps:
        if st[0] == 'gap':
            y += st[1]
            continue
        if st[0] == 'msg':
            _, a, b, label, sub, color = st
            x1, x2 = xs[a], xs[b]
            d = 1 if x2 > x1 else -1
            body.append(f'<line x1="{x1 + d * 8}" y1="{y}" x2="{x2 - d * 18}" y2="{y}" stroke="{color}" stroke-width="3.5"/>'
                        f'<polygon points="{x2 - d * 6},{y} {x2 - d * 20},{y - 8} {x2 - d * 20},{y + 8}" fill="{color}"/>')
            cx = (x1 + x2) / 2
            rows.append(f'<div style="position:absolute;left:{min(x1, x2) + 14}px;width:{abs(x2 - x1) - 28}px;top:{y - 34}px;text-align:center;font-size:17px;line-height:1.3">'
                        f'<span style="background:#fff;padding:0 6px;font-weight:700;color:{color}">{label}</span></div>')
            if sub:
                rows.append(f'<div style="position:absolute;left:{min(x1, x2) + 14}px;width:{abs(x2 - x1) - 28}px;top:{y + 8}px;text-align:center;font-size:15.5px;color:#4b5563;line-height:1.35">{sub}</div>')
            y += row_h
        elif st[0] == 'note':
            _, lane, text, color = st
            lines_n = text.count('<br>') + 1
            nh = 18 + 23 * lines_n
            rows.append(f'<div style="position:absolute;left:{xs[lane] - lane_w / 2 + 8}px;width:{lane_w - 16}px;top:{y - 30}px;'
                        f'background:#fff;border:2px solid {color};border-radius:10px;padding:6px 10px;font-size:16px;text-align:center;line-height:1.4">{text}</div>')
            y += nh + 46
    height = y - row_h / 2 + 20
    heads = ''.join(
        f'<div style="position:absolute;left:{x - lane_w / 2}px;width:{lane_w}px;top:0;text-align:center">{icon(ic, 46, col)}'
        f'<div style="font-weight:700;font-size:17px;color:{col}">{name}</div></div>' for (name, ic, col), x in zip(lanes, xs))
    lines = ''.join(f'<line x1="{x}" y1="{top - 22}" x2="{x}" y2="{height}" stroke="#c9ced4" stroke-width="2" stroke-dasharray="6 6"/>' for x in xs)
    return (f'<div style="position:relative;width:{width}px;height:{height + 10}px">{heads}'
            f'<svg style="position:absolute;left:0;top:0" width="{width}" height="{height + 10}">{lines}{"".join(body)}</svg>{"".join(rows)}</div>')
