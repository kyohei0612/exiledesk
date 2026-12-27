"""章 2 手順の全体 (2-1〜2-13、scenes.md の「5 つの手順」「当たりは 2 つ・仕上げ」)。

- 2-1 は大きな「②」と題 → 5 つの札が左から並ぶ (⑤ 仕上げは少し離す)。
- 2-2〜2-5・2-8 は章 6 (slides_6.py) のゲームの画面を模した作り物の形を写した物: 左にスタッシュ (素材の束、使うと消える)、
  真ん中に大きな 1 個とジェムの説明の窓、右に 5 つの手順の札 (今の手順が光る)。カーソルがオーブを持ってスタッシュから飛び → 光る
  → 説明の窓の値が変わる。1 個のジェム (スパーク) に順に打つ: 安い原石 (レベル 18) → ジェム (2 ソケット、オーナー 12-28)
  → 品質 0% → 20% → ソケット 2 → 5 → コラプト済 → 仕上げの原石 (レベル 20) で 20 + 1 = 21。
- 本物の画面の写しやゲームの UI の絵は使わない (枠・マス・窓は全部ここで描いた物)。アイテムのアイコンだけ手元の PoE2 の物。
"""

from anim_kit import P, ic, ic_uri
from kit import BLUE, GOLD, GREEN, PINK, RED, big, chip, slides_of, stamp, xmark

S = slides_of("2")
GRAY = "#8a8478"
GEM = "SkillGemSpark_gem"  # 例のジェム (スパーク、章 6 と同じ)
UNCUT, PRISM, JEWEL, VAAL, CRYS = "gem_uncut_skill", "gemcutter", "jeweller_perfect", "vaal", "crystallised_corruption"

# スタッシュ (左): x 60・y 120・6 × 5 マス (88px)
SX, SY, SC, SCOLS, SROWS = 60, 120, 88, 6, 5
# 大きく見せる 1 個 (真ん中) と説明の窓 (章 6 と同じ置き場)
BX, BY, BS = 740, 150, 200
TX, TY, TW = 680, 400, 540
ROW_Y = {"lv": TY + 92, "q": TY + 144, "so": TY + 196, "co": TY + 248}
# スタッシュの 1 段目: (アイコン, 左上の数, 右下の札)
MATS = [(UNCUT, "", "Lv18"), (PRISM, "4", ""), (JEWEL, "", ""), (VAAL, "", ""), (UNCUT, "", "Lv20")]
# 右の 5 つの手順の札: (番号, 手順, 素材の名前, アイコン)
STEPS = [("①", "ジェムを作る", "安い原石", UNCUT), ("②", "品質を上げる", "宝石細工師のプリズム", PRISM),
         ("③", "ソケットを増やす", "宝飾職人のオーブ (完全)", JEWEL), ("④", "コラプトする", "ヴァールオーブ", VAAL),
         ("⑤", "仕上げ", "スキルジェムの原石 (レベル20)", UNCUT)]
STX, STW = 1270, 590
STY = [120, 240, 360, 480, 620]  # ⑤ は少し離す
CHIP_TOP, CHIP_LOW = (BX - 60, BY - 70), (TX, TY + 340)  # 大きな 1 個の上・説明の窓の下の札の置き場


def cell_xy(c: int, r: int = 0) -> tuple[int, int]:
    """スタッシュのマス (c, r) の左上"""
    return SX + 8 + c * SC, SY + 52 + r * SC


def grid_html(cols: int, rows: int, cell: int) -> str:
    return "".join(f'<div style="position:absolute;left:{8 + (i % cols) * cell}px;top:{52 + (i // cols) * cell}px;width:{cell - 4}px;height:{cell - 4}px;'
                   'background:linear-gradient(#17130e,#0d0b08);border:1px solid #3a3226;box-shadow:inset 0 0 8px #000"></div>'
                   for i in range(cols * rows))


