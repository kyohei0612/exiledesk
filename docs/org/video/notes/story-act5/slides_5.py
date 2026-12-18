"""章 5 裏道とハイテンプラーの屋敷 (script-ch5.md、21 行)。門は無理 → 墓地の裏道 → 屋敷 → 隠し通路と胸像 → ボス シロ → ドミナス → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("5")
PURP = "#9a6ad0"
B = "video-act5/bosses/"
CED, ELW = "act_5_cedrus_portrait", "act_5_elwallian_portrait"

CAST5 = [(ELW, 'エルウィニアン', '裏道の案内<br>屋敷で育った', PINK), (CED, 'セドラス', '派手に<br>戦いすぎた', GREEN), (B + 'act5_Siro.jpg', 'シロ', 'ボス<br>屋敷の獣', RED)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "裏道とハイテンプラーの屋敷", "教団の壁の中へ", PINK))

S5_WAY = S("5-01-way", "裏道", 2, 4, lambda w: [*cast_strip(CAST5),
    scene("graveyard"),
    quote("これじゃああの門から入るのは<br>諦めたほうがいい", "セドラス", 160, 220, 760, size=44, L=0, o=w(0, "これじゃ", -0.4)),
    quote("寺院の向こう側に<br>古い墓地があるわ", "エルウィニアン", 1000, 220, 760, size=44, L=1, o=w(1, "寺院", -0.4)),
    chip("聖なる墓地 → セシリアの庭園 → 堕ちたる屋敷", 160, 560, GOLD, size=44, L=2, o=0.2)])

S5_ESTATE = S("5-02-estate", "ハイテンプラーの屋敷", 5, 8, lambda w: [
    box("ハイテンプラーの屋敷", 160, 220, 760, color=GOLD, size=52, sub="エルウィニアンが育った屋敷<br>ハイ・テンプラー ＝ テンプラーの一番上", L=0, o=1.0, se="plaque"),
    box("隠し通路", 1000, 220, 760, color=GREEN, size=56, sub="食堂の暖炉の裏<br>教団の壁の中へ通じる", L=1, o=w(1, "隠し通路", -0.3)),
    chip("胸像 4 つを台座に置く", 1000, 560, BLUE, size=44, L=2, o=w(2, "胸像", -0.3)),
    quote("あなたには手を出すけどね", "エルウィニアン (ジェムリングのこと)", 400, 670, 760, size=40, L=3, o=w(3, "あなたには", -0.4))])

S5_B1 = S("5-03-siro", "ボス 苦悶の獣、シロ", 9, 15, lambda w: boss(
    B + "act5_Siro.jpg", "苦悶の獣、<br>シロ",
    "屋敷にいる獣<br>ずっとエルウィニアンを守っていた", "目を覚まして<br>立ちふさがる", "隠し通路の先へ<br>「前は良い子だったのよ」",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S5_DOM = S("5-04-dominus", "ドミナス", 16, 20, lambda w: [
    box("ドミナス", 160, 220, 640, color=PURP, size=60, sub="屋敷の最後の主<br>昔のハイ・テンプラー", L=0, o=1.0, se="plaque"),
    quote("ドミナスが穢れが生み出すものに<br>心を囚われていたのは公然の秘密だった", "シン", 880, 220, 900, size=38, L=1, o=0.2),
    chip("日誌：教団を皆殺しにしない代わりに、手伝わせた", 160, 560, RED, fg="#fff", size=40, L=2, o=w(2, "日誌", -0.3)),
    chip("テンプラーの頭は教団を知っていた", 160, 690, GOLD, size=44, L=4, o=0.2)])

S5_SUM = S("5-05-sum", "", 21, 21, lambda w: [recap("エルウィニアンの裏道と屋敷の隠し通路で<br>教団の壁の中へ入った", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_WAY, S5_ESTATE, S5_B1, S5_DOM, S5_SUM]
