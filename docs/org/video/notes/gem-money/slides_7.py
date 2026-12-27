"""章 7 まとめ (7-1〜7-8 = scenes.md の 7 の行) と、章 6・7 で一緒に使う似せ絵の部品 (袋・ゴールド・1 晩の札・装備の枠・指輪・アイテムの札・出品の札・夜と朝・撮影の枠・数え上げ)。
部品はゲームの UI の絵を使わずに線と色で描いた作り物。アイテムのアイコンだけ手元の PoE2 の物 (video/assets/icons_hd・public/*-art)。
slides_6.py がここの部品を読む (ここは slides_6 を読まない)。
"""

from anim_kit import P, ic_uri, lock
from kit import BLUE, GOLD, GREEN, PINK, RED, big, chip, row, shot, slides_of

GEM = "SkillGemSpark_gem"  # 例のジェム (スパーク、slides_6 と同じ)

def img(key: str, size: int, f: str = "") -> str:
    return f'<img src="{ic_uri(key)}" style="width:{size}px;height:{size}px;object-fit:contain;{f}">'


def purse(text: str, x: int, y: int, **kw) -> str:
    """種の袋 (作り物)"""
    return P(f'<div style="position:relative;width:260px;height:250px"><div style="position:absolute;left:85px;top:0;width:90px;height:44px;border-radius:22px 22px 6px 6px;background:#6b4a26;border:3px solid #2a1a0c"></div>'
             f'<div style="position:absolute;left:0;top:34px;width:260px;height:216px;border-radius:42% 42% 46% 46%;background:radial-gradient(circle at 40% 35%,#9a6a36,#4a2c12);border:4px solid #2a1a0c;'
             f'box-shadow:0 0 30px #000;display:flex;flex-direction:column;align-items:center;justify-content:center">{img("divine", 84)}'
             f'<div class=serif style="font-size:42px;font-weight:900;color:#ffe9b0;text-shadow:0 2px 0 #000;white-space:nowrap">{text}</div></div></div>', x, y, **kw)


def gold(x: int, y: int, **kw) -> str:
    """ゴールドの山 (金貨の重なり、作り物)"""
    coins = "".join(f'<div style="position:absolute;left:{(240 - n * 56) // 2 + c * 56}px;top:{124 - r * 24}px;width:60px;height:26px;border-radius:50%;'
                    'background:linear-gradient(#fff0a0,#c8922a);border:2px solid #6a4a10;box-shadow:0 2px 0 #4a3008"></div>' for r, n in enumerate((4, 4, 3, 2, 1)) for c in range(n))
    return P(f'<div style="position:relative;width:240px;height:150px;filter:drop-shadow(0 0 18px #ffd36b88)">{coins}</div>', x, y, **kw)


def night(n: int, runs: str, x: int, y: int, **kw) -> str:
    """1 晩の札 (月 + 回数)"""
    return P(f'<div style="width:240px;height:120px;display:flex;align-items:center;gap:16px;border:3px solid #4a5a8a;border-radius:12px;background:rgba(14,18,40,.92);padding:0 18px;box-shadow:0 0 22px #000">'
             '<div style="flex:none;width:56px;height:56px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fffbe0,#e8d890 60%,#b8a860);box-shadow:0 0 22px #fff6c0"></div>'
             f'<div><div style="font-size:24px;font-weight:700;color:#aab8e0">{n} 晩目</div><div class=serif style="font-size:40px;font-weight:900;color:#f0e2bd;white-space:nowrap">{runs} 回</div></div></div>', x, y, **kw)


DX, DY = 1080, 130  # 装備の枠 (人形の形、760 x 640)
SLOT = {"兜": (305, 64, 130, 120), "武器": (40, 160, 135, 280), "武器 2": (585, 160, 135, 280), "胴": (285, 200, 170, 250), "アミュレット": (470, 110, 100, 80),
        "指輪": (195, 320, 80, 80), "指輪 2": (475, 320, 80, 80), "手": (50, 470, 140, 130), "ベルト": (285, 480, 170, 60), "足": (550, 470, 140, 130)}


