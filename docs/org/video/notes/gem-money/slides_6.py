"""章 6 実践編の見本 (6-10〜6-17 = jissen-scenes.md の S6〜S10b)。ゲームの画面を模した作り物 (ブラック 12-27 の直し ①、オーナー
「実践編でゲーム画面を模倣して」「実際のゲーム画面用意する感じで (でも生成して動きを確認するだけ)」)。

- 左にスタッシュ (マス目、素材の束と数)、右上に持ち物 (12 × 5 のマス、55 個のジェム)、真ん中に大きく見せる 1 個とジェムの説明の窓
  (名前・レベル・品質・ソケット・コラプト済)。カーソルがオーブを持ってスタッシュから飛び → 光る → 説明の窓の値が変わる。
  最初の 1 個を大きく見せ、残り 54 個は持ち物の列ごとの光 (早送り) でまとめる。
- 本物の画面の写しやゲームの UI の絵は使わない (枠・マス・窓は全部ここで描いた物)。アイテムのアイコンだけ手元の PoE2 の物 (video/assets/icons_hd)。
- 6-15〜6-17 は頭から 6 個を出しておく (直し ③、頭が空にならない)。
"""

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
MATS = [("gem_uncut_skill", "55"), ("gemcutter", "220"), ("jeweller_perfect", "55"), ("vaal", "55"), ("gem_uncut_skill", "6")]  # スタッシュの 1 段目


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
    """持ち物の 55 個 (窓の中の絵)。"""
    from anim_kit import ic_uri  # noqa: PLC0415
    s = 40
    return "".join(f'<img src="{ic_uri(GEM)}" style="position:absolute;left:{8 + (i % ICOLS) * IC + (IC - 4 - s) // 2}px;top:{52 + (i // ICOLS) * IC + (IC - 4 - s) // 2}px;'
                   f'width:{s}px;height:{s}px">' for i in range(55))


def inventory(with_gems: bool = True) -> str:
    return panel("持ち物", IX, IY, ICOLS, IROWS, IC, inv_gems() if with_gems else "")


def wave(color: str, L: int, o: float, label: str, **out) -> list[str]:
    """持ち物の残りを列ごとに光らせる (早送り)"""
    return [P(f'<div style="width:{IC - 2}px;height:{IROWS * IC - 2}px;border-radius:6px;background:{color}55;box-shadow:0 0 18px {color}"></div>',
              IX + 7 + c * IC, IY + 54, L=L, o=o + 0.08 * c, fx="fade", d=0.25, se="none", ok="持ち物の列を光らせる早送り")
            for c in range(ICOLS)] + [chip(f"▶▶ 残り 54 個 {label}", IX + 40, IY + 330, color, size=34, L=L, o=o, **out)]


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


S6_GEMS = S("6-10-gems", "", "6-10", "6-10", lambda w: [
    stash(),
    panel("持ち物", IX, IY, ICOLS, IROWS, IC),
    # 頭ですぐ: スタッシュの原石 55 が光って 0 になり、持ち物に 1 段ずつジェムが入る (直し ③)
    *mat(0, [("55", {"t": 0.0, "to": 1.3})]),
    P(f'<div style="width:{SC + 20}px;height:{SC + 20}px;border-radius:50%;background:radial-gradient(circle,{GOLD}ee,{GOLD}00 70%)"></div>',
      SX - 7, SY + 45, t=0.5, fx="pop", d=0.3, to=1.2, ok="原石が光る", se="plaque"),
    *[P(f'<div style="position:relative;width:{ICOLS * IC}px;height:{IC}px">'
        + "".join(f'<img src="{gem_uri()}" style="position:absolute;left:{(i % ICOLS) * IC + 4}px;top:4px;width:40px;height:40px">'
                  for i in range(r * ICOLS, min(55, (r + 1) * ICOLS)))
        + '</div>', IX + 11, IY + 55 + r * IC, t=0.7 + 0.15 * r, fx="up", d=0.3, se="none", ok="持ち物のマスに入るジェム") for r in range(IROWS)],
    chip("原石 → ジェム 55 個", IX + 40, IY + 330, GOLD, size=34, t=0.8, out_L=0, out_o=w(0, "品質", -0.4)),
    *mat(1, [("220", {"t": 0.0, "out_L": 0, "out_o": w(0, "20%", -0.05)}), ("216", {"L": 0, "o": w(0, "20%", -0.05), "out_L": 0, "out_o": w(0, "20%", 1.2)})]),
    *stay(2), *stay(3), *stay(4),
    big_gem(L=0, o=w(0, "段ごと", -0.3), fx="pop", d=0.4),
    tooltip(L=0, o=w(0, "段ごと", -0.1), fx="fade", d=0.3, se="none"),
    value("18", "lv", L=0, o=w(0, "段ごと", 0.0), fx="fade", d=0.3),
    value("0%", "q", L=0, o=w(0, "段ごと", 0.0), fx="fade", d=0.3, out_L=0, out_o=w(0, "20%", 0.05)),
    value("● ●", "so", GOLD, L=0, o=w(0, "段ごと", 0.0), fx="fade", d=0.3),
    # プリズムを持って打つ → 品質 20%
    cursor("gemcutter", cell_xy(1), 0, w(0, "品質", -0.5), w(0, "20%", 0.4), d=0.7),
    flash(GREEN, 0, w(0, "20%", -0.05)),
    value("+20%", "q", GREEN, L=0, o=w(0, "20%", 0.1), fx="pop", d=0.3),
    chip("プリズム 4 個で 20%", BX - 60, BY - 70, GREEN, size=30, L=0, o=w(0, "20%", 0.1)),
    *wave(GREEN, 0, w(0, "20%", 0.4), "品質 20%"),
])

