"""章 0 導入 (script-ch0.md、14 行)。題字 → その 1 のおさらい (避難所・ウェイゲート・先人・城塞・テクロド) → あらすじ (四つの勅令)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, scene, slides_of, who_box

S = slides_of("0")
PURP = "#9a6ad0"
DORY = "act_4_doryani"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム 本筋その 2「第一の勅令」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("divinity", dim=0.6),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("その 2 ＝ 「先人の遺産」の最後まで", 220, 640, GOLD, size=44, L=1, o=w(1, "その 2", -0.3)),
    chip("ネタばらし注意", 1180, 640, RED, fg="#fff", size=44, L=1, o=w(1, "ネタばらし", -0.3))])

S0_RECAP = S("0-02-recap", "その 1 のおさらい", 3, 7, lambda w: [
    scene("ziggarautencampment", dim=0.75),
    chip("おさらい", 160, 220, GOLD, size=44, L=0, o=1.0, se="plaque"),
    face(DORY, "ドリヤニ", "ヴァールの魔術師", 160, 330, w=300, h=220, color=PURP, L=1, o=w(1, "ドリヤニ", -0.3)),
    box("ジッグラトの避難所", 520, 330, 1260, color=GOLD, size=48, L=1, o=w(1, "ジッグラトの避難所", -0.3)),
    chip("ウェイゲートで世界へ。マップを回る", 520, 470, GREEN, size=40, L=2, o=w(2, "ウェイゲート", -0.3)),
    chip("先人 ＝ ヴァールより昔の、誰も知らない文明", 520, 575, BLUE, size=40, L=3, o=w(3, "先人", -0.3)),
    box("霊脈の中心 → 先人の城塞と「燃えるモノリス」", 520, 680, 1260, color=RED, size=40, L=4, o=w(4, "燃える", -0.3))])

S0_TEK = S("0-03-teklod", "解き放ってしまった", 8, 10, lambda w: [
    scene("abyssalloadingscreen", dim=0.72),
    who_box("テクロド", "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード", 160, 300, w=380, h=140, color=GREEN, L=0, o=1.0),
    box("封じられていたリッチ・ロード<br>テクロドを解き放った", 580, 220, 1200, color=GREEN, size=48, L=0, o=w(0, "テクロド", -0.3), se="plaque"),
    chip("アビサル ＝ 先人と戦った死なない軍勢", 580, 480, RED, fg="#fff", size=40, L=1, o=w(1, "アビサル", -0.3)),
    chip("大変なことに……", 580, 600, PINK, size=44, L=2, o=0.2)])

S0_PLOT = S("0-04-plot", "一言で言うと", 11, 14, lambda w: [
    scene("monolith", dim=0.72),
    box("先人が残した四つの切り札「勅令」の正体が分かり<br>その一つ目をテクロドから守るお話", 160, 220, 1600, color=GOLD, size=52, L=0, o=1.0,
        fx="up", se="plaque"),
    chip("勅令って？", 160, 500, PINK, size=44, L=1, o=0.2),
    chip("アクト 1 からのお話とも大きくつながる", 160, 620, BLUE, size=44, L=2, o=w(2, "アクト 1", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP, S0_TEK, S0_PLOT]
