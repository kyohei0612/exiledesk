"""章 5 アビスと魂の井戸 (script-ch5.md、18 行、12-22 ざっと形に縮めた版)。アクト 1・2 のクエスト → 井戸の出会い → 光なき者 → 彷徨う化け物 → テクロドとは別 →
クーラマクとリッチの王 → アビサルパワー → 亀裂 → 招待状 → キーのボス クーラマクの器 (3 段、README 13) → まだ井戸の下 (と読める) → まとめ。
ヴァンドロスとタスガルは亀裂の先で倒すだけのボス (名前だけ、3 段も絵も無し)。テクロドは絵が無いので影絵の札 (オーナー 12-22「特にテクロドが誰かわからんし」)。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, boss, box, chdoor, chip, face, game, quote, recap, scene, slides_of, who_box

S = slides_of("5")
PURP = "#9a6ad0"
SIN, LURK = "act_1_hoodedone", "png/poe2_league_lurkingcreature.png"
VESSEL = "video-endgame/bosses/eg_VesselKulemak.jpg"


def lurk(x: int, y: int, w: int = 300, h: int = 220, desc: str = "", **kw) -> str:
    """彷徨う化け物の顔。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 0.3)
    return face("", "彷徨う化け物", desc, x, y, w=w, h=h, file=LURK, color=GREEN, **kw)


CAST5 = [(SIN, "シン", "フードを<br>かぶった者", BLUE), (LURK, "彷徨う化け物", "魂の井戸の<br>化け物", GREEN)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "アビスと魂の井戸", "アクトから続く筋", GREEN))

S5_ACT = S("5-01-act", "アビスの筋", 2, 3, lambda w: [*cast_strip(CAST5),
    scene("wellofsouls", dim=0.7),
    box("アビスの筋", 160, 220, 900, color=GREEN, size=60, sub="同じアビサルのお話。でも本筋とは別の筋", L=0, o=w(0, "でも筋は", -0.3), se="plaque"),
    chip("アクトから始まっている", 1120, 270, GOLD, size=40, L=0, o=w(0, "アクトから", -0.3)),
    game("アクト 1「地面の裂け目」・アクト 2「魂の井戸」", 160, 470, 1600, size=40, quote="アビスの亀裂の発生源を探せ", L=1, o=w(1, "アクト 1", -0.3)),
    chip("光なきものの通路の先に、魂の井戸", 160, 700, GREEN, size=38, L=1, o=w(1, "光なきもの", -0.3))])

S5_MEET = S("5-02-meet", "井戸での出会い", 4, 5, lambda w: [
    scene("wellofsouls", dim=0.76),
    face(SIN, "シン", "フードをかぶった者", 160, 220, w=300, h=180, color=BLUE, L=0, o=0.6),
    quote("古の敵が戻ってきたか！<br>ふむ……だが此奴はなぜ襲いかかってこないのだ？", "フードをかぶった者", 500, 220, 1280, size=38, L=0, o=w(0, "古の敵", -0.4)),
    lurk(160, 560, h=150, L=1, o=0.2),
    quote("美徳の盗人！クーラマクの火花を盗みし者！", "彷徨う化け物", 500, 570, 1280, size=44, L=1, o=w(1, "美徳", -0.4))])

S5_ALLY = S("5-03-ally", "光なき者", 6, 6, lambda w: [
    scene("abyssalloadingscreen", dim=0.78),
    quote("遥か昔、私は数百年の間此奴らと戦い続けた同盟に力を貸していた", "フードをかぶった者", 160, 220, 1600, size=36, L=0, o=w(0, "遥か昔", -0.4)),
    quote("彼らは光なき者。アビサル。魂の井戸から生まれし者だ", "フードをかぶった者", 160, 410, 1600, size=40, L=0, o=w(0, "彼らは", -0.4)),
    face(SIN, "シン", "", 160, 620, w=300, h=120, color=BLUE, L=0, o=1.0, fx="fade"),
    lurk(500, 620, w=300, h=120, L=0, o=w(0, "彼らは", -0.3), fx="fade")])

S5_LURK = S("5-04-lurk", "彷徨う化け物", 7, 7, lambda w: [
    scene("wellofsouls", dim=0.76),
    lurk(160, 220, w=380, h=320, desc="魂の井戸にいる", o=w(0, "彷徨う", -0.3), se="plaque"),
    quote("害意はない。我は見て待つ。我は仕える", "彷徨う化け物", 600, 260, 1180, size=44, L=0, o=w(0, "害意", -0.4))])