S7_SOCKET = S("6-11-orbs", "", "6-11", "6-12", lambda w: [
    *base(q="+20%"), value("+20%", "q", GREEN, t=0.0, fx="fade", d=0.3),
    value("● ●", "so", GOLD, t=0.0, fx="fade", d=0.3, out_L=0, out_o=w(0, "5 個", 0.05)),
    *mat(2, [("55", {"t": 0.0, "out_L": 0, "out_o": w(0, "5 個", -0.05)}), ("54", {"L": 0, "o": w(0, "5 個", -0.05), "out_L": 1, "out_o": 0.3})]),
    *mat(3, [("55", {"t": 0.0, "out_L": 1, "out_o": w(1, "ヴァール", 0.25)}), ("54", {"L": 1, "o": w(1, "ヴァール", 0.25), "out_L": 1, "out_o": w(1, "ヴァール", 1.6)})]),
    *stay(4),
    # 6-11 宝飾職人のオーブ (完全) → ソケット 5
    cursor("jeweller_perfect", cell_xy(2), 0, w(0, "宝飾職人", -0.4), w(0, "5 個", 0.4), d=0.8),
    flash(GOLD, 0, w(0, "5 個", -0.05)),
    value("● ● ● ● ●", "so", GOLD, L=0, o=w(0, "5 個", 0.1), fx="pop", d=0.3),
    *wave(GOLD, 0, w(0, "5 個", 0.4), "5 ソケット", out_L=1, out_o=w(1, "ヴァール", 0.2)),
    # 6-12 ヴァールオーブ → コラプト済 (赤い字の行が足される)
    cursor("vaal", cell_xy(3), 1, w(1, "ヴァール", -0.6), w(1, "最後に", 0.0), d=0.8),
    flash(RED, 1, w(1, "ヴァール", 0.25)),
    P('<div style="width:480px;font-size:34px;font-weight:900;color:#ff5a4a;text-shadow:0 0 12px #a01a10">コラプト済</div>', TX + 30, ROW_Y["co"] - 2,
      L=1, o=w(1, "ヴァール", 0.35), fx="pop", d=0.3, ok="説明の窓の中の値"),
    *[P(f'<div style="width:{IC - 2}px;height:{IROWS * IC - 2}px;border-radius:6px;background:{RED}55;box-shadow:0 0 18px {RED}"></div>',
        IX + 7 + c * IC, IY + 54, L=1, o=w(1, "ヴァール", 0.6) + 0.08 * c, fx="fade", d=0.25, se="none", ok="持ち物の列を光らせる早送り") for c in range(ICOLS)],
    chip("▶▶ 55 個ぜんぶ コラプト", IX + 40, IY + 330, RED, fg="#fff", size=34, L=1, o=w(1, "ヴァール", 0.6)),
], cont=True)  # 前の絵と同じ画面の続き: 頭から出たまま (オーナー 12-28「ちらつき」)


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


S9_BOXES = S("6-13-boxes", "", "6-13", "6-14", lambda w: [
    # 持ち物から 3 つのタブへ分ける (スタッシュのタブを模す)
    sorted_tab("レベル +1", GREEN, 80, 6, 3, L=0, o=w(0, "レベル +1", -0.2), fx="up"),
    chip("× 6", 150, 560, GREEN, size=56, L=0, o=w(0, "6 個")),
    sorted_tab("品質 23%", BLUE, 420, 0, 3, L=1, o=w(1, "品質 23%", -0.2), fx="up"),
    chip("× 0", 490, 560, BLUE, size=56, L=1, o=w(1, "出なかった", -0.3), fx="shake"),
    chip("平均 0.6 個 (推定)", 420, 680, "#2a3b5c", fg="#cfe0ff", size=34, L=1, o=w(1, "平均")),
    sorted_tab("失敗品", GRAY, 760, 49, 10, gray=True, L=0, o=w(0, "失敗品", -0.2), fx="up"),
    chip("× 49", 1040, 560, GRAY, fg="#fff", size=56, L=0, o=w(0, "49 個")),
])

