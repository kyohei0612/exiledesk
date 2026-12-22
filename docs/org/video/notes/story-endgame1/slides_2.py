"""章 2 テクロドが目覚める (script-ch2.md、25 行、12-22 本筋 1 本・易しい版、「12分やろ？」で約 1:50 に)。言う事は 1 つ: 先人の砦で、閉じこめられていたテクロドを出してしまう。
先人の塔 → とりあえず動かす (主人公があきれる・現場の判断) → 塔を動かす (ゲームでは) → 先人の城塞が現れる → 霊脈がつながる・知識
→ 床の絵 (包囲) → ひつぎ → テクロド (影絵の札、h 150 以上) → リッチ → ドリヤニ → アビサルという死なない軍勢・棺桶 → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, game, quote, recap, scene, slides_of, stamp, who_box

S = slides_of("2")
PURP = "#9a6ad0"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "テクロドが目覚める", "先人の砦で", GREEN))

S2_TOWER = S("2-01-tower", "先人の塔", 2, 3, lambda w: [
    scene("divinity", dim=0.7),
    box("先人", 160, 220, 900, color=GREEN, size=64, sub="ずっと大昔の人たち (魔獣よりも古い)", L=0, o=1.0, se="plaque"),
    chip("光った塔 ＝ 先人が建てた塔", 1120, 260, GOLD, size=40, L=0, o=w(0, "建てた", -0.3)),
    quote("我々が見たことのある他のどんなものよりも古い", "ドリヤニ", 160, 480, 1300, size=46, L=1, o=w(1, "我々が", -0.4)),
    chip("大昔から来たドリヤニにとってさえ 古い", 160, 700, PURP, fg="#fff", size=40, L=1, o=w(1, "さえ", -0.3))])

S2_START = S("2-02-start", "塔に着いたら", 4, 5, lambda w: [
    scene("divinity", dim=0.78),
    chip("塔に着いたら、どうする？", 160, 220, PINK, size=44, L=0, o=1.0),
    quote("起動し、その結果を研究してみるべきだ", "ドリヤニ", 160, 340, 1200, size=48, L=1, o=w(1, "起動し", -0.4), se="plaque"),
    chip("何の塔かも分からないのに 動かしちゃう", 160, 600, RED, fg="#fff", size=44, L=1, o=w(1, "何の塔", -0.3))])

S2_TOUCH = S("2-03-touch", "現場の判断", 6, 8, lambda w: [
    scene("divinity", dim=0.8),
    quote("何をするのかわからないまま<br>見つけたもの全てを触っていくのかしら？", "主人公", 160, 220, 1100, size=40, L=0, o=max(1.0, w(0, "何をする", -0.4))),
    quote("これは……現場の判断だ", "ドリヤニ", 160, 520, 900, size=48, L=1, o=w(1, "これは", -0.4), se="plaque"),
    stamp("無茶！", 1300, 560, size=72, L=2, o=w(2, "無茶", -0.3))])

S2_FORT = S("2-04-fort", "先人の城塞", 9, 10, lambda w: [
    scene("castleloadingscreen"),
    game("マップを回りながら、塔を一つずつ動かしていく", 160, 220, 1300, size=42, L=0, o=max(1.0, w(0, "ゲームでは", -0.3))),
    chip("二つ目の塔を動かすと……", 160, 420, PURP, fg="#fff", size=42, L=1, o=w(1, "二つ目", -0.3)),
    box("先人の城塞", 160, 540, 900, color=GOLD, size=64, sub="何もなかった所に現れた、巨大な砦", L=1, o=w(1, "城塞", -0.3), se="plaque")])

S2_LEY = S("2-05-ley", "全部がつながる砦", 11, 12, lambda w: [
    scene("castleloadingscreen", dim=0.74),
    quote("全ての霊脈は城塞に繋がっている", "ドリヤニ", 160, 220, 1000, size=48, L=0, o=w(0, "全ての", -0.4), se="plaque"),
    chip("塔も地下の道も、全部この砦へ", 1200, 260, GREEN, size=40, L=0, o=w(0, "塔も", -0.3)),
    quote("想像してみろ、<br>あの城塞にどれほどの知識があるだろうか！", "ドリヤニ", 160, 470, 1200, size=42, L=1, o=w(1, "想像して", -0.4)),
    chip("大はしゃぎ", 1440, 560, GOLD, size=48, L=1, o=w(1, "大はしゃぎ", -0.3))])

S2_MURAL = S("2-06-mural", "床の絵", 13, 15, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    chip("中には何があった？", 160, 220, PINK, size=44, L=0, o=1.0),
    quote("この絵、美しく死で飾られているわ。何だと思う？", "主人公", 160, 330, 1300, size=44, L=1, o=w(1, "この絵", -0.4), se="plaque"),
    quote("城塞が包囲されているな", "ドリヤニ", 160, 570, 900, size=48, L=2, o=w(2, "城塞が", -0.4)),
    chip("大昔、砦は敵に取り囲まれていた", 1100, 640, RED, fg="#fff", size=40, L=2, o=w(2, "取り囲まれて", -0.3))])

S2_OPEN = S("2-07-open", "砦の真ん中で", 16, 18, lambda w: [
    scene("abyssalloadingscreen"),
    box("ひつぎのような物を開けてしまう", 160, 220, 1000, color=GREEN, size=44, L=0, o=1.0, se="plaque"),
    who_box("テクロド", TEK, 1380, 220, w=400, h=150, color=GREEN, L=1, o=w(1, "テクロド", -0.3)),
    chip("「ついに……自由だ！」", 160, 345, RED, fg="#fff", size=42, L=1, o=w(1, "ついに", -0.4)),
    box("死霊の王テクロド", 160, 460, 1000, color=GREEN, size=52, L=1, o=w(1, "死霊の王", -0.3)),
    stamp("出しちゃった！", 900, 680, size=52, L=2, o=0.2)])

S2_LICH = S("2-08-lich", "リッチ", 19, 20, lambda w: [
    scene("abyssalloadingscreen", dim=0.76),
    chip("テクロドは、そのまま去っていく", 160, 220, PURP, fg="#fff", size=42, L=0, o=1.0),
    quote("リッチだわ！もう、どうして逃げちゃうのよ？", "主人公", 160, 330, 1200, size=46, L=0, o=w(0, "リッチだわ", -0.4)),
    box("リッチ ＝ 死んだあとも動き続ける魔術師", 160, 570, 1300, color=GREEN, size=48, sub="テクロドは、その王様",
        L=1, o=w(1, "リッチは", -0.3), se="plaque")])

S2_FREE = S("2-09-free", "閉じこめられていた", 21, 22, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=360, h=150, color=GREEN, L=0, o=1.0),
    quote("先人たちは奴の体だけでなく魂をも囚えていたようだ……<br>そして我々が奴を解放してしまった", "ドリヤニ", 580, 230, 1200, size=32,
          L=0, o=w(0, "先人たちは", -0.4), se="plaque"),
    chip("なんで閉じこめられていた？", 580, 560, PINK, size=44, L=1, o=0.2)])

S2_ARMY = S("2-10-army", "死なない軍勢", 23, 24, lambda w: [
    scene("castleloadingscreen", dim=0.78),
    box("アビサル ＝ 死なない軍勢", 160, 220, 1100, color=RED, size=52, sub="大昔に先人と戦争をしていた (テクロドもその一人)",
        L=0, o=1.0, se="plaque"),
    chip("床の絵の敵 ＝ この軍勢", 1300, 250, GOLD, size=40, L=0, o=w(0, "床の絵", -0.3)),
    chip("だから先人が、ひつぎに閉じこめていた", 160, 480, GOLD, size=42, L=1, o=w(1, "だから", -0.3)),
    quote("何世代もの間、棺桶に封印されていたからだ", "ドリヤニ", 160, 600, 1200, size=44, L=1, o=w(1, "何世代", -0.4))])

S2_SUM = S("2-11-sum", "", 25, 25, lambda w: [recap("先人の砦で、閉じこめられていた<br>死霊の王テクロドを、うっかり出してしまった", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_TOWER, S2_START, S2_TOUCH, S2_FORT, S2_LEY, S2_MURAL, S2_OPEN, S2_LICH, S2_FREE, S2_ARMY, S2_SUM]

# 札を読み切れるよう、最後の台詞の後に絵を止める秒 (オーナー 12-22「スライドが速すぎるところがある」)。
# 目安: 字の多い札は出てから max(3 秒, 字数/7 秒)、章の扉は 3.5 秒、上限 2 秒 (3 段の絵は 3.5 秒)。
TAILS = {"2-00-door": 1.7, "2-01-tower": 1.8, "2-04-fort": 2.0, "2-06-mural": 1.4, "2-09-free": 0.6, "2-10-army": 0.8, "2-11-sum": 2.0}
for _s in SLIDES:
    _s.tail = TAILS.get(_s.id, _s.tail)
