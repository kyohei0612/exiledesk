"""章 1 残骸で目を覚ます (script-ch1.md、15 行)。残骸 → シンの第一声 → 魔獣は魔術の源 → シンのあやまち → 願望を反映 → まとめ。"""

from kit import cast_strip, BLUE, GOLD, PINK, RED, box, chdoor, chip, face, quote, recap, scene, slides_of, stamp

S = slides_of("1")
PURP = "#9a6ad0"

CAST1 = [('act_1_hoodedone', 'シン', 'フードの神<br>種子を作った', BLUE)]
S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "残骸で目を覚ます", "大災害のあと", BLUE))

S1_WAKE = S("1-01-wake", "拠点の町「残骸」", 2, 5, lambda w: [*cast_strip(CAST1),
    scene("crumblingcity"),
    box("拠点の町「残骸」", 160, 220, 700, color=GOLD, size=56, sub="見知らぬ荒れ地", L=0, o=1.0, se="plaque"),
    quote("大災害の震源地<br>世界そのものが、魔獣の姿のように歪んでしまった", "シン", 960, 220, 820, size=34, L=3, o=w(3, "震源地", -0.4)),
    quote("大災害が来てしまった……オリアナが我ら皆の破滅を招いてしまったのだ", "シン", 160, 450, 1600, size=40, L=1, o=w(1, "大災害が来て", -0.4)),
    quote("魔獣の穢れが陸を、空を、海を侵している。<br>だが生きている限りは……希望はある", "シン (穢れ ＝ 魔獣の闇の力)", 400, 650, 1100, size=36, L=2, o=w(2, "魔獣の穢れ", -0.4))])

S1_SRC = S("1-02-src", "魔獣とは", 6, 8, lambda w: [
    box("魔獣とは？", 160, 220, 600, color=RED, size=60, L=0, o=1.0, se="plaque"),
    quote("魔獣は全ての魔術の源だ。<br>其方が使っているその魔石の力の源なのだ", "シン", 160, 420, 1600, size=46, L=1, o=w(1, "全ての魔術", -0.4)),
    chip("魔石 ＝ 力を使うための石", 160, 680, GOLD, size=44, L=2, o=w(2, "魔石は", -0.3)),
    chip("主人公の魔法も、もとは魔獣から", 900, 680, PINK, size=44, L=2, o=w(2, "もとは", -0.3))])

S1_SIN = S("1-03-sin", "シンのあやまち", 9, 11, lambda w: [
    face("act_1_hoodedone", "シン", "", 160, 220, w=300, h=180, color=BLUE, L=0, o=1.0),
    chip("シンのあやまち", 540, 240, RED, fg="#fff", size=48, L=0, o=w(0, "あやまち", -0.3)),
    quote("私は魔獣が人類を新たな高みへと届かせてくれると期待した。<br>今思えば、それは傲慢だったのだろう", "シン", 540, 360, 1240, size=36, L=1, o=w(1, "新たな高み", -0.4)),
    quote("魔獣はその主の願望を反映しているだけなのだ", "シン", 160, 640, 1600, size=50, L=2, o=w(2, "願望を反映", -0.4), se="plaque")])

S1_KEY = S("1-04-key", "アクト 6 のカギ", 12, 14, lambda w: [
    box("魔獣 ＝ 使う人の願いを映して<br>大きくゆがめる", 160, 240, 1600, color=GOLD, size=60, L=0, o=1.0, fx="up", se="plaque"),
    stamp("アクト 6 のカギ", 1240, 560, L=1, o=w(1, "カギ", -0.3)),
    chip("種子を作ったのはシン (アクト 2 で明かされた)", 400, 720, BLUE, size=40, L=2, o=w(2, "種子", -0.3))])

S1_SUM = S("1-05-sum", "", 15, 15, lambda w: [recap("大災害のあと、主人公とシンだけが残骸に<br>魔獣は使う人の願いを映してゆがめる力", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_WAKE, S1_SRC, S1_SIN, S1_KEY, S1_SUM]