S10_FINISH = S("6-15-finish", "", "6-15", "6-17", lambda w: [
    # 頭から 6 個のタブ (直し ③)。説明の窓はレベル +1 の 1 個
    stash(),
    *mat(4, [("6", {"t": 0.0, "out_L": 2, "out_o": w(2, "レベル 21", -0.3)}), ("5", {"L": 2, "o": w(2, "レベル 21", -0.3), "out_L": 2, "out_o": w(2, "レベル 21", 0.6)})]),
    sorted_tab("レベル +1", GREEN, 1300, 6, 3, y=160, t=0.0, fx="fade", d=0.3, se="none"),
    chip("品質 23% は この例では 0 個", 1300, 530, BLUE, size=34, L=0, o=0.2),
    # 6-16 もし出たら結晶 (影で出て薄れる)
    P(f'<div style="width:600px;border:3px dashed {GOLD};border-radius:12px;background:rgba(40,30,10,.8);padding:18px 24px;text-align:center">'
      f'<div class=serif style="font-size:36px;font-weight:900;color:#ffe27a">もし出たら → 結晶</div>'
      f'<div style="font-size:22px;color:#d8c8a4;margin-top:6px;font-weight:700">品質 23% は 92 回に 1 回・結晶の当たりは 4 回に 1 回<br>(推定)</div></div>',
      TX - 10, TY, L=1, o=w(1, "出たら"), out_L=1, out_o=w(1, "今回の主役", -0.2)),
    ic("crystallised_corruption", 150, BX + 25, BY + 25, L=1, o=w(1, "結晶", -0.2), out_L=1, out_o=w(1, "今回の主役", -0.2)),
    # 6-17 仕上げ: 大きな 1 個に原石 (レベル 20) → レベル 21、残りは早送り
    big_gem(L=1, o=w(1, "今回の主役", 0.2), fx="pop", d=0.4),
    tooltip(L=1, o=w(1, "今回の主役", 0.25), fx="fade", d=0.3, se="none"),
    value("19 (+1)", "lv", GREEN, L=1, o=w(1, "今回の主役", 0.35), fx="fade", d=0.3, out_L=2, out_o=w(2, "レベル 21", 0.05)),
    value("+20%", "q", GREEN, L=1, o=w(1, "今回の主役", 0.35), fx="fade", d=0.3),
    value("● ● ● ● ●", "so", GOLD, L=1, o=w(1, "今回の主役", 0.35), fx="fade", d=0.3),
    P('<div style="width:480px;font-size:34px;font-weight:900;color:#ff5a4a">コラプト済</div>', TX + 30, ROW_Y["co"] - 2,
      L=1, o=w(1, "今回の主役", 0.35), fx="fade", d=0.3, se="none", ok="説明の窓の中の値"),
    cursor("gem_uncut_skill", cell_xy(4), 2, w(2, "レベル 20 の原石", -0.5), w(2, "+1 が付いて", 0.3), d=0.8),
    flash(GREEN, 2, w(2, "レベル 21", -0.3)),
    value("21", "lv", GREEN, L=2, o=w(2, "レベル 21", 0.1), fx="pop", d=0.3),
    chip("レベル 20 + 1 ＝ 21", BX - 60, BY - 70, GREEN, size=30, L=2, o=w(2, "レベル 21")),
    chip("▶▶ 残り 5 個も 21 に", 1300, 610, GREEN, size=34, L=2, o=w(2, "レベル 21", 0.4)),
    chip("能力値が足りる装備で", 1300, 690, "#3a3022", fg="#ffe27a", size=34, L=2, o=w(2, "能力値")),
])

# ---- 6-1〜6-9a (S1〜S5b) と 6-18〜6-30 (S11〜S16)。上の部品をそのまま使い、足りない物 (袋・能力値・装備の枠・出品の札など) はここで描く ----
AMBER, UNIQ = "#ffb040", "#c87a3a"
VSHOT = "vaal-full-open"  # 天秤の撮影 (収支をつけるを開いた全体、本番 v1.0.57・見本の値)
BUDGET = (250, 760, 820, 1132)  # 撮影の「選んだ道」の左 (+6.1 神・予算 50 神で最大 55 回・予算の欄)
LEDGER = (250, 2285, 1700, 3125)  # 撮影の「収支をつける」(使った物・売れた物・収支。上のタブの帯は入らない所)
ATTR = ("筋力", "器用さ", "知性")


def tag(**kw) -> str:
    """作り物の画面と分かる札 (6-1「画面は説明用に作った物で、結果は計算どおりならこうなる例」)"""
    return chip("説明用の作り物の画面 ・ 計算どおりならこうなる例", 140, 56, "#3a3022", fg="#d8c8a4", size=26, **kw)


