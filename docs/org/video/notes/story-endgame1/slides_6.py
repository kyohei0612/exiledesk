"""章 6 一つ目の切り札と、今 (script-ch6.md、19 行、12-22 本筋 1 本・易しい版)。言う事は 1 つ: 一つ目の切り札は神様の力のはじまりで、主人公たちが守った。
神様の力のはじまり → ドリヤニがほめる → クエスト完了 → 炎の種子はテクロドの側 → 全体のまとめ → 感想 → 宣伝。次回予告はしない。"""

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

S6_DONE = S("6-03-done", "クエスト完了", 6, 6, lambda w: [
    scene("divinity", dim=0.65),
    box("本筋のクエストは完了", 160, 240, 1100, color=GREEN, size=60, L=0, o=1.0, se="plaque"),
    box("一つ目の切り札は、主人公たちが守った", 160, 470, 1300, color=GOLD, size=48, L=0, o=w(0, "一つ目", -0.3))])

S6_NOW = S("6-04-now", "炎の種子は", 7, 8, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=360, h=150, color=GREEN, L=0, o=1.0),
    box("世界を焼く炎の種子は、まだテクロドの側", 580, 270, 1200, color=RED, size=44, L=0, o=w(0, "炎の種子", -0.3), se="plaque"),
    quote("リッチが探しに来るのは時間の問題だ。<br>我々は何が何でもそれを止めねばならない", "ドリヤニ", 580, 420, 1200, size=36, L=1, o=w(1, "リッチが", -0.4)),
    chip("リッチ ＝ テクロド", 580, 700, GREEN, size=42, L=1, o=w(1, "リッチは", -0.3))])

S6_ALL = S("6-05-all", "全体のまとめ", 9, 12, lambda w: [
    scene("divinity", dim=0.78),
    box("① 門で世界へ出て、先人の砦でテクロドを出してしまった", 160, 220, 1600, color=GOLD, size=44, L=0, o=0.6, se="plaque"),
    box("② テクロドの側は世界を焼く炎をうばい、一つ目もねらった<br>でも、最後の番人に踏みつけられた", 160, 380, 1600, color=RED, size=44, L=2, o=0.3),
    box("③ 主人公がその番人を倒し<br>一つ目の切り札 (神様の力のはじまり) を守った", 160, 590, 1600, color=BLUE, size=44, L=3, o=0.3)])

S6_TALK = S("6-06-talk", "ストーリーの感想", 13, 14, lambda w: [
    chip("ずんだもん: 魔獣も『武器』も先人の物だった！", 160, 230, GREEN, size=44, L=0, o=1.0, se="plaque"),
    chip("めたん: テクロドが番人に踏みつけられる場面", 160, 345, PURP, fg="#fff", size=44, L=1, o=w(1, "テクロドが", -0.3))])

S6_AD = S("6-07-ad", "", 15, 19, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S6_DOOR, S6_ANS, S6_PRAISE, S6_DONE, S6_NOW, S6_ALL, S6_TALK, S6_AD]
