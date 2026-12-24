"""章 1 アビス — 魂の井戸 (script-ch1.md、17 行)。言う事 = 井戸の底でクーラマクの器を倒したが、王のクーラマク本人は目覚めつつある。
アビスと魂の井戸 → シンとアビサル → クーラマク → 彷徨う化け物の頼み → 傷と招待状 → ボス クーラマクの器 → 倒すと → まとめ。
元 = story-endgame3/slides_5.py を縮めた。キーのボス = クーラマクの器 (裂け目の奥の 2 人は名前を出さない)。"""

from kit import GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, row, scene, slides_of, who_box

S = slides_of("1")
PURP = "#9a6ad0"
SIN, LURK = "png/poe2_endgame_sinnohood.png", "png/poe2_league_lurkingcreature.png"
VESSEL = "video-endgame/bosses/eg_VesselKulemak.jpg"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "アビス", "魂の井戸", PURP))

S1_WELL = S("1-01-well", "魂の井戸", 2, 3, lambda w: [
    scene("abyssalloadingscreen", dim=0.62),
    box("アビス ＝ 地の底の世界", 160, 220, 900, color=PURP, size=50, L=0, o=0.1, se="plaque"),
    chip("アクト 2 で 地面の裂け目をたどる", 160, 390, GOLD, size=40, L=0, o=w(0, "アクト", -0.3)),
    box("魂の井戸", 1180, 220, 560, color=GOLD, size=56, sub="深い穴", L=0, o=w(0, "魂の井戸", -0.3)),
    face("", "シン", "なぞの人", 160, 480, w=280, h=220, file=SIN, color=PURP, L=1, o=0.2, fx="fade"),
    quote("彼らは光なき者。アビサル。<br>魂の井戸から生まれし者だ", "シン", 500, 500, 1300, size=46, L=1, o=w(1, "彼らは", -0.4))])

S1_KING = S("1-02-kulemak", "アビサルとクーラマク", 4, 5, lambda w: [
    scene("abyssalloadingscreen", dim=0.62),
    box("アビサル ＝ 井戸から生まれる、死なない軍勢", 160, 220, 1400, color=PURP, size=46, L=0, o=0.1, se="plaque"),
    who_box("クーラマク", "親玉", 160, 380, w=300, h=220, color=RED, L=0, o=w(0, "親玉", -0.3)),
    quote("リッチの王、不死を極めし者、クーラマクだ", "シン", 520, 400, 1300, size=44, L=0, o=w(0, "リッチの王", -0.4)),
    chip("リッチ ＝ 死んだあとも動く魔術師", 520, 610, GOLD, size=40, L=1, o=w(1, "リッチ", -0.3)),
    chip("クーラマク ＝ リッチの王たちを従える王", 520, 720, RED, fg="#fff", size=40, L=1, o=w(1, "従える", -0.3))])

S1_LURK = S("1-03-creature", "彷徨う化け物", 6, 8, lambda w: [
    scene("abyssalloadingscreen", dim=0.62),
    chip("エンドゲームでは、だれが頼む？", 160, 220, PINK, size=44, L=0, o=0.1),
    face("", "彷徨う化け物", "", 160, 330, w=300, h=260, file=LURK, color=PURP, L=1, o=0.2, se="plaque"),
    quote("害意はない。我は見て待つ。我は仕える", "彷徨う化け物", 520, 340, 1300, size=46, L=1, o=w(1, "害意", -0.4)),
    chip("アビサルの下僕", 520, 560, GOLD, size=40, L=1, o=w(1, "下僕", -0.3)),
    quote("美徳の盗人！クーラマクの火花を盗みし者！", "彷徨う化け物 (シンを見て)", 520, 650, 1300, size=42, L=2, o=w(2, "美徳", -0.4))])

S1_WOUND = S("1-04-wound", "化け物の頼み", 9, 10, lambda w: [
    scene("abyssalloadingscreen", dim=0.62),
    quote("傷を……閉じるのだ", "彷徨う化け物", 160, 220, 760, size=48, L=0, o=0.1),
    chip("傷 ＝ 地面の大きな裂け目", 1000, 240, GOLD, size=40, L=0, o=w(0, "傷 ＝", -0.3)),
    chip("魂があふれて 井戸が育ってしまう", 1000, 350, RED, fg="#fff", size=40, L=0, o=w(0, "魂が", -0.3)),
    box("クーラマクの招待状", 160, 520, 760, color=GOLD, size=50, L=1, o=w(1, "招待状", -0.3), se="plaque"),
    quote("クーラマクが呼んでいる。<br>聞こえるか？", "彷徨う化け物", 1000, 500, 820, size=44, L=1, o=w(1, "化け物いわく", 0.0))])

S1_BOSS = S("1-05-boss", "ボス クーラマクの器", 11, 13, lambda w: [
    scene("abyssalloadingscreen", dim=0.62),
    chip("ボスは、クーラマク？", 160, 220, PINK, size=44, L=0, o=0.1),
    face("", "クーラマクの器", "ボス", 160, 320, w=520, h=330, file=VESSEL, color=RED, fit="center/contain", L=1, o=0.2, se="plaque"),
    row("誰？", "クーラマク本人ではなく<br>その入れ物 (器)", 330, GOLD, x=740, w=1040, L=1, o=w(1, "器 ＝", -0.3)),
    row("なぜ戦う？", "「長く、此方らは苦しみすぎた」<br>終わらない戦いを止めてほしい", 560, RED, x=740, w=1040, L=2, o=0.2)])

S1_AFTER = S("1-06-after", "倒すと", 14, 16, lambda w: [
    scene("abyssalloadingscreen", dim=0.62),
    chip("倒すと、どうなる？", 160, 220, PINK, size=44, L=0, o=0.1),
    row("倒すと", "「器……そう。彼には火花がない。<br>クーラマクは力を必要としている」", 330, GREEN, x=160, w=1500, L=1, o=w(1, "器……", -0.4)),
    quote("クーラマクが目覚めつつある", "彷徨う化け物", 160, 560, 960, size=48, L=2, o=w(2, "クーラマクが", -0.4)),
    chip("本人は これから目を覚ます", 1180, 600, RED, fg="#fff", size=40, L=2, o=w(2, "本人は", -0.3))])

S1_SUM = S("1-07-sum", "", 17, 17, lambda w: [recap("クーラマクの器は倒したが<br>王のクーラマク本人は、まだ目覚めつつある", L=0, o=0.3)])

SLIDES = [S1_DOOR, S1_WELL, S1_KING, S1_LURK, S1_WOUND, S1_BOSS, S1_AFTER, S1_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.2 秒 (扉の無音を詰める、endgame_contents の直し)。
from fit import fit  # noqa: E402

fit(SLIDES, {"1-00-door": 0.2})
