"""章 7 大災害・まとめ・宣伝 (script-ch7.md、30 行)。大災害 → 墓の都とドリヤニの決め → 4 人の思い → 寄り道のボス 2 人 → まとめ → 宣伝。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, big, box, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("7")
PURP = "#9a6ad0"
ALVA = "png/alvaportrait.png"

S7_DOOR = S("7-00-door", "", 1, 1, lambda w: chdoor("7", "大災害・まとめ", "今の時代へ", PURP))

S7_CATA = S("7-01-cata", "大災害の日", 2, 5, lambda w: [
    scene("act3sacrifice", dim=0.7),
    big("大災害", 260, 200, 1400, size=130, color="#e0503a", L=0, o=0.8, se="plaque"),
    chip("門をくぐって、今の時代へにげ帰る", 590, 430, BLUE, size=44, L=1, o=0.3),
    quote("ヴァールの遺跡がどうしてあんな風になったのか<br>わかった、とだけ言っておくわ", "アルヴァ", 360, 560, 1200, size=42, L=2, o=w(2, "ヴァールの遺跡", -0.4))])

S7_DORY = S("7-02-tomb", "墓になった都", 6, 9, lambda w: [
    scene("act3forestexpedition"),
    face("act_4_doryani", "ドリヤニ", "", 160, 220, w=340, h=340, color=PURP, L=0, o=1.0),
    quote("この都市はただの墓に過ぎない", "ドリヤニ", 580, 230, 1200, size=50, L=0, o=w(0, "墓", -0.5)),
    chip("アルヴァの血 ＝ ヴァールはまだ終わっていない", 580, 440, GOLD, size=40, L=1, o=0.3),
    box("ナーマカヌイ", 580, 560, 560, color=GREEN, size=52, sub="カルイの島々<br>武器の部品を探す", L=2, o=w(2, "ナーマカヌイ", -0.3), se="plaque"),
    box("キングスマーチ", 1200, 560, 560, color=BLUE, size=52, sub="港町<br>アルヴァが連れていく", L=3, o=w(3, "キングスマーチ", -0.3))])

S7_TRUST = S("7-03-trust", "ドリヤニを連れていって？", 10, 16, lambda w: [
    face("endgame_sinnohood", "シン", "信用はしないが<br>目的は同じ", 160, 240, w=380, h=240, color=BLUE, L=2, o=0.3),
    face("", "アルヴァ", "背中を<br>見せないことね", 600, 240, w=380, h=240, color=GOLD, file=ALVA, L=3, o=0.3),
    face("act_3_servi", "セルヴィ", "最も暗い物語の<br>中の者さ", 1040, 240, w=380, h=240, color=GREEN, L=4, o=0.3),
    face("act_3_oswald", "オズワルド", "俺が死んだら<br>化けて出てやる", 1480, 240, w=380, h=240, color=RED, L=5, o=0.3),
    chip("ドリヤニを連れていって、みんなは？", 560, 740, PINK, size=44, L=0, o=1.0)])

S7_SIDE = S("7-04-side", "寄り道のボス", 17, 19, lambda w: [
    face("", "沼地の魔女、<br>イグナグドゥク", "子供をさらう魔女<br>倒すと子供たちの魂を解き放つ", 160, 240, w=440, h=330, color=RED,
         file="video-act3/bosses/act3_Ignagduk.jpg", L=0, o=1.0, se="plaque"),
    face("", "鍛造場主、<br>メクトゥル", "宝物庫のボス<br>倒すと富の神のハンマー", 1000, 240, w=440, h=330, color=GOLD,
         file="video-act3/bosses/act3_Mektul.jpg", L=0, o=w(0, "メクトゥル", -0.3))])

S7_SUM1 = S("7-05-sum1", "", 20, 20, lambda w: [recap("大災害からにげ帰って、ドリヤニと一緒に<br>古の武器を探しにカルイの島々へ", L=0, o=0.6)])

S7_ALL = S("7-06-sum", "アクト 3 のまとめ", 21, 25, lambda w: [
    box("① 沈んだ都の水を抜き、時の門を見つけた<br>② アルヴァの血で二千年前へ。ドリヤニを今の時代へ<br>③ 大災害の原因は、女王アッツィリの魔獣との交信",
        160, 250, 1600, color=GOLD, size=44, L=0, o=1.0, fx="up", se="plaque")])

S7_AD = S("7-07-ad", "", 26, 30, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S7_DOOR, S7_CATA, S7_DORY, S7_TRUST, S7_SIDE, S7_SUM1, S7_ALL, S7_AD]
