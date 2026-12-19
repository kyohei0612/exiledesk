"""章 0 導入 (script-ch0.md、14 行)。題字 → アクト 4 のおさらい (武器 → オリアナ → オリアスへ) → あらすじ → 救世主・兄弟の話。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, arrow, box, chip, face, scene, slides_of, who_box

S = slides_of("0")
PURP = "#9a6ad0"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#7fb2ff;margin-top:10px">アクト 5「オリアス」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("divinity", dim=0.6),
    P(TITLE, 0, 220, 1920, L=0, o=0.1, fx="down", d=0.8, se="title")])

S0_RECAP = S("0-02-recap", "アクト 4 のおさらい", 3, 6, lambda w: [
    box("武器の部品を集め<br>一本の槍に", 160, 240, 640, color=GOLD, size=52, sub="カルイの島々をめぐった", L=0, o=1.0, se="plaque"),
    arrow(840, 330, L=2, o=w(2, "オリアナ", -0.4)),
    who_box("伯爵夫人オリアナ", "黄昏の教団の<br>頭の一人", 1000, 220, w=400, h=300, color=PURP, L=2, o=w(2, "オリアナ", -0.3)),
    chip("黄昏の教団 ＝ アクト 1 から名前だけ出ていた集まり", 160, 700, PURP, fg="#fff", size=40, L=3, o=0.3)])

S0_ORIATH = S("0-03-oriath", "魔獣のいる都", 7, 9, lambda w: [
    scene("worldpanelmapact5", dim=0.55),
    box("オリアス", 160, 220, 760, color=BLUE, size=72, sub="海の向こうの島の都", L=0, o=1.0, se="plaque"),
    chip("アクト 4 の仲間と船で", 160, 560, GREEN, size=44, L=1, o=w(1, "仲間", -0.3)),
    box("神様イノセンスの都", 1000, 220, 760, color=GOLD, size=52, sub="シン (アクト 1 のフードの神) の兄<br>二十年前にほろびた", L=2, o=w(2, "イノセンス", -0.3))])

S0_PLOT = S("0-04-plot", "一言で言うと", 10, 12, lambda w: [
    scene("act5town", dim=0.72),
    box("ほろびた都にしのびこんで教団の計画をあばき<br>救世主と戦うお話", 160, 240, 1600, color=GOLD, size=58, L=0, o=1.0, fx="up", se="plaque"),
    chip("救世主 ＝ 教団が育てる完璧な指導者", 160, 600, RED, fg="#fff", size=44, L=2, o=0.2),
    chip("魔獣の力で世界を作り変える役", 160, 720, RED, fg="#fff", size=40, L=2, o=w(2, "魔獣", -0.3))])

S0_MYST = S("0-05-myst", "", 13, 14, lambda w: [
    face("act_1_hoodedone", "シン", "フードの神", 360, 220, h=340, color=BLUE, L=0, o=0.3, se="plaque"),
    who_box("お兄さん", "神様イノセンス", 1180, 220, h=340, color=GOLD, L=0, o=w(0, "お兄さん", -0.3)),
    chip("教団がシンを憎む理由も分かる", 560, 740, PINK, size=44, L=0, o=w(0, "憎む", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP, S0_ORIATH, S0_PLOT, S0_MYST]