def attrs(x: int, y: int, w: int = 460, fill: tuple[float, ...] = (.62, .5, .4), **kw) -> str:
    """能力値の窓 (筋力・器用さ・知性の棒。数字は出さない、ジェムごとに違う)。高さ 274"""
    rows = "".join(f'<div style="display:flex;align-items:center;gap:16px;height:48px;margin-top:18px"><div class=serif style="width:110px;font-size:32px;font-weight:900;color:#f0e2bd">{n}</div>'
                   f'<div style="flex:1;height:22px;border:2px solid #6b5a3a;background:#0d0b08"><div style="width:{f * 100:.0f}%;height:100%;background:linear-gradient(90deg,#8a7a5a,#d8c8a4)"></div></div></div>'
                   for n, f in zip(ATTR, fill))
    return P(f'<div style="width:{w}px;border:3px solid #6b5a3a;border-radius:6px;background:rgba(10,8,6,.94);box-shadow:0 0 30px #000;padding:0 24px 24px">'
             f'<div class=serif style="margin:0 -24px;height:46px;line-height:44px;text-align:center;font-size:26px;font-weight:900;color:#e8d29a;letter-spacing:4px;'
             f'background:linear-gradient(#3a2f18,#1d170c);border-bottom:2px solid #6b5a3a">能力値</div>{rows}</div>', x, y, **{"t": 0.0, "fx": "fade", "d": 0.3, "se": "none", **kw})


def attr_red(i: int, x: int, y: int, w: int = 460, **kw) -> str:
    """能力値の窓の行 i を赤く光らせる (足りない)"""
    kw = {"fx": "fade", "d": 0.2, "se": "miss", "pulse": True, "ok": "能力値の行を赤く光らせる", **kw}
    return P(f'<div style="width:{w - 24}px;height:60px;border:3px solid {RED};border-radius:8px;background:{RED}33;box-shadow:0 0 18px {RED}"></div>', x + 12, y + 61 + 66 * i, **kw)


S1_DOOR = S("6-01-door", "", "6-1", "6-1", lambda w: chdoor("⑥", "実践編", "画面は説明用の作り物 ・ 結果は計算どおりならこうなる例", GOLD))

S1_READY = S("6-02-ready", "", "6-2", "6-4", lambda w: [
    tag(t=0.0, fx="fade", d=0.3, se="none"),
    purse("50 神", 140, 150, L=0, o=w(0, "50 神", -0.2), se="plaque"),
    gold(440, 250, L=0, o=w(0, "ゴールド", -0.1)),
    chip("ゴールド 100 万くらい (目安)", 140, 440, GOLD, size=34, L=0, o=w(0, "100 万")),
    # 6-3 天秤の撮影: 予算 50 神 → 最大 55 回
    shot(VSHOT, BUDGET, 940, 120, 900, L=1, o=w(1, "天秤", -0.3), fx="fade", d=0.4),
    spot(BUDGET, (940, 120, 900), 470, 1082, 595, 1120, GREEN, L=1, o=w(1, "50 神", -0.1)),
    spot(BUDGET, (940, 120, 900), 268, 903, 425, 934, L=1, o=w(1, "55 回", -0.1)),
    chip("50 神 → 55 回", 1200, 750, GOLD, size=40, L=1, o=w(1, "55 回", 0.1)),
    # 6-4 1 晩 20 回 × 3 晩ぶんをまとめて
    *[night(i + 1, n, 140 + i * 260, 560, L=2, o=w(2, "1 晩", -0.1) + 0.3 * i, fx="up") for i, n in enumerate(("20", "20", "15"))],
    chip("今日は 3 晩ぶんを まとめて見せる", 140, 720, BLUE, size=34, L=2, o=w(2, "まとめて")),
])

BUY = [("gem_uncut_skill", "スキルジェムの原石 (レベル18)", "安い低レベルの原石", "55", "2.53 神"),
       ("gemcutter", "宝石細工師のプリズム", "品質を 20% に (1 個に 4 個)", "220", "2.18 神"),
       ("jeweller_perfect", "宝飾職人のオーブ (完全)", "ソケットを 5 個に", "55", "22.44 神"),
       ("vaal", "ヴァールオーブ", "コラプト", "55", "0.77 神"),
       ("gem_uncut_skill", "スキルジェムの原石 (レベル20)", "仕上げ用 (レベル +1 の 6 個にだけ)", "6", "19.98 神"),
       ("crystallised_corruption", "コラプトの結晶", "この例では 0 本 (品質 23% ができた数だけ買う)", "0", "0 神")]


