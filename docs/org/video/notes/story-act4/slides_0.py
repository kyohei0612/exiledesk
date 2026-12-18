"""章 0 導入 (script-ch0.md、12 行)。題字 → アクト 3 のおさらい (ドリヤニ → 部品 → カルイの島々) → あらすじ → 族長・オリアナ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, arrow, big, box, chip, face, scene, slides_of, who_box

S = slides_of("0")
PURP = "#9a6ad0"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#7fb2ff;margin-top:10px">アクト 4「ナーマカヌイ」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("act4sailing", dim=0.7),
    P(TITLE, 0, 220, 1920, L=0, o=0.1, fx="down", d=0.8, se="title")])

S0_RECAP = S("0-02-recap", "アクト 3 のおさらい", 3, 9, lambda w: [
    face("act_4_doryanihelmet", "ドリヤニ", "二千年前の魔術師<br>今の時代へ", 160, 220, h=320, color=PURP, L=0, o=1.0),
    arrow(575, 360, L=2, o=w(2, "部品", -0.4)),
    box("武器の部品", 700, 250, 420, color=GOLD, size=52, sub="魔獣をこわせる<br>かもしれない<br>古の武器", L=2, o=w(2, "部品", -0.3), se="plaque"),
    arrow(1145, 360, color=BLUE, L=4, o=w(4, "カルイ", -0.4)),
    box("カルイの島々", 1270, 250, 500, color=BLUE, size=52, sub="南の海<br>入り口は港町<br>キングスマーチ", L=4, o=w(4, "カルイ", -0.3))])

S0_PLOT = S("0-03-plot", "一言で言うと", 10, 11, lambda w: [
    scene("act4shrikeisland", dim=0.72),
    box("船で島をめぐって武器の部品を集め<br>鍛え直すお話", 260, 280, 1400, color=GOLD, size=64, L=0, o=1.0, fx="up", se="plaque")])

S0_MYST = S("0-04-myst", "", 12, 14, lambda w: [
    face("act_4_tavaki", "族長タヴァカイ", "島の部族の族長", 360, 220, h=340, color=RED, L=0, o=1.0, se="plaque"),
    who_box("伯爵夫人オリアナ", "アクト 1 から<br>追ってきた女", 1180, 220, h=340, color=PURP, L=1, o=w(1, "女の人", -0.3)),
    chip("その正体が分かる……！", 1150, 740, PINK, size=44, L=1, o=w(1, "正体", -0.2))])

SLIDES = [S0_TITLE, S0_RECAP, S0_PLOT, S0_MYST]
