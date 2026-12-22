"""章 3 テクロドの封 (script-ch3.md、12 行、12-22 本筋 1 本・ざっと版)。棺を開ける → テクロド (影絵の札) → リッチ・ロード → アビサル・クーラマク →
手下 (と読める) → 最終防衛線 → 壁画の代表戦士 → まとめ。テクロドは戦うボスではないので 3 段は付けず影絵の札 (who_box、h 150 以上)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, quote, recap, scene, slides_of, stamp, who_box

S = slides_of("3")
PURP = "#9a6ad0"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "テクロドの封", "封じられていた死霊の王", GREEN))

S3_OPEN = S("3-01-open", "中央の台で", 2, 4, lambda w: [
    scene("abyssalloadingscreen"),
    box("棺のような物を開けてしまう", 160, 220, 1000, color=GREEN, size=44, L=0, o=1.0, se="plaque"),
    chip("「ついに……自由だ！」「アビサルだ！」", 160, 345, RED, fg="#fff", size=42, L=0, o=w(0, "ついに", -0.4)),
    who_box("テクロド", TEK, 1380, 220, w=400, h=150, color=GREEN, L=0, o=w(0, "死霊の王", -0.3)),
    chip("名前はテクロド", 160, 460, GREEN, size=44, L=1, o=w(1, "名前は", -0.3)),
    quote("先人たちは奴の体だけでなく魂をも囚えていたようだ……<br>そして我々が奴を解放してしまった", "ドリヤニ", 160, 630, 1600, size=32,
          L=1, o=w(1, "先人たちは", -0.4), fx="fade"),
    stamp("出しちゃった！", 820, 478, size=48, L=2, o=0.2)])

S3_LICH = S("3-02-lich", "リッチ・ロード", 5, 5, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=360, h=150, color=GREEN, L=0, o=1.0),
    box("リッチ・ロード", 580, 220, 1200, color=GREEN, size=56, sub="リッチ ＝ 魔法で死なない体になった死霊の魔術師", L=0, o=w(0, "リッチ・ロード", -0.3),
        se="plaque"),
    chip("ロード ＝ そのかしら", 580, 450, GOLD, size=42, L=0, o=w(0, "かしら", -0.3)),
    chip("映像では、死の騎手のような姿", 580, 570, PURP, fg="#fff", size=42, L=0, o=w(0, "死の騎手", -0.3))])

S3_ABYSS = S("3-03-abyss", "アビサルとクーラマク", 6, 7, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    box("アビサル", 160, 220, 900, color=GREEN, size=60, sub="先人と戦った、死なない軍勢", L=0, o=w(0, "アビサル", -0.3), se="plaque"),
    box("クーラマク", 1100, 220, 680, color=RED, size=60, sub="何度倒れてもよみがえらせる", L=0, o=w(0, "クーラマク", -0.3)),
    quote("クーラマクは手下を取り戻したくなかったのかしら？", "主人公", 160, 470, 1600, size=40, L=1, o=w(1, "クーラマクは", -0.4)),
    box("テクロド ＝ クーラマクの手下の一人", 160, 670, 1160, color=GREEN, size=44, L=1, o=w(1, "手下の一人", -0.3)),
    stamp("と読める", 1420, 690, size=50, color=GOLD, L=1, o=w(1, "読める", -0.2))])

S3_LAST = S("3-04-last", "最終防衛線", 8, 10, lambda w: [
    scene("monolith", dim=0.72),
    chip("先人はアビサルを一度、歴史から追いはらった", 160, 220, GOLD, size=42, L=0, o=1.0),
    quote("燃えるモノリスは最終防衛線のようだ……我々にとって良くないことにな", "ドリヤニ", 160, 330, 1600, size=38, L=0, o=w(0, "燃えるモノリス", -0.4)),
    chip("最終防衛線って？", 1300, 540, PINK, size=44, L=1, o=0.2),
    box("最終防衛線", 160, 560, 900, color=RED, size=64, sub="負けそうな時の、最後の守り", L=2, o=w(2, "最後の守り", -0.3), se="plaque"),
    chip("テクロドもねらっている", 1120, 680, GREEN, size=44, L=2, o=w(2, "テクロドも", -0.3))])

S3_MURAL = S("3-05-mural", "先人の壁画", 11, 11, lambda w: [
    scene("castleloadingscreen", dim=0.75),
    box("先人の壁画", 160, 220, 680, color=GOLD, size=60, sub="先人とアビサルの戦争", L=0, o=max(1.0, w(0, "壁画", -0.3)), se="plaque"),
    chip("指導者たちが代表の戦士を選ぶ場面", 900, 260, BLUE, size=40, L=0, o=w(0, "代表の戦士", -0.3)),
    quote("彼らのために戦う代表戦士のようなものを選んでいたのかもしれない", "ドリヤニ", 160, 470, 1600, size=38, L=0, o=w(0, "彼らのために", -0.4)),
    chip("この戦士は、最後にまた出てくる", 160, 700, RED, fg="#fff", size=42, L=0, o=w(0, "最後に", -0.3))])

S3_SUM = S("3-06-sum", "", 12, 12, lambda w: [recap("城塞で、先人が封じていたテクロドを解き放った<br>ここから先人の守りをめぐる取り合いに", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_OPEN, S3_LICH, S3_ABYSS, S3_LAST, S3_MURAL, S3_SUM]
