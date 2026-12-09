"""章 0 つかみ (script-ch0.md、15 行)。1.0 の後に出す言い方 (12-09 決まり)。台詞と絵の指示は台本の表から読む。
目次の分け = techniques-04.md のまとめ (○ P1・P3・P4 / △ P2・P7・P9 / ✕ P5・P6・P8)。"""

from anim_lib import Slide, at_word
from kit100 import CX, RX, P, glow, ic, kcard, mod, row_y, script, slash, stamp, tag, v10

CH = ""
SC = script("script-ch0.md")
FR, JAW, ESS, BREACH, FLUX = "fracture", "jawbone", "essence__greater__Amulets_Essence_IncreasedLife", "essence_breach", "flux_lightning"
ASTRID, LIGHT, ABSENT, CATA = "rune__Astrid's Creativity", "OmenofLight", "Amulets_Basetypes_AbsentAmulet", "OmenofCatalysingExaltation"
Q = '<span style="color:#c77dff">未発現の冒涜 ？</span>'
GREEN, YEL, RED = "#5fd068", "#ffd36b", "#e0503a"


def S(sid: str, head: str, a: int, b: int, build) -> Slide:
    ls = [SC[i] for i in range(a, b + 1)]
    return Slide(sid, CH, head, ls, build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead)))


def mark(sym: str, color: str, size: int = 200) -> str:
    """○ △ ✕ の大きな札。"""
    return (f'<div class=serif style="width:{size}px;height:{size}px;border:6px solid {color};border-radius:24px;background:rgba(20,16,11,.85);'
            f'display:flex;align-items:center;justify-content:center;font-size:{int(size * .7)}px;font-weight:900;color:{color};'
            f'box-shadow:0 0 30px {color}80">{sym}</div>')


