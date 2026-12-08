"""3 章 フラクチャーまわり (script-v2.md の 3 章、15 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。字幕と顔に隠れる y 880 より下・左下には置かない。
動きの正 = currency-hover-ja.json の fracturingorb (4 個以上のモッドを持つレアのランダムなモッド 1 個をフラクチャーし固定)。"""

from anim_kit import P, arrow, big, cap, card, door, ic, lock, mystery, plq, xmark
from anim_lib import Slide, at_word
from slides_0 import stamp

CH = "③ フラクチャーまわり"
FR = "fracture"
DESC = "collarbone"  # 冒涜に使う深淵の骨 (アイコンの代わり)
TG_OLD = '<span style="position:static" class="tag">前</span>'
TG_NEW = '<span style="position:static" class="tag now">今</span>'
DSC = '<span style="color:#c77dff">冒涜 MOD</span>'


def mk(lines, sid):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid, head, lines, build, **kw) -> Slide:
    return Slide(sid, CH, head, lines, build(mk(lines, sid)), **kw)


def num(n: int, color: str = "#5fd068") -> str:
    return (f'<div class=serif style="width:60px;height:60px;border-radius:50%;background:{color};color:#111;font-size:38px;font-weight:900;'
            f'display:flex;align-items:center;justify-content:center;box-shadow:0 0 18px {color}">{n}</div>')


S3_DOOR = Slide("3-01-door", "", "", [("m", "3 つ目はフラクチャーまわり。決まりが 3 つ変わるわ。", "章の扉")],
                door("③", "フラクチャーまわり", "決まりが 3 つ変わる", [FR, DESC, "essence_breach"]))

_orb = [("z", "フラクチャーって、さっきの消えない MOD のことなのだ？", "「消えない MOD」"),
        ("m", "そう。それを作る代表がフラクチャーオーブ。レアの装備に付いている MOD を、ランダムに 1 つ固定するカレンシーよ。",
         "フラクチャーオーブ → ランダムな 1 行に鍵"),
        ("m", "狙いの MOD が固定できたら、あとで残りを何度作り直しても、その MOD は消えないの。", "ほかの行が変わっても固定の行は残る"),
        ("z", "当たりが固定されたら最高なのだ！", "「最高！」の判子")]
S3_ORB = S("3-02-orb", "フラクチャーオーブ", _orb, lambda w: [
    cap("フラクチャー ＝ 消えない MOD", 110, 240, 1000, L=0, o=w(0, "消えない", -0.2), fx="down", out_L=1),
    ic(FR, 220, 1080, 250, L=1, o=w(1, "フラクチャーオーブ", -0.3), fx="spin", pulse=True),
    plq("フラクチャーオーブ", 1330, 300, 500, L=1, o=w(1, "フラクチャーオーブ", 0.3), fx="right", se="plaque"),
    big("レアの装備の MOD を<br><b>ランダムに 1 つ固定</b>", 1080, 500, 800, L=1, o=w(1, "ランダムに", -0.2), fx="up"),
    card("装備 (レア)", [dict(old=("MOD 1", "m"), new=("別の MOD", "w"), L=2, o=w(2, "何度", -0.2), lock=False, fr=False),
                       dict(old=("狙いの MOD", "m"), new=("狙いの MOD", "g"), L=1, o=w(1, "固定", -0.3), lock=True),
                       dict(old=("MOD 3", "m"), new=("別の MOD", "w"), L=2, o=w(2, "何度", 0.2), lock=False, fr=False),
                       dict(old=("MOD 4", "m"), new=("別の MOD", "w"), L=2, o=w(2, "何度", 0.6), lock=False, fr=False)],
         110, 330, 760, L=1, o=0.2, fx="left"),
    stamp("最高！", 1300, 720, 64, L=3, o=w(3, "最高", -0.3), fx="zoom", d=0.45)])

_rule = [("m", "前は、MOD が 4 つ以上付いていれば使えたの。1.0.0 では「フラクチャーできる MOD」が 4 つ以上要るようになるわ。",
          "前: MOD 4 つ以上 → 今: フラクチャーできる MOD 4 つ以上"),
         ("z", "フラクチャーできない MOD なんてあるのだ？", "「？」"),
         ("m", "冒涜 MOD よ。冒涜 MOD には「フラクチャーできない」と書かれるようになったの。", "冒涜の骨、冒涜 MOD の行に「フラクチャーできない」")]
S3_RULE = S("3-03-rule", "使える条件が変わる", _rule, lambda w: [
    P(TG_OLD, 110, 250, L=0, o=0.2, fx="pop"),
    big("MOD が <b>4 つ以上</b>", 230, 236, 900, L=0, o=w(0, "4 つ以上", -0.3), fx="left"),
    P(TG_NEW, 110, 380, L=0, o=w(0, "1.0.0", -0.1), fx="zoom"),
    big("<b>フラクチャーできる</b> MOD が <b>4 つ以上</b>", 230, 366, 1600, L=0, o=w(0, "フラクチャーできる", -0.3), fx="left", se="plaque"),
    P(mystery(160), 1500, 520, L=1, o=0.2, fx="zoom", out_L=2),
    ic(DESC, 180, 110, 540, L=2, o=w(2, "冒涜 MOD", -0.3), fx="spin"),
    card("装備 (レア)", [("MOD 1", "m"), (DSC + '<span style="color:#ff7a6a;font-size:.8em;margin-left:24px">フラクチャーできない</span>', "w")],
         340, 530, 1000, L=2, o=w(2, "書かれる", -0.4), fx="up")])

