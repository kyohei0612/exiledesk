"""章 3 ジャドの諜報術 (script-ch3.md、12 行、12-22 易しい版)。言う事 = ジャドと、ぬすまれた危ない道具を四つ取り戻した。
ジンの結社 → アーティファクト ＝ 危ない道具 → 二十年前・裏切り → 四つのマップ → 危険は去った (クエスト完了) → ロアの話 → まとめ。マップ名と品の列は出さない。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, slides_of, stamp

S = slides_of("3")
JADO = "png/poe2_interlude_djinnordermember.png"


def jado(y: int = 220, h: int = 260, **kw) -> str:
    """左のジャドの顔 (x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 0.3)
    return face("", "ジャド", "", 160, y, w=300, h=h, file=JADO, color=GOLD, **kw)


CAST3 = [(JADO, "ジャド", "ジンの<br>結社の人", GOLD)]
S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "ジャドの諜報術", "なぞの結社の人", GOLD))

S3_WHO = S("3-01-who", "ジャド", 2, 2, lambda w: [*cast_strip(CAST3),
    jado(o=1.0),
    chip("ジンの結社 ＝ なぞの集まり", 500, 230, GOLD, size=42, L=0, o=max(1.2, w(0, "なぞの集まり", -0.3))),
    quote("お前は私を知らぬが、<br>私はお前のことを知っている", "ジャド", 500, 360, 1280, size=40, L=0, o=w(0, "お前は", -0.4))])

S3_ART = S("3-02-art", "ジャドの頼み", 3, 4, lambda w: [
    jado(),
    box("アーティファクト ＝ 危ない道具", 500, 220, 1280, color=GOLD, size=48, sub="昔ぬすまれた、とても危ない道具", L=0, o=w(0, "アーティファクト", -0.3),
        se="plaque"),
    quote("死という概念を排除する角笛", "ジャド", 500, 410, 1280, size=38, L=1, o=w(1, "死という", -0.4)),
    quote("このような品は封印しておかねば、世界が崩壊しかねない", "ジャド", 160, 610, 1600, size=38, L=1, o=w(1, "このような", -0.4))])

S3_PAST = S("3-03-past", "二十年前", 5, 6, lambda w: [
    jado(),
    chip("二十年前", 500, 230, GOLD, size=48, L=0, o=1.0, se="plaque"),
    quote("仲間の一人に裏切られたらしい", "ジャド", 500, 350, 1280, size=42, L=0, o=w(0, "仲間の", -0.4)),
    game("四つのマップをめぐって、道具を一つずつ見つける", 160, 620, 1600, size=40, L=1, o=w(1, "ゲームでは", -0.3), se="plaque")])

S3_DONE = S("3-04-done", "四つそろう", 7, 7, lambda w: [
    jado(),
    quote("今のところの危険は去った", "ジャド", 500, 240, 1280, size=46, L=0, o=w(0, "今のところ", -0.4)),
    chip("道具が四つそろう", 500, 470, GOLD, size=42, L=0, o=1.0),
    stamp("クエスト完了", 1100, 470, size=56, color=GREEN, L=0, o=w(0, "完了", 0.0))])

S3_ROA = S("3-05-roa", "ジャド自身", 8, 11, lambda w: [
    jado(),
    chip("ジャド自身は、どんな人？", 500, 230, PINK, size=42, L=0, o=1.0),
    chip("自分のことは、ほとんど話さない", 500, 340, GOLD, size=42, L=1, o=0.3),
    box("子どものころ、砂漠に捨てられて<br>ロアという獣に助けられた", 160, 620, 1000, color=GOLD, size=44, L=1, o=w(1, "子どものころ", -0.3)),
    box("「死んだよ」", 1240, 640, 520, color=RED, size=56, L=2, o=w(2, "ひとこと", 0.0), se="plaque")])

S3_SUM = S("3-06-sum", "", 12, 12, lambda w: [recap("ジャドと一緒に、ぬすまれた危ない道具を四つ取り戻し<br>危険は去った", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_WHO, S3_ART, S3_PAST, S3_DONE, S3_ROA, S3_SUM]
