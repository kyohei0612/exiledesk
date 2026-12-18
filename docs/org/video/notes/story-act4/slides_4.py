"""章 4 霧の島の封印と、族長タヴァカイ (script-ch4.md、28 行)。ケッジ湾 → 旅の終わりのトーテム → フレイヤ → ルーンの釘 → 正体 → タヴァカイ → テカル → 血熱 → マコルは娘 → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, quote, recap, scene, slides_of, stamp, who_box

S = slides_of("4")
PURP = "#9a6ad0"

CAST4 = [('act_4_tavaki', 'タヴァカイ', '族長<br>マコルの父', '#e0503a'), ('act_4_makoru', 'マコル', '船長<br>族長の娘', '#ffd36b'), ('act_4_lily_rose_mum', 'フレイヤ', 'トーテムに<br>閉じこめられていた', '#ff8fc8'), ('act_4_act4tujen', 'トゥージェン', '港長<br>霧の頼み', '#7fb2ff')]  # この章の人物 (12-18 案 A、扉の次の画面の頭に重ねる = オーナー「B」)
S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "霧の島の封印と、族長タヴァカイ", "破ってはいけなかった封印", PURP))

S4_FOG = S("4-01-fog", "霧のケッジ湾", 2, 3, lambda w: [*cast_strip(CAST4), 
    scene("act4deadshipsisland"),
    box("ケッジ湾", 160, 220, 760, color=BLUE, size=60, sub="霧が出て、船が戻らない", L=0, o=1.0, se="plaque"),
    quote("彼女が私に呼び掛けてきた！<br>彼女の声を聞いたんだ！", "船長の航海日誌", 1000, 240, 760, size=44, L=1, o=w(1, "彼女が", -0.4))])

S4_TOTEM = S("4-02-totem", "旅の終わりのトーテム", 4, 5, lambda w: [
    box("トーテム", 160, 220, 760, color=GOLD, size=60, sub="カルイの先祖の柱の像", L=0, o=1.0, se="plaque"),
    quote("それの言葉に耳を貸してはならない。<br>話す言葉の全てが嘘だ", "タヴァカイの警告", 160, 520, 1600, size=46, L=1, o=w(1, "それの", -0.4))])

S4_FREYA = S("4-03-freya", "フレイヤ・ハートリン？", 6, 9, lambda w: [
    face("act_4_lily_rose_mum", "フレイヤ・ハートリン", "と名乗る女<br>トーテムに閉じこめられていた", 160, 220, w=460, h=380, color=PINK, L=0, o=w(0, "フレイヤ", -0.3)),
    chip("船乗りの母。船が岩にぶつかってからずっとここに", 680, 260, BLUE, size=38, L=1, o=0.3),
    quote("最後に一度だけ、<br>あの子に会いにいけますね……", "フレイヤ", 680, 420, 1100, size=48, L=2, o=0.3)])

S4_NAIL = S("4-04-nail", "ルーンの釘で封印を破る", 10, 14, lambda w: [
    face("act_4_act4dannig", "ダニグ", "町の鍛冶師", 160, 220, w=340, h=240, color=GOLD, L=0, o=1.0),
    chip("ヴェリシウム ＋ ルーン ＝ 封印を破る釘", 560, 250, GOLD, size=40, L=0, o=w(0, "釘", -0.4)),
    stamp("フレイヤではなかった", 600, 380, size=56, L=1, o=w(1, "フレイヤ", -0.2)),
    face("", "恐怖の顕現、<br>オムニフォビア", "攻略サイトでの正体", 1360, 220, w=400, h=200, color=PURP, file="video-act4/bosses/act4_Omniphobia_fx.png", L=2, o=w(2, "恐怖", -0.3)),
    quote("あれが何だったのかわからねえが、考えるだけで寒気がする", "港長トゥージェン", 560, 650, 1200, size=38, L=3, o=w(3, "あれが", -0.4))])

S4_TAVA = S("4-05-tavakai", "族長タヴァカイ", 15, 21, lambda w: [
    face("act_4_tavaki", "タヴァカイ", "トゥコハマ族の族長", 160, 220, w=380, h=340, color=RED, L=0, o=1.0, se="plaque"),
    quote("お前は欺く者、<br>テカルを解放してしまったのだ！", "族長タヴァカイ", 600, 230, 1180, size=46, L=1, o=0.2),
    box("欺く者テカル", 600, 510, 560, color=PURP, size=48, sub="どんな姿にもなれ、心をまどわす<br>二十年前に目を覚ました", L=3, o=w(3, "見張って", -0.3)),
    chip("よそ者ぎらい：カルイの人が連れ去られてきた", 600, 770, RED, fg="#fff", size=34, L=5, o=w(5, "よそ者", -0.4))])

S4_FEVER = S("4-06-fever", "血熱と、武器", 22, 25, lambda w: [
    box("血熱", 160, 220, 760, color=RED, size=64, sub="島々に広がる病", L=0, o=1.0, se="plaque"),
    arrow(940, 300, L=2, o=w(2, "穢れ", -0.4)),
    chip("原因 ＝ 穢れが血をよごす (カルイの考え)", 160, 520, PURP, fg="#fff", size=40, L=2, o=w(2, "穢れ", -0.3)),
    box("武器で治せる？", 1080, 220, 700, color=GREEN, size=56, L=1, o=w(1, "治せ", -0.3)),
    quote("私が求めるのは言葉ではなく行動だ。お前を見ているぞ", "族長タヴァカイ", 160, 660, 1600, size=42, L=3, o=w(3, "私が", -0.4))])

S4_DAUGHTER = S("4-07-daughter", "マコルはタヴァカイの娘", 26, 28, lambda w: [
    face("act_4_tavaki", "タヴァカイ", "掟を守る父", 160, 220, w=380, h=300, color=RED, L=0, o=1.0),
    arrow(580, 330, sym="⇔", L=0, o=w(0, "娘", -0.3)),
    face("act_4_makoru", "マコル", "外の世界へ出た娘", 720, 220, w=380, h=300, color=GOLD, L=0, o=w(0, "娘", -0.3), se="plaque"),
    quote("世界は変わり続ける。<br>カルイだって変わらないといけない", "船長マコル", 1160, 240, 620, size=40, L=2, o=w(2, "世界は", -0.4))])

S4_SUM = S("4-08-sum", "", 29, 29, lambda w: [recap("知らずにカルイの封印を破ってしまったけど<br>族長タヴァカイは武器探しを許してくれた", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_FOG, S4_TOTEM, S4_FREYA, S4_NAIL, S4_TAVA, S4_FEVER, S4_DAUGHTER, S4_SUM]
