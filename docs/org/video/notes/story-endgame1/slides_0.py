"""章 0 導入 (script-ch0.md、8 行、12-22 本筋 1 本・ざっと版)。題字 → おさらい (種子 → 魔獣 → 大災害・シン・ドリヤニ) → こわれた世界・あらすじ (テクロド)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, scene, slides_of, who_box

S = slides_of("0")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム 本筋「先人の遺産」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 3, lambda w: [
    scene("divinity", dim=0.6),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("クエスト「先人の遺産」を ざっと流れで", 220, 640, GOLD, size=44, L=1, o=w(1, "先人の遺産", -0.3)),
    chip("ネタばらし注意", 1260, 640, RED, fg="#fff", size=44, L=2, o=w(2, "ネタばらし", -0.3))])

S0_RECAP = S("0-02-recap", "アクトのおさらい", 4, 6, lambda w: [
    scene("gatesbeast", dim=0.75),
    chip("おさらい", 160, 220, GOLD, size=44, L=0, o=1.0, se="plaque"),
    box("種子 → 魔獣 → 三度目の「大災害」", 160, 330, 1600, color=RED, size=48, sub="魔獣 ＝ 全ての魔術の源の怪物 (アクト 1〜5)",
        L=1, o=w(1, "種子", -0.3)),
    face(DORY, "ドリヤニ", "ヴァールの魔術師", 160, 540, w=240, h=150, color=PURP, L=2, o=w(2, "ドリヤニ", -0.3)),
    face("act_1_hoodedone", "シン", "神様", 440, 540, w=240, h=150, color=BLUE, L=2, o=w(2, "シンは", -0.3)),
    chip("二千年前の魔術師と、古い『武器』で立ち向かう", 760, 560, BLUE, size=38, L=2, o=w(2, "武器", -0.3)),
    chip("アクト 6 シンが命と引きかえに魔獣をこわす", 760, 680, GOLD, size=38, L=2, o=w(2, "アクト 6", -0.3))])

S0_PLOT = S("0-03-plot", "一言で言うと", 7, 8, lambda w: [
    scene("crumblingcity", dim=0.72),
    box("こわれた世界は、まだ危ないまま", 160, 220, 1600, color=PURP, size=56, L=0, o=1.0, se="plaque"),
    who_box("テクロド", TEK, 160, 430, w=360, h=150, color=GREEN, L=1, o=w(1, "テクロド", -0.3)),
    box("魔獣よりもっと古い文明「先人」が残した物を<br>死霊の王テクロドと取り合うお話", 560, 400, 1220, color=GOLD, size=44, L=1, o=w(1, "一言", -0.3),
        fx="up", se="plaque"),
    chip("先人 ＝ 魔獣より古い文明", 560, 640, GREEN, size=42, L=1, o=w(1, "先人", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP, S0_PLOT]