def buy_row(i: int, key: str, name: str, sub: str, n: str, price: str, **kw) -> str:
    """買い物の表の 1 行"""
    return P(f'<div style="width:1180px;height:76px;display:flex;align-items:center;gap:18px;border:2px solid #4a3e2a;border-radius:8px;background:rgba(14,11,8,.94);padding:0 22px;line-height:1.2">'
             f'{img(key, 56)}<div style="flex:1"><div class=serif style="font-size:30px;font-weight:900;color:#f0e2bd;white-space:nowrap">{name}</div>'
             f'<div style="font-size:20px;font-weight:700;color:#9a9080;white-space:nowrap">{sub}</div></div>'
             f'<div class=serif style="width:140px;text-align:right;font-size:34px;font-weight:900;color:#ffe27a">× {n}</div>'
             f'<div class=serif style="width:180px;text-align:right;font-size:34px;font-weight:900;color:#f0e2bd">{price}</div></div>', 680, 130 + 90 * i, **kw)


S2_BUY = S("6-05-buy", "", "6-5", "6-5", lambda w: [
    stash(),
    chip("買い物 (見本の値)", 680, 50, GOLD, size=30, t=0.2),
    *[buy_row(i, *r, L=0, o=w(0, "安い", -0.2) + 0.35 * i, fx="fade", d=0.25, se="plaque") for i, r in enumerate(BUY)],
    *[x for c in range(5) for x in mat(c, [(MATS[c][1], {"L": 0, "o": w(0, "安い", -0.2) + 0.35 * c})])],
    P('<div class=serif style="width:1180px;text-align:right;font-size:38px;font-weight:900;color:#ffe27a;border-top:3px solid #8a7a5a;padding-top:8px">素材代の合計 47.90 神</div>',
      680, 670, L=0, o=w(0, "安い", -0.2) + 2.2, fx="fade", d=0.3),
    chip("能力値の指輪 (足りない人だけ)・約 1 高貴・50 神の外", 680, 770, "#3a3022", fg="#b8a888", size=26, L=0, o=w(0, "安い", -0.2) + 2.5),
])

S3_STAT = S("6-06-stat", "", "6-6", "6-6", lambda w: [
    stash(), *stay(0), *stay(1), *stay(2), *stay(3), *stay(4),
    big_gem("gem_uncut_skill", t=0.0, fx="fade", d=0.3, se="none"),
    attrs(1260, 150, 580),
    attr_red(2, 1260, 150, 580, L=0, o=w(0, "能力値", -0.1)),
    arrow(805, 378, "↓", size=80, color=RED, L=0, o=w(0, "足りなくて"), fx="fade"),
    P(f'<div style="width:{BS}px;height:{BS}px;border:3px dashed #6a6458;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center">'
      f'{img(GEM, 120, "filter:grayscale(1) brightness(.5)")}<div style="font-size:24px;font-weight:700;color:#8a8478">スパーク？</div></div>', BX, 486, L=0, o=w(0, "足りなくて", 0.2), fx="fade"),
    xmark(BX + 22, 496, size=160, L=0, o=w(0, "作れない", -0.1), ok="作れないジェムに打つ ✕"),
    chip("能力値が足りない → ジェムを作れない", 680, 720, RED, fg="#fff", size=38, L=0, o=w(0, "作れない")),
])

S4_GEAR = S("6-07-gear", "", "6-7", "6-8", lambda w: [
    attrs(60, 120, 500),
    *[attr_red(i, 60, 120, 500, L=0, o=w(0, n, -0.1), out_L=2 if i < 2 else 3, out_o=w(2, "1 高貴", 0.3) if i < 2 else w(3, "アストラメンティス", 0.5)) for i, n in enumerate(ATTR)],
    box("能力値が足りないと<br>ジェムを作れない", 60, 430, 500, RED, size=36, L=0, o=w(0, "作れない")),
    box("コネる時だけ<br>付け替え", 60, 620, 500, GOLD, size=40, L=0, o=w(0, "付け替える")),
    doll(L=0, o=w(0, "装備", -0.3), fx="up", t=None),
    *[in_slot(n, '<div class=serif style="width:60px;text-align:center;font-size:56px;font-weight:900;color:#ffe27a;line-height:1">？</div>', 60, L=1, o=0.1 + 0.15 * i,
              out_L=2 if i < 2 else 3, out_o=w(2, "指輪", 0.4) if i < 2 else w(3, "アストラメンティス", 0.3), se="none") for i, n in enumerate(("指輪", "指輪 2", "アミュレット"))],
    item(ring_icon(80), "全ての能力値が<br>高い指輪", f'{img("regal", 28)} 約 1 高貴 (目安)<br>値段は動く', 600, 160, L=2, o=w(2, "指輪", -0.3), fx="up"),
    in_slot("指輪", ring_icon(60), 60, L=2, o=w(2, "指輪", 0.5)), in_slot("指輪 2", ring_icon(60), 60, L=2, o=w(2, "指輪", 0.7)),
    item(img("Amulets_Uniques_Astramentis", 96), "アストラメンティス", "全ての能力値 +50〜100<br>足りない時の 2 段目", 600, 400, color=UNIQ, L=3, o=w(3, "足りなければ"), fx="up"),
    in_slot("アミュレット", img("Amulets_Uniques_Astramentis", 72), 72, L=3, o=w(3, "アストラメンティス", 0.3)),
])


