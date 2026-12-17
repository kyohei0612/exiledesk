"""章 1 南のジャングルと、沈んだ都 (script-ch1.md、25 行)。なぜジャングル → ヴァール → 大災害 → ウトザール → 野営地の 4 人 → 装置のうわさ → 水を抜く → まとめ。"""

from kit import BLUE, GOLD, GREEN, RED, arrow, box, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("1")
PURP = "#9a6ad0"
ALVA = "png/alvaportrait.png"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "南のジャングルと、沈んだ都", "ヴァールの知識を求めて", GREEN))

S1_WHY = S("1-01-why", "なぜジャングルへ？", 2, 3, lambda w: [
    face("act_1_hoodedone", "シン", "フードをかぶった者", 160, 220, w=340, h=340, color=BLUE, L=0, o=1.0),
    quote("我らの唯一の希望は<br>何世紀にも渡って魔獣を研究してきた<br>ヴァール人の知識を求めることだけだ", "フードをかぶった者 (シン)", 580, 230, 1200, size=44,
          L=1, o=w(1, "ヴァール人", -0.6)),
    chip("砂漠で、魔獣の足あとを見失った", 580, 660, RED, fg="#fff", size=42, L=0, o=0.4)])

S1_VAAL = S("1-02-vaal", "ヴァールとは", 4, 8, lambda w: [
    scene("atziriloadingscreen"),
    box("ヴァール", 160, 220, 760, color=RED, size=64, sub="大昔、この大陸でいちばん大きかった国<br>何千年も続いた", L=0, o=1.0, se="plaque"),
    chip("学問・技術はすごい。でも、人を生贄に", 160, 520, RED, fg="#fff", size=40, L=2, o=w(2, "生贄", -0.3)),
    box("最後の女王アッツィリ", 160, 640, 760, color=GOLD, size=48, sub="永遠の命を求めた", L=3, o=w(3, "アッツィリ", -0.3)),
    face("act_4_doryanihelmet", "ドリヤニ", "女王の次にえらい<br>魔術師", 1240, 220, h=340, color=PURP, L=4, o=w(4, "ドリヤニ", -0.3))])

S1_CATA = S("1-03-cata", "大災害", 9, 13, lambda w: [
    box("大災害", 160, 240, 760, color=RED, size=64, sub="二千年ほど前<br>ひと晩でヴァールが滅んだ", L=1, o=w(1, "大災害", -0.3), se="plaque"),
    chip("ヴァールは、今……？", 160, 760, GOLD, size=40, L=0, o=1.0),
    arrow(940, 300, L=2, o=w(2, "起こした", -0.3)),
    box("起こしたのは<br>昔の魔獣", 1080, 240, 700, color=PURP, size=56, L=2, o=w(2, "昔の魔獣", -0.3)),
    chip("ヴァールの知識 ＝ 魔獣を止める手がかり", 330, 620, GREEN, size=46, L=4, o=w(4, "手がかり", -0.4))])

S1_UTZ = S("1-04-utzaal", "沈んだ都ウトザール", 14, 15, lambda w: [
    scene("act3forestexpedition"),
    box("湖に沈んだ都「ウトザール」", 260, 260, 1400, color=GREEN, size=64, sub="宝がほとんど盗まれずに残る、最後のヴァールの街", L=0, o=1.0, se="plaque")])

S1_CAMP = S("1-05-camp", "ジッグラトの野営地", 16, 20, lambda w: [
    scene("ziggarautencampment"),
    face("", "アルヴァ", "陽気な宝探し<br>ヴァールの文字が読める", 160, 220, w=380, h=300, color=GOLD, file=ALVA, L=1, o=w(1, "アルヴァ", -0.3)),
    face("act_3_oswald", "オズワルド", "補給係<br>「世界一不運な男」", 600, 220, w=380, h=300, color=BLUE, L=2, o=w(2, "オズワルド", -0.3)),
    face("act_3_servi", "セルヴィ", "土地の案内人<br>毒と薬にくわしい", 1040, 220, w=380, h=300, color=GREEN, L=4, o=w(4, "セルヴィ", -0.3)),
    face("act_3_apus", "エイプス", "セルヴィの孫", 1480, 220, w=300, h=300, color=GREEN, L=4, o=w(4, "エイプス", -0.3)),
    chip("ジッグラト ＝ 階段みたいな神殿。その上に野営地", 330, 740, GOLD, size=40, L=0, o=1.0)])

S1_DEVICE = S("1-06-device", "ヴァールの装置", 21, 23, lambda w: [
    face("", "アルヴァ", "", 160, 220, w=340, h=340, color=GOLD, file=ALVA, L=0, o=1.0),
    quote("私たちが立っているジッグラトには<br>ヴァール人たちを救うための装置があると<br>噂されていたわ", "アルヴァ", 580, 230, 1200, size=44, L=0, o=0.6),
    box("最後の手段", 580, 580, 600, color=PURP, size=52, sub="ドリヤニが作らせた<br>女王にもひみつ", L=1, o=w(1, "最後の手段", -0.4), se="plaque")])

S1_DRAIN = S("1-07-drain", "湖の水を抜く", 24, 24, lambda w: [
    box("ジッグラトの中は、水の底", 260, 240, 1400, color=BLUE, size=60, L=0, o=0.2),
    arrow(910, 430, sym="↓", L=0, o=w(0, "だから", -0.3)),
    box("湖の水を抜く方法を探す", 260, 580, 1400, color=GREEN, size=60, L=0, o=w(0, "抜く", -0.4), se="plaque")])

S1_SUM = S("1-08-sum", "", 25, 25, lambda w: [recap("ヒントは、沈んだ都のヴァールの装置<br>まずは、湖の水を抜く", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_WHY, S1_VAAL, S1_CATA, S1_UTZ, S1_CAMP, S1_DEVICE, S1_DRAIN, S1_SUM]
