"""章 4 先人の四つの切り札 (script-ch4.md、10 行、12-22 本筋 1 本・易しい版)。言う事は 1 つ: 先人の切り札は四つで、魔獣も『武器』もその一つだった。
切り札は四つ → 二つ目 魔獣・三つ目『武器』→ 四つ目 炎の種子 → 世界ごと焼いてやり直した (と読める) → テクロドがうばった訳 → 一つ目は塔に → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, scene, slides_of, stamp, who_box

S = slides_of("4")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "先人の四つの切り札", "魔獣も『武器』も", GOLD))

S4_FOUR = S("4-01-four", "切り札は四つ", 2, 3, lambda w: [
    scene("divinity", dim=0.72),
    box("切り札は四つ", 160, 220, 900, color=GOLD, size=64, sub="死なない軍勢との戦争のために", L=0, o=1.0, se="plaque"),
    face(DORY, "ドリヤニ", "大昔の魔術師", 1360, 220, w=400, h=260, color=PURP, L=0, o=w(0, "ドリヤニ", -0.3)),
    stamp("四つも！？", 700, 580, size=60, color=PINK, L=1, o=0.2)])

S4_TABLE = S("4-02-table", "二つは、もう知っている物", 4, 5, lambda w: [
    scene("divinity", dim=0.75),
    chip("一つ目 ＝ ？", 160, 220, GOLD, size=40, L=0, o=1.0),
    chip("二つ目 ＝ 魔獣", 540, 220, RED, fg="#fff", size=40, L=0, o=w(0, "二つ目", -0.3)),
    chip("三つ目 ＝『武器』", 920, 220, BLUE, size=40, L=0, o=w(0, "三つ目", -0.3)),
    chip("四つ目 ＝ ？", 1360, 220, GREEN, size=40, L=0, o=1.0),
    quote("二つ目が魔獣だった。三つ目が『武器』だった", "ドリヤニ", 160, 340, 1600, size=44, L=0, o=w(0, "ドリヤニいわく", -0.4)),
    stamp("先人が作った！？", 700, 600, size=56, L=1, o=0.2)])

S4_FIRE = S("4-03-fire", "四つ目", 6, 6, lambda w: [
    scene("townfire", dim=0.72),
    box("四つ目 ＝ 炎の種子", 160, 220, 900, color=RED, size=60, sub="世界を丸ごと焼きはらう炎", L=0, o=max(1.0, w(0, "四つ目", -0.3)), se="plaque"),
    quote("全てを破壊するために作られたのだ", "ドリヤニ", 160, 480, 1100, size=44, L=0, o=w(0, "全てを", -0.4))])

S4_RESET = S("4-04-reset", "世界ごと、やり直した", 7, 8, lambda w: [
    scene("townfire", dim=0.75),
    box("負けそうな時、先人はこの炎で世界ごと焼いてやり直した", 160, 220, 1600, color=RED, size=44, L=0, o=1.0, se="plaque"),
    stamp("と読める", 1420, 385, size=52, color=GOLD, L=0, o=w(0, "読める", -0.2)),
    who_box("テクロド", TEK, 160, 470, w=360, h=150, color=GREEN, L=1, o=w(1, "テクロド", -0.3)),
    chip("二度と使わせないように、炎をうばった", 580, 520, GREEN, size=42, L=1, o=w(1, "二度と", -0.3))])

S4_FIRST = S("4-05-first", "一つ目", 9, 9, lambda w: [
    scene("divinity", dim=0.62),
    box("一つ目の切り札", 160, 260, 900, color=BLUE, size=60, sub="砦の真ん中の塔に眠っている", L=0, o=max(1.0, w(0, "一つ目", -0.3)), se="plaque")])

S4_SUM = S("4-06-sum", "", 10, 10, lambda w: [recap("先人の切り札は四つ。魔獣・『武器』・世界を焼く炎<br>そして、まだ分からない一つ目", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_FOUR, S4_TABLE, S4_FIRE, S4_RESET, S4_FIRST, S4_SUM]
