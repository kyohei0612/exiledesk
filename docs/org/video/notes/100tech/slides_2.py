"""章 2 冒涜のやり直し (script-ch2.md、40 行)。台詞と絵の指示は台本の表から読む (kit100.script)。
小ネタ: 置き石 P4 (2〜7)・道を選ぶ P1 (8〜17)・不在のアミュレット P3 (18〜24)・アストリッド P2 (25〜40)。
動きの正: E-11a (同じ系統は 1 品に 1 つ)・E-22a (固定は消えない)・E-68 (光のお告げは冒涜だけ消す)・E-11h / E-77a (アストリッド)。
アビスのエッセンスのアイコンはリポに無いので、エッセンスのアイコン + 名札で見せる。"""

from anim_kit import lock
from anim_lib import Slide, at_word
from kit100 import CW, CX, RX, P, T, chdoor, glow, ic, kcard, mod, row_y, script, slash, srow, stamp, tag, v10, blink

CH = "② 冒涜のやり直し"
GREEN = "#2e8b57"
SC = script("script-ch2.md")
JAW, RIB = "jawbone", "rib"
ESS, CHEAP = "essence__greater__Amulets_Essence_IncreasedLife", "essence__lesser__Amulets_Essence_IncreasedLife"
PERF = "essence__perfect__Body_Armours_dex_PerfectEssence_MaximumLifeIncreasePercent"  # 狙いのエッセンスの代わりの絵
EX, LIGHT, ANNUL, SINER = "exalt", "OmenofLight", "annul", "OmenofSinistralErasure"
NECRO, CRYST, ASTRID, DIV = "OmenofDextralNecromancy", "OmenofDextralCrystallisation", "rune__Astrid's Creativity", "divine"
ABSENT, RUNE = "Amulets_Basetypes_AbsentAmulet", "Currency_Expedition2_EndgameRune1"
Q = '<span style="color:#c77dff">未発現の冒涜 ？</span>'
PRE = '<span style="font-size:.6em;color:#9a8f7c;margin-right:14px">プレフィックス</span>'
FIXED = ('<div class="mod" style="background:linear-gradient(90deg,#5a3d10,#a8802a);color:#fff4cc;border:3px solid #ffd777">'
         '<span style="font-size:.6em;color:#ffe9a8;margin-right:14px">サフィックス</span>固定の MOD</div>')
SUF = '<span style="font-size:.6em;color:#9a8f7c;margin-right:14px">サフィックス</span>'


def lines(a: int, b: int) -> list[tuple[str, str, str]]:
    return [SC[i] for i in range(a, b + 1)]


def S(sid: str, head: str, a: int, b: int, build) -> Slide:
    ls = lines(a, b)
    return Slide(sid, CH, head, ls, build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead)))


def big(text: str, x: int, y: int, w: int = 760, size: int = 50, **kw) -> str:
    return P(f'<div class=big style="font-size:{size}px;line-height:1.35">{text}</div>', x, y, w, **kw)


def plq(text: str, x: int, y: int, w: int | None = None, size: int = 40, **kw) -> str:
    return P(f'<div class=plq style="font-size:{size}px">{text}</div>', x, y, w, **kw)


# --- 1 行: 扉 ---
S2_DOOR = Slide("2-01-door", "", "", lines(1, 1), chdoor("2", "冒涜のやり直し", "冒涜の小ネタ 4 つ", [JAW, ESS, LIGHT], GREEN))

