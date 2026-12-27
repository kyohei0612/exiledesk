"""章 0 つかみ (0-1〜0-7)。scenes.md の 章 0 (題字・持ち物の似せ絵・夜の輪) と script-all.md の絵の欄に合わせる。

- 0-1 題字「寝る前にコネるだけ」が弾んで入る。
- 0-2 持ち物の枠 (作り物) にジェムとオーブ → カーソルがオーブを持ってジェムに打つ → 光る、「コネる = オーブを打って化けるのを狙う」の札。
- 0-3 月 → 出品 → 朝日 (約 1 日で売れた) → 次の晩の輪。0-4・0-5 「すぐ売ってすぐもうかる？」に ✕ → 寝ている間に出品の札が売れていく。
- 0-6・0-7 「もうかる？」→「必ずではない」→ 天秤の本物の画面 (本番 v1.0.57 の撮影、見本の値) の数字の欄が光る。
"""

from anim_kit import P, ic, ic_uri
from kit import BLUE, GOLD, GREEN, RED, big, box, chip, shot, slides_of, stamp, xmark

S = slides_of("0")
GEM = "SkillGemSpark_gem"


def moon(size: int = 160, **kw) -> str:
    """三日月 (CSS で描いた物)"""
    x, y = kw.pop("x"), kw.pop("y")
    return P(f'<div style="width:{size}px;height:{size}px;border-radius:50%;box-shadow:{size // 5}px {size // 8}px 0 0 #ffe9a8;'
             f'filter:drop-shadow(0 0 18px #ffd36b88);transform:translate(-{size // 5}px,-{size // 8}px)"></div>', x, y, **kw)


def sun(size: int = 150, **kw) -> str:
    """朝日 (CSS で描いた物)"""
    x, y = kw.pop("x"), kw.pop("y")
    return P(f'<div style="width:{size}px;height:{size}px;border-radius:50%;background:radial-gradient(circle,#fff6c8,#ffb347 60%,#ff8a2a);'
             f'box-shadow:0 0 50px #ffb347"></div>', x, y, **kw)


def note_mimic(x: int, y: int, **kw) -> str:
    """似せ絵の右下の小さい字 (scenes.md「説明用の画面」)"""
    return P('<div style="font-size:22px;font-weight:700;color:#b8a888;background:rgba(0,0,0,.6);padding:2px 12px;border-radius:6px">説明用の画面</div>',
             x, y, **kw)


# ---- 0-1 題字 ----
S01 = S("0-01-title", "", "0-1", "0-1", lambda w: [
    moon(170, x=1640, y=110, t=0.0, fx="fade", d=0.6, se="none"),
    big("寝る前に<br>コネるだけ", 360, 260, 1200, size=150, t=0.2, fx="pop", d=0.8, se="title"),
    chip("簡単クラフト入門編", 750, 700, GOLD, size=54, t=0.9, fx="up"),
    ic(GEM, 200, 110, 420, t=0.6, fx="pop", d=0.5, se="none"),
    chip("難しそう？", 1580, 560, BLUE, size=44, L=0, o=w(0, "難しそう", -0.2), fx="shake"),
])

# ---- 0-2 持ち物の似せ絵 ----
CX, CY, CS, CC, CR = 100, 200, 150, 6, 3  # 持ち物の窓 (左上・マス・列・段)


def cell(c: int, r: int) -> tuple[int, int]:
    return CX + 8 + c * CS, CY + 52 + r * CS