def stash() -> str:
    """スタッシュの窓 (マスだけ、ゲームの窓を模した作り物)。素材の束は mat() で別に置く"""
    w, h = SCOLS * SC + 12, SROWS * SC + 60
    return P(f'<div style="position:relative;width:{w}px;height:{h}px;border:3px solid #6b5a3a;border-radius:6px;'
             f'background:rgba(10,8,6,.94);box-shadow:0 0 0 2px #0b0807,0 0 40px #000">'
             f'<div class=serif style="height:44px;line-height:44px;text-align:center;font-size:26px;font-weight:900;color:#e8d29a;letter-spacing:4px;'
             f'background:linear-gradient(#3a2f18,#1d170c);border-bottom:2px solid #6b5a3a">スタッシュ</div>'
             f'{grid_html(SCOLS, SROWS, SC)}</div>', SX, SY, t=0.0, fx="fade", d=0.3, se="none")


def mat(c: int, **kw) -> str:
    """スタッシュの c 番目のマスの束 (アイコン + 左上に数・右下にレベルの札)。使ったら out で消える"""
    key, n, tag = MATS[c]
    size = 72
    num = (f'<div style="position:absolute;left:4px;top:2px;font-size:22px;font-weight:900;color:#fff;text-shadow:0 0 4px #000,0 0 4px #000">{n}</div>'
           if n else "")
    lv = (f'<div style="position:absolute;right:4px;bottom:2px;font-size:18px;font-weight:900;color:#ffe27a;text-shadow:0 0 4px #000,0 0 4px #000">{tag}</div>'
          if tag else "")
    kw = {"t": 0.0, "fx": "fade", "d": 0.15, "se": "none", "ok": "スタッシュのマスの束", **kw}
    x, y = cell_xy(c)
    return P(f'<div style="position:relative;width:{SC - 4}px;height:{SC - 4}px"><img src="{ic_uri(key)}" style="position:absolute;'
             f'left:{(SC - 4 - size) // 2}px;top:{(SC - 4 - size) // 2}px;width:{size}px;height:{size}px;object-fit:contain">{num}{lv}</div>',
             x + 3, y + 3, **kw)


def slot(**kw) -> str:
    """大きな 1 個の空のマス (ジェムを作る前)"""
    return P(f'<div style="width:{BS}px;height:{BS}px;border:3px solid #6b5a3a;border-radius:8px;background:radial-gradient(circle,#2a2216,#0d0b08);'
             f'box-shadow:0 0 30px #000"></div>', BX, BY, **kw)


def big_gem(**kw) -> str:
    """真ん中の大きな 1 個 (枠つきのマス)"""
    return P(f'<div style="width:{BS}px;height:{BS}px;border:3px solid #6b5a3a;border-radius:8px;background:radial-gradient(circle,#2a2216,#0d0b08);'
             f'display:flex;align-items:center;justify-content:center;box-shadow:0 0 30px #000"><img src="{ic_uri(GEM)}" style="width:{BS - 30}px;height:{BS - 30}px"></div>',
             BX, BY, **kw)


def tooltip(**kw) -> str:
    """ジェムの説明の窓 (ゲームの説明の窓を模した作り物)。値は value() で行ごとに重ねる"""
    rows = "".join(f'<div style="position:absolute;left:30px;top:{y - TY}px;font-size:32px;font-weight:700;color:#9a9080">{k}</div>'
                   for k, y in (("レベル", ROW_Y["lv"]), ("品質", ROW_Y["q"]), ("ソケット", ROW_Y["so"])))
    return P(f'<div style="position:relative;width:{TW}px;height:310px;border:3px solid #8a7a5a;background:rgba(8,7,10,.96);box-shadow:0 0 30px #000">'
             f'<div class=serif style="height:70px;line-height:70px;text-align:center;font-size:40px;font-weight:900;color:#9fd8ff;'
             f'background:linear-gradient(#1a2a3a,#0c141c);border-bottom:2px solid #4a6a8a">スパーク<span style="font-size:24px;color:#7f9fbf;margin-left:14px">スキルジェム</span></div>'
             f'{rows}</div>', TX, TY, **kw)


def value(text: str, row: str, color: str = "#f0e2bd", **kw) -> str:
    kw = {"ok": "説明の窓の中の値", "se": "none", "fx": "fade", "d": 0.3, "cls": "fadeout", **kw}  # 値の入れ替えは横に滑らせない
    return P(f'<div style="width:300px;text-align:right;font-size:34px;font-weight:900;color:{color}">{text}</div>', TX + TW - 330, ROW_Y[row] - 2, **kw)


