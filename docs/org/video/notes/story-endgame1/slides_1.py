"""章 1 世界へ出る (script-ch1.md、22 行、12-22 本筋 1 本・易しい版、「12分やろ？」で約 1:40 に)。言う事は 1 つ: 主人公は神殿を拠点に、門で世界へ出る。
目覚め (アルヴァ) → ジッグラト (唯一の安全な場所) → ドリヤニ → 外の世界 (幼体・変わり果てた獣と人) → ウェイゲート ＝ 門・霊脈
→ 塔が光る → 試運転 (ゲームでは) → 実験台 → まとめ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, scene, slides_of, stamp

S = slides_of("1")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
ALVA = "png/alvaportrait.png"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "世界へ出る", "神殿を拠点に", GOLD))

S1_WAKE = S("1-01-wake", "目が覚めると", 2, 3, lambda w: [
    scene("ziggarautencampment", dim=0.7),
    box("大きな戦いのあと、主人公は気を失っていた", 160, 220, 1200, color=PURP, size=44, L=0, o=1.0, se="plaque"),
    face("", "アルヴァ", "冒険家", 1400, 220, w=360, h=360, color=PINK, file=ALVA, L=1, o=w(1, "アルヴァ", -0.3)),
    quote("目が覚めたのね！もう駄目かと思ったわ……", "アルヴァ", 160, 420, 1120, size=46, L=1, o=w(1, "目が覚めた", -0.4))])

S1_ZIG = S("1-02-zig", "古い神殿 ジッグラト", 4, 6, lambda w: [
    scene("ziggarautencampment"),
    box("ジッグラト", 160, 220, 900, color=GOLD, size=60, sub="こわれずに残った古い神殿", L=0, o=1.0, se="plaque"),
    chip("生き残った仲間が集まった場所", 1100, 250, GREEN, size=40, L=0, o=w(0, "生き残った", -0.3)),
    chip("どうしてジッグラト？", 1100, 360, PINK, size=40, L=1, o=0.2),
    quote("レイクラストで唯一の本当に安全な場所だ", "ドリヤニ", 160, 480, 1200, size=48, L=2, o=w(2, "レイクラスト", -0.4)),
    chip("主人公たちの拠点", 1400, 700, GOLD, size=44, L=2, o=w(2, "拠点", -0.3))])

S1_DORY = S("1-03-dory", "大昔の魔術師", 7, 7, lambda w: [
    scene("ziggarautencampment", dim=0.75),
    face(DORY, "ドリヤニ", "大昔から連れてきた魔術師", 160, 220, w=480, h=380, color=PURP, L=0, o=1.0, se="plaque"),
    chip("頭はいい", 760, 300, BLUE, size=52, L=0, o=w(0, "頭は", -0.3)),
    chip("でも言い方がきつい", 760, 460, RED, fg="#fff", size=52, L=0, o=w(0, "言い方", -0.3))])

S1_OUT = S("1-04-out", "外の世界", 8, 9, lambda w: [
    scene("crumblingcity", dim=0.7),
    quote("この魔獣が……幼体だったのがせめてもの救いだ", "ドリヤニ", 160, 220, 1300, size=46, L=0, o=w(0, "この魔獣", -0.4), se="plaque"),
    chip("幼体 ＝ まだ子ども", 160, 520, GOLD, size=48, L=1, o=w(1, "幼体", -0.3)),
    chip("大人の魔獣なら 世界ごと消えていた", 160, 650, RED, fg="#fff", size=44, L=1, o=w(1, "大人", -0.3))])

S1_DANGER = S("1-05-danger", "まだ危ない", 10, 11, lambda w: [
    scene("crumblingcity", dim=0.76),
    chip("それでも、まだ危ない？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("獣も人も、こわれた世界の力で変わり果てて うろついている", 160, 340, 1600, color=RED, size=44, L=1, o=w(1, "獣も人も", -0.3), se="plaque"),
    quote("そこでお前の出番というわけだ", "ドリヤニ", 160, 560, 1000, size=48, L=1, o=w(1, "そこで", -0.4))])

S1_GATE = S("1-06-gate", "門で世界へ", 12, 14, lambda w: [
    scene("atlasloadingscreen"),
    chip("どうやって外へ？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("ウェイゲート ＝ 世界のあちこちへ行ける門", 160, 330, 1300, color=GOLD, size=48, sub="ゲームで言うと マップデバイス",
        L=1, o=w(1, "ウェイゲート", -0.3), se="plaque"),
    box("霊脈", 160, 560, 620, color=BLUE, size=60, sub="地下にはりめぐらされた大昔の道", L=2, o=w(2, "霊脈", -0.3)),
    chip("道のとどく所なら どこへでも", 840, 610, GREEN, size=44, L=2, o=w(2, "どこへでも", -0.3))])

S1_GLOW = S("1-07-glow", "塔が光った", 15, 16, lambda w: [
    scene("divinity", dim=0.62),
    box("門を動かすと、遠くにある古い塔が光った", 160, 220, 1300, color=GREEN, size=52, L=0, o=w(0, "遠く", -0.3), se="plaque"),
    quote("信じられん！塔が……<br>ウェイゲートのエネルギーに反応したのだろう！", "ドリヤニ", 160, 400, 1200, size=42, L=0, o=w(0, "信じられん", -0.4)),
    chip("塔の前に「まずはウェイゲートの試運転だ」", 160, 700, GOLD, size=40, L=1, o=w(1, "まずは", -0.3))])

S1_TEST = S("1-08-test", "最初のマップ", 17, 19, lambda w: [
    scene("atlasloadingscreen", dim=0.78),
    game("クエスト「先人の遺産」が始まる<br>マップデバイスで初めてのマップへ", 160, 220, 1600, size=40,
         L=0, o=max(1.0, w(0, "ゲームでは", -0.3)), se="plaque"),
    chip("試運転って、だれで試す？", 160, 440, PINK, size=44, L=1, o=0.2),
    quote("一段階目は成功だ！ウェイゲートは確かに機能するようだ", "ドリヤニ", 160, 560, 1500, size=44, L=2, o=w(2, "一段階目", -0.4))])

S1_LAB = S("1-09-lab", "主人公で試した", 20, 21, lambda w: [
    scene("atlasloadingscreen", dim=0.8),
    quote("今私で実験した？", "主人公", 160, 260, 760, size=48, L=0, o=w(0, "今私で", -0.4), se="plaque"),
    quote("科学とは段階的なものだ", "ドリヤニ", 1000, 260, 780, size=48, L=0, o=w(0, "科学", -0.4)),
    stamp("実験台", 760, 560, size=72, L=1, o=w(1, "実験台", -0.3))])

S1_SUM = S("1-10-sum", "", 22, 22, lambda w: [recap("主人公は神殿を拠点に<br>門を使って世界へ出ていく", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_WAKE, S1_ZIG, S1_DORY, S1_OUT, S1_DANGER, S1_GATE, S1_GLOW, S1_TEST, S1_LAB, S1_SUM]

# 札を読み切れるよう、最後の台詞の後に絵を止める秒 (オーナー 12-22「スライドが速すぎるところがある」)。
# 目安: 字の多い札は出てから max(3 秒, 字数/7 秒)、章の扉は 3.5 秒、上限 2 秒 (3 段の絵は 3.5 秒)。
TAILS = {"1-00-door": 0.8, "1-02-zig": 1.9, "1-03-dory": 1.4, "1-05-danger": 0.7, "1-06-gate": 1.6, "1-07-glow": 1.0, "1-08-test": 0.7, "1-10-sum": 0.4}
for _s in SLIDES:
    _s.tail = TAILS.get(_s.id, _s.tail)
