"""章 6 実践編のゲームの画面を模した作り物の部品 (スタッシュ・持ち物・大きな 1 個・説明の窓・カーソル・光・タブ)。slides_6.py から分けた (12-28、1 ファイル 500 行まで)。"""

# ruff: noqa: F401
from anim_kit import P, ic
from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, big, box, chdoor, chip, shot, slides_of, stamp, xmark
from slides_7 import doll, gold, img, in_slot, item, listing, night, orb, purse, ring_icon, seq, sky, spot
from shots import HISTORY_BTN, LEDGER_HEAD, SOLD_COLS, SOLD_ROWS, USED_COLS, USED_ROW0, USED_ROWS, Grid, note

S = slides_of("6")
GRAY = "#8a8478"
GEM = "SkillGemSpark_gem"  # 例のジェム (スパーク、天秤の撮影と同じ)

# スタッシュ (左): x 60・y 120・6 × 7 マス (88px)
SX, SY, SC, SCOLS, SROWS = 60, 120, 88, 6, 7
# 持ち物 (右上): x 1260・y 160・12 × 5 マス (48px)
IX, IY, IC, ICOLS, IROWS = 1260, 160, 48, 12, 5
# 大きく見せる 1 個 (真ん中) と説明の窓
BX, BY, BS = 740, 150, 200
TX, TY, TW = 680, 400, 540
ROW_Y = {"lv": TY + 92, "q": TY + 144, "so": TY + 196, "co": TY + 248}  # 説明の窓の行 (レベル・品質・ソケット・コラプト)
N = 40  # 予算 42 神で 40 回 (天秤の runsOf、12-28)
MATS = [("gem_uncut_skill", "40"), ("gemcutter", "160"), ("jeweller_perfect", "40"), ("vaal", "40"), ("gem_uncut_skill", "6")]  # スタッシュの 1 段目


def cell_xy(c: int, r: int = 0) -> tuple[int, int]:
    """スタッシュのマス (c, r) の左上"""
    return SX + 8 + c * SC, SY + 52 + r * SC


def grid_html(cols: int, rows: int, cell: int) -> str:
    return "".join(f'<div style="position:absolute;left:{8 + (i % cols) * cell}px;top:{52 + (i // cols) * cell}px;width:{cell - 4}px;height:{cell - 4}px;'
                   'background:linear-gradient(#17130e,#0d0b08);border:1px solid #3a3226;box-shadow:inset 0 0 8px #000"></div>'
                   for i in range(cols * rows))


def panel(title: str, x: int, y: int, cols: int, rows: int, cell: int, inner: str = "") -> str:
    """マス目の窓 (スタッシュ・持ち物を模した作り物)。inner = マスに置く物 (窓の中の絶対位置)"""
    w, h = cols * cell + 12, rows * cell + 60
    return P(f'<div style="position:relative;width:{w}px;height:{h}px;border:3px solid #6b5a3a;border-radius:6px;'
             f'background:rgba(10,8,6,.94);box-shadow:0 0 0 2px #0b0807,0 0 40px #000">'
             f'<div class=serif style="height:44px;line-height:44px;text-align:center;font-size:26px;font-weight:900;color:#e8d29a;letter-spacing:4px;'
             f'background:linear-gradient(#3a2f18,#1d170c);border-bottom:2px solid #6b5a3a">{title}</div>'
             f'{grid_html(cols, rows, cell)}{inner}</div>', x, y, t=0.0, fx="fade", d=0.3, se="none")


def stack(key: str, n: str, c: int, cell: int = SC, size: int = 72) -> str:
    """スタッシュのマスの束 (アイコン + 左上に数、ゲームの束の見た目を模す)。panel の inner に入れる"""
    x, y = 8 + c * cell + (cell - 4 - size) // 2, 52 + (cell - 4 - size) // 2
    from anim_kit import ic_uri  # noqa: PLC0415
    return (f'<img src="{ic_uri(key)}" style="position:absolute;left:{x}px;top:{y}px;width:{size}px;height:{size}px;object-fit:contain">'
            f'<div style="position:absolute;left:{8 + c * cell + 4}px;top:54px;font-size:22px;font-weight:900;color:#fff;text-shadow:0 0 4px #000,0 0 4px #000">{n}</div>')


def stash() -> str:
    """スタッシュの窓 (マスだけ)。素材の束は mat() で別に置き、使ったら数が減って 0 で消える (ブラック 12-27 の直し ②)"""
    return panel("スタッシュ", SX, SY, SCOLS, SROWS, SC)


def mat(c: int, steps: list[tuple[str, dict]], key: str | None = None) -> list[str]:
    """スタッシュの c 番目のマスの束。steps = [(数, 出る時と消える時の kw)...]。数が "" の段は置かない (0 = 絵を消す)"""
    key = key or MATS[c][0]
    out = []
    for n, kw in steps:
        if not n:
            continue
        kw = {"fx": "fade", "d": 0.15, "se": "none", "ok": "スタッシュのマスの束", **kw}
        # 窓の枠 (3px) の内側から測る。stack() の中の位置は窓の左上から (マスは左 8・上 52)
        out.append(P(f'<div style="position:relative;width:{SC + 4}px;height:{SC + 52}px">{stack(key, n, 0)}</div>', SX + 3 + c * SC, SY + 3, **kw))
    return out


def stay(c: int) -> list[str]:
    """使わない束 (その絵の間ずっと同じ数)"""
    return mat(c, [(MATS[c][1], {"t": 0.0})])


def gem_uri() -> str:
    from anim_kit import ic_uri  # noqa: PLC0415
    return ic_uri(GEM)