def attr_strip(color: str, **kw) -> str:
    """能力値の 3 つの札 (赤 = 足りない、白 = そろった)"""
    pills = "".join(f'<div class=serif style="padding:6px 26px;border:3px solid {color};border-radius:12px;font-size:34px;font-weight:900;color:{color};background:rgba(14,11,8,.94)">{n}</div>' for n in ATTR)
    return P(f'<div style="display:flex;gap:20px;align-items:center"><div style="font-size:28px;font-weight:700;color:#b8a888">能力値</div>{pills}</div>', 560, 620, **kw)


S5_AMULET = S("6-09-amulet", "", "6-9", "6-9", lambda w: [
    item(img("Amulets_Basetypes_AbsentAmulet", 96), "スキルが付いた<br>アミュレット", "例: 不在のアミュレット", 80, 130, 820, RED, L=0, o=w(0, "不在", -0.3)),
    chip("✕ 外すと そのスキルが使えない", 80, 330, RED, fg="#fff", size=34, L=0, o=w(0, "外すと")),
    chip("→ 触らずに 指輪でそろえる", 80, 430, GREEN, size=34, L=0, o=w(0, "触らずに")),
    P(ring_icon(64), 610, 430, L=0, o=w(0, "指輪でそろえて"), se="plaque"),
    item(img("Amulets_Basetypes_GoldAmulet", 96), "普通のアミュレット", "スキルが付いていない物", 980, 130, 860, GREEN, L=0, o=w(0, "指輪でそろえて", 0.3)),
    chip("→ アストラメンティスに 付け替えても可", 980, 330, GREEN, size=34, L=0, o=w(0, "指輪でそろえて", 0.5)),
    attr_strip(RED, L=0, o=w(0, "外すと", 0.3), out_L=0, out_o=w(0, "そろえて", 0.3), ok="赤い能力値 (白に変わる)"),
    attr_strip("#f0e2bd", L=0, o=w(0, "そろえて", 0.4), fx="fade"),
])

S5B_NEED = S("6-09a-need", "", "6-9a", "6-9a", lambda w: [
    ic("gem_uncut_skill", 120, 200, 100, L=0, o=w(0, "レベル 20 の原石", -0.3)),
    chip("仕上げの原石 (レベル 20)", 350, 130, GOLD, size=36, L=0, o=w(0, "レベル 20 の原石", -0.2)),
    chip("もっと高い能力値が要る", 960, 130, RED, fg="#fff", size=36, L=0, o=w(0, "もっと高い")),
    P('<div style="font-size:26px;font-weight:700;color:#b8a888">能力値 (数字はジェムごとに違う)</div>', 200, 250, t=0.2, fx="fade"),
    P('<div style="width:1500px;height:56px;border:3px solid #6b5a3a;background:#0d0b08;box-shadow:0 0 20px #000"></div>', 200, 310, t=0.2, fx="fade", se="none"),
    P('<div style="width:750px;height:50px;background:linear-gradient(90deg,#8a7a5a,#f0e2bd)"></div>', 203, 313, t=0.4, fx="wipe", d=0.6, se="none", ok="能力値の棒の中身"),
    chip("今の装備", 203, 390, "#d8c8a4", size=28, t=0.6, fx="fade"),
    P(f'<div style="width:520px;height:50px;border:3px dashed {RED};background:{RED}33"></div>', 953, 313, L=0, o=w(0, "もっと高い", 0.3), fx="wipe", d=0.5, ok="能力値の棒の足りない所"),
    P(f'<div style="width:10px;height:96px;background:{GOLD};box-shadow:0 0 16px {GOLD}"></div>', 1468, 290, L=0, o=w(0, "もっと高い"), fx="fade", ok="レベル 20 の目盛り"),
    chip("足りない分", 1060, 390, RED, fg="#fff", size=28, L=0, o=w(0, "もっと高い", 0.4)),
    chip("レベル 20 で要る", 1330, 390, GOLD, size=28, L=0, o=w(0, "もっと高い", 0.1)),
    box("ジェムを選ぶ時に<br>レベル 20 で要る能力値まで届くかを先に見る", 260, 520, 1400, GOLD, size=44, L=0, o=w(0, "ジェムを選ぶ")),
])

