"""5 章 ジュエルのエモーション (script-v2.md の 5 章、20 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。字幕と顔に隠れる y 880 より下・左下には置かない。
動きの正 = currency-hover-ja.json (液化した〇〇 = ランダムなモッドを 1 個取り除き、レアのジュエルに確定でクラフトモッドを追加。
古代の〇〇 = タイムロストジュエル用)。"""

from anim_kit import P, arrow, big, cap, card, door, ic, plq
from anim_lib import Slide, at_word
from slides_0 import stamp

CH = "⑤ ジュエルのエモーション"
MEL, DES, FEAR_A, CON = "emo_melancholy", "emo_despair", "emo_fear", "emo_contempt"  # poe2db (古代の〇〇)
DES_N = "Currency_DistilledEmotions_DistilledDespair"
FEAR_N = "Currency_DistilledEmotions_ConcentratedDistilledFear"
EME, SAP, RUBY, TLOST = "Jewels_EmeraldJewel", "Jewels_SapphireJewel", "Jewels_RubyJewel", "Jewels_TimelostDiamondJewel"
TG_OLD = '<span style="position:static" class="tag">前</span>'
TG_NEW = '<span style="position:static" class="tag now">今</span>'


def mk(lines, sid):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid, head, lines, build, **kw) -> Slide:
    return Slide(sid, CH, head, lines, build(mk(lines, sid)), **kw)


def txt(t: str, x: int, y: int, size: int = 44, color: str = "#f0e2bd", **kw) -> str:
    return P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:{color};text-shadow:0 3px 0 #000">{t}</div>', x, y, **kw)


