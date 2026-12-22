"""章 0 導入 (script-ch0.md、6 行、12-22 易しい版)。題字 → 五つのお話の顔 → ネタばらし注意。"""

from kit import GOLD, GREEN, RED, P, box, chip, face, scene, slides_of

S = slides_of("0")
PURP = "#9a6ad0"
DORY, JADO, HILDA = "act_4_doryani", "png/poe2_interlude_djinnordermember.png", "png/poe2_interlude_hilda.png"
LURK = "png/poe2_league_lurkingcreature.png"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム「本筋とは別の筋」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 3, lambda w: [
    scene("wellofsouls", dim=0.62),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("そのほかのお話を五つ", 160, 620, GOLD, size=44, L=1, o=w(1, "五つ", -0.3)),
    chip("マップを回りながら、いつ進めてもいい", 160, 730, GREEN, size=44, L=2, o=w(2, "マップ", -0.3))])

S0_CAST = S("0-02-cast", "今日のお話", 4, 4, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    face(DORY, "ドリヤニ", "お話が二つ", 160, 230, w=360, h=260, color=PURP, L=0, o=max(1.0, w(0, "ドリヤニ", -0.3))),
    face("", "ジャド", "なぞの結社の人", 590, 230, w=360, h=260, file=JADO, color=GOLD, L=0, o=w(0, "ジャド", -0.3)),
    face("", "ヒルダ", "狩人", 1020, 230, w=360, h=260, file=HILDA, color=GREEN, L=0, o=w(0, "ヒルダ", -0.3)),
    face("", "彷徨う化け物", "地の底のお話", 1450, 230, w=360, h=260, file=LURK, color=GREEN, L=0, o=w(0, "地の底", -0.3))])

S0_SPOIL = S("0-03-spoil", "", 5, 6, lambda w: [
    scene("crumblingcity", dim=0.72),
    box("ネタばらしは最後まで", 160, 260, 1600, color=RED, size=64, sub="自分の目で見たい人は気をつけて", L=0, o=0.6, se="plaque"),
    chip("じゃあ、始めよう！", 760, 560, GREEN, size=48, L=1, o=0.2)])

SLIDES = [S0_TITLE, S0_CAST, S0_SPOIL]
