"""章 5 確率と計算の中身 (5-1〜5-34 = scenes.md の章 5: 抽選の木 → 結晶 → 式 → 当てはめ → 主役 → 結晶の覚悟 → 買って打つ道)。

- 図は全部ここで描いた物 (木の線は SVG、札は HTML)。率の札は RATE の表から引くので、決まったら数だけ差し替えられる。どの率にも「推定」。
- 数は script-all.md の「数字の出どころ」と画面・絵の欄のまま (声は丸める所があるが、画面は 18.67・4.67・+4.26 など正しい数)。
- 天秤の画面は本番 v1.0.57 の撮影 (kit.shot、右下に「この値段は例」)。5-25 は道の一覧 3 行、5-34 は「品質 23% を買って結晶」の行を光らせる。
"""

from anim_kit import P, ic
from kit import BLUE, GOLD, GREEN, RED, big, box, chdoor, chip, shot, slides_of, stamp, xmark
from shots import ROUTE_COLS, ROUTE_ROWS, Grid, note

S = slides_of("5")
GRAY = "#8a8478"
LINE = "#b08d45"
EST = '<span style="font-size:.62em;color:#cdbf9f;margin-left:8px">(推定)</span>'

# 率の札 (推定)。決まったらここだけ差し替える
RATE = {
    "branch": "25%",        # 4 系統の 1 つ
    "lv1": "12.5%",         # レベル +1 = 1/4 × 1/2
    "lv1_n": "8 回に 1 回",
    "q23": "約 1.1%",       # 品質 23% = 1/4 × 1/23
    "q23_n": "92 回に 1 回",
    "break": "50%",         # 結晶で壊れる
    "stay": "50%",
    "c23": "25%",           # 23% に結晶 → 完成品
    "c23_n": "4 回に 1 回",
    "clv": "約 2.2%",       # レベル +1 に結晶 → 完成品 = 1/2 × 1/23
    "clv_n": "46 回に 1 回",
    "miss": "25%",
}

# 天秤の道の一覧 (vaal-full.png の「選んだ道」の 3 行と予算の段)。幅 1500 で置く
ROUTES_BOX = (250, 935, 1700, 1130)
SHOT_W = 1500
SHOT_S = SHOT_W / (ROUTES_BOX[2] - ROUTES_BOX[0])


def lines(segs: list[tuple[int, int, int, int]], color: str = LINE, width: int = 4, **kw) -> str:
    """木の線 (SVG)。segs = 画面の座標の (x1, y1, x2, y2)。札に重なるので ok の印"""
    x0, y0 = min(min(s[0], s[2]) for s in segs) - 6, min(min(s[1], s[3]) for s in segs) - 6
    x1, y1 = max(max(s[0], s[2]) for s in segs) + 6, max(max(s[1], s[3]) for s in segs) + 6
    ls = "".join(f'<line x1="{a - x0}" y1="{b - y0}" x2="{c - x0}" y2="{d - y0}" stroke="{color}" stroke-width="{width}" stroke-linecap="round"/>'
                 for a, b, c, d in segs)
    kw = {"fx": "wipe", "d": 0.5, "se": "none", "ok": "木の線", **kw}
    return P(f'<svg width="{x1 - x0}" height="{y1 - y0}" style="display:block;overflow:visible">{ls}</svg>', x0, y0, **kw)


def node(name: str, rate: str, x: int, y: int, w: int, color: str = GOLD, size: int = 34, **kw) -> str:
    """木の札 (名前 + 下に率)。rate が "" なら 1 行"""
    r = f'<div style="font-size:{int(size * .8)}px;color:{color};margin-top:2px">{rate}</div>' if rate else ""
    kw = {"fx": "pop", "d": 0.4, "se": "none", **kw}
    return P(f'<div class=serif style="width:{w}px;text-align:center;border:3px solid {color};border-radius:14px;background:rgba(20,16,11,.92);'
             f'box-shadow:0 0 18px {color}55;padding:10px 12px;font-size:{size}px;font-weight:900;color:#f0e2bd;line-height:1.3">{name}{r}</div>', x, y, **kw)


