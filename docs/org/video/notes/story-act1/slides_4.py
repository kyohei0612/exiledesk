"""章 4 フードをかぶった者と種子 (script-ch4.md、11 行)。目覚め・種子・穢れ・病の原因・罠。"""

from kit import BLUE, GOLD, GREEN, RED, arrow, box, chdoor, chip, face, slides_of, stamp

S = slides_of("4")
PURP = "#9a6ad0"

S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "フードをかぶった者", "影が目を覚ます", "#7fb2ff"))

S4_HOOD = S("4-01-hood", "フードをかぶった者", 2, 4, lambda w: [
    face("hoodedone", "フードをかぶった者", "木に縛られていた謎の男<br>青く光る目", 240, 240, w=420, h=360, color=BLUE, L=0, o=1.0),
    chip("見た目は、ちょっと怪しい…", 900, 360, "#8a7a66", fg="#fff", size=46, L=1, o=0.1),
    chip("でも、病の正体を知っている", 900, 520, GREEN, size=46, L=2, o=w(2, "正体", -0.3))])

S4_SEED = S("4-02-seed", "種子と穢れ", 5, 6, lambda w: [
    box("種子", 220, 260, 640, color=RED, size=70, sub="隠して守っていた物<br>伯爵に奪われた", L=0, o=w(0, "種子", -0.3), se="plaque"),
    box("穢れ", 1060, 260, 640, color=PURP, size=70, sub="この世の決まりを狂わせる<br>闇の力", L=1, o=w(1, "穢れという", -0.3)),
    chip("種子 = 穢れのかたまり", 700, 640, GOLD, size=48, L=1, o=w(1, "かたまり", -0.3))])

S4_CAUSE = S("4-03-cause", "病の原因", 7, 11, lambda w: [
    box("種子が根を張る", 180, 270, 600, color=RED, size=54, L=0, o=w(0, "根を張る", -0.3)),
    arrow(820, 280, L=0, o=w(0, "歪んで", -0.4)),
    box("生き物が歪む<br>心が病む", 980, 250, 740, color=PURP, size=54, L=0, o=w(0, "歪んで", -0.2)),
    chip("= オガムの病", 760, 500, RED, fg="#fff", size=52, L=0, o=w(0, "原因", -0.2)),
    stamp("何年もかけた罠", 700, 650, 64, color=GOLD, L=2, o=w(2, "罠", -0.3))])

SLIDES = [S4_DOOR, S4_HOOD, S4_SEED, S4_CAUSE]
