"""章 6 実践編の見本 (6-10〜6-17 = jissen-scenes.md の S6〜S10b)。ゲームの画面を模した作り物 (ブラック 12-27 の直し ①、オーナー
「実践編でゲーム画面を模倣して」「実際のゲーム画面用意する感じで (でも生成して動きを確認するだけ)」)。

- 左にスタッシュ (マス目、素材の束と数)、右上に持ち物 (12 × 5 のマス、55 個のジェム)、真ん中に大きく見せる 1 個とジェムの説明の窓
  (名前・レベル・品質・ソケット・コラプト済)。カーソルがオーブを持ってスタッシュから飛び → 光る → 説明の窓の値が変わる。
  最初の 1 個を大きく見せ、残り 54 個は持ち物の列ごとの光 (早送り) でまとめる。
- 本物の画面の写しやゲームの UI の絵は使わない (枠・マス・窓は全部ここで描いた物)。アイテムのアイコンだけ手元の PoE2 の物 (video/assets/icons_hd)。
- 6-15〜6-17 は頭から 6 個を出しておく (直し ③、頭が空にならない)。
"""

from anim_kit import P, ic
from kit import BLUE, GOLD, GREEN, RED, chip, slides_of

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


def base(lv: str = "17", q: str = "0%", so: str = "● ●") -> list[str]:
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
    value("17", "lv", L=0, o=w(0, "段ごと", 0.0), fx="fade", d=0.3),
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
])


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
    value("18 (+1)", "lv", GREEN, L=1, o=w(1, "今回の主役", 0.35), fx="fade", d=0.3, out_L=2, out_o=w(2, "レベル 21", 0.05)),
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

SLIDES = [S6_GEMS, S7_SOCKET, S9_BOXES, S10_FINISH]
