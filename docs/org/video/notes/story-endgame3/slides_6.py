"""章 6 後編のまとめ・残った謎・感想 (script-ch6.md、19 行)。まとめの表 ①〜⑤ → 残った謎 ①〜④ → 楽しみに → 感想 → 話しかけてみよう → 宣伝。次回予告はしない。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chip, face, row, scene, slides_of

S = slides_of("6")
PURP = "#9a6ad0"
DORY, JADO, HILDA = "act_4_doryani", "png/poe2_interlude_djinnordermember.png", "png/poe2_interlude_hilda.png"
SIN, LURK = "act_1_hoodedone", "png/poe2_league_lurkingcreature.png"

S6_SUM = S("6-01-sum", "後編のまとめ", 1, 6, lambda w: [
    scene("wellofsouls", dim=0.8),
    chip("本筋とは別の筋", 160, 215, GOLD, size=42, L=0, o=1.0, se="plaque"),
    row("ドリヤニの科学", "コラプトネクサスで穢れの源を倒して浄める", 320, PURP, x=160, w=1600, L=1, o=0.3),
    row("ドリヤニの謎", "ウェイゲートを作らせた支援者と、大災害を止めた代償の「奴」", 420, PURP, x=160, w=1600, L=2, o=0.3),
    row("ジャドの諜報術", "二十年前に盗まれたアーティファクトを取り戻す", 520, GOLD, x=160, w=1600, L=3, o=0.3),
    row("ヒルダの狩り", "強くなった偉大なる獣を四匹狩る", 620, GREEN, x=160, w=1600, L=4, o=0.3),
    row("アビス", "アクトから続く、魂の井戸とクーラマクの筋", 720, BLUE, x=160, w=1600, L=5, o=0.3)])

S6_MYST = S("6-02-myst", "残った謎", 7, 10, lambda w: [
    scene("gatesbeast", dim=0.8),
    chip("まだ分かっていないことも多い？", 160, 420, PINK, size=44, L=0, o=1.0, out_L=1),
    box("残った謎は四つ", 160, 220, 700, color=PURP, size=52, L=1, o=w(1, "四つ", -0.3), se="plaque"),
    face(DORY, "ドリヤニ", "", 1000, 215, w=180, h=90, color=PURP, L=2, o=w(2, "一つ目", -0.3)),
    face("", "ジャド", "", 1200, 215, w=180, h=90, file=JADO, color=GOLD, L=2, o=w(2, "二つ目", -0.3)),
    face(SIN, "シン", "", 1400, 215, w=180, h=90, color=BLUE, L=3, o=w(3, "三つ目", -0.3)),
    chip("① ドリヤニの支援者と「奴」の正体", 160, 420, GOLD, size=40, L=2, o=w(2, "一つ目", -0.3)),
    chip("② ジンの結社を裏切った「仲間の一人」はだれ？", 160, 520, RED, fg="#fff", size=40, L=2, o=w(2, "二つ目", -0.3)),
    chip("③ フードをかぶった者が盗んだ「クーラマクの火花」とは？", 160, 620, BLUE, size=40, L=3, o=w(3, "三つ目", -0.3)),
    chip("④ 井戸の下のクーラマク本人は、いつ出てくる？", 160, 720, GREEN, size=40, L=3, o=w(3, "四つ目", -0.3))])

S6_WAIT = S("6-03-wait", "", 11, 11, lambda w: [
    scene("wellofsouls", dim=0.72),
    box("どれもゲームの中では、答えがまだ出ていない", 160, 260, 1600, color=PURP, size=48, L=0, o=0.3, se="plaque"),
    box("これからの話で明かされるのを楽しみに", 160, 480, 1600, color=GREEN, size=48, L=0, o=w(0, "これから", -0.3))])

S6_TALK = S("6-04-talk", "ストーリーの感想", 12, 14, lambda w: [
    face("", "ジャド", "", 160, 220, w=240, h=120, file=JADO, color=GOLD, L=0, o=w(0, "ジャドの", -0.3)),
    chip("ずんだもん: ジャドのロアの話が、一番じんときた", 440, 250, GREEN, size=42, L=0, o=w(0, "ジャドの", -0.3), se="plaque"),
    face("", "彷徨う化け物", "", 160, 440, w=260, h=120, file=LURK, color=GREEN, L=1, o=w(1, "井戸の化け物", -0.3)),
    chip("めたん: テクロドと井戸の化け物、同じアビサルなのに仲間じゃない", 460, 470, PURP, fg="#fff", size=38, L=1, o=w(1, "テクロド", -0.3)),
    box("マップの合間に、町の人やマップで会う人に話しかけてみよう", 160, 680, 1600, color=BLUE, size=42, L=2, o=w(2, "話しかける", -0.3))])

S6_AD = S("6-05-ad", "", 15, 19, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S6_SUM, S6_MYST, S6_WAIT, S6_TALK, S6_AD]
