"""章 4 ヒルダの狩り (script-ch4.md、15 行)。クリアール山の狩人 → 仕事 → クエスト (四匹) → 強くなった獣 → トロフィー・ハンター (クエスト完了) →
精霊様は出鱈目 → ヒルダの夢 → まとめ。ヒルダの顔はクライアントの肖像 (interlude/hilda)。獣の名前は文に無いので出さない。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, row, slides_of, stamp

S = slides_of("4")
HILDA = "png/poe2_interlude_hilda.png"


def hilda(y: int = 220, h: int = 260, x: int = 160, w: int = 300, **kw) -> str:
    """ヒルダの顔 (既定は左 x 160〜460)。"""
    kw.setdefault("L", 0)
    kw.setdefault("o", 0.3)
    return face("", "ヒルダ", "", x, y, w=w, h=h, file=HILDA, color=GREEN, **kw)


CAST4 = [(HILDA, "ヒルダ", "クリアール山の<br>狩人", GREEN)]
S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "ヒルダの狩り", "クリアール山の狩人", GREEN))

S4_WHO = S("4-01-who", "ヒルダ", 2, 4, lambda w: [*cast_strip(CAST4),
    hilda(o=1.0),
    quote("色んな獣を狩るために世界中を旅してるんだ", "ヒルダ", 500, 220, 1280, size=38, L=0, o=w(0, "色んな", -0.4)),
    chip("クリアール山の部族の狩人", 500, 400, GOLD, size=38, L=0, o=w(0, "色んな", 0.6)),
    quote("この巨大な獣はあたしの前回の獲物だった……<br>今はあたしのトロフィーさ", "ヒルダ", 500, 490, 1280, size=36, L=1, o=w(1, "この巨大", -0.4)),
    chip("「獲物を指定されて……」", 160, 720, GREEN, size=38, L=2, o=w(2, "獲物を指定", -0.3)),
    chip("「それを狩り……」", 700, 720, GREEN, size=38, L=2, o=w(2, "それを狩り", -0.3)),
    chip("「それを殺す」", 1130, 720, RED, fg="#fff", size=38, L=2, o=w(2, "それを殺す", -0.3))])

S4_QUEST = S("4-02-quest", "クエスト「ヒルダの狩り」", 5, 6, lambda w: [
    game("クエスト「ヒルダの狩り」", 160, 220, 1600, size=44, quote="第一の偉大なる獣を倒せ」〜「第四の偉大なる獣を倒せ", L=0, o=max(1.0, w(0, "ゲームでは", -0.3)),
         se="plaque"),
    box("四匹の大きな獣を狩る", 160, 480, 1000, color=GREEN, size=52, L=0, o=w(0, "四匹", -0.3)),
    hilda(480, 180, x=1300, o=0.8),
    stamp("四匹とも！", 700, 680, size=54, L=1, o=0.2)])

S4_HUNT = S("4-03-hunt", "狩るたびに", 7, 9, lambda w: [
    row("一匹目", "「どうやらこの獣、あたしが<br>以前見た時よりも強くなっているように見える」", 220, GOLD, x=160, w=1600, L=0, o=w(0, "どうやら", -0.4)),
    row("二匹目", "「難易度を上げよう。次のは腕試しになるかもな」", 390, GOLD, x=160, w=1600, L=1, o=w(1, "難易度", -0.4)),
    row("三匹目", "「次の最後の獣は極めて凶暴だ」", 500, RED, x=160, w=1600, L=2, o=w(2, "次の最後", -0.4)),
    hilda(620, 100, w=260, L=0, o=0.6),
    chip("獣は、以前より強くなっている", 500, 680, RED, fg="#fff", size=40, L=0, o=w(0, "強くなって", 0.3), se="plaque")])

S4_DONE = S("4-04-done", "四匹そろう", 10, 10, lambda w: [
    hilda(),
    quote("あたしに言わせりゃ、<br>あんたはもう立派なトロフィー・ハンターだ！", "ヒルダ", 500, 220, 1280, size=38, L=0, o=w(0, "あたしに", -0.4)),
    stamp("クエスト完了", 1340, 490, size=54, color=GREEN, L=0, o=w(0, "終わる", 0.2)),
    game("", 160, 640, 1600, size=40, quote="偉大なる獣を追跡し倒した", head="ゲームでは (クエスト完了)", L=0, o=w(0, "クエストも", -0.3))])

S4_SPIRIT = S("4-05-spirit", "精霊様", 11, 13, lambda w: [
    hilda(),
    chip("ヒルダは、精霊様を信じてる？", 500, 230, PINK, size=42, L=0, o=1.0),
    stamp("ぜんぜん", 1420, 225, size=50, L=1, o=0.0),
    quote("あたしに言わせりゃ『精霊様』なんて出鱈目さ", "ヒルダ", 500, 350, 1280, size=38, L=1, o=w(1, "あたしに", -0.4)),
    quote("その精霊様は今どこにいるのさ？<br>あたしたちを助けに来てるかい？いないじゃないか！", "ヒルダ", 160, 600, 1600, size=36, L=2, o=0.3, fx="fade")])

S4_DREAM = S("4-06-dream", "ヒルダの夢", 14, 14, lambda w: [
    hilda(),
    chip("ヒルダの夢", 500, 230, GOLD, size=44, L=0, o=w(0, "夢", -0.3), se="plaque"),
    quote("強い戦士たちが、世界で最も危険な獣たちを探し出す。<br>最も危険な敵を殺すために競い合う", "ヒルダ", 500, 350, 1280, size=36, L=0,
          o=w(0, "強い戦士", -0.4))])

S4_SUM = S("4-07-sum", "", 15, 15, lambda w: [recap("ヒルダは獣を追う狩人<br>以前より強くなった大きな獣を、四匹狩るのがヒルダの筋", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_WHO, S4_QUEST, S4_HUNT, S4_DONE, S4_SPIRIT, S4_DREAM, S4_SUM]