def doll(**kw) -> str:
    """装備の枠 (人形の形を模した作り物。線と色だけ)"""
    slots = "".join(f'<div style="position:absolute;left:{sx}px;top:{sy}px;width:{sw}px;height:{sh}px;border:2px solid #4a3e2a;border-radius:6px;background:linear-gradient(#17130e,#0d0b08);'
                    f'display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:#6b5a3a">{n.split()[0]}</div>' for n, (sx, sy, sw, sh) in SLOT.items())
    return P(f'<div style="position:relative;width:760px;height:640px;border:3px solid #6b5a3a;border-radius:6px;background:rgba(10,8,6,.94);box-shadow:0 0 40px #000">'
             '<div class=serif style="height:44px;line-height:44px;text-align:center;font-size:26px;font-weight:900;color:#e8d29a;letter-spacing:4px;'
             f'background:linear-gradient(#3a2f18,#1d170c);border-bottom:2px solid #6b5a3a">装備</div>{slots}</div>', DX, DY, **{"t": 0.0, "fx": "fade", "d": 0.3, "se": "none", **kw})


def in_slot(n: str, inner: str, size: int, **kw) -> str:
    """装備の枠のマスに入る物 (マスの字を隠して真ん中にそろえる。size は使わない、前の呼び方のまま)"""
    sx, sy, sw, sh = SLOT[n]
    inner = (f'<div style="width:{sw}px;height:{sh}px;border:2px solid #8a7340;border-radius:6px;background:linear-gradient(#221a10,#0d0b08);'
             f'display:flex;align-items:center;justify-content:center">{inner}</div>')
    return P(inner, DX + 3 + sx, DY + 3 + sy, **{"fx": "pop", "d": 0.35, "se": "plaque", "ok": "装備の枠のマスに入る物", **kw})


def ring_icon(size: int = 64) -> str:
    """全ての能力値の指輪の似せ絵 (金の輪 + 石)"""
    return (f'<div style="position:relative;width:{size}px;height:{size}px;border-radius:50%;border:{size // 6}px solid #e8c060;box-shadow:0 0 14px #ffd36b,inset 0 0 8px #7a5418">'
            f'<div style="position:absolute;left:50%;top:-{size // 5}px;width:{size // 3}px;height:{size // 3}px;margin-left:-{size // 6}px;border-radius:50%;background:#9fd8ff;box-shadow:0 0 10px #9fd8ff"></div></div>')


def item(icon: str, name: str, sub: str, x: int, y: int, w: int = 460, color: str = GOLD, **kw) -> str:
    """アイテムの札 (絵 + 名前 + 一言)"""
    return P(f'<div style="width:{w}px;display:flex;align-items:center;gap:18px;border:3px solid {color};border-radius:10px;background:rgba(14,11,8,.95);padding:16px 20px;box-shadow:0 0 22px {color}55">'
             f'<div style="flex:none;width:100px;display:flex;justify-content:center">{icon}</div><div><div class=serif style="font-size:30px;font-weight:900;color:#ffe27a;line-height:1.25">{name}</div>'
             f'<div style="font-size:24px;font-weight:700;color:#d8c8a4;line-height:1.35;margin-top:6px">{sub}</div></div></div>', x, y, **kw)


def listing(x: int, y: int, price: str, head: str, gray: bool = False, coin: str = "divine", **kw) -> str:
    """出品の札 (ジェム + 値段、作り物)"""
    f = "filter:grayscale(1) brightness(.6);" if gray else ""
    return P(f'<div style="width:340px;height:104px;display:flex;align-items:center;gap:14px;border:3px solid {"#6a6458" if gray else "#8a7a5a"};border-radius:8px;background:rgba(14,11,8,.95);'
             f'padding:0 16px;box-shadow:0 0 20px #000">{img(GEM, 64, f)}<div><div style="font-size:20px;color:#9a9080;font-weight:700;white-space:nowrap">{head}</div>'
             f'<div class=serif style="display:flex;align-items:center;gap:8px;font-size:30px;font-weight:900;color:#f0e2bd;white-space:nowrap">{price}{img(coin, 34)}</div></div></div>', x, y, **kw)


