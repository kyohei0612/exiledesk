"""章 1 世界へ出る (script-ch1.md、10 行、12-22 本筋 1 本・易しい版)。言う事は 1 つ: 主人公は神殿を拠点に、門で世界へ出る。
ジッグラト・ドリヤニ → クエスト (ゲームでは) → ウェイゲート ＝ 門 → 試し・実験台 → 塔が光る → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, scene, slides_of, stamp

S = slides_of("1")
PURP = "#9a6ad0"
DORY = "act_4_doryani"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "世界へ出る", "神殿を拠点に", GOLD))

S1_ZIG = S("1-01-zig", "古い神殿 ジッグラト", 2, 3, lambda w: [
    scene("ziggarautencampment"),
    box("ジッグラト", 160, 220, 900, color=GOLD, size=60, sub="こわれずに残った古い神殿", L=0, o=1.0, se="plaque"),
    chip("主人公たちの拠点", 160, 470, GREEN, size=44, L=0, o=w(0, "拠点", -0.3)),
    face(DORY, "ドリヤニ", "大昔の魔術師", 1360, 220, w=400, h=300, color=PURP, L=1, o=0.2),
    chip("大昔から連れてきた魔術師", 160, 670, PURP, fg="#fff", size=40, L=1, o=w(1, "大昔", -0.3)),
    chip("頭はいいけど、言い方がきつい", 960, 690, RED, fg="#fff", size=40, L=1, o=w(1, "言い方", -0.3))])

S1_GATE = S("1-02-gate", "門で世界へ", 4, 6, lambda w: [
    scene("atlasloadingscreen"),
    game("クエスト「先人の遺産」が始まる<br>マップデバイスで初めてのマップへ", 160, 220, 1600, size=40,
         L=0, o=max(1.0, w(0, "ゲームでは", -0.3)), se="plaque"),
    box("ウェイゲート ＝ 世界のあちこちへ行ける門", 160, 440, 1300, color=GOLD, size=48, L=1, o=w(1, "ウェイゲート", -0.3)),
    chip("最初のマップの意味は？", 160, 700, PINK, size=44, L=2, o=0.2)])

S1_TEST = S("1-03-test", "最初のマップ", 7, 8, lambda w: [
    scene("atlasloadingscreen", dim=0.78),
    box("最初のマップ ＝ 門がちゃんと動くかの試し", 160, 220, 1600, color=GOLD, size=44, L=0, o=max(1.0, w(0, "門が", -0.3)), se="plaque"),
    quote("今私で実験した？", "主人公", 160, 400, 760, size=44, L=0, o=w(0, "今私で", -0.4)),
    quote("科学とは段階的なものだ", "ドリヤニ", 1000, 400, 780, size=44, L=0, o=w(0, "科学", -0.4)),
    stamp("実験台", 760, 660, size=64, L=1, o=0.2)])

S1_GLOW = S("1-04-glow", "塔が光った", 9, 9, lambda w: [
    scene("divinity", dim=0.62),
    box("遠くにある古い塔が光った", 160, 260, 1100, color=GREEN, size=56, L=0, o=max(1.0, w(0, "遠く", -0.3)), se="plaque")])

S1_SUM = S("1-05-sum", "", 10, 10, lambda w: [recap("主人公は神殿を拠点に<br>門を使って世界へ出ていく", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_ZIG, S1_GATE, S1_TEST, S1_GLOW, S1_SUM]
