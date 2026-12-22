"""章 6 一つ目の切り札と、今 (script-ch6.md、21 行、12-22 本筋 1 本・易しい版)。言う事は 1 つ: 一つ目の切り札は神様の力のはじまりで、主人公たちが守った。
神様の力のはじまり → ドリヤニがほめる → 一つ目は主人公たちの手 → テクロドは生きている → 炎の種子は取り返せていない → 全体のまとめ → 感想 → 宣伝。次回予告はしない。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, scene, slides_of, stamp, who_box

S = slides_of("6")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "一つ目の切り札と、今", "まとめ・感想", PINK))

S6_ANS = S("6-01-answer", "一つ目の切り札の正体", 2, 3, lambda w: [
    scene("divinity", dim=0.7),
    quote("神性の起源そのものなのだ！", "ドリヤニ", 160, 220, 1100, size=52, L=0, o=max(1.0, w(0, "神性の起源", -0.4)), se="plaque"),
    box("神様の力の、そもそものはじまり", 160, 440, 1100, color=BLUE, size=52, L=0, o=w(0, "神様の力", -0.3)),
    face("act_1_hoodedone", "シン", "神様", 1360, 220, w=360, h=260, color=BLUE, L=1, o=w(1, "シンの", -0.3)),
    chip("シンのような神様の力も、もとは先人が作った物", 160, 640, GOLD, size=40, L=1, o=w(1, "もとをたどれば", -0.3)),
    stamp("と読める", 1420, 660, size=52, color=GOLD, L=1, o=w(1, "読める", -0.2))])

S6_PRAISE = S("6-02-praise", "ドリヤニがほめた", 4, 5, lambda w: [
    scene("ziggarautencampment", dim=0.75),
    face(DORY, "ドリヤニ", "大昔の魔術師", 160, 220, w=360, h=300, color=PURP, L=0, o=1.0),
    quote("お前には……感心したぞ", "ドリヤニ", 580, 240, 1200, size=56, L=0, o=w(0, "お前には", -0.4)),
    chip("主人公を初めてほめた", 580, 480, GREEN, size=44, L=0, o=w(0, "初めて", -0.3)),
    stamp("あのドリヤニが！", 1120, 630, size=56, color=PINK, L=1, o=0.2)])

S6_DONE = S("6-03-done", "一つ目の切り札は", 6, 6, lambda w: [
    scene("divinity", dim=0.65),
    face(DORY, "ドリヤニ", "塔から持ち帰った", 160, 220, w=360, h=300, color=PURP, L=0, o=1.0),
    box("一つ目の切り札は、主人公たちの手に", 580, 300, 1200, color=GOLD, size=48, L=0, o=w(0, "今は", -0.3), se="plaque")])

S6_ALIVE = S("6-04-alive", "テクロドは生きている", 7, 7, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=360, h=150, color=GREEN, L=0, o=1.0),
    box("テクロドは、死んでいなかった", 580, 240, 1200, color=RED, size=48, L=0, o=w(0, "死んでいなかった", -0.3), se="plaque"),
    quote("リッチが探しに来るのは時間の問題だ", "ドリヤニ", 580, 420, 1200, size=40, L=0, o=w(0, "リッチが", -0.4)),
    chip("リッチ ＝ テクロド", 580, 620, GREEN, size=42, L=0, o=w(0, "リッチは", -0.3))])

S6_SEED = S("6-05-seed", "炎の種子は", 8, 9, lambda w: [
    scene("townfire", dim=0.75),
    box("炎の種子は、取り返せていない<br>(テクロドの側にある)", 160, 220, 1600, color=RED, size=46, L=0, o=1.0, se="plaque"),
    quote("再び大いなる炎を引き起こしたら……<br>世界は大いなる苦しみに飲み込まれるだろう", "ドリヤニ", 160, 430, 1600, size=36, L=0, o=w(0, "再び", -0.4)),
    quote("我々は何が何でもそれを止めねばならない", "ドリヤニ", 160, 660, 1600, size=40, L=1, o=w(1, "我々は", -0.4))])

S6_ALL = S("6-06-all", "全体のまとめ", 10, 13, lambda w: [
    scene("divinity", dim=0.78),
    box("① 門で世界へ出て、先人の砦でテクロドを出してしまった", 160, 220, 1600, color=GOLD, size=44, L=1, o=0.3, se="plaque"),
    box("② テクロドの側は世界を焼く炎をうばい、一つ目もねらった<br>でも、最後の番人に踏みつけられて手に入れられなかった", 160, 380, 1600, color=RED, size=42, L=2, o=0.3),
    box("③ 主人公がその番人を倒し<br>一つ目の切り札 (神様の力のはじまり) を守った", 160, 590, 1600, color=BLUE, size=44, L=3, o=0.3)])

S6_NOW = S("6-07-now", "今の形勢", 14, 14, lambda w: [
    scene("divinity", dim=0.78),
    box("一つ目の切り札 ＝ 主人公たちが持っている", 160, 230, 1600, color=BLUE, size=48, L=0, o=0.6, se="plaque"),
    box("世界を焼く炎 ＝ 生きのびたテクロドが持っている", 160, 400, 1600, color=RED, size=48, L=0, o=w(0, "世界を焼く", -0.3)),
    box("ドリヤニは、テクロドから切り札を守りぬくと決めた", 160, 570, 1600, color=GOLD, size=44, L=0, o=w(0, "ドリヤニは", -0.3))])

S6_TALK = S("6-08-talk", "ストーリーの感想", 15, 16, lambda w: [
    chip("ずんだもん: 魔獣も『武器』も先人の物だった！", 160, 230, GREEN, size=44, L=0, o=1.0, se="plaque"),
    chip("めたん: テクロドが番人に踏みつけられる場面", 160, 345, PURP, fg="#fff", size=44, L=1, o=w(1, "テクロドが", -0.3))])

S6_AD = S("6-09-ad", "", 17, 21, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S6_DOOR, S6_ANS, S6_PRAISE, S6_DONE, S6_ALIVE, S6_SEED, S6_ALL, S6_NOW, S6_TALK, S6_AD]
