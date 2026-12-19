"""章 0 導入 (script-ch0.md、14 行)。題字 → アクト 5 のおさらい (オリアス → ルメリウス → 魔獣の解放) → 三度目の大災害 → あらすじ → シンの道。"""

from kit import BLUE, GOLD, PINK, RED, P, box, chip, face, quote, scene, slides_of

S = slides_of("0")
PURP = "#9a6ad0"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">アクト 6「魔獣の悪夢」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("gatesbeast", dim=0.6),
    P(TITLE, 0, 220, 1920, L=0, o=0.1, fx="down", d=0.8, se="title")])

S0_RECAP = S("0-02-recap", "アクト 5 のおさらい", 3, 6, lambda w: [
    box("島の都オリアスへ<br>イノセンスは神性をシンに", 160, 220, 760, color=GOLD, size=48, sub="黄昏の教団の本拠", L=0, o=1.0, se="plaque"),
    face("", "ルメリウス", "救世主<br>オリアナの息子", 1000, 220, w=340, h=220, file="video-act5/bosses/act5_Lumerius.jpg", color=RED,
         L=2, o=w(2, "ルメリウス", -0.3)),
    quote("魔獣を解放せよ！今すぐにだ！", "伯爵夫人オリアナ", 160, 650, 1600, size=50, L=3, o=w(3, "魔獣を解放", -0.4), se="plaque")])

S0_CATA = S("0-03-cata", "三度目の大災害", 7, 9, lambda w: [
    scene("crumblingcity", dim=0.6),
    chip("魔獣が世界に放たれた", 160, 220, RED, fg="#fff", size=44, L=0, o=1.0),
    box("三度目の「大災害」", 160, 340, 1600, color=RED, size=72, sub="魔獣の力で、国や文明ごと世界がこわれる災い", L=1, o=w(1, "大災害", -0.3), se="plaque"),
    chip("① 二千年前 ヴァールの文明", 160, 650, GOLD, size=40, L=2, o=w(2, "ヴァール", -0.3)),
    chip("② 前の作品の時代 永遠なる帝国", 1000, 650, GOLD, size=40, L=2, o=w(2, "永遠なる帝国", -0.3))])

S0_PLOT = S("0-04-plot", "一言で言うと", 10, 12, lambda w: [
    scene("cocoon", dim=0.72),
    box("魔獣が見せる「悪夢」から仲間を助け出し<br>オリアナと魔獣を倒すお話", 160, 240, 1600, color=GOLD, size=58, L=0, o=1.0, fx="up", se="plaque"),
    chip("悪夢 ＝ つかまえた人の夢をゆがめた物", 160, 600, RED, fg="#fff", size=44, L=2, o=w(2, "悪夢", -0.3)),
    chip("その中に閉じこめる", 160, 720, RED, fg="#fff", size=40, L=2, o=w(2, "閉じこめる", -0.3))])

S0_MYST = S("0-05-myst", "", 13, 14, lambda w: [
    face("act_1_hoodedone", "シン", "フードの神", 780, 200, h=340, color=BLUE, L=0, o=1.0, se="plaque"),
    chip("シンが最後に選ぶ道は……", 640, 760, PINK, size=44, L=0, o=w(0, "最後", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP, S0_CATA, S0_PLOT, S0_MYST]
