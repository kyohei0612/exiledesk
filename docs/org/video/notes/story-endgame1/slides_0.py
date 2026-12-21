"""章 0 導入 (script-ch0.md、19 行)。題字 → アクト 1〜6 のおさらい → 穢れは残る → あらすじ → 先人。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, scene, slides_of

S = slides_of("0")
PURP = "#9a6ad0"
DORY = "act_4_doryani"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム 前半「先人の城塞」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 3, lambda w: [
    scene("divinity", dim=0.6),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("前半 ＝ 避難所〜テクロド", 400, 640, GOLD, size=44, L=2, o=w(2, "前半", -0.3)),
    chip("ネタばらし注意", 1080, 640, RED, fg="#fff", size=44, L=2, o=w(2, "ネタばらし", -0.3))])

S0_RECAP1 = S("0-02-recap", "アクト 1〜6 のおさらい", 4, 8, lambda w: [
    chip("おさらい", 160, 220, GOLD, size=44, L=0, o=0.5, se="plaque"),
    face("act_1_hoodedone", "シン", "フードの神", 160, 330, w=340, h=260, color=BLUE, L=2, o=w(2, "フード", -0.3)),
    chip("アクト 1「種子」→ オリアナが持ち去る", 560, 330, GOLD, size=40, L=2, o=w(2, "種子", -0.3)),
    chip("アクト 2 フードの人 ＝ 神様シン", 560, 440, BLUE, size=40, L=3, o=w(3, "シンだ", -0.3)),
    box("魔獣", 560, 560, 1200, color=RED, size=56, sub="全ての魔術の源・願いを大きくゆがめる怪物", L=4, o=w(4, "魔獣", -0.3), se="plaque")])

S0_RECAP2 = S("0-03-recap2", "アクト 3〜6", 9, 13, lambda w: [
    scene("crumblingcity", dim=0.7),
    face(DORY, "ドリヤニ", "ヴァールの魔術師", 160, 220, w=340, h=260, color=PURP, L=0, o=1.0),
    chip("アクト 3 二千年前の都から連れてくる", 560, 220, GOLD, size=40, L=0, o=w(0, "連れて", -0.3)),
    chip("アクト 4『武器』を鍛え直す", 560, 330, GOLD, size=40, L=1, o=w(1, "武器", -0.3)),
    box("アクト 5 三度目の「大災害」", 560, 450, 1200, color=RED, size=52, sub="国や文明ごと世界がこわれる災い", L=2, o=w(2, "大災害", -0.3), se="plaque"),
    chip("アクト 6 シンは命と引きかえに魔獣をこわした", 560, 700, BLUE, size=40, L=3, o=w(3, "命と", -0.3))])

S0_PLOT = S("0-04-plot", "一言で言うと", 14, 16, lambda w: [
    scene("gatesbeast", dim=0.72),
    box("「穢れ」は残っている", 160, 220, 1600, color=PURP, size=56, sub="穢れ ＝ この世の決まりをみだす闇の力", L=0, o=1.0, se="plaque"),
    box("こわれた世界を浄めながら<br>魔獣より古い「先人」の秘密にたどり着くお話", 160, 470, 1600, color=GOLD, size=54, L=1, o=w(1, "一言", -0.3),
        fx="up", se="plaque")])

S0_PREC = S("0-05-prec", "先人", 17, 19, lambda w: [
    scene("shapermaps", dim=0.7),
    box("先人", 160, 220, 700, color=GREEN, size=72, sub="ヴァールより さらに昔の文明", L=0, o=1.0, se="plaque"),
    chip("ドリヤニにとってさえ古代", 960, 260, PURP, fg="#fff", size=42, L=0, o=w(0, "ドリヤニ", -0.3)),
    chip("アクト 1 からのお話とどうつながる？", 160, 560, PINK, size=46, L=1, o=w(1, "つながる", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP1, S0_RECAP2, S0_PLOT, S0_PREC]
