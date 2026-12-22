"""章 0 導入 (script-ch0.md、8 行、12-22 本筋 1 本・易しい版)。題字 → おさらい (シン・魔獣・ドリヤニ) → こわれた世界・あらすじ (切り札とテクロド)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, scene, slides_of, who_box

S = slides_of("0")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム 本筋のお話</div></div>')

S0_TITLE = S("0-01-title", "", 1, 3, lambda w: [
    scene("divinity", dim=0.6),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("むずかしい言葉は なるべく使わずに", 220, 640, GOLD, size=44, L=1, o=w(1, "むずかしい", -0.3)),
    chip("ネタばらし注意", 1260, 640, RED, fg="#fff", size=44, L=2, o=w(2, "ネタばらし", -0.3))])

S0_RECAP = S("0-02-recap", "アクトのおさらい", 4, 6, lambda w: [
    scene("gatesbeast", dim=0.75),
    chip("おさらい", 160, 220, GOLD, size=44, L=0, o=1.0, se="plaque"),
    face("act_1_hoodedone", "シン", "神様", 160, 330, w=240, h=150, color=BLUE, L=1, o=w(1, "シン", -0.3)),
    box("シンが生んだ怪物「魔獣」→ 世界中に大きな災害", 460, 330, 1320, color=RED, size=44, sub="アクト 1〜5", L=1, o=w(1, "魔獣", -0.3)),
    face(DORY, "ドリヤニ", "大昔の魔術師", 440, 530, w=240, h=150, color=PURP, L=2, o=w(2, "ドリヤニ", -0.3)),
    chip("ドリヤニと『武器』で戦う", 720, 550, BLUE, size=38, L=2, o=w(2, "武器", -0.3)),
    chip("アクト 6 シンが命と引きかえに魔獣をこわす", 720, 670, GOLD, size=38, L=2, o=w(2, "アクト 6", -0.3))])

S0_PLOT = S("0-03-plot", "一言で言うと", 7, 8, lambda w: [
    scene("crumblingcity", dim=0.72),
    box("こわれた世界は、まだ危ないまま", 160, 220, 1600, color=PURP, size=56, L=0, o=1.0, se="plaque"),
    who_box("テクロド", TEK, 160, 430, w=360, h=150, color=GREEN, L=1, o=w(1, "テクロド", -0.3)),
    box("大昔の人たちが残した「切り札」を<br>死霊の王テクロドと取り合うお話", 560, 430, 1220, color=GOLD, size=48, L=1, o=w(1, "一言", -0.3),
        fx="up", se="plaque")])

SLIDES = [S0_TITLE, S0_RECAP, S0_PLOT]
