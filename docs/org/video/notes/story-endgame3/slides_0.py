"""章 0 導入 (script-ch0.md、12 行、12-23 約 12 分にふくらませ)。言う事 = 今日は本筋とは別の筋 (いつ進めてもいいお話) を五つ。
題字 → 本筋 ＝ 一本の道・今日 ＝ 枝 → 五つのお話の顔 → ドリヤニのおさらい (門 ＝ マップデバイス) → ネタばらし注意。"""

from kit import GOLD, GREEN, PINK, RED, P, box, chip, face, game, scene, slides_of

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

S0_BRANCH = S("0-02-branch", "本筋とは別の筋", 4, 6, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    chip("本筋とは、どうちがう？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("本筋 ＝ 順番どおりに進む 一本の道", 160, 340, 1300, color=GOLD, size=48, L=1, o=w(1, "本筋は", -0.3), se="plaque"),
    box("今日のお話 ＝ その横に生えた枝", 160, 520, 1300, color=GREEN, size=48, L=1, o=w(1, "今日", -0.3)),
    chip("ゲームで見た順と 動画の順がちがっても大丈夫", 160, 720, GOLD, size=40, L=2, o=w(2, "ゲーム", -0.3))])

S0_CAST = S("0-03-cast", "今日のお話", 7, 8, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    face(DORY, "ドリヤニ", "お話が二つ", 160, 230, w=360, h=260, color=PURP, L=0, o=max(1.0, w(0, "ドリヤニ", -0.3))),
    face("", "ジャド", "なぞの結社の人", 590, 230, w=360, h=260, file=JADO, color=GOLD, L=0, o=max(1.0, w(0, "ジャド", -0.3))),
    face("", "ヒルダ", "狩人", 1020, 230, w=360, h=260, file=HILDA, color=GREEN, L=0, o=max(1.0, w(0, "ヒルダ", -0.3))),
    face("", "彷徨う化け物", "地の底のお話", 1450, 230, w=360, h=260, file=LURK, color=GREEN, L=1, o=w(1, "地の底", -0.3))])

S0_DORY = S("0-04-dory", "ドリヤニのおさらい", 9, 10, lambda w: [
    scene("ziggarautencampment", dim=0.74),
    chip("ドリヤニって、だれ？", 160, 220, PINK, size=44, L=0, o=1.0),
    face(DORY, "ドリヤニ", "大昔から連れてきた魔術師", 160, 340, w=420, h=300, color=PURP, L=1, o=0.2, se="plaque"),
    box("ジッグラト ＝ 古い神殿", 660, 340, 1100, color=GOLD, size=48, L=1, o=w(1, "ジッグラト", -0.3)),
    game("世界へ出る門 ＝ マップデバイス", 660, 540, 1100, size=44, L=1, o=w(1, "世界へ", -0.3))])

S0_SPOIL = S("0-05-spoil", "", 11, 12, lambda w: [
    scene("crumblingcity", dim=0.72),
    box("ネタばらしは最後まで", 160, 260, 1600, color=RED, size=64, sub="自分の目で見たい人は気をつけて", L=0, o=0.6, se="plaque"),
    chip("じゃあ、始めよう！", 760, 560, GREEN, size=48, L=1, o=0.2)])

SLIDES = [S0_TITLE, S0_BRANCH, S0_CAST, S0_DORY, S0_SPOIL]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {})
