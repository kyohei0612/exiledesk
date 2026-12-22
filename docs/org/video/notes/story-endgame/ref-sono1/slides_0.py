"""章 0 導入 (script-ch0.md、12 行、12-22 本筋その 1)。題字 → アクトのおさらい (3 行) → こわれた世界・あらすじ → 先人。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, scene, slides_of

S = slides_of("0")
PURP = "#9a6ad0"
DORY = "act_4_doryani"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム 本筋その 1「先人の城塞」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 3, lambda w: [
    scene("divinity", dim=0.6),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("本筋その 1 ＝ 避難所〜テクロド", 340, 640, GOLD, size=44, L=2, o=w(2, "その 1", -0.3)),
    chip("ネタばらし注意", 1080, 640, RED, fg="#fff", size=44, L=2, o=w(2, "ネタばらし", -0.3))])

S0_RECAP = S("0-02-recap", "アクトのおさらい", 4, 6, lambda w: [
    face("act_1_hoodedone", "シン", "フードの神", 160, 230, w=240, h=150, color=BLUE, L=0, o=0.5),
    box("種子 → 魔獣 → 三度目の「大災害」", 460, 240, 1300, color=RED, size=48, sub="魔獣 ＝ 全ての魔術の源の怪物 (アクト 1〜5)", L=1, o=w(1, "種子", -0.3), se="plaque"),
    face(DORY, "ドリヤニ", "ヴァールの魔術師", 1520, 470, w=240, h=150, color=PURP, L=2, o=1.0),
    chip("ドリヤニと『武器』で立ち向かう → アクト 6 シンが魔獣をこわす", 160, 560, BLUE, size=36, L=2, o=w(2, "アクト 6", -0.3))])

S0_PLOT = S("0-04-plot", "一言で言うと", 7, 9, lambda w: [
    scene("gatesbeast", dim=0.72),
    box("こわれた世界は、まだ危ないまま", 160, 220, 1600, color=PURP, size=56, L=0, o=1.0, se="plaque"),
    box("マップを回りながら<br>魔獣より古い「先人」の秘密にたどり着くお話", 160, 470, 1600, color=GOLD, size=54, L=1, o=w(1, "一言", -0.3),
        fx="up", se="plaque")])

S0_PREC = S("0-05-prec", "先人", 10, 12, lambda w: [
    scene("shapermaps", dim=0.7),
    box("先人", 160, 220, 700, color=GREEN, size=72, sub="ヴァールより さらに昔の文明", L=0, o=1.0, se="plaque"),
    chip("ドリヤニにとってさえ古代", 960, 260, PURP, fg="#fff", size=42, L=0, o=w(0, "ドリヤニ", -0.3)),
    chip("アクト 1 からのお話とどうつながる？", 160, 560, PINK, size=46, L=1, o=w(1, "つながる", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP, S0_PLOT, S0_PREC]
