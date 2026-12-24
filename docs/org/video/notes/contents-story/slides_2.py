"""章 2 ブリーチ — 守護者の修道院 (script-ch2.md、19 行)。言う事 = ゼシュトは倒したが、夢見人の正体はチャユラで、人を支配しようとしている。
エイリスと裂け目 → 修道院と夢見人 → 夢見人の復活 → ゼシュトの生まれ → ボス ゼシュト → 倒すと・どんでん返し → チャユラ → まとめ。
元 = story-endgame4/slides_1.py を縮めた (ゲームでは の札は外した)。キーのボス = ゼシュト (巣の大物 2 体は名前を出さない)。"""

from kit import GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, quote, recap, row, scene, slides_of, stamp

S = slides_of("2")
PURP, FLAME = "#9a6ad0", "#ff9a4a"
AILITH, DREAMER = "png/ailith.png", "league_chayula"
XESHT = "video-endgame/bosses/eg_Xesht.jpg"


def ailith(x: int, y: int, h: int, **kw) -> str:
    return face("", "エイリス", "", x, y, w=300, h=h, file=AILITH, color=FLAME, **kw)


def dreamer(x: int, y: int, h: int, name: str = "夢見人", desc: str = "", **kw) -> str:
    return face(DREAMER, name, desc, x, y, w=300, h=h, color=PURP, **kw)


S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "ブリーチ", "守護者の修道院", FLAME))

S2_AILITH = S("2-01-ailith", "エイリスと裂け目", 2, 3, lambda w: [
    scene("breachhub", dim=0.74),
    ailith(160, 220, 300, L=0, o=0.1, se="plaque"),
    quote("我が名はエイリス、炎の守護者の創立者だ", "エイリス", 520, 240, 1300, size=46, L=0, o=w(0, "我が名", -0.4)),
    chip("創立者 ＝ はじめに作った人", 520, 450, GOLD, size=40, L=0, o=w(0, "創立者 ＝", -0.3)),
    box("ブリーチ ＝ 別の世界とつながった裂け目", 520, 560, 1300, color=FLAME, size=44, L=1, o=w(1, "ブリーチ", -0.3)),
    chip("ハイヴボーン ＝ 別の世界の生き物", 520, 720, RED, fg="#fff", size=40, L=1, o=w(1, "ハイヴボーン", -0.3))])

S2_KEEP = S("2-02-keepers", "守護者の修道院", 4, 5, lambda w: [
    scene("breachhub", dim=0.76),
    quote("彼らは一つの精神に支配されて動いており……<br>私たちの破滅を意味する", "エイリス", 160, 220, 1400, size=44, L=0, o=0.1),
    box("守護者の修道院", 160, 500, 700, color=GOLD, size=52, sub="拠点", L=1, o=w(1, "拠点", -0.3), se="plaque"),
    dreamer(920, 470, 220, L=1, o=w(1, "夢見人", -0.3)),
    chip("お告げ ＝ 指図", 1260, 560, PURP, fg="#fff", size=40, L=1, o=w(1, "お告げ ＝", -0.3))])

S2_WAKE = S("2-03-wake", "夢見人が目を覚ます", 6, 8, lambda w: [
    scene("breachhub", dim=0.78),
    chip("何が起きる？", 160, 220, PINK, size=44, L=0, o=0.1),
    chip("敵の巣の大物を 二体倒す", 160, 330, RED, fg="#fff", size=40, L=1, o=w(1, "大物", -0.3)),
    chip("その肉を 夢見人に捧げる", 160, 440, GOLD, size=40, L=1, o=w(1, "捧げる", -0.3)),
    quote("私は……復活した", "夢見人", 900, 330, 700, size=46, L=1, o=w(1, "私は", -0.4)),
    quote("ゾフ、エシュ、トゥル、そしてウール・ネトル……<br>我々の融合は失敗した", "夢見人", 160, 540, 1400, size=40, L=2, o=w(2, "ゾフ", -0.4))])


def king(name: str, x: int, **kw) -> str:
    return chip(name, x, 420, PURP, fg="#fff", size=40, **kw)


