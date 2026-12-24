"""章 0 導入 (script-ch0.md、4 行、12-24 短い 1 本)。言う事 = 本筋の後の、残りのお話をまとめて話す。
題字 (今日で最後・本筋は前の動画) → 今日のお話の顔 (ドリヤニ・ジャド・ヒルダ + アビス・拠点) → ネタばらし注意。扉は無い。
絵は 13b106d68 の story-endgame3 (別の筋のざっと版) の slides_0.py の部品を使い回す。札の字は台詞の言葉だけ。"""

from kit import GOLD, GREEN, RED, P, box, chip, face, scene, slides_of, stamp

S = slides_of("0")
PURP = "#9a6ad0"
DORY, JADO, HILDA = "act_4_doryani", "png/poe2_interlude_djinnordermember.png", "png/poe2_interlude_hilda.png"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム「残りのお話」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("wellofsouls", dim=0.62),
    P(TITLE, 0, 160, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("今日で最後", 160, 590, RED, fg="#fff", size=48, L=0, o=w(0, "今日で最後", -0.3)),
    chip("本筋のお話は、もう一本の動画で", 160, 720, GOLD, size=44, L=1, o=w(1, "本筋", -0.3)),
    chip("残りのお話を、ひとつずつ短く", 1000, 720, GREEN, size=44, L=1, o=w(1, "残りのお話", -0.3))])

S0_CAST = S("0-02-cast", "残りのお話", 3, 3, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    face(DORY, "ドリヤニ", "お話が二つ", 160, 230, w=360, h=260, color=PURP, L=0, o=max(1.0, w(0, "ドリヤニ", -0.3))),
    face("", "ジャド", "なぞの結社の人", 590, 230, w=360, h=260, file=JADO, color=GOLD, L=0, o=max(1.0, w(0, "ジャド", -0.3))),
    face("", "ヒルダ", "狩人", 1020, 230, w=360, h=260, file=HILDA, color=GREEN, L=0, o=max(1.0, w(0, "ヒルダ", -0.3))),
    chip("地の底のアビス", 1450, 280, PURP, fg="#fff", size=44, L=0, o=max(1.0, w(0, "地の底", -0.3))),
    chip("拠点の人たち", 1450, 430, GOLD, size=44, L=0, o=max(1.0, w(0, "拠点", -0.3)))])

S0_SPOIL = S("0-03-spoil", "", 4, 4, lambda w: [
    scene("crumblingcity", dim=0.72),
    box("ネタばらしは最後まで", 160, 260, 1600, color=RED, size=64, sub="自分の目で見たい人は気をつけて", L=0, o=0.3, se="plaque"),
    stamp("ネタばらし", 800, 600, size=60, color=RED, L=0, o=w(0, "自分の目", -0.3))])

SLIDES = [S0_TITLE, S0_CAST, S0_SPOIL]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章 0 は扉が無い。
from fit import fit  # noqa: E402

fit(SLIDES, {})
