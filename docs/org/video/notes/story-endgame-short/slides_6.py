"""章 6 拠点の人たちのお話 (リーグ) (script-ch6.md、8 行、12-24 短い 1 本)。言う事 = 拠点の人たちのお話も、それぞれボスを倒して一区切りついた。
六つの表 → 1 つのお話は 1 行 = 1 枚の絵 (その行の人物・ボスの絵と名前の札、札の字は名前 + 一言)。
絵はリーグの書きかけ (story-endgame4 の slides_1〜6・boss-images.md) の使い回し。横長のボスは fit="center/contain"。
アッツィリ・サイラスは絵が無いので影絵の札 (who_box)。セヴィラは台詞に名前が無いので出さない。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, chdoor, chip, face, img_uri, scene, slides_of, who_box

S = slides_of("6")
PURP, MIST, FLAME = "#9a6ad0", "#a8b8d8", "#ff9a4a"
DREAMER = "league_chayula"
XESHT = "video-endgame/bosses/eg_Xesht.jpg"  # 横長 688x569
RAVEN = "video-endgame/bosses/eg_RavenTrickster.jpg"  # 縦長 414x900
BOY = "endgame_childtangmazu"
AOIFE = "png/poe2_act_1_aoife.png"
KING = "video-endgame/bosses/eg_KingInTheMists.jpg"  # 縦長 624x900
DANNIG = "png/poe2_act_4_act4dannig.png"
ABER = "video-endgame/bosses/eg_Aberration.jpg"  # 横長 713x588
DORY, VAREK = "act_4_doryani", "league_varek"


def temple(dim: float = 0.78) -> str:
    """アッツィリの神殿の読み込み画面 (2844x1600) を、video-endgame の絵と同じ切り方で 1920x1080 に敷く (story-endgame4 の slides_5 と同じ)。"""
    return (f'<div class=abs style="left:0;top:0;width:1920px;height:1080px;background:url({img_uri("scenes/atziriloadingscreen.png")}) '
            f'-343px 0/2605px 1466px no-repeat;box-shadow:inset 0 0 0 2000px rgba(8,6,5,{dim})"></div><div class=frame></div>')


S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "拠点の人たちのお話", "六つのリーグ", BLUE))

# 六つの名前 (2 列 × 3 段)。名前は後の行の台詞の言葉。台詞が短い (約 3.4 秒) ので見出しは置かず 0.3 秒から出す (長い名前は 3 秒要る)
SIX = [("ブリーチ", FLAME), ("デリリウム", MIST), ("リチュアル", GREEN), ("エクスペディション", BLUE), ("アッツィリの神殿", RED), ("最後の砦", GOLD)]
S6_SIX = S("6-01-six", "", 2, 2, lambda w: [
    scene("ziggarautencampment", dim=0.76),
    chip("六つ", 160, 240, PINK, size=56, L=0, o=0.3, se="plaque"),
    *[chip(name, 460 + (i % 2) * 640, 240 + (i // 2) * 150, c, size=48, L=0, o=0.3) for i, (name, c) in enumerate(SIX)]])

S6_BREACH = S("6-02-breach", "ブリーチ", 3, 3, lambda w: [
    scene("breachhub", dim=0.8),
    face(DREAMER, "夢見人", "", 160, 220, w=300, h=260, color=PURP, L=0, o=1.0),
    face("", "ゼシュト", "混ざった化け物", 500, 220, w=520, h=430, file=XESHT, color=RED, fit="center/contain", L=0, o=w(0, "混ざった", -0.3), se="plaque"),
    chip("本当の名はチャユラ", 1080, 260, PURP, fg="#fff", size=42, L=0, o=w(0, "本当の名", -0.3)),
    chip("人を支配しようとしていた", 1080, 380, RED, fg="#fff", size=40, L=0, o=w(0, "人を支配", -0.3))])

S6_DELI = S("6-03-delirium", "デリリウム", 4, 4, lambda w: [
    scene("deliriumhub", dim=0.8),
    face("", "鴉の欺く者", "", 160, 220, w=320, h=470, file=RAVEN, color=RED, fit="center/contain", L=0, o=1.0, se="plaque"),
    face(BOY, "少年", "村を追われた", 540, 220, w=300, h=240, color=GOLD, L=0, o=w(0, "村を追われた", -0.3)),
    chip("化け物に悪い力を教わって", 900, 260, PURP, fg="#fff", size=40, L=0, o=w(0, "化け物に", -0.3)),
    chip("人をくるわせる鴉に", 900, 380, RED, fg="#fff", size=40, L=0, o=w(0, "くるわせる", -0.3))])

S6_RITUAL = S("6-04-ritual", "リチュアル", 5, 5, lambda w: [
    scene("ritualhub", dim=0.8),
    face("", "イーファ", "", 160, 220, w=300, h=280, file=AOIFE, color=GREEN, L=0, o=1.0),
    face("", "霧の王", "", 500, 220, w=340, h=480, file=KING, color=PURP, fit="center/contain", L=0, o=w(0, "霧の王", -0.3), se="plaque"),
    chip("イーファの体を取り戻し", 900, 260, GREEN, size=40, L=0, o=w(0, "イーファの体", -0.3)),
    chip("やすらかに休ませた", 900, 380, GOLD, size=40, L=0, o=w(0, "やすらかに", -0.3))])

S6_EXPED = S("6-05-expedition", "エクスペディション", 6, 6, lambda w: [
    scene("fallenstar", dim=0.8),
    face("", "カルグール人の仲間", "", 160, 220, w=420, h=280, file=DANNIG, color=BLUE, L=0, o=1.0),
    face("", "異形", "隕石から生まれた", 620, 220, w=520, h=430, file=ABER, color=RED, fit="center/contain", L=0, o=w(0, "隕石から", -0.3), se="plaque"),
    chip("宝の炎を取り戻して", 1200, 260, GOLD, size=40, L=0, o=w(0, "宝の炎", -0.3))])

S6_TEMPLE = S("6-06-temple", "アッツィリの神殿", 7, 7, lambda w: [
    temple(),
    face(DORY, "ドリヤニ", "", 160, 220, w=300, h=260, color=PURP, L=0, o=1.0),
    who_box("アッツィリ", "赤き女王", 500, 220, w=360, h=300, color=RED, L=0, o=w(0, "赤き女王", -0.3), se="plaque"),
    chip("大災害の日へ戻って", 920, 260, GOLD, size=40, L=0, o=w(0, "大災害の日", -0.3)),
    chip("大災害は止められなかった", 920, 380, RED, fg="#fff", size=40, L=0, o=w(0, "止められなかった", -0.3))])

S6_FORT = S("6-07-fort", "最後の砦", 8, 8, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    face(VAREK, "ヴァリックたち", "", 160, 220, w=340, h=260, color=GOLD, L=0, o=1.0),
    chip("三つの城を攻め落として", 560, 250, RED, fg="#fff", size=40, L=0, o=w(0, "三つの城", -0.3)),
    who_box("サイラス", "サングアーの王", 560, 380, w=360, h=220, color=PURP, L=0, o=w(0, "サングアーの王", -0.3), se="plaque"),
    chip("目覚めを遅らせた", 980, 470, GREEN, size=40, L=0, o=w(0, "目覚めを", -0.3))])

SLIDES = [S6_DOOR, S6_SIX, S6_BREACH, S6_DELI, S6_RITUAL, S6_EXPED, S6_TEMPLE, S6_FORT]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {})  # 扉も止めを持たない: 次の「ええ、六つあるわ」の頭の「ええ」が小さく 0.5 秒の無音に聞こえるので、六つの表を扉の台詞の終わりから先に出す (12-24)
S6_DOOR.tail = 0.1  # 扉の止めは 0.1 秒まで (fit は扉の札の秒のため 0.3 にするが、次の「ええ」の小さな頭と合わせて 1 秒の無音になった)
