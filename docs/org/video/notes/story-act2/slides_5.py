"""章 5 死者の街と、巨大な戦車 (script-ch5.md、33 行)。角笛 → デシャール → ボス トール・ガル → ドレッドノート → オリアナ → ボス アボミネーションのジャマンラ → アサラの約束 → まとめ。"""

from kit import GOLD, GREEN, PINK, RED, arrow, box, boss, chdoor, chip, quote, recap, scene, slides_of, who_box, xmark

S = slides_of("5")
SAND = "#d8a048"
PURP = "#9a6ad0"

S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "死者の街と、巨大な戦車", "王を追いかける", RED))

S5_HORN = S("5-01-horn", "角笛を吹く", 2, 2, lambda w: [
    box("ヴァスティリの角笛", 160, 280, 700, color=GOLD, size=56, sub="吹くのは主人公", L=0, o=1.0, se="plaque"),
    arrow(900, 320, L=0, o=w(0, "吹くと", -0.2)),
    box("魔法の砂嵐", 1060, 280, 700, color=RED, size=56, L=0, o=w(0, "砂嵐", -0.4)),
    xmark(1310, 230, 220, L=0, o=w(0, "晴れる", -0.2), ok="砂嵐の札に打つ ✕")])

S5_DESHAR = S("5-02-deshar", "死者の街デシャール", 3, 5, lambda w: [
    scene("desharcityofdead"),
    box("デシャール", 460, 240, 1000, color=SAND, size=64, sub="マラケスの死者の街<br>亡くなった人を、高い塔の上で空へ返す", L=0, o=1.0, se="plaque"),
    chip("王は、眠る人たちを魔獣に", 580, 640, RED, fg="#fff", size=48, L=2, o=w(2, "魔獣", -0.3))])

S5_B1 = S("5-03-torgul", "ボス 冒涜者トール・ガル", 6, 14, lambda w: boss(
    "bosses/act2_TorGul.jpg", "冒涜者トール・ガル",
    "王が死者の骨を集めて<br>作り出した化け物", "王は戦わずに逃げた。<br>その足止め役", "王を追いかけられる",
    ((2, 0.3), (5, 0.3), (7, 0.3))))

S5_DREAD = S("5-04-dread", "ドレッドノート", 15, 18, lambda w: [
    scene("act2dreadnaught"),
    box("ドレッドノート", 160, 240, 1000, color=RED, size=64, sub="町のように大きな、戦いのためのキャラバン", L=0, o=1.0, se="plaque"),
    box("元は、暮らしのための車", 1220, 240, 560, color=SAND, size=40, sub="王の狂気で<br>憎しみだけの兵器に", L=1, o=0.3),
    who_box("王", "", 160, 500, w=300, h=200, color=RED, L=3, o=w(3, "王", -0.3)),
    who_box("オリアナ", "", 520, 500, w=300, h=200, color=PURP, L=3, o=w(3, "オリアナ", -0.3)),
    who_box("檻の魔獣", "", 880, 500, w=300, h=200, color=GOLD, L=3, o=w(3, "魔獣", -0.3))])

S5_ORIANA = S("5-05-oriana", "伯爵夫人オリアナ", 19, 21, lambda w: [
    who_box("オリアナ", "伯爵夫人", 160, 230, w=380, h=320, color=PURP, L=0, o=1.0),
    quote("また貴様か！フードの者に支配された愚か者め。<br>奴が何なのかわかっているのか？", "伯爵夫人オリアナ", 620, 260, 1140, size=44, L=0, o=w(0, "フードの者", -0.3)),
    chip("オリアナは、正体を知っている？", 760, 560, PINK, size=46, L=1, o=w(1, "正体", -0.3)),
    chip("オリアナと魔獣は、また逃げる", 760, 680, RED, fg="#fff", size=46, L=2, o=w(2, "逃げて", -0.3))])

S5_B2 = S("5-06-abom", "最後のボス アボミネーションのジャマンラ", 22, 30, lambda w: boss(
    "bosses/act2_Jamanra_Abom.png", "アボミネーションのジャマンラ",
    "オリアナの「約束の力」で<br>化け物になった王", "ファリドゥンの仕返し。<br>オリアナと魔獣を逃がす", "アサラがとどめ。<br>「我は真の戦士として死ぬ」",
    ((2, 0.3), (4, 0.3), (7, 0.3))))

S5_VOW = S("5-07-vow", "アサラの約束", 31, 32, lambda w: [
    quote("穢れに侵されていない全ての女、男、そして子供は<br>我らの……同胞として受け入れる！", "セケマのアサラ", 210, 280, 1500, size=48, L=0, o=1.0),
    chip("置いていかれた人たちも、仲間に", 560, 620, GREEN, size=50, L=1, o=0.2, se="plaque")])

S5_SUM = S("5-08-sum", "", 33, 33, lambda w: [recap("王ジャマンラは倒したけど<br>オリアナと魔獣には、また逃げられた", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_HORN, S5_DESHAR, S5_B1, S5_DREAD, S5_ORIANA, S5_B2, S5_VOW, S5_SUM]
