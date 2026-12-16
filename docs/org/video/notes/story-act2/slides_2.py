"""章 2 敵はファリドゥン (script-ch2.md、25 行)。二つの足あと → ファリドゥンとは → ボス ルジャ → リスの話 → 王と女王 → まとめ。"""

from kit import GOLD, GREEN, RED, arrow, box, boss, chdoor, chip, face, quote, recap, slides_of, who_box

S = slides_of("2")
PURP = "#9a6ad0"

S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "敵はファリドゥン", "古い石切り場へ", PURP))

S2_TRACK = S("2-01-track", "二つの足あと", 2, 4, lambda w: [
    box("魔獣を連れた人たちの足あと", 360, 240, 1200, color=GOLD, size=56, sub="二つに分かれていた", L=0, o=1.0, se="plaque"),
    chip("① 古い石切り場", 360, 520, GOLD, size=48, L=1, o=w(1, "石切り場", -0.3)),
    box("今回の敵<br>ファリドゥン", 1000, 480, 560, color=PURP, size=52, L=1, o=w(1, "ファリドゥン", -0.3))])

S2_WHO = S("2-02-who", "ファリドゥンとは", 5, 8, lambda w: [
    box("弱く生まれた赤ちゃんは<br>砂漠に置いていかれる", 160, 250, 800, color=RED, size=52, sub="マラケスの厳しいきまり", L=0, o=1.0),
    arrow(1000, 300, L=1, o=w(1, "生きのび", -0.3)),
    box("ファリドゥン", 1140, 250, 620, color=PURP, size=64, sub="置いていかれた子たちの民", L=1, o=w(1, "ファリドゥン", -0.3), se="plaque"),
    chip("石切り場の奥の鉱山へ", 640, 640, GOLD, size=48, L=3, o=w(3, "鉱山", -0.3))])

S2_BOSS = S("2-03-boss", "ボス 恐怖の技師ルジャ", 9, 15, lambda w: boss(
    "bosses/act2_Rudja.jpg", "恐怖の技師ルジャ",
    "鉱山の奥の鍛冶場を守る、<br>ファリドゥンの技師", "番をしていて奥へ進めない。<br>奥には捕まった人が", "奥の檻で、<br>「リス」が見つかる",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S2_RISU = S("2-04-risu", "リスの話", 16, 19, lambda w: [
    face("act_2_risu", "リス", "ファリドゥンの女の人<br>仲間に逆らい<br>閉じこめられた", 160, 220, h=340, color=GREEN, L=0, o=1.0),
    box("「我らのものを<br>取り戻す力」を約束", 700, 260, 1060, color=PURP, size=60, sub="よその国の女の人がやってきた", L=2, o=w(2, "ある日", -0.3), se="plaque")])

S2_KING = S("2-05-king", "よみがえった英雄", 20, 23, lambda w: [
    who_box("ジャマンラ", "ファリドゥンの昔の英雄<br>穢れの力でよみがえる", 160, 220, w=420, h=300, color=RED, L=0, o=1.0),
    chip("ジャマンラ ＝ 王", 700, 250, GOLD, size=50, L=1, o=w(1, "王", -0.3)),
    chip("オリアナ ＝ 女王", 700, 380, PURP, fg="#fff", size=50, L=1, o=w(1, "女王", -0.3)),
    box("マラケスの死者を魔獣に食べさせて<br>育てる", 700, 520, 1060, color=RED, size=48, L=2, o=w(2, "魔獣", -0.3), se="plaque")])

S2_HELP = S("2-06-help", "リスは味方に", 24, 24, lambda w: [
    quote("私は同胞の破滅を求めてはいない。<br>私が求めるのは彼らの救済だ", "リス", 260, 300, 1400, size=50, L=0, o=1.0)])

S2_SUM = S("2-07-sum", "", 25, 25, lambda w: [recap("敵のファリドゥンは<br>オリアナがよみがえらせた王の下で、魔獣を育てていた", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_TRACK, S2_WHO, S2_BOSS, S2_RISU, S2_KING, S2_HELP, S2_SUM]
