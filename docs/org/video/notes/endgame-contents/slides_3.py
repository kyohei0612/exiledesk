"""章 3 アビス (script-ch3.md、8 行、12-24 エンドゲームのコンテンツ全部ざっと)。言う事 = 穴と亀裂を閉じて骨を集め、魂の井戸でクーラマクの器と戦う。
扉 → アビス (穴と亀裂) → 閉じ方 (宝箱の絵) → 骨 (アイコン) と魂の井戸 → 北・南・東の亀裂 → ボス クーラマクの器 (絵) → お話をひと言。
背景は abyssalloadingscreen と wellofsouls。器の絵は縦長 563x900 なので fit="center/contain"。"""

from anim_kit import chest, ic
from kit import BLUE, GOLD, GREEN, PINK, RED, P, arrow, box, chdoor, chip, face, scene, slides_of

S = slides_of("3")
PURP = "#9a6ad0"
VESSEL = "video-endgame/bosses/eg_VesselKulemak.jpg"
BONES = ["jawbone", "rib", "collarbone", "collarbone_ancient"]

S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "アビス", "地の底へ続く穴", GREEN))

S3_ABYSS = S("3-01-abyss", "アビス", 2, 2, lambda w: [
    scene("abyssalloadingscreen", dim=0.6),
    box("地の底へ続く穴と、枝分かれした亀裂", 160, 240, 1300, color=GREEN, size=56, L=0, o=1.0, se="plaque"),
    chip("アクト 2 から出会う", 160, 480, GOLD, size=44, L=0, o=w(0, "アクト", -0.3)),
    chip("知っている人も多い", 700, 480, PINK, size=44, L=0, o=w(0, "知っている", -0.3))])

S3_CLOSE = S("3-02-close", "", 3, 3, lambda w: [
    scene("abyssalloadingscreen", dim=0.74),
    chip("亀裂の近くで敵を倒す", 160, 230, GOLD, size=42, L=0, o=1.0),
    arrow(720, 210, L=0, o=w(0, "亀裂が閉じて", -0.5)),
    chip("亀裂が閉じて", 860, 230, GREEN, size=42, L=0, o=w(0, "亀裂が閉じて", -0.3)),
    chip("最後に穴から化け物がたくさん", 160, 380, RED, fg="#fff", size=42, L=0, o=w(0, "最後に", -0.3)),
    chip("倒すと穴が閉じて", 160, 530, GREEN, size=42, L=0, o=w(0, "倒すと", -0.3)),
    P(chest(260), 1300, 420, L=0, o=w(0, "宝箱", -0.3)),
    chip("宝箱が出ることも", 760, 530, GOLD, size=42, L=0, o=w(0, "宝箱", -0.3))])

S3_BONES = S("3-03-bones", "骨", 4, 4, lambda w: [
    scene("wellofsouls", dim=0.72),
    *[ic(k, 150, 160 + i * 170, 220, L=0, o=1.0 + i * 0.12) for i, k in enumerate(BONES)],
    chip("レアの装備に使う", 900, 240, GOLD, size=42, L=0, o=w(0, "レアの", -0.3)),
    box("まだ眠っている特別なモッドが付く", 160, 430, 1100, color=PURP, size=48, L=0, o=w(0, "まだ眠って", -0.3)),
    box("魂の井戸", 160, 640, 520, color=GREEN, size=52, L=0, o=w(0, "魂の井戸", -0.3), se="plaque"),
    chip("目覚めさせる", 760, 680, GREEN, size=44, L=0, o=w(0, "目覚め", -0.3))])

DIRS = [("北", BLUE), ("南", RED), ("東", GOLD)]
S3_RIFTS = S("3-04-rifts", "北・南・東の亀裂", 5, 6, lambda w: [
    scene("abyssalloadingscreen", dim=0.76),
    chip("ボスはだれなのだ？", 160, 230, PINK, size=44, L=0, o=0.3),
    *[box(d, 160 + i * 300, 400, 240, color=c, size=72, L=1, o=max(0.3, w(1, d, -0.3))) for i, (d, c) in enumerate(DIRS)],
    arrow(1060, 430, L=1, o=w(1, "その先", -0.5)),
    box("その先のボスを倒していく", 1200, 400, 560, color=GREEN, size=44, L=1, o=w(1, "その先", -0.3))])

S3_BOSS = S("3-05-vessel", "クーラマクの器", 7, 7, lambda w: [
    scene("wellofsouls", dim=0.76),
    chip("クーラマクの招待状", 160, 260, GOLD, size=44, L=0, o=1.0),
    arrow(200, 380, sym="↓", L=0, o=w(0, "魂の井戸", -0.5)),
    chip("魂の井戸で戦える", 160, 520, GREEN, size=44, L=0, o=w(0, "魂の井戸", -0.3)),
    face("", "クーラマクの器", "", 860, 220, w=440, h=520, file=VESSEL, color=RED, fit="center/contain",
         L=0, o=w(0, "クーラマクの器", -0.3), se="plaque")])

S3_STORY = S("3-06-story", "お話をひと言", 8, 8, lambda w: [
    scene("wellofsouls", dim=0.8),
    face("", "器", "", 160, 220, w=320, h=380, file=VESSEL, color=RED, fit="center/contain", L=0, o=1.0),
    box("倒したのは本人じゃなく、入れ物の「器」", 540, 220, 1220, color=RED, size=46, L=0, o=w(0, "倒したのは", -0.3), se="plaque"),
    chip("本物のクーラマクのお話は、まだ続いている", 540, 440, PURP, fg="#fff", size=40, L=0, o=w(0, "本物の", -0.3))])

SLIDES = [S3_DOOR, S3_ABYSS, S3_CLOSE, S3_BONES, S3_RIFTS, S3_BOSS, S3_STORY]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"3-00-door": 0.3})
