"""章 1 ドリヤニの浄化 (script-ch1.md、6 行、12-24 短い 1 本)。言う事 = ドリヤニと穢れの源を倒して回り、世界を落ち着かせた。
穢れ (肖像 ドリヤニ) → 源を見つける・源は生き物 → 元にもどる → 人類の存続 → まとめ。
絵は 13b106d68 の story-endgame3 の slides_1.py の部品を使い回す。札の字は台詞の言葉だけ。"""

from kit import GOLD, GREEN, RED, box, chdoor, chip, face, quote, recap, scene, slides_of

S = slides_of("1")
PURP = "#9a6ad0"
DORY = "act_4_doryani"


def dory(y: int = 220, h: int = 240, **kw) -> str:
    """左のドリヤニの顔 (x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 1.0)
    return face(DORY, "ドリヤニ", "", 160, y, w=300, h=h, color=PURP, **kw)


S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "ドリヤニの浄化", "穢れを浄める", PURP))

S1_KEGARE = S("1-01-kegare", "穢れ", 2, 3, lambda w: [
    scene("crumblingcity", dim=0.72),
    dory(),
    box("穢れ", 500, 220, 1300, color=PURP, size=64, sub="大災害のあとに残った、土地をむしばむ物", L=0, o=1.0, se="plaque"),
    quote("穢れの源を見つけるのだ", "ドリヤニ", 500, 450, 1300, size=44, L=1, o=w(1, "穢れの源", -0.4)),
    chip("その源は、なんと生き物", 500, 680, RED, fg="#fff", size=44, L=1, o=w(1, "その源", -0.3))])

S1_CLEAN = S("1-02-clean", "元にもどる", 4, 4, lambda w: [
    scene("crumblingcity", dim=0.76),
    dory(),
    chip("源を倒すと、ドリヤニが残りを浄める", 500, 240, GOLD, size=42, L=0, o=1.0),
    box("土地は元にもどる", 500, 400, 1000, color=GREEN, size=60, L=0, o=1.0, se="plaque")])

S1_SAFE = S("1-03-safe", "人類の存続", 5, 5, lambda w: [
    scene("ziggarautencampment", dim=0.72),
    dory(),
    chip("これをくり返して", 500, 230, GOLD, size=42, L=0, o=1.0),
    quote("ついに状況が安定した。<br>これで人類の存続は保証された", "ドリヤニ", 500, 350, 1280, size=44, L=0, o=w(0, "ついに", -0.4))])

S1_SUM = S("1-04-sum", "", 6, 6, lambda w: [recap("主人公はドリヤニと穢れの源を倒して回り<br>世界を落ち着かせた", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_KEGARE, S1_CLEAN, S1_SAFE, S1_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。
# 章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"1-00-door": 0.3})
