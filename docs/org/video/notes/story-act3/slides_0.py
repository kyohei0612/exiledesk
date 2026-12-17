"""章 0 導入 (script-ch0.md、12 行)。題字 → アクト 2 のおさらい (王 → オリアナ → シン) → あらすじ → 二千年前・大災害。"""

from kit import BLUE, GOLD, PINK, RED, P, arrow, big, box, chip, face, scene, slides_of, who_box

S = slides_of("0")
PURP = "#9a6ad0"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#5fd068;margin-top:10px">アクト 3「ウトザール」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("act3forestexpedition", dim=0.7),
    P(TITLE, 0, 220, 1920, L=0, o=0.1, fx="down", d=0.8, se="title")])

S0_RECAP = S("0-02-recap", "アクト 2 のおさらい", 3, 7, lambda w: [
    face("", "王ジャマンラ", "魔獣を育てていた<br>砂漠の王", 160, 220, h=320, color=RED, file="bosses/act2_Jamanra_Risen.jpg", L=0, o=1.0),
    arrow(575, 360, L=2, o=w(2, "オリアナ", -0.4)),
    who_box("伯爵夫人オリアナ", "魔獣を<br>また持ち去った", 700, 220, h=320, color=PURP, L=2, o=w(2, "オリアナ", -0.3)),
    arrow(1115, 360, color=BLUE, L=4, o=w(4, "シン", -0.4)),
    face("endgame_sinnohood", "シン", "フードをかぶった者の正体<br>魔獣の種子を作った神", 1240, 220, h=320, color=BLUE, L=4, o=w(4, "シン", -0.3))])

S0_PLOT = S("0-03-plot", "一言で言うと", 8, 9, lambda w: [
    box("沈んだ昔の都で、時をこえて<br>魔獣にくわしい人を連れてくる", 260, 280, 1400, color=GOLD, size=64, L=0, o=1.0, fx="up", se="plaque")])

S0_MYST = S("0-04-myst", "", 10, 12, lambda w: [
    big("<span style='color:#e0503a'>二千年前</span>の世界へ", 260, 280, 1400, size=100, L=0, o=w(0, "二千年前", -0.3), se="plaque"),
    chip("昔の国を滅ぼした「大災害」の正体にも……", 400, 580, PINK, size=48, L=1, o=w(1, "大災害", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP, S0_PLOT, S0_MYST]
