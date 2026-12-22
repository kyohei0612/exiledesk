"""章 6 一つ目の切り札と、今 (script-ch6.md、30 行、12-22 本筋 1 本・易しい版を 12 分へふくらませ、14:30 から詰めた)。言う事は 1 つ: 一つ目の切り札は神様の力のはじまりで、主人公たちが守った。
神様の力のはじまり → 先人の望み → ドリヤニがほめる → 一つ目は主人公たちの手
→ テクロドのその後は分からない (コメントへの呼びかけ 1 か所、6-06・6-07) → 炎の種子は取り返せていない → 全体のまとめ → 今の形勢 → 感想 → 宣伝。
テクロドの生死は言い切らない (オーナー 12-22)。生死に触れる絵は 6-06 と 6-07 だけ。次回予告はしない。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, quote, scene, slides_of, stamp, who_box

S = slides_of("6")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"


def dory(desc: str = "大昔の魔術師", y: int = 220, L: int = 0, o: float = 1.0) -> str:
    return face(DORY, "ドリヤニ", desc, 160, y, w=340, h=280, color=PURP, L=L, o=o)


S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "一つ目の切り札と、今", "まとめ・感想", PINK))

S6_ANS = S("6-01-answer", "一つ目の切り札の正体", 2, 3, lambda w: [
    scene("divinity", dim=0.7),
    dory("塔の天辺へ", o=w(0, "ドリヤニ", -0.3)),
    chip("番人を倒すと、ドリヤニが天辺に", 560, 230, GOLD, size=40, L=0, o=1.0),
    quote("神性の起源そのものなのだ！", "ドリヤニ", 560, 340, 1220, size=52, L=1, o=w(1, "神性の起源", -0.4), se="plaque"),
    box("神様の力の、そもそものはじまり", 560, 580, 1220, color=BLUE, size=48, L=1, o=w(1, "神様の力", -0.3))])

S6_GOD = S("6-02-god", "神様の力のはじまり", 4, 5, lambda w: [
    scene("divinity", dim=0.8),
    chip("神様の力のはじまりって？", 160, 230, PINK, size=40, L=0, o=1.0),
    face("act_1_hoodedone", "シン", "神様", 160, 340, w=340, h=260, color=BLUE, L=1, o=w(1, "シン", -0.3)),
    box("シンのような神様の力も<br>もとをたどれば、先人が作った物", 560, 340, 1220, color=GOLD, size=46, L=1, o=w(1, "もとをたどれば", -0.3)),
    stamp("と読める", 1400, 600, size=52, color=GOLD, L=1, o=w(1, "読める", -0.2))])

S6_MAKE = S("6-03-make", "先人の最後の望み", 6, 7, lambda w: [
    scene("castleloadingscreen", dim=0.78),
    quote("絶望のどん底で先人たちは<br>全ての才と技術をこの発明に注ぎ込んだのだろう", "ドリヤニ", 160, 220, 1600, size=44, L=0, o=w(0, "絶望", -0.4), se="plaque"),
    chip("死なない軍勢に負けそう", 160, 570, RED, fg="#fff", size=40, L=1, o=w(1, "死なない軍勢", -0.3)),
    arrow(700, 555, "→", size=80, L=1, o=w(1, "最後の望み", -0.3)),
    box("最後の望みをかけて作った、一つ目の切り札", 820, 550, 960, color=GOLD, size=40, L=1, o=w(1, "この一つ目", -0.3))])

S6_PRAISE = S("6-04-praise", "ドリヤニがほめた", 8, 9, lambda w: [
    scene("ziggarautencampment", dim=0.75),
    face(DORY, "ドリヤニ", "大昔の魔術師", 160, 220, w=360, h=300, color=PURP, L=0, o=1.0),
    quote("お前には……感心したぞ", "ドリヤニ", 580, 240, 1200, size=56, L=0, o=w(0, "お前には", -0.4)),
    chip("主人公を初めてほめた", 580, 480, GREEN, size=44, L=0, o=w(0, "初めて", -0.3)),
    stamp("あのドリヤニが！", 1120, 630, size=56, color=PINK, L=1, o=0.2)])

S6_DONE = S("6-05-done", "一つ目の切り札は", 10, 11, lambda w: [
    scene("divinity", dim=0.65),
    face(DORY, "ドリヤニ", "塔から持ち帰った", 160, 220, w=360, h=300, color=PURP, L=0, o=1.0),
    box("一つ目の切り札は、主人公たちの手に", 580, 300, 1200, color=GOLD, size=48, L=0, o=w(0, "今は", -0.3), se="plaque"),
    chip("これで一安心？", 580, 480, PINK, size=44, L=1, o=0.2)])

# テクロドの生死に触れるのはこの 2 枚だけ (行 12〜14、オーナー 12-22 の決め)。
S6_FATE = S("6-06-fate", "テクロドは……？", 12, 13, lambda w: [
    scene("abyssalloadingscreen", dim=0.75),
    who_box("テクロド", TEK, 160, 270, w=360, h=150, color=GREEN, L=0, o=1.0),
    box("踏みつけられたテクロドが<br>そのあと死んだのかは、分からない", 580, 240, 1200, color=GOLD, size=44, L=0, o=w(0, "分からない", -0.3), se="plaque"),
    quote("リッチが探しに来るのは時間の問題だ", "ドリヤニ", 580, 460, 1200, size=40, L=1, o=w(1, "リッチが", -0.4)),
    chip("リッチ ＝ テクロド", 580, 660, GREEN, size=42, L=1, o=w(1, "リッチは", -0.3))])

S6_ASK = S("6-07-ask", "コメントで教えてね", 14, 14, lambda w: [
    scene("abyssalloadingscreen", dim=0.8),
    box("？ ここは、はっきりしない<br>→ わかる人は、コメントで教えてね", 260, 280, 1400, color=PINK, size=56, L=0, o=1.0, se="plaque")])

S6_SEED = S("6-08-seed", "炎の種子は", 15, 15, lambda w: [
    scene("townfire", dim=0.75),
    box("炎の種子は、取り返せていない<br>(テクロドの側にある)", 160, 220, 1600, color=RED, size=42, L=0, o=1.0, se="plaque"),
    quote("再び大いなる炎を引き起こしたら……<br>世界は大いなる苦しみに飲み込まれるだろう", "ドリヤニ", 160, 440, 1600, size=34, L=0, o=w(0, "再び", -0.4))])

S6_STOP = S("6-09-stop", "ドリヤニの決め", 16, 16, lambda w: [
    scene("ziggarautencampment", dim=0.75),
    dory(),
    quote("我々は何が何でもそれを止めねばならない", "ドリヤニ", 560, 260, 1220, size=46, L=0, o=w(0, "我々は", -0.4), se="plaque"),
    chip("切り札を守りぬく", 560, 500, GOLD, size=44, L=0, o=w(0, "決める", -0.3))])

S6_ALL = S("6-10-all", "全体のまとめ", 17, 21, lambda w: [
    scene("divinity", dim=0.78),
    box("① 門で世界へ出て、先人の砦でテクロドを出してしまった", 160, 220, 1600, color=GOLD, size=40, L=1, o=0.3, se="plaque"),
    box("② 先人の切り札は四つ。魔獣も『武器』もその仲間", 160, 345, 1600, color=PURP, size=40, L=2, o=0.3),
    box("③ テクロドの側は世界を焼く炎をうばい、一つ目もねらった<br>でも、最後の番人に踏みつけられて手に入れられなかった", 160, 470, 1600, color=RED, size=40, L=3, o=0.3),
    box("④ 主人公がその番人を倒し<br>一つ目の切り札 (神様の力のはじまり) を守った", 160, 660, 1600, color=BLUE, size=40, L=4, o=0.3)])

S6_NOW = S("6-11-now", "今の形勢", 22, 23, lambda w: [
    scene("divinity", dim=0.78),
    box("一つ目の切り札 ＝ 主人公たちが持っている", 160, 230, 1600, color=BLUE, size=48, L=0, o=1.0, se="plaque"),
    box("世界を焼く炎 ＝ テクロドの側にある", 160, 400, 1600, color=RED, size=48, L=0, o=w(0, "世界を焼く", -0.3)),
    box("ドリヤニは、テクロドがまた来ると見て、切り札を守りぬくと決めた", 160, 570, 1600, color=GOLD, size=42, L=1, o=w(1, "ドリヤニは", -0.3))])

S6_TALK = S("6-12-talk", "ストーリーの感想", 24, 25, lambda w: [
    chip("ずんだもん: 魔獣も『武器』も先人の物だった！", 160, 230, GREEN, size=44, L=0, o=1.0, se="plaque"),
    chip("めたん: テクロドが番人に踏みつけられる場面", 160, 345, PURP, fg="#fff", size=44, L=1, o=w(1, "テクロドが", -0.3))])

S6_AD = S("6-13-ad", "", 26, 30, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S6_DOOR, S6_ANS, S6_GOD, S6_MAKE, S6_PRAISE, S6_DONE, S6_FATE, S6_ASK, S6_SEED, S6_STOP, S6_ALL, S6_NOW,
          S6_TALK, S6_AD]

# 札を読み切れるよう、最後の台詞の後に絵を止める秒 (オーナー 12-22「スライドが速すぎるところがある」)。
# 目安: 字の多い札は出てから max(3 秒, 字数/7 秒)、章の扉は 3.5 秒、上限 2 秒 (3 段の絵は 3.5 秒)。
TAILS = {"6-00-door": 0.9, "6-01-answer": 0.6, "6-02-god": 0.5, "6-03-make": 1.7, "6-04-praise": 1.6, "6-06-fate": 1.2, "6-07-ask": 1.4, "6-08-seed": 0.4, "6-09-stop": 0.9, "6-10-all": 0.5}
for _s in SLIDES:
    _s.tail = TAILS.get(_s.id, _s.tail)
