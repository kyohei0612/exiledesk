"""章 2 テクロドが目覚める (script-ch2.md、10 行、12-22 本筋 1 本・易しい版)。言う事は 1 つ: 先人の砦で、閉じこめられていたテクロドを出してしまう。
先人の塔 → 塔を動かす (ゲームでは) → 先人の城塞 → ひつぎ → テクロド (影絵の札、h 150 以上) → ドリヤニ → 死なない軍勢 → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, game, quote, recap, scene, slides_of, stamp, who_box

S = slides_of("2")
PURP = "#9a6ad0"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "テクロドが目覚める", "先人の砦で", GREEN))

S2_TOWER = S("2-01-tower", "先人の塔", 2, 3, lambda w: [
    scene("divinity", dim=0.7),
    box("先人", 160, 220, 900, color=GREEN, size=64, sub="ずっと大昔の人たち (魔獣よりも古い)", L=0, o=1.0, se="plaque"),
    chip("光った塔 ＝ 先人が建てた塔", 1120, 260, GOLD, size=40, L=0, o=w(0, "建てた", -0.3)),
    game("マップを回りながら、塔を一つずつ動かしていく", 160, 500, 1300, size=42, L=1, o=w(1, "ゲームでは", -0.3))])

S2_FORT = S("2-02-fort", "先人の城塞", 4, 4, lambda w: [
    scene("castleloadingscreen"),
    chip("塔をたどっていくと……", 160, 220, PURP, fg="#fff", size=42, L=0, o=1.0),
    box("先人の城塞", 160, 340, 900, color=GOLD, size=64, sub="全部の塔がつながる、大きな砦", L=0, o=w(0, "城塞", -0.3), se="plaque")])

S2_OPEN = S("2-03-open", "砦の真ん中で", 5, 7, lambda w: [
    scene("abyssalloadingscreen"),
    box("ひつぎのような物を開けてしまう", 160, 220, 1000, color=GREEN, size=44, L=0, o=1.0, se="plaque"),
    who_box("テクロド", TEK, 1380, 220, w=400, h=150, color=GREEN, L=1, o=w(1, "テクロド", -0.3)),
    chip("「ついに……自由だ！」", 160, 345, RED, fg="#fff", size=42, L=1, o=w(1, "ついに", -0.4)),
    box("死霊の王テクロド", 160, 460, 1000, color=GREEN, size=52, L=1, o=w(1, "死霊の王", -0.3)),
    stamp("出しちゃった！", 1080, 660, size=52, L=2, o=0.2)])

S2_FREE = S("2-04-free", "閉じこめられていた", 8, 9, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=360, h=150, color=GREEN, L=0, o=1.0),
    quote("先人たちは奴の体だけでなく魂をも囚えていたようだ……<br>そして我々が奴を解放してしまった", "ドリヤニ", 580, 270, 1200, size=32,
          L=0, o=w(0, "先人たちは", -0.4)),
    box("死なない軍勢の一人", 580, 520, 1200, color=RED, size=52, sub="大昔に先人と戦争をしていた", L=1, o=w(1, "死なない軍勢", -0.3), se="plaque"),
    chip("だから先人が閉じこめていた", 580, 730, GOLD, size=40, L=1, o=w(1, "閉じこめて", -0.3))])

S2_SUM = S("2-05-sum", "", 10, 10, lambda w: [recap("先人の砦で、閉じこめられていた<br>死霊の王テクロドを、うっかり出してしまった", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_TOWER, S2_FORT, S2_OPEN, S2_FREE, S2_SUM]