def bag_panel(**kw) -> str:
    """持ち物の窓 (作り物)。オーブ 3 つとジェム 1 つを窓の中に描く"""
    w_, h = CC * CS + 12, CR * CS + 60
    grid = "".join(f'<div style="position:absolute;left:{8 + (i % CC) * CS}px;top:{52 + (i // CC) * CS}px;width:{CS - 4}px;height:{CS - 4}px;'
                   'background:linear-gradient(#17130e,#0d0b08);border:1px solid #3a3226;box-shadow:inset 0 0 8px #000"></div>' for i in range(CC * CR))
    items = [("gemcutter", 0, 0), ("jeweller_perfect", 1, 0), ("vaal", 2, 0), (GEM, 3, 1)]
    imgs = "".join(f'<img src="{ic_uri(k)}" style="position:absolute;left:{8 + c * CS + 10}px;top:{52 + r * CS + 10}px;width:{CS - 24}px;height:{CS - 24}px;object-fit:contain">'
                   for k, c, r in items)
    return P(f'<div style="position:relative;width:{w_}px;height:{h}px;border:3px solid #6b5a3a;border-radius:6px;background:rgba(10,8,6,.94);box-shadow:0 0 40px #000">'
             f'<div class=serif style="height:44px;line-height:44px;text-align:center;font-size:26px;font-weight:900;color:#e8d29a;letter-spacing:4px;'
             f'background:linear-gradient(#3a2f18,#1d170c);border-bottom:2px solid #6b5a3a">持ち物</div>{grid}{imgs}</div>', CX, CY, **kw)


def cursor_hit(key: str, frm: tuple[int, int], to: tuple[int, int], L: int, o: float, out: float, d: float = 0.8) -> str:
    """カーソルがオーブを持って frm のマスから to のマスへ動く"""
    dx, dy = frm[0] - to[0], frm[1] - to[1]
    arrow = ('<svg width="44" height="58" viewBox="0 0 22 29" style="position:absolute;left:44px;top:44px">'
             '<path d="M1 1 L1 24 L7 18 L11 28 L15 26 L11 17 L20 17 Z" fill="#f4ecd8" stroke="#1a140c" stroke-width="2"/></svg>')
    return P(f'<div style="position:relative;width:100px;height:100px"><img src="{ic_uri(key)}" style="width:80px;height:80px;filter:drop-shadow(0 0 10px #ffd36b)">{arrow}</div>',
             to[0] + 10, to[1] + 10, L=L, o=o, fx="move", d=d, style=f"--dx:{dx}px;--dy:{dy}px;z-index:6", out_L=L, out_o=out, se="none", ok="カーソル (動いて重なる)")


GX, GY = cell(3, 1)
S02 = S("0-02-koneru", "", "0-2", "0-2", lambda w: [
    bag_panel(t=0.0, fx="fade", d=0.4, se="none"),
    note_mimic(CX + CC * CS - 160, CY + CR * CS + 76, t=0.0, fx="fade", d=0.4, se="none"),
    chip("寝る前に 少しだけ", 1060, 220, "#3a3022", fg="#ffe27a", size=40, L=0, o=w(0, "寝る前に", -0.1)),
    chip("簡単なクラフト", 1060, 320, GOLD, size=44, L=0, o=w(0, "簡単な", -0.1)),
    cursor_hit("vaal", cell(2, 0), (GX, GY), 0, w(0, "オーブを打って", -0.6), w(0, "良い物に", 0.4)),
    P(f'<div style="width:{CS + 80}px;height:{CS + 80}px;border-radius:50%;background:radial-gradient(circle,{GOLD}ee,{GOLD}00 70%)"></div>',
      GX - 42, GY - 42, L=0, o=w(0, "良い物に", -0.1), fx="pop", d=0.3, out_L=0, out_o=w(0, "良い物に", 0.8), se="none", ok="打った光", style="z-index:5"),
    box("コネる ＝<br>オーブを打って<br>化けるのを狙う", 1060, 440, 720, GOLD, size=56, L=0, o=w(0, "コネるっていうのは", 0.2), se="plaque"),
])

# ---- 0-3 夜の輪 ----


