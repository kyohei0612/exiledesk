"""章 2 ドリヤニの秘密 (script-ch2.md、24 行、12-23 約 12 分にふくらませ)。言う事 = ドリヤニは人に話さない秘密 (門の支援者と、代償の「奴」) をかかえ、自分でもそれをこわがっている。
クエストではなく会話 (ゲームでは 町で選べる話) → 一つ目 = 門は支援者の力 → 苦しみに笑う → パトロン (支援者の話、と読める)・今は言うべきではない
→ 言われた道 (と読める) → 二つ目 = 恐ろしい代償 ＝ 奴 (狡猾・完全に消せ) → 奴はだれ？ (文に無い、コメントで聞く) → 恐怖は健全・知ることをも恐れている → まとめ。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, scene, slides_of, stamp, who_box

S = slides_of("2")
PURP = "#9a6ad0"
DORY = "act_4_doryani"


def dory(y: int = 220, h: int = 240, **kw) -> str:
    kw.setdefault("L", 0)
    kw.setdefault("o", 0.6)
    return face(DORY, "ドリヤニ", "", 160, y, w=300, h=h, color=PURP, **kw)


CAST2 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP)]
S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "ドリヤニの秘密", "人に話さない秘密", PURP))

S2_SECRET = S("2-01-secret", "人に話さない秘密", 2, 3, lambda w: [*cast_strip(CAST2),
    scene("ziggarautencampment", dim=0.76),
    dory(o=1.0),
    box("人に話さない秘密", 500, 230, 900, color=PURP, size=52, L=0, o=max(1.0, w(0, "秘密", -0.3)), se="plaque"),
    chip("クエストではなく 会話のお話", 500, 400, GOLD, size=44, L=0, o=w(0, "クエスト", -0.3)),
    game("町でドリヤニに話しかけると選べる話「大災害の穢れ」「パトロン」「警告の言葉」「恐怖」", 160, 600, 1600, size=36, L=1, o=0.2)])

S2_GATE = S("2-02-gate", "一つ目 門のこと", 4, 5, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    box("一つ目の秘密 ＝ 門", 160, 220, 900, color=PURP, size=52, sub="ドリヤニ一人で作れた物じゃなかった", L=0, o=1.0, se="plaque"),
    quote("あの装置は、特別な支援者によって成し得たものだ", "ドリヤニ", 160, 450, 1500, size=42, L=1, o=w(1, "あの装置", -0.4)),
    chip("支援者 ＝ 力を貸してくれた人たち", 160, 680, GOLD, size=44, L=1, o=w(1, "支援者は", -0.3))])

S2_LAUGH = S("2-03-laugh", "苦しみに笑う", 6, 7, lambda w: [
    scene("atlasloadingscreen", dim=0.8),
    chip("いい人たち？", 160, 220, PINK, size=44, L=0, o=1.0),
    who_box("支援者", "門づくりに<br>力を貸した", 1460, 220, w=360, h=240, color=PURP, L=0, o=1.0),
    quote("彼らは今、私たちを見守り、<br>苦しみに笑っているだろう", "ドリヤニ", 160, 340, 1200, size=48, L=1, o=w(1, "彼らは", -0.4), se="plaque")])

S2_PATRON = S("2-04-patron", "パトロン", 8, 10, lambda w: [
    scene("ziggarautencampment", dim=0.78),
    box("パトロン ＝ 後ろだての人", 160, 220, 1000, color=GOLD, size=48, sub="支援者の話、と読める", L=0, o=1.0, se="plaque"),
    quote("多くの謎めいた言葉を聞かされた。<br>何かを求められたが、今は言うべきではない", "ドリヤニ", 160, 410, 1300, size=38, L=1, o=0.2),
    quote("理解する時が来るまで、ただ待つべきだ", "ドリヤニ", 160, 640, 1000, size=38, L=2, o=w(2, "理解", -0.4))])

S2_PATH = S("2-05-path", "言われた道", 11, 12, lambda w: [
    scene("crumblingcity", dim=0.78),
    quote("唯一の道だと言われたが、<br>それでも他の道を探し続けた", "ドリヤニ", 160, 220, 1100, size=44, L=0, o=1.0, se="plaque"),
    quote("結局、ここにいる", "ドリヤニ", 1320, 240, 540, size=44, L=0, o=w(0, "結局", -0.4)),
    box("言われた道をさけようとしたのに<br>結局その道に来てしまった", 160, 540, 1100, color=GOLD, size=44, sub="と読める", L=1, o=0.2)])

S2_PRICE = S("2-06-price", "二つ目 恐ろしい代償", 13, 15, lambda w: [
    scene("crumblingcity", dim=0.78),
    chip("秘密は、それだけ？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("二つ目の秘密 ＝ 恐ろしい代償", 160, 320, 1000, color=RED, size=52, sub="大災害を止めるために払った", L=1, o=0.2, se="plaque"),
    quote("恐ろしい代償を払った", "ドリヤニ", 1220, 330, 640, size=40, L=1, o=w(1, "恐ろしい", -0.4)),
    chip("代償 ＝ 何かと引きかえに出した物", 160, 540, GOLD, size=40, L=2, o=0.2),
    quote("その代償は今もどこかで存在している", "ドリヤニ", 160, 630, 1100, size=38, L=2, o=w(2, "その代償", -0.4))])

S2_YATSU = S("2-07-yatsu", "代償 ＝ 奴", 16, 17, lambda w: [
    scene("crumblingcity", dim=0.8),
    who_box("奴", "今もどこかにいる<br>危ない何か", 160, 220, w=360, h=240, color=RED, L=0, o=1.0, se="plaque"),
    quote("そして、奴は私より狡猾で危険だ", "ドリヤニ", 600, 230, 1200, size=44, L=0, o=w(0, "そして", -0.4)),
    chip("狡猾 ＝ ずるがしこい", 600, 450, GOLD, size=44, L=1, o=0.2),
    quote("奴に出会ったら、躊躇わずに完全に消せ", "ドリヤニ", 600, 560, 1200, size=44, L=1, o=w(1, "奴に出会", -0.4))])

S2_WHO = S("2-08-who", "奴はだれ？", 18, 20, lambda w: [
    scene("atlasloadingscreen", dim=0.8),
    chip("奴って、だれ？", 160, 220, PINK, size=44, L=0, o=1.0),
    box("ゲームの文では はっきり言われない", 160, 340, 1100, color=PURP, size=48, sub="支援者と同じなのかも 分からない", L=1, o=0.2, se="plaque"),
    chip("わかる人は コメントで教えてね", 160, 600, GREEN, size=48, L=2, o=0.2)])

S2_FEAR = S("2-09-fear", "ドリヤニの恐れ", 21, 23, lambda w: [
    scene("ziggarautencampment", dim=0.76),
    dory(o=1.0),
    quote("認めよう。恐怖は健全だ", "ドリヤニ", 500, 230, 900, size=44, L=0, o=max(1.0, w(0, "認めよう", -0.4))),
    chip("健全 ＝ おかしくない", 500, 430, GOLD, size=40, L=0, o=w(0, "健全は", -0.3)),
    quote("生まれて初めて、<br>私は知ることをも恐れている", "ドリヤニ", 500, 540, 900, size=44, L=1, o=w(1, "生まれて", -0.4)),
    stamp("知るのがこわい", 1440, 600, size=44, color=RED, L=2, o=0.3)])

S2_SUM = S("2-10-sum", "", 24, 24, lambda w: [recap("ドリヤニは、門の支援者と、代償の「奴」という<br>秘密をかかえて、自分でもそれをこわがっている", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_SECRET, S2_GATE, S2_LAUGH, S2_PATRON, S2_PATH, S2_PRICE, S2_YATSU, S2_WHO, S2_FEAR, S2_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {"2-00-door": None})
