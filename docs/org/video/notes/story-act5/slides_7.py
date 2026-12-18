"""章 7 兄の神性を弟へ・海の門 (script-ch7.md、30 行)。石棺は空 → 神性をわたす → 人になった兄 → ボス ネロ → 救世主の演説 → ボス マグヌス → 海の門 → 味方の艦隊 → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("7")
PURP = "#9a6ad0"
B = "video-act5/bosses/"
INN, INN2 = "act_5_innocencefrail", "act_5_innocencehealthy"

CAST7 = [(INN, 'イノセンス', 'シンのお兄さん', GOLD), ('act_1_hoodedone', 'シン', '弟', BLUE),
         (B + 'act5_Nero.jpg', 'ネロ', 'ボス<br>教団のえらい人', RED), (B + 'act5_Magnus.jpg', 'マグヌス', 'ボス<br>救世主の護衛', RED)]
S7_DOOR = S("7-00-door", "", 1, 1, lambda w: chdoor("7", "兄の神性を弟へ・海の門", "神様が人間になる", BLUE))

S7_EMPTY = S("7-01-empty", "古代の石棺", 2, 4, lambda w: [*cast_strip(CAST7),
    quote("何も残っていない……", "イノセンス", 160, 220, 640, size=50, L=0, o=w(0, "何も", -0.4)),
    quote("母上がいなければ、<br>我々は魔獣の力に対抗できぬ", "イノセンス", 880, 220, 900, size=44, L=1, o=0.1),
    quote("違う！諦めてはならない。<br>これは我らの背負うべき重荷。我らの責務だ", "シン", 160, 500, 1300, size=42, L=2, o=0.2)])

S7_GIVE = S("7-02-give", "神性をわたす", 5, 10, lambda w: [
    quote("我が神性を私から切り離せ。<br>私の意思でお前に与える", "イノセンス", 160, 220, 1000, size=46, L=0, o=w(0, "我が", -0.4)),
    quote("そんなのは……狂っている", "シン", 1240, 220, 540, size=36, L=2, o=w(2, "そんな", -0.4)),
    quote("これしか方法はない。<br>やれ。今すぐに！", "イノセンス", 1240, 420, 540, size=36, L=2, o=w(2, "これしか", -0.4)),
    face(INN2, "イノセンス", "神性をわたして<br>人間になった", 160, 500, w=420, h=140, color=GOLD, L=3, o=w(3, "人間", -0.3), se="plaque"),
    quote("弟よ、お前は……我が誇りだ", "イノセンス", 640, 680, 1000, size=46, L=4, o=0.1)])

S7_CIRCLE = S("7-03-circle", "兄弟の話が一回り", 11, 12, lambda w: [
    chip("神様になるために弟に罪を着せた兄", 160, 240, RED, fg="#fff", size=44, L=0, o=0.2),
    chip("最後は弟に神性をわたす", 160, 380, GOLD, size=48, L=0, o=w(0, "最後", -0.3)),
    face("act_1_hoodedone", "シン", "兄の神性を受け取った", 1200, 220, w=400, h=220, color=BLUE, L=1, o=0.1),
    quote("兄上の犠牲が我らを救ってくれるかもしれぬな", "シン", 160, 640, 1500, size=44, L=1, o=w(1, "兄上", -0.4))])

S7_B1 = S("7-04-nero", "ボス ユートピアの教皇、ネロ", 13, 19, lambda w: boss(
    B + "act5_Nero.jpg", "ユートピアの<br>教皇、ネロ",
    "黄昏の教団のえらい人<br>儀式は「博打ではない」", "行列の広間で<br>待ちかまえている", "貴族のテラスへ<br>救世主の演説が聞こえる",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S7_SPEECH = S("7-05-speech", "救世主の演説", 20, 20, lambda w: [
    scene("plaza", dim=0.7),
    face("", "ルメリウス", "救世主に選ばれた", 160, 220, w=380, h=330, color=GOLD, file=B + "act5_Lumerius.jpg", L=0, o=1.0),
    quote("私は失敗しない", "救世主ルメリウス", 620, 230, 600, size=52, L=0, o=w(0, "私は", -0.4)),
    quote("これが私の約束だ。<br>これが……我々の宿命だ", "救世主ルメリウス", 620, 450, 900, size=46, L=0, o=w(0, "これが私", -0.4)),
    chip("群衆「救世主様、万歳！」", 620, 720, PURP, fg="#fff", size=40, L=0, o=w(0, "群衆", -0.3))])

S7_B2 = S("7-06-magnus", "ボス 救世主の槌、マグヌス", 21, 27, lambda w: boss(
    B + "act5_Magnus.jpg", "救世主の槌、<br>マグヌス",
    "救世主ルメリウスを<br>守る護衛", "海の門を開けるため<br>(倒した後にレバー)", "海の門が開く<br>「戦争だ！」",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S7_FLEET = S("7-07-fleet", "味方の艦隊", 28, 29, lambda w: [
    scene("gatesbeast", dim=0.66),
    face("act_4_makoru", "マコル", "船長", 160, 220, w=300, h=200, color=GOLD, L=0, o=1.0),
    face("act_4_boatcaptain", "ロードリ", "料理番", 500, 220, w=300, h=200, color=BLUE, L=0, o=w(0, "ロードリ", -0.3)),
    face("act_2_asala", "アサラ", "マラケスの長", 840, 220, w=300, h=200, color=GOLD, L=0, o=w(0, "アサラ", -0.3)),
    face("act_4_tavaki", "タヴァカイ", "カルイの族長", 1180, 220, w=300, h=200, color=RED, L=0, o=w(0, "タヴァカイ", -0.3)),
    face("act_4_doryanihelmet", "ドリヤニ", "ヴァールの魔術師", 1520, 220, w=300, h=200, color=PURP, L=0, o=w(0, "ドリヤニ", -0.3)),
    quote("オリアナを止めるのだ……何としてでも", "魔術師ドリヤニ", 260, 640, 1400, size=46, L=1, o=w(1, "オリアナ", -0.4))])

S7_SUM = S("7-08-sum", "", 30, 30, lambda w: [recap("イノセンスは神性をシンにわたして人間に<br>海の門を開けて味方の艦隊を呼びこんだ", L=0, o=0.6)])

SLIDES = [S7_DOOR, S7_EMPTY, S7_GIVE, S7_CIRCLE, S7_B1, S7_SPEECH, S7_B2, S7_FLEET, S7_SUM]