def cells(x: int, y: int, stride: int, cell: int, h: int, fs: int, **kw) -> str:
    """品質 1〜23% の 23 本の細い枝の先 (マス 23 個)"""
    inner = "".join(f'<div style="position:absolute;left:{i * stride}px;top:0;width:{cell}px;height:{h}px;border:2px solid #5a4a30;border-radius:6px;'
                    f'background:#1a140e;display:flex;align-items:center;justify-content:center;font-size:{fs}px;font-weight:900;color:#cdbf9f">{i + 1}</div>'
                    for i in range(23))
    kw = {"fx": "fade", "d": 0.5, "se": "none", **kw}
    return P(f'<div style="position:relative;width:{22 * stride + cell}px;height:{h}px">{inner}</div>', x, y, **kw)


def gold_cell(x: int, y: int, stride: int, cell: int, h: int, fs: int, **kw) -> str:
    """23 本の中の 23% だけ金色に (マスの上に重ねる)"""
    kw = {"fx": "pop", "d": 0.4, "ok": "23% のマスを金色に (マスに重ねる)", "pulse": True, **kw}
    return P(f'<div style="width:{cell}px;height:{h}px;border:2px solid #fff3c0;border-radius:6px;background:{GOLD};box-shadow:0 0 24px {GOLD};'
             f'display:flex;align-items:center;justify-content:center;font-size:{fs}px;font-weight:900;color:#111">23</div>', x + 22 * stride, y, **kw)