TITLE = ('<div class=serif style="text-align:center;font-size:110px;font-weight:900;color:#f0e2bd;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '今の小ネタ、<span style="color:#e0503a">1.0</span> で使える？</div>')

# --- 1〜4 行: 題字 → ○ と ✕ ---
S0_TITLE = S("0-01-title", "", 1, 4, lambda w: [
    P(TITLE, 0, 260, 1920, L=0, o=0.1, fx="down", d=0.8, se="title", out_L=2),
    P('<div class=serif style="text-align:center;font-size:52px;font-weight:700;color:#b08d45;letter-spacing:6px">防具・アクセサリー編</div>',
      0, 430, 1920, L=0, o=0.7, fx="fade", out_L=2),
    *[ic(k, 140, 960 - 70 - 2 * 200 + i * 200, 560, L=1, o=w(1, "小ネタ", -0.6) + i * 0.15, fx="pop", out_L=2)
      for i, k in enumerate([JAW, ESS, BREACH, FLUX, ASTRID])],
    P('<div class=h style="position:static;font-size:64px;text-align:center">今の小ネタ、<em>1.0</em> で使える？</div>', 0, 120, 1920,
      L=2, o=0.1, fx="fade"),
    P(mark("○", GREEN, 240), 480, 340, L=2, o=w(2, "使える物", -0.2), fx="pop"),
    P(mark("✕", RED, 240), 1200, 340, L=2, o=w(2, "使えなくなる", -0.2), fx="pop", se="miss")])

# --- 5〜8 行: 骨の壁は使えなくなる ---
Y = 260
S0_KABE = S("0-02-kabe", "例えば「骨の壁」", 5, 8, lambda w: [
    kcard("装備 (レア)", [mod("狙いの MOD", "g"), mod("外れの MOD", "m"), mod("外れの MOD", "m"), mod(Q, "w")], Y, L=0, o=0.2, fx="left"),
    ic(JAW, 130, 1450, 270, L=0, o=w(0, "冒涜", -0.3), fx="pop", out_L=1),
    ic(FR, 180, RX + 80, 250, L=1, o=w(1, "固定されない", -0.6), fx="pop"),
    tag("固定されない", CX + 780 + 30, row_y(Y, 3) + 14, bg="#c77dff", L=1, o=w(1, "固定されない", -0.2), fx="pop"),
    P('<div class=big style="font-size:70px"><span style="color:#9a8f7c">1/4</span> → <b>1/3</b></div>', RX, 480, 760,
      L=2, o=w(2, "4 分の 1", -0.2), fx="fade"),
    v10(RX + 330, 270, L=2, o=w(2, "1.0", -0.2)),
    P('<div style="width:180px;height:180px;border-radius:50%;background:rgba(40,40,40,.7);mix-blend-mode:saturation"></div>', RX + 80, 250,
      L=2, o=w(2, "使えなくなる", -0.4), fx="fade", ok="アイコンを灰色にする幕"),
    P('<div class=serif style="font-size:170px;font-weight:900;color:#e03a2a;line-height:1;text-shadow:0 0 30px #8a1a10">✕</div>', RX + 95, 250,
      L=2, o=w(2, "使えなくなる", -0.2), fx="pop", ok="アイコンに打つ ✕", se="miss"),
    stamp("1.0 で使えない", RX + 120, 740, 54, L=2, o=w(2, "使えなくなる", 0.2))])

# --- 9〜10 行: 光のお告げ無しのやり直しはそのまま ---
S0_FUZAI = S("0-03-fuzai", "逆に、そのまま使える物も", 9, 10, lambda w: [
    kcard("不在のアミュレット", [
        '<div class="mod" style="background:linear-gradient(90deg,#5a3d10,#a8802a);color:#fff4cc;border:3px solid #ffd777">固定の MOD</div>',
        mod("エッセンスの MOD", "g")], Y, icon=ABSENT, L=0, o=0.2, fx="left"),
    glow(Y, 0, "#ffd777", L=0, o=0.8),
    *[ic(k, 130, RX + 40 + i * 230, 260, L=0, o=w(0, "やり直す", -0.6) + i * 0.25, fx="pop") for i, k in enumerate([JAW, FR, ESS])],
    P('<div class=serif style="font-size:40px;font-weight:900;color:#f0e2bd;letter-spacing:4px">骨 → 発現 → エッセンス ↻</div>', RX + 20, 420,
      L=0, o=w(0, "やり直す", 0.4), fx="fade"),
    ic(LIGHT, 140, RX + 40, 540, L=0, o=w(0, "光のお告げ", -0.3), fx="pop"),
    slash(RX + 40, 540, 140, L=0, o=w(0, "使わずに", -0.1)),
    stamp("1.0 でも ○", RX + 260, 580, 56, L=0, o=w(0, "そのまま", -0.2))])

# --- 11〜12 行: △ が割り込む ---
S0_TRI = S("0-04-tri", "使えるけど<em>癖がある</em>物も", 11, 12, lambda w: [
    P(mark("○", GREEN, 220), 360, 340, t=0.0, fx="fade", d=0.3),
    P(mark("✕", RED, 220), 1340, 340, t=0.0, fx="fade", d=0.3),
    P(mark("△", YEL, 260), 830, 320, L=0, o=w(0, "癖", -0.3), fx="pop", se="plaque"),
    P('<div class=serif style="font-size:56px;font-weight:900;color:#ffd36b;text-align:center">癖って？</div>', 760, 640, 400,
      L=1, o=w(1, "癖", -0.2), fx="pop")])


# --- 13〜15 行: 目次 ---
def col(x: int, sym: str, title: str, color: str, items: list[tuple[str, str]], L: int, o: float) -> list[str]:
    head = P(f'<div class=serif style="width:520px;text-align:center;font-size:46px;font-weight:900;color:#111;background:{color};padding:8px 0;'
             f'border-radius:12px;box-shadow:0 0 24px {color}">{sym} {title} (3)</div>', x, 240, L=0, o=0.2, fx="up")
    lit = P(f'<div style="width:540px;height:84px;border:5px solid #fff;border-radius:14px;box-shadow:0 0 40px {color}"></div>', x - 10, 232,
            L=L, o=o, fx="fade", out_L=L, out_o=o + 1.2, ok="見出しを光らせる枠")
    rows = [P(f'<div style="display:flex;align-items:center;gap:18px;width:520px"><img class=ic alt="{k}" src="{ic_uri(k)}" style="width:96px;height:96px;object-fit:contain">'
              f'<div class=serif style="font-size:36px;font-weight:900;color:#f0e2bd">{nm}</div></div>', x, 360 + i * 130, L=0, o=0.5 + i * 0.12, fx="up")
            for i, (k, nm) in enumerate(items)]
    return [head, lit, *rows]


from anim_kit import ic_uri  # noqa: E402

S0_INDEX = S("0-05-index", "今回の小ネタ 9 個", 13, 15, lambda w: [
    *col(110, "○", "そのまま使える", GREEN, [(JAW, "置き石"), (ESS, "やり直しの道を選ぶ"), (ABSENT, "不在のアミュレット")], 0, w(0, "そのまま使える", -0.2)),
    *col(700, "△", "癖がある", YEL, [(ASTRID, "アストリッドの創造性"), (BREACH, "ブリーチで品質を上げる"), (CATA, "置き石と触媒の高貴")], 0, w(0, "癖がある", -0.2)),
    *col(1290, "✕", "使えない", RED, [(FR, "骨の壁"), (BREACH, "ブリーチの枠を回す"), (FLUX, "耐性をフラックスで")], 0, w(0, "使えない", -0.2)),
    tag("代わりのやり方つき", 1370, 760, bg=RED, fg="#fff", L=2, o=w(2, "代わりのやり方", -0.2), fx="pop")])

SLIDES = [S0_TITLE, S0_KABE, S0_FUZAI, S0_TRI, S0_INDEX]
