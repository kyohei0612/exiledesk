"""章 4 先人の四つの切り札 (script-ch4.md、22 行、12-22 本筋 1 本・易しい版を約 1 分 50 秒にふくらませた)。言う事は 1 つ: 先人の切り札は四つで、魔獣も『武器』もその一つだった。
切り札は四つ → 二つ目 魔獣・三つ目『武器』→ 魔獣と『武器』(安全装置) → 四つ目 炎の種子 → 負ける寸前・盤面を白紙に →
今の人たちは生き残り → テクロドがうばった訳 → 一つ目は塔とつながる → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, scene, slides_of, stamp, who_box

S = slides_of("4")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "先人の四つの切り札", "魔獣も『武器』も", GOLD))

S4_FOUR = S("4-01-four", "切り札は四つ", 2, 3, lambda w: [
    scene("divinity", dim=0.72),
    box("切り札は四つ", 160, 220, 900, color=GOLD, size=64, sub="死なない軍勢との戦争のために", L=0, o=w(0, "四つ", -0.3), se="plaque"),
    face(DORY, "ドリヤニ", "大昔の魔術師", 1360, 220, w=400, h=260, color=PURP, L=0, o=w(0, "ドリヤニ", -0.3)),
    stamp("四つも！？", 700, 580, size=60, color=PINK, L=1, o=0.2)])

S4_TABLE = S("4-02-table", "二つは、もう知っている物", 4, 5, lambda w: [
    scene("divinity", dim=0.75),
    chip("一つ目 ＝ ？", 160, 220, GOLD, size=40, L=0, o=1.0),
    chip("二つ目 ＝ 魔獣", 540, 220, RED, fg="#fff", size=40, L=0, o=w(0, "二つ目", -0.3)),
    chip("三つ目 ＝『武器』", 920, 220, BLUE, size=40, L=0, o=w(0, "三つ目", -0.3)),
    chip("四つ目 ＝ ？", 1360, 220, GREEN, size=40, L=0, o=1.0),
    quote("二つ目が魔獣だった。三つ目が『武器』だった", "ドリヤニ", 160, 340, 1600, size=44, L=0, o=w(0, "ドリヤニいわく", -0.4)),
    stamp("先人が作った！？", 700, 600, size=56, L=1, o=0.2)])

S4_BEAST = S("4-03-beast", "魔獣と『武器』", 6, 8, lambda w: [
    scene("gatesbeast", dim=0.72),
    face("act_1_hoodedone", "シン", "神様", 160, 220, w=300, h=220, color=BLUE, L=0, o=w(0, "シン", -0.3)),
    chip("二つ目 ＝ 魔獣 (シンが生んだ怪物)", 520, 230, RED, fg="#fff", size=40, L=0, o=w(0, "魔獣は", -0.3)),
    chip("三つ目 ＝『武器』(その魔獣をこわした)", 520, 330, BLUE, size=40, L=0, o=w(0, "『武器』は", -0.3)),
    quote("魔獣を破壊するという唯一の目的のために設計されたようだ", "ドリヤニ", 520, 450, 1260, size=38, L=1, o=w(1, "魔獣を破壊", -0.4)),
    chip("『武器』＝ 魔獣を止める安全装置", 520, 680, GOLD, size=42, L=2, o=w(2, "安全装置", -0.3))])

S4_FIRE = S("4-04-fire", "四つ目", 9, 11, lambda w: [
    scene("townfire", dim=0.72),
    box("四つ目 ＝ 炎の種子", 160, 220, 900, color=RED, size=60, sub="世界を丸ごと焼く炎", L=0, o=1.0, se="plaque"),
    quote("全てを破壊するために作られたのだ、<br>どこかで何人かの人類が生き延びるという僅かな可能性にかけて", "ドリヤニ", 160, 440, 1600, size=36,
          L=1, o=w(1, "全てを", -0.4)),
    stamp("自分たちまで！？", 1200, 260, size=56, L=2, o=0.2)])

S4_LOSE = S("4-05-lose", "負ける寸前", 12, 13, lambda w: [
    scene("abyssalloadingscreen", dim=0.72),
    chip("先人は、死なない軍勢に負ける寸前だった", 160, 220, GREEN, size=42, L=0, o=1.0),
    quote("生者の世界の敗北は決していた", "ドリヤニ", 160, 340, 1100, size=44, L=0, o=w(0, "生者の", -0.4)),
    quote("先人たちは唯一打てる手を打った……<br>盤面を白紙に戻したのだ", "ドリヤニ", 160, 540, 1300, size=40, L=1, o=w(1, "先人たちは", -0.4))])

S4_RESET = S("4-06-reset", "盤面を白紙に", 14, 16, lambda w: [
    scene("townfire", dim=0.75),
    box("盤面を白紙に戻す", 160, 220, 1000, color=GOLD, size=56, sub="駒を全部どけて、何もない所からやり直す", L=0, o=1.0, se="plaque"),
    stamp("やり直し", 1320, 250, size=60, color=GOLD, L=1, o=w(1, "無かったこと", -0.2)),
    chip("世界ごと焼いて、勝ち負けを無かったことに", 160, 440, RED, fg="#fff", size=40, L=1, o=w(1, "世界ごと", -0.3)),
    quote("もしもそれがかつて使われたのであれば、その遺産が私たちだ", "ドリヤニ", 160, 560, 1600, size=38, L=2, o=w(2, "もしも", -0.4))])

S4_WHY = S("4-07-why", "テクロドがうばった訳", 17, 20, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=340, h=150, color=GREEN, L=0, o=1.0),
    quote("再び勝利を無かったことにされぬよう、<br>その手段を盤上から取り除きたがっているだろう", "ドリヤニ", 560, 220, 1220, size=36, L=1, o=w(1, "再び", -0.4)),
    chip("二度と焼かれないように", 560, 480, GREEN, size=44, L=2, o=w(2, "二度と", -0.3)),
    chip("自分たちで使うかも", 1160, 480, RED, fg="#fff", size=44, L=2, o=w(2, "自分たちで使う", -0.3)),
    stamp("大変！", 760, 620, size=60, L=3, o=0.2)])

S4_FIRST = S("4-08-first", "一つ目", 21, 21, lambda w: [
    scene("divinity", dim=0.62),
    box("一つ目の切り札", 160, 220, 900, color=BLUE, size=60, sub="まだなぞのまま", L=0, o=max(1.0, w(0, "一つ目", -0.3)), se="plaque"),
    quote("だが一つ目は……あの中央の塔と関連している。<br>その真の意味は未だ明らかになっていない", "ドリヤニ", 160, 470, 1500, size=38, L=0, o=w(0, "だが", -0.4))])

S4_SUM = S("4-09-sum", "", 22, 22, lambda w: [recap("先人の切り札は四つ<br>魔獣・『武器』・炎の種子・塔とつながる一つ目", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_FOUR, S4_TABLE, S4_BEAST, S4_FIRE, S4_LOSE, S4_RESET, S4_WHY, S4_FIRST, S4_SUM]

# 札を読み切れるよう、最後の台詞の後に絵を止める秒 (オーナー 12-22「スライドが速すぎるところがある」)。
# 目安: 字の多い札は出てから max(3 秒, 字数/7 秒)、章の扉は 3.5 秒、上限 2 秒 (3 段の絵は 3.5 秒)。
TAILS = {"4-00-door": 1.1, "4-03-beast": 0.9, "4-05-lose": 1.1, "4-06-reset": 1.0, "4-08-first": 1.2}
for _s in SLIDES:
    _s.tail = TAILS.get(_s.id, _s.tail)
