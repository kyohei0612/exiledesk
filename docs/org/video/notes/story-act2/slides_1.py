"""章 1 砂漠の民マラケス (script-ch1.md、16 行)。ヴァスティリ平原・マラケス・アカーラ・セケマ・キャラバンの人・ジンガク・誓い。"""

from kit import (
    GOLD,
    GREEN,
    PINK,
    RED,
    arrow,
    big,
    box,
    chdoor,
    chip,
    face,
    scene,
    slides_of,
)

S = slides_of("1")
GREY = "#8a7a66"
SAND = "#d8a048"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "砂漠の民マラケス", "砂の国「ヴァスティリ」", SAND))

S1_LAND = S("1-01-land", "ヴァスティリ平原", 2, 3, lambda w: [
    scene("caravanlandscape"),
    box("昔は、七つの川が流れる<br>緑の土地", 360, 250, 1200, color=GREEN, size=64, sub="「世界の食料庫」と呼ばれた", L=0, o=w(0, "七つ", -0.3), se="plaque"),
    chip("今は、ほとんど砂漠", 700, 640, SAND, size=52, L=1, o=0.1)])

S1_PEOPLE = S("1-02-people", "砂漠の民マラケス", 4, 5, lambda w: [
    box("マラケス", 160, 240, 760, color=SAND, size=64, sub="砂漠を旅して暮らす民", L=0, o=1.0, se="plaque"),
    chip("町ほどもある大きなキャラバン", 160, 500, GOLD, size=42, L=0, o=w(0, "キャラバン", -0.3)),
    box("アカーラ", 1000, 240, 760, color=GOLD, size=64, sub="家族のような集まり", L=1, o=w(1, "アカーラ", -0.3)),
    chip("たとえるなら → 中東の砂漠の、遊牧の民", 400, 640, GOLD, size=44, L=1, o=w(1, "たとえる", -0.2)),
    chip("※ たとえ。ゲームの設定そのものではありません", 520, 760, GREY, fg="#fff", size=34, L=1, o=w(1, "遊牧", 0.0))])

S1_SEKHEMA = S("1-03-sekhema", "リーダーは「セケマ」", 6, 7, lambda w: [
    box("セケマ", 560, 240, 800, color=SAND, size=72, sub="アカーラをまとめる女の人", L=0, o=w(0, "セケマ", -0.3), se="plaque"),
    chip("生まれ ✕ → みんなに認められた強さ ○", 420, 560, GOLD, size=48, L=0, o=w(0, "生まれ", -0.2)),
    chip("アクト 1 のテーマと同じ！", 650, 700, PINK, size=48, L=1, o=w(1, "テーマ", -0.3))])

S1_RIDE = S("1-04-ride", "キャラバンに乗る", 8, 8, lambda w: [
    scene("caravanlandscape"),
    box("ハイエナのような賊", 160, 300, 680, color=RED, size=56, sub="砂漠の道を荒らす", L=0, o=1.0),
    arrow(890, 340, L=0, o=w(0, "お礼", -0.3)),
    box("アードゥラの<br>キャラバン", 1060, 280, 700, color=SAND, size=60, sub="乗せてもらえる！", L=0, o=w(0, "アードゥラ", -0.3), se="plaque")])

S1_CAST = S("1-05-cast", "キャラバンの人たち", 9, 12, lambda w: [
    face("act_2_zarka", "ザーカ", "昔話を語りつぐ<br>おばあさん", 160, 220, h=340, color=GOLD, L=0, o=1.0),
    face("act_2_asala", "セケマのアサラ", "アードゥラのリーダー<br>若くて強い", 780, 220, h=340, color=SAND, L=2, o=w(2, "アサラ", -0.3)),
    face("act_2_shambrin", "シャンブリン", "元は戦士。今は<br>武器と防具の商人", 1400, 220, h=340, color=GREEN, L=3, o=w(3, "シャンブリン", -0.3))])

S1_JINGAK = S("1-06-jingak", "主人公の呼び名", 13, 14, lambda w: [
    big("ジンガク ＝ <span style='color:#ffd36b'>よそ者</span>", 260, 320, 1400, size=110, L=0, o=1.0, se="plaque")])

S1_OATH = S("1-07-oath", "マラケスの誓い", 15, 16, lambda w: [
    box("「もし穢れが戻ってきたら<br>必ず追いかけて消し去る」", 160, 260, 1080, color=RED, size=54, sub="ずっと昔、前の魔獣が倒された時の約束", L=0, o=1.0, se="plaque"),
    face("act_2_asala", "アサラ", "頼れる味方", 1380, 220, h=340, color=SAND, L=1, o=w(1, "味方", -0.4))])

SLIDES = [S1_DOOR, S1_LAND, S1_PEOPLE, S1_SEKHEMA, S1_RIDE, S1_CAST, S1_JINGAK, S1_OATH]