_cnt = [("m", "つまり、冒涜 MOD は 4 つの数に入らないの。MOD が 4 つでも、そのうち 1 つが冒涜 MOD なら、フラクチャーオーブは使えないわ。",
         "4 行の装備、数えると 3 → フラクチャーオーブに ✕"),
        ("z", "冒涜とフラクチャーの順番は、気をつけるのだ。", "「順番に注意」の判子")]
S3_CNT = S("3-04-count", "冒涜 MOD は<em>数に入らない</em>", _cnt, lambda w: [
    card("装備 (レア)", [("MOD 1", "m"), ("MOD 2", "m"), ("MOD 3", "m"), (DSC, "w")], 110, 290, 760, L=0, o=0.2, fx="left"),
    *[P(num(i + 1), 900, 392 + i * 88, L=0, o=w(0, "4 つでも", -0.6 + i * 0.25), fx="pop") for i in range(3)],
    P(num(0, "#6f675b").replace(">0<", ">✕<"), 900, 656, L=0, o=w(0, "そのうち", 0.1), fx="zoom"),
    big("数えると <b>3 つ</b>", 1060, 330, 760, L=0, o=w(0, "そのうち", 0.3), fx="right"),
    ic(FR, 170, 1080, 500, L=0, o=w(0, "フラクチャーオーブ", -0.3), fx="spin"),
    xmark(1060, 480, 210, 210, L=0, o=w(0, "使えない", -0.2)),
    P('<div class=serif style="font-size:52px;font-weight:900;color:#ff7a6a;text-shadow:0 3px 0 #000">使えない</div>', 1320, 550,
      L=0, o=w(0, "使えない"), fx="right"),
    stamp("順番に注意！", 1200, 740, 54, L=1, o=w(1, "気をつける", -0.3), fx="zoom", d=0.45)])

_breach = [("m", "最後はブリーチのエッセンス。宝飾品に付く「品質の最大値 +20%」が、フラクチャー MOD として付くようになったわ。",
            "ブリーチのエッセンス、宝飾品、「品質の最大値 +20%」の行に鍵"),
           ("z", "フラクチャーで付くと、どうなるのだ？", "「？」"),
           ("m", "付いたら、他のクラフトをしても消えずに残り続けるわ。", "ほかの行が変わってもその行は残る")]
S3_BREACH = S("3-05-breach", "ブリーチのエッセンス", _breach, lambda w: [
    ic("essence_breach", 200, 110, 250, L=0, o=w(0, "ブリーチのエッセンス", -0.3), fx="spin", pulse=True),
    plq("ブリーチのエッセンス", 340, 300, 560, L=0, o=w(0, "ブリーチのエッセンス", 0.3), fx="right", se="plaque"),
    ic("Amulets_Basetypes_AmberAmulet", 130, 1060, 260, L=0, o=w(0, "宝飾品", -0.2), fx="pop"),
    ic("Rings_Basetypes_GoldRing", 130, 1210, 260, L=0, o=w(0, "宝飾品", 0.1), fx="pop"),
    P('<div class=serif style="font-size:44px;font-weight:900;color:#f0e2bd">＝ 宝飾品</div>', 1370, 300, L=0, o=w(0, "宝飾品", 0.3), fx="right"),
    card("アミュレット (レア)", [dict(old=("MOD 1", "m"), new=("別の MOD", "w"), L=2, o=w(2, "他のクラフト"), lock=False, fr=False),
                            dict(old=("品質の最大値 +20%", "w"), new=("品質の最大値 +20%", "g"), L=0, o=w(0, "フラクチャー MOD", -0.2), lock=True),
                            dict(old=("MOD 3", "m"), new=("別の MOD", "w"), L=2, o=w(2, "他のクラフト", 0.4), lock=False, fr=False)],
         110, 480, 900, L=0, o=w(0, "品質", -0.6), fx="up"),
    P(mystery(150), 1300, 520, L=1, o=0.1, fx="zoom", out_L=2),
    cap("消えずに 残り続ける", 1100, 560, 700, L=2, o=w(2, "消えずに", -0.2), fx="up")])

_unk = [("z", "フラクチャー MOD がもうある装備に、フラクチャーオーブは使えるのだ？", "フラクチャー MOD の付いた装備 + オーブ → ？"),
        ("m", "そういう細かい組み合わせは、実装されたら色々試してみる予定よ。", "「実装されたら試す」の判子")]
S3_UNK = S("3-06-unknown", "フラクチャー MOD がもうあったら？", _unk, lambda w: [
    card("アミュレット (レア)", [("MOD 1", "m"), ("品質の最大値 +20%", "g"), ("MOD 3", "m"), ("MOD 4", "m")], 110, 290, 760, L=0, o=0.2, fx="left"),
    P(lock(60), 790, 474, L=0, o=0.6, fx="down"),
    ic(FR, 200, 920, 330, L=0, o=w(0, "フラクチャーオーブ", -0.3), fx="spin", pulse=True),
    arrow(1140, 380, L=0, o=w(0, "使える", -0.3)),
    P(mystery(220), 1320, 300, L=0, o=w(0, "使える"), fx="zoom"),
    stamp("実装されたら試す！", 1000, 640, 56, L=1, o=w(1, "色々試して", -0.2), fx="zoom", d=0.45)])

SLIDES = [S3_DOOR, S3_ORB, S3_RULE, S3_CNT, S3_BREACH, S3_UNK]
