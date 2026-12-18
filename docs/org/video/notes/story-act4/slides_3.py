"""章 3 島めぐり (2) (script-ch3.md、26 行)。ワーカパヌ島 → 彫刻 → ボス ディアモラ → 帝国の監獄 → 看守の日記・皇帝の警告 → ボス 囚人 → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, quote, recap, scene, slides_of

S = slides_of("3")
PURP = "#9a6ad0"
B = "video-act4/bosses/"

CAST3 = [('act_4_makoru', 'マコル', '船長<br>島へ船を出す', '#ffd36b'), ('', 'ディアモラ', 'ボス<br>歌うセイレーン', '#e0503a'), ('video-act4/bosses/act4_Prisoner.jpg', '囚人', 'ボス<br>死ねない兵士', '#e0503a')]  # この章の人物 (12-18 案 A、扉の次の画面の頭に重ねる = オーナー「B」)
S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "島めぐり (2)", "歌う大洞窟と帝国の監獄", PINK))

S3_ISLE = S("3-01-whakapanu", "ワーカパヌ島", 2, 3, lambda w: [*cast_strip(CAST3), 
    scene("act4whakapanu"),
    box("ワーカパヌ島", 260, 240, 1400, color=GREEN, size=64, sub="いちばん美しく緑ゆたかな島の一つ<br>でも住みついた人が一人ずつ消えた", L=0, o=0.4, se="plaque")])

S3_CARV = S("3-02-carvings", "カルイの彫刻", 4, 7, lambda w: [
    quote("満月の夜、<br>我らのうちの一人が消えた", "カルイの彫刻", 160, 220, 760, size=46, L=0, o=1.0),
    chip("最後はみんな「肉の口」へ……", 160, 560, RED, fg="#fff", size=42, L=1, o=w(1, "肉の口", -0.4)),
    quote("きっと歌を歌っていたのだろう……<br>そしてそれが聞こえないのは<br>私だけだった", "カルイの彫刻", 1000, 220, 760, size=42, L=2, o=0.3)])

S3_B1 = S("3-03-diamora", "ボス 死の歌、ディアモラ", 8, 14, lambda w: boss(
    B + "no_Diamora.jpg", "死の歌、<br>ディアモラ",  # wiki の絵は胸を出した姿なので使わない (影絵の札)。12-18 動画編集長
    "洞窟にひそむセイレーン<br>(歌で人をさそう怪物)", "島の人をさそいこんだ<br>歌のぬし", "攻略の流れでは<br>ここでも部品",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S3_PRISON = S("3-04-prison", "放棄された監獄", 15, 18, lambda w: [
    scene("act4prisonisland"),
    box("放棄された監獄", 160, 220, 760, color=GOLD, size=60, sub="「永遠なる帝国」が建てた牢屋の島", L=0, o=1.0, se="plaque"),
    chip("大災害から三百年。囚人はまだ中に", 160, 520, RED, fg="#fff", size=40, L=1, o=w(1, "三百年", -0.4)),
    chip("看守の日記：帝国が来ると信じて待った", 160, 640, BLUE, size=40, L=2, o=w(2, "日記", -0.4)),
    quote("この奥の囚人は<br>死を越え、武力を越えている", "皇帝の警告", 1000, 260, 760, size=44, L=3, o=w(3, "この奥", -0.4))])

S3_B2 = S("3-05-prisoner", "ボス 囚人", 19, 25, lambda w: boss(
    B + "act4_Prisoner.jpg", "囚人",
    "魔石で死ねない体にされた<br>帝国の兵士のなれの果て", "監獄の中心にかくれた<br>暗いものの正体", "最後はバリスタで<br>攻略の流れでは部品",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S3_SUM = S("3-06-sum", "", 26, 26, lambda w: [recap("歌で人をさそうセイレーンと<br>死ねない囚人を倒して部品を集めた", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_ISLE, S3_CARV, S3_B1, S3_PRISON, S3_B2, S3_SUM]