# --- 2〜7 行: 置き石 (P4) ---
Y1 = 250
S2_OKI = S("2-02-oki", "置き石 = 骨で枠を先に埋める", 2, 7, lambda w: [
    kcard("防具 (レア)", [mod("MOD A", "m"), mod("MOD B", "m"), mod("MOD C", "m"),
                        srow([("(空き)", "d", None, 0), ("エッセンスと同じ系統の MOD", "r", 1, w(1, "高貴なオーブ", 0.2)),
                              ("(空き)", "d", 3, 0.1), (Q, "w", 3, w(3, "冒涜を置いて", -0.2))]),
                        srow([("(空き)", "d", None, 0), ("エッセンスの MOD", "g", 4, w(4, "ぶつからない", -0.5))])],
          Y1, L=0, o=0.2, fx="left"),
    ic(ESS, 170, RX + 40, 250, L=0, o=w(0, "エッセンス", -0.2), fx="pop"),
    tag("付けたい", RX + 240, 300, L=0, o=w(0, "付けたい", -0.2), fx="pop", out_L=1),
    ic(EX, 150, RX + 420, 260, L=1, o=w(1, "高貴なオーブ", -0.4), fx="pop", out_L=3),
    big("同じ系統の MOD は<br><b>1 つのアイテムに 1 つまで</b>", RX, 470, size=48, L=1, o=w(1, "同じ系統", -0.2), fx="fade", out_L=3),
    P('<div class=serif style="font-size:150px;font-weight:900;color:#e03a2a;line-height:1;text-shadow:0 0 30px #8a1a10">✕</div>',
      RX + 50, 260, L=2, o=w(2, "付けられない", -0.3), fx="pop", out_L=3, ok="アイコンに打つ ✕", se="miss"),
    ic(JAW, 150, RX + 420, 260, L=3, o=w(3, "骨で", -0.3), fx="pop"),
    tag("系統なし", CX + CW + 30, row_y(Y1, 3) + 14, bg="#c77dff", L=3, o=w(3, "決まっていない", -0.2), fx="pop"),
    big("中身が無いから<br><b>系統がぶつからない</b>", RX, 470, size=48, L=4, o=w(4, "系統", -0.4), fx="fade"),
    stamp("○", RX + 600, 640, 60, L=4, o=w(4, "ぶつからない", 0.0), out_L=5),
    v10(RX, 700, L=5, o=w(5, "1.0", -0.2)),
    plq(T("P4") + " <b style='color:#5fd068'>○</b> そのまま", RX + 200, 700, L=5, o=w(5, "そのまま", -0.2), fx="right", se="plaque")])

# --- 8〜13 行: 道を選ぶ (P1) ---
Y2 = 250
_g = ("当たりの MOD", "g")
S2_MICHI = S("2-03-michi", "やり直しの道を<em>自分で選ぶ</em>", 8, 13, lambda w: [
    kcard("防具 (レア)", [
        srow([(PRE + "外れの MOD", "d", None, 0), (PRE + "(空き) → 足し直し ？", "w", 2, w(2, "消せばいい", -0.2)),
              (PRE + "外れの MOD", "d", 3, 0.0), (PRE + "印の MOD", "r", 3, w(3, "印に", -0.2)), (PRE + Q, "w", 3, w(3, "冒涜にする", -0.3)),
              (PRE + "発現: 外れの MOD", "d", 4, 0.0), (PRE + "(空き)", "d", 4, w(4, "冒涜だけ", 0.0)), (PRE + Q, "w", 4, w(4, "骨から", 0.0))]),
        mod(SUF + _g[0], _g[1]), mod(SUF + _g[0], _g[1]), mod(SUF + _g[0], _g[1])], Y2, L=0, o=0.2, fx="left"),
    blink(Y2, 0, 1, w(1, "外れが", -0.2), "#e0503a"),
    blink(Y2, 0, 1, w(1, "外れが", 0.5), "#e0503a"),
    ic(SINER, 150, RX + 20, 250, L=2, o=w(2, "左側の消去のお告げ", -0.3), fx="pop", out_L=3),
    ic(ANNUL, 150, RX + 200, 250, L=2, o=w(2, "消せばいい", -0.5), fx="pop", out_L=3),
    plq("道 1: 左側の消去のお告げ + 消去のオーブ", RX, 430, 760, size=34, L=2, o=w(2, "消せばいい", -0.2), fx="fade", out_L=3),
    ic(ESS, 140, RX + 20, 250, L=3, o=w(3, "アビスのエッセンス", -0.3), fx="pop", out_L=4),
    ic(JAW, 140, RX + 200, 250, L=3, o=w(3, "骨で", -0.3), fx="pop", out_L=4),
    plq("道 2: アビスのエッセンス → 印 → 骨 → 発現", RX, 430, 820, size=34, L=3, o=w(3, "もう 1 つ", -0.2), fx="fade", out_L=5),
    ic(LIGHT, 150, RX + 380, 250, L=4, o=w(4, "光のお告げ", -0.3), fx="pop"),
    ic(ANNUL, 150, RX + 560, 250, L=4, o=w(4, "光のお告げ", 0.1), fx="pop"),
    big("外れたら <b>冒涜だけ</b> 消して<br>骨からやり直す", RX, 580, size=46, L=4, o=w(4, "冒涜だけ", -0.3), fx="fade", out_L=5),
    *[glow(Y2, i, "#5fd068", L=5, o=w(5, "触らない", -0.4)) for i in (1, 2, 3)],
    tag("触らない", CX + CW + 30, row_y(Y2, 2) + 14, bg="#5fd068", L=5, o=w(5, "触らない", -0.3), fx="pop")])

