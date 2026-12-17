"""章 3 見捨てられし場所と、コアの番人 (script-ch3.md、31 行)。言い伝え → キメラの湿地 → ボス ザイクルシアン → ジクアニと日誌 → 黒き顎 → 日誌の最後 → ボス ジコアトル → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, stamp

S = slides_of("3")
PURP = "#9a6ad0"

S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "見捨てられし場所と、コアの番人", "大きなソウル・コアを求めて", PURP))

S3_PLACE = S("3-01-place", "セルヴィの言い伝え", 2, 3, lambda w: [
    face("act_3_servi", "セルヴィ", "", 160, 220, w=340, h=340, color=GREEN, L=0, o=1.0),
    box("見捨てられし場所", 620, 260, 1140, color=PURP, size=64, sub="湿地の向こうのヴァールの遺跡<br>「行ってはいけない」と言われてきた", L=0, o=w(0, "見捨て", -0.3), se="plaque")])

S3_CHIM = S("3-02-chimera", "キメラの湿地", 4, 5, lambda w: [
    scene("act3forestexpedition"),
    box("キメラの湿地", 160, 240, 760, color=GREEN, size=60, sub="ジャングルでいちばん凶暴な獣たちの巣", L=0, o=1.0),
    box("キメラ", 1000, 240, 760, color=RED, size=60, sub="ヴァールが穢れの力で<br>生き物をかけ合わせた獣", L=1, o=w(1, "キメラ", -0.3), se="plaque")])

S3_B1 = S("3-03-xyclucian", "ボス キメラ、ザイクルシアン", 6, 12, lambda w: boss(
    "video-act3/bosses/act3_Xyclucian.jpg", "キメラ、<br>ザイクルシアン",
    "ヴァールが作り出した<br>キメラの一体", "工房の入り口を<br>守っていた", "ヴァールの工房<br>「ジクアニのマシナリウム」へ",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S3_JIQ = S("3-04-jiquani", "ジクアニの工房", 13, 17, lambda w: [
    box("ジクアニ", 160, 220, 760, color=GOLD, size=60, sub="ヴァールの「工業のアーキテクト」<br>＝ ものづくりのいちばんえらい人", L=0, o=1.0, se="plaque"),
    chip("コンストラクト ＝ 人の魂で動く石の人形", 160, 540, BLUE, size=38, L=1, o=w(1, "コンストラクト", -0.3)),
    quote("三月の間に<br>ソウル・コアの出荷が七十四回。<br>だがそれでも足りない", "ジクアニの日誌", 1000, 230, 820, size=40, L=2, o=1.0),
    chip("ドリヤニの命令で、何かに備えていた？", 1000, 600, RED, fg="#fff", size=38, L=4, o=w(4, "ドリヤニ", -0.3))])

S3_JAW = S("3-05-blackjaw", "亡霊、黒き顎", 18, 19, lambda w: [
    face("", "亡霊、黒き顎", "ボス", 160, 250, w=440, h=380, color=RED, file="video-act3/bosses/act3_Blackjaw.jpg", L=0, o=1.0, se="plaque"),
    box("日誌に出てくる罪人と、同じ名前", 680, 260, 1080, color=GOLD, size=46, L=0, o=w(0, "同じ名前", -0.3)),
    box("罰として、ソウル・コアに閉じこめられた", 680, 450, 1080, color=RED, size=44, sub="石の姿になっても、心が残っていた", L=1, o=0.3)])

S3_DIARY = S("3-06-diary", "日誌の最後", 20, 22, lambda w: [
    quote("死よりも恐ろしい罰として使っていたものに<br>自分の命を流し込む勇気が<br>私にあるだろうか？", "ジクアニの日誌", 260, 230, 1400, size=50, L=0, o=1.0),
    stamp("本当にそうした？ は まだ謎", 620, 650, 52, color=PINK, L=2, o=w(2, "はっきり", -0.3))])

S3_SANCT = S("3-07-sanctum", "聖所", 23, 23, lambda w: [
    box("聖所の壁に、大きなソウル・コア", 260, 300, 1400, color=RED, size=60, L=0, o=0.5, se="plaque")])

S3_B2 = S("3-08-zicoatl", "ボス コアの番人、ジコアトル", 24, 30, lambda w: boss(
    "video-act3/bosses/act3_Zicoatl.jpg", "コアの番人、<br>ジコアトル",
    "コアを守る石の巨人<br>(中にジクアニの魂？)", "大きなソウル・コアを<br>外して持っていこうとした", "大きなソウル・コアが<br>手に入る",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S3_SUM = S("3-09-sum", "", 31, 31, lambda w: [recap("ヴァールの工房で番人を倒して<br>大きなソウル・コアを手に入れた", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_PLACE, S3_CHIM, S3_B1, S3_JIQ, S3_JAW, S3_DIARY, S3_SANCT, S3_B2, S3_SUM]
