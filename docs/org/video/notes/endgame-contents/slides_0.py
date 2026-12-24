"""章 0 はじめに・マップ (script-ch0.md、9 行、12-24 エンドゲームのコンテンツ全部ざっと)。言う事 = 避難所からウェイストーンでマップへ行き、ボスを倒して上のティアへ進む。
題字 (全部ざっと) → 4 つの順 → ジッグラトの避難所 → ウェイストーンとアトラス → マップボス → ティアを上げていく。扉は無い。
題字の作りは story-endgame-short/slides_0.py の写し。札の字は台詞の言葉だけ (ティアの数は台詞に無いので出さない)。"""

from anim_kit import ic
from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chip, scene, slides_of, stamp
from kit import P

S = slides_of("0")
PURP = "#9a6ad0"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">PoE2 1.0</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">エンドゲームのコンテンツ</div>'
         '<div style="font-size:84px;color:#ff8a7a;margin-top:10px">全部ざっと解説</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("atlasloadingscreen", dim=0.62),
    P(TITLE, 0, 140, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("何をすればいいのか分からない", 160, 600, PINK, size=44, L=0, o=w(0, "何をすれば", -0.3)),
    chip("ひとつずつざっと紹介", 1080, 600, GOLD, size=44, L=1, o=w(1, "ひとつずつ", -0.3))])

ORDER = [("どんな物", GOLD), ("何をする", GREEN), ("何が手に入る", BLUE), ("ボスはだれ", RED)]
S0_ORDER = S("0-02-order", "一つごとに", 3, 3, lambda w: [
    scene("atlasloadingscreen", dim=0.78),
    *[box(f"{i + 1}. {t}", 160 + i * 410, 420, 370, color=c, size=44, L=0, o=max(1.0, w(0, t, -0.3)))
      for i, (t, c) in enumerate(ORDER)]])

S0_TOWN = S("0-03-refuge", "ジッグラトの避難所", 4, 5, lambda w: [
    scene("ziggarautencampment", dim=0.62),
    chip("どこから始めるのだ？", 160, 240, PINK, size=44, L=0, o=1.0),
    chip("アクト 6 を済ませると", 160, 400, GOLD, size=44, L=1, o=w(1, "アクト", -0.3)),
    box("ジッグラトの避難所", 160, 540, 900, color=GREEN, size=60, sub="エンドゲームの町", L=1, o=w(1, "エンドゲームの町", -0.3), se="plaque")])

S0_STONE = S("0-04-waystone", "ウェイストーン", 6, 6, lambda w: [
    scene("atlasloadingscreen", dim=0.7),
    ic("waystone", 260, 160, 260, L=0, o=1.0),
    chip("マップデバイス", 160, 580, GOLD, size=42, L=0, o=w(0, "マップデバイス", -0.3)),
    arrow(700, 330, L=0, o=w(0, "大きな地図", -0.5)),
    box("アトラス", 880, 260, 700, color=BLUE, size=64, sub="大きな地図", L=0, o=w(0, "大きな地図", -0.3), se="plaque"),
    chip("上のマップへ行ける", 880, 520, GREEN, size=42, L=0, o=w(0, "マップへ", -0.3))])

S0_BOSS = S("0-05-boss", "マップボス", 7, 7, lambda w: [
    scene("crumblingcity", dim=0.72),
    chip("マップの最後にはボス", 160, 250, GOLD, size=44, L=0, o=1.0),
    chip("倒すとそのマップは済み", 160, 390, GREEN, size=44, L=0, o=w(0, "倒すと", -0.3)),
    stamp("済み", 820, 380, size=56, color=GREEN, L=0, o=w(0, "済み", -0.2)),
    box("強力なマップボス", 1060, 250, 700, color=RED, size=56, sub="もっと強い", L=0, o=w(0, "もっと強い", -0.3), se="plaque")])

S0_TIER = S("0-06-tier", "ティア", 8, 9, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    ic("waystone", 180, 160, 240, L=0, o=1.0),
    arrow(380, 280, L=0, o=w(0, "一つ上", -0.5)),
    ic("waystone", 240, 520, 210, L=0, o=w(0, "一つ上", -0.3)),
    chip("一つ上のティアのウェイストーン", 160, 500, GOLD, size=42, L=0, o=w(0, "一つ上", -0.3)),
    chip("ティアが高いほど難しい", 900, 240, RED, fg="#fff", size=42, L=0, o=w(0, "ティアが高い", -0.3)),
    chip("良い物が落ちる", 900, 370, GREEN, size=42, L=0, o=w(0, "良い物", -0.3)),
    box("ティアを上げていく", 160, 640, 1000, color=PURP, size=52, L=1, o=w(1, "ティア", -0.3), se="plaque")])

SLIDES = [S0_TITLE, S0_ORDER, S0_TOWN, S0_STONE, S0_BOSS, S0_TIER]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章 0 は扉が無い。
from fit import fit  # noqa: E402

fit(SLIDES, {})