def corrupted(**kw) -> str:
    """説明の窓の赤い行「コラプト済」"""
    kw = {"ok": "説明の窓の中の値", "se": "none", "fx": "fade", "d": 0.3, **kw}
    return P('<div style="width:480px;font-size:34px;font-weight:900;color:#ff5a4a;text-shadow:0 0 12px #a01a10">コラプト済</div>', TX + 30, ROW_Y["co"] - 2, **kw)


def cursor(key: str, from_xy: tuple[int, int], L: int, o: float, out: float, d: float = 0.8) -> str:
    """カーソルがオーブを持ってスタッシュのマスから大きな 1 個まで動く (fx move)"""
    tx, ty = BX + BS // 2 - 10, BY + BS // 2 - 20
    dx, dy = from_xy[0] - tx, from_xy[1] - ty
    arrow = ('<svg width="44" height="58" viewBox="0 0 22 29" style="position:absolute;left:30px;top:30px">'
             '<path d="M1 1 L1 24 L7 18 L11 28 L15 26 L11 17 L20 17 Z" fill="#f4ecd8" stroke="#1a140c" stroke-width="2"/></svg>')
    return P(f'<div style="position:relative;width:90px;height:90px"><img src="{ic_uri(key)}" style="width:64px;height:64px;filter:drop-shadow(0 0 10px #ffd36b)">{arrow}</div>',
             tx, ty, L=L, o=o, fx="move", d=d, style=f"--dx:{dx}px;--dy:{dy}px;z-index:6", out_L=L, out_o=out, se="none", ok="カーソル (動いて重なる)")


def flash(color: str, L: int, o: float) -> str:
    """打った所が光る"""
    return P(f'<div style="width:{BS + 80}px;height:{BS + 80}px;border-radius:50%;background:radial-gradient(circle,{color}ee,{color}00 70%)"></div>',
             BX - 40, BY - 40, L=L, o=o, fx="fade", d=0.5, out_L=L, out_o=o + 1.0, se="plaque", ok="打った光", style="z-index:5",
             cls="fadeout")  # ゆっくり 1 回光って、その場で薄く消える (オーナー 12-28「ちらつき」)


def step_card(i: int, **kw) -> str:
    """右の手順の札 (番号・アイコン・手順・素材の名前)"""
    n, name, sub, key = STEPS[i]
    return P(f'<div style="width:{STW}px;height:100px;box-sizing:border-box;display:flex;align-items:center;gap:14px;padding:0 16px;'
             f'border:3px solid #6b5a3a;border-radius:12px;background:rgba(14,11,8,.92);box-shadow:0 0 20px #000">'
             f'<div class=serif style="font-size:48px;font-weight:900;color:{GOLD};line-height:1">{n}</div>'
             f'<img src="{ic_uri(key)}" style="width:68px;height:68px;object-fit:contain">'
             f'<div><div class=serif style="font-size:32px;font-weight:900;color:#f0e2bd;line-height:1.2">{name}</div>'
             f'<div style="font-size:22px;font-weight:700;color:#b8a888;line-height:1.3">{sub}</div></div></div>', STX, STY[i], **kw)


def step_glow(i: int, color: str = GOLD, **kw) -> str:
    """今の手順の札を光らせる枠"""
    kw = {"fx": "fade", "d": 0.3, "se": "none", "ok": "今の手順の札の光", **kw}
    return P(f'<div style="width:{STW + 16}px;height:116px;border:4px solid {color};border-radius:16px;box-shadow:0 0 26px {color},inset 0 0 22px {color}88"></div>',
             STX - 8, STY[i] - 8, **kw)


def steps() -> list[str]:
    return [step_card(i, t=0.0, fx="fade", d=0.3, se="none") for i in range(5)]


# 2-1 大きな「②」と題 → 5 つの札が左から並ぶ (⑤ 仕上げは少し離して)
ROW_X = [50, 370, 690, 1010, 1470]


