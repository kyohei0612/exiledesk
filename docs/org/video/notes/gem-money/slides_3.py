"""章 3 ヴァールの天秤 (3-1〜3-6)。scenes.md の 3 行 (天秤の使い方・種の線・鬼バナナ)。

- 3-1・3-2 は天秤の本番の撮影 (shots/vaal-full-open.png、本番 v1.0.57) の切り出し。右下に「この値段は例」(kit.shot)。
  道の一覧は 3 行 (収支の大きい順)、今日の道の行を光らせる (撮影でもその行に印がある)。55 回だと上 2 つが同じ +6.1 神なのは
  品質 23% が 0 個だから (ブラック 12-27: 台詞はそのまま、強調は今日の道の行)。
- 種の線 (3-3〜3-5b) は自分で描く図 (SVG)。線の数・形は見た目の例 (乱数の歩みを seed で固定)。数の札は台本の数だけ
  (100 回に 1 回も無い・10 セットに 1 回・100 回に 3 回・10 回に 1 回、どれも「推定」。1 セット = 42 神ぶん 40 回、12-28)。軸の目盛りの数は出さない (50 神・40 神の線と晩の数だけ)。
- 3-6 は鬼バナナの札 (決まり 10 ④、この動画で 1 回だけ)。
"""

from __future__ import annotations

import random

from anim_kit import P, ic
from kit import BLUE, GOLD, GREEN, RED, big, box, chip, shot, slides_of
from shots import ANSWER, BUDGET, GEM_CARD, LEDGER_HEAD, PRICE_COLS, PRICE_ROWS, ROUTE_COLS, ROUTE_ROWS, Grid, note

S = slides_of("3")
FULL = "vaal-full-open"  # 道の欄と「他の結果も見る」「収支をつける」を開いた全体 (タブの帯は y 1350〜1390 にあるので避ける)
GEM_BOX = (250, 255, 1700, 345)  # スパークの札
PRICE_BOX = (250, 358, 1700, 742)  # ジェムの値段 (売値の 3 行)
BUDGET_BOX = (262, 1076, 725, 1127)  # 予算で計算・50 神
ROUTE_BOX = (250, 756, 1700, 1133)  # 選んだ道・+6.1 神・道の一覧 3 行・予算の行 (右下の「この値段は例」が道の値に掛からない)
LEDGER_BOX = (250, 2283, 1700, 2333)  # 「収支をつける」の見出し
RX, RY, RW = 100, 140, 1400  # 道の一覧の置き場 (3-2)
RS = RW / (ROUTE_BOX[2] - ROUTE_BOX[0])
ROW2 = (24, 222, 1431, 257)  # 今日の道の行 (ROUTE_BOX の中の画素)


def head3() -> str:
    """左上の小さい章の札 (天秤の画面の間ずっと)"""
    return chip("③ ヴァールの天秤", 60, 50, "#3a3022", fg="#ffe27a", size=30, t=0.0, fx="fade", d=0.3, se="none")


def ask(x: int, y: int, **kw) -> str:
    """ずんだもんの問いの「？」"""
    return big("？", x, y, 220, size=200, color=GOLD, **kw)


def row_glow(row: tuple[int, int, int, int], color: str, **kw) -> str:
    """道の一覧の行に重ねる光る枠 (RX・RY に置いた撮影の上)"""
    x1, y1, x2, y2 = row
    return P(f'<div style="width:{(x2 - x1) * RS + 12:.0f}px;height:{(y2 - y1) * RS + 6:.0f}px;border:3px solid {color};border-radius:8px;'
             f'box-shadow:0 0 24px {color},inset 0 0 18px {color}55"></div>',
             int(RX + 3 + x1 * RS - 6), int(RY + 3 + y1 * RS - 3), ok="撮影の行に重ねる光る枠", **kw)


