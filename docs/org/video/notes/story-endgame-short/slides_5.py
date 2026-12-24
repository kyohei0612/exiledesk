"""章 5 アビスと魂の井戸 (script-ch5.md、7 行、12-24 短い 1 本)。言う事 = 井戸の底でクーラマクの器を倒したが、王のクーラマク本人は目覚めつつある。
アビス ＝ 地の底 → アビサル (テクロドも) → おとなしい化け物 → テクロドとは仲間じゃない → キーのボス クーラマクの器 (3 段、README 13) → まとめ。
部品と絵は別の筋のざっと版 (13b106d68 の story-endgame3/slides_5.py) の使い回し。テクロドは絵が無いので影絵の札。
化け物の名札は台詞の言葉 (「井戸の化け物」= 章 7 の台詞) にする。"""

from kit import GOLD, GREEN, RED, boss, box, cast_strip, chdoor, chip, face, quote, recap, scene, slides_of, who_box

S = slides_of("5")
PURP = "#9a6ad0"
LURK = "png/poe2_league_lurkingcreature.png"
VESSEL = "video-endgame/bosses/eg_VesselKulemak.jpg"


def lurk(x: int, y: int, w: int = 300, h: int = 220, desc: str = "", **kw) -> str:
    """井戸のおとなしい化け物の顔。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 1.0)
    return face("", "井戸の化け物", desc, x, y, w=w, h=h, file=LURK, color=GREEN, **kw)


CAST5 = [(LURK, "井戸の化け物", "おとなしい<br>化け物", GREEN), ("", "テクロド", "本筋の<br>アビサル", RED)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "アビスと魂の井戸", "地の底のお話", GREEN))

# 下の y 694〜830 は頭の 3.2 秒に人物の並び (cast_strip) が出るので、札は y 640 より上に詰める
S5_ABYSS = S("5-01-abyss", "アビス", 2, 2, lambda w: [*cast_strip(CAST5),
    scene("wellofsouls", dim=0.6),
    box("アビス ＝ 地の底の世界", 160, 220, 1100, color=GREEN, size=56, L=0, o=1.0, se="plaque"),
    chip("「魂の井戸」という深い穴", 160, 400, GOLD, size=42, L=0, o=w(0, "魂の井戸", -0.3)),
    chip("死なない化け物「アビサル」", 160, 510, PURP, fg="#fff", size=42, L=0, o=w(0, "死なない", -0.3)),
    who_box("テクロド", "本筋のテクロドも<br>その一人", 1340, 220, w=380, h=200, color=RED, L=0, o=w(0, "本筋のテクロド", -0.3))])

S5_LURK = S("5-02-lurk", "おとなしい化け物", 3, 3, lambda w: [
    scene("wellofsouls", dim=0.76),
    lurk(160, 220, w=380, h=320, se="plaque"),
    chip("井戸には、おとなしい化け物もいる", 600, 230, GREEN, size=42, L=0, o=1.0),
    quote("害意はない。我は見て待つ。我は仕える", "井戸の化け物", 600, 360, 1180, size=44, L=0, o=w(0, "害意", -0.4))])

S5_TEK = S("5-03-tekrod", "仲間じゃない", 4, 4, lambda w: [
    lurk(160, 220, w=360, h=200),
    who_box("テクロド", "本筋のアビサル", 560, 220, w=380, h=200, color=RED, L=0, o=w(0, "テクロドを", -0.3)),
    quote("裏切り者", "井戸の化け物", 980, 220, 800, size=52, L=0, o=w(0, "裏切り者", -0.4)),
    box("同じアビサルでも、仲間じゃない", 980, 430, 800, color=RED, size=44, L=0, o=w(0, "仲間じゃない", -0.3), se="plaque")])

S5_BOSS = S("5-04-boss", "ボス クーラマクの器", 5, 6, lambda w: [
    scene("wellofsouls", dim=0.8),
    *boss(VESSEL, "クーラマクの器", "アビサルの王クーラマクの、入れ物", "化け物の頼みで<br>井戸の底のボスを倒す",
          "「クーラマクが目覚めつつある」",
          ((0, w(0, "アビサルの王", -0.3)), (0, max(1.2, w(0, "化け物の頼み", -0.3))), (1, w(1, "クーラマクが", -0.4))))])

S5_SUM = S("5-05-sum", "", 7, 7, lambda w: [recap("器は倒した<br>でも王のクーラマク本人は、井戸の下で目覚めつつある", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_ABYSS, S5_LURK, S5_TEK, S5_BOSS, S5_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"5-00-door": 0.3})
