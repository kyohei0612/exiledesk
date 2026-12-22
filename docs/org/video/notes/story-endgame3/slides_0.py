"""章 0 導入 (script-ch0.md、9 行)。題字 → 本筋とは別の筋 → 今日の五つ → 三人 (ゲームでは順番は自由) → ネタばらし注意。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, game, scene, slides_of

S = slides_of("0")
PURP = "#9a6ad0"
DORY, JADO, HILDA = "act_4_doryani", "png/poe2_interlude_djinnordermember.png", "png/poe2_interlude_hilda.png"
LURK = "png/poe2_league_lurkingcreature.png"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム 後編「本筋とは別の筋」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("wellofsouls", dim=0.62),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("前編 ＝ 本筋「先人の遺産」〜 神性のアービター", 430, 660, GOLD, size=40, L=1, o=w(1, "前編", -0.3))])

S0_OTHER = S("0-02-other", "今日のお話", 3, 4, lambda w: [
    scene("atlasloadingscreen", dim=0.72),
    box("本筋とは別の筋", 160, 220, 1600, color=PURP, size=72, sub="マップを回りながら、いつ進めてもいいお話たち", L=0, o=w(0, "本筋とは別", -0.3),
        se="plaque"),
    chip("本筋のほかにも、お話がある？", 160, 560, PINK, size=44, L=1, o=0.2)])

S0_INDEX = S("0-03-index", "今日の五つ", 5, 5, lambda w: [
    scene("wellofsouls", dim=0.74),
    face(DORY, "ドリヤニ", "", 160, 620, w=200, h=120, color=PURP, L=0, o=w(0, "ドリヤニの科学", -0.3), fx="fade"),
    face("", "ジャド", "", 400, 620, w=200, h=120, file=JADO, color=GOLD, L=0, o=w(0, "ジャドの", -0.3), fx="fade"),
    face("", "ヒルダ", "", 640, 620, w=200, h=120, file=HILDA, color=GREEN, L=0, o=w(0, "ヒルダの", -0.3), fx="fade"),
    face("", "彷徨う化け物", "", 880, 620, w=260, h=120, file=LURK, color=BLUE, L=0, o=w(0, "アビスの筋", -0.3), fx="fade"),
    chip("① ドリヤニの科学", 160, 240, PURP, fg="#fff", size=44, L=0, o=w(0, "ドリヤニの科学", -0.3)),
    chip("② ドリヤニの謎", 160, 370, PURP, fg="#fff", size=44, L=0, o=w(0, "ドリヤニの謎", -0.3)),
    chip("③ ジャドの諜報術", 160, 500, GOLD, size=44, L=0, o=w(0, "ジャドの", -0.3)),
    chip("④ ヒルダの狩り", 960, 240, GREEN, size=44, L=0, o=w(0, "ヒルダの", -0.3)),
    chip("⑤ アクトから続くアビスの筋", 960, 370, BLUE, size=44, L=0, o=w(0, "アビスの筋", -0.3))])

S0_CAST = S("0-04-cast", "マップで出会う三人", 6, 7, lambda w: [
    face(DORY, "ドリヤニ", "ヴァールの魔術師", 160, 220, w=420, h=230, color=PURP, L=0, o=max(1.0, w(0, "ドリヤニ", -0.3))),
    face("", "ジャド", "ジンの結社の者", 750, 220, w=420, h=230, file=JADO, color=GOLD, L=0, o=w(0, "ジャド", -0.3)),
    face("", "ヒルダ", "獣を狩る狩人", 1340, 220, w=420, h=230, file=HILDA, color=GREEN, L=0, o=w(0, "ヒルダ", -0.3)),
    game("本筋の順番とは関係なく進められる<br>ゲームで見た順と、この動画の順がちがっても大丈夫", 160, 610, 1600, size=38, L=1, o=w(1, "本筋", -0.3),
         se="plaque")])

S0_SPOIL = S("0-05-spoil", "", 8, 9, lambda w: [
    scene("crumblingcity", dim=0.72),
    box("ネタばらしは最後まで", 160, 260, 1600, color=RED, size=64, sub="自分の目で見たい人は気をつけて", L=0, o=0.6, se="plaque"),
    chip("じゃあ、始めよう！", 760, 560, GREEN, size=48, L=1, o=0.2)])

SLIDES = [S0_TITLE, S0_OTHER, S0_INDEX, S0_CAST, S0_SPOIL]
