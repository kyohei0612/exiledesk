"""章 3 ブリーチのエッセンス (script-ch3.md、24 行)。小ネタ P7 (品質 40% で触媒) → P6 (消しても品質は残る) → P9 (置き石 + 触媒で全耐性)。
動きの正: E-70a (1.0 のブリーチのエッセンスは固定の MOD として付く)・E-40 (固定は 1 品に 1 つ)・E-22a (固定は消えない)・E-32 (触媒の高貴)。
P9 の置き石 = 発現した火の耐性で同じ系統を塞ぐ物 (オーナー OK)。"""

from anim_lib import Slide, at_word
from kit100 import CW, CX, RX, P, T, chdoor, glow, ic, kcard, mod, row_y, script, srow, stamp, tag, v10

CH = "③ ブリーチのエッセンス"
YEL = "#c9a227"
SC = script("script-ch3.md")
BR, RING, AMU = "essence_breach", "Rings_Basetypes_GoldRing", "Amulets_Basetypes_AmberAmulet"
CATA, EX, FR, WHIT, CHAOS = "OmenofCatalysingExaltation", "exalt", "fracture", "OmenofWhittling", "chaos"
CFIRE, CLIFE, JAW = "catalyst_fire", "catalyst_life", "jawbone"
Q = '<span style="color:#c77dff">未発現の冒涜 ？</span>'
FIXROW = ('<div class="mod" style="background:linear-gradient(90deg,#5a3d10,#a8802a);color:#fff4cc;border:3px solid #ffd777">'
          '品質の最大値 +20% (ブリーチ)</div>')
GX, GY, GW = RX, 330, 700  # 品質のゲージ (左端が 0%、右端が 40%)


def S(sid: str, head: str, a: int, b: int, build) -> Slide:
    ls = [SC[i] for i in range(a, b + 1)]
    return Slide(sid, CH, head, ls, build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead)))


def big(text: str, x: int, y: int, w: int = 760, size: int = 46, **kw) -> str:
    return P(f'<div class=big style="font-size:{size}px;line-height:1.35">{text}</div>', x, y, w, **kw)


def plq(text: str, x: int, y: int, w: int | None = None, size: int = 38, **kw) -> str:
    return P(f'<div class=plq style="font-size:{size}px">{text}</div>', x, y, w, **kw)


def gauge_frame(**kw) -> str:
    return P(f'<div style="width:{GW}px;height:56px;border:4px solid #8a7340;background:#120d09;box-shadow:0 0 18px #000"></div>', GX, GY, **kw)


def gauge_fill(pct: int, **kw) -> str:
    w = int((GW - 8) * pct / 40)
    return P(f'<div style="width:{w}px;height:48px;background:linear-gradient(90deg,#3b7dd8,#7fb8ff);box-shadow:0 0 18px #7fb8ff"></div>', GX + 4, GY + 4,
             fx="wipe", d=0.9, ok="ゲージの中身 (枠の中)", **kw)


def cap_line(pct: int, **kw) -> str:
    x = GX + int((GW - 8) * pct / 40)
    return P(f'<div style="width:6px;height:80px;background:#e0503a;box-shadow:0 0 12px #e0503a"></div>', x, GY - 12, fx="fade", ok="上限の線 (ゲージの上)", **kw)


def gauge_label(text: str, **kw) -> str:
    return P(f'<div class=serif style="font-size:36px;font-weight:900;color:#e8dcc0">{text}</div>', GX, GY - 62, fx="fade", **kw)


# --- 1 行: 扉 ---
S3_DOOR = Slide("3-01-door", "", "", [SC[1]], chdoor("3", "ブリーチのエッセンス", "品質の小ネタ", [BR, CATA, RING], YEL))

