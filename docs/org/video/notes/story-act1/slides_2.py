"""章 2 野営地の仲間 (script-ch2.md、14 行)。サミュエルと病・クリアフェル・3 人・伯爵の命令。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, scene, slides_of, who_box

S = slides_of("2")

S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "野営地の仲間", "クリアフェルの 3 人", "#7fb2ff"))

S2_SICK = S("2-01-sick", "オガムの病", 2, 4, lambda w: [
    face("samueltheapprentice", "サミュエル", "川岸で倒れていた男", 200, 230, L=0, o=1.0),
    box("オガムの病", 760, 290, 960, color=RED, size=64, sub="死んだ人が起き上がる<br>人も動物も歪んでしまう", L=2, o=w(2, "オガムの病", -0.3), se="plaque")])

S2_CAMP = S("2-02-camp", "クリアフェルの野営地", 5, 7, lambda w: [
    scene("act1town"),
    box("クリアフェル", 200, 280, 760, color=BLUE, size=60, sub="伯爵から逃げた村人の隠れ家", L=0, o=1.0),
    who_box("ブラノック", "病で化け物になった粉屋", 1260, 230, w=400, h=300, color=RED, L=1, o=w(1, "ブラノック", -0.3)),
    chip("主人公を助けてくれる 3 人", 300, 620, GOLD, size=48, L=2, o=w(2, "3 人", -0.2))])

S2_THREE = S("2-03-three", "主人公を助ける 3 人", 8, 11, lambda w: [
    face("rendly", "レンリー", "村の鍛冶屋<br>野営地のまとめ役", 230, 245, L=0, o=1.3, fx="up"),
    face("una", "ウーナ", "歌い手<br>森の精霊にくわしい", 780, 245, color=PINK, L=1, o=w(1, "ウーナ", -0.3)),
    face("finn", "フィン", "部族のない商人<br>居場所を探している", 1330, 245, color=GREEN, L=2, o=w(2, "フィン", -0.3))])

S2_ORDER = S("2-04-order", "伯爵の命令 (掲示板)", 12, 14, lambda w: [
    quote("体の丈夫な男は、穴を掘りに館へ来い", "掲示板の布告 (短くした物)", 260, 250, 1400, L=0, o=1.0),
    quote("死体も館へ持ち帰れ", "兵への命令 (短くした物)", 260, 470, 1400, L=0, o=w(0, "死体も", -0.3)),
    chip("なぜ？ → 後でつながる", 700, 720, GOLD, size=48, L=2, o=w(2, "後で", -0.2))])

SLIDES = [S2_DOOR, S2_SICK, S2_CAMP, S2_THREE, S2_ORDER]
