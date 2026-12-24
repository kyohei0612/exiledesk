"""章 3 ジャドの諜報術 (script-ch3.md、7 行、12-24 短い 1 本)。言う事 = ジャドと、ぬすまれた危ない道具を四つ取り戻した。
ジンの結社 (肖像 ジャド) → 危ない道具を取り戻す → 四つ・危険は去った → ロアの話 → まとめ。
絵は 13b106d68 の story-endgame3 の slides_3.py の部品を使い回す。札の字は台詞の言葉だけ。"""

from kit import GOLD, PINK, RED, box, chdoor, chip, face, quote, recap, slides_of

S = slides_of("3")
JADO = "png/poe2_interlude_djinnordermember.png"


def jado(y: int = 220, h: int = 260, **kw) -> str:
    """左のジャドの顔 (x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 1.0)
    return face("", "ジャド", "", 160, y, w=300, h=h, file=JADO, color=GOLD, **kw)


S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "ジャドの諜報術", "なぞの集まりの人", GOLD))

S3_WHO = S("3-01-who", "ジンの結社", 2, 2, lambda w: [
    jado(),
    chip("なぞの集まりの人", 500, 230, GOLD, size=44, L=0, o=1.0),
    quote("お前は私を知らぬが、<br>私はお前のことを知っている", "ジャド", 500, 360, 1280, size=42, L=0, o=w(0, "お前は", -0.4))])

S3_ART = S("3-02-art", "危ない道具", 3, 3, lambda w: [
    jado(),
    box("昔ぬすまれた、とても危ない道具を取り戻す", 500, 220, 1300, color=GOLD, size=44, L=0, o=1.0, se="plaque"),
    quote("このような品は封印しておかねば、<br>世界が崩壊しかねない", "ジャド", 500, 430, 1300, size=42, L=0, o=w(0, "このような", -0.4))])

S3_DONE = S("3-03-done", "四つ取り戻す", 4, 4, lambda w: [
    jado(),
    chip("道具を四つ取り戻す", 500, 230, GOLD, size=44, L=0, o=1.0),
    quote("今のところの危険は去った", "ジャド", 500, 360, 1000, size=46, L=0, o=w(0, "今のところ", -0.4))])

S3_ROA = S("3-04-roa", "ロア", 5, 6, lambda w: [
    jado(),
    chip("自分のことを、ほとんど話さない", 500, 230, PINK, size=42, L=0, o=1.0),
    box("子どものころ、<br>ロアという獣に助けられた", 500, 360, 900, color=GOLD, size=46, L=0, o=w(0, "子どものころ", -0.3), se="plaque"),
    box("「死んだよ」", 1460, 380, 340, color=RED, size=56, L=0, o=w(0, "死んだよ", -0.3))])

S3_SUM = S("3-05-sum", "", 7, 7, lambda w: [recap("ぬすまれた危ない道具を<br>四つ取り戻した", L=0, o=0.3)])

SLIDES = [S3_DOOR, S3_WHO, S3_ART, S3_DONE, S3_ROA, S3_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。
# 章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"3-00-door": 0.3})