# --- 2〜6 行: 品質 40% で触媒の高貴 (P7) ---
Y = 280
S3_Q40 = S("3-02-q40", "品質 40% で<em>触媒の高貴</em>", 2, 6, lambda w: [
    kcard("指輪 (レア)", [srow([("(空き)", "d", None, 0), ("品質の最大値 +20%", "g", 0, w(0, "品質の最大値", -0.2))]), mod("MOD A", "m"), mod("MOD B", "m")],
          Y, icon=RING, L=0, o=0.2, fx="left"),
    ic(BR, 130, RX + 560, 420, L=0, o=w(0, "ブリーチのエッセンス", -0.3), fx="pop", out_L=1),
    gauge_label("品質", L=0, o=0.4, out_L=3),
    gauge_frame(L=0, o=0.4, fx="fade", out_L=3),
    cap_line(20, L=0, o=0.5, out_L=0, out_o=w(0, "+20%", 0.0)),
    cap_line(40, L=0, o=w(0, "+20%", 0.3), out_L=3),
    tag("上限 20% → 40%", GX + 300, GY - 76, L=0, o=w(0, "+20%", 0.3), fx="pop", out_L=1),
    ic(CFIRE, 110, RX + 20, 420, L=1, o=w(1, "40%", -0.8), fx="pop", out_L=2),
    ic(CLIFE, 110, RX + 160, 420, L=1, o=w(1, "40%", -0.5), fx="pop", out_L=2),
    gauge_fill(40, L=1, o=w(1, "40%", -0.2), out_L=2, out_o=w(2, "全部使って", 0.0)),
    tag("40%", GX + GW - 100, GY - 76, L=1, o=w(1, "40%", 0.3), fx="pop", out_L=2),
    ic(CATA, 130, RX + 20, 420, L=2, o=w(2, "触媒の高貴のお告げ", -0.3), fx="pop", out_L=3),
    ic(EX, 130, RX + 180, 420, L=2, o=w(2, "触媒の高貴のお告げ", 0.1), fx="pop", out_L=3),
    big("品質を全部使って<br><b>対応する MOD が出やすい</b>", RX, 580, L=2, o=w(2, "出やすく", -0.4), fx="fade", out_L=3),
    P('<div style="display:flex;align-items:center;gap:18px"><div class=serif style="width:120px;font-size:44px;font-weight:900">20%</div>'
      '<div style="width:260px;height:56px;background:#6e665a"></div></div>', RX, 320, L=3, o=w(3, "品質が多い", -0.3), fx="fade"),
    P('<div style="display:flex;align-items:center;gap:18px"><div class=serif style="width:120px;font-size:44px;font-weight:900">40%</div>'
      '<div style="width:520px;height:56px;background:#5fd068;box-shadow:0 0 20px #5fd068"></div></div>', RX, 420, L=3, o=w(3, "品質が多い", 0.1), fx="fade"),
    big("<b>当たりやすさ</b>が上がる", RX, 540, L=3, o=w(3, "当たりやすい", -0.3), fx="fade"),
    plq("品質の上限 20% の指輪 → ブリーチで 40%", RX, 680, 760, size=34, L=4, o=w(4, "40% にしてから", -0.4), fx="fade")])

# --- 7〜9 行: 1.0 では固定の MOD (△) ---
S3_V10A = S("3-03-v10a", "1.0 では<em>固定の MOD</em> で付く", 7, 9, lambda w: [
    kcard("指輪 (レア)", [FIXROW, mod("MOD A", "m"), mod("MOD B", "m")], Y, icon=RING, t=0.0, fx="fade", d=0.3),
    v10(RX, 260, L=0, o=w(0, "1.0", -0.2)),
    glow(Y, 0, "#ffd777", L=0, o=w(0, "固定の MOD", -0.3), pulse=True),
    tag("固定", CX + CW + 30, row_y(Y, 0) + 14, L=0, o=w(0, "固定の MOD", 0.0), fx="pop"),
    tag("消えない", RX + 230, 270, bg="#5fd068", L=2, o=w(2, "消えない", -0.2), fx="pop"),
    big("でも <b>ずっと 1 枠</b> 使う", RX, 470, L=2, o=w(2, "枠を 1 つ", -0.3), fx="fade"),
    ic(FR, 130, RX + 20, 560, L=2, o=w(2, "フラクチャーオーブ", -0.3), fx="shake"),
    P('<div class=serif style="font-size:130px;font-weight:900;color:#e03a2a;line-height:1">✕</div>', RX + 25, 560, L=2, o=w(2, "使えない", -0.2),
      fx="pop", ok="アイコンに打つ ✕", se="miss"),
    plq("固定は 1 品に 1 つ → フラクチャーオーブ 使えない", RX + 170, 590, 640, size=30, L=2, o=w(2, "使えない", 0.0), fx="fade"),
    stamp("△", RX + 600, 250, 60, L=2, o=w(2, "使えないわ", 0.2))])

