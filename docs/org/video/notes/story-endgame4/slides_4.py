"""章 4 エクスペディション — キングスマーチの廃墟 (script-ch4.md、28 行)。言う事は 1 つ: カルグール人の仲間と宝の炎トリスケリオンを
取り戻して鍛え直し、隕石から生まれた異形を倒した。
大災害でこわれた港町 (本筋とのつながり) → カルグール人の頼み = 昔の遠征隊の宝トリスケリオン・フレイム → オルロス (ダニグの先祖・禁断の魔石・ガラス・炎を盗んで消えた) →
ゲームでは (マコルのログブックで頭たちの日誌をたどる) → 隕石と結界・炎は脅威を追い払う → ボス オルロス (炎は砕ける) → 鍛え直し (エゾミアとカルグール) →
ゲームでは (クレーター) → ボス 異形 (ヴェリシウムと穢れ・隕石が落ちた瞬間に存在し始めた) → クエスト完了「カルグールのために！」→ まとめ。
キーのボスはオルロスと異形の 2 体。ほかの頭たち (倒すだけのボス) の名は出さない (ウートレドは隕石を呼んだ人として 1 回だけ)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, cast_strip, chdoor, chip, face, game, quote, recap, row, scene, slides_of, stamp

S = slides_of("4")
DANNIG = "png/poe2_act_4_act4dannig.png"
FARROW = "png/poe2_league_farrow.png"
ROG = "png/poe2_act_4_act4rog.png"
MAKORU = "png/poe2_act_4_makoru.png"
OLROTH = "video-endgame/bosses/eg_Olroth.jpg"  # 縦長 633x900
ABER = "video-endgame/bosses/eg_Aberration.jpg"  # 横長 713x588


def dannig(y: int = 220, h: int = 260, **kw) -> str:
    """左のダニグの顔 (x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 1.0)  # 見出しの出る間 (o 1.0 まで) は出さない
    return face("", "ダニグ", "", 160, y, w=300, h=h, file=DANNIG, color=BLUE, **kw)