S5_TEK = S("5-05-tekrod", "テクロドとは別", 8, 9, lambda w: [
    chip("井戸の化け物 ＝ テクロド？", 160, 220, PINK, size=44, L=0, o=1.0, out_L=1),
    lurk(160, 330, w=360, h=200, L=1, o=w(1, "彷徨う", -0.3)),
    who_box("テクロド", "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード", 560, 330, w=380, h=200, color=RED, L=1, o=w(1, "テクロドのこと", -0.3)),
    quote("テクロド……<br>裏切り者。簒奪者。追放者", "彷徨う化け物", 980, 330, 800, size=40, L=1, o=w(1, "テクロド……", -0.4)),
    box("テクロドとは別の者", 980, 600, 800, color=RED, size=48, L=1, o=w(1, "テクロドは、前編", -0.3), se="plaque")])

S5_KING = S("5-06-king", "アビサルの王", 10, 10, lambda w: [
    scene("wellofsouls", dim=0.78),
    quote("クーラマクは全ての下の主に仕えている。<br>リッチの王たちはクーラマクに仕えている", "彷徨う化け物", 160, 220, 1600, size=40, L=0, o=w(0, "クーラマクは", -0.4)),
    lurk(160, 500, h=200, L=0, o=0.6),
    box("アビサルの上には王がいる", 540, 520, 1100, color=GOLD, size=48, L=0, o=w(0, "クーラマクは", 0.6), se="plaque", fx="up")])

S5_EG = S("5-07-eg", "エンドゲームでは", 11, 11, lambda w: [
    scene("abyssalloadingscreen", dim=0.76),
    game("クエスト「アビサルパワー」", 160, 220, 1600, size=44, L=0, o=max(1.0, w(0, "エンドゲームでは", -0.3)), se="plaque"),
    lurk(160, 420, h=200, L=0, o=w(0, "化け物は", -0.3)),
    quote("光無き者は震える地を使い……上に大きな傷を開いた<br>傷を……閉じるのだ", "彷徨う化け物", 500, 420, 1280, size=36, L=0, o=w(0, "光無き者", -0.4))])

S5_RIFT = S("5-08-rift", "アビサルの亀裂", 12, 12, lambda w: [
    scene("abyssalloadingscreen", dim=0.78),
    game("北・南・東の 3 か所", 160, 220, 1600, size=40, quote="アビサルの亀裂を閉じろ", head="クエストの言葉", L=0, o=w(0, "北・南・東", -0.3), se="plaque"),
    chip("亀裂の先で倒す", 160, 490, GOLD, size=40, L=0, o=w(0, "亀裂の先", -0.3)),
    box("ブラックブラッドのエンスレイバー<br>ヴァンドロス", 160, 590, 760, color=RED, size=36, L=0, o=w(0, "ブラックブラッド", -0.3)),
    box("光を飲み込むもの<br>タスガル", 1000, 590, 760, color=RED, size=36, L=0, o=w(0, "光を飲み込む", -0.3))])

S5_INVITE = S("5-09-invite", "クーラマクの招待状", 13, 13, lambda w: [
    scene("wellofsouls", dim=0.76),
    game("", 160, 220, 1600, size=40, quote="クーラマクの招待状を拾え", head="クエストの言葉", L=0, o=max(1.0, w(0, "クーラマクの招待状", -0.3)), se="plaque"),
    lurk(160, 420, h=200, L=0, o=w(0, "化け物いわく", -0.3)),
    quote("クーラマクが呼んでいる。聞こえるか？", "彷徨う化け物", 500, 440, 1280, size=46, L=0, o=w(0, "化け物いわく", 0.0))])

S5_BOSS = S("5-10-boss", "ボス クーラマクの器", 14, 15, lambda w: [
    scene("wellofsouls", dim=0.8),
    *boss(VESSEL, "クーラマクの器", "クーラマク本人ではなく、その「器」", "クーラマクの招待状で<br>魂の井戸へ呼ばれた",
          "「彼には火花がない。<br>クーラマクは力を必要としている」",
          ((0, w(0, "クーラマクの器", -0.3)), (0, w(0, "本人じゃなくて", 0.0)), (1, w(1, "器……", -0.3))))])

S5_WAKE = S("5-11-wake", "クーラマクは、まだ", 16, 17, lambda w: [
    scene("wellofsouls", dim=0.76),
    chip("クーラマクは、まだどこかに？", 160, 220, PINK, size=44, L=0, o=1.0),
    quote("クーラマクが目覚めつつある。クーラマクは再び成長している<br>再び対峙することになる", "彷徨う化け物", 160, 340, 1600, size=38, L=1,
          o=w(1, "クーラマクが目覚め", -0.4)),
    box("クーラマク本人は、まだ井戸の下にいる (と読める)", 160, 620, 1600, color=PURP, size=44, L=1, o=w(1, "本人は", -0.3), se="plaque")])

S5_SUM = S("5-12-sum", "", 18, 18, lambda w: [recap("アビスはアクトから続く別の筋<br>魂の井戸の下にクーラマクがいて、倒したのはまだ器だけ", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_ACT, S5_MEET, S5_ALLY, S5_LURK, S5_TEK, S5_KING, S5_EG, S5_RIFT, S5_INVITE, S5_BOSS, S5_WAKE, S5_SUM]
