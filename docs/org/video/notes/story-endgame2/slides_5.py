"""章 5 神性のアービター (script-ch5.md、19 行)。キーのボス (README 13): 誰？・なぜ戦う？・倒すと の 3 段とボスの絵 (boss-images.md)。
起源の塔の天辺 → 神性とは → 誰？(一つ目の勅令を守る番人) → 味方じゃない → なぜ戦う？(最初の神性を復活させない) → 先人の覚悟 → 倒すと → まとめ。"""

from kit import who_box, cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, row, scene, slides_of, stamp

S = slides_of("5")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
DIV = "video-endgame/bosses/eg_ArbiterDivinity.jpg"  # DaOpa のボスの頁の絵 (boss-images.md)


def card(L: int = 0, o: float = 1.0) -> str:
    """左の小さいボスの札 (3 段の画面で同じ所に置く)。"""
    return face("", "神性のアービター", "ボス", 160, 220, w=340, h=360, file=DIV, color=BLUE, L=L, o=o)


CAST5 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP), ("act_1_hoodedone", "シン", "神性を<br>受け継いだ神", BLUE)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "神性のアービター", "一つ目の勅令の番人", BLUE))

S5_IN = S("5-01-in", "起源の塔の天辺", 2, 4, lambda w: [*cast_strip(CAST5),
    scene("divinity"),
    box("起源の塔の天辺に<br>胚 (起源のコア) をすえる", 160, 220, 900, color=GREEN, size=48, L=0, o=1.0, se="plaque"),
    face("", "神性のアービター", "最後の番人", 1180, 220, w=600, h=420, file=DIV, color=BLUE, L=0, o=w(0, "神性のアービター", -0.3)),
    box("神性", 160, 480, 900, color=BLUE, size=56, sub="神様としての力・神様らしさ", L=2, o=0.3),
    chip("アクト 5 イノセンスがシンにわたした", 160, 720, GOLD, size=40, L=2, o=w(2, "イノセンス", -0.3))])

S5_WHO = S("5-02-who", "誰？", 5, 7, lambda w: [
    card(),
    row("誰？", "一つ目の勅令を守る、先人の番人", 220, GOLD, x=560, w=1220, L=1, o=0.3, se="plaque"),
    who_box("テクロド", "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード", 560, 370, w=320, h=170, color=GREEN, L=1, o=w(1, "テクロドも", -0.3)),
    quote("これがあれば……<br>主は無限の力を得るだろう", "テクロド", 940, 380, 840, size=30, L=1, o=w(1, "これがあれば", -0.4)),
    chip("テクロドを踏みつけて打ち倒す", 940, 590, GREEN, size=30, L=2, o=w(2, "踏みつけ", -0.3)),
    quote("お前たちが第一の勅令を定めることはない！", "神性のアービター", 940, 665, 840, size=26, L=2, o=w(2, "お前たち", -0.4))])

S5_WHO2 = S("5-02-who2", "味方じゃない", 8, 9, lambda w: [
    card(),
    chip("テクロドをやっつけてくれた……？", 560, 240, PINK, size=40, L=0, o=1.0),
    quote("次は……お前だ", "神性のアービター", 560, 380, 700, size=48, L=1, o=w(1, "次は", -0.4)),
    stamp("味方じゃない", 1340, 420, size=56, L=1, o=w(1, "そうじゃない", -0.2))])

S5_WHY = S("5-03-why", "なぜ戦う？", 10, 12, lambda w: [
    card(),
    row("なぜ戦う？", "一つ目の勅令を目覚めさせる者は、誰であっても許さない", 220, RED, x=560, w=1220, L=1, o=0.3, se="plaque"),
    quote("最初の神性は……決して復活してはならぬ", "神性のアービター", 560, 420, 1220, size=42, L=1, o=w(1, "最初の神性", -0.4)),
    quote("灰のアービターは失敗した……だが……私は……失敗せぬ！", "神性のアービター", 560, 630, 1220, size=38, L=2, o=0.4)])

S5_VOW = S("5-04-vow", "先人の覚悟", 13, 16, lambda w: [
    scene("divinity", dim=0.78),
    quote("我ら世界を守るため苦痛を受け入れた！", "神性のアービター", 160, 220, 1200, size=42, L=0, o=1.0),
    quote("彼らは第一の布告に力を与えるため命を捧げた……<br>お前はその記憶を侮辱している！", "神性のアービター", 160, 420, 1300, size=38, L=1, o=0.4),
    chip("布告 ＝ 勅令", 1500, 470, GOLD, size=40, L=1, o=w(1, "布告は", -0.3)),
    quote("お前は汚物の中で生き……苦痛の中で死ぬ……だが彼らは無限を見た！", "神性のアービター", 400, 680, 1380, size=36, L=2, o=0.4),
    stamp("命までかけた", 1420, 240, size=52, color=PINK, L=3, o=0.2)])

S5_WIN = S("5-05-win", "倒すと", 17, 19, lambda w: [
    card(),
    row("倒すと", "一つ目の勅令の正体が分かる", 220, GREEN, x=560, w=1220, L=1, o=0.3, se="plaque"),
    chip("「くっ！この世は燃えてしまうべきだった」", 560, 340, RED, fg="#fff", size=40, L=1, o=w(1, "この世", -0.4)),
    chip("「くっ！母なる魂は全てだ！」", 560, 450, PINK, size=40, L=1, o=w(1, "母なる魂", -0.4)),
    quote("アービターよ！第一の勅令とは何だ？", "ドリヤニ", 560, 590, 1220, size=44, L=2, o=w(2, "アービターよ", -0.4))])

S5_SUM = S("5-06-sum", "", 20, 20, lambda w: [recap("塔の天辺で、一つ目の勅令を守る神性のアービターを倒した<br>いよいよ、その正体が分かる", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_IN, S5_WHO, S5_WHO2, S5_WHY, S5_VOW, S5_WIN, S5_SUM]
