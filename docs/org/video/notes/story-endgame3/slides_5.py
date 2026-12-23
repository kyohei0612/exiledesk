"""章 5 アビスと魂の井戸 (script-ch5.md、34 行、12-23 に約 12 分の版へふくらませた)。言う事は 1 つ: 井戸の底でクーラマクの器を倒したが、王のクーラマク本人は井戸の下で目覚めつつある。
アビス ＝ 地の底 (本筋とは別、アクトから) → アクト 1・2 で魂の井戸へ → フードをかぶった者 ＝ シン → 化け物「火花を盗みし者」→ アビサル (テクロドも) →
言葉を教わる → 親玉クーラマク ＝ リッチの王たちを従える王 → 彷徨う化け物 (害意はない、主人公が主) → テクロドとは仲間じゃない →
アビサルパワー (傷 ＝ 裂け目を閉じる) → 招待状 → キーのボス クーラマクの器 (3 段、README 13) → 火花はコメントで聞く → 目覚めつつある → まとめ。
テクロド・シン・クーラマクは絵が無いので影絵の札 (✕ は打たない)。倒すだけのボス 2 人の名前は出さない。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, boss, box, chdoor, chip, face, game, quote, recap, scene, slides_of, who_box

S = slides_of("5")
PURP = "#9a6ad0"
LURK = "png/poe2_league_lurkingcreature.png"
VESSEL = "video-endgame/bosses/eg_VesselKulemak.jpg"


def lurk(x: int, y: int, w: int = 300, h: int = 220, desc: str = "", **kw) -> str:
    """彷徨う化け物の顔。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 0.3)
    return face("", "彷徨う化け物", desc, x, y, w=w, h=h, file=LURK, color=GREEN, **kw)


CAST5 = [("", "シン", "フードを<br>かぶった者", PURP), (LURK, "彷徨う化け物", "井戸の<br>化け物", GREEN), ("", "クーラマク", "アビサルの<br>王", GOLD)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "アビスと魂の井戸", "地の底のお話", GREEN))

S5_ABYSS = S("5-01-abyss2", "アビス", 2, 3, lambda w: [*cast_strip(CAST5),
    scene("wellofsouls", dim=0.6),
    box("アビス ＝ 地の底の世界", 160, 220, 1100, color=GREEN, size=56, sub="本筋とは別。アクトのうちから始まる", L=0, o=1.0, se="plaque"),
    game("アクト 1 で地面に裂け目 → アクト 2 で元をたどり「魂の井戸」へ", 160, 420, 1600, size=38,
         quote="アビスの亀裂の発生源を探せ。", L=1, o=0.2)])

S5_SIN = S("5-02-sin", "フードをかぶった者", 4, 5, lambda w: [
    scene("wellofsouls", dim=0.76),
    who_box("シン", "フードをかぶった者", 160, 220, w=340, h=220, color=PURP, L=0, o=1.0, se="plaque"),
    box("フードをかぶった者 ＝ シン", 560, 220, 1000, color=PURP, size=48, sub="アクト 1 から出てくる、なぞの人", L=0, o=w(0, "なぞの人", -0.3)),
    quote("古の敵が戻ってきたか！", "シン", 560, 420, 760, size=46, L=1, o=w(1, "古の敵", -0.4)),
    lurk(1380, 420, w=340, h=220, L=1, o=w(1, "化け物が", -0.3)),
    chip("でも、おそってこない", 560, 620, GREEN, size=42, L=1, o=w(1, "おそってこない", -0.3))])

S5_THIEF = S("5-03-thief", "火花を盗みし者", 6, 8, lambda w: [
    scene("wellofsouls", dim=0.78),
    lurk(160, 220, w=340, h=260, L=0, o=1.0),
    quote("美徳の盗人！<br>クーラマクの火花を盗みし者！", "彷徨う化け物", 560, 220, 1200, size=50, L=0, o=w(0, "美徳の盗人", -0.4), se="plaque"),
    chip("シンは、何かを盗んだ？", 560, 520, PINK, size=42, L=1, o=0.2),
    chip("シンは答えずに、化け物たちの話へ", 560, 630, PURP, fg="#fff", size=42, L=2, o=w(2, "答えずに", -0.3))])

