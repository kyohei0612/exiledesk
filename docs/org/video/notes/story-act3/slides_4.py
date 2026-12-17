"""章 4 湖の水を抜く・汚物の頂 (script-ch4.md、24 行)。マトラン水路 → セルヴィの息子 → 沈んだ都市とセルヴィの怒り → コペク神殿の扉 → 汚物の頂 → ボス 汚物の女王 → まとめ。"""

from kit import BLUE, GOLD, GREEN, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("4")
ALVA = "png/alvaportrait.png"

S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "湖の水を抜く・汚物の頂", "沈んだ都があらわれる", BLUE))

S4_WATER = S("4-01-water", "マトラン水路", 2, 3, lambda w: [
    box("マトラン水路", 160, 240, 760, color=BLUE, size=64, sub="ソウル・コアで祭壇を動かすと<br>道がひらく", L=0, o=1.0, se="plaque"),
    box("ヴァールの「安全装置」", 1000, 240, 760, color=RED, size=52, sub="街を丸ごと沈めることもできる", L=1, o=w(1, "安全装置", -0.3))])

S4_SON = S("4-02-son", "セルヴィの息子", 4, 6, lambda w: [
    face("act_3_servi", "セルヴィ", "息子を亡くした", 160, 220, w=340, h=340, color=GREEN, L=0, o=1.0),
    quote("約束してくれ……エイプスに父が死んだことを<br>言わないでくれ。あの子をもう一日<br>子供でいさせてやってくれ……", "セルヴィ", 580, 250, 1200, size=44,
          L=1, o=w(1, "エイプス", -0.5))])

S4_DRAIN = S("4-03-drain", "沈んだ都市", 7, 10, lambda w: [
    scene("act3forestexpedition"),
    box("沈んだ都市", 160, 230, 760, color=GOLD, size=64, sub="湖の水が引いて、姿をあらわす", L=0, o=1.0, se="plaque"),
    chip("湖の水 ＝ 部族の守りだった", 160, 520, RED, fg="#fff", size=42, L=1, o=w(1, "守り", -0.4)),
    quote("あんたは埋まったままにしておけば<br>よかった凶兆を浮上させちまった。<br>後悔することになるよ", "セルヴィ", 1000, 230, 820, size=40, L=2, o=0.3)])

S4_KOPEC = S("4-04-kopec", "コペク神殿の扉", 11, 13, lambda w: [
    box("コペク神殿", 160, 230, 760, color=GOLD, size=64, sub="ヴァールの太陽の神「コペク」の神殿", L=0, o=1.0, se="plaque"),
    chip("扉の鍵の、像のかけらが足りない", 160, 520, RED, fg="#fff", size=42, L=1, o=0.3),
    face("", "アルヴァ", "金の像は<br>「アゴラット」のてっぺん？", 1100, 220, w=380, h=300, color=GOLD, file=ALVA, L=2, o=w(2, "金", -0.3))])

S4_APEX = S("4-05-apex", "汚物の頂", 14, 16, lambda w: [
    box("汚物の頂", 460, 230, 1000, color=RED, size=64, sub="今のアゴラットのてっぺん", L=0, o=w(0, "汚物", -0.3), se="plaque"),
    chip("大災害を生きのびた人たち", 460, 520, GOLD, size=40, L=2, o=w(2, "生きのびた", -0.3)),
    chip("幻を見せる物を食べ続ける", 460, 620, GREEN, size=40, L=2, o=w(2, "幻", -0.3)),
    chip("「母」と呼ぶ女王をあがめる", 460, 720, RED, fg="#fff", size=40, L=2, o=w(2, "母", -0.3))])

S4_B = S("4-06-queen", "ボス 汚物の女王", 17, 23, lambda w: boss(
    "video-act3/bosses/act3_QueenOfFilth.jpg", "汚物の女王",
    "汚物の頂の人たちが<br>「母」とあがめる女王", "神殿の扉を開ける像が<br>この頂にある", "「寺院の扉の偶像」で<br>コペク神殿の扉が開く",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S4_SUM = S("4-07-sum", "", 24, 24, lambda w: [recap("湖の水を抜いて沈んだ都を出し<br>女王を倒して、神殿の鍵を手に入れた", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_WATER, S4_SON, S4_DRAIN, S4_KOPEC, S4_APEX, S4_B, S4_SUM]
