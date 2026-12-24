"""章 7 リチュアル (script-ch7.md、8 行、12-24 エンドゲームのコンテンツを全部ざっと)。言う事 = 祭壇でトリビュートを集めてお告げと取り替え、霧の王とボダックと戦う。
輪の中の祭壇 (生き返る → トリビュート → 取り替え) → お告げ (アイコン) → 拠点 カイル・タルス (イーファ) → ボス 霧の王・ボダック → お話をひと言。
お告げはクラフトの物 (削減・偉大なる高貴な・左側の高貴な・右側の消去) を出す。動き「インベントリ内でアクティブ状態の時 / 次に使用する…」は
ジンのデータ currency-hover-ja.json で照らした (札には名前を出さない)。横長のボダックは fit="center/contain"。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, scene, slides_of
from anim_kit import ic

S = slides_of("7")
PURP = "#9a6ad0"
AOIFE = "png/poe2_act_1_aoife.png"
KING = "video-endgame/bosses/eg_KingInTheMists.jpg"  # 縦長 624x900
BODACH = "video-endgame/bosses/eg_Bodach.jpg"  # 横長 709x527
OMENS = ["OmenofWhittling", "OmenofGreaterExaltation", "OmenofSinistralExaltation", "OmenofDextralAnnulment"]

S7_DOOR = S("7-00-door", "", 1, 1, lambda w: chdoor("7", "リチュアル", "Ritual", GREEN))

S7_ALTAR = S("7-01-altar", "リチュアル", 2, 3, lambda w: [
    scene("ritualhub", dim=0.76),
    box("輪の中の祭壇", 160, 230, 520, color=GREEN, size=52, L=0, o=1.0, se="plaque"),
    chip("倒した敵が生き返る", 760, 250, RED, fg="#fff", size=46, L=0, o=max(1.0, w(0, "生き返る", -0.4))),
    chip("もう一度倒すと", 760, 380, GOLD, size=46, L=0, o=w(0, "もう一度", -0.3)),
    chip("トリビュート", 1260, 380, GREEN, size=46, L=0, o=w(0, "トリビュート", -0.3)),
    chip("ためたトリビュート", 160, 620, GREEN, size=46, L=1, o=w(1, "ためた", -0.3)),
    arrow(680, 600, L=1, o=w(1, "品と", -0.5)),
    chip("品と取り替えられる", 840, 620, GOLD, size=46, L=1, o=w(1, "品と", -0.3))])

S7_OMEN = S("7-02-omen", "お告げ", 4, 4, lambda w: [
    scene("ritualhub", dim=0.8),
    *[ic(k, 170, 200 + i * 220, 220, L=0, o=1.0 + i * 0.1) for i, k in enumerate(OMENS)],
    chip("持っているだけで効く", 160, 470, GREEN, size=46, L=0, o=max(1.0, w(0, "持っている", -0.3)), se="plaque"),
    chip("クラフトのカレンシーの動きを変える物もある", 160, 600, GOLD, size=46, L=0, o=w(0, "クラフト", -0.3))])

S7_CAER = S("7-03-caer", "拠点は「カイル・タルス」", 5, 5, lambda w: [
    scene("ritualhub", dim=0.8),
    face("", "迷う霊イーファ", "", 160, 220, w=420, h=360, file=AOIFE, color=GREEN, L=0, o=1.0, se="plaque"),
    box("カイル・タルス", 680, 240, 600, color=GOLD, size=60, sub="拠点", L=0, o=1.0),
    chip("イーファの頼みで進む", 680, 520, GREEN, size=44, L=0, o=max(1.0, w(0, "頼みで", -0.3)))])

S7_BOSS = S("7-04-boss", "ボス 霧の王・ボダック", 6, 7, lambda w: [
    scene("ritualhub", dim=0.82),
    chip("トリビュートをためて", 160, 230, GREEN, size=42, L=1, o=w(1, "トリビュートを", -0.3)),
    chip("ボスはだれなのだ？", 160, 450, BLUE, fg="#fff", size=42, L=0, o=0.1),  # ブラック 12-24 の 2: 1 行目の問いに札
    chip("王への謁見", 160, 340, GOLD, size=42, L=1, o=w(1, "王への", -0.3)),
    face("", "霧の王", "", 700, 220, w=360, h=480, file=KING, color=PURP, fit="center/contain", L=1, o=w(1, "霧の王", -0.3), se="plaque"),
    chip("人形を完成させて", 160, 560, PINK, size=42, L=1, o=w(1, "人形を", -0.3)),
    face("", "ボダック", "最後に", 1110, 220, w=700, h=430, file=BODACH, color=RED, fit="center/contain", L=1, o=w(1, "ボダック", -0.3), se="plaque")])

S7_STORY = S("7-05-story", "お話をひと言", 8, 8, lambda w: [
    scene("ritualhub", dim=0.82),
    face("", "イーファ", "", 160, 220, w=380, h=360, file=AOIFE, color=GREEN, L=0, o=1.0, se="plaque"),
    face("", "霧の王", "", 1400, 220, w=320, h=360, file=KING, color=PURP, fit="center/contain", L=0, o=max(1.0, w(0, "霧の王", -0.3))),
    chip("霧の王にうばわれた物を", 640, 260, PURP, fg="#fff", size=44, L=0, o=max(1.0, w(0, "うばわれた", -0.3))),
    chip("取り戻して", 640, 380, GOLD, size=44, L=0, o=w(0, "取り戻して", -0.3)),
    chip("最後に安らぎを得る", 640, 560, GREEN, size=48, L=0, o=w(0, "安らぎ", -0.3))])

SLIDES = [S7_DOOR, S7_ALTAR, S7_OMEN, S7_CAER, S7_BOSS, S7_STORY]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"7-00-door": 0.3})
