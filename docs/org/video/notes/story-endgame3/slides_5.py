"""章 5 アビスと魂の井戸 (script-ch5.md、11 行、12-22 易しい版)。言う事 = 井戸の底でクーラマクの器を倒したが、王のクーラマク本人は目覚めつつある。
アビス ＝ 地の底 → アビサル (テクロドも) → 彷徨う化け物 → テクロドとは仲間じゃない → 王クーラマク → 裂け目を閉じて井戸の底へ →
キーのボス クーラマクの器 (3 段、README 13) → まとめ。テクロドは絵が無いので影絵の札 (✕ は打たない)。"""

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


CAST5 = [(LURK, "彷徨う化け物", "井戸の<br>化け物", GREEN), ("", "テクロド", "本筋の<br>アビサル", RED)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "アビスと魂の井戸", "地の底のお話", GREEN))

S5_ABYSS = S("5-01-abyss", "アビス", 2, 2, lambda w: [*cast_strip(CAST5),
    scene("wellofsouls", dim=0.6),
    box("アビス ＝ 地の底の世界", 160, 220, 1100, color=GREEN, size=56, L=0, o=1.0, se="plaque"),
    chip("アクト 2 で見つけた「魂の井戸」", 160, 400, GOLD, size=42, L=0, o=w(0, "アクト 2", -0.3)),
    chip("死なない化け物たちが生まれる", 160, 510, PURP, fg="#fff", size=42, L=0, o=w(0, "死なない", -0.3))])

S5_ABYSSAL = S("5-02-abyssal", "アビサル", 3, 3, lambda w: [
    scene("abyssalloadingscreen", dim=0.74),
    box("アビサル", 160, 220, 800, color=GREEN, size=64, sub="井戸から生まれる、死なない化け物たち", L=0, o=1.0, se="plaque"),
    who_box("テクロド", "本筋のテクロドも<br>アビサルの一人", 1100, 220, w=380, h=200, color=RED, L=0, o=w(0, "本筋のテクロド", -0.3))])

S5_LURK = S("5-03-lurk", "彷徨う化け物", 4, 4, lambda w: [
    scene("wellofsouls", dim=0.76),
    chip("井戸には、おとなしい化け物もいる", 600, 230, GREEN, size=42, L=0, o=1.0),
    lurk(160, 220, w=380, h=320, desc="井戸のおとなしい化け物", o=w(0, "彷徨う", -0.3), se="plaque"),
    quote("害意はない。我は見て待つ。我は仕える", "彷徨う化け物", 600, 360, 1180, size=44, L=0, o=w(0, "害意", -0.4))])

S5_TEK = S("5-04-tekrod", "テクロドとは仲間じゃない", 5, 6, lambda w: [
    chip("その化け物が、テクロド？", 160, 220, PINK, size=44, L=0, o=1.0, out_L=1),
    lurk(160, 330, w=360, h=200, L=1, o=0.3),
    who_box("テクロド", "本筋のアビサル", 560, 330, w=380, h=200, color=RED, L=1, o=w(1, "テクロドを", -0.3)),
    quote("裏切り者", "彷徨う化け物", 980, 330, 800, size=52, L=1, o=w(1, "裏切り者", -0.4)),
    box("同じアビサルでも、仲間じゃない", 980, 540, 800, color=RED, size=44, L=1, o=w(1, "仲間じゃない", -0.3), se="plaque")])

S5_KING = S("5-05-king", "アビサルの王", 7, 7, lambda w: [
    scene("wellofsouls", dim=0.78),
    box("クーラマク ＝ アビサルの王", 160, 280, 1100, color=GOLD, size=56, L=0, o=max(1.0, w(0, "クーラマク", -0.3)), se="plaque"),
    who_box("クーラマク", "アビサルの王", 1340, 220, w=380, h=260, color=GOLD, L=0, o=w(0, "王が", -0.3))])

S5_QUEST = S("5-06-quest", "井戸の底へ", 8, 8, lambda w: [
    scene("abyssalloadingscreen", dim=0.76),
    game("化け物の頼みで、地面の大きな裂け目を閉じて回る<br>最後に、井戸の底でボスと戦う", 160, 220, 1600, size=42, L=0, o=1.0, se="plaque"),
    lurk(160, 480, h=200, L=0, o=w(0, "化け物の頼み", 0.0))])

S5_BOSS = S("5-07-boss", "ボス クーラマクの器", 9, 10, lambda w: [
    scene("wellofsouls", dim=0.8),
    *boss(VESSEL, "クーラマクの器", "クーラマク本人ではなく、その入れ物", "化け物の頼みで<br>井戸の底へ",
          "「クーラマクが目覚めつつある」<br>「再び対峙することになる」",
          ((0, w(0, "クーラマクの器", -0.3)), (0, w(0, "本人じゃなくて", 0.0)), (1, w(1, "倒すと", -0.3))))])

S5_SUM = S("5-08-sum", "", 11, 11, lambda w: [recap("主人公は井戸の底でクーラマクの器を倒した<br>でも王のクーラマク本人は、井戸の下で目覚めつつある", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_ABYSS, S5_ABYSSAL, S5_LURK, S5_TEK, S5_KING, S5_QUEST, S5_BOSS, S5_SUM]