# --- 14〜17 行: 安い方を選ぶ ---
def pan(label: str, x: int, y: int, **kw) -> str:
    return P(f'<div class=plq style="font-size:34px;text-align:center;width:560px">{label}</div>', x, y, **kw)


S2_TENBIN = S("2-04-tenbin", "どっちの道が安い？", 14, 17, lambda w: [
    P('<div style="width:1200px;height:14px;background:linear-gradient(90deg,#b8964a,#ffe9a0,#b8964a);border-radius:7px;box-shadow:0 0 18px #000"></div>',
      360, 360, L=0, o=0.2, fx="fade", ok="天秤の棒 (皿の札の上をまたぐ)"),
    P('<div style="width:0;height:0;border-left:50px solid transparent;border-right:50px solid transparent;border-bottom:120px solid #8a7340"></div>',
      910, 374, L=0, o=0.2, fx="fade"),
    pan("道 1<br>左側の消去のお告げ<br>+ 消去のオーブ", 300, 420, L=0, o=w(0, "どっちの道", -0.2), fx="up"),
    pan("道 2<br>アビスのエッセンス<br>+ 骨 + 光のお告げ", 1060, 420, L=0, o=w(0, "どっちの道", 0.2), fx="up"),
    tag("相場で変わる", 820, 230, L=0, o=w(0, "相場", -0.2), fx="pop"),
    stamp("安い方を選ぶ", 760, 660, 50, L=0, o=w(0, "安い方", -0.2), out_L=1),
    ic(DIV, 130, 1090, 660, L=1, o=w(1, "神のオーブ", -0.3), fx="pop"),
    tag("神のオーブ ×10 浮く", 1240, 700, bg="#ffd36b", size=44, L=1, o=w(1, "浮いた", -0.3), fx="pop", se="plaque"),
    v10(330, 700, L=3, o=w(3, "1.0", -0.2)),
    plq(T("P1") + " <b style='color:#5fd068'>○</b>", 520, 700, L=3, o=w(3, "そのまま", -0.3), fx="fade")])

# --- 18〜24 行: 光のお告げ無しで冒涜をやり直す (P3、不在のアミュレット) ---
Y3 = 260
S2_FUZAI = S("2-05-fuzai", "光のお告げ<em>無し</em>で冒涜をやり直す", 18, 24, lambda w: [
    kcard("不在のアミュレット", [
        FIXED,
        srow([(SUF + "エッセンスの MOD", "g", None, 0), (SUF + Q, "w", 1, w(1, "置き換わる", -0.3)), (SUF + "発現: 外れの MOD", "d", 2, 0.0),
              (SUF + "エッセンスの MOD", "g", 3, w(3, "冒涜だけ", 0.0))])], Y3, icon=ABSENT, L=0, o=0.2, fx="left"),
    glow(Y3, 0, "#ffd777", L=0, o=w(0, "最初に", 0.0)),
    tag("固定", CX + CW + 30, row_y(Y3, 0) + 14, L=0, o=w(0, "最初に", 0.2), fx="pop"),
    ic(NECRO, 150, RX + 20, 470, L=1, o=w(1, "右手のネクロマンシーのお告げ", -0.3), fx="pop", out_L=2),
    ic(JAW, 150, RX + 200, 470, L=1, o=w(1, "骨を", -0.3), fx="pop", out_L=2),
    ic(LIGHT, 150, RX + 20, 470, L=2, o=w(2, "光のお告げ", -0.3), fx="pop"),
    slash(RX + 20, 470, 150, L=3, o=w(3, "要らない", -0.2)),
    ic(ESS, 150, RX + 260, 470, L=3, o=w(3, "エッセンスを打てば", -0.3), fx="pop", out_L=4),
    big("消えるのは<br><b>固定じゃない方 = 冒涜だけ</b>", RX, 660, size=44, L=3, o=w(3, "冒涜だけ", -0.2), fx="fade", out_L=4),
    plq("骨 → 発現 → エッセンス → 骨 … <b style='color:#5fd068'>↻</b>", RX, 660, 760, size=36, L=4, o=w(4, "何回でも", -0.4), fx="fade", out_L=5),
    big("固定じゃない MOD が 1 つ<br>→ <b>必ずそれが消える</b>", RX, 660, size=44, L=5, o=w(5, "必ず", -0.4), fx="fade", out_L=6),
    v10(RX + 400, 470, L=6, o=w(6, "1.0", -0.2)),
    stamp("○", RX + 620, 460, 60, L=6, o=w(6, "そのまま", -0.2)),
    plq("準備のフラクチャーは 1/4 (章 1)", RX, 660, 760, size=34, L=6, o=w(6, "4 分の 1", -0.4), fx="fade")])