S5_ABYSSAL = S("5-04-abyssal2", "アビサル", 9, 10, lambda w: [
    scene("abyssalloadingscreen", dim=0.76),
    quote("彼らは光なき者。アビサル。<br>魂の井戸から生まれし者だ", "シン", 160, 220, 1100, size=46, L=0, o=max(1.0, w(0, "彼らは", -0.4)), se="plaque"),
    box("アビサル ＝ 井戸から生まれる、死なない軍勢", 160, 480, 1100, color=GREEN, size=44, L=1, o=w(1, "井戸から", -0.3)),
    who_box("テクロド", "本筋のテクロドも<br>アビサルの一人", 1360, 220, w=380, h=200, color=RED, L=1, o=w(1, "本筋のテクロド", -0.3))])

S5_KING = S("5-05-king2", "アビサルの親玉", 11, 13, lambda w: [
    scene("wellofsouls", dim=0.8),
    quote("これで其方は彼らの言語を理解できる", "シン", 160, 220, 1100, size=42, L=0, o=1.0),
    quote("リッチの王、不死を極めし者、クーラマクだ", "シン", 160, 410, 1100, size=42, L=1, o=w(1, "リッチの王", -0.4), se="plaque"),
    who_box("クーラマク", "アビサルの王", 1360, 220, w=380, h=260, color=GOLD, L=1, o=w(1, "クーラマクだ", -0.3)),
    box("リッチ ＝ 死んだあとも動く魔術師", 160, 640, 1100, color=PURP, size=42, sub="クーラマクは、リッチの王たちを従える王", L=2, o=w(2, "リッチ", -0.3))])

S5_LURK = S("5-06-lurk2", "彷徨う化け物", 14, 16, lambda w: [
    scene("wellofsouls", dim=0.78),
    chip("その化け物は、敵じゃない？", 160, 220, PINK, size=42, L=0, o=1.0),
    lurk(160, 330, w=380, h=300, desc="井戸のおとなしい化け物", L=1, o=w(1, "彷徨う", -0.3), se="plaque"),
    quote("害意はない。我は見て待つ。我は仕える", "彷徨う化け物", 600, 330, 1180, size=44, L=1, o=w(1, "害意", -0.4)),
    chip("害意 ＝ 悪さをする気持ち", 600, 520, GOLD, size=40, L=2, o=w(2, "害意", -0.3)),
    quote("お前が主。いなくなるまで", "彷徨う化け物", 600, 630, 900, size=44, L=2, o=w(2, "お前が主", -0.4))])

S5_TEK = S("5-07-tekrod2", "テクロドとは", 17, 18, lambda w: [
    scene("abyssalloadingscreen", dim=0.8),
    chip("その化け物が、テクロド？", 160, 220, PINK, size=42, L=0, o=1.0),
    lurk(160, 330, w=340, h=200, L=1, o=0.2),
    who_box("テクロド", "本筋のアビサル", 540, 330, w=340, h=200, color=RED, L=1, o=w(1, "テクロドを", -0.3)),
    quote("テクロド……裏切り者", "彷徨う化け物", 940, 330, 840, size=48, L=1, o=w(1, "裏切り者", -0.4), se="plaque"),
    quote("テクロドは……主ではない", "彷徨う化け物", 940, 520, 840, size=48, L=1, o=w(1, "主ではない", -0.4))])

S5_APART = S("5-08-apart", "仲間じゃない", 19, 20, lambda w: [
    scene("abyssalloadingscreen", dim=0.8),
    who_box("テクロド", "", 160, 220, w=340, h=240, color=RED, L=0, o=1.0),
    quote("彼に……認められるために", "彷徨う化け物", 540, 220, 900, size=46, L=0, o=max(1.0, w(0, "彼に", -0.4))),
    chip("「彼」＝ クーラマク、と読める", 540, 450, GOLD, size=40, L=0, o=w(0, "彼はクーラマク", -0.3)),
    box("同じアビサルでも、仲間じゃない", 540, 620, 1100, color=RED, size=48, L=1, o=w(1, "仲間じゃない", -0.3), se="plaque")])