# --- 10〜14 行: 消しても品質は残る (P6、今) ---
S3_KEEP = S("3-04-keep", "1.0 より前は消しても<em>品質は残る</em>", 10, 14, lambda w: [
    kcard("指輪 (レア)", [srow([("品質の最大値 +20% (ブリーチ)", "g", None, 0), ("(空き)", "d", 1, w(1, "消しても", 0.0)),
                              ("？", "w", 3, w(3, "空いた枠", 0.0)), ("狙いの MOD", "g", 3, w(3, "最後の MOD", 0.0))]),
                        mod("狙いの MOD", "g"), mod("MOD B", "m")], Y, icon=RING, L=0, o=0.2, fx="left"),
    gauge_label("品質", L=0, o=0.3),
    gauge_frame(L=0, o=0.3, fx="fade"),
    gauge_fill(40, L=0, o=0.5),
    tag("40%", GX + GW - 100, GY - 76, L=0, o=0.8, fx="pop"),
    ic(WHIT, 130, RX + 20, 420, L=1, o=w(1, "消しても", -0.6), fx="pop", out_L=3),
    ic(CHAOS, 130, RX + 180, 420, L=1, o=w(1, "消しても", -0.3), fx="pop", out_L=3),
    big("品質は <b>40% のまま</b>", RX, 580, L=1, o=w(1, "そのまま", -0.3), fx="fade", out_L=3),
    tag("そのまま", GX + 260, GY - 76, bg="#5fd068", L=2, o=w(2, "減らない", -0.3), fx="pop"),
    big("空いた枠を<br><b>最後の狙いに回す</b>", RX, 440, L=3, o=w(3, "空いた枠", -0.3), fx="fade"),
    *[glow(Y, i, "#ffd36b", L=4, o=w(4, "両方", -0.3)) for i in (0, 1)],
    stamp("品質も MOD も", RX + 120, 660, 50, L=4, o=w(4, "両方", 0.0))])

# --- 15〜16 行: 1.0 では消せない (✕) ---
S3_V10B = S("3-05-v10b", "1.0 では<em>消せない</em>", 15, 16, lambda w: [
    kcard("指輪 (レア)", [FIXROW, mod("狙いの MOD", "g"), mod("MOD B", "m")], Y, icon=RING, t=0.0, fx="fade", d=0.3),
    glow(Y, 0, "#ffd777", L=0, o=0.3, pulse=True),
    v10(RX, 260, L=0, o=w(0, "1.0", -0.2)),
    ic(WHIT, 120, RX + 20, 490, L=0, o=w(0, "削減のお告げ", -0.3), fx="pop"),
    ic(CHAOS, 120, RX + 200, 490, L=0, o=w(0, "カオスオーブ", -0.3), fx="pop"),
    P('<div class=serif style="font-size:120px;font-weight:900;color:#e03a2a;line-height:1">✕</div>', RX + 25, 490, L=0, o=w(0, "消せない", -0.2),
      fx="pop", ok="アイコンに打つ ✕"),
    P('<div class=serif style="font-size:120px;font-weight:900;color:#e03a2a;line-height:1">✕</div>', RX + 205, 490, L=0, o=w(0, "消せない", 0.0),
      fx="pop", ok="アイコンに打つ ✕"),
    tag("ずっとブリーチ", CX + CW + 30, row_y(Y, 0) + 14, bg="#e0503a", fg="#fff", L=1, o=w(1, "空かない", -0.2), fx="pop"),
    stamp("✕ 枠が空かない", RX + 80, 670, 56, L=1, o=w(1, "✕", -0.3))])