# 3-1・3-2 は話している所だけ大きく (ブラック 12-28 ②)。売値の 3 欄 → 答え → 道の一覧 → 収支をつける の順に出す。
SC = 2.4  # 撮影の 1 倍の画素 → 画面の px (字は 14〜16px → 34〜38px)
G_GEM = Grid(*GEM_CARD, x=90, y=120, scale=SC)
G_PRICE = Grid(PRICE_COLS, PRICE_ROWS, x=90, y=300, scale=SC)
G_BUDGET = Grid(*BUDGET, x=90, y=120, scale=SC)
G_ANSWER = Grid(*ANSWER, x=90, y=130, scale=2.0)
G_ROUTE = Grid(ROUTE_COLS, ROUTE_ROWS, x=90, y=420, scale=SC)
G_LEDGER = Grid(*LEDGER_HEAD, x=90, y=735, scale=2.0)


PRICE_Y = [290, 470, 690]  # 売値の 3 行の置き場 (行ごとに別の枠、間 24px)


def price_row(r: int, **kw) -> str:
    """売値の 1 行 (名前・説明 / 値の欄)"""
    return Grid(PRICE_COLS, [PRICE_ROWS[r]], x=90, y=PRICE_Y[r], scale=1.9).html(**{"fx": "fade", "d": 0.35, **kw})


S1_VAAL = S("3-01-vaal", "", "3-1", "3-1", lambda w: [
    # 頭: 大きな「③」と題 → 天秤のジェム選び → 売値の 3 行 (1 行ずつ) → 予算の欄
    big("③", 0, 110, 1920, size=240, color="#c9a95a", t=0.0, out_L=0, out_o=w(0, "ジェムを選んで", -0.7), se="chapter"),
    big("ヴァールの天秤", 0, 480, 1920, size=110, t=0.2, out_L=0, out_o=w(0, "ジェムを選んで", -0.7), se="none"),
    chip("③ ヴァールの天秤", 60, 50, "#3a3022", fg="#ffe27a", size=30, L=0, o=w(0, "ジェムを選んで", -0.5), fx="fade", d=0.3, se="none"),
    note(1430, 56, L=0, o=w(0, "ジェムを選んで", -0.5)),
    G_GEM.html(L=0, o=w(0, "ジェムを選んで", -0.5), out_L=0, out_o=w(0, "予算", -0.2)),
    chip("ジェムを選ぶ", 860, 150, GOLD, size=40, L=0, o=w(0, "ジェムを選んで", 0.1), out_L=0, out_o=w(0, "予算", -0.2)),
    chip("売値を 3 つ ↓", 1240, 150, GOLD, size=40, L=0, o=w(0, "レベル 21", -0.1), out_L=0, out_o=w(0, "予算", -0.2)),
    price_row(0, L=0, o=w(0, "レベル 21", -0.2)),
    price_row(1, L=0, o=w(0, "品質 23%", -0.2)),
    price_row(2, L=0, o=w(0, "完成品", -0.2)),
    G_BUDGET.html(L=0, o=w(0, "予算", -0.1), fx="fade", d=0.3),
    chip("予算を入れる", 1280, 150, GOLD, size=40, L=0, o=w(0, "予算", 0.1)),
])

S2_ROUTES = S("3-02-routes", "", "3-2", "3-2b", lambda w: [
    head3(),
    note(1430, 56, t=0.0),
    # 答え (選んだ道と +6.1 神) → 道の一覧 3 行 (もうかる順、今日の道が光る) → 収支をつける
    G_ANSWER.html(t=0.2, se="plaque"),
    G_ROUTE.html(L=0, o=w(0, "3 つの道", -0.3)),
    chip("3 つの道 (もうかる順)", 1340, 150, GOLD, size=40, L=0, o=w(0, "もうかる順")),
    G_ROUTE.glow(r=(0, 0), color=GOLD, pulse=True, L=0, o=w(0, "今日の道")),  # 1.0.58 は今日の道が 1 行目 (最も得)
    chip("◀ 今日の道", G_ROUTE.x + G_ROUTE.width + 30, G_ROUTE.row_y(0) + 8, GOLD, size=36, L=0, o=w(0, "今日の道", 0.1)),
    big("？", 1640, 630, 200, size=150, color=GOLD, L=1, o=0.1, fx="pop", out_L=2, out_o=0.0, se="none"),
    G_LEDGER.html(L=2, o=w(2, "収支をつける", -0.3), fx="fade", d=0.3),
    chip("使い方は 実践編で", G_LEDGER.x + G_LEDGER.width + 30, 760, "#3a3022", fg="#ffe27a", size=36, L=2, o=w(2, "実践編")),
])