def big_step(i: int, **kw) -> str:
    n, name, sub, key = STEPS[i]
    w = 380 if i == 4 else 300
    sub = sub.replace("オーブ ", "オーブ<br>").replace(" (レベル20)", "<br>(レベル20)").replace("細工師の", "細工師の<br>")
    return P(f'<div style="width:{w}px;box-sizing:border-box;text-align:center;padding:16px 12px 18px;border:4px solid {GOLD if i < 4 else GREEN};'
             f'border-radius:18px;background:rgba(20,16,11,.92);box-shadow:0 0 24px #000">'
             f'<div class=serif style="font-size:56px;font-weight:900;color:{GOLD};line-height:1">{n}</div>'
             f'<img src="{ic_uri(key)}" style="width:110px;height:110px;object-fit:contain;margin:8px 0">'
             f'<div class=serif style="font-size:32px;font-weight:900;color:#f0e2bd;line-height:1.25">{name}</div>'
             f'<div style="font-size:22px;font-weight:700;color:#b8a888;line-height:1.3;margin-top:6px">{sub}</div></div>', ROW_X[i], 430, **kw)


S2_STEPS = S("2-01-steps", "", "2-1", "2-1", lambda w: [
    big("②", 660, 60, 600, size=130, color="#c9a95a", t=0.1, fx="zoom", d=0.6, se="chapter"),
    big("手順の全体", 460, 262, 1000, size=84, t=0.3, fx="up", d=0.5, se="none"),
    *[big_step(i, L=0, o=w(0, word, -0.3), fx="up", d=0.4, se="none")
      for i, word in enumerate(("ジェムを作る", "品質を上げる", "ソケットを増やす", "コラプトする", "最後に仕上げ"))],
    P(f'<div style="font-size:80px;font-weight:900;color:{GREEN};line-height:1;font-family:sans-serif;text-shadow:0 0 20px {GREEN}">→</div>',
      1350, 580, L=0, o=w(0, "最後に仕上げ", -0.5), fx="fade", d=0.4, se="none"),
])

# 2-2・2-3 ① 安い原石 → ジェム、② 宝石細工師のプリズム 4 個 → 品質 0% → 20%
S2_MAKE = S("2-02-make", "", "2-2", "2-3", lambda w: [
    stash(), *steps(),
    mat(0, out_L=0, out_o=w(0, "原石を使って", 0.2)),
    mat(1, out_L=1, out_o=w(1, "20%", 0.1)),
    mat(2), mat(3), mat(4),
    step_glow(0, t=0.0, out_L=1, out_o=0.0),
    step_glow(1, L=1, o=0.0),
    slot(t=0.0, fx="fade", d=0.3, se="none", out_L=0, out_o=w(0, "作るの", -0.2)),
    chip("安い原石 (レベル 18)", *CHIP_TOP, GOLD, size=30, L=0, o=w(0, "安い", -0.2), out_L=1, out_o=0.0),
    cursor(UNCUT, cell_xy(0), 0, w(0, "原石を使って", -0.5), w(0, "作るの", -0.1)),
    flash(GOLD, 0, w(0, "作るの", -0.3)),
    big_gem(L=0, o=w(0, "作るの", -0.2), fx="fade", d=0.4, se="none"),
    tooltip(L=0, o=w(0, "作るの", 0.0), fx="fade", d=0.3, se="none"),
    value("18", "lv", L=0, o=w(0, "作るの", 0.1)),
    value("0%", "q", L=0, o=w(0, "作るの", 0.1), out_L=1, out_o=w(1, "20%", 0.05)),
    value("● ●", "so", GOLD, L=0, o=w(0, "作るの", 0.1)),
    chip("原石 → ジェム 1 つ", *CHIP_LOW, GOLD, size=34, L=0, o=w(0, "作るの", 0.3), out_L=1, out_o=0.0),
    cursor(PRISM, cell_xy(1), 1, w(1, "宝石細工師", -0.4), w(1, "20%", 0.3)),
    flash(GREEN, 1, w(1, "20%", -0.05)),
    value("+20%", "q", GREEN, L=1, o=w(1, "20%", 0.1), d=0.4),
    chip("品質 0% → 20%", *CHIP_LOW, GREEN, size=34, L=1, o=w(1, "20%", 0.2)),
    chip("プリズム 4 個で 20%", *CHIP_TOP, GREEN, size=30, L=1, o=w(1, "プリズム 4 個", -0.2)),
])


