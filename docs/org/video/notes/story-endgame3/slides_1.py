"""章 1 ドリヤニの科学 (script-ch1.md、9 行、12-22 易しい版)。言う事 = ドリヤニと穢れの源を倒して、世界を落ち着かせた。
穢れ → 源を見つける → コラプトネクサスの奥のボス ＝ 生き物 → 浄めて元通り → 3 回の後の大きな力の主 (名前は出さない) → クエスト完了 → 人類の存続 → まとめ。"""

from kit import cast_strip, GOLD, GREEN, RED, box, chdoor, chip, face, game, quote, recap, scene, slides_of, stamp

S = slides_of("1")
PURP = "#9a6ad0"
DORY = "act_4_doryani"


def dory(y: int = 220, h: int = 240, **kw) -> str:
    """左のドリヤニの顔 (x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 0.6)
    return face(DORY, "ドリヤニ", "", 160, y, w=300, h=h, color=PURP, **kw)


CAST1 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP)]
S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "ドリヤニの科学", "穢れを浄める", PURP))

S1_KEGARE = S("1-01-kegare", "穢れ", 2, 3, lambda w: [*cast_strip(CAST1),
    scene("crumblingcity", dim=0.72),
    box("穢れ", 160, 220, 1100, color=PURP, size=64, sub="大災害のあとに残った、土地をむしばむ物", L=0, o=1.0, se="plaque"),
    dory(470, 160, L=1, o=0.2),
    quote("穢れの源を見つけるのだ", "ドリヤニ", 500, 480, 1000, size=46, L=1, o=w(1, "穢れの源", -0.4))])

S1_NEXUS = S("1-02-nexus", "穢れの源", 4, 5, lambda w: [
    scene("gatesbeast", dim=0.76),
    game("穢れのこいマップ「コラプトネクサス」へ行って、奥のボスを倒す", 160, 220, 1600, size=40, L=0, o=1.0, se="plaque"),
    box("穢れの源 ＝ 生き物", 160, 450, 800, color=RED, size=52, L=1, o=w(1, "なんと生き物", -0.3), se="plaque"),
    quote("穢れの源が生き物だった？", "ドリヤニ", 1000, 440, 780, size=40, L=1, o=w(1, "穢れの源が", -0.4))])

S1_CLEAN = S("1-03-clean", "元通りに", 6, 6, lambda w: [
    scene("crumblingcity", dim=0.76),
    dory(),
    chip("源を倒すと、ドリヤニが残りを浄める", 500, 230, GREEN, size=42, L=0, o=1.0),
    quote("よくやった。あの地域は浄化され、<br>大地は元通りになる", "ドリヤニ", 500, 350, 1280, size=40, L=0, o=w(0, "よくやった", -0.4))])

S1_LAST = S("1-04-last", "三回のあとに", 7, 7, lambda w: [
    scene("divinity", dim=0.74),
    game("コラプトネクサスの源を倒す × 3 回", 160, 220, 1000, size=40, L=0, o=1.0, se="plaque"),
    box("最後に出てくる<br>穢れとはちがう大きな力の主", 160, 420, 900, color=RED, size=48, L=0, o=w(0, "最後に", -0.3)),
    stamp("クエスト完了", 1200, 480, size=56, color=GREEN, L=0, o=w(0, "完了", 0.0))])

S1_SAFE = S("1-05-safe", "人類の存続", 8, 8, lambda w: [
    scene("ziggarautencampment", dim=0.72),
    dory(),
    quote("ついに状況が安定した。これで人類の存続は保証された", "ドリヤニ", 500, 220, 1280, size=42, L=0, o=w(0, "ついに", -0.4)),
    stamp("ひとまず安心", 1300, 560, size=56, color=GREEN, L=0, o=w(0, "保証", 0.2))])

S1_SUM = S("1-06-sum", "", 9, 9, lambda w: [recap("主人公はドリヤニと穢れの源を倒して回り<br>世界を落ち着かせた", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_KEGARE, S1_NEXUS, S1_CLEAN, S1_LAST, S1_SAFE, S1_SUM]
