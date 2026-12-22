"""章 2 先人の塔と城塞 (script-ch2.md、9 行、12-22 本筋 1 本・ざっと版)。先人の塔 (ゲームでは ビーコン) → 霊脈の集まる城塞 →
燃えるモノリス → アルヴァ「灰の時代」→ 城塞の中へ (ゲームでは レバー 4 つ・中央プラットフォーム) → とんでもない物。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, scene, slides_of

S = slides_of("2")
PURP = "#9a6ad0"
ALVA = "png/alvaportrait.png"

S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "先人の塔と城塞", "燃えるモノリス", GREEN))

S2_TOWER = S("2-01-tower", "先人の塔", 2, 3, lambda w: [
    scene("divinity", dim=0.7),
    box("先人", 160, 220, 900, color=GREEN, size=64, sub="ヴァールよりさらに昔の、誰も知らない文明", L=0, o=w(0, "先人は", -0.3), se="plaque"),
    chip("光った塔 ＝ 先人の塔", 1120, 260, GOLD, size=42, L=0, o=0.3),
    quote("これらの塔は広大なスケールの古代の実験の一部であろう", "ドリヤニ", 160, 460, 1600, size=40, L=0, o=w(0, "これらの塔", -0.4)),
    game("", 160, 660, 1100, size=40, quote="先人のビーコンを起動しろ", head="ゲームでは (アトラスの上の塔のマップ)", L=1, o=w(1, "ゲームでは", -0.3))])

S2_FORT = S("2-02-fort", "先人の城塞", 4, 4, lambda w: [
    scene("castleloadingscreen"),
    chip("ビーコンを起動して、霊脈をたどると……", 160, 220, PURP, fg="#fff", size=42, L=0, o=1.0),
    box("先人の城塞", 160, 340, 900, color=GOLD, size=64, sub="全部の霊脈が集まる所", L=0, o=w(0, "先人の城塞", -0.3), se="plaque")])

S2_MONO = S("2-03-mono", "燃えるモノリス", 5, 7, lambda w: [
    scene("monolith"),
    box("燃えるモノリス", 160, 220, 860, color=RED, size=60, sub="空までとどく炎の柱", L=0, o=1.0, se="plaque"),
    box("灰の時代", 1240, 220, 540, color=RED, size=52, L=1, o=w(1, "灰の時代", -0.3)),
    face("", "アルヴァ", "", 160, 480, w=300, h=220, file=ALVA, color=GOLD, L=1, o=0.2),
    quote("大地を焼いた炎、太陽を覆い隠した雲、『世界の冬』……", "アルヴァ", 520, 480, 1260, size=36, L=1, o=w(1, "大地を", -0.4)),
    chip("大地を焼いた炎って……まさか？", 520, 690, PINK, size=42, L=2, o=0.2)])

S2_IN = S("2-04-in", "城塞の中へ", 8, 9, lambda w: [
    scene("castleloadingscreen", dim=0.78),
    chip("それは、あとで分かる", 160, 220, PINK, size=42, L=0, o=1.0),
    game("「古のゲートウェイに移動しろ」から城塞へ<br>レバーを四つ動かし →「中央プラットフォームに到達しろ」", 160, 330, 1600, size=40,
         head="ゲームでは (クエストの文)", L=0, o=w(0, "ゲームでは", -0.3), se="plaque"),
    box("とんでもない物が目を覚ます……", 160, 600, 1100, color=RED, size=48, sub="次の章で", L=1, o=w(1, "とんでもない", -0.3))])

SLIDES = [S2_DOOR, S2_TOWER, S2_FORT, S2_MONO, S2_IN]