S2_XESHT = S("2-04-xesht", "ゼシュトの生まれ", 9, 10, lambda w: [
    scene("breachhub", dim=0.8),
    box("融合 ＝ 体を一つにまとめること", 160, 220, 900, color=PURP, size=48, L=0, o=0.1, se="plaque"),
    chip("夢見人は まとまる前に逃げた", 1120, 250, GOLD, size=40, L=0, o=w(0, "逃げた", -0.3)),
    king("ゾフ", 160, L=1, o=0.2),
    king("エシュ", 360, L=1, o=0.3),
    king("トゥル", 600, L=1, o=0.4),
    king("ウール・ネトル", 840, L=1, o=0.5),
    arrow(1200, 400, size=80, L=1, o=w(1, "ゼシュトとなった", -0.6)),
    box("ゼシュト", 1320, 400, 400, color=RED, size=52, L=1, o=w(1, "ゼシュトとなった", -0.4)),
    quote("だが彼らは……ゼシュトとなった", "夢見人", 160, 590, 1000, size=46, L=1, o=w(1, "だが", -0.4)),
    chip("混ざって 一つの化け物に", 1240, 630, RED, fg="#fff", size=40, L=1, o=w(1, "混ざって", -0.3))])

S2_BOSS = S("2-05-boss", "ボス 一つの我ら、ゼシュト", 11, 13, lambda w: [
    scene("breachhub", dim=0.82),
    chip("ボスは、ゼシュト？", 160, 220, PINK, size=44, L=0, o=0.1),
    face("", "一つの我ら、ゼシュト", "ボス", 160, 310, w=560, h=330, file=XESHT, color=RED, fit="center/contain", L=1, o=0.2, se="plaque"),
    row("誰？", "四人の王が混ざった化け物<br>ハイヴボーンを動かす頭 (と読める)", 320, GOLD, x=780, w=1000, L=1, o=w(1, "キーのボス", -0.3)),
    row("なぜ戦う？", "ハイヴボーンの侵略を止める<br>歪んだ領域で エイリスと戦う", 540, RED, x=780, w=1000, L=2, o=0.2)])

S2_TWIST = S("2-06-twist", "どんでん返し", 14, 16, lambda w: [
    scene("breachhub", dim=0.82),
    row("倒すと", "「終わった！ゼシュトは……滅びた！」 夢見人が喜ぶ", 220, GREEN, x=160, w=1500, L=0, o=0.1),
    chip("めでたしめでたし？", 160, 340, PINK, size=44, L=1, o=0.1),
    stamp("どんでん返し", 1240, 395, size=56, color=RED, L=2, o=w(2, "どんでん", 0.0)),
    ailith(160, 480, 180, L=2, o=0.2),
    quote("夢見人は真実を話していない", "エイリス", 520, 570, 1200, size=48, L=2, o=w(2, "夢見人は真実", -0.4))])

S2_DREAM = S("2-07-dream", "チャユラの歪んだ夢", 17, 18, lambda w: [
    scene("breachhub", dim=0.82),
    quote("奴らが我々を喰らおうとする一方で、<br>彼は我々を支配しようとしている", "エイリス", 160, 220, 1300, size=44, L=0, o=0.1),
    chip("支配 ＝ 思いどおりに動かすこと", 160, 470, GOLD, size=40, L=0, o=w(0, "支配 ＝", -0.3)),
    quote("それが……チャユラの歪んだ夢なのだ", "エイリス", 160, 580, 1100, size=46, L=1, o=w(1, "それが", -0.4)),
    dreamer(1340, 490, 190, name="チャユラ", desc="夢見人の本当の名前", L=1, o=w(1, "チャユラは", -0.3), fx="fade")])

S2_SUM = S("2-08-sum", "", 19, 19, lambda w: [recap("ゼシュトは倒したが、夢見人の正体はチャユラ<br>人を支配しようとしている", L=0, o=0.3)])

SLIDES = [S2_DOOR, S2_AILITH, S2_KEEP, S2_WAKE, S2_XESHT, S2_BOSS, S2_TWIST, S2_DREAM, S2_SUM]

from fit import fit  # noqa: E402

fit(SLIDES, {"2-00-door": 0.2})
