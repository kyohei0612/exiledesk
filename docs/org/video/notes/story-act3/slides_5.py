"""章 5 コペク神殿と、時の門 (script-ch5.md、25 行)。燃える太陽 → ボス ケツーリ → アルヴァの血 → 時の門 → シンとセルヴィ → シンのつぶやき → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, big, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, stamp

S = slides_of("5")
ALVA = "png/alvaportrait.png"

S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "コペク神殿と、時の門", "ヴァールの装置の正体", GOLD))

S5_HOT = S("5-01-sun", "神殿の中", 2, 3, lambda w: [
    box("神殿の中に、燃える大きな太陽", 260, 250, 1400, color=GOLD, size=60, L=0, o=1.0, se="plaque"),
    chip("大災害の時から閉じこめられた、ヴァールの人たち", 430, 560, RED, fg="#fff", size=42, L=1, o=w(1, "ヴァール", -0.3))])

S5_B = S("5-02-ketzuli", "ボス 太陽の大祭司、ケツーリ", 4, 10, lambda w: boss(
    "video-act3/bosses/act3_Ketzuli.jpg", "太陽の大祭司、<br>ケツーリ",
    "太陽の神コペクに仕える<br>いちばんえらい神官", "神の復活を待つ人たちが<br>襲いかかってくる", "神殿の奥へ<br>「コペク様は……復活する……」",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S5_BLOOD = S("5-03-blood", "ヴァールの血", 11, 14, lambda w: [
    face("", "アルヴァ", "", 160, 220, w=340, h=340, color=GOLD, file=ALVA, L=0, o=1.0),
    quote("これは『血の捧げもの』ではなくて<br>『ヴァールの血を引くもの』だわ...", "アルヴァ", 580, 220, 1200, size=42, L=0, o=w(0, "ヴァールの血", -0.5)),
    quote("ヴァールの遠い祖先がいることを話すのには<br>いいタイミングかしら？！", "アルヴァ", 580, 470, 1200, size=42, L=1, o=0.3),
    stamp("ヴァールの子孫！", 1260, 750, 44, color=PINK, L=2, o=w(2, "子孫", -0.3))])

S5_GATE = S("5-04-gate", "時の門", 15, 18, lambda w: [
    scene("ziggarautencampment"),
    chip("着いた先は、野営地！", 740, 230, GOLD, size=40, L=0, o=1.0),
    chip("ヴァールの装置の正体", 700, 320, GOLD, size=46, L=1, o=w(1, "正体", -0.3)),
    big("時の門", 260, 450, 1400, size=110, L=1, o=w(1, "時の門", -0.3), se="plaque"),
    chip("門の向こう ＝ 二千年前の、生きているヴァール人", 400, 650, BLUE, size=44, L=1, o=w(1, "向こう", -0.3)),
    chip("動かすには、今の側にヴァールの血を引く人", 430, 760, RED, fg="#fff", size=40, L=3, o=0.3)])

S5_REACT = S("5-05-react", "門を前にして", 19, 20, lambda w: [
    face("act_1_hoodedone", "シン", "", 160, 240, w=300, h=220, color=BLUE, L=0, o=1.0),
    quote("ヴァール最高の頭脳から<br>直接話を聞くことができる", "フードをかぶった者 (シン)", 160, 590, 760, size=38, L=0, o=0.5),
    face("act_3_servi", "セルヴィ", "", 1000, 240, w=300, h=220, color=GREEN, L=1, o=0.2),
    quote("死んだものは<br>死んだままにしておくべきさ", "セルヴィ", 1000, 590, 760, size=38, L=1, o=0.5)])

S5_SIN = S("5-06-sin", "シンのつぶやき", 21, 24, lambda w: [
    face("endgame_sinnohood", "シン", "", 160, 220, w=340, h=340, color=BLUE, L=0, o=1.0),
    quote("神として若い頃を過ごしたこの場所が<br>古びて忘れ去られてしまったのを見るのは<br>奇妙な気分だ", "フードをかぶった者 (シン)", 580, 230, 1200, size=44, L=1, o=0.3),
    stamp("ヴァールの滅び ＝ 自分のせい？", 640, 650, 48, color=PINK, L=3, o=w(3, "自分のせい", -0.3))])

S5_SUM = S("5-07-sum", "", 25, 25, lambda w: [recap("ヴァールの装置は、二千年前とつながる時の門<br>アルヴァの血で、ついに動き出した", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_HOT, S5_B, S5_BLOOD, S5_GATE, S5_REACT, S5_SIN, S5_SUM]