def base(lv: str, lv_color: str = "#f0e2bd", lv_out: tuple[int, float] | None = None, q: str = "+20%", so: str = "● ● ● ● ●", co: bool = True) -> list[str]:
    """ゲームの画面の土台 (スタッシュ・手順・大きな 1 個・説明の窓と今の値)。t=0 から出ている"""
    lo = {"out_L": lv_out[0], "out_o": lv_out[1]} if lv_out else {}
    out = [stash(), *steps(), big_gem(t=0.0, fx="fade", d=0.3, se="none"), tooltip(t=0.0, fx="fade", d=0.3, se="none"),
           value(lv, "lv", lv_color, t=0.0, **lo), value(q, "q", GREEN, t=0.0)]
    if so:
        out.append(value(so, "so", GOLD, t=0.0))
    if co:
        out.append(corrupted(t=0.0))
    return out


# 2-4・2-5 ③ 宝飾職人のオーブ (完全) → ソケット 2 → 5、④ ヴァールオーブ → コラプト済
S2_ORBS = S("2-04-orbs", "", "2-4", "2-5", lambda w: [
    *base("18", so="", co=False),
    value("● ●", "so", GOLD, t=0.0, out_L=0, out_o=w(0, "5 個", 0.05)),
    mat(2, out_L=0, out_o=w(0, "5 個", 0.0)),
    mat(3, out_L=1, out_o=w(1, "コラプトして", 0.0)),
    mat(4),
    step_glow(2, t=0.0, out_L=1, out_o=0.0),
    step_glow(3, RED, L=1, o=0.0),
    chip("サポートジェムをはめる穴 ＝ ソケット", *CHIP_TOP, GOLD, size=28, L=0, o=w(0, "サポートジェム", -0.3), out_L=1, out_o=0.0),
    cursor(JEWEL, cell_xy(2), 0, w(0, "宝飾職人", -0.4), w(0, "5 個", 0.3)),
    flash(GOLD, 0, w(0, "5 個", -0.05)),
    value("● ● ● ● ●", "so", GOLD, L=0, o=w(0, "5 個", 0.1), fx="pop"),
    chip("5 ソケット ＝ サポートジェムをはめるのに必要", *CHIP_LOW, GOLD, size=30, L=0, o=w(0, "必要", -0.3), out_L=1, out_o=0.0),
    cursor(VAAL, cell_xy(3), 1, w(1, "ヴァールオーブ", -0.6), w(1, "コラプトして", 0.3)),
    flash(RED, 1, w(1, "コラプトして", -0.1)),
    P(f'<div style="width:{BS + 20}px;height:{BS + 20}px;border-radius:12px;box-shadow:0 0 40px {RED},inset 0 0 40px {RED}"></div>', BX - 10, BY - 10,
      L=1, o=w(1, "コラプトして", 0.1), fx="fade", d=0.4, se="none", ok="ジェムが赤く光る"),
    corrupted(L=1, o=w(1, "コラプトして", 0.2), fx="pop"),
    chip("予測できない変化", *CHIP_TOP, RED, fg="#fff", size=30, L=1, o=w(1, "予測", -0.2)),
    chip("コラプトの後は できる事が とても少ない", *CHIP_LOW, "#3a2020", fg="#ffb0a0", size=30, L=1, o=w(1, "そのあと", -0.3)),
], cont=True)  # 前の絵と同じ画面の続き: 頭から出たまま (オーナー 12-28「ちらつき」)