# --- 25〜30 行: アストリッドの創造性 (P2 前半) ---
Y4 = 250
S2_AST1 = S("2-06-astrid1", "アストリッドの創造性でやり直す", 25, 30, lambda w: [
    kcard("防具 (レア)", [
        mod(PRE + "3 つ (済み)", "d"),
        FIXED,
        srow([(SUF + "(空き)", "d", None, 0), (SUF + Q, "w", 2, w(2, "未発現の冒涜", -0.2)), (SUF + "狙いのエッセンスの MOD", "g", 2, w(2, "置き換える", -0.2))]),
        srow([(SUF + "(空き)", "d", None, 0), (SUF + Q, "w", 3, w(3, "骨で", 0.0)), (SUF + "発現: 外れの MOD", "d", 3, w(3, "外れた", -0.2))])],
        Y4, L=1, o=0.1, fx="left"),
    ic(ASTRID, 220, 850, 400, L=0, o=w(0, "アストリッドの創造性", -0.3), fx="pop", out_L=1),
    tag("固定", CX + CW + 30, row_y(Y4, 1) + 14, L=1, o=w(1, "固定の MOD", -0.2), fx="pop", out_L=2),
    tag("狙いのエッセンス", CX + CW + 30, row_y(Y4, 2) + 14, L=1, o=w(1, "狙いのエッセンス", -0.2), fx="pop", out_L=2),
    tag("狙いの MOD (冒涜)", CX + CW + 30, row_y(Y4, 3) + 14, bg="#c77dff", L=1, o=w(1, "冒涜で付ける", -0.2), fx="pop", out_L=2),
    ic(JAW, 140, RX + 20, 250, L=2, o=w(2, "置き石", -0.2), fx="pop", out_L=3),
    ic(CRYST, 140, RX + 190, 250, L=2, o=w(2, "右側の結晶化のお告げ", -0.3), fx="pop", out_L=3),
    ic(PERF, 140, RX + 360, 250, L=2, o=w(2, "狙いのエッセンス", -0.3), fx="pop", out_L=3),
    ic(NECRO, 140, RX + 20, 250, L=3, o=w(3, "骨で", -0.4), fx="pop", out_L=4),
    ic(JAW, 140, RX + 190, 250, L=3, o=w(3, "骨で", -0.1), fx="pop", out_L=4),
    tag("外れ", CX + CW + 30, row_y(Y4, 3) + 14, bg="#6e665a", fg="#fff", L=3, o=w(3, "外れた", 0.0), fx="pop"),
    ic(LIGHT, 150, RX + 20, 250, L=4, o=w(4, "光のお告げ", -0.3), fx="pop"),
    slash(RX + 20, 250, 150, L=5, o=w(5, "代わりに", -0.2)),
    ic(CHEAP, 140, RX + 200, 250, L=5, o=w(5, "安いエッセンス", -0.3), fx="pop"),
    ic(ASTRID, 140, RX + 380, 250, L=5, o=w(5, "アストリッドの創造性", -0.3), fx="pop"),
    plq("アストリッドの創造性: クラフト MOD <b style='color:#ffd36b'>1 → 2</b>", RX, 440, 760, size=34, L=5, o=w(5, "差しておく", -0.4), fx="fade")])

