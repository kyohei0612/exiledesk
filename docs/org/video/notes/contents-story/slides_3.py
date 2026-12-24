"""章 3 デリリウム — 枯れ柳 (script-ch3.md、18 行)。言う事 = 鴉の欺く者は、もとは村を追われた少年で、化け物に悪い力を教わった。
マドックス長老と霧 → 冬の梟と鴉 → 詩『鴉と兎』→ 悪夢とパラコズム → ボス 鴉の欺く者 → 少年の告白 → まとめ。
元 = story-endgame4/slides_2.py を縮めた (ゲームでは の札は外した)。キーのボス = 鴉の欺く者。"""

from kit import GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, row, scene, slides_of

S = slides_of("3")
PURP, MIST = "#9a6ad0", "#a8b8d8"
MADOX, BOY = "interlude_eldermaddox", "endgame_childtangmazu"
RAVEN = "video-endgame/bosses/eg_RavenTrickster.jpg"

S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "デリリウム", "枯れ柳", MIST))

S3_MADOX = S("3-01-madox", "マドックス長老", 2, 3, lambda w: [
    scene("deliriumhub", dim=0.74),
    face(MADOX, "マドックス長老", "", 160, 220, w=300, h=300, color=MIST, L=0, o=0.1, se="plaque"),
    chip("クリアール山のアズメリ", 520, 240, GOLD, size=40, L=0, o=w(0, "クリアール", -0.3)),
    chip("長老 ＝ まとめ役", 520, 350, GOLD, size=40, L=0, o=w(0, "まとめ役", -0.3)),
    box("デリリウム ＝ 心をくるわせる霧", 520, 480, 1200, color=MIST, size=46, L=1, o=w(1, "デリリウム", -0.3)),
    chip("霧にとらわれた長老を 助ける", 520, 640, GREEN, size=40, L=1, o=w(1, "助ける", -0.3))])

S3_OWL = S("3-02-owl", "戻ってきた敵", 4, 5, lambda w: [
    scene("deliriumhub", dim=0.78),
    quote("冬の梟が儂に語りかけた。<br>彼の敵が戻ってきたと", "マドックス長老", 160, 220, 1100, size=46, L=0, o=0.1),
    quote("鴉のトリックスター……名と顔の多き者", "マドックス長老", 160, 500, 1300, size=46, L=1, o=w(1, "鴉の", -0.4)),
    chip("トリックスター ＝ 人をだます者", 160, 700, PURP, fg="#fff", size=40, L=1, o=w(1, "トリックスター ＝", -0.3))])

S3_POEM = S("3-03-poem", "詩『鴉と兎』", 6, 8, lambda w: [
    scene("deliriumhub", dim=0.8),
    chip("鴉は、どんなやつ？", 160, 220, PINK, size=44, L=0, o=0.1),
    box("詩『鴉と兎』", 160, 330, 700, color=GOLD, size=50, L=1, o=w(1, "鴉と兎", -0.3), se="plaque"),
    quote("霜と石の中捨てられし子あり", "詩『鴉と兎』", 900, 330, 900, size=44, L=1, o=w(1, "霜と石", -0.4)),
    chip("山に捨てられた子", 900, 530, GOLD, size=40, L=1, o=w(1, "山に", -0.3)),
    quote("作物は腐り、群れは死ぬ", "詩『鴉と兎』", 160, 630, 900, size=44, L=2, o=w(2, "作物", -0.4)),
    chip("子を 森へ追い出した", 1100, 660, RED, fg="#fff", size=40, L=2, o=w(2, "森へ", -0.3))])

S3_DREAM = S("3-04-paracosm", "鴉の悪夢", 9, 10, lambda w: [
    scene("deliriumhub", dim=0.8),
    quote("悪夢に苛まれ、村は狂気に堕ち", "詩『鴉と兎』", 160, 220, 1100, size=46, L=0, o=0.1),
    chip("村が おかしくなった", 160, 420, RED, fg="#fff", size=40, L=0, o=w(0, "おかしく", -0.3)),
    box("パラコズム", 160, 560, 700, color=MIST, size=56, sub="鏡の向こうの世界", L=1, o=w(1, "パラコズム", -0.3), se="plaque"),
    chip("長老と 鴉の悪夢をくぐりぬける", 960, 580, PURP, fg="#fff", size=40, L=1, o=w(1, "悪夢を", -0.3))])

S3_BOSS = S("3-05-boss", "ボス 鴉の欺く者", 11, 13, lambda w: [
    scene("deliriumhub", dim=0.82),
    chip("ボスは、その鴉？", 160, 220, PINK, size=44, L=0, o=0.1),
    face("", "鴉の欺く者", "ボス", 160, 330, w=340, h=330, file=RAVEN, color=RED, fit="center/contain", L=1, o=0.2, se="plaque", fx="fade"),
    row("誰？", "欺く ＝ だます<br>人の心をくるわせる鴉", 320, GOLD, x=560, w=1200, L=1, o=w(1, "欺く ＝", -0.3)),
    row("なぜ戦う？", "「奴は神々に同士討ちをさせたこともある」<br>止めないと 世界中がくるう", 540, RED, x=560, w=1200, L=2, o=0.2)])

S3_BOY = S("3-06-boy", "倒すと", 14, 16, lambda w: [
    scene("deliriumhub", dim=0.82),
    chip("倒したら、どうなった？", 160, 220, PINK, size=44, L=0, o=0.1),
    face(BOY, "少年", "鴉の昔の姿", 160, 330, w=300, h=280, color=GOLD, L=1, o=0.2, se="plaque"),
    quote("兎を追いかけてたんだ……<br>そしたら……化け物に見つかって", "少年", 520, 330, 1200, size=44, L=1, o=w(1, "兎を", -0.4)),
    quote("教えてくれたんだ……<br>皆の苦しみを長引かせる方法を", "少年", 520, 600, 1200, size=44, L=2, o=w(2, "教えて", -0.4), fx="fade")])

S3_SPIRIT = S("3-07-spirit", "少年の言葉", 17, 17, lambda w: [
    scene("deliriumhub", dim=0.82),
    face(BOY, "少年", "", 160, 260, w=300, h=300, color=GOLD, L=0, o=0.1),
    quote("精霊様は僕をあの化け物の所へ連れて行って、<br>見殺しにしたんだ", "少年", 520, 300, 1300, size=46, L=0, o=w(0, "精霊様", -0.4))])

S3_SUM = S("3-08-sum", "", 18, 18, lambda w: [recap("鴉の欺く者は、もとは村を追われた少年<br>化け物に悪い力を教わり、人をくるわせる鴉になった", L=0, o=0.3)])

SLIDES = [S3_DOOR, S3_MADOX, S3_OWL, S3_POEM, S3_DREAM, S3_BOSS, S3_BOY, S3_SPIRIT, S3_SUM]

from fit import fit  # noqa: E402

fit(SLIDES, {"3-00-door": 0.2})
