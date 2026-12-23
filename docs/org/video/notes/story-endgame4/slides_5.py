"""章 5 アッツィリの神殿 (script-ch5.md、16 行)。言う事は 1 つ: ドリヤニと大災害の日へ戻って赤き女王アッツィリを倒したが、大災害は止められなかった。
アッツィリ ＝ ヴァール帝国の女王 → 頼む人 ドリヤニ (クエスト「ヴァールの運命」) → リラ・ヴァール ＝ 全てが始まった場所 → 大災害 ＝ 帝国が一晩でほろんだ →
赤き融和 (女王と魔獣、仕組みはドリヤニ) → 大災害の日の宮殿へ → 過去は変えられないと知りつつ → シポカドだけが女王の部屋への道を開ける (ゲームでは 75 以上の神殿) →
キーのボス アッツィリ (3 段、README 13。揺籃で二段目の邪悪な毒蛇) → 大災害は防げなかった → クエスト完了 → それでも「もう一度」→ まとめ。
アッツィリ・シポカドは絵が無いので影絵の札 (boss() は絵が無いと影絵で代える)。場所の絵はアッツィリの神殿の読み込み画面を 16:9 に切って敷く。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, boss, box, chdoor, chip, face, game, img_uri, quote, recap, slides_of, who_box

S = slides_of("5")
PURP = "#9a6ad0"
DORY, ALVA = "act_4_doryani", "alvaportrait.png"
ATZ = "video-endgame/bosses/eg_Atziri.jpg"  # 絵は無い (boss() が影絵の札で代える)


def temple(dim: float = 0.76) -> str:
    """アッツィリの神殿の読み込み画面 (2844x1600) を、video-endgame の絵と同じ x 374〜2470・y 0〜1179 で 1920x1080 に切って敷く。"""
    return (f'<div class=abs style="left:0;top:0;width:1920px;height:1080px;background:url({img_uri("scenes/atziriloadingscreen.png")}) '
            f'-343px 0/2605px 1466px no-repeat;box-shadow:inset 0 0 0 2000px rgba(8,6,5,{dim})"></div><div class=frame></div>')


def dory(x: int, y: int, w: int = 300, h: int = 180, desc: str = "", **kw) -> str:
    """ドリヤニの顔。"""
    return face(DORY, "ドリヤニ", desc, x, y, w=w, h=h, color=PURP, **kw)


CAST5 = [(DORY, "ドリヤニ", "ヴァール帝国の<br>科学者", PURP), (f"png/{ALVA}", "アルヴァ", "いっしょに<br>神殿へ", GREEN), ("", "アッツィリ", "ヴァール帝国の<br>女王", RED)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "アッツィリの神殿", "大災害の日へ戻るお話", RED))

S5_QUEEN = S("5-01-queen", "アッツィリの神殿", 2, 3, lambda w: [*cast_strip(CAST5),
    temple(0.7),
    box("アッツィリ ＝ 大昔のヴァール帝国の女王", 160, 220, 1300, color=RED, size=52, sub="ボスの名前では「赤き女王」", L=0, o=1.0, se="plaque"),
    dory(160, 430, h=150, L=1, o=w(1, "ドリヤニ", -0.3)),
    game("頼む人はドリヤニ。クエスト「ヴァールの運命」", 520, 430, 1240, size=40, quote="ドリヤニとアルヴァを呼べ", L=1, o=w(1, "ゲームでは", -0.3))])

S5_COURT = S("5-02-court", "リラ・ヴァール", 4, 5, lambda w: [
    temple(0.78),
    dory(160, 220, h=200, L=0, o=1.0),
    quote("ここが全てが始まった場所……<br>リラ・ヴァール。アッツィリの宮廷だ。", "ドリヤニ", 520, 220, 1240, size=48, L=0, o=max(1.0, w(0, "ここが", -0.4)), se="plaque"),
    chip("全てって、何が始まった？", 520, 560, PINK, size=42, L=1, o=0.2)])

S5_CATA = S("5-03-cataclysm", "大災害と赤き融和", 6, 7, lambda w: [
    temple(0.8),
    box("大災害 ＝ ヴァール帝国が一晩でほろんだ、とても大きな災い", 160, 220, 1600, color=RED, size=46, L=0, o=1.0, se="plaque"),
    who_box("アッツィリ", "ヴァール帝国の女王", 160, 400, w=340, h=200, color=RED, L=1, o=w(1, "女王は", -0.3)),
    box("赤き融和", 560, 400, 600, color=RED, size=52, sub="女王が山の魔獣と結びつく", L=1, o=w(1, "赤き融和", -0.3)),
    chip("その仕組みを作らされたのが、ドリヤニ", 560, 620, PURP, fg="#fff", size=40, L=1, o=w(1, "仕組み", -0.3))])

S5_GATE = S("5-04-gate", "大災害の日へ", 8, 10, lambda w: [
    temple(0.8),
    quote("大災害の日の宮殿", "ドリヤニ", 160, 220, 700, size=52, L=0, o=max(1.0, w(0, "門の向こう", -0.3)), se="plaque"),
    chip("門の向こうで、女王を止める", 920, 250, GOLD, size=42, L=0, o=w(0, "女王を", -0.3)),
    chip("昔にもどる？ できるの？", 160, 430, PINK, size=42, L=1, o=0.2),
    quote("私の科学者としての知識全てが<br>過去は変えられないと言っている", "ドリヤニ", 160, 540, 1100, size=42, L=2, o=w(2, "私の科学者", -0.4)),
    chip("それでも、やってみる", 1340, 620, GREEN, size=42, L=2, o=w(2, "それでも", -0.3))])

S5_XIPO = S("5-05-xipocado", "シポカド", 11, 12, lambda w: [
    temple(0.8),
    who_box("シポカド", "ロイヤルアーキテクト<br>＝ 神殿を作った人", 160, 220, w=380, h=200, color=GOLD, L=0, o=1.0, se="plaque"),
    chip("女王の部屋に入れるようにできるのは、シポカドだけ", 600, 260, GOLD, size=40, L=0, o=max(1.0, w(0, "女王の部屋", -0.3))),
    game("部屋を並べ替え → レベル 75 以上の神殿でシポカドを倒す → 女王への道が開く", 160, 560, 1600, size=38,
         quote="ロイヤルアーキテクトをレベル75以上のアッツィリの神殿で倒せ", L=1, o=w(1, "ゲームでは", -0.3))])

S5_BOSS = S("5-06-boss", "ボス アッツィリ", 13, 15, lambda w: [
    temple(0.8),
    *boss(ATZ, "アッツィリ", "赤き女王。魔獣が自分を<br>愛していると信じきっている", "大災害の前に、女王を止める<br>揺籃 ＝ ゆりかごで二段目「邪悪な毒蛇」",
          "毒蛇も倒した。でも大災害は<br>防げなかった → クエスト完了",
          ((0, w(0, "赤き女王", -0.3)), (1, w(1, "戦うのは", -0.3)), (2, w(2, "毒蛇も", -0.3))))])

S5_SUM = S("5-07-sum", "", 16, 16, lambda w: [recap("ドリヤニは「もう一度やってみなければ！」<br>女王は倒せたけど、大災害は止められなかった", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_QUEEN, S5_COURT, S5_CATA, S5_GATE, S5_XIPO, S5_BOSS, S5_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {"5-00-door": None})