# --- 種の線 (自分で描く図) ---------------------------------------------------------
CX, CY, CW, CH = 80, 140, 1160, 640  # 図の置き場 (SVG の大きさ)
PL, PR, PT, PB = 70, 1130, 60, 570  # 線を描く枠 (SVG の中)
FINISH = 3.33  # 仕上げの原石 (レベル 20) の見本の値 (神)
MATS = 20.30  # 1 セット (42 神ぶん = 40 回) の先に買う素材 (結晶と仕上げの原石は当たりの数だけ別、天秤の 1.0.58 の撮影と同じ)
RUNS = 40  # 1 セットの回数 (オーナー 12-28「41神の方を正」= 画面の 42 神・40 回)


def night(rng: random.Random, price: float) -> float:
    """1 セット (40 回) の収支 (見た目の例の線を作るだけの粗い歩み。台詞の数は 4 万回の試しの数で、ここからは出さない)"""
    lv = sum(rng.random() < 0.125 for _ in range(RUNS))
    q = sum(rng.random() < 0.10 for _ in range(RUNS))  # 品質 23% = 10 回に 1 回 (体感、12-28)
    hit = sum(rng.random() < 0.25 for _ in range(q))
    return lv * (price - FINISH) - MATS - q * 0.407 + hit * (22 - FINISH)


def walk(seed: int, n: int, price: float) -> tuple[list[float], list[int]]:
    """種 50 神から n セットの線 (セットごとの種) と赤字のセットの番号"""
    rng, v, out, red = random.Random(seed), 50.0, [50.0], []
    for i in range(1, n + 1):
        d = night(rng, price)
        v = max(0.0, v + d)
        out.append(v)
        if d < 0:
            red.append(i)
    return out, red


def pick(n: int, price: float, want: list[tuple[str, int]], seed0: int) -> list[tuple[list[float], list[int]]]:
    """見た目の例の線を選ぶ。want = [(種類, 本数)]: low = 最後に 50 神より下・dip = 途中で 40 神より下で最後は 50 神より上・up = その他"""
    got: dict[str, list] = {k: [] for k, _ in want}
    need = dict(want)
    s = seed0
    while any(len(got[k]) < need[k] for k in need) and s < seed0 + 20000:
        ln, red = walk(s, n, price)
        k = "low" if ln[-1] < 50 else ("dip" if min(ln) < 40 else "up")
        if k in need and len(got[k]) < need[k]:
            got[k].append((ln, red))
        s += 1
    return [x for k, _ in want for x in got[k]]


def xy(i: int, v: float, n: int, top: float) -> tuple[float, float]:
    return PL + (PR - PL) * i / n, PB - (PB - PT) * min(v, top) / top


def svg(inner: str) -> str:
    return (f'<svg width="{CW}" height="{CH}" viewBox="0 0 {CW} {CH}"><defs><clipPath id="pa"><rect x="{PL}" y="{PT}" width="{PR - PL}" height="{PB - PT}"/></clipPath></defs>'
            f'{inner}</svg>')


