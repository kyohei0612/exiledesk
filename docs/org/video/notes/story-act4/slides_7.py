"""章 7 先人の鍛冶場と、熱に呑まれた族長・まとめ (script-ch7.md、38 行)。鍛冶場 → 槍 → 第三の勅令の装具 → タヴァカイが奪う → ナカヌの血熱 → ボス タヴァカイ → 癒やしと約束 → オリアスへ → 寄り道のボス → まとめ → 宣伝。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, big, box, boss, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("7")
PURP = "#9a6ad0"
B = "video-act4/bosses/"

CAST7 = [('act_4_tavaki', 'タヴァカイ', '族長<br>マコルの父', '#e0503a'), ('act_4_makoru', 'マコル', '船長<br>族長の娘', '#ffd36b'), ('act_1_hoodedone', 'シン', '部品を<br>武器に鍛える', '#7fb2ff'), ('act_2_asala', 'アサラ', 'アクト 2 の<br>マラケスの長', '#ff8fc8')]  # この章の人物 (12-18 案 A、扉の次の画面の頭に重ねる = オーナー「B」)
S7_DOOR = S("7-00-door", "", 1, 1, lambda w: chdoor("7", "先人の鍛冶場と、熱に呑まれた族長", "武器の本当の名前", RED))

S7_FORGE = S("7-01-forge", "先人の鍛冶場", 2, 3, lambda w: [*cast_strip(CAST7), 
    box("先人の鍛冶場", 160, 220, 760, color=GOLD, size=60, sub="壁画には武器と魔獣", L=0, o=1.0, se="plaque"),
    face("act_1_hoodedone", "シン", "残る力をほとんど使って", 1000, 220, w=360, h=300, color=BLUE, L=1, o=0.2),
    chip("部品 → 一本の槍", 1420, 300, RED, fg="#fff", size=46, L=1, o=w(1, "槍", -0.4))])

S7_NAME = S("7-02-name", "武器の本当の名前", 4, 6, lambda w: [
    chip("隠れていた文字が浮かぶ", 160, 220, GOLD, size=40, L=0, o=1.0),
    big("第三の勅令の装具", 160, 320, 1600, size=100, color="#ffd36b", L=0, o=w(0, "第三", -0.3), se="plaque"),
    quote("穢れを浄化し……魔獣を破壊するという<br>唯一の目的のために設計されたようだ", "シン", 260, 500, 1400, size=46, L=1, o=0.2)])

S7_GRAB = S("7-03-grab", "槍をつかんだのは", 7, 9, lambda w: [
    face("act_4_tavaki", "タヴァカイ", "族長<br>マコルの父", 160, 220, w=340, h=320, color=RED, L=0, o=w(0, "タヴァカイ", -0.3)),
    quote("見よ！カルイの力を！", "族長タヴァカイ", 560, 230, 760, size=52, L=0, o=w(0, "見よ", -0.4)),
    chip("マコルが傷つき、タヴァカイは娘をかかえてナカヌへ", 560, 430, BLUE, size=38, L=1, o=0.3),
    box("武器の穢れ", 560, 560, 760, color=PURP, size=52, sub="近づく者を弱らせ、狂わせる", L=2, o=w(2, "穢れ", -0.3), se="plaque")])

S7_VILLAGE = S("7-04-village", "血熱の村", 10, 12, lambda w: [
    scene("karuiloadingscreen"),
    box("村中に血熱", 160, 220, 760, color=RED, size=60, L=0, o=1.0),
    quote("最強の一人だけが<br>残るまで戦うのだ", "タヴァカイの宣言", 1000, 230, 760, size=50, L=1, o=w(1, "最強", -0.4))])

S7_B1 = S("7-05-tavakai", "ボス 族長、タヴァカイ", 13, 19, lambda w: boss(
    B + "act4_TavakaiConsumed.jpg", "族長、<br>タヴァカイ",
    "マコルの父。武器の穢れと<br>熱に呑まれている", "止めて<br>武器を取り戻すため", "正気に戻り<br>「許してくれ……我が娘よ」",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S7_HEAL = S("7-06-heal", "癒やしと約束", 20, 23, lambda w: [
    face("act_1_hoodedone", "シン", "武器で熱を吸い取る", 160, 220, w=360, h=230, color=BLUE, L=0, o=1.0),
    chip("その代わり：オリアナと戦う時に力を貸す", 580, 250, GOLD, size=40, L=1, o=0.3),
    quote("約束しよう", "族長タヴァカイ", 580, 380, 560, size=52, L=1, o=w(1, "約束", -0.3)),
    face("act_4_makoru", "マコル", "船長<br>族長の娘", 1460, 220, w=300, h=170, color=GOLD, L=3, o=0.2),
    quote("これがあたしと父さんの関係を癒やすきっかけとなるかもしれない", "船長マコル", 160, 640, 1600, size=40, L=3, o=w(3, "これが", -0.4))])

S7_SAIL = S("7-07-sail", "オリアスへ", 24, 25, lambda w: [
    scene("act4sailing"),
    face("act_2_asala", "アサラ", "アクト 2 のマラケスの長", 160, 220, w=380, h=320, color=GOLD, L=0, o=1.0),
    quote("運命の時……オリアスへの帰還だ。<br>直ちに出航するぞ", "シン", 600, 260, 1180, size=50, L=1, o=0.3)])

S7_SIDE = S("7-08-side", "寄り道のボス", 26, 27, lambda w: [
    face("", "盲目の獣", "キンの島の寄り道", 160, 220, w=440, h=330, color=RED, file="bosses/The_Blind_Beast.jpg", L=0, o=1.0, se="plaque"),
    face("", "ホホジロザメ", "呪い師カイマナの頼み<br>血熱の薬に鮫のヒレ", 1000, 220, w=440, h=330, color=BLUE, file=B + "act4_GreatWhite.jpg",
         L=0, o=w(0, "ホホジロザメ", -0.3)),
    face("act_4_medicine_lady_portrait", "カイマナ", "呪い師", 1500, 260, w=260, h=220, color=GREEN, L=1, o=w(1, "カイマナ", -0.3))])

S7_SUM1 = S("7-09-sum1", "", 28, 28, lambda w: [recap("武器を鍛え直し、狂った族長を止めて<br>カルイとマラケスを味方にオリアスへ", L=0, o=0.6)])

S7_ALL = S("7-10-sum", "アクト 4 のまとめ", 29, 33, lambda w: [
    box("① 船でカルイの島々をめぐり、武器の部品を集めた<br>② 黄昏の教団の頭の一人はオリアナ。魔獣はオリアスに<br>③ 武器の穢れで狂った族長を止め、カルイが味方に",
        160, 250, 1600, color=GOLD, size=44, L=0, o=1.0, fx="up", se="plaque")])

S7_AD = S("7-11-ad", "", 34, 38, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S7_DOOR, S7_FORGE, S7_NAME, S7_GRAB, S7_VILLAGE, S7_B1, S7_HEAL, S7_SAIL, S7_SIDE, S7_SUM1, S7_ALL, S7_AD]