def step(title: str, sub: str, x: int, y: int, color: str, **kw) -> str:
    """輪の 1 つ (左に絵の場所を空けた札)"""
    return P(f'<div style="width:520px;height:190px;box-sizing:border-box;border:4px solid {color};border-radius:18px;background:rgba(20,16,11,.9);'
             f'box-shadow:0 0 24px {color}55;padding:24px 24px 0 200px">'
             f'<div class=serif style="font-size:50px;font-weight:900;color:#f0e2bd;line-height:1.2">{title}</div>'
             f'<div style="font-size:30px;font-weight:700;color:#d8c8a4;margin-top:10px">{sub}</div></div>', x, y, **kw)


def tag(title: str, x: int, y: int, **kw) -> str:
    """出品の札 (ジェムの絵 + 字)。絵の場所に入れる"""
    return P(f'<div style="width:150px;height:150px;border:3px solid {BLUE};border-radius:12px;background:#121a24;display:flex;flex-direction:column;align-items:center;justify-content:center">'
             f'<img src="{ic_uri(GEM)}" style="width:96px;height:96px"><div style="font-size:24px;font-weight:900;color:#cfe0ff">{title}</div></div>', x, y, **kw)


def arrow_(x: int, y: int, sym: str, **kw) -> str:
    kw.setdefault("se", "none")
    kw.setdefault("fx", "fade")
    return P(f'<div style="font-size:100px;font-weight:900;color:{GOLD};line-height:1;text-shadow:0 0 20px {GOLD}aa;font-family:sans-serif">{sym}</div>', x, y, **kw)


TL, TR, BR, BL = (230, 150), (1150, 150), (1150, 560), (230, 560)
S03 = S("0-03-loop", "", "0-3", "0-3", lambda w: [
    step("コネる", "寝る前に", *TL, GOLD, L=0, o=w(0, "寝る前に", -0.1)),
    moon(130, x=TL[0] + 50, y=TL[1] + 30, L=0, o=w(0, "寝る前に", 0.1), fx="fade", se="none", ok="札の中の絵"),
    arrow_(TL[0] + 560, TL[1] + 40, "→", L=0, o=w(0, "出品して", -0.2)),
    step("出品", "して寝る", *TR, BLUE, L=0, o=w(0, "出品して", -0.1)),
    tag("出品", TR[0] + 22, TR[1] + 20, L=0, o=w(0, "出品して", 0.1), fx="fade", se="none", ok="札の中の絵"),
    arrow_(TR[0] + 220, TR[1] + 240, "↓", L=0, o=w(0, "だいたい", -0.2)),
    step("売れた", "だいたい 1 日で", *BR, GREEN, L=0, o=w(0, "売れたら", -0.3)),
    sun(130, x=BR[0] + 40, y=BR[1] + 30, L=0, o=w(0, "売れたら", -0.1), fx="fade", se="none", ok="札の中の絵"),
    arrow_(TR[0] - 360, BR[1] + 40, "←", L=0, o=w(0, "その売上", -0.2)),
    step("またコネる", "売上で 次の晩に", *BL, GOLD, L=0, o=w(0, "次の晩", -0.3)),
    moon(130, x=BL[0] + 50, y=BL[1] + 30, L=0, o=w(0, "次の晩", -0.1), fx="fade", se="none", ok="札の中の絵"),
    arrow_(TL[0] + 220, TL[1] + 240, "↑", L=0, o=w(0, "この流れ", -0.3)),
    chip("この流れ", 820, 410, "#3a3022", fg="#ffe27a", size=44, L=0, o=w(0, "この流れ", -0.1)),
])


