"""章 6 教団の島アラスタスと、カヌの裏切り (script-ch6.md、32 行)。島 → マリウス → ロランディス → 待ちぶせ → ボス トーヴィアン → 発掘現場のカヌ → オリアナ → 第三の母 → ボス ベネディクタス → オリアス → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, stamp, who_box

S = slides_of("6")
PURP = "#9a6ad0"
B = "video-act4/bosses/"

CAST6 = [('act_4_preacher', 'ロランディス', '黄昏の教団の<br>宣教師', '#9a6ad0'), ('act_4_kanufirstmate', 'カヌ', '一等航海士<br>マコルの船員', '#5fd068'), ('', 'オリアナ', '伯爵夫人<br>アクト 1 から追う女', '#9a6ad0'), ('video-act4/bosses/act4_Torvian.jpg', 'トーヴィアン', 'ボス<br>救世主の片腕', '#e0503a')]  # この章の人物 (12-18 案 A、扉の次の画面の頭に重ねる = オーナー「B」)
S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "教団の島アラスタスと、カヌの裏切り", "黄昏の教団の本当の顔", PURP))

S6_ISLE = S("6-01-arastas", "教団の島アラスタス", 2, 4, lambda w: [*cast_strip(CAST6), 
    scene("act4sailing"),
    box("アラスタス", 160, 220, 760, color=PURP, size=60, sub="黄昏の教団が住みついた島", L=0, o=1.0, se="plaque"),
    quote("軍事組織のような臭いがする", "族長タヴァカイ", 1000, 240, 760, size=44, L=0, o=w(0, "軍事", -0.4)),
    face("act_4_cleric", "マリウス", "門を守る従者", 160, 470, w=340, h=200, color=GOLD, L=1, o=0.2),
    face("act_4_preacher", "ロランディス", "宣教師", 1000, 470, w=340, h=200, color=PURP, L=2, o=w(2, "ロランディス", -0.3))])

S6_TRAP = S("6-02-trap", "待ちぶせ", 5, 8, lambda w: [
    chip("「力の場」に閉じこめられる", 160, 230, PURP, fg="#fff", size=44, L=0, o=1.0),
    stamp("待ちぶせ！", 1100, 280, size=64, L=0, o=w(0, "待ちぶせ", -0.3)),
    quote("我々に部品を渡すのだ……<br>楽園を受け入れよ！", "ロランディス", 160, 450, 760, size=46, L=1, o=0.3),
    quote("君を……<br>救おうとしていたのに……", "ロランディス (最後の言葉)", 1000, 450, 760, size=46, L=2, o=w(2, "君を", -0.4))])

S6_B1 = S("6-03-torvian", "ボス 救世主の片腕、トーヴィアン", 9, 15, lambda w: boss(
    B + "act4_Torvian.jpg", "救世主の片腕、<br>トーヴィアン",
    "教団の戦士<br>救世主の「片腕」", "部品をうばおうと<br>待ちぶせしてきた", "島の地下の<br>「発掘現場」へ",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S6_KANU = S("6-04-kanu", "発掘現場にいたのは", 16, 19, lambda w: [
    face("act_4_kanufirstmate", "カヌ", "教団の幹部と一緒に", 160, 220, w=380, h=260, color=GREEN, L=0, o=1.0, se="plaque"),
    quote("カヌ！なんてことを！？", "船長マコル", 600, 230, 640, size=46, L=1, o=0.2),
    who_box("伯爵夫人オリアナ", "アクト 1 から<br>追ってきた女", 1320, 220, w=440, h=240, color=PURP, L=2, o=w(2, "オリアナ", -0.3)),
    quote("神々のいない世界……苦しみのない世界……神性という病のない世界", "伯爵夫人オリアナ", 160, 660, 1600, size=40, L=3, o=0.3)])

S6_MOTHER = S("6-05-mother", "第三の母、オリアナ", 20, 22, lambda w: [
    box("第三の母、オリアナ", 260, 220, 1400, color=PURP, size=64, sub="島の手紙の署名。オリアナは黄昏の教団の頭の一人", L=0, o=w(0, "第三の母", -0.3), se="plaque"),
    chip("アクト 1 の伯爵をそそのかしたのも教団", 260, 520, RED, fg="#fff", size=42, L=1, o=0.3),
    chip("教団もずっと武器を探していた (魔獣をこわせる＝じゃま)", 260, 660, GOLD, size=40, L=2, o=w(2, "武器", -0.4))])

S6_B2 = S("6-06-benedictus", "ボス ユートピアの第一の使者、ベネディクタス", 23, 29, lambda w: boss(
    B + "act4_Benedictus_fx.png", "第一の使者、<br>ベネディクタス",  # 絵は 12-18 fextralife の PoE2 wiki (poe2wiki は Anubis で読めない。boss-images.md)
    "教団の幹部<br>オリアナを「お嬢様」と守る", "オリアナが<br>「始末しろ」と命じた", "倒れるすきに<br>オリアナはにげる",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S6_ORIATH = S("6-07-oriath", "魔獣の居場所", 30, 33, lambda w: [
    face("act_4_kanufirstmate", "カヌ", "命ごい", 160, 220, w=340, h=300, color=GREEN, L=0, o=1.0),
    quote("魔獣の居場所を知っている！<br>オリアスだ！", "一等航海士カヌ", 560, 230, 1200, size=54, L=0, o=w(0, "魔獣の", -0.4)),
    box("オリアス", 560, 520, 560, color=RED, size=60, sub="魔獣はここにいる", L=0, o=w(0, "オリアス", -0.2), se="plaque"),
    chip("裏切りは許されない", 1200, 580, PURP, fg="#fff", size=44, L=1, o=0.3)])

S6_SUM = S("6-08-sum", "", 34, 34, lambda w: [recap("オリアナは教団の頭の一人<br>魔獣はオリアスにいる", L=0, o=0.6)])

SLIDES = [S6_DOOR, S6_ISLE, S6_TRAP, S6_B1, S6_KANU, S6_MOTHER, S6_B2, S6_ORIATH, S6_SUM]
