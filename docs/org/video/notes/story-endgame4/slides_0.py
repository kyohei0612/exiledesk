"""章 0 つかみ (script-ch0.md、12 行)。言う事 = 今日は本筋とは別に、リーグの拠点ごとの人が持ってくるお話を六つ話す。
題字 (ジッグラトの避難所) → リーグ ＝ おまけの仕掛け・拠点 ＝ 本拠地 → 六人の顔 → アビスは前の動画・緑の札 ＝ ゲームでは → ネタばらし注意。"""

from kit import GOLD, GREEN, PINK, RED, P, box, chip, face, game, scene, slides_of

S = slides_of("0")
PURP, FLAME = "#9a6ad0", "#ff9a4a"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム「リーグの拠点とボス」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 3, lambda w: [
    scene("ziggarautencampment", dim=0.62),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("ジッグラトの避難所 ＝ エンドゲームの町", 160, 620, GOLD, size=44, L=1, o=w(1, "ジッグラト", -0.3)),
    chip("今日は 本筋とは別のお話", 160, 730, GREEN, size=44, L=2, o=w(2, "今日", -0.3))])

S0_LEAGUE = S("0-02-league", "リーグと拠点", 4, 6, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    chip("別のお話って？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("リーグ ＝ マップに出てくる おまけの仕掛け", 160, 340, 1400, color=GOLD, size=48, sub="たとえば ブリーチの裂け目",
        L=1, o=w(1, "マップ", -0.3), se="plaque"),
    box("拠点 ＝ 仕掛けごとの本拠地", 160, 560, 1400, color=GREEN, size=48, L=2, o=w(2, "拠点", -0.3)),
    chip("そこにいる人が お話を持ってくる", 160, 760, GOLD, size=42, L=2, o=w(2, "そこにいる", -0.3))])


def card(key: str, name: str, desc: str, x: int, y: int, color: str, file: str = "", **kw) -> str:
    """六人の顔の札 (2 段 × 3 人)。"""
    return face(key, name, desc, x, y, w=420, h=190, color=color, file=file, **kw)


S0_CAST = S("0-03-cast", "今日のお話 六つ", 7, 8, lambda w: [
    scene("atlasloadingscreen", dim=0.78),
    card("", "エイリス", "ブリーチ", 160, 210, FLAME, file="png/ailith.png", L=0, o=max(1.0, w(0, "エイリス", -0.3))),
    card("interlude_eldermaddox", "マドックス長老", "デリリウム", 750, 210, GREEN, L=0, o=max(1.0, w(0, "マドックス", -0.3))),
    card("endgame_aoifeliving", "イーファ", "リチュアル", 1340, 210, PINK, L=0, o=max(1.0, w(0, "イーファ", -0.3))),
    card("act_4_act4dannig", "ダニグ", "エクスペディション", 160, 555, GOLD, L=1, o=w(1, "ダニグ", -0.3)),
    card("act_4_doryanihelmet", "ドリヤニ", "アッツィリの神殿", 750, 555, PURP, L=1, o=w(1, "ドリヤニ", -0.3)),
    card("league_varek", "ヴァリック", "新しいリーグ", 1340, 555, RED, L=1, o=w(1, "ヴァリック", -0.3))])

S0_RULE = S("0-04-rule", "今日の話し方", 9, 10, lambda w: [
    scene("ziggarautencampment", dim=0.76),
    box("アビス ＝ 前の動画「別の筋」で話した", 160, 220, 1300, color=PURP, size=48, L=0, o=1.0, se="plaque"),
    game("ゲームで何をするか ＝ この緑の札", 160, 420, 1300, size=44, L=1, o=0.2),
    chip("ボスは キーになる一人か二人だけ", 160, 620, RED, fg="#fff", size=44, L=1, o=w(1, "ボスは", -0.3))])

S0_SPOIL = S("0-05-spoil", "", 11, 12, lambda w: [
    scene("crumblingcity", dim=0.72),
    box("ネタばらしは最後まで", 160, 260, 1600, color=RED, size=64, sub="自分の目で見たい人は気をつけて", L=0, o=0.6, se="plaque"),
    chip("じゃあ、始めよう！", 760, 560, GREEN, size=48, L=1, o=0.2)])

SLIDES = [S0_TITLE, S0_LEAGUE, S0_CAST, S0_RULE, S0_SPOIL]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
from fit import fit  # noqa: E402

fit(SLIDES, {})