def fan(sx: int, sy: int, x: int, y: int, stride: int, cell: int, **kw) -> str:
    """品質の枝から 23 本の細い枝"""
    return lines([(sx, sy, x + i * stride + cell // 2, y) for i in range(23)], width=2, **kw)


def label(text: str, x: int, y: int, w: int, size: int = 34, color: str = "#f0e2bd", **kw) -> str:
    """棒の上の数・下の名前 (真ん中そろえの字だけ)"""
    kw = {"fx": "fade", "d": 0.3, "se": "none", **kw}
    return P(f'<div class=serif style="width:{w}px;text-align:center;font-size:{size}px;font-weight:900;color:{color};text-shadow:0 2px 0 #000">{text}</div>',
             x, y, **kw)


def ask(x: int, y: int, size: int = 120, **kw) -> str:
    """「？」"""
    kw = {"fx": "pop", "d": 0.4, "se": "none", **kw}
    return P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:#ffe27a;line-height:1;text-shadow:0 0 30px #b08d45">？</div>', x, y, **kw)


def glow(x: int, y: int, w: int, h: int, color: str = GOLD, **kw) -> str:
    """光る枠 (札・行に重ねる)"""
    kw = {"fx": "fade", "d": 0.3, "se": "none", "pulse": True, "ok": "光る枠 (札に重ねる)", **kw}
    return P(f'<div style="width:{w}px;height:{h}px;border:4px solid {color};border-radius:12px;box-shadow:0 0 26px {color},inset 0 0 18px {color}88"></div>', x, y, **kw)


def bar(x: int, top: int, bottom: int, w: int, color: str, **kw) -> str:
    kw = {"fx": "fade", "d": 0.5, "se": "none", **kw}
    return P(f'<div style="width:{w}px;height:{bottom - top}px;background:linear-gradient({color},{color}aa);border:2px solid {color};border-radius:4px;'
             f'box-shadow:0 0 20px {color}88"></div>', x, top, **kw)


def seg(text: str, x: int, y: int, w: int, color: str, fg: str = "#111", inner: str = "", **kw) -> str:
    """結晶の 50%・25%・25% の帯の 1 つ"""
    kw = {"fx": "wipe", "d": 0.5, "se": "none", **kw}
    return P(f'<div class=serif style="position:relative;width:{w}px;height:110px;background:{color};border-radius:10px;box-shadow:0 0 24px {color}88;'
             f'display:flex;align-items:center;justify-content:center;font-size:38px;font-weight:900;color:{fg}">{inner}{text}</div>', x, y, **kw)


def rgrid(x: int, y: int) -> Grid:
    """天秤の道の一覧 3 行を大きく (名前・最も得・収支の列だけ、ブラック 12-28 ②)"""
    return Grid(ROUTE_COLS, ROUTE_ROWS, x=x, y=y, scale=2.4)


def routes(x: int, y: int, **kw) -> str:
    """天秤の道の一覧 (3 行)"""
    return rgrid(x, y).html(**{"fx": "fade", "d": 0.4, **kw})


def route_row(x: int, y: int, row_y: int) -> tuple[int, int, int, int]:
    """撮影の中の行 (撮影の y = row_y、行の高さ約 36) の画面の箱 (x, y, 幅, 高さ)"""
    top = y + 3 + int((row_y - 18 - ROUTES_BOX[1]) * SHOT_S)
    return x + 22, top - 4, SHOT_W - 40, int(36 * SHOT_S) + 8


# ---- 5-1 扉
S1_DOOR = S("5-01-door", "", "5-1", "5-1", lambda w: [
    *chdoor("⑤", "確率と計算の中身", "ここの率は 全部 天秤の推定", "#9a6ad0"),
    chip("率は公開されていない → 推定", 1180, 760, "#2a3b5c", fg="#cfe0ff", size=36, L=0, o=w(0, "公開"), fx="fade", d=0.4),
])

# ---- 5-2〜5-7 ヴァールオーブの抽選の木
NY = [215, 375, 535, 695]  # 4 本の枝の札の上 (高さ約 102)
CX, CY, CS, CC, CH = 920, 690, 40, 36, 60  # 品質の 23 本の先のマス
S2_TREE = S("5-02-tree", "ヴァールオーブの中身", "5-2", "5-7", lambda w: [
    P(f'<div class=serif style="width:320px;text-align:center;border:4px solid {RED};border-radius:18px;background:rgba(30,12,10,.92);'
      f'box-shadow:0 0 26px {RED}66;padding:16px 10px">'
      f'<div style="font-size:36px;font-weight:900;color:#ffe2d8;margin-top:6px">ヴァールオーブ</div></div>', 60, 600, L=0, o=0.1, fx="pop", d=0.4),
    ic("vaal", 120, 160, 460, L=0, o=0.1, fx="pop", d=0.4, se="none"),
    lines([(380, 640, 480, y + 51) for y in NY], L=0, o=w(0, "4 つ")),
    node("変化なし", RATE["branch"] + EST, 480, NY[0], 340, GRAY, L=0, o=w(0, "変化なし")),
    node("レベル ±1", RATE["branch"] + EST, 480, NY[1], 340, GREEN, L=0, o=w(0, "レベル")),
    node("品質", RATE["branch"] + EST, 480, NY[2], 340, BLUE, L=0, o=w(0, "品質")),
    node("ソケット ±1", RATE["branch"] + EST, 480, NY[3], 340, GOLD, L=0, o=w(0, "ソケット")),
    glow(474, NY[0] - 6, 352, 114 + 3 * 160, GOLD, L=0, o=w(0, "4 分の 1"), to=None, pulse=False, ok="4 本の 1/4 を囲む枠", out_L=1, out_o=0.0),
    # 5-3 レベルの枝 → +1 / −1
    lines([(820, NY[1] + 51, 940, 341), (820, NY[1] + 51, 940, 461)], L=1, o=w(1, "上がる", -0.2)),
    node("レベル +1", RATE["lv1"] + EST, 940, 290, 300, GREEN, L=1, o=w(1, "上がる")),
    node("レベル −1", RATE["lv1"], 940, 410, 300, GRAY, L=1, o=w(1, "下がる")),
    chip(f"{RATE['lv1_n']} (推定)", 1270, 312, GREEN, size=36, L=1, o=w(1, "8 回")),
    # 5-4 品質の枝 → 23 本
    fan(820, NY[2] + 51, CX, CY, CS, CC, L=2, o=w(2, "1%", -0.2)),
    cells(CX, CY, CS, CC, CH, 18, L=2, o=w(2, "1%")),
    # 5-5・5-6 20% が 1% に化ける
    chip("品質 20%", 1260, 440, BLUE, size=40, L=3, o=w(3, "品質 20%")),
    P('<div style="font-size:60px;font-weight:900;color:#ff5a4a;line-height:1;font-family:sans-serif">→</div>', 1560, 440, L=3, o=w(3, "1%", -0.2), fx="fade", d=0.3, se="none"),
    chip("1%", 1660, 440, RED, fg="#fff", size=40, L=3, o=w(3, "1%"), out_L=4, out_o=0.0),
    chip("1%", 1660, 440, RED, fg="#fff", size=40, L=4, o=0.0, fx="shake", ok="同じ 1% の札が震える (入れ替え)", se="none"),
    # 5-7 23% だけ金色
    gold_cell(CX, CY, CS, CC, CH, 18, L=5, o=w(5, "23% は")),
    chip(f"23% = 1/4 × 1/23 ≒ {RATE['q23']}・{RATE['q23_n']} (推定)", CX, 775, GOLD, size=32, L=5, o=w(5, "92 回")),
])

# ---- 5-8〜5-10 コラプトの結晶
S3_CRYSTAL = S("5-08-crystal", "コラプトの結晶", "5-8", "5-10", lambda w: [
    ic("crystallised_corruption", 200, 160, 250, L=0, o=0.1, fx="pop", d=0.4, se="none"),
    P(f'<svg width="320" height="320" viewBox="0 0 320 320"><circle cx="160" cy="160" r="130" fill="none" stroke="{RED}" stroke-width="8"/>'
      f'<circle cx="160" cy="160" r="152" fill="none" stroke="{RED}" stroke-width="6" stroke-dasharray="18 10"/></svg>', 100, 190,
      L=0, o=w(0, "二重コラプト", -0.3), fx="zoom", d=0.5, ok="結晶を囲む二重の赤い輪", se="none"),
    P('<div style="width:1340px;border:3px solid #8a7a5a;border-radius:10px;background:rgba(8,7,10,.95);padding:20px 30px;box-shadow:0 0 30px #000">'
      '<div class=serif style="font-size:40px;font-weight:900;color:#ffe27a">コラプトの結晶</div>'
      '<div style="font-size:32px;font-weight:700;color:#d8c8a4;line-height:1.5;margin-top:8px">コラプト状態のスキルジェムを予測不可能に変化させるか、<br>または破壊する。</div></div>',
      480, 220, L=0, o=w(0, "結晶は"), fx="up", d=0.4),
    chip("もう一度コラプト → 二重コラプト", 480, 440, RED, fg="#fff", size=40, L=0, o=w(0, "二重コラプト")),
    # 5-9 半分は壊れて消える
    seg(f"壊れて消える {RATE['break']}{EST}", 160, 580, 760, RED, fg="#fff", L=1, o=0.1,
        inner=ic("SkillGemSpark_gem", 80, 24, 15, L=1, o=w(1, "壊れて"), fx="break", se="none")),
    seg(f"残る {RATE['stay']}{EST}", 944, 580, 760, GRAY, fg="#fff", L=1, o=0.4),
    # 5-10 残ったら？
    ask(1270, 740, 100, L=2, o=0.1),
])

# ---- 5-11〜5-16 23% に打つ / レベル +1 に打つ
RC = (1000, 530, 36, 32, 56)  # 右の木の 23 本のマス (x, y, 間, 幅, 高さ)
S4_TREES = S("5-11-trees", "結晶を打つと", "5-11", "5-16", lambda w: [
    # 左: 品質 23% のジェム
    box("品質 23% のジェム", 120, 215, 620, BLUE, size=44, sub="品質 23% は動かない (固定)", L=0, o=0.9, fx="up", se="none"),
    lines([(430, 365, 250, 400), (430, 365, 690, 400)], L=0, o=w(0, "残って", -0.2)),
    node(f"壊れる {RATE['break']}", "", 80, 400, 340, RED, L=0, o=w(0, "残って")),
    node(f"残る {RATE['stay']}", "", 520, 400, 340, GRAY, L=0, o=w(0, "残って", 0.2)),
    chip("動くのはレベルだけ", 120, 300 + 230, GREEN, size=34, L=0, o=w(0, "レベル"), out_L=1, out_o=0.0),
    ask(640, 525, 80, L=1, o=0.1, out_L=2, out_o=0.0),
    lines([(690, 474, 570, 520), (690, 474, 790, 520)], L=2, o=w(2, "上がる", 0.3)),
    node("上がる", "", 470, 520, 200, GREEN, L=2, o=w(2, "上がる", 0.45)),
    node("下がる", "", 690, 520, 200, GRAY, L=2, o=w(2, "下がる", 0.3)),
    chip(f"当たり {RATE['c23']} = {RATE['c23_n']} (推定)", 120, 630, GREEN, size=38, L=2, o=w(2, "4 回")),
    # 右: レベル +1 のジェム (5-14 結晶が近づく)
    box("レベル +1 のジェム", 1040, 215, 620, GREEN, size=44, sub="レベルは動かない (固定)", L=3, o=0.1, fx="up", se="none"),
    ic("crystallised_corruption", 100, 1700, 230, L=3, o=w(3, "結晶"), fx="move", d=0.8, style="--dx:120px;--dy:300px", se="none"),
    xmark(1720, 230, 90, L=4, o=w(4, "打たない"), ok="結晶に打つ ✕"),
    lines([(1350, 365, 1170, 400), (1350, 365, 1590, 400)], L=4, o=w(4, "残っても", -0.2)),
    node(f"壊れる {RATE['break']}", "", 1000, 400, 340, RED, L=4, o=w(4, "残っても")),
    node(f"残る {RATE['stay']}", "", 1420, 400, 340, GRAY, L=4, o=w(4, "残っても", 0.2)),
    fan(1590, 474, *RC[:2], RC[2], RC[3], L=4, o=w(4, "1% から", -0.2)),
    cells(*RC, 16, L=4, o=w(4, "1% から")),
    gold_cell(*RC, 16, L=5, o=w(5, "1 つだけ")),
    chip(f"当たり {RATE['clv']} = {RATE['clv_n']} (推定)", 1040, 630, RED, fg="#fff", size=38, L=5, o=w(5, "2%")),
    big(f"{RATE['c23']}　≫　{RATE['clv']}", 360, 740, 1200, size=72, L=5, o=w(5, "2%", 0.5), fx="up", d=0.4),
])

# ---- 5-17〜5-21 式と数の当てはめ
TY = 250
S5_FORMULA = S("5-17-formula", "打つか打たないかの式", "5-17", "5-21", lambda w: [
    chip("式 1 本で決める", 700, 560, "#3a3022", fg="#ffe27a", size=44, L=0, o=0.1, out_L=1, out_o=0.0),
    box("当たる率", 80, TY, 340, GOLD, size=44, L=0, o=w(0, "当たる率"), fx="up", d=0.4, se="none"),
    big("×", 440, TY + 10, 80, size=80, L=0, o=w(0, "かける"), fx="fade", d=0.3, se="none"),
    box("当たった時に残る額", 540, TY, 580, GOLD, size=44, L=0, o=w(0, "当たった時"), fx="up", d=0.4, se="none"),
    big("−", 1140, TY + 10, 80, size=80, L=0, o=w(0, "ひく"), fx="fade", d=0.3, se="none"),
    box("使った額", 1220, TY, 340, GOLD, size=44, L=0, o=w(0, "使った額"), fx="up", d=0.4, se="none"),
    chip("プラス → 打つ", 80, 410, GREEN, size=40, L=0, o=w(0, "プラスなら")),
    chip("マイナス → 打たない", 470, 410, RED, fg="#fff", size=40, L=0, o=w(0, "マイナスなら")),
    # 5-18 空欄が光る
    *[glow(x - 6, TY - 6, wd + 12, 124, L=1, o=0.2 + 0.15 * i, out_L=2, out_o=0.0) for i, (x, wd) in enumerate(((80, 340), (540, 580), (1220, 340)))],
    # 5-19 当たった時に残る額
    chip("見本の値", 1620, TY + 20, "#3a3022", fg="#ffe27a", size=34, L=2, o=0.1),
    box("22 − 3.33 = 18.67 神", 540, 520, 580, GREEN, size=44, sub="完成品の売値 − 仕上げの原石 (レベル 20)", L=2, o=w(2, "22 神"), fx="up", d=0.4),
    # 5-20 当たる率
    box("1/4", 80, 520, 340, GOLD, size=44, sub="23% に結晶の当たり (推定)", L=3, o=w(3, "4 分の 1"), fx="up", d=0.4),
    big("1/4 × 18.67 ＝ 4.67 神", 250, 690, 1100, size=50, L=3, o=w(3, "約 4.7"), fx="up", d=0.4),
    # 5-21 使った額 → +4.26
    box("0.41 神", 1220, 520, 340, RED, size=44, sub="結晶代", L=4, o=w(4, "結晶代"), fx="up", d=0.4),
    big(f'4.67 − 0.41 ＝ <span style="color:{GREEN}">+4.26 神</span>', 250, 780, 1100, size=50, L=4, o=w(4, "4.3 神"), fx="up", d=0.4, se="plaque"),
])

# ---- 5-22〜5-24 そのまま売る / 結晶を打つ (1 個あたり、棒)
Z0, K = 620, 50  # 0 の線の y・1 神の高さ (px)
S6_BARS = S("5-22-bars", "そのまま売る？ 結晶を打つ？", "5-22", "5-24", lambda w: [
    ask(900, 330, 140, L=0, o=0.1, out_L=1, out_o=0.0),
    P('<div style="width:1600px;height:4px;background:#cdbf9f"></div>', 160, Z0 - 2, L=1, o=0.0, fx="wipe", d=0.4, se="none", ok="0 の線 (棒が乗る)"),
    # 品質 23%
    bar(260, Z0, Z0 + int(0.33 * K), 160, RED, L=1, o=w(1, "そのまま")),
    label("−0.33 神", 220, 556, 240, color="#ff8a7a", L=1, o=w(1, "マイナス")),
    bar(480, Z0 - int(4.26 * K), Z0, 160, GOLD, L=1, o=w(1, "マイナス", 0.4)),
    label("+4.26 神", 440, Z0 - int(4.26 * K) - 64, 240, color=GOLD, L=1, o=w(1, "マイナス", 0.6)),
    label("売る", 260, 660, 160, size=30, L=1, o=w(1, "そのまま")),
    label("結晶", 480, 660, 160, size=30, L=1, o=w(1, "マイナス", 0.4)),
    label("品質 23%", 260, 712, 380, size=40, color="#9fd0ff", L=1, o=0.1),
    # レベル +1
    bar(1060, Z0 - int(5.67 * K), Z0, 160, GREEN, L=2, o=w(2, "5.7")),
    label("+5.67 神", 1020, Z0 - int(5.67 * K) - 64, 240, color=GREEN, L=2, o=w(2, "5.7", 0.2)),
    bar(1280, Z0 - 4, Z0 + 4, 160, GRAY, L=2, o=w(2, "結晶を", 0.2)),
    label("ほぼ 0", 1240, 556, 240, color="#cdbf9f", L=2, o=w(2, "ほとんど")),
    label("売る", 1060, 660, 160, size=30, L=2, o=w(2, "5.7")),
    label("結晶", 1280, 660, 160, size=30, L=2, o=w(2, "結晶を", 0.2)),
    label("レベル +1", 1060, 712, 380, size=40, color="#9fe8a8", L=2, o=0.1),
    chip("見本の値・仕上げの原石を引いた後 (1 個あたり)", 560, 790, "#3a3022", fg="#ffe27a", size=32, L=2, o=w(2, "ほとんど", 0.3)),
])

# ---- 5-25 天秤にもその道が無い
RY = 400
R3 = route_row(210, RY, 1033)
S7_ROUTES = S("5-25-routes", "天秤の道は 3 つ", "5-25", "5-25", lambda w: [
    box("レベル +1 に結晶", 120, 230, 620, GREEN, size=44, sub="1 個あたり ほぼ 0 神", L=0, o=0.1, fx="up", se="none"),
    xmark(610, 245, 120, L=0, o=w(0, "打つ意味"), ok="札に打つ ✕"),
    routes(210, RY, L=0, o=w(0, "天秤")),
    note(1430, 56, L=0, o=w(0, "天秤")),
    P(f'<div class=serif style="width:900px;border:3px dashed {GRAY};border-radius:12px;padding:14px 24px;font-size:36px;font-weight:900;color:#9a9080;'
      f'background:rgba(20,16,11,.6)"><s>レベル +1 に結晶を打つ道</s></div>', 210, 720, L=0, o=w(0, "その道"), fx="fade", d=0.4, se="none"),
    stamp("無い", 1200, 730, L=0, o=w(0, "道が無い", 0.2)),
])

# ---- 5-26〜5-29 主役と、23% が出たら
S8_STAR = S("5-26-star", "", "5-26", "5-29", lambda w: [
    box(f'<span style="font-size:36px;color:{GOLD};letter-spacing:6px">主役</span><br>レベル +1 を売る', 80, 230, 760, GOLD, size=60, L=0, o=w(0, "主役"), se="plaque"),
    chip(f"品質 23% は {RATE['q23_n']} (推定)", 80, 500, BLUE, size=36, L=0, o=w(0, "92 回")),
    chip("出たら 超ラッキー", 80, 590, GOLD, size=40, L=0, o=w(0, "超ラッキー")),
    ask(1300, 380, 140, L=1, o=0.1, out_L=2, out_o=0.0),
    chip("品質 23% をそのまま売る → −0.33 神", 960, 230, RED, fg="#fff", size=34, L=2, o=0.1),
    ic("crystallised_corruption", 100, 960, 320, L=2, o=w(2, "結晶を"), fx="pop", d=0.4, se="none"),
    chip("結晶を打つ → +4.26 神 (1 個あたり)", 1100, 342, GOLD, size=34, L=2, o=w(2, "結晶を"), pulse=True),
    chip(f"当たりは {RATE['c23_n']} (推定)", 960, 460, GREEN, size=36, L=2, o=w(2, "4 回")),
    box(f'完成品<br><span style="font-size:36px">レベル 21・品質 23%</span>', 960, 560, 860, GOLD, size=52, sub="売値 22 神 (見本の値)",
        L=2, o=w(2, "完成品で"), se="plaque"),
    chip("個人的な意見として", 960, 800, "#3a3022", fg="#ffe27a", size=30, L=2, o=w(2, "個人的")),
    # 5-29 爆ぜる光と紙吹雪
    P(f'<div style="width:920px;height:300px;border-radius:50%;background:radial-gradient(ellipse,{GOLD}cc,{GOLD}00 70%)"></div>', 930, 520,
      L=3, o=0.1, fx="pop", d=0.4, out_L=3, out_o=1.0, ok="完成品が爆ぜる光", se="none"),
    P('<div style="position:relative;width:900px;height:300px">' + "".join(
        f'<div style="position:absolute;left:{(i * 137) % 880}px;top:{(i * 71) % 280}px;width:14px;height:22px;border-radius:3px;'
        f'background:{(GOLD, RED, GREEN, BLUE, "#fff")[i % 5]};transform:rotate({(i * 47) % 180}deg)"></div>' for i in range(40)) + '</div>',
      940, 540, L=3, o=0.2, fx="fade", d=0.5, out_L=3, out_o=1.6, ok="紙吹雪 (完成品に重ねる)", se="none"),
])

# ---- 5-30〜5-32 結晶の覚悟
S9_RISK = S("5-30-risk", "", "5-30", "5-32", lambda w: [
    big("失敗すると消える", 160, 230, 1600, size=100, color="#ff5a4a", L=0, o=w(0, "覚えて"), fx="zoom", d=0.5, se="stamp"),
    seg(f"壊れて消える {RATE['break']}", 250, 430, 700, RED, fg="#fff", L=0, o=w(0, "半分")),
    seg(f"外れ {RATE['miss']}", 974, 430, 338, GRAY, fg="#fff", L=0, o=w(0, "外れ")),
    seg(f"当たり {RATE['c23']}", 1336, 430, 338, GOLD, L=0, o=w(0, "当たりが")),
    label("率は推定", 1374, 560, 300, size=30, color="#cdbf9f", L=0, o=w(0, "当たりが")),
    P(f'<div style="width:712px;height:122px;border:5px solid #ff3a2a;border-radius:14px;box-shadow:0 0 40px {RED}"></div>', 244, 424,
      L=1, o=0.1, fx="shake", d=0.5, pulse=True, ok="50% の帯が赤く震える (帯に重ねる)", se="none"),
    box("高く売れる 23% なら<br>売る方が得な事も", 250, 640, 860, BLUE, size=44, L=2, o=w(2, "高く売れる"), fx="fade", d=0.4, se="none"),
    stamp("覚悟して打つ", 1240, 670, L=2, o=w(2, "覚悟")),
])

# ---- 5-33・5-34 品質 23% を買って結晶
BY = 240
B3 = route_row(210, BY, 1033)
S10_BUY = S("5-33-buy", "品質 23% を買って結晶する道", "5-33", "5-34", lambda w: [
    ask(900, 400, 140, L=0, o=0.1, out_L=1, out_o=0.0),
    routes(210, BY, L=1, o=0.5),
    note(1430, 56, L=1, o=0.5),
    rgrid(210, BY).glow(r=(2, 2), color=GOLD, L=1, o=w(1, "買って結晶")),
    chip("安く売っていたら → 買って結晶を打つ道も", 210, 570, GREEN, size=40, L=1, o=w(1, "安く")),
    chip("高いとマイナス", 1150, 570, RED, fg="#fff", size=40, L=1, o=w(1, "高いと")),
    box("天秤で確かめて、収支がいちばん良い道を選ぶ", 210, 700, 1200, GOLD, size=44, L=1, o=w(1, "天秤で"), fx="fade", d=0.4, se="plaque"),
])

SLIDES = [S1_DOOR, S2_TREE, S3_CRYSTAL, S4_TREES, S5_FORMULA, S6_BARS, S7_ROUTES, S8_STAR, S9_RISK, S10_BUY]
