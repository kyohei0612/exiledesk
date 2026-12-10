"""章 2 本番はエンドゲーム。ストーリーは前座 (script-ch2.md、14 行)。
5 行目の 1.0 の一言 = 公式の日本語パッチノート (「インタールードは削除されました」「第 5 章と第 6 章」)。"""

from kit import GOLD, GREEN, RED, arrow, box, chdoor, chip, slides_of

S = slides_of("2")
GREY = "#8a7a66"

# --- 1 行: 章の扉 ---
S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "本番はエンドゲーム", "ストーリーは前座", "#2e7d4f"))

# --- 2〜4 行: ストーリーの先が本番 ---
S2_ROAD = S("2-01-road", "ストーリーの先が本番", 2, 4, lambda w: [
    box("ストーリー", 240, 300, 560, color=GOLD, size=60, L=0, o=0.3),
    arrow(860, 318, L=0, o=0.6, fx="fade"),
    box("エンドゲーム", 1000, 300, 680, color=GREEN, size=60, L=0, o=0.8),
    chip("前座", 440, 500, GREY, fg="#fff", size=48, L=1, o=w(1, "前座", -0.2)),
    chip("本番・人気の訳", 1150, 500, GREEN, size=48, L=1, o=w(1, "人気", -0.2), se="plaque")])

# --- 5 行: 1.0 で変わった所 ---
S2_V10 = S("2-02-v10", "1.0 で変わった所", 5, 5, lambda w: [
    box("ストーリーは<span style='color:#ffd36b'>第 6 章</span>まで", 360, 290, 1200, color=GOLD, size=60, L=0, o=w(0, "第 6 章", -0.4)),
    box("インタールードは<span style='color:#e0503a'>無し</span>", 360, 500, 1200, color=RED, size=60, L=0, o=w(0, "インタールード", -0.2)),
    chip("前に遊んだ人へ", 760, 720, GREY, fg="#fff", size=42, L=0, o=w(0, "前に遊んだ", -0.2))])

# --- 6〜10 行: シーズンごとにストーリー ---
SEASON = [("新しいシーズン", 120), ("新しいキャラ", 590), ("ストーリー", 1015), ("エンドゲーム", 1400)]
S2_SEASON = S("2-03-season", "シーズンごとに、もう一度ストーリー", 6, 10, lambda w: [
    *[chip(t, x, 290, GOLD if t != "エンドゲーム" else GREEN, size=40, L=0, o=w(0, "新しいシーズン", -0.3) + i * 0.5)
      for i, (t, x) in enumerate(SEASON)],
    *[arrow(x, 280, size=72, L=0, o=w(0, "新しいシーズン", -0.1) + i * 0.5, fx="fade") for i, x in enumerate([485, 925, 1305])],
    box("最初の 1 回で燃え尽きると… 次のシーズンに戻る元気が残らない", 260, 440, 1400, color=RED, size=44, L=2, o=w(2, "最初の 1 回", -0.2)),
    box("2 回目からは<span style='color:#5fd068'>ぐっと速い</span>。一番大変なのは最初の 1 回だけ", 260, 650, 1400, color=GREEN, size=44,
        L=3, o=w(3, "2 回目", -0.2))])

# --- 11〜14 行: 最初の目標 ---
S2_GOAL = S("2-04-goal", "最初の目標", 11, 14, lambda w: [
    chip("クリアすれば、あとは自由", 660, 330, GREEN, size=48, L=0, o=w(0, "クリア", -0.2), out_L=0, out_o=w(0, "最初の目標", -0.8)),
    box("エンドゲームに<span style='color:#ffd36b'>着く</span>こと", 310, 290, 1300, color=GOLD, size=84, L=0, o=w(0, "最初の目標", -0.2), fx="zoom",
        se="plaque"),
    box("個人的には… ストーリーを楽しみたい人にも、途中で止まってほしくない", 310, 540, 1300, color=GREY, size=42, L=1, o=w(1, "個人的", -0.2),
        fx="up"),
    chip("次は「参考にする人」の話", 610, 740, GOLD, size=46, L=3, o=w(3, "参考にする人", -0.3))])

SLIDES = [S2_DOOR, S2_ROAD, S2_V10, S2_SEASON, S2_GOAL]
