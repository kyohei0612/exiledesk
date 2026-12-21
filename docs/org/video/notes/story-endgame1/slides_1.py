"""章 1 ジッグラトの避難所 (script-ch1.md、19 行、12-21 ゲームの進みと合わせた版)。暗やみ → ドリヤニ → クエスト「先人の遺産」→ ジッグラト →
アルヴァ → 唯一の安全な場所 → 穢れた獣と人 → 生贄の国・アルヴァのくぎ → まとめ。ゲームの操作の話は game() の札 (緑の「ゲームでは」)。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, scene, slides_of, stamp

S = slides_of("1")
PURP = "#9a6ad0"
DORY, ALVA = "act_4_doryani", "png/alvaportrait.png"

CAST1 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP), (ALVA, "アルヴァ", "トレジャー<br>ハンター", GOLD)]
S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "ジッグラトの避難所", "エンドゲームの町", GOLD))

S1_DARK = S("1-01-dark", "暗やみの中で", 2, 4, lambda w: [*cast_strip(CAST1),
    quote("彼は……もういない。だが彼の犠牲により、我々に勝ち目が出てきた", "ドリヤニ", 160, 220, 1600, size=40, L=0, o=1.0),
    face(DORY, "ドリヤニ", "", 160, 450, w=300, h=220, color=PURP, L=1, o=w(1, "ドリヤニ", -0.3)),
    chip("ヴァールの魔術師で科学者", 520, 460, PURP, fg="#fff", size=40, L=1, o=w(1, "科学者", -0.3)),
    chip("アクト 4 で『武器』を鍛え直した", 520, 560, GOLD, size=40, L=1, o=w(1, "武器", -0.3)),
    chip("頭はいいけど、言い方がきつくて冷たい", 520, 660, RED, fg="#fff", size=40, L=2, o=w(2, "きつく", -0.3)),
    chip("エンドゲームでは仕事をたのむ役", 520, 760, GREEN, size=40, L=2, o=w(2, "仕事", -0.3))])

S1_QUEST = S("1-02-quest", "ジッグラトへ", 5, 6, lambda w: [
    scene("ziggarautencampment", dim=0.72),
    quote("私と共にウトザールのジッグラトへと戻るのだ", "ドリヤニ", 160, 220, 1600, size=44, L=0, o=1.0),
    game("クエスト「先人の遺産」が始まる", 160, 440, 1600, size=44, quote="アクト6のワールドマップを使用しジッグラトの避難所に移動しろ",
         L=1, o=w(1, "ゲームでは", -0.3), se="plaque")])

S1_ZIG = S("1-03-zig", "ジッグラト", 7, 8, lambda w: [
    scene("ziggarautencampment"),
    chip("ジッグラトって？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("ジッグラト", 160, 340, 760, color=GOLD, size=60, sub="ヴァールの都の大きな神殿", L=1, o=w(1, "神殿", -0.3), se="plaque"),
    chip("階段のように積み上がった形", 1000, 380, GOLD, size=42, L=1, o=w(1, "階段", -0.3)),
    chip("アクト 3 で水をぬいた", 1000, 500, BLUE, size=42, L=1, o=w(1, "水をぬいた", -0.3))])

S1_ALVA = S("1-04-alva", "アルヴァ", 9, 10, lambda w: [
    scene("ziggarautencampment", dim=0.75),
    face("", "アルヴァ", "トレジャーハンター", 160, 220, w=360, h=300, file=ALVA, color=GOLD, L=0, o=1.0),
    quote("あなたなのね！おかえりなさい！", "アルヴァ", 580, 220, 1200, size=48, L=0, o=w(0, "あなたなのね", -0.4)),
    chip("ヴァールの血を引き、ヴァールの文字も読める", 580, 480, GOLD, size=40, L=1, o=w(1, "血を引いて", -0.3)),
    chip("エンドゲームでは歴史の相談役", 580, 590, GREEN, size=40, L=1, o=w(1, "相談役", -0.3))])

S1_SAFE = S("1-05-safe", "唯一の安全な場所", 11, 14, lambda w: [
    box("ジッグラトの避難所", 160, 220, 900, color=GOLD, size=56, sub="レイクラストで唯一の本当に安全な場所", L=0, o=1.0, se="plaque"),
    chip("レイクラスト ＝ この世界の名前", 1120, 260, BLUE, size=38, L=0, o=w(0, "レイクラストは", -0.3)),
    quote("この魔獣が……幼体だったのがせめてもの救いだ。<br>もしも成体だったならば、何も残らなかっただろう", "ドリヤニ", 160, 440, 1600, size=40,
          L=2, o=w(2, "この魔獣", -0.4)),
    chip("幼体 ＝ まだ子ども", 160, 745, GREEN, size=40, L=3, o=w(3, "子ども", -0.3)),
    chip("大人の魔獣なら、世界は丸ごと消えていた", 620, 745, RED, fg="#fff", size=40, L=3, o=w(3, "大人", -0.3))])

S1_DANGER = S("1-06-danger", "一番の危険", 15, 16, lambda w: [
    scene("crumblingcity", dim=0.72),
    quote("壊滅的な穢れの波は獣も人も変質させてしまい、<br>彼らは辺りを彷徨っている。そこでお前の出番というわけだ", "ドリヤニ", 160, 220, 1600, size=40,
          L=0, o=w(0, "壊滅的", -0.4)),
    box("穢れで変わり果てた獣と人", 160, 530, 1000, color=PURP, size=52, L=0, o=w(0, "変わり果てた", -0.3), se="plaque"),
    stamp("主人公が戦う", 1260, 560, L=1, o=0.3)])

S1_WARN = S("1-07-warn", "ドリヤニに気をつける", 17, 18, lambda w: [
    scene("act3sacrifice", dim=0.75),
    chip("ドリヤニには気をつけたい所もある", 160, 220, RED, fg="#fff", size=42, L=0, o=1.0),
    stamp("生贄で栄えた国", 1250, 215, size=50, L=0, o=w(0, "生贄", -0.3)),
    face("", "アルヴァ", "", 160, 400, w=300, h=220, file=ALVA, color=GOLD, L=1, o=0.3),
    quote("信じるしかないんでしょうね。<br>でも彼が何者なのか……<br>そして彼が何をしてきたのかは忘れない方がいいわ", "アルヴァ", 520, 400, 1260, size=40,
          L=1, o=w(1, "信じる", -0.4))])

S1_SUM = S("1-08-sum", "", 19, 19, lambda w: [recap("魔獣は倒れたけど穢れは残り、安全なのはジッグラトだけ<br>主人公はドリヤニのもとで世界へ", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_DARK, S1_QUEST, S1_ZIG, S1_ALVA, S1_SAFE, S1_DANGER, S1_WARN, S1_SUM]
