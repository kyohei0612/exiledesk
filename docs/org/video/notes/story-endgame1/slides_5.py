"""章 5 最後の番人 (script-ch5.md、25 行、12-22 本筋 1 本・易しい版を 12 分へふくらませた)。言う事は 1 つ: テクロドは最後の番人に踏みつけられ、その番人を主人公が倒す。
キーのボス = 神性のアービター (README 13): 誰？ (5-05)・なぜ戦う？ (5-09)・倒すと (5-10) の 3 段とボスの絵。
塔 → 装置 → 種子と卵 → 胚 → 天辺の番人 → テクロドを踏みつけて、はねのける (生死に触れない、✕ も付けない) → 次はお前だ → なぜ戦う → 倒すと。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, row, scene, slides_of, stamp, who_box

S = slides_of("5")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
DIV = "video-endgame/bosses/eg_ArbiterDivinity.jpg"  # DaOpa のボスの頁の絵 (story-endgame2/boss-images.md)
ASH = "video-endgame/bosses/eg_ArbiterAsh.jpg"
BUST = "video-endgame/bosses/eg_ArbiterDivinity_bust.png"  # DIV の上半身だけ (x 220〜470・y 0〜240 を切り 2 倍)。翼が腰から生えて見える形と、細い札で翼の先が切れるのを避ける (オーナー 12-23「ボスの画像見切れてる」「翼の位置キモすぎない」)
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"


def card(L: int = 0, o: float = 1.0) -> str:
    """左の小さいボスの札 (3 段の画面で同じ所に置く)。"""
    return face("", "最後の番人", "神性のアービター", 160, 220, w=340, h=360, file=BUST, color=BLUE, L=L, o=o)


def dory(y: int = 220, L: int = 0, o: float = 1.0, desc: str = "大昔の魔術師") -> str:
    return face(DORY, "ドリヤニ", desc, 160, y, w=340, h=280, color=PURP, L=L, o=o)


S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "最後の番人", "一つ目の切り札の番人", BLUE))

S5_TOWER = S("5-01-tower", "砦の真ん中の塔", 2, 3, lambda w: [
    scene("divinity", dim=0.45),
    box("起源の塔", 160, 220, 560, color=GOLD, size=60, sub="砦の真ん中にそびえる塔", L=0, o=w(0, "起源の塔", -0.3), se="plaque"),
    chip("一つ目の切り札が眠る", 160, 450, BLUE, size=44, L=0, o=w(0, "眠る", -0.3)),
    chip("塔に入れば、すぐ手に入る？", 160, 560, PINK, size=40, L=1, o=0.2)])

S5_DEVICE = S("5-02-device", "塔の下の装置", 4, 5, lambda w: [
    scene("divinity", dim=0.78),
    dory(),
    box("塔の下には、先人の大きな装置だけ", 560, 220, 1220, color=GOLD, size=44, L=0, o=w(0, "装置", -0.3), se="plaque"),
    quote("この装置の規模……<br>一体何に使うものなのだ？", "ドリヤニ", 560, 370, 1220, size=40, L=0, o=w(0, "この装置の規模", -0.4)),
    game("二つの広間のマップで番人を倒し、「起源の火花」と「起源の揺りかご」を拾う", 160, 680, 1620, size=36, L=1,
         o=w(1, "ゲームでは", -0.3))])

S5_SEED = S("5-03-seed", "種子と卵", 6, 7, lambda w: [
    scene("divinity", dim=0.8),
    dory(),
    quote("種子……そして卵か", "ドリヤニ", 560, 220, 700, size=48, L=0, o=w(0, "種子", -0.4), se="plaque"),
    chip("起源の火花 ＝ 種", 1320, 230, GOLD, size=40, L=0, o=w(0, "火花が種", -0.3)),
    chip("起源の揺りかご ＝ 卵", 1320, 320, PINK, size=40, L=0, o=w(0, "揺りかごが卵", -0.3)),
    quote("この種子を使い、卵を受精させるのだ……<br>両方を装置に置いてみろ", "ドリヤニ", 560, 450, 1220, size=40, L=1, o=w(1, "この種子", -0.4))])

S5_EMBRYO = S("5-04-embryo", "胚ができる", 8, 10, lambda w: [
    scene("divinity", dim=0.7),
    box("胚 ＝ 命のもと<br><span style='font-size:34px'>生き物が育つ前の、小さなもと</span>", 160, 220, 900, color=GREEN, size=56, L=0,
        o=w(0, "胚", -0.3), se="plaque"),
    quote("さあ、塔を登り、その胚の目的を調べるのだ", "ドリヤニ", 160, 450, 1100, size=40, L=1, o=w(1, "さあ", -0.4)),
    face(DORY, "ドリヤニ", "", 1340, 220, w=300, h=240, color=PURP, L=1, o=0.2),
    game("胚は「起源のコア」という品。塔を登って、天辺に置く", 160, 660, 1620, size=40, L=2, o=w(2, "ゲームでは", -0.3))])

S5_WHO = S("5-05-who", "誰？", 11, 13, lambda w: [
    scene("divinity", dim=0.72),
    chip("天辺には何がある？", 160, 230, PINK, size=40, L=0, o=1.0),
    box("天辺に胚を置くと……", 160, 330, 960, color=GREEN, size=44, L=1, o=0.2),
    face("", "最後の番人", "神性のアービター", 1180, 220, w=600, h=400, file=BUST, color=BLUE, L=1, o=w(1, "神性のアービター", -0.3), se="plaque"),
    row("誰？", "先人が切り札を守るために作った番人<br>一つ目の切り札の番人", 490, GOLD, x=160, w=960, L=2, o=w(2, "先人が", -0.3)),
    chip("灰のアービターと同じ", 160, 680, RED, fg="#fff", size=38, L=2, o=w(2, "灰のアービター", -0.3))])

S5_STOMP = S("5-06-stomp", "テクロドも来ていた", 14, 16, lambda w: [
    scene("divinity", dim=0.78),
    who_box("テクロド", TEK, 160, 270, w=380, h=150, color=GREEN, L=0, o=max(1.0, w(0, "テクロドも", -0.3))),
    quote("これがあれば……<br>主は無限の力を得るだろう", "テクロド", 580, 230, 700, size=38, L=0, o=w(0, "これがあれば", -0.4)),
    face("", "最後の番人", "", 1340, 230, w=440, h=330, file=BUST, color=BLUE, L=0, o=1.0),
    chip("テクロドも、一つ目をねらっていた!?", 580, 490, PINK, size=38, L=1, o=0.2),
    chip("◀ 踏みつけて、はねのける", 580, 600, RED, fg="#fff", size=42, L=2, o=w(2, "踏みつけ", -0.3), se="plaque")])

S5_FAIL = S("5-07-fail", "私は失敗せぬ", 17, 17, lambda w: [
    scene("divinity", dim=0.8),
    card(),
    quote("灰のアービターは失敗した……<br>だが……私は……失敗せぬ！", "神性のアービター", 560, 220, 1220, size=44, L=0,
          o=max(1.0, w(0, "灰のアービター", -0.4)), se="plaque"),
    face("", "灰のアービター", "炎の種子をうばわれた", 560, 490, w=300, h=200, file=ASH, color=RED, L=0, o=max(1.2, w(0, "失敗せぬ", -0.3)))])

S5_NEXT = S("5-08-next", "味方じゃない", 18, 19, lambda w: [
    card(),
    chip("番人がテクロドをはねのけた……味方？", 560, 240, PINK, size=40, L=0, o=1.0),
    chip("主人公に向き直って", 560, 360, GOLD, size=40, L=1, o=w(1, "向き直って", -0.3)),
    quote("次は……お前だ", "最後の番人", 560, 470, 700, size=52, L=1, o=w(1, "次は", -0.4)),
    stamp("味方じゃない", 1340, 480, size=56, L=1, o=w(1, "そうじゃない", -0.2))])

S5_WHY = S("5-09-why", "なぜ戦う？", 20, 22, lambda w: [
    card(),
    chip("どうして主人公とも戦う？", 560, 220, PINK, size=40, L=0, o=1.0),
    row("なぜ戦う？", "切り札に近づく者を、だれであっても許さない", 320, RED, x=560, w=1220, L=1, o=0.3, se="plaque"),
    quote("最初の神性は……<br>決して復活してはならぬ", "神性のアービター", 560, 440, 760, size=44, L=1, o=w(1, "最初の神性", -0.4)),
    chip("神性 ＝ 神様の力", 560, 770, GOLD, size=40, L=2, o=w(2, "神性は", -0.3)),
    stamp("二度と目覚めさせない", 1380, 500, size=40, L=2, o=w(2, "二度と", -0.2))])

S5_WIN = S("5-10-win", "倒すと", 23, 24, lambda w: [
    card(),
    row("倒すと", "主人公が、この最後の番人を倒す", 220, GREEN, x=560, w=1220, L=0, o=1.0, se="plaque"),
    quote("守らねばならん……どんな代償を支払おうとも……<br>あれは……神性……そのものだからだ", "神性のアービター", 560, 380, 1220, size=40, L=1,
          o=w(1, "守らねば", -0.4)),
    chip("最後に言い残した言葉", 560, 640, GOLD, size=38, L=1, o=w(1, "言い残す", -0.3))])

S5_SUM = S("5-11-sum", "", 25, 25, lambda w: [recap("番人はテクロドを踏みつけ、主人公にも向かってきた<br>その番人を主人公が倒した", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_TOWER, S5_DEVICE, S5_SEED, S5_EMBRYO, S5_WHO, S5_STOMP, S5_FAIL, S5_NEXT, S5_WHY, S5_WIN, S5_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。オーナー 12-22「空白多くない？」)。
# 章の扉だけは止めを残す (扉は 3.5 秒)。
from fit import fit  # noqa: E402

fit(SLIDES, {'5-00-door': 0.2})  # 扉の後で 0.63 秒になったので 0.2 秒。 扉の止めも 0.3 秒まで (オーナー 12-23「1分7秒のとこ」= 扉の 1 秒の無音)
