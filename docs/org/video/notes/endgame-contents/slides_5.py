"""章 5 ブリーチ (script-ch5.md、7 行、12-24 エンドゲームのコンテンツ全部ざっと)。言う事 = 裂け目で敵を倒してカタリストを集め、ブリーチロードの供物でゼシュトと戦う。
扉 → ブリーチ (別の世界とつながる裂け目) → 守護者の修道院とエイリス → カタリスト (アイコン) → ボス 一つの我ら、ゼシュト (絵) → お話をひと言。
背景は breachhub。ゼシュトの絵は横長 688x569 なので fit="center/contain"。エイリスは png/ailith.png。"""

from anim_kit import ic
from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, scene, slides_of

S = slides_of("5")
PURP, FLAME = "#9a6ad0", "#ff9a4a"
XESHT = "video-endgame/bosses/eg_Xesht.jpg"
AILITH = "png/ailith.png"
CATS = ["catalyst_life", "catalyst_fire", "catalyst_cold", "catalyst_lightning", "catalyst_attack", "catalyst_defences"]

S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "ブリーチ", "別の世界とつながる裂け目", FLAME))

S5_BREACH = S("5-01-breach", "ブリーチ", 2, 2, lambda w: [
    scene("breachhub", dim=0.62),
    box("別の世界とつながる裂け目", 160, 220, 1100, color=FLAME, size=56, L=0, o=1.0, se="plaque"),
    chip("開いている間に敵を倒すほど長く開いて", 160, 410, GOLD, size=42, L=0, o=w(0, "開いている", -0.3)),
    arrow(200, 530, sym="↓", L=0, o=w(0, "十分倒すと", -0.5)),
    chip("十分倒すと、真ん中から強い敵が出てくる", 160, 680, RED, fg="#fff", size=42, L=0, o=w(0, "十分倒すと", -0.3))])

S5_HUB = S("5-02-monastery", "守護者の修道院", 3, 3, lambda w: [
    scene("breachhub", dim=0.74),
    face("", "エイリス", "炎の守護者", 160, 220, w=420, h=380, file=AILITH, color=FLAME, L=0, o=w(0, "炎の守護者", -0.3), se="plaque"),
    chip("拠点は「守護者の修道院」", 680, 260, GOLD, size=44, L=0, o=1.0),
    chip("裂け目の奥へ進む", 680, 400, PURP, fg="#fff", size=44, L=0, o=w(0, "裂け目の奥", -0.3))])

S5_CAT = S("5-03-catalyst", "カタリスト", 4, 4, lambda w: [
    scene("breachhub", dim=0.76),
    *[ic(k, 140, 160 + i * 160, 230, L=0, o=1.0 + i * 0.1) for i, k in enumerate(CATS)],
    chip("指輪やアミュレット", 160, 440, BLUE, fg="#fff", size=44, L=0, o=w(0, "指輪や", -0.3)),
    box("ライフやマナなどのモッドを強くする品質を足す", 160, 580, 1500, color=GREEN, size=48, L=0, o=w(0, "ライフや", -0.3), se="plaque")])

S5_BOSS = S("5-04-xesht", "一つの我ら、ゼシュト", 5, 6, lambda w: [
    scene("breachhub", dim=0.8),
    chip("ボスはだれなのだ？", 160, 230, PINK, size=44, L=0, o=1.0),
    chip("「ブリーチストーン」で裂け目の都市へ", 160, 370, GOLD, size=40, L=1, o=w(1, "ブリーチストーン", -0.3)),
    chip("ボスを倒していく", 160, 490, RED, fg="#fff", size=40, L=1, o=w(1, "ボスを倒して", -0.3)),
    chip("最後は「ブリーチロードの供物」", 160, 610, FLAME, size=40, L=1, o=w(1, "ブリーチロード", -0.3)),
    face("", "一つの我ら、ゼシュト", "", 1120, 220, w=640, h=500, file=XESHT, color=RED, fit="center/contain",
         L=1, o=w(1, "一つの我ら", -0.3), se="plaque")])

S5_STORY = S("5-05-story", "お話をひと言", 7, 7, lambda w: [
    scene("breachhub", dim=0.8),
    face("", "ゼシュト", "", 160, 220, w=440, h=360, file=XESHT, color=RED, fit="center/contain", L=0, o=1.0),
    box("裂け目の王たちを一つにまとめようとして、失敗した姿", 680, 240, 1080, color=PURP, size=48, L=0, o=w(0, "裂け目の王", -0.3), se="plaque")])

SLIDES = [S5_DOOR, S5_BREACH, S5_HUB, S5_CAT, S5_BOSS, S5_STORY]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"5-00-door": 0.3})
