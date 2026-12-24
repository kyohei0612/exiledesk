"""章 4 ヒルダの狩り (script-ch4.md、5 行、12-24 短い 1 本)。言う事 = ヒルダと、強くなった大きな獣を四匹狩りきった。
世界中を旅する狩人 → 偉大なる獣を四匹 → だんだん強くなる (極めて凶暴) → 立派なトロフィー・ハンター → まとめ。
部品と絵は別の筋のざっと版 (13b106d68 の story-endgame3/slides_4.py) の使い回し。"""

from kit import GOLD, GREEN, RED, box, cast_strip, chdoor, chip, face, quote, recap, slides_of

S = slides_of("4")
HILDA = "png/poe2_interlude_hilda.png"


def hilda(y: int = 220, h: int = 260, x: int = 160, w: int = 300, **kw) -> str:
    """ヒルダの顔 (既定は左 x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 1.0)  # 見出しの出る間 (o 1.0 まで) は出さない
    return face("", "ヒルダ", "", x, y, w=w, h=h, file=HILDA, color=GREEN, **kw)


CAST4 = [(HILDA, "ヒルダ", "獣を狩る<br>狩人", GREEN)]
S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "ヒルダの狩り", "獣を狩る狩人", GREEN))

# 下の y 694〜830 は頭の 3.2 秒に人物の並び (cast_strip) が出るので、札は y 640 より上に詰める
S4_WHO = S("4-01-who", "ヒルダ", 2, 2, lambda w: [*cast_strip(CAST4),
    hilda(),
    chip("世界中を旅して、大きな獣を狩る狩人", 500, 230, GOLD, size=40, L=0, o=1.0),
    box("偉大なる獣", 500, 340, 1000, color=GREEN, size=56, sub="特別に大きくて強い獣", L=0, o=w(0, "偉大なる獣", -0.3), se="plaque"),
    chip("頼み ＝ 四匹狩ること", 500, 560, GOLD, size=40, L=0, o=w(0, "四匹", -0.3))])

S4_HUNT = S("4-02-hunt", "狩るたびに", 3, 3, lambda w: [
    hilda(),
    chip("獣は、だんだん強くなっていく", 500, 230, RED, fg="#fff", size=42, L=0, o=1.0, se="plaque"),
    quote("次の最後の獣は極めて凶暴だ", "ヒルダ", 500, 360, 1280, size=46, L=0, o=w(0, "次の最後", -0.4))])

S4_DONE = S("4-03-done", "", 4, 4, lambda w: [
    hilda(),
    chip("四匹とも倒す", 500, 230, GREEN, size=42, L=0, o=0.3),
    quote("あんたはもう立派なトロフィー・ハンターだ！", "ヒルダ", 500, 360, 1280, size=46, L=0, o=0.3, se="plaque")])

S4_SUM = S("4-04-sum", "", 5, 5, lambda w: [recap("ヒルダと一緒に、強くなった大きな獣を<br>四匹とも狩りきった", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_WHO, S4_HUNT, S4_DONE, S4_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"4-00-door": 0.3})
