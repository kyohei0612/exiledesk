"""章 4 アッツィリの神殿 (script-ch4.md、7 行、12-24 エンドゲームのコンテンツ全部ざっと)。言う事 = ヴァールビーコンから大昔の神殿へ入り、部屋を組んで赤き女王と戦う。
扉 → ヴァールビーコン (時をさかのぼる) → ヴァールの遺跡の制御盤 (部屋の並び・崩れる部屋) → 手に入る物 (アッツィリのソウルコアのアイコン) → ボス 3 つ → クエストの終わりの引用。
背景は atziriloadingscreen (video-endgame に 16:9 で切った物)。シポカド・アッツィリは絵が無いので影絵の札 (who_box)。"""

from anim_kit import ic
from kit import GOLD, GREEN, PINK, RED, P, arrow, box, chdoor, chip, quote, scene, slides_of, who_box, xmark

S = slides_of("4")
PURP = "#9a6ad0"
CORES = ["rune__Atziri's Soul Core of Alacrity", "rune__Atziri's Soul Core of Devotion",
         "rune__Atziri's Soul Core of Inoculation", "rune__Atziri's Soul Core of Vitality"]


def rooms() -> str:
    """神殿の部屋の並び (3 × 3 の升目、自作)。"""
    cells = "".join(f'<div style="width:120px;height:120px;border:4px solid {GOLD};border-radius:10px;background:rgba(60,40,14,.85);'
                    f'box-shadow:inset 0 0 20px #000"></div>' for _ in range(9))
    return f'<div style="display:grid;grid-template-columns:repeat(3,120px);gap:16px">{cells}</div>'


S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "アッツィリの神殿", "部屋を組み立てるパズル", RED))

S4_BEACON = S("4-01-beacon", "ヴァールビーコン", 2, 2, lambda w: [
    scene("atziriloadingscreen", dim=0.66),
    chip("マップの「ヴァールビーコン」を起動", 160, 230, GOLD, size=42, L=0, o=1.0),
    chip("クリスタルに力をためる", 160, 360, PURP, fg="#fff", size=42, L=0, o=w(0, "クリスタル", -0.3)),
    chip("時をさかのぼって", 160, 490, PINK, size=42, L=0, o=w(0, "時を", -0.3)),
    box("大昔のアッツィリの神殿", 900, 420, 860, color=RED, size=56, L=0, o=w(0, "大昔の", -0.3), se="plaque")])

S4_ROOMS = S("4-02-rooms", "ヴァールの遺跡", 3, 4, lambda w: [
    scene("atziriloadingscreen", dim=0.78),
    P(rooms(), 160, 230, L=0, o=1.0),
    xmark(448, 508, size=130, L=0, o=w(0, "崩れて", -0.2), ok="崩れた部屋に打つ ✕"),
    box("制御盤", 720, 230, 420, color=GOLD, size=56, L=0, o=w(0, "制御盤", -0.3), se="plaque"),
    chip("神殿の部屋の並びを自分で決める", 720, 400, GREEN, size=40, L=0, o=w(0, "神殿の部屋", -0.3)),
    chip("入るたびに部屋が一つずつ崩れて消えていく", 720, 520, RED, fg="#fff", size=38, L=0, o=w(0, "入るたびに", -0.3)),
    chip("部屋を組み立てるパズルみたい", 720, 680, PINK, size=42, L=1, o=0.2)])

S4_LOOT = S("4-03-loot", "手に入るのは", 5, 5, lambda w: [
    scene("atziriloadingscreen", dim=0.76),
    chip("神殿だけのカレンシー", 160, 240, GOLD, size=44, L=0, o=1.0),
    *[ic(k, 150, 160 + i * 180, 380, L=0, o=w(0, "アッツィリのソウルコア", -0.3) + i * 0.12) for i, k in enumerate(CORES)],
    box("アッツィリのソウルコア", 900, 370, 860, color=RED, size=52, sub="ヴァールの不思議な力の品", L=0, o=w(0, "アッツィリのソウルコア", -0.3), se="plaque")])

S4_BOSS = S("4-04-boss", "ボス", 6, 6, lambda w: [
    scene("atziriloadingscreen", dim=0.8),
    who_box("シポカド", "ロイヤルアーキテクト", 160, 220, w=420, h=300, color=GOLD, L=0, o=1.0),
    arrow(610, 330, L=0, o=w(0, "その先", -0.5)),
    who_box("赤き女王、アッツィリ", "", 760, 220, w=440, h=300, color=RED, L=0, o=w(0, "赤き女王", -0.3), se="plaque"),
    arrow(1230, 330, L=0, o=w(0, "最後は", -0.5)),
    who_box("邪悪な毒蛇、アッツィリ", "最後", 1380, 220, w=420, h=300, color=PURP, L=0, o=w(0, "邪悪な", -0.3)),
    chip("二段", 1180, 720, RED, fg="#fff", size=48, L=0, o=w(0, "二段", -0.3))])

S4_QUOTE = S("4-05-quote", "お話をひと言", 7, 7, lambda w: [
    scene("atziriloadingscreen", dim=0.8),
    quote("赤き女王、アッツィリを倒した...<br>だが、ヴァールの大災害を防ぐことには失敗した。", "クエストの終わり", 160, 260, 1600, size=52,
          L=0, o=max(1.0, w(0, "赤き女王", -0.4)), se="plaque")])

SLIDES = [S4_DOOR, S4_BEACON, S4_ROOMS, S4_LOOT, S4_BOSS, S4_QUOTE]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"4-00-door": 0.3})
