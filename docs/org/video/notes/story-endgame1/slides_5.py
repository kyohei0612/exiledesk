"""章 5 先人の城塞と燃えるモノリス (script-ch5.md、14 行)。霊脈の中心 = 城塞 → 燃えるモノリス → アルヴァ「灰の時代」→ 碑文 → 中へ → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("5")
PURP = "#9a6ad0"
DORY, ALVA = "act_4_doryani", "png/alvaportrait.png"

CAST5 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP), (ALVA, "アルヴァ", "トレジャー<br>ハンター", GOLD)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "先人の城塞", "燃えるモノリス", RED))

S5_FORT = S("5-01-fort", "霊脈の中心", 2, 3, lambda w: [*cast_strip(CAST5),
    scene("castleloadingscreen"),
    quote("全ての霊脈は城塞に繋がっている", "ドリヤニ", 160, 220, 1000, size=44, L=0, o=1.0),
    box("城塞", 1240, 220, 540, color=GOLD, size=64, sub="先人の大きな砦", L=1, o=w(1, "城塞は", -0.3), se="plaque"),
    quote("私はあれが都市だったとも、ただの砦であったとも考えていない。<br>あれは何か巨大な規模のプロジェクトの心臓部だ", "ドリヤニ", 160, 470, 1600, size=38,
          L=1, o=w(1, "私はあれが", -0.4))])

S5_MONO = S("5-02-mono", "燃えるモノリス", 4, 6, lambda w: [
    scene("monolith"),
    box("燃えるモノリス", 160, 220, 860, color=RED, size=60, sub="空までとどく大きな炎の柱", L=0, o=1.0, se="plaque"),
    quote("もしあれが穢れた者共の<br>手に渡れば、何が起こるか…", "ドリヤニ", 1100, 220, 680, size=34, L=2, o=w(2, "もしあれが", -0.4)),
    quote("穢れならば解るが、今まで見たことのないものだ。<br>我の直感が、そこに到達すべき最初の者は貴様だと告げている", "ドリヤニ", 160, 480, 1600, size=38,
          L=1, o=w(1, "穢れならば", -0.4))])

S5_ASH = S("5-03-ash", "灰の時代", 7, 10, lambda w: [
    scene("townfire", dim=0.72),
    face("", "アルヴァ", "", 160, 220, w=300, h=220, file=ALVA, color=GOLD, L=0, o=1.0),
    quote("他にも見た者がいれば、私たちより先に辿り着こうとしているでしょう", "アルヴァ", 530, 220, 1250, size=34, L=0, o=w(0, "他にも", -0.4)),
    quote("灰の時代については色々なことが書かれているわ。<br>大地を焼いた炎、太陽を覆い隠した雲、『世界の冬』……", "アルヴァ", 530, 410, 1250, size=36,
          L=1, o=w(1, "灰の時代", -0.4)),
    box("灰の時代", 160, 680, 560, color=RED, size=52, L=1, o=w(1, "大地を焼いた", -0.3), se="plaque"),
    chip("大地を焼いた炎って……", 800, 690, PINK, size=42, L=2, o=0.3),
    chip("なぜかは、後半で分かる", 800, 790, GOLD, size=38, L=3, o=w(3, "後半", -0.3))])

S5_GATE = S("5-04-gate", "城塞の入口", 11, 13, lambda w: [
    scene("castleloadingscreen", dim=0.75),
    quote("私の中の遺物収集家があそこへ行って隅々まで探検したがっているわ！<br>でも別の部分ではとても恐ろしいと感じてる……", "アルヴァ", 160, 220, 1600, size=36,
          L=0, o=1.0),
    quote("いくつかの記号は象形文字のようで、門、焼死、そして重要な物を表しているようだ", "入口の石の柱", 160, 470, 1600, size=34, L=1, o=w(1, "いくつかの", -0.4)),
    quote("ふむ……この場のエネルギーは……膨大だ", "ドリヤニ", 160, 660, 820, size=34, L=2, o=w(2, "ふむ", -0.4)),
    chip("「今のところは……想定外を想定せよ！」", 1040, 690, RED, fg="#fff", size=36, L=2, o=w(2, "今のところ", -0.4))])

S5_SUM = S("5-05-sum", "", 14, 14, lambda w: [recap("霊脈の中心に、先人の城塞と燃えるモノリス<br>その炎は「灰の時代」とつながっているのかも", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_FORT, S5_MONO, S5_ASH, S5_GATE, S5_SUM]
