"""章 1 ブリーチ — 守護者の修道院 (script-ch1.md、31 行)。言う事 = 主人公は夢見人の頼みでゼシュトを倒したが、
夢見人の本当の名はチャユラで、人を支配しようとしているとエイリスが明かす。
エイリスと炎の守護者 → ハイヴボーン → 修道院と夢見人のお告げ → ゲームでは (安定化・母胎ギフト・ブリーチの都市・供物) → 夢見人の復活
→ ゼシュトの生まれ (四人の王の融合の失敗) → 倒してもまた生まれる → ボス ゼシュト → どんでん返し「チャユラの歪んだ夢」→ クエスト完了 → まとめ。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, row, scene, slides_of, stamp
from kit import arrow

S = slides_of("1")
PURP, FLAME = "#9a6ad0", "#ff9a4a"
AILITH, DREAMER = "png/ailith.png", "league_chayula"
XESHT = "video-endgame/bosses/eg_Xesht.jpg"


def ailith(x: int = 160, y: int = 220, h: int = 300, **kw) -> str:
    return face("", "エイリス", "", x, y, w=300, h=h, file=AILITH, color=FLAME, **kw)


def dreamer(x: int = 160, y: int = 330, h: int = 240, name: str = "夢見人", desc: str = "", **kw) -> str:
    return face(DREAMER, name, desc, x, y, w=300, h=h, color=PURP, **kw)


CAST1 = [(AILITH, "エイリス", "炎の守護者の<br>創立者", FLAME), (DREAMER, "夢見人", "修道院で<br>眠る者", PURP)]
S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "ブリーチ", "守護者の修道院", FLAME))

S1_AILITH = S("1-01-ailith", "エイリスと炎の守護者", 2, 3, lambda w: [*cast_strip(CAST1),
    scene("breachhub", dim=0.74),
    ailith(160, 220, 300, L=0, o=1.0, se="plaque"),
    quote("我が名はエイリス、炎の守護者の創立者だ", "エイリス", 520, 240, 1300, size=46, L=0, o=max(1.0, w(0, "我が名", -0.4))),
    chip("創立者 ＝ はじめに作った人", 520, 480, GOLD, size=40, L=1, o=w(1, "創立者", -0.3)),
    chip("ブリーチ ＝ 別の世界とつながった裂け目", 520, 590, FLAME, size=40, L=1, o=w(1, "ブリーチ", -0.3))])

S1_HIVE = S("1-02-hive", "ハイヴボーン", 4, 6, lambda w: [
    scene("breachhub", dim=0.78),
    chip("裂け目から、何が来る？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("ハイヴボーン ＝ 別の世界の生き物", 160, 330, 1000, color=RED, size=48, L=1, o=w(1, "ハイヴボーン", -0.3), se="plaque"),
    chip("レイクラスト ＝ この世界の名前", 160, 470, GOLD, size=40, L=1, o=w(1, "レイクラスト", -0.3)),
    quote("彼らは一つの精神に支配されて動いており……<br>私たちの破滅を意味する", "エイリス", 160, 580, 1300, size=44, L=2, o=w(2, "彼らは", -0.4))])

S1_KEEP = S("1-03-keepers", "守護者の修道院", 7, 9, lambda w: [
    scene("breachhub", dim=0.74),
    box("炎の守護者 ＝ ハイヴボーンを止める集まり", 160, 220, 1200, color=FLAME, size=48, L=0, o=1.0, se="plaque"),
    chip("修道院 ＝ 祈りながら暮らす所", 160, 380, GOLD, size=40, L=0, o=max(1.0, w(0, "祈り", -0.3))),
    dreamer(160, 480, 220, L=1, o=0.2),
    quote("我らが眠る時、彼は我々に話しかけてくるのだ", "エイリス", 520, 500, 1300, size=44, L=1, o=w(1, "我らが", -0.4)),
    chip("お告げ ＝ 夢でくれる指図", 520, 720, PURP, fg="#fff", size=40, L=2, o=w(2, "お告げ", -0.3))])

S1_GIFT = S("1-04-gift", "ゲームでは まずブリーチを閉じる", 10, 12, lambda w: [
    scene("breachhub", dim=0.78),
    chip("ゲームでは、何をする？", 160, 220, PINK, size=44, L=0, o=1.0),
    game("マップのブリーチを安定化 ＝ 裂け目を落ち着かせて閉じる → 修道院へ", 160, 330, 1600, size=40, quote="ブリーチを安定化させろ", L=1, o=0.2),
    game("エイリスから母胎ギフトを受け取って、創生の樹 (不思議な木) で生まれさせる", 160, 590, 1600, size=40,
         quote="創生の樹で母胎ギフトを誕生させろ", L=2, o=0.2)])

S1_NEST = S("1-05-nest", "敵の巣へ", 13, 15, lambda w: [
    scene("breachhub", dim=0.78),
    game("ブリーチストーンで アトラスに「ブリーチの都市」を出す → 敵の巣へ攻めこむ", 160, 210, 1600, size=38,
         quote="ブリーチストーンを使用しアトラス上にブリーチの都市を公開しろ", L=0, o=1.0, se="plaque"),
    chip("巣の奥の大物を 二体倒す", 160, 450, RED, fg="#fff", size=42, L=1, o=w(1, "巣の奥", -0.3)),
    box("ブリーチロードの供物 ＝ 大物の肉のささげ物", 160, 560, 1000, color=GOLD, size=44, L=1, o=w(1, "供物", -0.3)),
    quote("私は……復活した", "夢見人", 1220, 450, 620, size=46, L=2, o=w(2, "私は", -0.4)),
    chip("夢見人が目を覚ます", 1220, 660, GREEN, size=40, L=2, o=w(2, "目を覚ます", -0.3))])

S1_WHO = S("1-06-who", "夢見人の話す敵", 16, 17, lambda w: [
    scene("breachhub", dim=0.78),
    chip("夢見人は、何者？", 160, 220, PINK, size=44, L=0, o=1.0),
    dreamer(160, 330, 260, L=1, o=0.2, se="plaque"),
    quote("ゾフ、エシュ、トゥル、そしてウール・ネトル……<br>我々の融合は失敗した", "夢見人", 520, 360, 1300, size=44, L=1, o=w(1, "ゾフ", -0.4))])


def king(name: str, x: int, **kw) -> str:
    return chip(name, x, 420, PURP, fg="#fff", size=40, **kw)


S1_XESHT = S("1-07-xesht", "ゼシュトの生まれ", 18, 19, lambda w: [
    scene("breachhub", dim=0.8),
    box("融合 ＝ 体を一つにまとめること", 160, 220, 900, color=PURP, size=48, L=0, o=1.0, se="plaque"),
    chip("夢見人は まとまる前に逃げた", 1120, 250, GOLD, size=40, L=0, o=w(0, "逃げた", -0.3)),
    king("ゾフ", 160, L=1, o=0.2),
    king("エシュ", 360, L=1, o=0.3),
    king("トゥル", 600, L=1, o=0.4),
    king("ウール・ネトル", 840, L=1, o=0.5),
    arrow(1200, 400, size=80, L=1, o=w(1, "ゼシュトとなった", -0.6)),
    box("ゼシュト", 1320, 400, 400, color=RED, size=52, L=1, o=w(1, "ゼシュトとなった", -0.4)),
    quote("だが彼らは……ゼシュトとなった", "夢見人", 160, 590, 1000, size=46, L=1, o=w(1, "だが", -0.4)),
    chip("混ざって 一つの化け物に", 1240, 630, RED, fg="#fff", size=40, L=1, o=w(1, "混ざって", -0.3))])

S1_AGAIN = S("1-08-again", "倒しても また生まれる", 20, 22, lambda w: [
    scene("breachhub", dim=0.8),
    chip("ゼシュトを倒せば、おしまい？", 160, 220, PINK, size=44, L=0, o=1.0),
    quote("ゼシュトを殺せば、やがて新たに生まれるだろう", "夢見人", 160, 330, 1300, size=46, L=1, o=w(1, "ゼシュトを殺せば", -0.4), se="plaque"),
    chip("だから 敵の世界で意思を砕く", 160, 520, RED, fg="#fff", size=40, L=1, o=w(1, "だから", -0.3)),
    game("供物の肉の力で 敵の世界「歪んだ領域」へ。エイリスと一緒に戦う", 160, 630, 1600, size=38,
         quote="エイリスと共にハイヴボーンと戦い道を切り開け", L=2, o=0.2)])

S1_BOSS = S("1-09-boss", "ボス 一つの我ら、ゼシュト", 23, 24, lambda w: [
    scene("breachhub", dim=0.82),
    face("", "一つの我ら、ゼシュト", "ボス", 160, 230, w=560, h=440, file=XESHT, color=RED, fit="center/contain", L=0, o=1.0, se="plaque"),
    row("誰？", "四人の王が混ざった化け物<br>ハイヴボーンを動かす頭 (と読める)", 230, GOLD, x=780, w=1000, L=0, o=max(1.0, w(0, "王たち", -0.3))),
    row("なぜ戦う？", "夢見人の頼み<br>倒してもまた生まれるので、意思を砕く", 440, RED, x=780, w=1000, L=0, o=max(1.2, w(0, "ハイヴボーン", -0.3))),
    row("倒すと", "「終わった！ゼシュトは……滅びた！」<br>守護者たちが主人公をたたえる", 650, GREEN, x=780, w=1000, L=1, o=w(1, "倒すと", -0.3))])

S1_TWIST = S("1-10-twist", "どんでん返し", 25, 27, lambda w: [
    scene("breachhub", dim=0.82),
    chip("これで めでたし？", 160, 220, PINK, size=44, L=0, o=1.0),
    ailith(160, 330, 240, L=1, o=0.2),
    quote("夢見人は真実を話していない", "エイリス", 520, 340, 1200, size=46, L=1, o=w(1, "夢見人は真実", -0.4), se="plaque"),
    quote("奴らが我々を喰らおうとする一方で、<br>彼は我々を支配しようとしている", "エイリス", 520, 540, 1200, size=42, L=2, o=w(2, "奴らが", -0.4)),
    chip("支配 ＝ 思いどおりに動かすこと", 160, 770, GOLD, size=40, L=2, o=w(2, "支配は", -0.3))])

S1_DREAM = S("1-11-dream", "チャユラの歪んだ夢", 28, 30, lambda w: [
    scene("breachhub", dim=0.82),
    quote("生命活動はしていても、生きてはいない", "エイリス", 160, 220, 1000, size=44, L=0, o=1.0, se="plaque"),
    chip("考えない働き蜂のように", 1220, 250, GOLD, size=40, L=0, o=max(1.0, w(0, "働き蜂", -0.3))),
    quote("それが……チャユラの歪んだ夢なのだ", "エイリス", 160, 410, 1000, size=48, L=1, o=w(1, "それが", -0.4)),
    dreamer(1220, 380, 200, name="チャユラ", desc="夢見人の本当の名前", L=1, o=w(1, "チャユラは", -0.3)),
    game("エイリスを見つけて話す", 160, 610, 1000, size=38, quote="エイリスは夢見人は見かけ通りの存在でない可能性があると告げた", L=2, o=0.2),
    stamp("クエスト完了", 1260, 740, size=56, color=GREEN, L=2, o=w(2, "完了", 0.0))])

S1_SUM = S("1-12-sum", "", 31, 31, lambda w: [recap("夢見人のためにゼシュトを倒したが<br>夢見人の正体はチャユラ。人を支配しようとしている", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_AILITH, S1_HIVE, S1_KEEP, S1_GIFT, S1_NEST, S1_WHO, S1_XESHT, S1_AGAIN, S1_BOSS, S1_TWIST, S1_DREAM, S1_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {"1-00-door": None})
