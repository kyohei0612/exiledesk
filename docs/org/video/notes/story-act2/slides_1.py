"""章 1 砂漠の民と、最初のボス (script-ch1.md、22 行)。ヴァスティリ・マラケス・キャラバン → ボス ラスブレイカー → アサラ・約束 → まとめ。"""

from kit import GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, recap, scene, slides_of

S = slides_of("1")
SAND = "#d8a048"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "砂漠の民と、最初のボス", "砂の国「ヴァスティリ」", SAND))

S1_LAND = S("1-01-land", "ヴァスティリ", 2, 3, lambda w: [
    scene("caravanlandscape"),
    box("昔は、川が流れる<br>緑の土地", 360, 250, 1200, color=GREEN, size=64, sub="「世界の食料庫」と呼ばれた", L=0, o=1.0, se="plaque"),
    chip("今は、ほとんど砂漠", 700, 640, SAND, size=52, L=1, o=0.1)])

S1_PEOPLE = S("1-02-people", "砂漠の民マラケス", 4, 7, lambda w: [
    box("マラケス", 160, 240, 760, color=SAND, size=64, sub="砂漠を旅して暮らす民", L=0, o=1.0, se="plaque"),
    box("キャラバン", 1000, 240, 760, color=GOLD, size=64, sub="町のように大きな車の列", L=1, o=w(1, "キャラバン", -0.3)),
    chip("リーダー ＝ みんなに認められた強い女の人", 330, 560, GOLD, size=44, L=2, o=w(2, "リーダー", -0.3)),
    chip("生まれ ✕ → 中身 ○ (アクト 1 と同じ！)", 420, 690, PINK, size=44, L=3, o=w(3, "テーマ", -0.3))])

S1_STOP = S("1-03-stop", "止まったキャラバン", 8, 10, lambda w: [
    scene("caravan"),
    box("キャラバンが<br>止まっている", 160, 280, 700, color=SAND, size=56, L=0, o=1.0),
    box("道の先に<br>ハイエナのような賊", 1060, 280, 700, color=RED, size=56, L=2, o=w(2, "ハイエナ", -0.3), se="plaque")])

S1_BOSS = S("1-04-boss", "ボス ラスブレイカー", 11, 17, lambda w: boss(
    "bosses/act2_Rathbreaker.jpg", "ラスブレイカー",
    "ハイエナの姿の、獣人の群れのかしら", "交易の道をふさいで、<br>キャラバンが進めない", "道がひらけて、<br>キャラバンに乗れる",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S1_ASALA = S("1-05-asala", "リーダーのアサラ", 18, 21, lambda w: [
    face("act_2_asala", "アサラ", "キャラバンのリーダー<br>若くて強い", 160, 220, h=340, color=SAND, L=0, o=1.0),
    box("「穢れが戻ってきたら<br>必ず追いかけて消し去る」", 680, 250, 1080, color=RED, size=52, sub="マラケスの昔からの約束", L=1, o=w(1, "約束", -0.3), se="plaque"),
    chip("だから、主人公の味方に", 900, 620, GREEN, size=48, L=2, o=w(2, "味方", -0.4))])

S1_SUM = S("1-06-sum", "", 22, 22, lambda w: [recap("賊のかしらを倒して<br>魔獣を追う砂漠の民の仲間に", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_LAND, S1_PEOPLE, S1_STOP, S1_BOSS, S1_ASALA, S1_SUM]