def axis(n: int, top: float, ends: str, **kw) -> str:
    """図の土台 (枠・軸・50 神の線・セットの札)。数の目盛りは出さない"""
    _, y50 = xy(0, 50, n, top)
    s = (f'<rect x="0" y="0" width="{CW}" height="{CH}" rx="16" fill="rgba(20,16,11,.9)" stroke="#6b5a3a" stroke-width="3"/>'
         f'<line x1="{PL}" y1="{PB}" x2="{PR}" y2="{PB}" stroke="#8a7a5a" stroke-width="3"/><line x1="{PL}" y1="{PT}" x2="{PL}" y2="{PB}" stroke="#8a7a5a" stroke-width="3"/>'
         f'<line x1="{PL}" y1="{y50:.0f}" x2="{PR}" y2="{y50:.0f}" stroke="{GOLD}" stroke-width="4" stroke-dasharray="14 10"/>'
         f'<text x="{PL}" y="{PB + 46}" font-size="28" font-weight="700" fill="#d8c8a4">始め</text>'
         f'<text x="{PR}" y="{PB + 46}" font-size="28" font-weight="700" fill="#d8c8a4" text-anchor="end">{ends}</text>'
         f'<text x="{(PL + PR) // 2}" y="{PB + 46}" font-size="26" font-weight="700" fill="#9a9080" text-anchor="middle">セットごと →</text>'
         f'<text x="{PL}" y="{PT - 18}" font-size="26" font-weight="700" fill="#9a9080">↑ 種 (神)</text>')
    return P(svg(s), CX, CY, **kw)


def label50(n: int, top: float, **kw) -> str:
    """50 神の線の札 (線の束より手前に置く。字の縁を暗くして線の上でも読める)"""
    _, y50 = xy(0, 50, n, top)
    s = (f'<text x="{PL + 12}" y="{y50 - 14:.0f}" font-size="30" font-weight="900" fill="{GOLD}" stroke="#140f0a" stroke-width="8" '
         f'paint-order="stroke">50 神 (最初の種)</text>')
    kw.setdefault("ok", "図の土台に重ねる札")
    kw.setdefault("se", "none")
    return P(svg(s), CX, CY, **kw)


def lines(ls: list[list[float]], n: int, top: float, color: str, width: float = 3, op: float = .75, **kw) -> str:
    """線の束 (土台の上に重ねる)"""
    s = "".join(f'<polyline clip-path="url(#pa)" fill="none" stroke="{color}" stroke-width="{width}" stroke-opacity="{op}" stroke-linejoin="round" '
                f'points="{" ".join(f"{x:.0f},{y:.0f}" for x, y in (xy(i, v, n, top) for i, v in enumerate(ln)))}"/>' for ln in ls)
    kw.setdefault("ok", "図の土台に重ねる線")
    kw.setdefault("se", "none")
    return P(svg(s), CX, CY, **kw)


def marks(data: list[tuple[list[float], list[int]]], n: int, top: float, **kw) -> str:
    """赤字の夜の赤い印 (下向きの三角)"""
    s = ""
    for ln, red in data:
        for i in red:
            x, y = xy(i, ln[i], n, top)
            s += f'<path d="M{x - 9:.0f} {y - 8:.0f} L{x + 9:.0f} {y - 8:.0f} L{x:.0f} {y + 8:.0f} Z" fill="{RED}" stroke="#300" stroke-width="1.5"/>'
    kw.setdefault("ok", "図の線に重ねる印")
    kw.setdefault("se", "none")
    return P(svg(s), CX, CY, **kw)


def level(v: float, n: int, top: float, color: str, label: str, **kw) -> str:
    """横の線 (40 神など) と札"""
    _, y = xy(0, v, n, top)
    s = (f'<line x1="{PL}" y1="{y:.0f}" x2="{PR}" y2="{y:.0f}" stroke="{color}" stroke-width="4" stroke-dasharray="10 8"/>'
         f'<text x="{PR - 10}" y="{y + 34:.0f}" font-size="30" font-weight="900" fill="{color}" text-anchor="end">{label}</text>')
    kw.setdefault("ok", "図の土台に重ねる線")
    kw.setdefault("se", "none")
    return P(svg(s), CX, CY, **kw)


