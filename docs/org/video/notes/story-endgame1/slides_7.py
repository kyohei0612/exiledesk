"""章 7 第一の勅令・まとめ・感想 (script-ch7.md、21 行、12-22 本筋 1 本・ざっと版)。神性の起源 → 母なる魂・ドリヤニがほめる →
最初の神様は壁画の代表戦士？ → テクロドは炎の種子を持ったまま (影絵の札) → 使っちゃえば？ → クエストの最後の文 → 全体のまとめ → 残った謎 →
感想 → 話しかけてみよう → 宣伝。次回予告はしない。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, scene, slides_of, stamp, who_box

S = slides_of("7")
PURP = "#9a6ad0"
DORY, ALVA = "act_4_doryani", "png/alvaportrait.png"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

S7_DOOR = S("7-00-door", "", 1, 1, lambda w: chdoor("7", "第一の勅令", "まとめ・感想", PINK))

S7_ANS = S("7-01-answer", "一つ目の勅令の正体", 2, 3, lambda w: [
    scene("divinity", dim=0.7),
    quote("第一の勅令とは神性の起源そのものなのだ！", "ドリヤニ", 160, 220, 1100, size=48, L=0, o=w(0, "第一の勅令", -0.4), se="plaque"),
    face("act_1_hoodedone", "シン", "", 1300, 220, w=240, h=140, color=BLUE, L=1, o=w(1, "シンや", -0.3)),
    face("act_5_innocencehealthy", "イノセンス", "", 1560, 220, w=240, h=140, color=GOLD, L=1, o=w(1, "イノセンス", -0.3)),
    box("神性の起源 ＝ 神様の力の、そもそものはじまり", 160, 520, 1600, color=BLUE, size=48, L=1, o=w(1, "神様の力", -0.3)),
    chip("シンやイノセンスのような神々の力も、もとは先人の発明", 160, 680, GOLD, size=40, L=1, o=w(1, "もとをたどれば", -0.3)),
    stamp("と読める", 1420, 700, size=52, color=GOLD, L=1, o=w(1, "読める", -0.2))])

S7_PRAISE = S("7-02-praise", "母なる魂", 4, 5, lambda w: [
    scene("fallenstar", dim=0.72),
    box("母なる魂", 160, 220, 760, color=PINK, size=56, sub="作った胚を、ドリヤニはこう呼ぶ", L=0, o=w(0, "母なる魂", -0.3), se="plaque"),
    chip("主人公を初めてほめた", 1000, 260, GREEN, size=44, L=0, o=w(0, "初めて", -0.3)),
    quote("お前のおかげで、レイクラストは完全なる消滅から救われた。<br>お前には……感心したぞ", "ドリヤニ", 160, 440, 1600, size=40,
          L=0, o=w(0, "お前のおかげ", -0.4)),
    chip("最初の神様って、だれ？", 160, 730, PINK, size=44, L=1, o=w(1, "最初の神様", -0.3)),
    stamp("あのドリヤニが！", 1100, 720, size=56, color=PINK, L=1, o=0.2)])

S7_GOD = S("7-03-god", "最初の神様は？", 6, 6, lambda w: [
    scene("castleloadingscreen", dim=0.75),
    quote("論理的に考えると、描かれていた戦士が最初の神性を持った存在だった可能性がある", "ドリヤニ", 160, 220, 1600, size=36, L=0, o=max(1.0, w(0, "論理的", -0.4))),
    box("壁画の代表戦士 ＝ 最初の神様？", 160, 440, 1000, color=GOLD, size=48, L=0, o=w(0, "壁画の代表戦士", -0.3), se="plaque"),
    stamp("かもしれない", 1300, 450, size=52, color=GOLD, L=0, o=w(0, "かもしれない", -0.2))])

S7_TEK = S("7-04-tek", "炎の種子のゆくえ", 7, 8, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=380, h=150, color=GREEN, L=0, o=max(1.0, w(0, "テクロドの側", -0.3))),
    chip("炎の種子を持ったまま", 600, 220, GREEN, size=44, L=0, o=w(0, "炎の種子", -0.3)),
    quote("リッチが探しに来るのは時間の問題だ。<br>我々は何が何でもそれを止めねばならない", "ドリヤニ", 600, 330, 1180, size=36, L=0, o=w(0, "リッチが", -0.4)),
    quote("リッチが欲しがっているのなら……<br>私たちで使っちゃえばいいんじゃない？", "主人公", 160, 640, 1000, size=30, L=1, o=w(1, "リッチが", -0.4), fx="fade"),
    quote("興味深い提案だ。<br>そして危険でもある", "ドリヤニ", 1200, 640, 580, size=30, L=1, o=w(1, "興味深い", -0.4), fx="fade")])

S7_END = S("7-05-end", "お話はここまで", 9, 9, lambda w: [
    scene("divinity", dim=0.72),
    game("", 160, 260, 1600, size=48, quote="レイクラストは第一の勅令の脅威から守られた", head="ゲームでは (クエストの最後の文)", L=0, o=w(0, "クエストの最後", -0.3),
         se="plaque"),
    chip("お話は、続きを残して止まっている", 160, 500, GOLD, size=48, L=0, o=w(0, "続き", -0.3))])

S7_ALL = S("7-06-all", "全体のまとめ", 10, 12, lambda w: [
    scene("divinity", dim=0.78),
    box("① 避難所からウェイゲートで世界へ → 先人の塔と城塞", 160, 220, 1600, color=GOLD, size=44, L=0, o=w(0, "避難所", -0.3), se="plaque"),
    box("② 城塞でテクロドの封を解き、灰のアービターのあとで炎の種子を奪われた", 160, 380, 1600, color=RED, size=44, L=1, o=0.3),
    box("③ テクロドを踏みつけた神性のアービターを倒し<br>一つ目の勅令「神性の起源」を守った", 160, 540, 1600, color=BLUE, size=44, L=2, o=0.3)])

S7_MYST = S("7-07-myst", "残った謎", 13, 13, lambda w: [
    scene("abyssalloadingscreen", dim=0.78),
    box("残った謎は三つ", 160, 220, 700, color=PURP, size=52, L=0, o=1.0, se="plaque"),
    chip("① テクロドと炎の種子のゆくえ", 160, 390, GREEN, size=42, L=0, o=w(0, "テクロドと", -0.3)),
    chip("② 母なる魂の正体", 160, 500, PINK, size=42, L=0, o=w(0, "母なる魂", -0.3)),
    chip("③ エニグマの間に、ジオノール伯爵とドリヤニが現れた訳", 160, 610, BLUE, size=42, L=0, o=w(0, "エニグマの間", -0.3))])

S7_TALK = S("7-08-talk", "ストーリーの感想", 14, 16, lambda w: [
    chip("ずんだもん: 魔獣も『武器』も先人の物だった！", 160, 230, GREEN, size=44, L=0, o=1.0, se="plaque"),
    chip("めたん: テクロドがアービターに踏みつけられる場面", 160, 345, PURP, fg="#fff", size=44, L=1, o=w(1, "テクロドが", -0.3)),
    face(DORY, "ドリヤニ", "", 160, 480, w=240, h=160, color=PURP, L=2, o=w(2, "ドリヤニ", -0.3)),
    face("", "アルヴァ", "", 440, 480, w=240, h=160, file=ALVA, color=GOLD, L=2, o=w(2, "アルヴァ", -0.3)),
    box("マップの合間に、話しかけてみよう", 740, 500, 1040, color=BLUE, size=44, L=2, o=w(2, "話しかけ", -0.3))])

S7_AD = S("7-09-ad", "", 17, 21, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S7_DOOR, S7_ANS, S7_PRAISE, S7_GOD, S7_TEK, S7_END, S7_ALL, S7_MYST, S7_TALK, S7_AD]