# 2-6・2-7 「？」→ 3 つの箱: レベル +1・品質 23%・失敗品
def outcome(label: str, sub: str, color: str, x: int, y: int, w: int = 480, gray: bool = False, fg: str = "#111", **kw) -> str:
    f = "filter:grayscale(1) brightness(.6);" if gray else ""
    return P(f'<div style="width:{w}px;box-sizing:border-box;text-align:center;border:4px solid {color};border-radius:18px;background:rgba(14,11,8,.94);'
             f'box-shadow:0 0 26px {color}55;overflow:hidden">'
             f'<div class=serif style="font-size:48px;font-weight:900;color:{fg};background:{color};padding:10px 0;line-height:1.2">{label}</div>'
             f'<img src="{ic_uri(GEM)}" style="width:120px;height:120px;margin:16px 0 4px;{f}">'
             f'<div style="font-size:28px;font-weight:700;color:#d8c8a4;padding:0 0 18px">{sub}</div></div>', x, y, **kw)


def red_gem(x: int, y: int, size: int = 200, **kw) -> str:
    """コラプト済の 1 個 (赤い枠)"""
    return P(f'<div style="width:{size}px;height:{size}px;border:4px solid {RED};border-radius:10px;background:radial-gradient(circle,#3a1610,#0d0b08);'
             f'display:flex;align-items:center;justify-content:center;box-shadow:0 0 36px {RED}"><img src="{ic_uri(GEM)}" style="width:{size - 30}px;height:{size - 30}px"></div>',
             x, y, **kw)


S2_BOXES = S("2-06-boxes", "", "2-6", "2-7", lambda w: [
    red_gem(760, 70, t=0.0, fx="pop", d=0.4, se="none"),
    big("？", 1030, 70, 200, size=150, color=PINK, t=0.3, fx="pop", d=0.4, se="plaque", out_L=1, out_o=0.0),
    stamp("選べない", 1000, 120, size=56, L=1, o=w(1, "選べないわ", 0.0)),
    chip("当たりは 2 つ", 160, 330, GOLD, size=40, L=1, o=w(1, "当たりは", -0.2)),
    outcome("レベル +1", "レベルが 1 上がる", GREEN, 160, 420, L=1, o=w(1, "レベルが", -0.2), fx="up"),
    outcome("品質 23%", "品質が 23% になる", BLUE, 720, 420, L=1, o=w(1, "品質が", -0.2), fx="up"),
    chip("それ以外", 1280, 330, GRAY, fg="#fff", size=40, L=1, o=w(1, "それ以外", -0.2)),
    outcome("失敗品", "当たり以外", GRAY, 1280, 420, gray=True, fg="#fff", L=1, o=w(1, "失敗品", -0.2), fx="up"),
])

# 2-8 ⑤ 仕上げ: レベル +1 の 1 個にスキルジェムの原石 (レベル20) → 20 + 1 = 21 → 出品
S2_FINISH = S("2-08-finish", "", "2-8", "2-8", lambda w: [
    *base("19 (+1)", GREEN, lv_out=(0, w(0, "ジェムのレベル", -0.2))),
    mat(4, out_L=0, out_o=w(0, "ジェムのレベル", -0.3)),
    step_glow(4, GREEN, t=0.0),
    chip("当たり ＝ レベル +1 の 1 個", *CHIP_TOP, GREEN, size=30, L=0, o=w(0, "レベル +1", -0.2), out_L=0, out_o=w(0, "そこに", -0.3)),
    chip("スキルジェムの原石 (レベル20)", SX, SY + 520, GOLD, size=28, L=0, o=w(0, "レベル 20 の原石", -0.3)),
    cursor(UNCUT, cell_xy(4), 0, w(0, "レベル 20 の原石", -0.3), w(0, "ジェムのレベル", 0.1)),
    flash(GREEN, 0, w(0, "ジェムのレベル", -0.3)),
    value("20 (+1)", "lv", GREEN, L=0, o=w(0, "20 になって", -0.2), fx="pop", out_L=0, out_o=w(0, "レベル 21", -0.1)),
    chip("レベル 20 ＋ 1 ＝ 21", *CHIP_TOP, GREEN, size=30, L=0, o=w(0, "そこに", -0.1)),
    value("21", "lv", GREEN, L=0, o=w(0, "レベル 21", 0.0), fx="pop"),
    chip("出品 → これを売る", *CHIP_LOW, GOLD, size=34, L=0, o=w(0, "これを売る", -0.3), se="plaque"),
])


