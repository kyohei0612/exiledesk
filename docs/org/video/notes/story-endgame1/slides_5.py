"""章 5 先人の城塞と燃えるモノリス (script-ch5.md、15 行、12-21 ゲームの進みと合わせた版)。古のゲートウェイへ (ゲームでは) → 霊脈の中心 = 城塞 →
燃えるモノリス → アルヴァ「灰の時代」→ 城塞の中へ → レバー 4 つ・中央プラットフォーム (ゲームでは) → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, scene, slides_of

S = slides_of("5")
PURP = "#9a6ad0"
DORY, ALVA = "act_4_doryani", "png/alvaportrait.png"

CAST5 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP), (ALVA, "アルヴァ", "トレジャー<br>ハンター", GOLD)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "先人の城塞", "燃えるモノリス", RED))

S5_NEXT = S("5-01-next", "塔の次は", 2, 2, lambda w: [*cast_strip(CAST5),
    scene("divinity", dim=0.72),
    game("先人の塔でビーコンを起動すると、次の目的は", 160, 220, 1600, size=44, quote="古のゲートウェイに移動しろ", head="ゲームでは (クエストの文)",
         L=0, o=1.0, se="plaque")])

S5_FORT = S("5-02-fort", "霊脈の中心", 3, 4, lambda w: [
    scene("castleloadingscreen"),
    quote("全ての霊脈は城塞に繋がっている", "ドリヤニ", 160, 220, 1000, size=44, L=0, o=1.0),
    box("城塞", 1240, 220, 540, color=GOLD, size=64, sub="先人の大きな砦", L=1, o=0.3, se="plaque"),
    quote("私はあれが都市だったとも、ただの砦であったとも考えていない。<br>あれは何か巨大な規模のプロジェクトの心臓部だ", "ドリヤニ", 160, 470, 1600, size=38,
          L=1, o=w(1, "私はあれが", -0.4))])

S5_MONO = S("5-03-mono", "燃えるモノリス", 5, 7, lambda w: [
    scene("monolith"),
    box("燃えるモノリス", 160, 220, 860, color=RED, size=60, sub="空までとどく大きな炎の柱", L=0, o=1.0, se="plaque"),
    quote("もしあれが穢れた者共の<br>手に渡れば、何が起こるか…", "ドリヤニ", 1100, 220, 680, size=34, L=2, o=w(2, "もしあれが", -0.4)),
    quote("穢れならば解るが、今まで見たことのないものだ。<br>我の直感が、そこに到達すべき最初の者は貴様だと告げている", "ドリヤニ", 160, 480, 1600, size=38,
          L=1, o=w(1, "穢れならば", -0.4))])

S5_ASH = S("5-04-ash", "灰の時代", 8, 10, lambda w: [
    scene("townfire", dim=0.72),
    face("", "アルヴァ", "", 160, 220, w=300, h=220, file=ALVA, color=GOLD, L=0, o=1.0),
    quote("灰の時代については色々なことが書かれているわ。<br>大地を焼いた炎、太陽を覆い隠した雲、『世界の冬』……", "アルヴァ", 530, 220, 1250, size=36,
          L=0, o=w(0, "灰の時代", -0.4)),
    box("灰の時代", 160, 600, 560, color=RED, size=52, L=0, o=w(0, "大地を焼いた", -0.3), se="plaque"),
    chip("大地を焼いた炎って……", 800, 610, PINK, size=42, L=1, o=0.3),
    chip("なぜかは、後半で分かる", 800, 720, GOLD, size=38, L=2, o=w(2, "後半", -0.3))])

S5_IN = S("5-05-in", "城塞の中へ", 11, 11, lambda w: [
    scene("castleloadingscreen", dim=0.75),
    game("古のゲートウェイから城塞の中へ", 160, 220, 1600, size=48, L=0, o=1.0, se="plaque"),
    quote("ふむ……この場のエネルギーは……膨大だ", "ドリヤニ", 160, 440, 820, size=36, L=0, o=w(0, "ふむ", -0.4)),
    chip("「今のところは……想定外を想定せよ！」", 1040, 470, RED, fg="#fff", size=36, L=0, o=w(0, "今のところ", -0.4))])

S5_LEVER = S("5-06-lever", "中央の台へ", 12, 14, lambda w: [
    scene("castleloadingscreen", dim=0.78),
    game("「レバーを見つけて使用しろ」× 4<br>→「中央プラットフォームに到達しろ」→「ドリヤニを呼べ」", 160, 220, 1600, size=44,
         head="ゲームでは (クエストの文)", L=0, o=1.0, se="plaque"),
    chip("中央の台で、ドリヤニを呼ぶ", 160, 500, GREEN, size=44, L=1, o=0.2),
    box("とんでもない物が目を覚ます……", 160, 620, 1100, color=RED, size=48, sub="次の章で", L=2, o=w(2, "とんでもない", -0.3))])

S5_SUM = S("5-07-sum", "", 15, 15, lambda w: [recap("ビーコンの次は、古のゲートウェイから先人の城塞へ<br>レバーを四つ動かし、中央の台へ", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_NEXT, S5_FORT, S5_MONO, S5_ASH, S5_IN, S5_LEVER, S5_SUM]
