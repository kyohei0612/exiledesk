"""章 3 三つの繭 (script-ch3.md、11 行)。繭 → 囚われた 3 人 → 抜け殻 → 助け方 → まとめ。"""

from kit import GOLD, GREEN, RED, box, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("3")
PURP = "#9a6ad0"

S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "三つの繭", "仲間が囚われている", GREEN))

S3_COCOON = S("3-01-cocoon", "繭の中の仲間", 2, 4, lambda w: [
    scene("cocoon"),
    box("「繭」の中で眠らされた仲間", 160, 220, 1000, color=GREEN, size=52, L=0, o=1.0, se="plaque"),
    face("act_2_asala", "アサラ", "アクト 2<br>マラケスの長", 160, 380, w=340, h=220, color=GOLD, L=1, o=w(1, "アサラ", -0.3)),
    face("act_4_doryanihelmet", "ドリヤニ", "アクト 3<br>ヴァールの魔術師", 790, 380, w=340, h=220, color=PURP, L=1, o=w(1, "ドリヤニ", -0.3)),
    face("act_4_tavaki", "タヴァカイ", "アクト 4<br>カルイの族長", 1420, 380, w=340, h=220, color=RED, L=1, o=w(1, "タヴァカイ", -0.3))])

S3_HUSK = S("3-02-husk", "放っておくと", 5, 6, lambda w: [
    quote("彼女は夢が叶った光景を見る……歪められてな。<br>魔獣は彼女の潜在力を喰らい、後には抜け殻しか残らない", "シン", 160, 220, 1600, size=40, L=0, o=1.0),
    chip("放っておくと抜け殻に", 160, 480, RED, fg="#fff", size=48, L=0, o=w(0, "抜け殻", -0.3)),
    chip("どうやって助ける？", 160, 620, GOLD, size=44, L=1, o=0.1)])

S3_HOW = S("3-03-how", "助け方", 7, 10, lambda w: [
    quote("そこにいるのは其方の知るアサラではないだろう。<br>彼女の似姿を破壊し、魔獣の彼女の精神への支配を打ち砕かねばならぬ", "シン", 160, 220, 1600, size=38, L=0, o=1.0),
    box("夢の中のゆがんだ姿を倒す → 本人が目を覚ます", 160, 460, 1600, color=GREEN, size=48, L=1, o=w(1, "倒せば", -0.3), se="plaque"),
    quote("魔獣の悪夢は人の夢を反映する……最も極端な解釈でな", "シン", 160, 600, 1300, size=40, L=2, o=w(2, "極端", -0.4)),
    chip("助ける順番は自由", 400, 790, GOLD, size=40, L=3, o=w(3, "順番", -0.3))])

S3_SUM = S("3-04-sum", "", 11, 11, lambda w: [recap("三つの繭にアサラ・ドリヤニ・タヴァカイ<br>夢の中のゆがんだ姿を倒せば助けられる", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_COCOON, S3_HUSK, S3_HOW, S3_SUM]