def olroth(desc: str = "", **kw) -> str:
    """左のオルロス (縦長の絵を札に全部入れる、x 160〜500)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 1.0)
    return face("", "オルロス", desc, 160, 220, w=340, h=480, file=OLROTH, color=RED, fit="center/contain", **kw)


CAST4 = [(DANNIG, "ダニグ", "カルグール人の<br>鍛冶屋", BLUE), (FARROW, "ファロウ", "エゾミアの<br>ルーン鍛冶", GOLD), (ROG, "ログ", "カルグール人の<br>仲間", GREEN)]
S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "キングスマーチの廃墟", "エクスペディション", BLUE))

S4_RUINS = S("4-01-ruins", "こわれた港町", 2, 4, lambda w: [*cast_strip(CAST4),
    scene("fallenstar", dim=0.74),
    box("港町キングスマーチ", 160, 220, 700, color=BLUE, size=50, sub="本筋の大災害でこわれた", L=0, o=1.0, se="plaque"),
    quote("穢れそのものは止められたが、衝撃波が圧倒的だった", "ダニグ", 160, 420, 1200, size=40, L=1, o=w(1, "穢れ", -0.4)),
    chip("衝撃波 ＝ ぶつかってくる強い波", 160, 610, GOLD, size=38, L=2, o=w(2, "衝撃波 ＝", -0.3)),
    quote("全部破壊されちまった", "ダニグ", 900, 610, 620, size=42, L=2, o=w(2, "全部", -0.4))])

S4_ASK = S("4-02-ask", "だれの頼み？", 5, 6, lambda w: [
    dannig(),
    chip("だれが、何を頼む？", 500, 220, PINK, size=40, L=0, o=1.0),
    box("カルグール人", 500, 330, 760, color=BLUE, size=52, sub="カルグール ＝ 海の向こうにある、<br>ダニグたちの故郷の国", L=1,
        o=w(1, "カルグール人", -0.3), se="plaque")])

S4_FLAME = S("4-03-flame", "昔の遠征隊の宝", 7, 8, lambda w: [
    dannig(),
    box("トリスケリオン・フレイム", 500, 220, 900, color=GOLD, size=50, sub="昔の遠征隊の宝", L=0, o=max(1.2, w(0, "宝", -0.3)), se="plaque"),
    chip("遠征隊 ＝ 遠くへ調べに行く一団", 500, 420, BLUE, size=38, L=0, o=w(0, "遠征隊 ＝", -0.3)),
    quote("ルーン術の頂点だったのよ", "グウェネン", 500, 530, 760, size=42, L=1, o=w(1, "ルーン術", -0.4)),
    chip("ルーン ＝ 力の宿った印", 1300, 570, GOLD, size=36, L=1, o=w(1, "ルーン ＝", -0.3))])

S4_WHO = S("4-04-olroth", "オルロス", 9, 10, lambda w: [
    chip("宝は、どこへ？", 560, 220, PINK, size=40, L=0, o=1.0),
    olroth(L=1, o=w(1, "オルロスが", -0.3)),
    box("遠征隊の頭の一人、オルロスが盗んだ", 560, 330, 1200, color=RED, size=44, L=1, o=w(1, "遠征隊", -0.3), se="plaque"),
    chip("ダニグのご先祖さま", 560, 490, GOLD, size=40, L=1, o=w(1, "ご先祖", -0.3))])

S4_PAST = S("4-05-past", "オルロスの昔", 11, 12, lambda w: [
    olroth(),
    quote("禁断の魔石を最初に使い始めた者だった", "ダニグ", 560, 220, 1200, size=40, L=0, o=max(1.2, w(0, "禁断の魔石", -0.4))),
    chip("禁断 ＝ 使ってはいけない", 560, 400, RED, size=38, L=0, o=w(0, "禁断 ＝", -0.3)),
    quote("死なぬようガラスの中で保存された", "ダニグ", 560, 500, 1200, size=40, L=1, o=w(1, "死なぬよう", -0.4)),
    chip("ガラスから出て、炎を盗み、船で消えた", 560, 690, GOLD, size=38, L=1, o=w(1, "そこから", -0.3))])

S4_GAME = S("4-06-game", "日誌をたどる", 13, 14, lambda w: [
    scene("fallenstar", dim=0.78),
    chip("どうやって追う？", 160, 220, PINK, size=40, L=0, o=1.0),
    game("船長マコルのログブックで島々へ。昔の頭たちの日誌を一人ずつたどる", 160, 330, 1600, size=40,
         quote="マコルのログブックを使用してアトラス上で島々を公開しろ", L=1, o=w(1, "ゲームでは", -0.3), se="plaque"),
    chip("ログブック ＝ 船の旅の日誌", 160, 600, GOLD, size=38, L=1, o=w(1, "ログブック", -0.3)),
    face("", "マコル", "", 1500, 560, w=260, h=180, file=MAKORU, color=BLUE, L=1, o=w(1, "マコル", -0.3))])

S4_COMET = S("4-07-comet", "隕石", 15, 17, lambda w: [
    scene("fallenstar", dim=0.8),
    box("町の近くに、隕石が落ちた", 160, 220, 900, color=RED, size=46, L=0, o=max(1.0, w(0, "隕石", -0.3)), se="plaque"),
    quote("ウートレドがあの隕石を呼び寄せたんだ", "ログ", 160, 360, 1000, size=40, L=0, o=w(0, "ウートレドが", -0.4)),
    chip("ウートレド ＝ 昔の頭の一人", 1200, 400, GOLD, size=36, L=1, o=w(1, "ウートレドも", -0.3)),
    chip("結界 ＝ 守りのかべ", 160, 550, BLUE, size=38, L=1, o=w(1, "結界", -0.3)),
    quote("トリスケリオン・フレイムはあらゆる脅威を追い払うと言われていた", "ダニグ", 160, 650, 1600, size=40, L=2, o=w(2, "トリスケリオン", -0.4))])

S4_OBOSS = S("4-08-oboss", "ボス オルロス", 18, 19, lambda w: [
    olroth("破滅の元凶", se="plaque"),
    row("誰？", "ダニグの先祖。宝の炎を盗んだ遠征隊の頭", 220, GOLD, x=560, w=1200, L=0, o=1.2),
    row("なぜ戦う？", "炎で、隕石の結界を解きたい", 340, RED, x=560, w=1200, L=0, o=1.6),
    row("倒すと", "炎は、戦いで砕けてしまう", 460, GREEN, x=560, w=1200, L=0, o=w(0, "砕けて", -0.2)),
    chip("宝がこわれちゃった！？", 560, 620, PINK, size=40, L=1, o=w(1, "宝が", -0.3)),
    stamp("砕けた！", 1400, 610, size=54, L=1, o=w(1, "こわれ", 0.0))])

S4_FORGE = S("4-09-forge", "鍛え直す", 20, 22, lambda w: [
    dannig(h=200),
    face("", "ファロウ", "", 160, 530, w=300, h=200, file=FARROW, color=GOLD, L=1, o=w(1, "ファロウ", -0.3)),
    quote("砕け散ったトリスケリオンをできるだけかき集めて、<br>キングズマーチへ戻ろう！", "ダニグ", 500, 220, 1280, size=40, L=0,
          o=max(1.2, w(0, "砕け散った", -0.4))),
    chip("鍛え直す ＝ 熱してたたいて作り直す", 500, 480, GOLD, size=38, L=1, o=w(1, "鍛え直す ＝", -0.3)),
    quote("エゾミアとカルグールのルーン鍛冶が<br>共同作業をするのは初めてかもしれない！", "ログ", 500, 590, 1280, size=40, L=2, o=w(2, "エゾミア", -0.4))])

S4_CRATER = S("4-10-crater", "クレーターへ", 23, 24, lambda w: [
    scene("fallenstar", dim=0.8),
    game("マコルの船でクレーターへ。炎で結界を解いて隕石を調べると、異形が出る", 160, 220, 1600, size=40,
         quote="トリスケリオンの炎を使用し障壁を解呪しろ", L=0, o=1.0, se="plaque"),
    chip("クレーター ＝ 隕石が落ちてできた穴", 160, 470, GOLD, size=38, L=0, o=w(0, "クレーター", -0.3)),
    chip("異形って、なに？", 160, 600, PINK, size=40, L=1, o=w(1, "異形", -0.3))])

S4_ABOSS = S("4-11-aboss", "ボス 異形", 25, 27, lambda w: [
    face("", "異形", "", 160, 220, w=440, h=363, file=ABER, color=RED, fit="center/contain", L=0, o=1.0, se="plaque"),
    row("誰？", "「まるでヴェリシウムと穢れが……<br>融合したみたいだ」", 220, GOLD, x=640, w=1120, L=0, o=max(1.2, w(0, "まるで", -0.4))),
    row("なぜ戦う？", "隕石を調べると現れる", 380, RED, x=640, w=1120, L=0, o=1.8),
    chip("ヴェリシウム ＝ 不思議な素材", 160, 700, GOLD, size=32, L=1, o=w(1, "ヴェリシウム ＝", -0.3)),
    quote("あの隕石が落ちた瞬間、ただ存在し始めたんだ", "ファロウ", 640, 490, 1120, size=36, L=1, o=w(1, "あの隕石", -0.4)),
    game("", 640, 660, 1120, size=32, head="倒すと → クエスト完了",
         quote="トリスケリオンの炎を復元しカルグール人に希望をもたらした。カルグールのために！", L=2, o=w(2, "クエスト", -0.3))])

S4_SUM = S("4-12-sum", "", 28, 28, lambda w: [recap("カルグール人と宝の炎を取り戻して鍛え直し、<br>隕石から生まれた異形を倒した", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_RUINS, S4_ASK, S4_FLAME, S4_WHO, S4_PAST, S4_GAME, S4_COMET, S4_OBOSS, S4_FORGE, S4_CRATER, S4_ABOSS, S4_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {"4-00-door": None})