N10, TOP10 = 5, 260.0  # 5 セット (名前は前の 10 晩のまま)
L10 = pick(N10, 9, [("dip", 1), ("up", 19)], 100)  # 20 本: 途中で 40 神より下 1 本 (100 回に 3 回)・最後に下は無し (100 回に 1 回も無い)
DIP10 = L10[0]

S3_LINES = S("3-03-lines", "", "3-3", "3-4d", lambda w: [
    axis(N10, TOP10, "5 セット", t=0.0, fx="fade", d=0.4, se="none"),
    ask(1450, 300, t=0.2, fx="pop", out_L=1, out_o=0.0, se="none"),
    # 3-4 例の値段・推定の確率 → 線が何本も重なる → 50 神の線の下は 100 回に 1 回も無い
    chip("例の値段・推定の確率", 1280, 150, "#2a3b5c", fg="#cfe0ff", size=36, L=1, o=w(1, "例の値段")),
    lines([x[0] for x in L10[1:]], N10, TOP10, GREEN, L=1, o=w(1, "何万回", -0.2), fx="wipe", d=1.4),
    label50(N10, TOP10, t=0.0, fx="fade", d=0.4),
    box("100 回に 1 回も無い", 1280, 250, 580, size=44, sub="5 セット後に 50 神より下 (推定)", color=GREEN, L=1, o=w(1, "100 回に 1 回")),
    big("ほっ…", 1280, 480, 580, size=72, color=GREEN, L=2, o=0.2, out_L=3, out_o=0.0, fx="up", se="none"),
    # 3-4b〜3-4c 赤字のセットの赤い印 (はじめは数本 → 増える)
    marks(L10[:3], N10, TOP10, L=3, o=w(3, "赤字のセット", -0.2), fx="fade", d=0.4),
    box("赤字のセット 10 セットに 1 回くらい", 1280, 470, 580, size=36, sub="▼ = 赤字のセット (推定)", color=RED, L=3, o=w(3, "10 セットに 1 回")),
    marks(L10[3:], N10, TOP10, L=4, o=0.2, fx="fade", d=0.6),
    # 3-4d 40 神の線を下に抜けてから戻る線
    level(40, N10, TOP10, BLUE, "40 神", L=5, o=w(5, "40 神", -0.3), fx="wipe", d=0.6),
    lines([DIP10[0]], N10, TOP10, BLUE, width=7, op=1, L=5, o=w(5, "40 神", 0.2), fx="wipe", d=1.2),
    box("100 回に 3 回くらい", 1280, 680, 580, size=40, sub="途中で 40 神より下 (推定)", color=BLUE, L=5, o=w(5, "100 回に 3 回")),
    chip("負けたセットがあっても 慌てなくていい", 380, 800, GREEN, size=38, L=5, o=w(5, "慌てなくて"), fx="fade", d=0.4),
])

L10_9 = pick(N10, 9, [("up", 8)], 300)  # 9 神のとき (灰色で薄く)
L10_6 = pick(N10, 6, [("low", 2), ("dip", 4), ("up", 14)], 500)  # 6 神のとき: 5 セット後に 10 回に 1 回くらいが下 (20 本に 2 本)

