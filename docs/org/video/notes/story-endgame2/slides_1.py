"""章 1 危機のフラグメント (script-ch1.md、10 行)。モノリスの扉 → 三つの欠片 → エニグマの間 → ジオノール伯爵とドリヤニ (謎) → まとめ。
エニグマの間の二人は文に「倒せ」しか無いので 3 段を付けず「謎」の札だけ (README 13)。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, scene, slides_of, stamp

S = slides_of("1")
PURP = "#9a6ad0"
DORY = "act_4_doryani"

CAST1 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP), ("act_1_ironcount", "ジオノール伯爵", "アクト 1 で<br>倒した", RED)]
S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "危機のフラグメント", "モノリスの扉", RED))

S1_FRAG = S("1-01-frag", "三つの欠片", 2, 5, lambda w: [*cast_strip(CAST1),
    scene("monolith"),
    box("危機のフラグメント", 160, 220, 900, color=RED, size=56, sub="フラグメント ＝ かけら", L=0, o=1.0, se="plaque"),
    quote("この扉……三つの欠片が必要だ。一つは既に嵌っている。これはどこか……おかしく感じる", "ドリヤニ", 160, 450, 1600, size=34,
          L=1, o=w(1, "この扉", -0.4)),
    quote("待て、城塞の更に奥で二つ似たような固有信号を検知した", "ドリヤニ", 160, 640, 1600, size=38, L=2, o=w(2, "待て", -0.4)),
    chip("残りの二つを探しに！", 1140, 260, GREEN, size=44, L=3, o=0.2)])

S1_ENIGMA = S("1-02-enigma", "エニグマの間", 6, 9, lambda w: [
    scene("castleloadingscreen", dim=0.72),
    box("エニグマの間", 160, 220, 720, color=PURP, size=56, sub="エニグマ ＝ なぞ", L=0, o=1.0, se="plaque"),
    chip("城塞の東と西の門をぬけて", 960, 260, GOLD, size=40, L=0, o=w(0, "東と西", -0.3)),
    face("act_1_ironcount", "ジオノール伯爵", "アクト 1 で倒した", 160, 460, w=320, h=170, color=RED, L=1, o=w(1, "ジオノール", -0.3)),
    face(DORY, "ドリヤニ", "すぐそばにいるのに", 520, 460, w=320, h=170, color=PURP, L=1, o=w(1, "ドリヤニ", -0.3)),
    stamp("謎", 880, 640, size=80, color=PINK, L=2, o=0.2),
    box("なぜ二人が現れるのかは<br>ゲームの中では語られない", 1080, 460, 700, color=GOLD, size=40, L=3, o=w(3, "語られない", -0.3))])

S1_SUM = S("1-03-sum", "", 10, 10, lambda w: [recap("モノリスの扉には三つの欠片が要った<br>エニグマの間で、ふしぎな相手を倒してそろえた", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_FRAG, S1_ENIGMA, S1_SUM]
