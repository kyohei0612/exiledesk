"""章 1 ジッグラトの避難所とウェイゲート (script-ch1.md、13 行、12-22 本筋 1 本・ざっと版)。ジッグラト → ドリヤニ → アルヴァ・くぎ・生贄 →
クエスト「先人の遺産」(ゲームでは) → ウェイゲート・霊脈 → 試運転・実験台 → 塔が光る → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, scene, slides_of, stamp

S = slides_of("1")
PURP = "#9a6ad0"
DORY, ALVA = "act_4_doryani", "png/alvaportrait.png"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "避難所とウェイゲート", "ジッグラトの避難所", GOLD))

S1_ZIG = S("1-01-zig", "ジッグラトの避難所", 2, 3, lambda w: [
    scene("ziggarautencampment"),
    box("ジッグラトの避難所", 160, 220, 900, color=GOLD, size=56, sub="ヴァールの神殿", L=0, o=1.0, se="plaque"),
    quote("レイクラストで唯一の本当に安全な場所", "ドリヤニ", 160, 460, 1100, size=40, L=0, o=w(0, "レイクラスト", -0.4)),
    face(DORY, "ドリヤニ", "ヴァールの魔術師", 1360, 220, w=400, h=300, color=PURP, L=1, o=0.2),
    chip("アクト 3 で二千年前から連れてきた", 160, 670, PURP, fg="#fff", size=40, L=1, o=w(1, "二千年前", -0.3)),
    chip("頭はいいけど、言い方がきつい", 960, 690, RED, fg="#fff", size=40, L=1, o=w(1, "言い方", -0.3))])

S1_ALVA = S("1-02-alva", "アルヴァ", 4, 6, lambda w: [
    scene("ziggarautencampment", dim=0.75),
    face("", "アルヴァ", "トレジャーハンター", 160, 220, w=360, h=300, file=ALVA, color=GOLD, L=0, o=w(0, "アルヴァ", -0.3)),
    quote("あなたなのね！おかえりなさい！", "アルヴァ", 580, 220, 1200, size=44, L=0, o=w(0, "あなたなのね", -0.4)),
    quote("信じるしかないんでしょうね。<br>でも彼が何者なのか……そして彼が何をしてきたのかは<br>忘れない方がいいわ", "アルヴァ", 580, 420, 1200, size=34,
          L=1, o=w(1, "信じる", -0.4)),
    stamp("生贄で栄えた国", 580, 720, size=50, L=2, o=w(2, "生贄", -0.2)),
    chip("ドリヤニはその真ん中にいた", 1100, 730, PURP, fg="#fff", size=40, L=2, o=w(2, "真ん中", -0.3))])

S1_GATE = S("1-03-gate", "ウェイゲート", 7, 9, lambda w: [
    scene("atlasloadingscreen"),
    game("クエスト「先人の遺産」が始まる<br>ドリヤニからウェイストーンをもらい、マップデバイスで初めてのマップへ", 160, 220, 1600, size=40,
         L=0, o=max(1.0, w(0, "ゲームでは", -0.3)), se="plaque"),
    game("マップデバイス ＝ ウェイゲート", 160, 440, 900, size=44, L=1, o=w(1, "ウェイゲート", -0.3)),
    chip("霊脈 ＝ 地下に広がる先人の道", 1120, 450, PURP, fg="#fff", size=40, L=1, o=w(1, "霊脈", -0.3)),
    chip("世界のあちこちへ行ける", 1120, 560, GREEN, size=40, L=1, o=w(1, "あちこち", -0.3)),
    chip("最初のマップの意味は？", 160, 700, PINK, size=44, L=2, o=0.2)])

S1_TEST = S("1-04-test", "最初のマップ", 10, 11, lambda w: [
    scene("atlasloadingscreen", dim=0.78),
    game("最初のマップ ＝ ウェイゲートの試運転", 160, 220, 1600, size=44, L=0, o=w(0, "試運転", -0.3), se="plaque"),
    quote("今私で実験した？", "主人公", 160, 400, 760, size=44, L=0, o=w(0, "今私で", -0.4)),
    quote("科学とは段階的なものだ", "ドリヤニ", 1000, 400, 780, size=44, L=0, o=w(0, "科学", -0.4)),
    stamp("実験台", 760, 660, size=64, L=1, o=0.2)])

S1_GLOW = S("1-05-glow", "塔が光った", 12, 12, lambda w: [
    scene("divinity", dim=0.7),
    chip("ウェイゲートを動かすと、遠くの塔が光った", 160, 220, GOLD, size=42, L=0, o=0.6),
    quote("信じられん！塔が……ウェイゲートのエネルギーに反応したのだろう！", "ドリヤニ", 160, 350, 1600, size=40, L=0, o=w(0, "信じられん", -0.4))])

S1_SUM = S("1-06-sum", "", 13, 13, lambda w: [recap("ジッグラトを拠点に、ウェイゲートで世界へ<br>ここからマップを回る日々が始まる", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_ZIG, S1_ALVA, S1_GATE, S1_TEST, S1_GLOW, S1_SUM]
