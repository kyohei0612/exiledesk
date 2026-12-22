"""章 6 神性のアービター (script-ch6.md、11 行、12-22 本筋 1 本・ざっと版)。キーのボス (README 13): 誰？・なぜ戦う？・倒すと の 3 段とボスの絵。
起源の塔の天辺 (誰？) → テクロドも来ていた → アービターがテクロドを踏みつけて打ち倒す → 主人公に「次は……お前だ」→ なぜ戦う？ →
先人の覚悟 → 倒すと → まとめ。踏みつけは 左にテクロドの影絵の札・右にアービターの絵、間に「◀ 踏みつけて打ち倒す」と札に ✕ で見せる。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, row, scene, slides_of, stamp, who_box, xmark

S = slides_of("6")
PURP = "#9a6ad0"
DIV = "video-endgame/bosses/eg_ArbiterDivinity.jpg"  # DaOpa のボスの頁の絵 (story-endgame2/boss-images.md)
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"


def card(L: int = 0, o: float = 1.0) -> str:
    """左の小さいボスの札 (3 段の画面で同じ所に置く)。"""
    return face("", "神性のアービター", "ボス", 160, 220, w=340, h=360, file=DIV, color=BLUE, L=L, o=o)


S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "神性のアービター", "一つ目の勅令の番人", BLUE))

S6_IN = S("6-01-in", "起源の塔の天辺", 2, 2, lambda w: [
    scene("divinity"),
    box("「起源の塔」の天辺に<br>胚をすえると……", 160, 220, 900, color=GREEN, size=48, L=0, o=1.0),
    face("", "神性のアービター", "最後の番人", 1180, 220, w=600, h=420, file=DIV, color=BLUE, L=0, o=w(0, "神性のアービター", -0.3), se="plaque"),
    box("神性", 160, 440, 900, color=BLUE, size=56, sub="神様としての力", L=0, o=w(0, "神性は", -0.3)),
    row("誰？", "一つ目の勅令を守る、先人の最後の番人", 670, GOLD, x=160, w=960, L=0, o=w(0, "神様", -0.3))])

S6_STOMP = S("6-02-stomp", "テクロドも来ていた", 3, 4, lambda w: [
    scene("divinity", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=380, h=150, color=GREEN, L=0, o=max(1.0, w(0, "テクロドも", -0.3))),
    quote("これがあれば……<br>主は無限の力を得るだろう", "テクロド", 580, 230, 700, size=38, L=0, o=w(0, "これがあれば", -0.4)),
    face("", "神性のアービター", "", 1340, 230, w=440, h=330, file=DIV, color=BLUE, L=1, o=0.2),
    chip("◀ テクロドを踏みつけて打ち倒す", 580, 480, RED, fg="#fff", size=40, L=1, o=w(1, "踏みつけ", -0.3), se="plaque"),
    xmark(250, 310, size=200, L=1, o=w(1, "打ち倒し", -0.1), ok="打ち倒されたテクロドの札に打つ ✕"),
    quote("お前たちが第一の勅令を定めることはない！", "神性のアービター", 160, 660, 1140, size=36, L=1, o=w(1, "お前たち", -0.4))])

S6_NEXT = S("6-03-next", "味方じゃない", 5, 6, lambda w: [
    card(),
    chip("テクロドをやっつけてくれた……？", 560, 240, PINK, size=40, L=0, o=0.3),
    chip("主人公に向き直って", 560, 360, GOLD, size=40, L=1, o=w(1, "向き直って", -0.3)),
    quote("次は……お前だ", "神性のアービター", 560, 470, 700, size=52, L=1, o=w(1, "次は", -0.4)),
    stamp("味方じゃない", 1340, 480, size=56, L=1, o=w(1, "そうじゃない", -0.2))])

S6_WHY = S("6-04-why", "なぜ戦う？", 7, 8, lambda w: [
    card(),
    row("なぜ戦う？", "一つ目の勅令を目覚めさせる者を、許さない", 220, RED, x=560, w=1220, L=0, o=0.3, se="plaque"),
    quote("最初の神性は……決して復活してはならぬ", "神性のアービター", 560, 360, 1220, size=42, L=0, o=w(0, "最初の神性", -0.4)),
    quote("灰のアービターは失敗した……だが……私は……失敗せぬ！", "神性のアービター", 560, 580, 1220, size=38, L=1, o=0.4)])

S6_VOW = S("6-05-vow", "先人の覚悟", 9, 9, lambda w: [
    scene("divinity", dim=0.78),
    quote("我ら世界を守るため苦痛を受け入れた！", "神性のアービター", 160, 300, 1200, size=48, L=0, o=w(0, "我ら", -0.4)),
    stamp("先人の覚悟", 1420, 330, size=56, color=PINK, L=0, o=w(0, "覚悟", -0.2))])

S6_WIN = S("6-06-win", "倒すと", 10, 10, lambda w: [
    card(),
    row("倒すと", "一つ目の勅令の正体が分かる", 220, GREEN, x=560, w=1220, L=0, o=0.3, se="plaque"),
    chip("「くっ！母なる魂は全てだ！」", 560, 350, PINK, size=40, L=0, o=w(0, "くっ", -0.4)),
    quote("アービターよ！第一の勅令とは何だ？", "ドリヤニ", 560, 480, 1220, size=44, L=0, o=w(0, "アービターよ", -0.4))])

S6_SUM = S("6-07-sum", "", 11, 11, lambda w: [recap("テクロドを踏みつけた神性のアービターを倒した<br>いよいよ、一つ目の勅令の正体が分かる", L=0, o=0.6)])

SLIDES = [S6_DOOR, S6_IN, S6_STOMP, S6_NEXT, S6_WHY, S6_VOW, S6_WIN, S6_SUM]