S11_SELL = S("6-18-sell", "", "6-18", "6-21", lambda w: [
    sorted_tab("失敗品", GRAY, 80, 49, 10, gray=True, y=130, t=0.0, fx="fade", d=0.3, se="none"),
    *[listing(720 + (i % 3) * 380, 130 + (i // 3) * 130, "1〜3", "出品中・失敗品", gray=True, coin="chaos", L=0, o=w(0, "出品", -0.3) + 0.15 * i, se="none") for i in range(6)],
    chip("▶▶ 49 個ぶん出品", 720, 390, GRAY, fg="#fff", size=32, L=0, o=w(0, "出品", 0.6)),
    box("リーグの序盤ほど売れる", 80, 520, 600, BLUE, size=40, sub="個人的な経験", L=1, o=w(1, "リーグの序盤"), fx="up"),
    box("49 個 × 1〜3 カオス ＝ 約 2〜6 神", 720, 470, 1120, GOLD, size=44, sub="見本の値 (1 神 = 24.9 カオス)", L=2, o=w(2, "49 個"), fx="up"),
    box("天秤は 失敗品を売らない前提", 720, 660, 560, GRAY, size=34, L=3, o=w(3, "売らない前提", -0.3)),
    arrow(1300, 668, "→", size=70, color=GREEN, L=3, o=w(3, "上乗せ", -0.3)),
    chip("そのまま上乗せ", 1400, 680, GREEN, size=34, L=3, o=w(3, "上乗せ")),
])

S12_COUNT = S("6-22-count", "", "6-22", "6-22", lambda w: [
    stash(),
    *[P(f'<div style="position:relative">{img(GEM, 72)}<div style="position:absolute;right:-4px;bottom:-6px;font-size:22px;font-weight:900;color:{GREEN};text-shadow:0 0 4px #000">21</div></div>',
        cell_xy(i)[0] + 8, cell_xy(i)[1] + 8, L=0, o=w(0, "並べて", -0.2) + 0.3 * i, fx="pop", d=0.25, ok="スタッシュのマスに並べる") for i in range(6)],
    chip("成功品 (レベル 21)", 700, 140, GREEN, size=34, L=0, o=w(0, "成功品", -0.1)),
    *seq([f"{i} 個" for i in range(1, 7)], 700, 230, 0, w(0, "並べて", -0.1), 0.3, size=110, color=GREEN),
    box("天秤の「収支をつける」に入れる", 700, 470, 1100, GOLD, size=44, L=0, o=w(0, "収支をつける", -0.2)),
    chip("コネた分の収支が ひと目で分かる", 700, 640, GREEN, size=38, L=0, o=w(0, "ひと目で")),
])

# 6-23〜6-25 収支をつける: 表を部分ごとに大きく (ブラック 12-28 ②)。見出し → 売れた物 → その他 → 使った物 → 売値 → 履歴のボタン
L_HEAD = Grid(*LEDGER_HEAD, x=90, y=90, scale=2.0)
L_SOLD = Grid(SOLD_COLS, SOLD_ROWS, x=90, y=220, scale=2.4)
L_USED = Grid(USED_COLS, USED_ROWS, x=90, y=200, scale=2.0, row_cols={0: USED_ROW0})
L_BTN = Grid(*HISTORY_BTN, x=1000, y=724, scale=2.2)
RX6 = 1530  # 右の札の左
S13_LEDGER = S("6-23-ledger", "", "6-23", "6-25", lambda w: [
    L_HEAD.html(t=0.0, fx="fade", d=0.3),
    note(1350, 112, t=0.2),
    # 6-24 売れた物 (売れた数) → その他 = 失敗品 → 使った物 (期待値で入っている、違う所だけ直す)
    L_SOLD.html(L=1, o=w(1, "売れた物", -0.4), out_L=1, out_o=w(1, "使った素材", -0.3)),
    L_SOLD.glow(c=2, r=(0, 2), color=GREEN, L=1, o=w(1, "売れた物", -0.1), out_L=1, out_o=w(1, "使った素材", -0.3)),
    box("売れた数を入れる", 90, 730, 520, GREEN, size=34, L=1, o=w(1, "売れた物"), out_L=1, out_o=w(1, "使った素材", -0.3)),
    L_SOLD.glow(r=(3, 3), color="#d8c8a4", L=1, o=w(1, "失敗品", -0.1), out_L=1, out_o=w(1, "使った素材", -0.3)),
    box("その他 ＝ 失敗品の 数と売値", 660, 730, 640, GRAY, size=34, L=1, o=w(1, "失敗品"), out_L=1, out_o=w(1, "使った素材", -0.3)),
    L_USED.html(L=1, o=w(1, "使った素材", -0.2), out_L=2, out_o=0.0, fx="fade", d=0.3),
    L_USED.glow(c=1, color=BLUE, L=1, o=w(1, "使った素材", 0.1), out_L=1, out_o=w(1, "違う所だけ", -0.1)),
    box("使った数は<br>期待値で入っている", 1140, 260, 460, BLUE, size=34, L=1, o=w(1, "使った素材", 0.1), out_L=2, out_o=0.0),
    L_USED.glow(c=1, r=(4, 5), color=AMBER, L=1, o=w(1, "違う所だけ"), out_L=2, out_o=0.0),
    box("違う所だけ直す<br>(結晶・仕上げの原石)", 1140, 600, 460, AMBER, size=34, L=1, o=w(1, "違う所だけ", 0.1), out_L=2, out_o=0.0),
    # 6-25 売値は見込み → 売れたら直す → 履歴に残すボタン
    L_SOLD.html(L=2, o=0.1),
    L_SOLD.glow(c=1, r=(0, 2), color=GOLD, L=2, o=0.4),
    box("売値は 並べた時の見込み → 売れたら直す", 90, 730, 860, GOLD, size=34, L=2, o=0.5),
    L_BTN.html(L=2, o=w(2, "履歴に残す", -0.4)),
    L_BTN.glow(color=PINK, pulse=True, L=2, o=w(2, "履歴に残す", -0.1)),
    box("→ 夜ごとに残せる", 1460, 730, 380, PINK, size=34, L=2, o=w(2, "夜ごと")),
])


def cards(**kw) -> list[str]:
    """出品の札 (成功品 6 + 失敗品の束)"""
    step = (lambda i: {**kw, "o": kw["o"] + 0.08 * i}) if "L" in kw else (lambda i: kw)
    return [*[listing(200 + (i % 3) * 380, 200 + (i // 3) * 140, "9", "出品中・レベル 21", **step(i)) for i in range(6)],
            listing(1380, 200, "1〜3", "出品中・失敗品 × 49", gray=True, coin="chaos", **kw)]


S14_NIGHT = S("6-26-night", "", "6-26", "6-26", lambda w: [
    *cards(L=0, o=0.0, fx="pop", d=0.3, se="none"),
    sky("radial-gradient(ellipse at 80% 70%,rgba(20,30,80,.35),rgba(4,6,20,.72))", L=0, o=w(0, "寝る", -0.3)),
    orb(1560, 560, L=0, o=w(0, "寝る", -0.2)),
    chip("出品して 寝るだけ", 700, 560, "#4a5a8a", fg="#fff", size=44, L=0, o=w(0, "寝る")),
])

S15_MORNING = S("6-27-morning", "", "6-27", "6-27", lambda w: [
    *cards(t=0.0, fx="fade", d=0.3, se="none"),
    sky("radial-gradient(ellipse at 85% 85%,rgba(255,170,80,.35),rgba(255,200,120,0) 60%)", t=0.0, d=0.6),
    orb(1560, 560, sun=True, t=0.1),
    *[stamp("売れた", 200 + (i % 3) * 380 + 170, 200 + (i // 3) * 140 + 24, size=38, L=0, o=w(0, "売れて", -0.3) + 0.15 * i, ok="出品の札に押す判子") for i in range(6)],
    chip("約 1 日で売れる (個人的な感覚・必ず売れるわけではない)", 200, 720, "#3a3022", fg="#ffe27a", size=30, L=0, o=w(0, "売れて", 0.6)),
])

S16_TOTAL = S("6-28-total", "", "6-28", "6-30", lambda w: [
    *[ic(GEM, 80, 160 + i * 90, 130, L=0, o=0.1 + 0.08 * i, fx="fade", d=0.3, se="none") for i in range(6)],
    chip("× 9 神 (見本の値)", 720, 145, GOLD, size=36, L=0, o=w(0, "6 個")),
    *seq([f"{9 * i} 神" for i in range(1, 7)], 1200, 110, 0, w(0, "全部", -0.1), 0.2, size=96, color=GREEN),
    box("素材代 47.90 神", 160, 300, 760, RED, size=48, sub="うち仕上げの原石 6 個 19.98 神 (見本の値)", L=1, o=w(1, "素材代")),
    big("54 − 47.90 ＝ +6.10 神", 960, 320, 900, size=60, color=GREEN, L=1, o=w(1, "48 神", 0.2)),
    chip("約 6 神のプラス", 1240, 430, GREEN, size=40, L=1, o=w(1, "約 6 神")),
    purse("50 神の種", 160, 560, L=2, o=w(2, "50 神の種", -0.3), se="plaque"),
    chip("+6.10 神 は残り", 460, 640, GREEN, size=36, L=2, o=w(2, "50 神の種", 0.3)),
    *[night(i + 1, n, 900 + i * 260, 640, L=2, o=w(2, "次の晩", -0.1) + 0.25 * i, fx="up") for i, n in enumerate(("20", "20", "15"))],
])

SLIDES = [S1_DOOR, S1_READY, S2_BUY, S3_STAT, S4_GEAR, S5_AMULET, S5B_NEED, S6_GEMS, S7_SOCKET, S9_BOXES, S10_FINISH,
          S11_SELL, S12_COUNT, S13_LEDGER, S14_NIGHT, S15_MORNING, S16_TOTAL]