# --- 17〜22 行: 置き石 + 触媒で全元素耐性 (P9、今) ---
Y2 = 260
S3_ZEN = S("3-06-zen", "置き石 + 触媒で<em>全元素耐性</em>", 17, 22, lambda w: [
    kcard("アミュレット (レア)", [
        srow([("(空き)", "d", None, 0), (Q, "w", 1, w(1, "冒涜で", -0.2)), ('<span style="color:#c77dff">火の耐性 (冒涜)</span>', "w", 1, w(1, "置いておく", -0.3))]),
        mod("MOD A", "m"),
        srow([("(空き)", "d", None, 0), ("全元素耐性", "g", 4, w(4, "出やすく", 0.0))])], Y2, icon=AMU, L=0, o=0.2, fx="left"),
    plq("章 2 の置き石 + 触媒の高貴のお告げ", RX, 260, 760, size=34, L=0, o=w(0, "置き石", -0.2), fx="fade", out_L=1),
    ic(JAW, 110, RX + 20, 240, L=1, o=w(1, "冒涜で", -0.4), fx="pop", out_L=3),
    tag("置き石", CX + CW + 30, row_y(Y2, 0) + 14, bg="#c77dff", L=1, o=w(1, "置いておく", 0.2), fx="pop"),
    ic(CFIRE, 110, RX + 20, 240, L=3, o=w(3, "ゾフのカタリスト", -0.3), fx="pop"),
    ic(CATA, 110, RX + 170, 240, L=3, o=w(3, "触媒の高貴のお告げ", -0.3), fx="pop"),
    P('<div class=plq style="font-size:34px;line-height:1.6">火の MOD の候補<br><s style="color:#9a8f7c">火の耐性</s> <b>✕ もう付いている</b><br>'
      '<span style="color:#ffd36b">全元素耐性</span><br>火のダメージ など</div>', RX, 450, 560, L=3, o=w(3, "付かない", -0.3), fx="fade", out_L=5),
    tag("全元素耐性 が出やすい", RX, 730, size=40, L=4, o=w(4, "全元素耐性", -0.3), fx="pop", out_L=5),
    ic(EX, 110, RX + 600, 300, L=4, o=w(4, "出やすく", -0.3), fx="pop", out_L=5),
    big("火の耐性 = <b>外れを塞ぐ石</b>", RX, 480, L=5, o=w(5, "塞いで", -0.4), fx="fade")])

# --- 23〜24 行: 1.0 (△) とまとめ ---
S3_V10C = S("3-07-v10c", "1.0 では", 23, 24, lambda w: [
    v10(RX, 260, L=0, o=w(0, "1.0", -0.2), out_L=1),
    big("冒涜とカタリストは <b>同じ</b><br>ブリーチを使うと <b>同じ癖</b>", 200, 400, 1500, size=54, L=0, o=w(0, "同じ", -0.3), fx="fade", out_L=1),
    stamp("△", RX + 300, 250, 60, L=0, o=w(0, "同じ癖", 0.0), out_L=1),
    P('<div class=plq style="font-size:46px;line-height:1.7;padding:24px 44px">' + T("P7") + ' <b style="color:#ffd36b">△</b><br>'
      + T("P6") + ' <b style="color:#e0503a">✕</b><br>' + T("P9") + ' <b style="color:#ffd36b">△</b></div>', 420, 280, 1080,
      L=1, o=w(1, "ブリーチ", 0.2), fx="fade", se="plaque")])

SLIDES = [S3_DOOR, S3_Q40, S3_V10A, S3_KEEP, S3_V10B, S3_ZEN, S3_V10C]
