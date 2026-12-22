"""章 4 灰のアービターと炎の種子 (script-ch4.md、11 行、12-22 本筋 1 本・ざっと版)。キーのボス (README 13): 誰？・なぜ戦う？・倒すと の 3 段とボスの絵。
危機のフラグメント (ゲームでは エニグマの間) → なぞの二人 → 灰のアービター → 誰？(先人が作った番人) → なぜ戦う？(大事な物を守る・テクロドの声) →
倒すと (炎の種子を奪われた) → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, row, scene, slides_of, stamp, who_box

S = slides_of("4")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
ASH = "video-endgame/bosses/eg_ArbiterAsh.jpg"  # DaOpa のボスの頁の絵 (story-endgame2/boss-images.md)
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"


def card(L: int = 0, o: float = 1.0) -> str:
    """左の小さいボスの札 (3 段の画面で同じ所に置く)。"""
    return face("", "灰のアービター", "ボス", 160, 220, w=340, h=360, file=ASH, color=RED, L=L, o=o)


S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "灰のアービター", "炎の種子", RED))

S4_FRAG = S("4-01-frag", "モノリスの扉", 2, 4, lambda w: [
    scene("monolith", dim=0.75),
    game("「危機のフラグメント」を三つ集めて、扉を開ける", 160, 220, 1600, size=42, L=0, o=w(0, "危機のフラグメント", -0.3), se="plaque"),
    chip("集める所 ＝ 城塞の奥の「エニグマの間」", 160, 380, GREEN, size=40, L=0, o=w(0, "エニグマの間", -0.3)),
    face("act_1_ironcount", "ジオノール伯爵", "アクト 1", 160, 490, w=300, h=180, color=RED, L=1, o=w(1, "ジオノール伯爵", -0.3)),
    face(DORY, "ドリヤニ", "なぜか敵", 500, 490, w=300, h=180, color=PURP, L=1, o=w(1, "ドリヤニ", -0.3)),
    stamp("なぞ", 900, 480, size=60, color=PINK, L=1, o=w(1, "訳は", -0.2)),
    chip("訳は、ゲームの中では語られない", 900, 670, GOLD, size=40, L=1, o=w(1, "語られない", -0.3))])

S4_IN = S("4-02-in", "モノリスの奥", 5, 5, lambda w: [
    scene("monolith"),
    face("", "灰のアービター", "ボス", 160, 230, w=440, h=440, file=ASH, color=RED, L=0, o=max(1.0, w(0, "灰のアービター", -0.3)), se="plaque"),
    box("アービター", 700, 240, 1080, color=GOLD, size=60, sub="「さばく人」という意味", L=0, o=w(0, "さばく人", -0.3)),
    chip("先人が作った番人", 700, 500, RED, fg="#fff", size=44, L=0, o=w(0, "番人", -0.3))])

S4_WHO = S("4-03-who", "誰？", 6, 7, lambda w: [
    card(),
    row("誰？", "先人が作った番人", 220, GOLD, x=560, w=1220, L=0, o=0.3, se="plaque"),
    quote("灰のアービターは産まれたのではなく、育てられたのだと考えている", "ドリヤニ", 560, 340, 1220, size=32, L=0, o=w(0, "灰のアービターは", -0.4)),
    quote("これらの生き物の多くは……『設計された』というのが最も近い表現か", "ドリヤニ", 560, 515, 1220, size=32, L=1, o=w(1, "これらの", -0.4)),
    chip("役目のために作られた生き物", 560, 700, RED, fg="#fff", size=40, L=1, o=w(1, "役目", -0.3))])

S4_WHY = S("4-04-why", "なぜ戦う？", 8, 9, lambda w: [
    card(),
    row("なぜ戦う？", "モノリスの奥で、大事な物を守っているから", 220, RED, x=560, w=1220, L=0, o=0.3, se="plaque"),
    who_box("テクロド", TEK, 560, 380, w=340, h=150, color=GREEN, L=0, o=w(0, "テクロドの声", -0.3)),
    quote("かつて我々の破滅を意味した力が……<br>これからは主のものとなるのだ！", "テクロド (声)", 940, 380, 840, size=32, L=0, o=w(0, "かつて", -0.4)),
    chip("テクロドもねらっている！", 940, 650, GREEN, size=40, L=1, o=0.2)])

S4_WIN = S("4-05-win", "倒すと", 10, 10, lambda w: [
    card(),
    row("倒すと", "モノリスが守っていた「炎の種子」を奪われた", 220, GREEN, x=560, w=1220, L=0, o=0.3, se="plaque"),
    quote("戦いの終盤、何者かが炎の種子を奪ったようだ", "ドリヤニ", 560, 350, 1220, size=38, L=0, o=w(0, "戦いの終盤", -0.4)),
    chip("奪ったのはテクロドの側", 560, 560, RED, fg="#fff", size=44, L=0, o=w(0, "奪ったのは", -0.3)),
    stamp("と読める", 1200, 570, size=52, color=GOLD, L=0, o=w(0, "読める", -0.2))])

S4_SUM = S("4-06-sum", "", 11, 11, lambda w: [recap("灰のアービターは倒したけど<br>モノリスが守っていた「炎の種子」は奪われた", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_FRAG, S4_IN, S4_WHO, S4_WHY, S4_WIN, S4_SUM]