def fly(key: str, from_xy: tuple[int, int], to_xy: tuple[int, int], size: int, **kw) -> str:
    """アイコンが from から to へ飛ぶ (fx move)"""
    dx, dy = from_xy[0] - to_xy[0], from_xy[1] - to_xy[1]
    return P(f'<img src="{ic_uri(key)}" style="width:{size}px;height:{size}px;object-fit:contain;filter:drop-shadow(0 0 14px {GOLD})">', *to_xy,
             fx="move", d=0.8, style=f"--dx:{dx}px;--dy:{dy}px;z-index:6", se="none", ok="飛んで箱に入る原石", **kw)


# 2-9・2-10 最初からレベル 20 で作らない? → 当たりにだけ原石が飛ぶ → 節約
S2_SAVE = S("2-09-save", "", "2-9", "2-10", lambda w: [
    ic(UNCUT, 160, 780, 70, t=0.0, fx="pop", d=0.4, se="none"),
    chip("レベル 20", 780, 250, GOLD, size=30, t=0.2, fx="fade", d=0.3, se="none"),
    big("？", 1030, 70, 200, size=150, color=PINK, t=0.3, fx="pop", d=0.4, se="plaque", out_L=1, out_o=0.0),
    chip("高い", 1020, 110, RED, fg="#fff", size=56, L=1, o=w(1, "高いの", -0.3)),
    outcome("当たり", "売ると決まった物", GREEN, 240, 380, w=560, t=0.5, fx="up"),  # 頭から当たりと外れの箱 (ブラック 12-28 ③)
    chip("40 個のうち 6 個 (例)", 330, 680, GREEN, size=32, t=0.8, fx="fade", d=0.3, se="none"),
    outcome("外れ", "失敗品", GRAY, 1120, 380, w=560, gray=True, fg="#fff", t=0.7, fx="up"),
    chip("残り 34 個 (例)", 1260, 680, GRAY, fg="#fff", size=32, t=1.0, fx="fade", d=0.3, se="none"),
    fly(UNCUT, (790, 80), (680, 500), 100, L=1, o=w(1, "当たりにだけ", -0.2)),
    P(f'<img src="{ic_uri(UNCUT)}" style="width:100px;height:100px;object-fit:contain;filter:grayscale(1) brightness(.5)">', 1560, 500,
      L=1, o=w(1, "外れの分", -0.4), fx="fade", d=0.3, se="none", ok="外れの箱の行かない原石"),
    xmark(1550, 480, size=130, L=1, o=w(1, "外れの分", -0.1), fx="pop", d=0.3, ok="行かない原石に打つ ✕"),
    chip("外れの分の原石代が かからない", 240, 760, GOLD, size=36, L=1, o=w(1, "原石代", -0.3)),
    stamp("節約", 1000, 740, size=60, color=GREEN, L=1, o=w(1, "かからない", -0.2)),
])


# 2-11・2-12 品質 23% → 結晶 → レベル +1 → 仕上げ → 「レベル 21 + 品質 23% = 完成品」
def flow_card(key: str, label: str, sub: str, color: str, x: int, **kw) -> str:
    return P(f'<div style="width:330px;box-sizing:border-box;text-align:center;border:4px solid {color};border-radius:18px;background:rgba(14,11,8,.94);'
             f'box-shadow:0 0 22px {color}55;padding:14px 10px 16px"><img src="{ic_uri(key)}" style="width:100px;height:100px;object-fit:contain">'
             f'<div class=serif style="font-size:38px;font-weight:900;color:#f0e2bd;line-height:1.25;margin-top:6px">{label}</div>'
             f'<div style="font-size:24px;font-weight:700;color:#b8a888;margin-top:4px">{sub}</div></div>', x, 170, **kw)


def flow_arrow(x: int, **kw) -> str:
    return P(f'<div style="font-size:72px;font-weight:900;color:{GOLD};line-height:1;font-family:sans-serif;text-shadow:0 0 18px {GOLD}">→</div>',
             x, 250, fx="fade", d=0.4, se="none", **kw)


