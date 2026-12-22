"""章 3 炎の種子をうばわれる (script-ch3.md、26 行、12-22 本筋 1 本・易しい版を約 2 分にふくらませた)。言う事は 1 つ: 砦の炎の切り札を、テクロドの側にうばわれる。
テクロドのねらい → 燃えるモノリス (ドリヤニ・アルヴァ) → 入口の石の記号 → ゲームでは (欠片) → 番人 (誰？) → 炎の種子 →
なぜ戦う？ → テクロドの声 (我々・主) → 倒すと (何者かが奪った) → リッチの王が持っていった → 3 段のまとめ (kit の boss) → まとめ。
キーのボス = 灰のアービター (README 13)。札の言葉は「番人」「切り札」。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, boss, box, chdoor, chip, face, game, quote, recap, row, scene, slides_of, stamp, who_box

S = slides_of("3")
ASH = "video-endgame/bosses/eg_ArbiterAsh.jpg"  # DaOpa のボスの頁の絵 (story-endgame2/boss-images.md)
DORY = "act_4_doryani"
ALVA = "png/alvaportrait.png"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"


def card(L: int = 0, o: float = 1.0) -> str:
    """左の小さいボスの札 (3 段の画面で同じ所に置く)。"""
    return face("", "番人", "灰のアービター", 160, 220, w=340, h=360, file=ASH, color=RED, L=L, o=o)


S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "炎の種子をうばわれる", "炎の柱の番人", RED))

S3_AIM = S("3-01-aim", "テクロドのねらい", 2, 3, lambda w: [
    scene("castleloadingscreen", dim=0.72),
    who_box("テクロド", TEK, 160, 270, w=340, h=150, color=GREEN, L=0, o=1.0),
    box("先人の切り札", 580, 220, 1180, color=GOLD, size=56, sub="先人が大昔の戦争のために作った、とっておきの力", L=0,
        o=w(0, "先人の切り札", -0.3), se="plaque"),
    chip("切り札は、どこにある？", 580, 480, PINK, size=44, L=1, o=0.2)])

S3_MONO = S("3-02-monolith", "燃えるモノリス", 4, 5, lambda w: [
    scene("monolith", dim=0.6),
    box("燃えるモノリス", 160, 220, 900, color=RED, size=60, sub="砦の真ん中の、空までとどく大きな炎の柱", L=0, o=w(0, "燃えるモノリス", -0.3), se="plaque"),
    face(DORY, "ドリヤニ", "大昔の魔術師", 1360, 220, w=400, h=240, color="#9a6ad0", L=1, o=0.2),
    quote("我の直感が、そこに到達すべき最初の者は<br>貴様だと告げている", "ドリヤニ", 160, 470, 1100, size=38, L=1, o=w(1, "我の直感", -0.4))])

S3_ALVA = S("3-03-alva", "急がないと", 6, 7, lambda w: [
    scene("monolith", dim=0.72),
    face("", "アルヴァ", "町の学者", 160, 220, w=360, h=260, color=BLUE, file=ALVA, L=0, o=max(1.0, w(0, "アルヴァ", -0.3))),
    quote("他にも見た者がいれば、<br>私たちより先に辿り着こうとしているでしょう", "アルヴァ", 580, 220, 1180, size=40, L=0, o=max(1.2, w(0, "他にも", -0.4))),
    stamp("先をこされる！", 760, 560, size=56, L=1, o=0.2)])

S3_GLYPH = S("3-04-glyph", "入口の石の記号", 8, 10, lambda w: [
    scene("monolith", dim=0.72),
    box("入口の石に、ふしぎな記号", 160, 220, 1000, color=GOLD, size=48, L=0, o=1.0, se="plaque"),
    quote("いくつかの記号は象形文字のようで、<br>門、焼死、そして重要な物を表しているようだ", "入口の石", 160, 400, 1600, size=38, L=1, o=0.1),
    chip("門", 160, 660, GOLD, size=44, L=2, o=w(2, "門と", -0.2)),
    chip("焼死 ＝ 焼け死ぬ", 320, 660, RED, fg="#fff", size=44, L=2, o=w(2, "焼け死ぬ", -0.2)),
    chip("大事な物が眠っている", 790, 660, BLUE, size=44, L=2, o=w(2, "大事な物", -0.2))])

S3_GAME = S("3-05-game", "炎の柱の扉", 11, 11, lambda w: [
    scene("monolith", dim=0.75),
    game("マップで「危機のフラグメント」という欠片を三つ集めて、炎の柱の扉を開ける", 160, 220, 1600, size=40, L=0, o=1.0, se="plaque")])

S3_WHO = S("3-06-who", "誰？", 12, 14, lambda w: [
    scene("monolith"),
    face("", "番人", "灰のアービター", 160, 230, w=440, h=440, file=ASH, color=RED, L=0, o=max(1.0, w(0, "灰のアービター", -0.3)), se="plaque"),
    chip("アービター ＝ 番人という意味", 700, 240, BLUE, size=44, L=0, o=max(1.2, w(0, "番人という", -0.3))),
    row("誰？", "先人が作った、切り札の番人", 360, GOLD, x=700, w=1080, L=2, o=w(2, "先人よ", -0.2)),
    quote("灰のアービターは産まれたのではなく、<br>育てられたのだと考えている", "ドリヤニ", 700, 520, 1080, size=36, L=2, o=w(2, "灰のアービターは", -0.4))])

S3_SEED = S("3-07-seed", "炎の種子", 15, 16, lambda w: [
    scene("monolith", dim=0.75),
    card(),
    box("炎の種子", 560, 220, 1000, color=RED, size=60, sub="番人が守っていた、燃える玉のような切り札", L=0, o=max(1.0, w(0, "炎の種子", -0.3)), se="plaque"),
    quote("炎の種子の守護者はその任務のために<br>意図的に作り出されたようだな", "ドリヤニ", 560, 450, 1220, size=36, L=1, o=0.1),
    chip("守るためだけに作られた番人", 560, 700, GOLD, size=42, L=1, o=w(1, "守るためだけ", -0.3))])

S3_WHY = S("3-08-why", "なぜ戦う？", 17, 18, lambda w: [
    scene("monolith", dim=0.75),
    card(),
    row("なぜ戦う？", "番人は、切り札に近づく者を通さない", 220, RED, x=560, w=1220, L=1, o=0.2, se="plaque"),
    chip("テクロドより先に、切り札へたどり着きたい", 560, 420, GREEN, size=42, L=1, o=w(1, "テクロドより先", -0.3))])

S3_VOICE = S("3-09-voice", "テクロドの声", 19, 21, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=340, h=150, color=GREEN, L=0, o=max(1.0, w(0, "テクロドの声", -0.3))),
    quote("かつて我々の破滅を意味した力が……<br>これからは主のものとなるのだ！", "テクロド (声)", 560, 220, 1220, size=38, L=0, o=max(1.2, w(0, "かつて", -0.4))),
    chip("我々 ＝ 死なない軍勢", 560, 500, GREEN, size=40, L=2, o=w(2, "死なない軍勢", -0.3)),
    chip("主 ＝ テクロドが仕える親玉", 560, 600, GOLD, size=40, L=2, o=w(2, "親玉", -0.3)),
    chip("炎 ＝ 昔、テクロドたちをほろぼしかけた力", 560, 700, RED, fg="#fff", size=40, L=2, o=w(2, "ほろぼしかけた", -0.3))])

S3_WIN = S("3-10-win", "倒すと", 22, 23, lambda w: [
    scene("monolith", dim=0.75),
    card(),
    row("倒すと", "番人は倒した。でも、炎の種子が消えた", 220, GREEN, x=560, w=1220, L=0, o=max(1.0, w(0, "倒したわ", -0.3)), se="plaque"),
    quote("戦いの終盤、何者かが炎の種子を奪ったようだ", "ドリヤニ", 560, 380, 1220, size=40, L=0, o=w(0, "戦いの終盤", -0.4)),
    stamp("横取り！？", 1260, 620, size=60, L=1, o=0.2)])

S3_TOOK = S("3-11-took", "うばったのは", 24, 24, lambda w: [
    scene("monolith", dim=0.75),
    quote("リッチの王が持っていってしまったのは控えめにいって不運だったな", "ドリヤニ", 160, 260, 1600, size=40, L=0, o=max(1.0, w(0, "リッチの王", -0.4))),
    chip("リッチの王 ＝ 死霊の王テクロド", 160, 480, GREEN, size=44, L=0, o=w(0, "不運だった", 0.2))])

S3_BOSS = S("3-12-boss", "灰のアービター", 25, 25, lambda w: [
    scene("monolith", dim=0.8),
    *boss(ASH, "灰のアービター", "先人が作った、切り札の番人", "切り札に近づく者を通さない", "炎の種子は、テクロドの手に",
          ((0, 1.0), (0, 1.4), (0, max(1.8, w(0, "テクロド", -0.2)))))])

S3_SUM = S("3-13-sum", "", 26, 26, lambda w: [recap("炎の柱の切り札「炎の種子」は<br>番人を倒したすきに、テクロドにうばわれた", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_AIM, S3_MONO, S3_ALVA, S3_GLYPH, S3_GAME, S3_WHO, S3_SEED, S3_WHY, S3_VOICE, S3_WIN, S3_TOOK, S3_BOSS, S3_SUM]

# 札を読み切れるよう、最後の台詞の後に絵を止める秒 (オーナー 12-22「スライドが速すぎるところがある」)。
# 目安: 字の多い札は出てから max(3 秒, 字数/7 秒)、章の扉は 3.5 秒、上限 2 秒 (3 段の絵は 3.5 秒)。
TAILS = {"3-00-door": 1.0, "3-01-aim": 1.1, "3-02-monolith": 0.6, "3-05-game": 2.0, "3-06-who": 1.2, "3-07-seed": 0.9, "3-09-voice": 1.3, "3-11-took": 2.0, "3-12-boss": 3.5, "3-13-sum": 1.1}
for _s in SLIDES:
    _s.tail = TAILS.get(_s.id, _s.tail)
