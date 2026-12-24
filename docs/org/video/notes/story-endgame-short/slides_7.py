"""章 7 まとめ・締め (script-ch7.md、12 行、12-24 短い 1 本)。片づいた物 → 残った物 → 感想 → おしまい → 宣伝。扉は無い。次回予告はしない。
形は別の筋のざっと版 (13b106d68 の story-endgame3/slides_6.py) の使い回し。"""

from kit import GOLD, GREEN, PINK, box, chip, face, row, scene, slides_of, who_box

S = slides_of("7")
PURP = "#9a6ad0"
DORY, JADO, HILDA = "act_4_doryani", "png/poe2_interlude_djinnordermember.png", "png/poe2_interlude_hilda.png"
LURK, DREAMER = "png/poe2_league_lurkingcreature.png", "league_chayula"
CAMP = "video-endgame/ziggarautencampment.jpg"

S7_DONE = S("7-01-done", "全体のまとめ", 1, 2, lambda w: [
    scene("wellofsouls", dim=0.8),
    face(DORY, "ドリヤニ", "", 160, 215, w=200, h=50, color=PURP, L=0, o=1.0),
    row("ドリヤニ", "世界を浄め", 225, PURP, x=420, w=1340, L=1, o=w(1, "ドリヤニと", -0.2)),
    face("", "ジャド", "", 160, 355, w=200, h=50, file=JADO, color=GOLD, L=0, o=1.0),
    row("ジャド", "道具を取り戻し", 365, GOLD, x=420, w=1340, L=1, o=w(1, "ジャドと", -0.2)),
    face("", "ヒルダ", "", 160, 495, w=200, h=50, file=HILDA, color=GREEN, L=0, o=1.0),
    row("ヒルダ", "獣を狩った", 505, GREEN, x=420, w=1340, L=1, o=w(1, "ヒルダと", -0.2)),
    face("", "拠点", "", 160, 635, w=200, h=50, file=CAMP, color=PINK, L=0, o=1.0),
    row("拠点の人たち", "お話も、一区切りついた", 645, PINK, x=420, w=1340, L=1, o=w(1, "拠点の", -0.2), se="plaque")])

S7_LEFT = S("7-02-left", "残っているのは", 3, 4, lambda w: [
    scene("wellofsouls", dim=0.78),
    face(DORY, "ドリヤニ", "", 160, 260, w=300, h=180, color=PURP, L=0, o=1.0, se="plaque"),
    chip("かかえる秘密", 160, 600, PURP, fg="#fff", size=40, L=1, o=w(1, "かかえる", -0.3)),
    who_box("クーラマク", "アビサルの王", 680, 260, w=300, h=180, color=GOLD, L=0, o=1.0),
    chip("井戸の下で目覚めつつある", 680, 600, GOLD, size=40, L=1, o=w(1, "目覚めつつ", -0.3)),
    face(DREAMER, "夢見人", "", 1300, 260, w=300, h=180, color=PURP, L=0, o=1.0),
    chip("夢見人のチャユラ", 1300, 600, PURP, fg="#fff", size=40, L=1, o=w(1, "チャユラ", -0.3))])

S7_TALK = S("7-03-talk", "ストーリーの感想", 5, 6, lambda w: [
    face("", "ジャド", "", 160, 220, w=240, h=120, file=JADO, color=GOLD, L=0, o=1.0),
    chip("ジャドのロアの話が、一番じんときた", 460, 250, GREEN, size=42, L=0, o=1.0, se="plaque"),
    face("", "井戸の化け物", "", 160, 440, w=260, h=120, file=LURK, color=GREEN, L=1, o=w(1, "テクロドと", -0.3)),
    chip("テクロドと井戸の化け物、同じアビサルなのに仲間じゃない", 480, 470, PURP, fg="#fff", size=38, fx="up", L=1, o=w(1, "同じアビサル", -0.3))])

S7_END = S("7-04-end", "", 7, 7, lambda w: [
    box("エンドゲームのストーリー解説は、これでおしまい", 260, 260, 1400, color=GOLD, size=54, L=0, o=0.3, se="plaque"),
    chip("アクト 1 から、ここまで見てくれてありがとう", 460, 480, PINK, size=44, L=0, o=w(0, "アクト 1", -0.3))])

S7_AD = S("7-05-ad", "", 8, 12, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="クラフトシミュレーター", L=0, o=0.3, se="plaque"),
    chip("装備づくりのクラフトを無料で試せる", 560, 500, GREEN, size=44, L=1, o=w(1, "無料で", -0.3)),
    chip("概要欄のリンクから", 740, 610, GREEN, size=44, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事も、いま準備中", 560, 720, PINK, size=44, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S7_DONE, S7_LEFT, S7_TALK, S7_END, S7_AD]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。この章に扉は無い。
from fit import fit  # noqa: E402

fit(SLIDES, {})
