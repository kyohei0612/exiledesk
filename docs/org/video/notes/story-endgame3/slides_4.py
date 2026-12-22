"""章 4 ヒルダの狩り (script-ch4.md、9 行、12-22 易しい版)。言う事 = ヒルダと、強くなった大きな獣を四匹狩りきった。
世界中を旅する狩人 → 偉大なる獣 ＝ 特別に大きくて強い獣 → だんだん強くなる → トロフィー・ハンター (クエスト完了) → 精霊様は出鱈目 → まとめ。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, row, slides_of, stamp

S = slides_of("4")
HILDA = "png/poe2_interlude_hilda.png"


def hilda(y: int = 220, h: int = 260, x: int = 160, w: int = 300, **kw) -> str:
    """ヒルダの顔 (既定は左 x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 0.3)
    return face("", "ヒルダ", "", x, y, w=w, h=h, file=HILDA, color=GREEN, **kw)


CAST4 = [(HILDA, "ヒルダ", "獣を狩る<br>狩人", GREEN)]
S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "ヒルダの狩り", "獣を狩る狩人", GREEN))

S4_WHO = S("4-01-who", "ヒルダ", 2, 3, lambda w: [*cast_strip(CAST4),
    hilda(o=1.0),
    quote("色んな獣を狩るために世界中を旅してるんだ", "ヒルダ", 500, 220, 1280, size=38, L=0, o=w(0, "色んな", -0.4)),
    box("偉大なる獣", 500, 430, 1000, color=GREEN, size=56, sub="特別に大きくて強い獣", L=1, o=w(1, "偉大なる獣", -0.3), se="plaque"),
    chip("頼み ＝ 四匹を狩ること", 160, 700, GOLD, size=40, L=1, o=w(1, "四匹", -0.3))])

S4_HUNT = S("4-02-hunt", "狩るたびに", 4, 5, lambda w: [
    row("一匹目", "「どうやらこの獣、あたしが<br>以前見た時よりも強くなっているように見える」", 220, GOLD, x=160, w=1600, L=0, o=w(0, "どうやら", -0.4)),
    row("三匹目", "「次の最後の獣は極めて凶暴だ」", 400, RED, x=160, w=1600, L=1, o=w(1, "次の最後", -0.4)),
    chip("獣は、だんだん強くなっていく", 500, 530, RED, fg="#fff", size=40, L=1, o=w(1, "だんだん", -0.3), se="plaque"),
    hilda(600, 100, w=260, L=0, o=0.6, fx="fade")])

S4_DONE = S("4-03-done", "四匹とも", 6, 6, lambda w: [
    hilda(),
    quote("あんたはもう立派なトロフィー・ハンターだ！", "ヒルダ", 500, 240, 1280, size=42, L=0, o=w(0, "あんたは", -0.4)),
    chip("四匹とも倒す", 500, 470, GREEN, size=42, L=0, o=1.0),
    stamp("クエスト完了", 1100, 470, size=56, color=GREEN, L=0, o=w(0, "完了", 0.0))])

S4_SPIRIT = S("4-04-spirit", "精霊様", 7, 8, lambda w: [
    hilda(),
    chip("ヒルダは、精霊様を信じてる？", 500, 230, PINK, size=42, L=0, o=1.0),
    stamp("ぜんぜん", 1420, 225, size=50, L=1, o=0.0),
    quote("あたしに言わせりゃ『精霊様』なんて出鱈目さ", "ヒルダ", 500, 350, 1280, size=38, L=1, o=w(1, "あたしに", -0.4)),
    chip("自分の腕だけを信じる人", 500, 570, GOLD, size=42, L=1, o=w(1, "自分の腕", -0.3))])

S4_SUM = S("4-05-sum", "", 9, 9, lambda w: [recap("ヒルダと一緒に、強くなった大きな獣を<br>四匹とも狩りきった", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_WHO, S4_HUNT, S4_DONE, S4_SPIRIT, S4_SUM]
