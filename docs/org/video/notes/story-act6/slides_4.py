"""章 4 アサラの夢 (script-ch4.md、19 行)。水の夢と女神の声 → 水の巫女カラディ → ボス 神性のセケマ、アサラ → 町で教訓 → まとめ。
ボスの絵は DaOpa にあるが胸を出した姿なので使わず、アクト 2 のアサラの肖像で代える。"""

from kit import cast_strip, BLUE, GOLD, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("4")

CAST4 = [('act_2_asala', 'アサラ', 'マラケスの長<br>アクト 2', GOLD), ('act6_waterpriestess', 'カラディ', '水の巫女<br>夢の中', BLUE)]
S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "アサラの夢", "神性のセケマ", GOLD))

S4_GOD = S("4-01-god", "水があふれる夢", 2, 6, lambda w: [*cast_strip(CAST4),
    scene("marakethloadingscreen"),
    box("砂漠に水があふれる夢", 160, 220, 760, color=BLUE, size=52, sub="空から女神の声", L=0, o=1.0, se="plaque"),
    quote("溢れんばかりの水。統一されたヴァスティリ", "女神の声", 1000, 220, 780, size=38, L=1, o=w(1, "溢れんばかり", -0.4)),
    quote("我を崇めれば、楽園が待っている。<br>信仰心が揺らいだならば、その不純な魂を砂漠へと還してやる", "女神の声", 160, 440, 1600, size=38, L=2, o=w(2, "我を崇め", -0.4)),
    quote("私を疑う者はその思考を終えられる前に塵を化すだろう", "女神の声 (疑う人を消す)", 400, 680, 1100, size=36, L=3, o=w(3, "私を疑う", -0.4))])

S4_KALADI = S("4-02-kaladi", "水の巫女、カラディ", 7, 7, lambda w: [
    face("act6_waterpriestess", "カラディ", "水の巫女", 160, 220, w=360, h=360, color=BLUE, L=0, o=1.0),
    quote("私は自由を渇望しています……", "水の巫女、カラディ", 620, 260, 1100, size=48, L=0, o=w(0, "自由を渇望", -0.4)),
    chip("主人公に贈り物をくれる", 620, 480, GOLD, size=44, L=0, o=w(0, "贈り物", -0.3))])

S4_B1 = S("4-03-asala", "ボス 神性のセケマ、アサラ", 8, 14, lambda w: boss(
    "png/poe2_act_2_asala.png", "神性のセケマ、<br>アサラ",
    "悪夢の中で女神になった<br>アサラ", "魔獣が心を支配<br>倒さないと目覚めない", "本物のアサラが<br>目を覚ます",
    ((2, 0.3), (4, 0.3), (6, 0.3)), color=GOLD))

S4_AFTER = S("4-04-after", "アサラの夢のふり返り", 15, 16, lambda w: [
    face("act_2_asala", "アサラ", "", 160, 220, w=300, h=160, color=GOLD, L=0, o=1.0),
    quote("私はずっとヴァスティリに平和をもたらすことを夢見てきた。<br>水を、食事を、安心を。豊かさを", "アサラ", 540, 220, 1240, size=36, L=0, o=w(0, "私はずっと", -0.4)),
    quote("認めよう……私は神性を楽しんでいた、偽りのものだろうがな", "アサラ", 160, 490, 1600, size=38, L=1, o=w(1, "認めよう", -0.4)),
    ])

S4_LESSON = S("4-05-lesson", "アサラの教訓", 17, 18, lambda w: [
    quote("私の力への渇望……それが問題だ。<br>善良な目的でも恐ろしい結果を招くことがある", "アサラ", 160, 220, 1600, size=40, L=0, o=1.0),
    chip("魔獣の悪夢は、予言ではなく教訓", 160, 500, GOLD, size=52, L=1, o=w(1, "教訓", -0.3), se="plaque")])

S4_SUM = S("4-06-sum", "", 19, 19, lambda w: [recap("民を一つにしたい願いが、疑う人を消す女神に<br>アサラはそれを教訓にした", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_GOD, S4_KALADI, S4_B1, S4_AFTER, S4_LESSON, S4_SUM]
