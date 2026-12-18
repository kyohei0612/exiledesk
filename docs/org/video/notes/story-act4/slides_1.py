"""章 1 港町キングスマーチと、船を雇う (script-ch1.md、26 行)。町 → ルーン鍛冶 → カルイ → 仲の悪さ → 部品の性質 → 港の人 → マコルの船 → 教団 → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("1")
PURP = "#9a6ad0"
ALVA = "png/alvaportrait.png"

CAST1 = [('act_1_hoodedone', 'シン', '部品を預かる<br>フードの神', '#7fb2ff'), ('act_4_doryanihelmet', 'ドリヤニ', 'ヴァールの<br>魔術師', '#9a6ad0'), ('act_4_makoru', 'マコル', '船長<br>カルイの女', '#ffd36b'), ('act_4_kanufirstmate', 'カヌ', '一等航海士<br>マコルをしたう', '#5fd068')]  # この章の人物 (12-18 案 A、扉の次の画面の頭に重ねる = オーナー「B」)
S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "港町キングスマーチと、船を雇う", "武器の部品を探しに島々へ", BLUE))

S1_TOWN = S("1-01-town", "港町キングスマーチ", 2, 5, lambda w: [*cast_strip(CAST1), 
    scene("kingsmarch"),
    box("キングスマーチ", 160, 220, 760, color=BLUE, size=60, sub="東の遠い大陸から来た「カルグール人」の<br>交易の町 (二十年ほどで作った)", L=0, o=1.0, se="plaque"),
    box("ルーン鍛冶", 1000, 220, 760, color=GOLD, size=60, sub="星から生まれた金属「ヴェリシウム」に<br>ルーンを刻む技", L=1, o=w(1, "ルーン鍛冶", -0.3)),
    quote("魔法じゃないぞ。科学だ！", "カルグール人", 1000, 560, 760, size=48, L=2, o=0.4)])

S1_KARUI = S("1-02-karui", "島の民カルイ", 6, 10, lambda w: [
    scene("act4trade"),
    box("カルイ", 160, 220, 760, color=GREEN, size=64, sub="海の民。島ごとに部族があり<br>戦士の掟「道」を守る", L=0, o=1.0, se="plaque"),
    box("ナーマカヌイ", 1000, 220, 760, color=GREEN, size=60, sub="カルイの呼ぶ、島々の名前", L=2, o=w(2, "ナーマカヌイ", -0.3)),
    chip("ぎくしゃく：カルグールの船が神聖なクジラを狩った", 160, 620, RED, fg="#fff", size=42, L=3, o=w(3, "クジラ", -0.4))])

S1_PIECE = S("1-03-piece", "部品は穢れに引きよせられる", 11, 12, lambda w: [
    face("act_4_doryanihelmet", "ドリヤニ", "ヴァールの魔術師", 160, 220, w=340, h=340, color=PURP, L=0, o=0.6),
    chip("部品 ＝ 強い穢れを出す", 580, 250, PURP, fg="#fff", size=46, L=0, o=w(0, "穢れを", -0.4)),
    quote("島が危険であるほど<br>そこに部品がある可能性が高い", "魔術師ドリヤニ", 580, 420, 1200, size=52, L=1, o=0.2)])

S1_PORT = S("1-04-port", "港の人たち", 13, 16, lambda w: [
    face("act_4_act4tujen", "トゥージェン", "港長<br>町の世話役", 160, 220, w=380, h=330, color=BLUE, L=0, o=1.0),
    face("act_4_act4rog", "ログ", "物流係<br>宝を買い取る", 600, 220, w=380, h=330, color=GOLD, L=1, o=w(1, "ログ", -0.3)),
    face("", "アルヴァ", "ここで一行と別れる<br>血の魔法の本を研究", 1040, 220, w=380, h=330, color=PINK, file=ALVA, L=1, o=w(1, "アルヴァ", -0.3)),
    chip("船を借りる契約書", 1480, 300, GREEN, size=40, L=2, o=w(2, "契約書", -0.4))])

S1_SHIP = S("1-05-ship", "オーロラ・メイ号", 17, 22, lambda w: [
    scene("act4sailing"),
    face("act_4_makoru", "マコル", "船長<br>初めてのカルイの船長", 160, 220, w=420, h=340, color=GOLD, L=0, o=1.0, se="plaque"),
    quote("他の船長たちじゃ<br>絶対に行かないような場所もね！", "船長マコル", 640, 230, 1120, size=46, L=3, o=w(3, "他の船長", -0.4)),
    face("act_4_kanufirstmate", "カヌ", "一等航海士<br>マコルをしたう若者", 640, 500, w=420, h=150, color=GREEN, L=4, o=w(4, "カヌ", -0.3)),
    face("act_4_boatcaptain", "ロードリ", "大男<br>船の料理番", 1120, 500, w=420, h=150, color=BLUE, L=5, o=w(5, "ロードリ", -0.3))])

S1_ORDER = S("1-06-order", "黄昏の教団", 23, 26, lambda w: [
    face("act_4_preacher", "ロランディス", "黄昏の教団の宣教師", 160, 220, w=380, h=340, color=PURP, L=0, o=1.0),
    box("救世主", 600, 220, 600, color=PURP, size=60, sub="神様も穢れもない<br>楽園を作る、と教団は言う", L=2, o=w(2, "救世主", -0.3), se="plaque"),
    face("act_1_hoodedone", "シン", "部品を預かる", 1280, 220, w=320, h=240, color=BLUE, L=3, o=0.2),
    quote("彼らの努力は<br>称賛に値する", "シン", 1240, 600, 560, size=42, L=3, o=w(3, "彼らの", -0.4))])

S1_SUM = S("1-07-sum", "", 27, 27, lambda w: [recap("港町で船と船長を手に入れて<br>穢れの強い島をめぐる準備ができた", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_TOWN, S1_KARUI, S1_PIECE, S1_PORT, S1_SHIP, S1_ORDER, S1_SUM]
