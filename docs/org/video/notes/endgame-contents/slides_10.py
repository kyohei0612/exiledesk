"""章 10 セケマの試練とカオスの試練 (script-ch10.md、7 行、12-24)。言う事 = アクトの二つの試練は、エンドゲームでも宝を取りに回れる。
扉 → 二つ → セケマ (入る品・名誉・鍵) → レリックとボス → カオス (入る品・破滅・ボス) → 聖廟の鍵。
背景は読み込み画面 trialofsekhemas・chaostempletrial (12-24 に scenes から切った)。ザロク・トライアルマスターは絵が無いので影絵の札。札の字は台詞の言葉だけ。"""

from fit import fit
from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, scene, slides_of, who_box

S = slides_of("10")
SAND, CHAOS = "#e0b060", "#b070e0"

S10_DOOR = S("10-00-door", "", 1, 1, lambda w: chdoor("10", "セケマの試練とカオスの試練", "宝を取りに回る", SAND))

S10_TWO = S("10-01-two", "二つの試練", 2, 2, lambda w: [
    scene("trialofsekhemas", dim=0.74),
    box("セケマの試練", 160, 240, 700, color=SAND, size=56, L=0, o=w(0, "セケマ", -0.3), se="plaque"),
    box("カオスの試練", 1060, 240, 700, color=CHAOS, size=56, L=0, o=w(0, "カオス", -0.3), se="plaque"),
    chip("アセンダンシーの点をもらう所", 160, 520, GOLD, size=44, L=0, o=w(0, "アセンダンシー", -0.3)),
    chip("宝を取りに回ることもできる", 160, 660, GREEN, size=44, L=0, o=w(0, "宝を", -0.3))])

S10_SEKHEMA = S("10-02-sekhema", "セケマの試練", 3, 4, lambda w: [
    scene("trialofsekhemas", dim=0.78),
    box("ジンのバリャ", 160, 220, 560, color=SAND, size=50, sub="これで入る", L=0, o=w(0, "ジンのバリャ", -0.3), se="plaque"),
    box("名誉", 820, 220, 440, color=RED, size=50, sub="なくなると失敗", L=0, o=w(0, "名誉", -0.3)),
    chip("銅・銀・金の鍵で、宝箱を開ける", 160, 470, GOLD, size=44, L=0, o=w(0, "銅", -0.3)),
    chip("レリックを置くと、試練が楽になる", 160, 600, GREEN, size=44, L=1, o=w(1, "レリック", -0.3)),
    who_box("時のザロク", "奥のボス", 1360, 220, w=360, h=300, color=SAND, L=1, o=w(1, "ザロク", -0.4))])

S10_CHAOS = S("10-03-chaos", "カオスの試練", 5, 6, lambda w: [
    scene("chaostempletrial", dim=0.78),
    box("アルティメイタムの刻印", 160, 260, 760, color=CHAOS, size=50, sub="これで入る", L=0, o=0.3, fx="up", se="plaque"),
    box("破滅", 160, 510, 440, color=RED, size=50, sub="七つで失敗", L=0, o=w(0, "破滅", -0.3)),
    chip("忍び寄る影に当たると、たまる", 660, 540, PINK, size=40, L=0, o=w(0, "忍び寄る", -0.3)),
    face("", "トライアルマスター", "最後のボス", 1360, 220, w=400, h=300, file="png/trialmaster.png", color=CHAOS, fit="center top/cover",
         L=0, o=w(0, "トライアルマスター", -0.4))])  # ブラック 12-24「トライアルマスターも使える絵があれば」= クライアントの肖像

S10_KEY = S("10-04-key", "聖廟の鍵", 7, 7, lambda w: [
    scene("chaostempletrial", dim=0.82),
    box("聖廟の鍵", 160, 260, 600, color=GOLD, size=56, sub="アトラスで見つかる", L=0, o=0.3, fx="up", se="plaque"),
    chip("ザロク", 860, 250, SAND, size=48, L=0, o=w(0, "ザロク", -0.3)),
    chip("トライアルマスター", 1120, 250, CHAOS, fg="#fff", size=48, L=0, o=w(0, "トライアルマスター", -0.3)),
    box("ヴァールの宝物庫で使うと、決まった品が出る", 160, 520, 1400, color=BLUE, size=48, L=0, o=w(0, "宝物庫", -0.3))])

SLIDES = [S10_DOOR, S10_TWO, S10_SEKHEMA, S10_CHAOS, S10_KEY]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。
fit(SLIDES, {"10-00-door": 0.2})  # 扉の後の無音が 0.6 秒に届いたので縮める
