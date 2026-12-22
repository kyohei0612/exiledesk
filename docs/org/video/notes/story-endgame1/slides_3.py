"""章 3 炎の種子をうばわれる (script-ch3.md、9 行、12-22 本筋 1 本・易しい版)。言う事は 1 つ: 砦の炎の切り札を、テクロドの側にうばわれる。
キーのボス = 灰のアービター (README 13): 誰？・なぜ戦う？・倒すと の 3 段とボスの絵。札の言葉は「番人」「切り札」。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, row, scene, slides_of, stamp, who_box

S = slides_of("3")
PURP = "#9a6ad0"
ASH = "video-endgame/bosses/eg_ArbiterAsh.jpg"  # DaOpa のボスの頁の絵 (story-endgame2/boss-images.md)
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"


def card(L: int = 0, o: float = 1.0) -> str:
    """左の小さいボスの札 (3 段の画面で同じ所に置く)。"""
    return face("", "灰のアービター", "ボス", 160, 220, w=340, h=360, file=ASH, color=RED, L=L, o=o)


S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "炎の種子をうばわれる", "炎の柱の番人", RED))

S3_FIRE = S("3-01-fire", "炎の柱", 2, 3, lambda w: [
    scene("monolith"),
    box("テクロドのねらい ＝ 先人の切り札をうばうこと", 160, 220, 1400, color=GREEN, size=44, L=0, o=1.0),
    box("空までとどく炎の柱", 160, 400, 900, color=RED, size=56, sub="その中に切り札が守られていた", L=0, o=w(0, "炎の柱", -0.3), se="plaque"),
    game("欠片を三つ集めて、炎の柱の扉を開ける", 160, 650, 1300, size=42, L=1, o=w(1, "ゲームでは", -0.3))])

S3_IN = S("3-02-in", "誰？", 4, 4, lambda w: [
    scene("monolith"),
    face("", "灰のアービター", "ボス", 160, 230, w=440, h=440, file=ASH, color=RED, L=0, o=max(1.0, w(0, "灰のアービター", -0.3)), se="plaque"),
    row("誰？", "先人が作った、切り札の番人", 240, GOLD, x=700, w=1080, L=0, o=max(1.0, w(0, "先人が作った", -0.3))),
    chip("アービター ＝ 番人という意味", 700, 400, BLUE, size=44, L=0, o=w(0, "番人という", -0.3))])

S3_WHY = S("3-03-why", "なぜ戦う？", 5, 6, lambda w: [
    card(),
    row("なぜ戦う？", "炎の柱の切り札を守っているから", 220, RED, x=560, w=1220, L=0, o=0.3, se="plaque"),
    who_box("テクロド", TEK, 560, 380, w=340, h=150, color=GREEN, L=0, o=w(0, "テクロドの声", -0.3)),
    quote("かつて我々の破滅を意味した力が……<br>これからは主のものとなるのだ！", "テクロド (声)", 940, 380, 840, size=32, L=0, o=w(0, "かつて", -0.4)),
    chip("テクロドもねらっている！", 940, 650, GREEN, size=40, L=1, o=0.2)])

S3_WIN = S("3-04-win", "倒すと", 7, 8, lambda w: [
    card(),
    row("倒すと", "切り札「炎の種子」をうばわれた", 220, GREEN, x=560, w=1220, L=0, o=0.3, se="plaque"),
    quote("戦いの終盤、何者かが炎の種子を奪ったようだ", "ドリヤニ", 560, 350, 1220, size=38, L=0, o=w(0, "戦いの終盤", -0.4)),
    chip("うばったのはテクロドの側", 560, 560, RED, fg="#fff", size=44, L=1, o=w(1, "うばったのは", -0.3)),
    stamp("と読める", 1220, 570, size=52, color=GOLD, L=1, o=w(1, "読める", -0.2))])

S3_SUM = S("3-05-sum", "", 9, 9, lambda w: [recap("炎の柱の切り札「炎の種子」は<br>テクロドの側にうばわれてしまった", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_FIRE, S3_IN, S3_WHY, S3_WIN, S3_SUM]
