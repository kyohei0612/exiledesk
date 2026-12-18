"""章 1 オリアス上陸と磔の男 (script-ch1.md、22 行)。港 → 海の門 → シンが弱る (神性) → セドラス → ボス オディグ → 元の幹部 → 疑い合い → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("1")
PURP = "#9a6ad0"
B = "video-act5/bosses/"
CED = "act_5_cedrus_portrait"

CAST1 = [('act_1_hoodedone', 'シン', 'フードの神<br>魔獣のそばで弱る', BLUE), ('act_4_makoru', 'マコル', '船長<br>オリアスへ船を出す', GOLD),
         (CED, 'セドラス', '磔の男<br>教団をぬけた', GREEN), ('', 'オディグ', 'ボス<br>教団の見張り', RED)]
S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "オリアス上陸と磔の男", "神は魔獣のそばで弱る", BLUE))

S1_PORT = S("1-01-port", "オリアスの港", 2, 3, lambda w: [*cast_strip(CAST1),
    scene("act5town"),
    quote("あたしたちも行くよ。<br>どうなったとしてもね", "船長マコル", 160, 220, 760, size=46, L=0, o=w(0, "あたしたち", -0.4)),
    box("海の門", 1000, 220, 760, color=BLUE, size=64, sub="開ければ味方の艦隊が攻めこめる", L=1, o=w(1, "海の門", -0.3), se="plaque")])

S1_WEAK = S("1-02-weak", "シンが弱る", 4, 7, lambda w: [
    face("act_1_hoodedone", "シン", "フードの神", 160, 220, w=360, h=300, color=BLUE, L=0, o=1.0),
    quote("近づくほど……私の力が弱まっていく。<br>魔獣はかなり……成長してしまった", "シン", 580, 230, 1200, size=44, L=0, o=w(0, "近づくほど", -0.4)),
    quote("魔獣は神性そのものを喰らう", "シン", 580, 500, 720, size=48, L=2, o=0.1),
    chip("神性 ＝ 神様を神様にしている力", 580, 700, GOLD, size=44, L=2, o=w(2, "神性は", -0.3)),
    chip("神様は魔獣のそばで弱る", 1180, 800, RED, fg="#fff", size=40, L=3, o=0.3)])

S1_CED = S("1-03-cedrus", "磔の男", 8, 10, lambda w: [
    face(CED, "セドラス", "教団に磔にされていた男", 160, 220, w=400, h=360, color=GREEN, L=0, o=1.0, se="plaque"),
    quote("おーい！旅人さん……<br>ここから降ろしてくれないか？", "セドラス", 620, 230, 1100, size=48, L=0, o=w(0, "おーい", -0.4)),
    chip("安全な隠れ場所を知っている", 620, 520, GREEN, size=44, L=1, o=w(1, "隠れ場所", -0.3)),
    chip("教団の見張りが隠れ場所を見つけかけている", 620, 650, RED, fg="#fff", size=40, L=2, o=0.3)])

S1_B1 = S("1-04-odyg", "ボス 見張り軍曹、オディグ", 11, 17, lambda w: boss(
    B + "no_Odyg.jpg", "見張り軍曹、<br>オディグ",  # 外の絵は上半身裸の姿なので使わない (影絵の札)。12-19 動画編集長
    "黄昏の教団の見張り<br>セドラスのかつての仲間", "隠れ場所を仲間に<br>知らせる前に止める", "隠れ場所は守られる",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S1_EX = S("1-05-ex", "教団をぬけた男", 18, 21, lambda w: [
    face(CED, "セドラス", "オリアナの右腕だった", 160, 220, w=360, h=300, color=GREEN, L=0, o=1.0),
    chip("元の幹部", 580, 240, RED, fg="#fff", size=52, L=0, o=w(0, "幹部", -0.3)),
    quote("待て……見間違いか？堕ちたる者だと？", "セドラス", 580, 380, 1200, size=44, L=2, o=w(2, "待て", -0.4)),
    quote("この裏切り者を信用することはリスクを伴う", "シン", 380, 680, 800, size=38, L=3, o=w(3, "この裏切り者", -0.4)),
    quote("我らに選択の余地はない", "シン", 1280, 680, 480, size=36, L=3, o=w(3, "我らに", -0.4))])

S1_SUM = S("1-06-sum", "", 22, 22, lambda w: [recap("オリアスに上陸して、教団をぬけた<br>セドラスの手引きで隠れ場所へ", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_PORT, S1_WEAK, S1_CED, S1_B1, S1_EX, S1_SUM]
