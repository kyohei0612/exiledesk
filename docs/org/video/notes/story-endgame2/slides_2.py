"""章 2 灰のアービター (script-ch2.md、19 行)。キーのボス (README 13): 誰？・なぜ戦う？・倒すと の 3 段とボスの絵 (boss-images.md)。
モノリスの奥 → アービターとは → 誰？(先人が作った番人) → なぜ戦う？(大事な物を守る・テクロドの声) → 倒すと (炎の種子を奪われた) → セバスチャン → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, row, scene, slides_of, stamp

S = slides_of("2")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
ASH = "video-endgame/bosses/eg_ArbiterAsh.jpg"  # DaOpa のボスの頁の絵 (boss-images.md)


def card(L: int = 0, o: float = 1.0) -> str:
    """左の小さいボスの札 (3 段の画面で同じ所に置く)。"""
    return face("", "灰のアービター", "ボス", 160, 220, w=340, h=360, file=ASH, color=RED, L=L, o=o)


CAST2 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP), ("", "テクロド", "声だけ", GREEN), ("act_3_sebastiancarroway", "セバスチャン", "トレジャー<br>ハンター", GOLD)]
S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "灰のアービター", "モノリスの番人", RED))

S2_IN = S("2-01-in", "モノリスの奥", 2, 4, lambda w: [*cast_strip(CAST2),
    scene("monolith"),
    face("", "灰のアービター", "ボス", 160, 220, w=440, h=480, file=ASH, color=RED, L=0, o=max(3.4, w(0, "灰のアービター", -0.3)), se="plaque"),
    box("アービター", 700, 240, 1080, color=GOLD, size=60, sub="「見張り役」「さばく人」", L=1, o=0.2),
    chip("先人が大事な物を守らせた番人", 700, 500, RED, fg="#fff", size=44, L=2, o=w(2, "番人", -0.3))])

S2_WHO = S("2-02-who", "誰？", 5, 8, lambda w: [
    card(),
    row("誰？", "先人が作った番人", 220, GOLD, x=560, w=1220, L=1, o=0.3, se="plaque"),
    quote("灰のアービターは産まれたのではなく、育てられたのだと考えている", "ドリヤニ", 560, 340, 1220, size=32, L=1, o=w(1, "灰のアービターは", -0.4)),
    quote("これらの生き物の多くは……『設計された』というのが最も近い表現か", "ドリヤニ", 560, 515, 1220, size=32, L=2, o=w(2, "これらの", -0.4)),
    quote("奴を創造したのは先駆者たちだが、奴はその一員ではない", "ドリヤニ", 560, 690, 1220, size=32, L=3, o=w(3, "奴を創造", -0.4))])

S2_WHY = S("2-03-why", "なぜ戦う？", 9, 13, lambda w: [
    card(),
    row("なぜ戦う？", "モノリスの奥で、大事な物を守っているから", 220, RED, x=560, w=1220, L=1, o=0.3, se="plaque"),
    quote("かつて我々の破滅を意味した力が……<br>これからは主のものとなるのだ！", "テクロド (声)", 560, 350, 1220, size=40, L=2, o=0.5),
    chip("テクロドもねらっている！", 560, 610, GREEN, size=40, L=3, o=0.2),
    chip("破滅 ＝ ほろびること", 1140, 610, GOLD, size=40, L=4, o=w(4, "破滅は", -0.3)),
    chip("昔アビサルをほろぼした力を、自分たちの物に", 560, 720, PURP, fg="#fff", size=40, L=4, o=w(4, "今度は", -0.3))])

S2_WIN = S("2-04-win", "倒すと", 14, 17, lambda w: [
    card(),
    row("倒すと", "モノリスが守っていた「炎の種子」を奪われた", 220, GREEN, x=560, w=1220, L=1, o=0.3, se="plaque"),
    quote("戦いの終盤、何者かが炎の種子を奪ったようだ", "ドリヤニ", 560, 340, 1220, size=38, L=1, o=w(1, "戦いの終盤", -0.4)),
    quote("懸念すべき事態だが、詳細が明らかになるまで、<br>我々にできることは少ない", "ドリヤニ", 560, 520, 1220, size=36, L=2, o=0.4),
    chip("奪ったのはテクロドの側 (と読める)", 560, 775, RED, fg="#fff", size=40, L=3, o=w(3, "奪ったのは", -0.3))])

S2_SEB = S("2-05-seb", "セバスチャン", 18, 18, lambda w: [
    scene("ziggarautencampment", dim=0.72),
    face("act_3_sebastiancarroway", "セバスチャン", "トレジャーハンター", 160, 220, w=360, h=300, color=GOLD, L=0, o=1.0),
    quote("モノリスへ行った？そして生きて帰ってきたのか？<br>君は私よりも勇敢だな", "セバスチャン", 580, 260, 1200, size=42, L=0, o=w(0, "モノリスへ", -0.4))])

S2_SUM = S("2-06-sum", "", 19, 19, lambda w: [recap("モノリスの奥で、先人の番人 灰のアービターを倒した<br>でも「炎の種子」は奪われてしまった", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_IN, S2_WHO, S2_WHY, S2_WIN, S2_SEB, S2_SUM]
