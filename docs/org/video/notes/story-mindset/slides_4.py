"""章 4 詰まった時は (script-ch4.md、13 行)。オーナーの「引退要素」は「準備の時間」に言い換え (12-10 OK)。"""

from kit import GOLD, GREEN, RED, big, box, chdoor, chip, slides_of

S = slides_of("4")
GREY = "#8a7a66"

# --- 1 行: 章の扉 ---
S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "詰まった時は", "準備の時間にしよう", "#3a5f8a"))

# --- 2〜4 行: 腕のせいじゃない ---
S4_NOTYOU = S("4-01-notyou", "腕のせいじゃない", 2, 4, lambda w: [
    box("ボスに何回も負けた…", 460, 260, 1000, color=GREY, size=48, L=0, o=0.3, out_L=1),
    box("詰まった時の心のダメージは大きい", 360, 260, 1200, color=GREY, size=48, L=1, o=w(1, "心のダメージ", -0.2)),
    big("まだ<span style='color:#ffd36b'>揃っていない</span>だけ", 260, 430, 1400, size=88, L=1, o=w(1, "揃っていない", -0.3), fx="up", se="plaque"),
    chip("装備", 470, 640, GOLD, size=52, L=2, o=w(2, "装備", -0.1)),
    chip("スキル", 760, 640, GOLD, size=52, L=2, o=w(2, "スキル", -0.1)),
    chip("サポートジェム", 1100, 640, GOLD, size=52, L=2, o=w(2, "サポートジェム", -0.1))])

# --- 5〜10 行: 詰まったら準備の時間 ---
S4_PREP = S("4-02-prep", "詰まったら、準備の時間", 5, 10, lambda w: [
    chip("一度ボスから離れる", 700, 250, GREEN, size=46, L=0, o=w(0, "一度", -0.2)),
    box("① 雑魚を狩って、ジェムとゴールドを集める", 310, 370, 1300, color=GOLD, size=46, L=1, o=w(1, "1 つ目", -0.1), fx="fade"),
    box("② 参考の動画・サイトを見直す", 310, 510, 1300, color=GOLD, size=46, L=2, o=w(2, "2 つ目", -0.1), fx="fade"),
    box("③ ストーリーのネタバレは、お好みで", 310, 650, 1300, color=GOLD, size=46, L=4, o=w(4, "お好み", -0.3), fx="fade")])

# --- 11〜13 行: 気軽な手ごたえで ---
S4_EASY = S("4-03-easy", "", 11, 13, lambda w: [
    box("右も左も分からないまま無理をすると… ストーリーだけで燃え尽きる", 310, 250, 1300, color=RED, size=44, L=0, o=0.3),
    box("参考を真似して<span style='color:#ffd36b'>気軽な手ごたえ</span>で、<br>この世界の雰囲気を楽しむ", 310, 440, 1300, color=GOLD, size=64,
        L=0, o=w(0, "参考を真似", -0.2), fx="zoom", se="plaque")])

SLIDES = [S4_DOOR, S4_NOTYOU, S4_PREP, S4_EASY]
