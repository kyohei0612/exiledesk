"""章 5 最後の番人 (script-ch5.md、10 行、12-22 本筋 1 本・易しい版)。言う事は 1 つ: テクロドは最後の番人に踏みつけられ、その番人を主人公が倒す。
キーのボス = 神性のアービター (README 13): 誰？・なぜ戦う？・倒すと の 3 段とボスの絵。
踏みつけは 左にテクロドの影絵の札・右に番人の絵、間に「◀ 踏みつけて打ち倒す」と、札の「？」の所に ✕ (名前に重ねない)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, row, scene, slides_of, stamp, who_box, xmark

S = slides_of("5")
PURP = "#9a6ad0"
DIV = "video-endgame/bosses/eg_ArbiterDivinity.jpg"  # DaOpa のボスの頁の絵 (story-endgame2/boss-images.md)
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"


def card(L: int = 0, o: float = 1.0) -> str:
    """左の小さいボスの札 (3 段の画面で同じ所に置く)。"""
    return face("", "神性のアービター", "ボス", 160, 220, w=340, h=360, file=DIV, color=BLUE, L=L, o=o)


S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "最後の番人", "一つ目の切り札の番人", BLUE))

S5_GAME = S("5-01-game", "塔の天辺へ", 2, 2, lambda w: [
    scene("divinity", dim=0.72),
    game("塔の下の装置で「胚」(命のもと) を作り、塔の天辺へ持っていく", 160, 220, 1600, size=42, L=0, o=max(1.0, w(0, "ゲームでは", -0.3)),
         se="plaque")])

S5_IN = S("5-02-in", "誰？", 3, 3, lambda w: [
    scene("divinity"),
    box("天辺に胚を置くと……", 160, 220, 900, color=GREEN, size=48, L=0, o=1.0),
    face("", "神性のアービター", "最後の番人", 1180, 220, w=600, h=420, file=DIV, color=BLUE, L=0, o=w(0, "神性のアービター", -0.3), se="plaque"),
    row("誰？", "一つ目の切り札を守る、最後の番人", 440, GOLD, x=160, w=960, L=0, o=w(0, "一つ目の切り札を守る", -0.3))])

S5_STOMP = S("5-03-stomp", "テクロドも来ていた", 4, 5, lambda w: [
    scene("divinity", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=380, h=150, color=GREEN, L=0, o=max(1.0, w(0, "テクロドも", -0.3))),
    quote("これがあれば……<br>主は無限の力を得るだろう", "テクロド", 580, 230, 700, size=38, L=0, o=w(0, "これがあれば", -0.4)),
    face("", "神性のアービター", "", 1340, 230, w=440, h=330, file=DIV, color=BLUE, L=1, o=0.2),
    chip("◀ テクロドを踏みつけて打ち倒す", 580, 480, RED, fg="#fff", size=40, L=1, o=w(1, "踏みつけ", -0.3), se="plaque"),
    xmark(290, 285, size=130, L=1, o=w(1, "打ち倒し", -0.1), ok="打ち倒されたテクロドの札の「？」に打つ ✕"),
    box("番人が、テクロドをやっつけた", 160, 680, 1140, color=BLUE, size=44, L=1, o=w(1, "しまう", -0.3))])

S5_NEXT = S("5-04-next", "味方じゃない", 6, 7, lambda w: [
    card(),
    chip("番人がテクロドをやっつけた……味方？", 560, 240, PINK, size=40, L=0, o=0.3),
    chip("主人公に向き直って", 560, 360, GOLD, size=40, L=1, o=w(1, "向き直って", -0.3)),
    quote("次は……お前だ", "神性のアービター", 560, 470, 700, size=52, L=1, o=w(1, "次は", -0.4)),
    stamp("味方じゃない", 1340, 480, size=56, L=1, o=w(1, "そうじゃない", -0.2))])

S5_WHY = S("5-05-why", "なぜ戦う？", 8, 9, lambda w: [
    card(),
    row("なぜ戦う？", "切り札に近づく者を、だれであっても許さない", 220, RED, x=560, w=1220, L=0, o=0.3, se="plaque"),
    row("倒すと", "主人公が、この最後の番人を倒す", 400, GREEN, x=560, w=1220, L=1, o=0.3)])

S5_SUM = S("5-06-sum", "", 10, 10, lambda w: [recap("テクロドは番人に踏みつけられ<br>その番人を主人公が倒した", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_GAME, S5_IN, S5_STOMP, S5_NEXT, S5_WHY, S5_SUM]
