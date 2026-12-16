"""章 2 敵はファリドゥン (script-ch2.md、14 行)。厳しいしきたり・ファリドゥン・離反者リス・よみがえった英雄ジャマンラ。
ジャマンラ・オリアナは肖像が無いので影絵 (who_box)。引用の札はクライアント 1.0 の台詞のまま。"""

from kit import (
    GOLD,
    GREEN,
    RED,
    arrow,
    box,
    chdoor,
    chip,
    face,
    quote,
    slides_of,
    who_box,
)

S = slides_of("2")
PURP = "#9a6ad0"

S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "敵はファリドゥン", "マウドゥン採石場", PURP))

S2_RULE = S("2-01-rule", "ファリドゥンとは", 2, 5, lambda w: [
    box("弱く生まれた赤ちゃんは<br>砂漠に置いていかれる", 160, 250, 800, color=RED, size=52, sub="マラケスの厳しいしきたり", L=0, o=1.0),
    arrow(1000, 300, L=2, o=w(2, "死ななかった", -0.3)),
    box("ファリドゥン", 1140, 250, 620, color=PURP, size=64, sub="置いていかれた子たちの民", L=2, o=w(2, "ファリドゥン", -0.3), se="plaque"),
    chip("多くは生きのびて、マラケスの外で暮らした", 360, 640, GOLD, size=46, L=2, o=w(2, "拾われ", -0.2))])

S2_RISU = S("2-02-risu", "離反者リス", 6, 7, lambda w: [
    face("act_2_risu", "リス", "ファリドゥンの女の人<br>仲間に逆らい<br>閉じこめられた", 160, 220, h=340, color=GREEN, L=0, o=1.0),
    box("「我らのものを<br>取り戻す力」を約束", 700, 260, 1060, color=PURP, size=60, sub="よその国の女の人がやってきた", L=1, o=w(1, "ある日", -0.3), se="plaque")])

S2_KING = S("2-03-king", "よみがえった英雄", 8, 12, lambda w: [
    who_box("オリアナ", "よその国の女の人", 160, 220, w=340, h=300, color=PURP, L=0, o=1.0),
    arrow(540, 330, L=1, o=w(1, "よみがえら", -0.4)),
    who_box("ジャマンラ", "ファリドゥンの昔の英雄<br>穢れの力でよみがえる", 680, 220, w=400, h=300, color=RED, L=1, o=w(1, "ジャマンラ", -0.3)),
    chip("ジャマンラ ＝ 王", 1160, 250, GOLD, size=46, L=2, o=w(2, "王", -0.3)),
    chip("オリアナ ＝ 女王", 1160, 360, PURP, fg="#fff", size=46, L=2, o=w(2, "女王", -0.3)),
    box("死者を魔獣に食べさせて<br>育てる", 1160, 480, 600, color=RED, size=44, L=3, o=w(3, "魔獣", -0.3))])

S2_SAVE = S("2-04-save", "全員が悪い人ではない", 13, 14, lambda w: [
    box("戦いをいやがった人・魔獣をこわがった人は<br>鉱山に閉じこめられていた", 160, 240, 1600, color=GREEN, size=50, L=0, o=0.3),
    quote("私は同胞の破滅を求めてはいない。<br>私が求めるのは彼らの救済だ", "リス", 260, 500, 1400, size=46, L=1, o=w(1, "私が求める", -0.3))])

SLIDES = [S2_DOOR, S2_RULE, S2_RISU, S2_KING, S2_SAVE]