def tree(size: int = 520) -> str:
    """パッシブツリーの小さな点と線 (ジュエルの周り)。"""
    import math  # noqa: PLC0415

    c, pts, lines = size / 2, [], ""
    for ring, n in ((0.2, 6), (0.34, 10), (0.47, 14)):
        for k in range(n):
            a = 2 * math.pi * k / n + ring
            pts.append((c + math.cos(a) * size * ring, c + math.sin(a) * size * ring))
    for i in range(len(pts) - 1):
        x1, y1 = pts[i]
        x2, y2 = pts[i + 1]
        lines += f'<line x1="{x1:.0f}" y1="{y1:.0f}" x2="{x2:.0f}" y2="{y2:.0f}" stroke="#5a4a2a" stroke-width="3"/>'
    dots = "".join(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="9" fill="#2a2216" stroke="#b08d45" stroke-width="3"/>' for x, y in pts)
    return f'<svg width="{size}" height="{size}">{lines}{dots}</svg>'


def ring(d: int, color: str, label: str) -> str:
    return (f'<div style="width:{d}px;height:{d}px;border-radius:50%;border:5px solid {color};box-shadow:0 0 30px {color},inset 0 0 30px {color}55;'
            f'display:flex;align-items:flex-start;justify-content:center"><span class=serif style="margin-top:-34px;font-size:40px;font-weight:900;'
            f'color:{color};text-shadow:0 3px 0 #000;background:#0d0a08cc;padding:0 14px">{label}</span></div>')


S5_DOOR = Slide("5-01-door", "", "", [("m", "5 つ目はジュエルのエモーション。7 つ変わるわ。", "章の扉")],
                door("⑤", "ジュエルのエモーション", "7 つ変わる", [MEL, DES, FEAR_A, CON]))

_what = [("z", "エモーションって、何なのだ？", "「？」"),
         ("m", "液化した憂鬱や絶望みたいな名前のカレンシーよ。ジュエルから MOD をランダムに 1 つ取り除いて、決まったクラフト MOD を 1 つ確実に付けるの。",
          "エモーションのアイコン → ジュエルの 1 行が崩れてクラフト MOD"),
         ("z", "合金のジュエル版みたいなものなのだ！", "合金のアイコン ＝ ジュエル版")]
S5_WHAT = S("5-02-what", "エモーションとは", _what, lambda w: [
    ic(MEL, 170, 1000, 250, L=1, o=w(1, "憂鬱", -0.3), fx="spin"),
    ic(DES_N, 170, 1190, 250, L=1, o=w(1, "絶望", -0.3), fx="spin"),
    txt("液化した〇〇", 1400, 300, 50, "#ffd36b", L=1, o=w(1, "名前", -0.3), fx="right"),
    ic(EME, 150, 110, 250, L=1, o=w(1, "ジュエルから", -0.4), fx="pop"),
    card("ジュエル (レア)", [("MOD 1", "m"), dict(old=("MOD 2", "m"), new=("クラフト MOD", "g"), L=1, o=w(1, "取り除いて", -0.3), lock=False, fr=True)],
         290, 250, 640, L=1, o=w(1, "ジュエルから", -0.2), fx="left"),
    big("1 つ取り除いて<br><b>クラフト MOD を確実に</b>", 1000, 470, 880, L=1, o=w(1, "確実に", -0.3), fx="up", se="plaque"),
    ic("alloy_celestial", 130, 110, 600, L=2, o=w(2, "合金", -0.2), fx="pop"),
    txt("合金の ジュエル版！", 270, 640, 50, "#ffd36b", L=2, o=w(2, "ジュエル版", -0.3), fx="right")])

_mel = [("m", "まずは古代の強力な液化した憂鬱。タイムロストジュエルの半径を引き上げるエモーションよ。", "古代の強力な液化した憂鬱 → タイムロストジュエル → 半径"),
        ("z", "タイムロストジュエルって？", "「？」"),
        ("m", "パッシブツリーに置くと、周りの範囲のパッシブに効くジュエルよ。その範囲の広さが半径ね。", "ツリーにジュエル、周りの範囲の輪 = 半径")]
S5_MEL = S("5-03-melancholy", "古代の強力な液化した憂鬱", _mel, lambda w: [
    ic(MEL, 190, 110, 250, L=0, o=w(0, "古代", -0.3), fx="spin", pulse=True),
    arrow(330, 300, L=0, o=w(0, "タイムロスト", -0.3)),
    ic(TLOST, 170, 480, 260, L=0, o=w(0, "タイムロスト", -0.1), fx="zoom"),
    txt("タイムロストジュエルの<br><span style='color:#ffd36b'>半径</span>を引き上げる", 110, 470, 46, L=0, o=w(0, "半径", -0.3), fx="up", se="plaque"),
    txt("タイムロストジュエルって？", 110, 660, 44, "#ffd36b", L=1, o=0.1, fx="up"),
    P(tree(520), 1180, 230, L=2, o=w(2, "パッシブツリー", -0.2), fx="fade", d=0.9),
    ic(TLOST, 90, 1395, 445, L=2, o=w(2, "置くと", -0.2), fx="zoom", pulse=True),
    P(ring(360, "#ffd36b", "半径"), 1260, 310, L=2, o=w(2, "範囲", -0.1), fx="zoom", d=0.9)])

_rad = [("m", "前は半径を「特大」まで引き上げていたけど、1.0.0 では「大」までになるわ。", "前: 特大の輪 → 今: 大の輪"),
        ("m", "しかも、範囲内の小さなパッシブスキルの効果が 25% 減る、という欠点も付くの。", "「小さなパッシブの効果 25% 減る」の赤い行"),
        ("z", "範囲が狭くなって、効果も下がるのだ…。", "判子")]
S5_RAD = S("5-04-radius", "半径は<em>「大」</em>まで", _rad, lambda w: [
    P(tree(600), 160, 220, L=0, o=0.1, fx="fade"),
    ic(TLOST, 90, 415, 475, L=0, o=0.2, fx="zoom"),
    P(ring(560, "#9a8a6a", "前: 特大"), 180, 240, L=0, o=w(0, "特大", -0.2), fx="zoom"),
    P(ring(380, "#ffd36b", "今: 大"), 270, 330, L=0, o=w(0, "大」まで", -0.2), fx="zoom", pulse=True),
    big("半径 <b>特大 → 大</b>", 900, 260, 900, L=0, o=w(0, "1.0.0", -0.1), fx="right", se="plaque"),
    card("欠点も付く", [("範囲内の小さなパッシブスキルの効果 25% 減少", "r")], 900, 430, 960, L=1, o=w(1, "欠点", -0.6), fx="up"),
    stamp("範囲も効果も下がる", 1000, 680, 52, L=2, o=w(2, "下がる", -0.4), fx="zoom", d=0.45)])

_des = [("m", "次は古代の液化した絶望。付く MOD が、ジュエルの種類で変わるわ。", "古代の液化した絶望、ジュエル 2 種"),
        ("m", "エメラルドでは、アタックのクリティカルヒット率から、状態異常の大きさの増加に。サファイアでは、スペルのクリティカルヒット率から、スキル効果持続時間の増加になるの。",
         "エメラルド: アタックのクリ率 → 状態異常の大きさ、サファイア: スペルのクリ率 → スキル効果持続時間"),
        ("z", "クリティカルが、別の物に入れ替わったのだ！", "判子")]
S5_DES = S("5-05-despair", "古代の液化した絶望", _des, lambda w: [
    ic(DES, 190, 110, 230, L=0, o=w(0, "古代", -0.3), fx="spin", pulse=True),
    big("付く MOD が <b>ジュエルの種類で</b>変わる", 340, 270, 1500, L=0, o=w(0, "ジュエルの種類", -0.3), fx="right"),
    ic(EME, 130, 110, 440, L=1, o=w(1, "エメラルド", -0.3), fx="pop"),
    card("エメラルド", [dict(old=("アタックのクリティカルヒット率", "m"), new=("状態異常の大きさの増加", "g"), L=1, o=w(1, "状態異常", -0.3), lock=False, fr=True)],
         270, 430, 900, L=1, o=w(1, "エメラルド"), fx="left"),
    ic(SAP, 130, 110, 640, L=1, o=w(1, "サファイア", -0.3), fx="pop"),
    card("サファイア", [dict(old=("スペルのクリティカルヒット率", "m"), new=("スキル効果持続時間の増加", "g"), L=1, o=w(1, "スキル効果", -0.3), lock=False, fr=True)],
         270, 630, 900, L=1, o=w(1, "サファイア"), fx="left"),
    stamp("クリティカル → 別の物", 1220, 540, 48, L=2, o=w(2, "入れ替わった", -0.4), fx="zoom", d=0.45)])

_fear = [("m", "濃縮された液化した恐怖と、その古代版も変わるわ。前はジュエルによって、ウォークライスピードやアタック・スペルのクリティカルヒットダメージに分かれていたの。",
          "恐怖 2 種、前: ジュエルごとに分かれる"),
         ("m", "1.0.0 では、どのジュエルでもクリティカルヒットダメージになるわ。", "今: どのジュエルもクリティカルヒットダメージ"),
         ("z", "どのジュエルでも同じなのは、分かりやすいのだ。", "判子")]
_old_fear = ["ウォークライスピード", "アタックのクリティカルヒットダメージ", "スペルのクリティカルヒットダメージ"]
_old_key = ["ウォークライ", "アタック・", "スペルの"]
S5_FEAR = S("5-06-fear", "濃縮された液化した恐怖", _fear, lambda w: [
    ic(FEAR_N, 150, 110, 220, L=0, o=w(0, "濃縮", -0.3), fx="spin"),
    ic(FEAR_A, 150, 270, 220, L=0, o=w(0, "古代版", -0.3), fx="spin"),
    txt("濃縮された液化した恐怖<br><span style='font-size:36px;color:#b08d45'>と その古代版</span>", 450, 240, 44, "#ffd36b", L=0, o=w(0, "濃縮", 0.2), fx="right"),
    P(TG_OLD, 110, 410, L=0, o=w(0, "前は", -0.2), fx="pop", out_L=1),
    *[ic(j, 100, 110, 450 + i * 120, L=0, o=w(0, _old_key[i], -0.4), fx="pop") for i, j in enumerate([RUBY, EME, SAP])],
    *[txt(t, 250, 475 + i * 120, 40, L=0, o=w(0, _old_key[i], -0.2), fx="left", out_L=1) for i, t in enumerate(_old_fear)],
    P(TG_NEW, 110, 410, L=1, o=0.2, fx="zoom"),
    *[txt("クリティカルヒットダメージ", 250, 475 + i * 120, 40, "#ffd36b", L=1, o=w(1, "クリティカル", -0.3) + i * 0.2, fx="left") for i in range(3)],
    stamp("どれも同じ！", 1250, 600, 58, L=2, o=w(2, "同じ", -0.3), fx="zoom", d=0.45)])

_con = [("m", "最後は、古代の液化した軽蔑たち。「プレフィックスを 1 つ多く付けられる」「サフィックスを 1 つ多く付けられる」という MOD を付けるの。",
         "古代の液化した軽蔑、2 つの MOD"),
        ("m", "この MOD が、フラクチャー MOD 扱いになったわ。", "2 つの行に鍵、フラクチャー MOD"),
        ("z", "固定されて、消えなくなるのだ！", "判子"),
        ("m", "ほかのクラフトとどう組み合わさるかは、実装されたら色々試してみる予定よ。", "「実装されたら試す」")]
S5_CON = S("5-07-contempt", "古代の液化した軽蔑", _con, lambda w: [
    ic(CON, 190, 110, 230, L=0, o=w(0, "軽蔑", -0.3), fx="spin", pulse=True),
    txt("古代の液化した軽蔑たち", 330, 290, 50, "#ffd36b", L=0, o=w(0, "軽蔑", 0.1), fx="right"),
    card("タイムロストジュエル (レア)", [dict(old=("プレフィックスを 1 つ多く付けられる", "w"), new=("プレフィックスを 1 つ多く付けられる", "g"),
                                       L=1, o=w(1, "フラクチャー", -0.3), lock=True),
                                  dict(old=("サフィックスを 1 つ多く付けられる", "w"), new=("サフィックスを 1 つ多く付けられる", "g"),
                                       L=1, o=w(1, "フラクチャー", 0.1), lock=True)],
         110, 440, 1000, L=0, o=w(0, "プレフィックス", -0.4), fx="up"),
    plq("フラクチャー MOD 扱い", 1180, 470, 600, L=1, o=w(1, "扱い", -0.3), fx="right", se="plaque", pulse=True),
    stamp("消えない！", 1260, 600, 56, L=2, o=w(2, "消えなく", -0.3), fx="zoom", d=0.45, out_L=3),
    stamp("実装されたら試す！", 1150, 620, 52, L=3, o=w(3, "色々試して", -0.2), fx="zoom", d=0.45)])

SLIDES = [S5_DOOR, S5_WHAT, S5_MEL, S5_RAD, S5_DES, S5_FEAR, S5_CON]
