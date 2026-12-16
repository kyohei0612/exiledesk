"""章 5 死者の街と、巨大な戦車 (script-ch5.md、18 行)。角笛・デシャール・トール・ガル・ドレッドノート・王の最期・アサラの約束。
引用の札はクライアント 1.0 の台詞のまま。"""

from kit import (
    GOLD,
    GREEN,
    PINK,
    RED,
    arrow,
    box,
    chdoor,
    chip,
    face,
    quote,
    scene,
    slides_of,
    who_box,
    xmark,
)

S = slides_of("5")
SAND = "#d8a048"
PURP = "#9a6ad0"

S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "死者の街と、巨大な戦車", "デシャールとドレッドノート", RED))

S5_HORN = S("5-01-horn", "角笛を吹く", 2, 3, lambda w: [
    box("ヴァスティリの角笛", 160, 280, 700, color=GOLD, size=56, sub="吹くのは主人公", L=0, o=0.1, se="plaque"),
    arrow(900, 320, L=0, o=w(0, "吹く", -0.2)),
    box("魔法の砂嵐", 1060, 280, 700, color=RED, size=56, L=0, o=w(0, "砂嵐", -0.4)),
    xmark(1310, 230, 220, L=0, o=w(0, "晴れて", -0.2), ok="砂嵐の札に打つ ✕"),
    chip("ジャマンラを追う道がひらける", 560, 640, GREEN, size=48, L=0, o=w(0, "道が", -0.3))])

S5_DESHAR = S("5-02-deshar", "死者の街デシャール", 4, 7, lambda w: [
    scene("desharcityofdead"),
    box("デシャール", 160, 240, 820, color=SAND, size=60, sub="マラケスの死者の街<br>塔の上で太陽と風にゆだね、空へ返す", L=0, o=w(0, "デシャール", -0.3), se="plaque"),
    chip("眠る人たちを、魔獣に", 160, 600, RED, fg="#fff", size=44, L=1, o=w(1, "魔獣", -0.3)),
    box("冒涜者トール・ガル", 1080, 240, 680, color=RED, size=52, sub="死者の骨から作られた化け物", L=2, o=w(2, "トール・ガル", -0.3)),
    chip("ジャマンラは魔獣と去る", 1150, 520, PURP, fg="#fff", size=44, L=2, o=w(2, "去って", -0.3))])

S5_DREAD = S("5-03-dread", "ドレッドノート", 8, 9, lambda w: [
    scene("act2dreadnaught"),
    box("ドレッドノート", 160, 240, 1000, color=RED, size=64, sub="町のように大きな、戦いのためのキャラバン", L=0, o=1.0, se="plaque"),
    who_box("オリアナ", "", 160, 500, w=300, h=200, color=PURP, L=1, o=w(1, "オリアナ", -0.3)),
    who_box("ジャマンラ", "", 520, 500, w=300, h=200, color=RED, L=1, o=w(1, "ジャマンラ", -0.3)),
    who_box("檻の魔獣", "", 880, 500, w=300, h=200, color=GOLD, L=1, o=w(1, "檻", -0.3))])

S5_ORIANA = S("5-04-oriana", "伯爵夫人オリアナ", 10, 11, lambda w: [
    who_box("オリアナ", "伯爵夫人", 160, 230, w=380, h=320, color=PURP, L=0, o=1.0),
    quote("また貴様か！フードの者に支配された愚か者め。<br>奴が何なのかわかっているのか？", "伯爵夫人オリアナ", 620, 260, 1140, size=44, L=0, o=w(0, "また貴様", -0.3)),
    chip("オリアナは、正体を知っている？", 760, 620, PINK, size=48, L=1, o=w(1, "正体", -0.3))])

S5_KING = S("5-05-king", "王の最期", 12, 14, lambda w: [
    quote("行け、我が女王よ", "ジャマンラ", 160, 240, 800, size=50, L=0, o=1.0),
    quote("我は真の戦士として死ぬ", "ジャマンラ (最後の言葉)", 160, 500, 1000, size=50, L=1, o=w(1, "最後の言葉", -0.3)),
    face("act_2_asala", "アサラ", "とどめを刺す", 1400, 220, h=340, color=SAND, L=1, o=w(1, "アサラ", -0.3))])

S5_VOW = S("5-06-vow", "アサラの約束", 15, 18, lambda w: [
    chip("ジャマンラを、一人の戦士として認めた", 160, 230, GOLD, size=42, L=0, o=0.3),
    box("① アカーラを一つにまとめる<br>② 穢れていないファリドゥンは仲間に<br>③ 新しいケスを作る", 160, 340, 1120, color=SAND, size=48,
        sub="アサラの約束", L=1, o=w(1, "アカーラ", -0.3), se="plaque"),
    face("act_2_risu", "リス", "許される", 1340, 300, w=250, h=230, color=GREEN, L=3, o=w(3, "リス", -0.3)),
    face("act_2_zarka", "ザーカ", "昔話を教える", 1620, 300, w=250, h=230, color=GOLD, L=3, o=w(3, "ザーカ", -0.3))])

SLIDES = [S5_DOOR, S5_HORN, S5_DESHAR, S5_DREAD, S5_ORIANA, S5_KING, S5_VOW]