S5_QUEST = S("5-09-quest2", "傷を閉じる", 21, 23, lambda w: [
    scene("abyssalloadingscreen", dim=0.78),
    game("エンドゲームのクエスト「アビサルパワー」", 160, 220, 1600, size=40, quote="彷徨う化け物に話しかけろ", L=0, o=1.0, se="plaque"),
    quote("光無き者は震える地を使い……<br>上に大きな傷を開いた", "彷徨う化け物", 160, 440, 1000, size=40, L=1, o=w(1, "光無き者", -0.4)),
    quote("傷を……閉じるのだ", "彷徨う化け物", 1220, 440, 560, size=44, L=1, o=w(1, "傷を……", -0.4)),
    box("傷 ＝ 地面の大きな裂け目", 160, 680, 820, color=RED, size=42, L=2, o=w(2, "裂け目", -0.3)),
    chip("魂があふれて、井戸が育つ", 1040, 690, GREEN, size=40, L=2, o=w(2, "井戸が", -0.3))])

S5_CRACKS = S("5-10-cracks", "裂け目を閉じて回る", 24, 26, lambda w: [
    scene("wellofsouls", dim=0.8),
    game("北・南・東の三つの裂け目を閉じ、その奥のボスを二人倒す", 160, 220, 1600, size=40, quote="北のアビサルの亀裂を閉じろ", L=0, o=1.0, se="plaque"),
    chip("クーラマクの招待状", 160, 440, GOLD, size=42, L=1, o=w(1, "招待状", -0.3)),
    quote("クーラマクが呼んでいる。聞こえるか？", "彷徨う化け物", 640, 430, 1140, size=42, L=1, o=w(1, "呼んでいる", -0.4)),
    game("招待状を持って井戸の底へ → ボス「クーラマクの器」", 160, 640, 1600, size=40, L=2, o=w(2, "ゲームでは", -0.3))])

S5_BOSS = S("5-11-boss2", "ボス クーラマクの器", 27, 29, lambda w: [
    scene("wellofsouls", dim=0.8),
    *boss(VESSEL, "クーラマクの器", "器 ＝ 入れ物<br>クーラマク本人ではなく、その入れ物", "化け物の頼み<br>クーラマクの終わらない戦いを止める",
          "「器……そう。彼には火花がない」<br>クエスト完了",
          ((0, w(0, "クーラマク本人", -0.3)), (1, w(1, "此方ら", -0.3)), (2, w(2, "倒すと", -0.3))))])

S5_SPARK = S("5-12-spark", "火花のなぞ", 30, 31, lambda w: [
    scene("wellofsouls", dim=0.8),
    chip("シンが盗んだ火花？", 160, 220, PINK, size=42, L=0, o=1.0),
    quote("クーラマクの火花を盗みし者！", "彷徨う化け物 (アクト 2)", 160, 330, 800, size=40, L=0, o=1.2),
    quote("彼には火花がない", "彷徨う化け物 (器を倒すと)", 1000, 330, 780, size=40, L=0, o=1.4),
    chip("つながっていそう、と読める", 160, 560, GOLD, size=42, L=1, o=w(1, "つながって", -0.3)),
    box("わかる人はコメントで教えてね", 160, 680, 1100, color=GREEN, size=44, L=1, o=w(1, "わかる人", -0.3), se="plaque")])

S5_WAKE = S("5-13-wake", "目覚めつつある", 32, 33, lambda w: [
    scene("wellofsouls", dim=0.8),
    chip("クーラマクは、まだどこかに？", 160, 220, PINK, size=42, L=0, o=1.0),
    quote("クーラマクが目覚めつつある", "彷徨う化け物", 160, 310, 1000, size=46, L=1, o=w(1, "目覚めつつ", -0.4), se="plaque"),
    quote("再び対峙することになる", "彷徨う化け物", 160, 530, 1000, size=46, L=1, o=w(1, "再び", -0.4)),
    who_box("クーラマク", "アビサルの王", 1300, 220, w=420, h=280, color=GOLD, L=1, o=0.2),
    chip("本人は井戸の下にいる、と読める", 160, 760, GOLD, size=42, L=1, o=w(1, "本人は", -0.3))])

S5_SUM = S("5-14-sum2", "", 34, 34, lambda w: [recap("主人公は井戸の底でクーラマクの器を倒した<br>でも王のクーラマクは井戸の下で目覚めつつある", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_ABYSS, S5_SIN, S5_THIEF, S5_ABYSSAL, S5_KING, S5_LURK, S5_TEK, S5_APART, S5_QUEST, S5_CRACKS, S5_BOSS, S5_SPARK, S5_WAKE, S5_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {"5-00-door": None})
