"""章 2 ドリヤニの秘密 (script-ch2.md、6 行、12-24 短い 1 本)。言う事 = ドリヤニは人に話さない秘密をかかえ、それを恐れて口を閉ざしている。
門は特別な支援者の力 → 今は言うべきではない → 恐ろしい代償・奴 → 奴はだれ (コメントで) → まとめ。
絵は 13b106d68 の story-endgame3 の slides_2.py の部品を使い回す。札の字は台詞の言葉だけ。"""

from kit import GOLD, GREEN, RED, box, chdoor, chip, face, quote, recap, scene, slides_of, who_box

S = slides_of("2")
PURP = "#9a6ad0"
DORY = "act_4_doryani"


def dory(y: int = 220, h: int = 240, **kw) -> str:
    """左のドリヤニの顔 (x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 1.0)
    return face(DORY, "ドリヤニ", "", 160, y, w=300, h=h, color=PURP, **kw)


S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "ドリヤニの秘密", "口を閉ざしている", PURP))

S2_SECRET = S("2-01-secret", "特別な支援者", 2, 3, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    dory(),
    chip("あの門はドリヤニ一人で作れた物じゃなかった", 500, 230, GOLD, size=40, L=0, o=1.0),
    quote("あの装置は、<br>特別な支援者によって成し得たものだ", "ドリヤニ", 500, 350, 1300, size=42, L=0, o=w(0, "あの装置", -0.4),
          se="plaque"),
    quote("今は言うべきではない", "ドリヤニ", 500, 620, 900, size=44, L=1, o=w(1, "今は", -0.4))])

S2_PRICE = S("2-02-price", "恐ろしい代償", 4, 4, lambda w: [
    scene("crumblingcity", dim=0.78),
    quote("恐ろしい代償を払った", "ドリヤニ", 160, 220, 900, size=48, L=0, o=1.0, se="plaque"),
    chip("大災害を止めるために", 1120, 260, GOLD, size=42, L=0, o=1.0),
    quote("奴に出会ったら、躊躇わずに完全に消せ", "ドリヤニ", 160, 500, 1600, size=44, L=0, o=w(0, "奴に出会", -0.4))])

S2_WHO = S("2-03-who", "「奴」がだれなのか", 5, 5, lambda w: [
    scene("ziggarautencampment", dim=0.76),
    who_box("奴", "", 160, 220, w=360, h=300, color=RED, L=0, o=1.0),
    box("ゲームの文でもはっきりしない", 600, 240, 1100, color=RED, size=48, L=0, o=1.0),
    box("わかる人は、コメントで教えてね", 600, 470, 1100, color=GREEN, size=48, L=0, o=w(0, "わかる人", -0.3), se="plaque")])

S2_SUM = S("2-04-sum", "", 6, 6, lambda w: [recap("ドリヤニは、門づくりに力を貸した何者かと<br>災害を止めた代償をかかえて<br>今も口を閉ざしている", L=0, o=0.3)])

SLIDES = [S2_DOOR, S2_SECRET, S2_PRICE, S2_WHO, S2_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。
# 章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"2-00-door": 0.3})