def sky(bg: str, **kw) -> str:
    """夜の幕・朝の光 (画面全体に薄く重ねる。左下の顔の場所 (y 840 より下) には掛けず、下の端はぼかす)"""
    return P(f'<div style="width:1920px;height:840px;background:{bg};-webkit-mask-image:linear-gradient(#000 70%,transparent)"></div>', 0, 0, **{"fx": "fade", "d": 0.8, "se": "none", "ok": "夜の幕・朝の光 (全体に薄く重ねる)", **kw})


def orb(x: int, y: int, sun: bool = False, **kw) -> str:
    """月 (sun = 朝日)"""
    bg = "radial-gradient(circle at 50% 50%,#fff6c0,#ffb040 60%,#e0603a)" if sun else "radial-gradient(circle at 35% 35%,#fffbe0,#e8d890 60%,#b8a860)"
    return P(f'<div style="width:160px;height:160px;border-radius:50%;background:{bg};box-shadow:0 0 70px {"#ffb040" if sun else "#fff6c0"}"></div>', x, y, **{"fx": "up", "d": 1.0, "se": "none", **kw})


def spot(crop: tuple[int, int, int, int], at: tuple[int, int, int], X1: int, Y1: int, X2: int, Y2: int, color: str = GOLD, **kw) -> str:  # noqa: N803
    """撮影 (crop で切り出して at = (x, y, 幅) に置いた物) の元の画素 (X1, Y1)〜(X2, Y2) を光る枠で囲む"""
    s = at[2] / (crop[2] - crop[0])
    rx, ry = at[0] + 3 + round((X1 - crop[0]) * s), at[1] + 3 + round((Y1 - crop[1]) * s)
    kw = {"fx": "pop", "d": 0.3, "se": "none", "ok": "撮影の欄を光らせる枠", **kw}
    return P(f'<div style="width:{round((X2 - X1) * s) + 16}px;height:{round((Y2 - Y1) * s) + 16}px;border:4px solid {color};border-radius:10px;'
             f'box-shadow:0 0 18px {color},inset 0 0 10px {color}88"></div>', rx - 8, ry - 8, **kw)


def seq(vals: list[str], x: int, y: int, L: int, o: float, step: float, size: int = 110, color: str = "#f0e2bd") -> list[str]:  # noqa: N803
    """同じ所で数が数え上がる (前の数は次の数が出る時に消える)"""
    return [P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:{color};line-height:1.2;white-space:nowrap;text-shadow:0 4px 0 #000">{v}</div>', x, y, L=L, o=o + step * i,
              fx="fade", d=0.15, se="none", ok="数え上げ (同じ所で入れ替わる)", **({} if i == len(vals) - 1 else {"out_L": L, "out_o": o + step * (i + 1)})) for i, v in enumerate(vals)]


# ---- 章 7 ----
S = slides_of("7")
STEPS = [("gem_uncut_skill", "ジェムを作る"), ("gemcutter", "品質を上げる"), ("jeweller_perfect", "ソケットを増やす"), ("vaal", "コラプトする"), ("gem_uncut_skill", "仕上げ")]
NUM = "①②③④⑤"


def step_card(i: int, **kw) -> str:
    """手順の札 (章 2 の 5 つ)"""
    key, name = STEPS[i]
    return P(f'<div style="width:320px;height:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:3px solid #8a7a5a;border-radius:14px;'
             f'background:rgba(14,11,8,.94);box-shadow:0 0 24px #000"><div class=serif style="font-size:44px;font-weight:900;color:{GOLD};line-height:1">{NUM[i]}</div>{img(key, 96)}'
             f'<div class=serif style="font-size:30px;font-weight:900;color:#f0e2bd;white-space:nowrap">{name}</div></div>', 110 + i * 345, 220, **kw)


def mini(**kw) -> str:
    """縮んで脇 (上) に寄った 5 つの手順"""
    pills = "".join(f'<div style="padding:4px 16px;border:2px solid #6b5a3a;border-radius:10px;font-size:22px;font-weight:700;color:#b8a888;background:rgba(14,11,8,.9);white-space:nowrap">{NUM[i]} {n}</div>'
                    for i, (_, n) in enumerate(STEPS))
    return P(f'<div style="display:flex;gap:12px">{pills}</div>', 110, 50, **kw)