# --- 31〜36 行: 50% を重ねて戻る (P2 後半) ---
S2_AST2 = S("2-07-astrid2", "外れたら <em>50%</em> を重ねて戻る", 31, 36, lambda w: [
    kcard("防具 (レア)", [
        mod(PRE + "3 つ (済み)", "d"),
        FIXED,
        mod(SUF + "狙いのエッセンスの MOD", "g"),
        srow([(SUF + "発現: 外れの冒涜", "d", None, 0), (SUF + "安いエッセンスの MOD", "m", 1, 0.0), (SUF + Q, "w", 1, w(1, "置き換われば", 0.0))])],
        Y4, t=0.0, fx="fade", d=0.3),
    ic(CHEAP, 140, RX + 20, 250, L=0, o=w(0, "安いエッセンス", -0.3), fx="pop", out_L=1),
    *[blink(Y4, 2 + (k % 2), 0, w(0, "どっちか", -0.2) + k * 0.5) for k in range(4)],
    tag("50%", RX + 200, 290, size=56, L=0, o=w(0, "半分", -0.2), fx="pop", out_L=1),
    ic(JAW, 140, RX + 20, 250, L=1, o=w(1, "次は骨", -0.3), fx="pop", out_L=2),
    tag("50%", RX + 200, 290, size=56, L=1, o=w(1, "これも半分", -0.2), fx="pop", out_L=2),
    stamp("戻った", RX + 400, 280, 50, L=1, o=w(1, "戻る", -0.2), out_L=2),
    *[plq(f"候補 {i + 1}", RX + i * 230, 260, size=36, L=2, o=w(2, "狙える", -0.6) + i * 0.15, fx="pop", out_L=3) for i in range(3)],
    big("外れた時は<br><b>狙いのエッセンスをもう一回</b>", RX, 440, size=46, L=3, o=w(3, "もう一回", -0.4), fx="fade", out_L=4),
    ic(PERF, 140, RX + 20, 640, L=3, o=w(3, "狙いのエッセンス", -0.3), fx="pop", out_L=4),
    plq("どの道も ↓ (50% の賭けを重ねる)", RX, 260, 760, size=36, L=4, o=w(4, "最後に", -0.2), fx="fade"),
    plq("ゴール: 固定 + 狙いのエッセンス<br>+ 未発現の冒涜", RX, 380, 760, size=40, L=4, o=w(4, "形になれば", -0.4), fx="fade", pulse=True),
    ic(LIGHT, 130, RX + 20, 600, L=5, o=w(5, "光のお告げ", -0.3), fx="pop"),
    slash(RX + 20, 600, 130, L=5, o=w(5, "無しで", -0.2)),
    stamp("光のお告げ 無し！", RX + 200, 620, 46, L=5, o=w(5, "戻ってくる", -0.4))])

# --- 37〜40 行: 1.0 ではソケットに固定 (△) ---
def socket(**kw) -> str:
    return P('<div style="width:260px;height:260px;border-radius:50%;border:10px solid #6e665a;background:radial-gradient(#2a2114,#0b0807);'
             'box-shadow:0 0 40px #000,inset 0 0 30px #000"></div>', 300, 300, **kw)


S2_V10 = S("2-08-v10", "1.0 ではソケットに<em>固定</em>", 37, 40, lambda w: [
    socket(L=0, o=0.1, fx="fade"),
    ic(ASTRID, 200, 330, 330, L=0, o=0.3, fx="pop", ok="ソケットの中のルーン"),
    v10(RX, 250, L=0, o=w(0, "1.0", -0.2), out_L=3),
    P(lock(90), 500, 290, L=0, o=w(0, "固定されて", -0.2), fx="pop", ok="ソケットに付ける鍵"),
    big("ソケットに固定<br><b>外せなくなる</b>", RX, 380, size=50, L=0, o=w(0, "外せなく", -0.4), fx="fade", out_L=2),
    ic(RUNE, 150, 700, 330, L=2, o=w(2, "別のルーン", -0.3), fx="shake", out_L=2, out_o=w(2, "差し替えられない", 0.3)),
    big("別のルーンに<br><b>差し替えられない</b>", RX, 380, size=50, L=2, o=w(2, "差し替えられない", -0.4), fx="fade", out_L=3),
    stamp("△", RX + 560, 600, 70, L=2, o=w(2, "ままよ", -0.2), out_L=3),
    P('<div class=plq style="font-size:46px;line-height:1.7;padding:24px 44px">' + T("P4") + ' <b style="color:#5fd068">○</b><br>' + T("P1") + ' <b style="color:#5fd068">○</b><br>'
      + T("P3") + ' <b style="color:#5fd068">○</b><br>' + T("P2") + ' <b style="color:#ffd36b">△</b></div>', RX, 250, 760,
      L=3, o=w(3, "△", -0.6), fx="fade", se="plaque")])

SLIDES = [S2_DOOR, S2_OKI, S2_MICHI, S2_TENBIN, S2_FUZAI, S2_AST1, S2_AST2, S2_V10]
