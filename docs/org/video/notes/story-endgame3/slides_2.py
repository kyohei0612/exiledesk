"""章 2 ドリヤニの秘密 (script-ch2.md、9 行、12-22 易しい版)。言う事 = ドリヤニは人に話さない秘密をかかえ、それを恐れて口を閉ざしている。
門は支援者の力 → 今は言うべきではない → 恐ろしい代償 ＝ 危ない何か (奴) → 知ることをも恐れている → まとめ。"""

from kit import cast_strip, PINK, RED, box, chdoor, chip, face, quote, recap, scene, slides_of, who_box

S = slides_of("2")
PURP = "#9a6ad0"
DORY = "act_4_doryani"


def dory(y: int = 220, h: int = 240, **kw) -> str:
    kw.setdefault("L", 0)
    kw.setdefault("o", 0.6)
    return face(DORY, "ドリヤニ", "", 160, y, w=300, h=h, color=PURP, **kw)


CAST2 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP)]
S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "ドリヤニの秘密", "人に話さない秘密", PURP))

S2_SECRET = S("2-01-secret", "人に話さない秘密", 2, 4, lambda w: [*cast_strip(CAST2),
    scene("atlasloadingscreen", dim=0.76),
    dory(o=1.0),
    box("人に話さない秘密", 500, 230, 900, color=PURP, size=52, L=0, o=w(0, "秘密", -0.3), se="plaque"),
    quote("あの装置は、特別な支援者によって成し得たものだ", "ドリヤニ", 500, 400, 1280, size=38, L=1, o=w(1, "あの装置", -0.4)),
    quote("今は言うべきではない", "ドリヤニ", 500, 600, 800, size=40, L=2, o=w(2, "今は", -0.4))])

S2_PRICE = S("2-02-price", "恐ろしい代償", 5, 7, lambda w: [
    scene("crumblingcity", dim=0.78),
    box("恐ろしい代償", 160, 220, 700, color=RED, size=60, sub="大災害を止めるために払った", L=0, o=1.0, se="plaque"),
    who_box("奴", "今もどこかにいる<br>危ない何か", 1000, 220, w=380, h=200, color=RED, L=1, o=w(1, "今もどこか", -0.3)),
    chip("こわい……", 160, 450, PINK, size=44, L=2, o=0.2),
    quote("奴に出会ったら、躊躇わずに完全に消せ", "ドリヤニ", 160, 630, 1600, size=42, L=1, o=w(1, "奴に出会", -0.4))])

S2_FEAR = S("2-03-fear", "ドリヤニの恐れ", 8, 8, lambda w: [
    scene("ziggarautencampment", dim=0.76),
    dory(),
    quote("生まれて初めて、私は知ることをも恐れている", "ドリヤニ", 500, 260, 1280, size=42, L=0, o=w(0, "生まれて", -0.4))])

S2_SUM = S("2-04-sum", "", 9, 9, lambda w: [recap("ドリヤニは、門づくりに力を貸した何者かと<br>災害を止めた代償をかかえ<br>それを恐れて、今も口を閉ざしている", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_SECRET, S2_PRICE, S2_FEAR, S2_SUM]
