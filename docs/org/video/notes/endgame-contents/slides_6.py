"""章 6 デリリウム (script-ch6.md、8 行、12-24 エンドゲームのコンテンツを全部ざっと)。言う事 = 霧の中で敵を倒して液化した感情を集め、鴉の欺く者と戦う。
鏡と霧 → 拠点 枯れ柳 (マドックス長老) → 液化した感情 (アイコン) → シミュラクラム → ボス 鴉の欺く者 → お話をひと言 (元は人の子ども)。
絵はリーグの書きかけ (story-endgame4 の slides_2) と短い 1 本 (story-endgame-short の slides_6) の使い回し。
液化した感情の動きはジンのデータ currency-hover-ja.json (例 濃縮された液化した恐怖「ランダムなモッドを1個取り除き、…確定で…モッドを追加する」) で照らした。"""

from kit import GOLD, GREEN, RED, arrow, box, chdoor, chip, face, scene, slides_of
from anim_kit import ic

S = slides_of("6")
PURP, MIST = "#9a6ad0", "#a8b8d8"
MADOX, BOY = "interlude_eldermaddox", "endgame_childtangmazu"
RAVEN = "video-endgame/bosses/eg_RavenTrickster.jpg"  # 縦長 414x900
EMO = ["emo_fear", "emo_despair", "emo_melancholy", "emo_contempt"]  # 液化した感情 (恐怖・絶望・憂鬱・軽蔑)

S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "デリリウム", "Delirium", MIST))

S6_MIST = S("6-01-mist", "デリリウム", 2, 2, lambda w: [
    scene("deliriumhub", dim=0.74),
    box("デリリウムの鏡", 160, 240, 560, color=MIST, size=50, L=0, o=1.0, se="plaque"),
    arrow(770, 250, L=0, o=max(1.0, w(0, "輪のように", -0.5))),
    box("輪のように<br>霧が広がる", 920, 220, 560, color=PURP, size=50, L=0, o=max(1.0, w(0, "輪のように", -0.3))),
    chip("霧の中にいる間は", 160, 520, MIST, size=44, L=0, o=w(0, "霧の中に", -0.3)),
    chip("敵が強くなる", 160, 650, RED, fg="#fff", size=46, L=0, o=w(0, "敵が強く", -0.3)),
    chip("良い物が落ちる", 700, 650, GREEN, size=46, L=0, o=w(0, "良い物", -0.3))])

S6_WILLOW = S("6-02-willow", "拠点は「枯れ柳」", 3, 3, lambda w: [
    scene("deliriumhub", dim=0.78),
    face(MADOX, "マドックス長老", "", 160, 220, w=420, h=360, color=GREEN, L=0, o=1.0, se="plaque"),
    box("枯れ柳", 680, 240, 520, color=GOLD, size=64, sub="拠点", L=0, o=1.0),
    chip("マドックス長老の頼みで進む", 680, 520, GREEN, size=44, L=0, o=max(1.0, w(0, "頼みで", -0.3)))])

S6_EMO = S("6-03-emotion", "液化した感情", 4, 4, lambda w: [
    scene("deliriumhub", dim=0.8),
    *[ic(k, 170, 200 + i * 220, 230, L=0, o=1.0 + i * 0.1) for i, k in enumerate(EMO)],
    chip("ジュエルのモッドを一つ消して", 160, 480, RED, fg="#fff", size=46, L=0, o=max(1.0, w(0, "ジュエル", -0.3)), se="plaque"),
    arrow(200, 608, sym="↓", size=80, L=0, o=w(0, "決まった", -0.5)),
    chip("決まったモッドを付ける", 160, 730, GREEN, size=46, L=0, o=w(0, "決まった", -0.3))])

S6_SIMU = S("6-04-simulacrum", "シミュラクラム", 5, 5, lambda w: [
    scene("deliriumhub", dim=0.8),
    box("シミュラクラム", 160, 240, 640, color=PURP, size=60, L=0, o=1.0, se="plaque"),
    chip("敵の波が続く戦い", 900, 270, RED, fg="#fff", size=46, L=0, o=max(1.0, w(0, "敵の波", -0.3))),
    chip("スプリンター", 160, 560, MIST, size=46, L=0, o=w(0, "スプリンター", -0.3)),
    arrow(560, 545, L=0, o=w(0, "集めて", -0.5)),
    chip("集めて作る", 720, 560, GOLD, size=46, L=0, o=w(0, "集めて", -0.3))])

S6_BOSS = S("6-05-boss", "ボス 鴉の欺く者", 6, 7, lambda w: [
    scene("deliriumhub", dim=0.82),
    face("", "鴉の欺く者", "", 160, 220, w=380, h=500, file=RAVEN, color=RED, fit="center/contain", L=0, o=1.0, se="plaque"),
    box("鴉の鏡像", 640, 240, 460, color=PURP, size=54, L=1, o=w(1, "鴉の鏡像", -0.3)),
    arrow(1140, 250, L=1, o=w(1, "枯れ柳", -0.5)),
    box("枯れ柳の鏡", 1290, 240, 460, color=GOLD, size=54, L=1, o=w(1, "枯れ柳", -0.3)),
    chip("「鴉の欺く者」と戦う", 640, 520, RED, fg="#fff", size=48, L=1, o=w(1, "欺く者", -0.3))])

S6_STORY = S("6-06-story", "お話をひと言", 8, 8, lambda w: [
    scene("deliriumhub", dim=0.82),
    face(BOY, "元は人の子ども", "", 160, 220, w=380, h=320, color=GOLD, L=0, o=1.0, se="plaque"),
    chip("化け物に出会って", 640, 260, PURP, fg="#fff", size=46, L=0, o=max(1.0, w(0, "化け物に", -0.3))),
    arrow(640, 380, sym="↓", size=80, L=0, o=w(0, "神のような", -0.5)),
    face("", "神のような者", "", 640, 490, w=360, h=200, file=RAVEN, color=RED, fit="center 20%/cover", L=0, o=w(0, "神のような", -0.3))])

SLIDES = [S6_DOOR, S6_MIST, S6_WILLOW, S6_EMO, S6_SIMU, S6_BOSS, S6_STORY]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"6-00-door": 0.3})
