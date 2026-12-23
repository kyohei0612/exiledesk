"""章 1 ドリヤニの科学 (script-ch1.md、28 行、12-23 約 12 分にふくらませ)。言う事 = 主人公はドリヤニと組んで穢れの源を倒して回り、世界を落ち着かせた。
穢れ (クエスト「ドリヤニの科学」) → うすい所から・足場 (ゲームでは アトラスを広げる) → こい所 = コラプトネクサス (クエストの文) → 源 ＝ 奥のボス (生き物・変異)
→ 二人の分担 (『武器』の部品は静かな穢れだけ) → 元通り・動かない結晶 → 結晶の力で装置を改造 (アトラスパッシブ、と読める)
→ 3 回・検体 → 3 つ目は穢れではない膨大な力 → その主を倒してクエスト完了 (名前は出さない) → 人類の存続 → まとめ。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, scene, slides_of, stamp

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

S1_KEGARE = S("1-01-kegare", "穢れを浄める", 2, 3, lambda w: [*cast_strip(CAST1),
    scene("crumblingcity", dim=0.72),
    box("穢れ", 160, 220, 1000, color=PURP, size=64, L=0, o=1.0, se="plaque"),
    chip("浄める ＝ きれいにすること", 1200, 250, GOLD, size=40, L=0, o=max(1.0, w(0, "つまり", -0.3))),
    game("クエスト「ドリヤニの科学」", 160, 400, 900, size=44, L=0, o=w(0, "クエストの名前", -0.3)),
    chip("大災害のあとに残った、土地をむしばむ毒のような物", 160, 600, RED, fg="#fff", size=40, L=1, o=w(1, "大災害", -0.3))])

S1_START = S("1-02-start", "まずは うすい所から", 4, 5, lambda w: [
    scene("crumblingcity", dim=0.76),
    chip("どうやって浄める？", 160, 220, PINK, size=44, L=0, o=1.0),
    dory(340, 260, L=1, o=0.2),
    quote("穢れの少ない地域から始めるのだ", "ドリヤニ", 520, 380, 1200, size=48, L=1, o=w(1, "穢れの少ない", -0.4)),
    chip("まずは 穢れのうすい所から", 520, 620, GREEN, size=44, L=1, o=0.2)])

S1_FOOT = S("1-03-foot", "足場を築く", 6, 7, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    quote("必要な範囲を浄化し、外部に足場を築くのだ", "ドリヤニ", 160, 220, 1300, size=46, L=0, o=1.0, se="plaque"),
    chip("足場 ＝ 安全に動ける場所", 160, 440, GOLD, size=44, L=0, o=w(0, "足場は", -0.3)),
    game("ふつうのマップを回って、アトラス (マップの並んだ地図) の上で<br>行ける所を広げていく", 160, 570, 1500, size=40, L=1, o=0.2)])

S1_NEXUS = S("1-04-nexus", "穢れの源をさがす", 8, 10, lambda w: [
    scene("gatesbeast", dim=0.76),
    box("穢れのとてもこい所", 160, 220, 760, color=RED, size=52, L=0, o=1.0, se="plaque"),
    quote("穢れの源を見つけるのだ", "ドリヤニ", 980, 220, 880, size=44, L=0, o=w(0, "穢れの源", -0.4)),
    game("穢れのこいマップ「コラプトネクサス」へ行く", 160, 430, 1100, size=40, quote="コラプトネクサスに移動しろ", L=1, o=0.2),
    chip("コラプト ＝ 穢れ", 1300, 470, PURP, fg="#fff", size=44, L=1, o=w(1, "コラプトは", -0.3)),
    game("", 160, 670, 1100, size=40, quote="蔓延するコラプトの発生源を探せ", head="クエストの文", L=2, o=0.2),
    chip("蔓延 ＝ 広がっていること", 1300, 700, GOLD, size=40, L=2, o=w(2, "蔓延は", -0.3))])

S1_LIVE = S("1-05-live", "源は生き物", 11, 13, lambda w: [
    scene("gatesbeast", dim=0.78),
    chip("源って、何？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("穢れの源 ＝ マップの奥のボス", 160, 330, 1000, color=RED, size=48, L=1, o=w(1, "マップ", -0.3), se="plaque"),
    quote("穢れの源が生き物だった？", "ドリヤニ", 1200, 300, 680, size=40, L=1, o=w(1, "穢れの源が", -0.4)),
    quote("我々の遭遇した他の生き物よりも<br>遥かに変異が進んでいるようだ", "ドリヤニ", 160, 470, 1000, size=42, L=2, o=w(2, "我々", -0.4)),
    chip("変異 ＝ 体が変わってしまうこと", 160, 720, GOLD, size=40, L=2, o=w(2, "変異は", -0.3))])

S1_REST = S("1-06-rest", "残りはドリヤニが", 14, 15, lambda w: [
    scene("ziggarautencampment", dim=0.76),
    chip("主人公が倒せば、おしまい？", 160, 220, PINK, size=44, L=0, o=1.0),
    dory(340, 260, L=1, o=0.2),
    chip("倒すだけじゃ終わらない", 520, 380, RED, fg="#fff", size=44, L=1, o=0.2),
    quote("残ったものは私が浄化しよう", "ドリヤニ", 520, 500, 1000, size=48, L=1, o=w(1, "残った", -0.4))])

S1_SHARE = S("1-07-share", "二人の分担", 16, 18, lambda w: [
    scene("crumblingcity", dim=0.76),
    box("『武器』の部品が 一つだけ", 160, 220, 1000, color=GOLD, size=52, sub="大昔の人が残した物。暴れる穢れは消せない", L=0, o=1.0, se="plaque"),
    quote("だから危険な地域では先にお前が<br>活動状態の源を破壊しなければならないのだ", "ドリヤニ", 160, 440, 1300, size=40, L=1, o=0.2),
    chip("暴れる源 → 主人公が倒す", 160, 730, RED, fg="#fff", size=42, L=2, o=w(2, "暴れる", -0.3)),
    chip("静かな残り → ドリヤニが浄める", 800, 730, GREEN, size=42, L=2, o=w(2, "静か", -0.3))])

S1_CLEAN = S("1-08-clean", "元通りに", 19, 20, lambda w: [
    scene("crumblingcity", dim=0.72),
    chip("源を倒すと、土地は元にもどる", 160, 220, GREEN, size=44, L=0, o=1.0),
    quote("よくやった。あの地域は浄化され、<br>大地は元通りになる", "ドリヤニ", 160, 330, 1100, size=42, L=0, o=w(0, "よくやった", -0.4)),
    box("浄めた穢れ ＝ 動かない結晶", 160, 610, 900, color=PURP, size=44, L=1, o=0.2),
    quote("穢れは根本的には<br>エネルギーの一種なのだ", "ドリヤニ", 1140, 580, 700, size=40, L=1, o=w(1, "穢れは根本", -0.4))])

S1_POWER = S("1-09-power", "結晶の力", 21, 22, lambda w: [
    scene("atlasloadingscreen", dim=0.74),
    box("結晶 ＝ 害のない力", 160, 220, 900, color=GREEN, size=52, sub="エネルギー ＝ 物を動かす力", L=0, o=1.0, se="plaque"),
    chip("ドリヤニがその力で 門の装置を改造", 1100, 260, GOLD, size=40, L=0, o=w(0, "門の装置", -0.3)),
    game("アトラスパッシブ ＝ マップを強くする強化が振れるようになる (と読める)", 160, 480, 1600, size=40, L=1, o=0.2)])

S1_THREE = S("1-10-three", "三回のあとに", 23, 25, lambda w: [
    scene("divinity", dim=0.74),
    game("コラプトネクサスへ行って源を倒す × 3 回", 160, 220, 1100, size=40, L=0, o=1.0, se="plaque"),
    quote("検体が増えるほど、研究は進む", "ドリヤニ", 160, 370, 900, size=40, L=1, o=w(1, "検体が", -0.4)),
    chip("検体 ＝ 調べるための見本", 1120, 400, GOLD, size=40, L=1, o=w(1, "検体は", -0.3)),
    quote("この位置からのエネルギーは……<br>膨大だ。だが穢れではない", "ドリヤニ", 160, 560, 1100, size=40, L=2, o=w(2, "この位置", -0.4)),
    chip("膨大 ＝ とても大きい", 1320, 620, RED, fg="#fff", size=40, L=2, o=w(2, "膨大", 0.0))])

S1_LAST = S("1-11-last", "クエスト完了", 26, 27, lambda w: [
    scene("divinity", dim=0.76),
    box("とても大きな、穢れとはちがう力の主", 160, 220, 1100, color=RED, size=48, L=0, o=1.0, se="plaque"),
    game("その力の主のもとへ行って倒す", 160, 380, 1500, size=40, quote="ドリヤニを手助けし、コラプトの発生源を突き止め浄化した",
         L=0, o=w(0, "それも倒して", -0.3)),
    stamp("クエスト完了", 1340, 230, size=56, color=GREEN, L=0, o=w(0, "完了", 0.0)),
    quote("ついに状況が安定した。これで人類の存続は保証された", "ドリヤニ", 160, 610, 1220, size=38, L=1, o=w(1, "ついに", -0.4)),
    stamp("ひとまず安心", 1430, 640, size=56, color=GREEN, L=1, o=w(1, "保証", 0.2))])

S1_SUM = S("1-12-sum", "", 28, 28, lambda w: [recap("主人公はドリヤニと組んで穢れの源を倒して回り<br>世界を落ち着かせた", L=0, o=0.6)])

SLIDES = [S1_DOOR, S1_KEGARE, S1_START, S1_FOOT, S1_NEXUS, S1_LIVE, S1_REST, S1_SHARE, S1_CLEAN, S1_POWER, S1_THREE, S1_LAST, S1_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {"1-00-door": None})
