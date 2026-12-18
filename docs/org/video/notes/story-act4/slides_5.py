"""章 5 ヒネコラの目と、部品に刻まれた文字 (script-ch5.md、26 行)。マティキ → ヒネコラの目 → ボス ヤマ → ナカヌ → ナクラマコイ → 先人の文字 → シンの記憶 → 鍛冶場はアラスタス → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, stamp

S = slides_of("5")
PURP = "#9a6ad0"

CAST5 = [('act_4_karui_elder_portrait', 'マティキ', 'トゥコハマ族の<br>長老', '#5fd068'), ('act_4_navali', 'ナヴァリ', 'ヒネコラの目の<br>番人', '#9a6ad0'), ('act_1_hoodedone', 'シン', '先人の文字が<br>読める', '#7fb2ff'), ('act_4_kanufirstmate', 'カヌ', '一等航海士<br>言い伝えを知る', '#ffd36b')]  # この章の人物 (12-18 案 A、扉の次の画面の頭に重ねる = オーナー「B」)
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "ヒネコラの目と、部品の文字", "カルイの聖地とシンの記憶", GREEN))

S5_MATIKI = S("5-01-matiki", "長老マティキ", 2, 6, lambda w: [*cast_strip(CAST5), 
    face("act_4_karui_elder_portrait", "マティキ", "トゥコハマ族の長老", 160, 220, w=380, h=260, color=GREEN, L=0, o=1.0),
    quote("見えているものが現実ではないと<br>気づくべきだった！", "マティキ", 600, 230, 1180, size=46, L=1, o=0.2),
    box("ヒネコラの目", 600, 520, 560, color=GOLD, size=52, sub="カルイのいちばん神聖な場所", L=2, o=w(2, "ヒネコラ", -0.3), se="plaque"),
    face("act_4_navali", "ナヴァリ", "ヒネコラの目の番人", 1260, 520, w=420, h=200, color=BLUE, L=3, o=w(3, "ナヴァリ", -0.3))])

S5_B1 = S("5-02-yama", "ボス 白猿のヤマ", 7, 13, lambda w: boss(
    "png/poe2_act_4_yama.png", "白猿のヤマ",
    "死者の殿堂で<br>挑戦者をためす白い猿", "先祖の試練を<br>進むため", "認められて<br>死の母ヒネコラに会える",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S5_NAKANU = S("5-03-nakanu", "村ナカヌとナクラマコイ", 14, 17, lambda w: [
    scene("karuiloadingscreen"),
    quote("どうやらお前に<br>借りができたようだな", "族長タヴァカイ", 160, 220, 760, size=46, L=0, o=1.0),
    box("ナクラマコイ", 1000, 220, 760, color=RED, size=60, sub="掟を守るためなら<br>命までささげる戦士", L=1, o=w(1, "ナクラマコイ", -0.3), se="plaque"),
    chip("言い伝え「時の終わり」：世界を戦いにかりたてて倒れる", 160, 620, PURP, fg="#fff", size=38, L=2, o=w(2, "世界を", -0.4))])

S5_RUNE = S("5-04-precursor", "部品に刻まれた「先人」の文字", 18, 22, lambda w: [
    box("先人", 160, 220, 600, color=GOLD, size=64, sub="ヴァールよりずっと昔に<br>世界をおさめていた人たち", L=0, o=w(0, "先人", -0.3), se="plaque"),
    face("act_4_doryanihelmet", "ドリヤニ", "読めない", 820, 220, w=300, h=200, color=PURP, L=1, o=0.2),
    face("act_1_hoodedone", "シン", "なぜか読める", 1180, 220, w=300, h=200, color=BLUE, L=1, o=w(1, "シン", -0.3)),
    quote("私がとても若い頃、少年で、<br>まだ人間だった頃……", "シン", 820, 620, 960, size=38, L=2, o=w(2, "私が", -0.4)),
    stamp("まだ謎", 300, 620, L=3, o=w(3, "だれなのか", -0.2))])

S5_FORGE = S("5-05-forge", "先人の鍛冶場", 23, 27, lambda w: [
    quote("鍛造しなければならない", "三つ目の部品の文字", 160, 220, 760, size=52, L=0, o=1.0),
    chip("「鍛造」は動作ではない。場所の名前", 160, 450, GOLD, size=40, L=1, o=w(1, "場所", -0.5)),
    box("先人の鍛冶場", 1000, 220, 760, color=RED, size=60, sub="武器を仕上げるのに要る", L=2, o=w(2, "鍛冶場", -0.3), se="plaque"),
    face("act_4_kanufirstmate", "カヌ", "先祖の言い伝えを知る", 160, 540, w=420, h=110, color=GREEN, L=3, o=0.2),
    box("アラスタス", 1000, 540, 760, color=PURP, size=56, sub="鍛冶場のある島", L=3, o=w(3, "アラスタス", -0.3))])

S5_SUM = S("5-06-sum", "", 28, 28, lambda w: [recap("武器を仕上げるには先人の鍛冶場が要る<br>場所はアラスタス", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_MATIKI, S5_B1, S5_NAKANU, S5_RUNE, S5_FORGE, S5_SUM]
