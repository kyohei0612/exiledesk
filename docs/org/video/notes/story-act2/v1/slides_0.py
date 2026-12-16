"""章 0 導入 (script-ch0.md、10 行)。題字 → アクト 1 のおさらい (伯爵 → オリアナ → フードをかぶった者) → 一言のあらすじ → 謎。"""

from kit import (
         BLUE,
         GOLD,
         PINK,
         RED,
         P,
         arrow,
         big,
         box,
         chip,
         face,
         scene,
         slides_of,
         who_box,
)

S = slides_of("0")
PURP = "#9a6ad0"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#e0a03a;margin-top:10px">アクト 2「ヴァスティリ」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("caravanlandscape", dim=0.7),
    P(TITLE, 0, 220, 1920, L=0, o=0.1, fx="down", d=0.8, se="title")])

S0_RECAP = S("0-02-recap", "アクト 1 のおさらい", 3, 6, lambda w: [
    scene("baronandbeast"),
    face("act_1_ironcount", "ジオノール伯爵", "危ない「種子」を<br>奪った", 160, 220, h=320, color=RED, L=0, o=1.0),
    arrow(575, 360, L=1, o=w(1, "魔獣", -0.3)),
    who_box("伯爵夫人オリアナ", "魔獣を<br>持ち去った", 700, 220, h=320, color=PURP, L=1, o=w(1, "オリアナ", -0.3)),
    chip("東の砂漠へ！", 760, 760, GOLD, size=46, L=2, o=w(2, "東の砂漠", -0.3)),
    arrow(1115, 360, color=BLUE, L=3, o=w(3, "一緒に", -0.3)),
    face("act_1_hoodedone", "フードをかぶった者", "アクト 1 で助けた<br>謎の男", 1240, 220, h=320, color=BLUE, L=3, o=w(3, "フード", -0.3))])

S0_PLOT = S("0-03-plot", "一言で言うと", 7, 8, lambda w: [
    box("砂漠の民と力を合わせて<br>魔獣を育てる「王」を倒す", 260, 280, 1400, color=GOLD, size=64, L=0, o=w(0, "砂漠", -0.3), fx="up", se="plaque")])

S0_MYST = S("0-04-myst", "", 9, 10, lambda w: [
    big("一度死んだはずの<span style='color:#e0503a'>王</span>", 260, 280, 1400, size=100, L=0, o=w(0, "一度", -0.3), se="plaque"),
    chip("フードをかぶった者の正体も……", 560, 580, PINK, size=48, L=0, o=w(0, "正体", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP, S0_PLOT, S0_MYST]