# ---- 0-4・0-5 すぐ売る ✕ → 寝ている間に売れていく ----
S04 = S("0-04-sleep", "", "0-4", "0-5", lambda w: [
    box("すぐ売って すぐもうかる？", 510, 120, 900, BLUE, size=56, L=0, o=0.1),
    # 頭: 前の絵の流れ (コネる → 出品して寝る → 売れた → またコネる) を薄く残す (ブラック 12-28 ③「札 1 枚で寂しい」)
    P('<div style="opacity:.42;display:grid;grid-template-columns:360px 80px 360px;row-gap:26px;align-items:center;text-align:center;'
      'font-family:serif;font-size:40px;font-weight:900;color:#f0e2bd">'
      '<div style="border:3px solid #c9a95a;border-radius:14px;padding:16px">コネる</div><div style="font-size:50px">→</div>'
      '<div style="border:3px solid #5a8adf;border-radius:14px;padding:16px">出品して寝る</div>'
      '<div style="font-size:50px">↑</div><div></div><div style="font-size:50px">↓</div>'
      '<div style="border:3px solid #c9a95a;border-radius:14px;padding:16px">またコネる</div><div style="font-size:50px">←</div>'
      '<div style="border:3px solid #4caf6a;border-radius:14px;padding:16px">売れた</div></div>',
      560, 300, t=0.0, fx="fade", d=0.3, se="none", out_L=1, out_o=w(1, "寝ている間", -0.6)),
    xmark(880, 90, size=170, L=1, o=w(1, "じゃないの", -0.2), ok="札に打つ ✕"),
    moon(150, x=170, y=470, L=1, o=w(1, "寝ている間", -0.4), fx="fade", se="none"),
    P('<div class=serif style="font-size:46px;font-weight:900;color:#cfe0ff;letter-spacing:6px">Zzz…</div>', 160, 650,
      L=1, o=w(1, "寝ている間", -0.2), fx="up", se="none"),
    *[tag("出品", 560 + i * 330, 470, L=1, o=w(1, "寝ている間", -0.3) + 0.1 * i, fx="up", d=0.4, se="none") for i in range(3)],
    *[stamp("売れた", 540 + i * 330, 560, size=40, color=GREEN, L=1, o=w(1, "売れていく", -0.3) + 0.35 * i, ok="出品の札に押す判子",
            se="stamp" if i == 0 else "none") for i in range(3)],
    chip("くらいの気持ちで ちょうどいい", 560, 720, "#3a3022", fg="#ffe27a", size=40, L=1, o=w(1, "くらいの気持ち", -0.2)),
])

# ---- 0-6・0-7 もうかる？ → 必ずではない → 天秤 ----
SB = (255, 760, 1700, 1135)  # vaal-full.png の「選んだ道」の札 (+6.1 神・道 3 行・予算 50 神)
SW = 1120
SCL = SW / (SB[2] - SB[0])
SX, SY = 720, 330
S05 = S("0-06-check", "", "0-6", "0-7", lambda w: [
    chip("ちゃんと もうかる？", 720, 140, BLUE, size=52, L=0, o=0.1, fx="shake", out_L=1, out_o=w(1, "ExileDesk", -0.5)),
    box("必ずではない", 90, 330, 560, RED, size=60, sub="外れが続く夜もある", L=1, o=w(1, "必ずでは", -0.1), se="plaque"),
    chip("始める前に", 160, 620, "#3a3022", fg="#ffe27a", size=44, L=1, o=w(1, "始める前に", -0.2)),
    chip("ExileDesk の ヴァールの天秤", SX, 240, GOLD, size=40, L=1, o=w(1, "ExileDesk", -0.2)),
    shot("vaal-full", SB, SX, SY, SW, L=1, o=w(1, "ExileDesk", 0.0), fx="up", se="none"),
    P(f'<div style="width:{int(235 * SCL)}px;height:{int(80 * SCL)}px;border:4px solid {GOLD};border-radius:10px;box-shadow:0 0 30px {GOLD},inset 0 0 20px {GOLD}88"></div>',
      SX + int(14 * SCL), SY + int(70 * SCL), L=1, o=w(1, "先に数字", -0.1), fx="pop", d=0.3, pulse=True, se="none", ok="天秤の数字の欄を光らせる枠"),
    chip("先に数字を見ておく", SX + 300, SY + int((SB[3] - SB[1]) * SCL) + 30, GREEN, size=44, L=1, o=w(1, "先に数字", 0.1)),
])

SLIDES = [S01, S02, S03, S04, S05]
