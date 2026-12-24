"""章 11 城塞と二体のアービター (script-ch11.md、8 行、12-24 エンドゲームのコンテンツを全部ざっと。12-24 に試練の章が 10 に入り 11 へずれた)。
言う事 = 城塞のフラグメントで燃えるモノリスの灰のアービター、起源の塔の神性のアービター。
二体のアービター → 城塞 (アトラスの絵) → 灰のアービター (燃えるモノリス) → 神性のアービター (起源の塔) → 難易度 → 前の動画。
絵は本筋 (story-endgame1 の slides_3・slides_5) の使い回し。横長の神性のアービター (691x449) は fit="center/contain"。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, scene, slides_of

S = slides_of("11")
PURP, FLAME = "#9a6ad0", "#ff9a4a"
ASH = "video-endgame/bosses/eg_ArbiterAsh.jpg"  # 縦長 312x900
DIV = "video-endgame/bosses/eg_ArbiterDivinity.jpg"  # 横長 691x449
BUST = "video-endgame/bosses/eg_ArbiterDivinity_bust.png"  # 上半身 500x480

S11_DOOR = S("11-00-door", "", 1, 1, lambda w: chdoor("11", "二体のアービター", "", FLAME))

S11_TWO = S("11-01-two", "二体のアービター", 2, 2, lambda w: [
    scene("monolith", dim=0.78),
    face("", "", "", 160, 220, w=300, h=420, file=ASH, color=FLAME, fit="center/contain", L=0, o=1.0, se="plaque"),
    face("", "", "", 500, 220, w=420, h=420, file=BUST, color=GOLD, fit="center/contain", L=0, o=1.1),
    chip("本筋のピナクル", 1000, 260, RED, fg="#fff", size=46, L=0, o=max(1.0, w(0, "本筋の", -0.3))),
    chip("前の動画で話したお話の", 1000, 400, PURP, fg="#fff", size=42, L=0, o=w(0, "前の動画", -0.3)),
    chip("遊び方の方", 1000, 520, GREEN, size=46, L=0, o=w(0, "遊び方", -0.3))])

S11_CITADEL = S("11-02-citadel", "城塞", 3, 3, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    chip("レイクラストの三つの街", 160, 230, GOLD, size=46, L=0, o=1.0),
    *[box("城塞", 160 + i * 380, 360, 320, color=BLUE, size=56, L=0, o=max(1.0, w(0, "城塞", -0.3)) + i * 0.15, se="plaque" if i == 0 else None)
      for i in range(3)],
    chip("強力なマップボスを倒すと", 160, 580, RED, fg="#fff", size=44, L=0, o=w(0, "強力な", -0.3)),
    arrow(780, 565, L=0, o=w(0, "近くの", -0.5)),
    chip("近くの城塞が見えることがある", 940, 580, GREEN, size=44, L=0, o=w(0, "近くの", -0.3))])

S11_ASH = S("11-03-ash", "ボス 灰のアービター", 4, 4, lambda w: [
    scene("monolith", dim=0.8),
    face("", "灰のアービター", "", 160, 220, w=360, h=440, file=ASH, color=FLAME, fit="center/contain", L=0, o=max(1.0, w(0, "灰の", -0.3)), se="plaque"),
    chip("城塞のボスを倒して", 620, 240, BLUE, fg="#fff", size=44, L=0, o=1.0),
    chip("「危機のフラグメント」を三つ集める", 620, 360, GOLD, size=44, L=0, o=max(1.0, w(0, "危機の", -0.3))),
    arrow(660, 500, sym="↓", size=80, L=0, o=w(0, "燃える", -0.5)),
    box("燃えるモノリス", 620, 620, 560, color=FLAME, size=52, L=0, o=w(0, "燃える", -0.3))])

S11_DIV = S("11-04-divinity", "ボス 神性のアービター", 5, 6, lambda w: [
    scene("divinity", dim=0.8),
    box("起源の塔", 160, 230, 440, color=GOLD, size=56, L=0, o=1.0),
    chip("塔の奥の二体の番人から鍵を集めて", 160, 420, BLUE, fg="#fff", size=40, L=0, o=max(1.0, w(0, "番人", -0.3))),
    chip("てっぺん", 160, 560, GREEN, size=44, L=0, o=w(0, "てっぺん", -0.3)),
    face("", "神性のアービター", "", 900, 220, w=860, h=440, file=DIV, color=GOLD, fit="center/contain", L=0, o=w(0, "神性の", -0.3), se="plaque")])

S11_DIFF = S("11-05-difficulty", "ピナクルのボスは「難易度」", 7, 7, lambda w: [
    scene("divinity", dim=0.84),
    box("難易度 ↑", 160, 240, 480, color=RED, size=60, L=0, o=1.0, se="plaque"),
    chip("もっと強くなる", 720, 250, RED, fg="#fff", size=46, L=0, o=max(1.0, w(0, "もっと", -0.3))),
    chip("新しい技", 720, 400, GOLD, size=46, L=0, o=w(0, "新しい技", -0.3)),
    chip("限定の品", 1080, 400, GOLD, size=46, L=0, o=w(0, "限定の", -0.3))])

S11_PREV = S("11-06-prev", "前の動画", 8, 8, lambda w: [
    scene("monolith", dim=0.84),
    face("", "", "", 160, 220, w=300, h=420, file=ASH, color=FLAME, fit="center/contain", L=0, o=1.0),
    face("", "", "", 500, 220, w=420, h=420, file=BUST, color=GOLD, fit="center/contain", L=0, o=1.1),
    box("お話は前の動画で<br>詳しく話している", 1000, 240, 760, color=PINK, size=50, L=0, o=1.0, se="plaque"),
    chip("気になったら見てね", 1080, 560, GREEN, size=46, L=0, o=w(0, "気になったら", -0.3))])

SLIDES = [S11_DOOR, S11_TWO, S11_CITADEL, S11_ASH, S11_DIV, S11_DIFF, S11_PREV]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"11-00-door": 0.3})