S4_PRICE = S("3-05-price", "", "3-5", "3-5b", lambda w: [
    axis(N10, TOP10, "5 セット", t=0.0, fx="fade", d=0.4, se="none"),
    lines([x[0] for x in L10_9], N10, TOP10, "#9a9080", width=3, op=.6, t=0.2, fx="wipe", d=1.0),
    chip("灰 = 9 神のとき", 1280, 150, "#4a4438", fg="#eee", size=32, t=0.3, fx="fade", d=0.3, se="none"),
    # 3-5 レベル 21 の売値の札が 9 → 6
    box("レベル 21 の売値", 1280, 240, 580, size=40, L=0, o=w(0, "レベル 21"), fx="up"),
    big("9 神", 1300, 370, 220, size=80, L=0, o=w(0, "レベル 21", 0.2), fx="fade", d=0.3, se="none"),
    P(f'<div style="width:200px;height:10px;background:{RED};box-shadow:0 0 14px {RED}"></div>', 1310, 420,
      L=0, o=w(0, "3 神安く"), fx="wipe", d=0.3, ok="打ち消し線", se="miss"),
    big("→ 6 神", 1520, 370, 320, size=80, color="#ff7a5a", L=0, o=w(0, "3 神安く", 0.3), fx="pop"),
    ask(1460, 520, L=1, o=0.1, fx="pop", out_L=2, out_o=0.0, se="none"),
    # 3-5b 線が下へ寄る → 10 回に 1 回くらい → 手を止めて天秤で見直す
    lines([x[0] for x in L10_6], N10, TOP10, RED, width=3, op=.9, L=2, o=0.0, fx="wipe", d=1.4),
    chip("赤 = 6 神のとき", 1280, 530, RED, fg="#fff", size=32, L=2, o=0.3, fx="fade", d=0.3, se="none"),
    label50(N10, TOP10, t=0.0, fx="fade", d=0.4),
    box("10 回に 1 回くらい", 1280, 620, 580, size=48, sub="5 セット後に 50 神より下 (推定)", color=RED, L=2, o=w(2, "10 回に 1 回")),
    chip("値段が下がったら 手を止めて 天秤で見直す", 380, 800, GOLD, size=38, L=2, o=w(2, "手を止めて"), fx="fade", d=0.4),
], cont=True)  # 3-03 と同じ軸の続き (つなぎ目で出直さない、12-28)


def horns() -> str:
    """鬼の角 (自作の SVG、バナナの上に重ねる)"""
    return ('<svg width="200" height="70" viewBox="0 0 200 70"><path d="M40 68 Q30 30 52 2 Q60 40 74 66 Z" fill="#e0503a" stroke="#300" stroke-width="3"/>'
            '<path d="M160 68 Q170 30 148 2 Q140 40 126 66 Z" fill="#e0503a" stroke="#300" stroke-width="3"/></svg>')


S5_ONI = S("3-06-oni", "", "3-6", "3-6", lambda w: [
    # 鬼バナナの札 (この動画で 1 回だけ)
    P(f'<div style="width:1560px;height:710px;border:6px solid {RED};border-radius:24px;background:rgba(40,10,6,.9);box-shadow:0 0 60px {RED}88"></div>',
      180, 120, t=0.0, fx="zoom", d=0.5, se="chapter", ok="鬼バナナの札の台 (中に字を置く)"),
    ic("chocobanana_icon_flat", 200, 260, 200, t=0.1, fx="pop", d=0.5, se="none"),
    P(horns(), 260, 150, t=0.4, fx="down", d=0.4, ok="バナナに重ねる角", se="none"),
    big("鬼バナナから一言", 500, 230, 1180, size=96, color="#ff7a5a", t=0.2, fx="up", se="none"),
    chip("予算を決めて 必ず守る", 300, 660, GOLD, size=60, L=0, o=w(0, "必ず守る"), fx="pop", se="stamp"),
    box("外れたから取り返そうと<br>予算より多く使うのは だめ", 260, 440, 900, size=46, color=RED, L=0, o=w(0, "外れたから"), fx="up"),
    big("✕", 1240, 390, 240, size=160, color="#e03a2a", L=0, o=w(0, "だめ"), fx="fade", d=0.3, se="miss"),
    chip("安全に 資産形成", 1100, 680, GREEN, size=60, L=0, o=w(0, "安全に"), fx="pop", se="none"),
])

SLIDES = [S1_VAAL, S2_ROUTES, S3_LINES, S4_PRICE, S5_ONI]
