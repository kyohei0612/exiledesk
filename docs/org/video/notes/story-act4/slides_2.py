"""章 2 島めぐり (1) (script-ch2.md、23 行)。島の順は自由 → シンが部品を受け取る → キンの島 → ボス クルトォグ → モズの島 → ボス 空のスカージ → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("2")
PURP = "#9a6ad0"
B = "video-act4/bosses/"

CAST2 = [('act_4_makoru', 'マコル', '船長<br>島へ船を出す', '#ffd36b'), ('act_1_hoodedone', 'シン', '部品を<br>預かる', '#7fb2ff'), ('video-act4/bosses/act4_Krutog.jpg', 'クルトォグ', 'ボス<br>キンの暴君', '#e0503a'), ('video-act4/bosses/act4_Scourge.jpg', '空のスカージ', 'ボス<br>モズの島の化け物', '#e0503a')]  # この章の人物 (12-18 案 A、扉の次の画面の頭に重ねる = オーナー「B」)
S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "島めぐり (1)", "キンの島とモズの島", GREEN))

S2_SAIL = S("2-01-sail", "島から島へ", 2, 4, lambda w: [*cast_strip(CAST2), 
    scene("act4deadshipsisland"),
    chip("島の順番は自由。マコルに船を出してもらう", 160, 230, BLUE, size=44, L=0, o=0.4),
    face("act_1_hoodedone", "シン", "部品を預かる", 160, 360, w=340, h=260, color=BLUE, L=1, o=0.3),
    quote("最初の部品を見つけたようだな。<br>良くやった。私が保管しておこう", "フードをかぶった者 (シン)", 580, 380, 1200, size=46, L=1, o=w(1, "最初の部品", -0.4))])

S2_KIN = S("2-02-kin", "キンの島", 5, 7, lambda w: [
    box("キンの島", 160, 220, 760, color=RED, size=64, sub="島というより活火山", L=0, o=1.0, se="plaque"),
    box("キンフォーク", 1000, 220, 760, color=GOLD, size=60, sub="小人。硫黄の鉱石「サルファイト」を<br>山へ運びこむ", L=1, o=w(1, "キンフォーク", -0.3))])

S2_B1 = S("2-03-krutog", "ボス キンの暴君、クルトォグ", 8, 14, lambda w: boss(
    B + "act4_Krutog.jpg", "キンの暴君、<br>クルトォグ",
    "キンフォークの「神」<br>見つけるたびに大きくなる", "武器の部品を<br>一つ手に入れたらしい", "檻のカルイの長老を<br>助け出せる",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S2_SHRIKE = S("2-04-shrike", "モズの島", 15, 16, lambda w: [
    scene("act4shrikeisland"),
    box("モズの島", 160, 220, 760, color=GREEN, size=64, sub="崖を登って鳥の卵を取る<br>カルイの成人の儀式の島", L=0, o=1.0, se="plaque"),
    quote("死体は部族の役に立たぬ", "力の試練 (族長の札)", 1000, 260, 760, size=50, L=1, o=w(1, "死体", -0.4))])

S2_B2 = S("2-05-scourge", "ボス 空のスカージ", 17, 23, lambda w: boss(
    B + "act4_Scourge.jpg", "空のスカージ",
    "島の頂上に巣を作った<br>巨大な化け物", "部品の穢れのせい<br>(マコルの見立て)", "部品が見つかり<br>シンが受け取りに来る",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S2_SUM = S("2-06-sum", "", 24, 24, lambda w: [recap("火山の島の「神」と空の化け物を倒して<br>部品を探していく", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_SAIL, S2_KIN, S2_B1, S2_SHRIKE, S2_B2, S2_SUM]
