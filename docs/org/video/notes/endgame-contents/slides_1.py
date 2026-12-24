"""章 1 先人の塔と石板 (script-ch1.md、7 行、12-24 エンドゲームのコンテンツ全部ざっと)。言う事 = 塔を済ませると地図が広く見え、石板でマップに仕組みを足せる。
扉 → 先人の塔 (ビーコンで地図が広く見える) → 石板 (仕組みを足す) → 石板の名前 (アビス・ブリーチ・デリリウム) → 最初の塔のボス カラッシュとドリヤニ。
石板のアイコンはリポに無いので札だけ。カラッシュは絵が無いので影絵の札 (who_box)。背景は塔 = shapermaps。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, scene, slides_of, who_box

S = slides_of("1")
PURP, FLAME, MIST = "#9a6ad0", "#ff9a4a", "#a8b8d8"
DORY = "act_4_doryani"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "先人の塔と石板", "周りの地図が広く見える", BLUE))

S1_TOWER = S("1-01-tower", "先人の塔", 2, 3, lambda w: [
    scene("shapermaps", dim=0.62),
    box("先人の塔", 160, 220, 760, color=BLUE, size=60, sub="大昔の人たち「先人」が残した塔", L=0, o=1.0, se="plaque"),
    chip("塔のマップでボスを倒す", 160, 520, RED, fg="#fff", size=42, L=1, o=w(1, "塔のマップ", -0.3)),
    arrow(760, 500, L=1, o=w(1, "最後に", -0.5)),
    chip("「先人のビーコン」を起動", 900, 520, GOLD, size=42, L=1, o=w(1, "先人のビーコン", -0.3)),
    box("周りの地図が広く見える", 900, 660, 860, color=GREEN, size=48, L=1, o=w(1, "周りの地図", -0.3))])

S1_TABLET = S("1-02-tablet", "石板", 4, 5, lambda w: [
    scene("shapermaps", dim=0.74),
    box("石板", 160, 220, 520, color=GOLD, size=72, sub="塔を済ませると手に入る", L=0, o=1.0, se="plaque"),
    chip("マップデバイスで使う", 760, 240, BLUE, fg="#fff", size=42, L=0, o=w(0, "マップデバイス", -0.3)),
    chip("周りのマップに仕組みを足せる", 760, 370, GREEN, size=42, L=0, o=w(0, "仕組みを", -0.3)),
    chip("仕組みって、何なのだ？", 160, 560, PINK, size=44, L=1, o=0.2)])

KINDS = [("アビス", GREEN), ("ブリーチ", FLAME), ("デリリウム", MIST)]
S1_KINDS = S("1-03-kinds", "それぞれの名前の物", 6, 6, lambda w: [
    scene("shapermaps", dim=0.76),
    *[chip(k, 160 + i * 420, 260, c, size=52, L=0, o=max(1.0, w(0, k, -0.3))) for i, (k, c) in enumerate(KINDS)],
    box("石板は、それぞれの名前の物がある", 160, 440, 1400, color=GOLD, size=52, L=0, o=w(0, "石板は", -0.3), se="plaque")])

S1_BOSS = S("1-04-karash", "最初の塔のボス", 7, 7, lambda w: [
    scene("shapermaps", dim=0.76),
    who_box("砂丘の住人、カラッシュ", "最初の塔のボス", 160, 220, w=480, h=360, color=RED, L=0, o=1.0, se="plaque"),
    face(DORY, "ドリヤニ", "塔の力を調べる", 760, 220, w=360, h=360, color=PURP, L=0, o=w(0, "ドリヤニ", -0.3)),
    chip("ここから、お話が始まる", 1180, 300, GOLD, size=40, L=0, o=w(0, "お話が始まる", -0.3))])

SLIDES = [S1_DOOR, S1_TOWER, S1_TABLET, S1_KINDS, S1_BOSS]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"1-00-door": 0.3})