def inv_gems(gray_after: int | None = None) -> str:
    """持ち物の N 個 (窓の中の絵)。"""
    from anim_kit import ic_uri  # noqa: PLC0415
    s = 40
    return "".join(f'<img src="{ic_uri(GEM)}" style="position:absolute;left:{8 + (i % ICOLS) * IC + (IC - 4 - s) // 2}px;top:{52 + (i // ICOLS) * IC + (IC - 4 - s) // 2}px;'
                   f'width:{s}px;height:{s}px">' for i in range(N))


def inventory(with_gems: bool = True) -> str:
    return panel("持ち物", IX, IY, ICOLS, IROWS, IC, inv_gems() if with_gems else "")


def wave(color: str, L: int, o: float, label: str, **out) -> list[str]:
    """持ち物の残りを列ごとに光らせる (早送り)"""
    return [P(f'<div style="width:{IC - 2}px;height:{IROWS * IC - 2}px;border-radius:6px;background:{color}55;box-shadow:0 0 18px {color}"></div>',
              IX + 7 + c * IC, IY + 54, L=L, o=o + 0.08 * c, fx="fade", d=0.25, se="none", ok="持ち物の列を光らせる早送り")
            for c in range(ICOLS)] + [chip(f"▶▶ 残り {N - 1} 個 {label}", IX + 40, IY + 330, color, size=34, L=L, o=o, **out)]


def big_gem(key: str = GEM, **kw) -> str:
    """真ん中の大きな 1 個 (枠つきのマス)"""
    from anim_kit import ic_uri  # noqa: PLC0415
    return P(f'<div style="width:{BS}px;height:{BS}px;border:3px solid #6b5a3a;border-radius:8px;background:radial-gradient(circle,#2a2216,#0d0b08);'
             f'display:flex;align-items:center;justify-content:center;box-shadow:0 0 30px #000"><img src="{ic_uri(key)}" style="width:{BS - 30}px;height:{BS - 30}px"></div>',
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
    kw.setdefault("ok", "説明の窓の中の値")
    kw.setdefault("se", "none")
    return P(f'<div style="width:300px;text-align:right;font-size:34px;font-weight:900;color:{color}">{text}</div>', TX + TW - 330, ROW_Y[row] - 2, **kw)


def cursor(key: str, from_xy: tuple[int, int], L: int, o: float, out: float, d: float = 0.9) -> str:
    """カーソルがオーブを持ってスタッシュのマスから大きな 1 個まで動く (fx move)"""
    from anim_kit import ic_uri  # noqa: PLC0415
    tx, ty = BX + BS // 2 - 10, BY + BS // 2 - 20
    dx, dy = from_xy[0] - tx, from_xy[1] - ty
    arrow = ('<svg width="44" height="58" viewBox="0 0 22 29" style="position:absolute;left:30px;top:30px">'
             '<path d="M1 1 L1 24 L7 18 L11 28 L15 26 L11 17 L20 17 Z" fill="#f4ecd8" stroke="#1a140c" stroke-width="2"/></svg>')
    return P(f'<div style="position:relative;width:90px;height:90px"><img src="{ic_uri(key)}" style="width:64px;height:64px;filter:drop-shadow(0 0 10px #ffd36b)">{arrow}</div>',
             tx, ty, L=L, o=o, fx="move", d=d, style=f"--dx:{dx}px;--dy:{dy}px;z-index:6", out_L=L, out_o=out, se="none", ok="カーソル (動いて重なる)")


def flash(color: str, L: int, o: float) -> str:
    """打った所が光る"""
    return P(f'<div style="width:{BS + 80}px;height:{BS + 80}px;border-radius:50%;background:radial-gradient(circle,{color}ee,{color}00 70%)"></div>',
             BX - 40, BY - 40, L=L, o=o, fx="pop", d=0.3, out_L=L, out_o=o + 0.5, se="plaque", ok="打った光", style="z-index:5")


def base(lv: str = "18", q: str = "0%", so: str = "● ●") -> list[str]:
    """ゲームの画面の土台 (スタッシュ・持ち物・大きな 1 個・説明の窓と今の値)。t=0 から出ている"""
    return [stash(), inventory(), big_gem(t=0.0, fx="fade", d=0.3, se="none"), tooltip(t=0.0, fx="fade", d=0.3, se="none"),
            value(lv, "lv", t=0.0, fx="fade", d=0.3)]


def sorted_tab(title: str, color: str, x: int, n: int, cols: int, gray: bool = False, y: int = 200, **kw) -> str:
    """スタッシュのタブを模した箱 (見出しの帯 + マス + ジェム n 個)"""
    from anim_kit import ic_uri  # noqa: PLC0415
    cell, rows = 56, 5
    f = "filter:grayscale(1) brightness(.6);" if gray else ""
    gems = "".join(f'<img src="{ic_uri(GEM)}" style="position:absolute;left:{8 + (i % cols) * cell + 6}px;top:{52 + (i // cols) * cell + 6}px;width:40px;height:40px;{f}">'
                   for i in range(n))
    w_, h = cols * cell + 12, rows * cell + 60
    return P(f'<div style="position:relative;width:{w_}px;height:{h}px;border:3px solid {color};border-radius:6px;background:rgba(10,8,6,.94);box-shadow:0 0 30px #000">'
             f'<div class=serif style="height:44px;line-height:44px;text-align:center;font-size:28px;font-weight:900;color:#111;background:{color}">{title}</div>'
             f'{grid_html(cols, rows, cell)}{gems}</div>', x, y, **kw)