S2_KANSEI = S("2-11-kansei", "", "2-11", "2-12", lambda w: [
    flow_card(GEM, "品質 23%", "当たりの 1 個", BLUE, 60, L=0, o=0.2, fx="up"),
    flow_arrow(410, L=0, o=w(0, "コラプトの結晶", -0.5)),
    flow_card(CRYS, "コラプトの結晶", "を打つ", RED, 520, L=0, o=w(0, "コラプトの結晶", -0.2), fx="up"),
    flow_arrow(870, L=0, o=w(0, "うまくいって", -0.3)),
    flow_card(GEM, "レベル +1", "うまくいったら", GREEN, 980, L=0, o=w(0, "うまくいって", -0.1), fx="up"),
    flow_arrow(1330, L=0, o=w(0, "仕上げて", -0.4)),
    flow_card(UNCUT, "仕上げ", "原石 (レベル20)", GOLD, 1440, L=0, o=w(0, "仕上げて", -0.2), fx="up"),
    P(f'<div style="width:1200px;text-align:center;border:5px solid {GOLD};border-radius:22px;background:linear-gradient(#5a4210,#2a1d08);'
      f'box-shadow:0 0 50px {GOLD}aa;padding:24px 30px"><div class=serif style="font-size:60px;font-weight:900;color:#fff4cc;line-height:1.3">'
      f'レベル 21 ＋ 品質 23%</div><div class=serif style="font-size:96px;font-weight:900;color:#ffe27a;line-height:1.2;text-shadow:0 0 30px {GOLD}">'
      f'＝ 完成品</div></div>', 360, 470, L=0, o=w(0, "レベル 21", -0.2), fx="up", d=0.5, se="plaque"),
    P(f'<div style="width:1260px;height:330px;border-radius:30px;background:radial-gradient(ellipse,{GOLD}66,{GOLD}00 70%)"></div>', 330, 445,
      L=1, o=0.1, fx="fade", d=0.4, se="none", pulse=True, ok="完成品の札がきらりと光る"),
    *[P(f'<div style="font-size:64px;color:#fff6c8;line-height:1;text-shadow:0 0 20px {GOLD}">✦</div>', x, y, L=1, o=0.2 + 0.15 * i, fx="pop", d=0.4,
        se="none", ok="きらり")
      for i, (x, y) in enumerate(((380, 450), (1490, 470), (420, 700), (1480, 720)))],
])


# 2-13 「レベル +1 → 仕上げて売る」「品質 23% → 結晶」の 2 本の矢印 → 「章 5 で計算」(ブラック 12-28、手順の ⑤ と取り違えないように)
def route(key: str, frm: str, to: str, color: str, y: int, **kw) -> str:
    return P(f'<div style="width:1400px;box-sizing:border-box;display:flex;align-items:center;gap:30px;padding:18px 34px;border-left:14px solid {color};'
             f'border-radius:16px;background:rgba(20,16,11,.92);box-shadow:0 0 26px #000">'
             f'<img src="{ic_uri(key)}" style="width:96px;height:96px;object-fit:contain">'
             f'<div class=serif style="font-size:56px;font-weight:900;color:{color};white-space:nowrap">{frm}</div>'
             f'<div style="font-size:72px;font-weight:900;color:{color};line-height:1;font-family:sans-serif">→</div>'
             f'<div class=serif style="font-size:56px;font-weight:900;color:#f0e2bd;white-space:nowrap">{to}</div></div>', 260, y, **kw)


S2_SPLIT = S("2-13-split", "", "2-13", "2-13", lambda w: [
    chip("完成品 ＝ たいてい いちばん高い", 260, 70, GOLD, size=40, t=0.1, fx="up", d=0.4, se="none"),
    route(GEM, "レベル +1", "仕上げて売る", GREEN, 200, L=0, o=w(0, "分ける", -0.8), fx="left", d=0.5),
    route(CRYS, "品質 23%", "結晶", BLUE, 400, L=0, o=w(0, "分ける", -0.3), fx="left", d=0.5),
    chip("章 5 で計算", 260, 640, GOLD, size=56, L=0, o=w(0, "計算の章", -0.3), se="plaque"),
])

SLIDES = [S2_STEPS, S2_MAKE, S2_ORBS, S2_BOXES, S2_FINISH, S2_SAVE, S2_KANSEI, S2_SPLIT]