S7_STEPS = S("7-01-steps", "", "7-1", "7-2", lambda w: [
    *[step_card(i, t=0.2 + 0.12 * i, fx="up", d=0.5, se="none", out_L=1, out_o=w(1, "覚えて", -0.4)) for i in range(5)],
    chip("寝る前に 少しだけ", 740, 520, GOLD, size=44, L=0, o=w(0, "少しだけ"), out_L=1, out_o=w(1, "覚えて", -0.4)),
    mini(L=1, o=w(1, "覚えて", 0.2), fx="fade", se="none"),
    big("覚える事 3 つ", 360, 340, 1200, size=110, color=GOLD, L=1, o=w(1, "3 つ")),
])

S7_THREE = S("7-03-three", "", "7-3", "7-5", lambda w: [
    mini(t=0.0, fx="fade", d=0.3, se="none"),
    big("覚える事 3 つ", 360, 120, 1200, size=64, color=GOLD, t=0.0, fx="fade", d=0.3, se="none"),
    row("①", "装備が落ち着いてから 始める", 250, GOLD, x=160, w=1600, L=0, o=w(0, "装備", -0.2), fx="up"),
    row("②", "レベル +1 → 仕上げて売る<br>品質 23% → 覚悟して結晶 (半分は壊れて消える)", 370, GREEN, x=160, w=1600, L=1, o=w(1, "レベル +1", -0.2), fx="up"),
    row("③", "始める前に 天秤で数字を見る", 560, BLUE, x=160, w=1600, L=2, o=w(2, "天秤", -0.3), fx="up"),
    shot("vaal-full", (200, 105, 1300, 180), 410, 680, 1100, L=2, o=w(2, "数字", -0.1), fx="fade", d=0.4),
])

S7_SEED = S("7-06-seed", "", "7-6", "7-6", lambda w: [
    purse("50 神", 200, 250, t=0.1, fx="fade", d=0.3, se="none"),
    doll(t=0.1),
    chip("予算は 必ず守る", 140, 130, RED, fg="#fff", size=40, L=0, o=w(0, "必ず守って", -0.2)),
    chip("増えた分 +25.09 神", 1290, 400, GREEN, size=40, L=0, o=w(0, "増えた分", -0.1), fx="move", d=1.0,
         style="--dx:-1060px;--dy:-60px;z-index:6", ok="袋から装備の枠へ飛ぶ"),
    chip("次の装備の更新に", 1250, 790, GOLD, size=36, L=0, o=w(0, "次の装備")),
    chip("種の 50 神は 残しておく", 140, 540, GOLD, size=36, L=0, o=w(0, "種の 50 神")),
    P(lock(70), 480, 380, L=0, o=w(0, "残して"), se="plaque"),
])

S7_DESK = S("7-07-desk", "", "7-7", "7-8", lambda w: [
    big("ExileDesk", 360, 100, 1200, size=120, color="#ffe27a", t=0.1),  # 頭から (12-28 頭が空になる所の直し)
    shot("vaal-full", (0, 0, 1100, 175), 410, 290, 1100, t=0.4, fx="fade", d=0.4),
    chip("無料", 460, 520, GREEN, size=44, L=0, o=w(0, "無料")),
    chip("Web で開ける", 660, 520, BLUE, size=44, L=0, o=w(0, "Web で開ける")),
    chip("概要欄から", 1060, 520, GOLD, size=44, L=0, o=w(0, "概要欄")),
    P(f'<div class=serif style="width:1200px;text-align:center;border:4px solid {PINK};border-radius:18px;background:rgba(20,16,11,.88);padding:18px;font-size:40px;font-weight:900;color:#f0e2bd">'
      '初心者向けの記事も これから ExileDesk に</div>', 360, 640, L=0, o=w(0, "初心者向けの記事")),
    chip("またね！", 840, 790, GOLD, size=44, L=1, o=0.2),
])

SLIDES = [S7_STEPS, S7_THREE, S7_SEED, S7_DESK]
