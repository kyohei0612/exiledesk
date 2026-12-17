"""章 2 ジャングルの遺跡と、ソウル・コア (script-ch2.md、23 行)。グウェンドリン → ボス シルバーフィスト → セバスチャンとヨリック → 石の祭壇 → ソウル・コア → まとめ。"""

from kit import BLUE, GOLD, GREEN, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, who_box

S = slides_of("2")
PURP = "#9a6ad0"

S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "ジャングルの遺跡と、ソウル・コア", "水路を探して", GREEN))

S2_GWEN = S("2-01-gwen", "ジャングルの遺跡", 2, 4, lambda w: [
    scene("act3forestexpedition"),
    face("act_3_gwendolyn", "グウェンドリン", "遺跡の小さな野営地を<br>仕切る宝探し", 160, 220, w=380, h=320, color=GOLD, L=1, o=w(1, "グウェンドリン", -0.3)),
    quote("最近化物どもが荒れてるんだ。<br>今は……まるであたしらを狩っているみたいだ", "グウェンドリン", 620, 260, 1140, size=44, L=2, o=0.3),
    box("水路を探して、ジャングルの奥へ", 620, 620, 1140, color=GREEN, size=44, L=0, o=0.3)])

S2_B1 = S("2-02-silverfist", "ボス マイティ・シルバーフィスト", 5, 11, lambda w: boss(
    "video-act3/bosses/act3_Silverfist.jpg", "マイティ・<br>シルバーフィスト",
    "腕が四本ある獣の群れの<br>ボスの、大きな猿", "化け物が荒れて、野営地の人が<br>何日も外に出られない", "化け物を追いはらい<br>ジャングルの奥へ",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S2_SEB = S("2-03-sebastian", "害虫の荒れ地", 12, 13, lambda w: [
    face("act_3_sebastiancarroway", "セバスチャン", "害虫の荒れ地の<br>ベテラン", 160, 220, w=380, h=320, color=GOLD, L=0, o=1.0),
    who_box("ヨリック", "湿地をまかされた新入り<br>一か月、連絡なし", 620, 220, w=380, h=320, color=PURP, L=1, o=w(1, "ヨリック", -0.3))])

S2_ALTAR = S("2-04-altar", "石の祭壇", 14, 15, lambda w: [
    box("石の祭壇", 460, 260, 1000, color=GOLD, size=64, sub="水路を動かす仕掛け", L=0, o=1.0, se="plaque"),
    chip("これで水が抜ける！？", 700, 600, GREEN, size=48, L=1, o=0.2)])

S2_CORE = S("2-05-core", "ソウル・コア", 16, 22, lambda w: [
    box("ソウル・コア", 160, 220, 760, color=RED, size=64, sub="生きた人を生贄にして<br>命の力を赤い結晶に閉じこめた物", L=0, o=w(0, "ソウル", -0.3), se="plaque"),
    chip("中で、今も苦しんでいる？", 160, 580, PURP, fg="#fff", size=42, L=3, o=w(3, "苦しみ", -0.4)),
    chip("ヴァールの機械・石の人形の動力", 1000, 240, GOLD, size=40, L=5, o=w(5, "機械", -0.3)),
    box("こんなに大きな祭壇を<br>動かせるコアは？", 1000, 380, 760, color=BLUE, size=48, L=6, o=w(6, "だれも", -0.3)),
    chip("→ セルヴィに聞く", 1000, 640, GREEN, size=44, L=6, o=w(6, "セルヴィ", -0.3))])

S2_SUM = S("2-06-sum", "", 23, 23, lambda w: [recap("祭壇は見つかったけど<br>動かすには、大きなソウル・コアが要る", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_GWEN, S2_B1, S2_SEB, S2_ALTAR, S2_CORE, S2_SUM]
