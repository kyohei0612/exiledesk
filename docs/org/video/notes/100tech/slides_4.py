"""章 4 フラックス (script-ch4-5.md の前の表、9 行)。小ネタ P8 (耐性はどれでも当たり → 後でフラックスでまとめる)。
動きの正: E-73・E-73a (1.0 のフラックスは 1 つだけ変え、同じ属性の耐性があると打てない。オーナーの仮)。"""

from anim_lib import Slide, at_word
from kit100 import CW, CX, RX, P, T, chdoor, glow, ic, kcard, mod, row_y, script_rows, srow, stamp, tag, v10

CH = "④ フラックス"
RED = "#c0392b"
SC = script_rows("script-ch4-5.md")[:9]
COLD, FIRE, LIGHTN, VOID = "flux_cold", "flux_fire", "flux_lightning", "flux_void"
RING = "Rings_Basetypes_GoldRing"
F_ = '<span style="color:#ff7a5a">火の耐性</span>'
C_ = '<span style="color:#7fb8ff">冷気の耐性</span>'
L_ = '<span style="color:#ffe066">雷の耐性</span>'
Y = 280


def S(sid: str, head: str, a: int, b: int, build) -> Slide:
    ls = SC[a - 1 : b]
    return Slide(sid, CH, head, ls, build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead)))


def big(text: str, x: int, y: int, w: int = 760, size: int = 46, **kw) -> str:
    return P(f'<div class=big style="font-size:{size}px;line-height:1.35">{text}</div>', x, y, w, **kw)


S4_DOOR = Slide("4-01-door", "", "", SC[0:1], chdoor("4", "フラックス", "耐性の小ネタ", [COLD, FIRE, LIGHTN, VOID], RED))

S4_NOW = S("4-02-now", "1.0 より前のフラックスは<em>全部まとめて</em>", 2, 4, lambda w: [
    kcard("指輪 (レア)", [srow([(F_, "w", None, 0), (C_, "w", 0, w(0, "その属性", 0.0))]),
                        srow([(L_, "w", None, 0), (C_, "w", 0, w(0, "その属性", 0.3))]), mod("MOD A", "m")], Y, icon=RING, L=0, o=0.2, fx="left"),
    ic(COLD, 150, RX + 20, 260, L=0, o=w(0, "全部まとめて", -0.3), fx="pop"),
    tag("冷却フラックス", RX + 200, 300, L=0, o=w(0, "全部まとめて", 0.0), fx="pop"),
    big("付いている耐性を<br><b>全部まとめて</b> 変える", RX, 460, L=0, o=w(0, "全部まとめて", 0.2), fx="fade", out_L=1),
    tag("火", RX, 470, bg="#ff7a5a", size=48, L=1, o=w(1, "火でも", -0.2), fx="pop"),
    tag("冷気", RX + 140, 470, bg="#7fb8ff", size=48, L=1, o=w(1, "冷気でも", -0.2), fx="pop"),
    tag("雷", RX + 340, 470, bg="#ffe066", size=48, L=1, o=w(1, "雷でも", -0.2), fx="pop"),
    big("どれでも <b>当たり</b>", RX, 580, L=1, o=w(1, "当たり", -0.3), fx="fade"),
    *[glow(Y, i, "#7fb8ff", L=2, o=w(2, "2 つ並んでも", -0.3)) for i in (0, 1)],
    tag("冷気の耐性 ×2 もよかった", RX, 700, bg="#7fb8ff", L=2, o=w(2, "2 つ並んでも", 0.0), fx="pop")])

S4_V10 = S("4-03-v10", "1.0 では<em>1 つだけ</em>", 5, 7, lambda w: [
    kcard("指輪 (レア)", [srow([(F_, "w", None, 0), (C_, "w", 0, w(0, "1 つだけ", 0.0))]), mod(L_, "w"), mod("MOD A", "m")],
          Y, icon=RING, t=0.0, fx="fade", d=0.3),
    v10(RX, 260, L=0, o=w(0, "1.0", -0.2)),
    ic(COLD, 140, RX + 230, 250, L=0, o=w(0, "ランダムな", -0.3), fx="pop"),
    big("変えるのは <b>ランダムに 1 つだけ</b>", RX, 440, L=0, o=w(0, "1 つだけ", -0.3), fx="fade"),
    ic(COLD, 120, RX + 20, 560, L=0, o=w(0, "2 つは作れなく", -0.6), fx="shake"),
    P('<div class=serif style="font-size:120px;font-weight:900;color:#e03a2a;line-height:1">✕</div>', RX + 20, 560,
      L=0, o=w(0, "2 つは作れなく", -0.2), fx="pop", ok="アイコンに打つ ✕", se="miss"),
    big("同じ属性の耐性は<br><b>2 つにできない</b>", RX + 170, 560, 600, size=42, L=0, o=w(0, "2 つは作れなく", 0.0), fx="fade"),
    tag("1.0 で確かめる", RX + 420, 270, bg="#4a6a9a", fg="#fff", L=2, o=w(2, "実際に打って", -0.2), fx="pop")])

S4_ALT = S("4-04-alt", "1.0 での代わり", 8, 9, lambda w: [
    big("欲しい属性の耐性を<br><b>最初から狙う</b>", 200, 300, 1500, size=60, L=0, o=w(0, "最初から", -0.3), fx="fade"),
    P('<div class=plq style="font-size:44px">代わり: 欲しい属性を直接狙う ／ フラックスは 1 つだけ</div>', 200, 520, 1500,
      L=0, o=w(0, "1 つだけ", -0.3), fx="fade", se="plaque"),
    stamp(T("P8") + " ✕", 560, 700, 56, L=1, o=w(1, "✕", -0.3))])

SLIDES = [S4_DOOR, S4_NOW, S4_V10, S4_ALT]
