"""章 5 館の秘密 (script-ch5.md、15 行)。処刑人とレイティス・真夜中の荷・伯爵夫人オリアナ・黄昏の教団。
処刑人の絵は poe2wiki.net の切り抜き (bosses/The_Executioner.jpg、説明欄に出どころ)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, scene, slides_of, stamp, who_box

S = slides_of("5")
PURP = "#9a6ad0"

S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "館の秘密", "処刑人とレイティス", "#e0503a"))

S5_LEITIS = S("5-01-leitis", "処刑人とレイティス", 2, 3, lambda w: [
    face("", "処刑人", "最初に主人公を<br>吊るそうとした男", 240, 220, h=330, file="bosses/The_Executioner.jpg", color=RED, L=0, o=1.0),
    face("leitis", "レイティス", "館で暮らしていた<br>貴族の女の人", 1200, 220, h=330, color=PINK, L=0, o=w(0, "レイティス", -0.3)),
    arrow(760, 400, L=0, o=w(0, "レイティス", -0.5)),
    chip("館の中で起きた事を話してくれる", 560, 770, GOLD, size=40, L=1, o=w(1, "館の中", -0.3))])

S5_NIGHT = S("5-02-night", "真夜中に運ばれた物", 4, 7, lambda w: [
    scene("village"),
    box("真夜中に運ばれた物", 560, 230, 800, color=RED, size=60, sub="生きていて、餌が要る", L=0, o=1.0, se="plaque"),
    chip("小さなことで罪人に", 160, 540, GOLD, size=44, L=2, o=w(2, "罪人", -0.3)),
    arrow(640, 510, size=80, L=2, o=w(2, "掘らせた", -0.5)),
    chip("館の地下を掘らせる", 780, 540, GOLD, size=44, L=2, o=w(2, "掘らせた", -0.3)),
    arrow(1250, 510, size=80, L=2, o=w(2, "怪物", -0.5)),
    chip("怪物の餌に", 1390, 540, RED, fg="#fff", size=44, L=2, o=w(2, "怪物", -0.3)),
    chip("最初の命令の謎が、つながった", 560, 700, GREEN, size=46, L=3, o=w(3, "そういう", -0.3))])

S5_ORIANA = S("5-03-oriana", "伯爵夫人オリアナ", 8, 11, lambda w: [
    who_box("伯爵夫人オリアナ", "砂漠の国<br>ヴァスティリから来た", 200, 220, w=420, h=320, color=PURP, L=0, o=1.0),
    box("自分の血に<br>帝国の血が混じっている？", 780, 240, 940, color=RED, size=52, sub="伯爵の悩み", L=1, o=w(1, "自分の血", -0.3)),
    box("「力をあげる」と約束", 780, 560, 940, color=PINK, size=52, L=3, o=w(3, "約束", -0.3), se="plaque")])

S5_CULT = S("5-04-cult", "黄昏の教団", 12, 15, lambda w: [
    box("黄昏の教団", 560, 230, 800, color=PURP, size=64, sub="伯爵の隠された日記に出てくる名前", L=0, o=1.0, se="plaque"),
    chip("教団の命令", 280, 540, PURP, fg="#fff", size=44, L=1, o=w(1, "命令", -0.3)),
    arrow(600, 510, size=80, L=1, o=w(1, "命令", 0.0)),
    chip("伯爵が縛った", 740, 540, GOLD, size=44, L=1, o=w(1, "命令", 0.2)),
    arrow(1100, 510, size=80, L=1, o=w(1, "命令", 0.4)),
    chip("フードをかぶった者", 1240, 540, BLUE, size=44, L=1, o=w(1, "命令", 0.6)),
    stamp("まだ謎", 820, 690, 60, color=PURP, L=3, o=w(3, "何者", -0.3))])

SLIDES = [S5_DOOR, S5_LEITIS, S5_NIGHT, S5_ORIANA, S5_CULT]
