"""章 1 骨の壁 (script-ch1.md、18 行)。台詞 z = ずんだもん、m = めたん。台詞は台本 (オーナー OK 済み) のまま。
部品は「行 L の o 秒後」に出る。字幕と顔に隠れる y 880 より下・左下には置かない。
動きの正 = engine.md E-42 (1.0 のフラクチャーは「フラクチャーできる MOD が 4 つ以上」、冒涜は数えない)・E-41 (冒涜は固定されない)。
骨の壁 = 今は 1/4 → 1/3 (オーナーの小ネタ P5)。"""

from anim_kit import P, big, card, door, ic, plq, struck, xmark
from anim_lib import Slide, at_word

CH = "① 骨の壁"
RED = "#c0392b"  # 章 1 の色 (outline.md「章の切り替わり」)
FR, JAW, RIB, EX = "fracture", "jawbone", "rib", "exalt"
DSC = '<span style="color:#c77dff">未発現の冒涜 ？</span>'
CX, CY, CW = 200, 280, 780  # カードの左上と幅 (数字の丸はカードの左に置く)


def row_y(i: int) -> int:
    """カードの i 行目 (0 から) の上端の y。見出しの帯 約 95px + 行 88px。"""
    return CY + 95 + 88 * i


def mk(lines, sid):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid, head, lines, build, **kw) -> Slide:
    return Slide(sid, CH, head, lines, build(mk(lines, sid)), **kw)


def num(n: int | str, color: str = "#5fd068") -> str:
    return (f'<div class=serif style="width:60px;height:60px;border-radius:50%;background:{color};color:#111;font-size:38px;font-weight:900;'
            f'display:flex;align-items:center;justify-content:center;box-shadow:0 0 18px {color}">{n}</div>')


def blink(i: int, L: int, o: float) -> str:
    """i 行目を一瞬光らせる枠 (フラクチャーが選ぶ行を順に指す)。"""
    return P(f'<div style="width:{CW - 52}px;height:84px;border:5px solid #ffd36b;box-shadow:0 0 30px #ffd36b,inset 0 0 24px rgba(255,211,107,.5)"></div>',
             CX + 26, row_y(i) + 2, L=L, o=o, fx="fade", d=0.15, out_L=L, out_o=o + 0.35, ok="光る枠 (行の上に重ねる)")


def frac_tag(text: str, **kw) -> str:
    """狙いの行の右に付く確率の札。"""
    return P(f'<div class=serif style="font-size:46px;font-weight:900;color:#111;background:#ffd36b;padding:4px 20px;border-radius:10px;'
             f'box-shadow:0 0 24px #ffd36b">{text}</div>', CX + CW + 30, row_y(0) + 8, **kw)


def wipe_band() -> str:
    """章の切り替わり: 章の色の帯が右から左へ横切る (扉の出る前)。前の章の絵の左抜けは 1 本につなぐ時に足す。"""
    return P(f'<div style="width:1920px;height:300px;background:linear-gradient(90deg,{RED}00,{RED} 15%,#e0503a 50%,{RED} 85%,{RED}00);'
             'box-shadow:0 0 80px rgba(224,80,58,.6)"></div>', 0, 330, t=0.0, fx="sweep", d=0.8)


# --- 1・2 行: 章の扉 ---
_door = [("m", "まずはフラクチャーの小ネタ、骨の壁からよ。",
          "【トランジション】章の色 (赤) の帯が横切る → 章の扉「1 骨の壁」。フラクチャーオーブと骨のアイコン"),
         ("z", "さっきのやつなのだ！", "(扉のまま)")]
S1_DOOR = Slide("1-01-door", "", "", _door, [wipe_band(), *door("1", "骨の壁", "フラクチャーの小ネタ", [FR, JAW, RIB])])

# --- 3〜9 行: 今の骨の壁 (1/4 → 1/3) ---
_wall = [("m", "おさらいね。フラクチャーオーブは、MOD が 4 つ以上あるレアに使えて、ランダムに 1 つを固定するオーブよ。",
          "カード (レア、狙い 1・外れ 3)。フラクチャーオーブ。4 行が順に光る → 狙いの行に「1/4」"),
         ("z", "狙いの MOD が固定される確率は 4 分の 1 なのだ。", "右に大きく「固定の確率 1/4」"),
         ("m", "そこで骨の壁。外れの 1 つの代わりに、骨、つまり顎骨や肋骨みたいな冒涜のカレンシーで、冒涜の MOD を付けておくの。発現はさせないでね。",
          "外れの 1 行が崩れ、顎骨・肋骨が飛んできて「未発現の冒涜 ？」の行が入る"),
         ("z", "冒涜も MOD の数に入るから、これで 4 つなのだ。", "4 行の左に 1・2・3・4 の数字が順に付く"),
         ("m", "そう。でも冒涜の MOD は、フラクチャーでは固定されないの。", "冒涜の行に「固定されない」の札。冒涜の行が薄くなる"),
         ("m", "だから選ばれるのは残りの 3 つ。狙いが固定される確率は 3 分の 1 に上がるわ。",
          "残りの 3 行が順に光る → 狙いの行の札が「1/3」に。右に「1/4 → 1/3」"),
         ("z", "外れ MOD を 1 つ減らしたのと同じなのだ！", "(前の絵のまま)")]
S1_WALL = S("1-02-wall", "骨の壁 = 冒涜で <em>4 つ目</em> を埋める", _wall, lambda w: [
    card("装備 (レア)", [("狙いの MOD", "g"), ("外れの MOD", "m"), ("外れの MOD", "m"),
                       dict(old=("外れの MOD", "m"), new=(DSC, "w"), L=2, o=w(2, "冒涜の MOD", -0.6), lock=False, fr=False)],
         CX, CY, CW, L=0, o=0.2, fx="left"),
    ic(FR, 200, 1180, 250, L=0, o=w(0, "フラクチャーオーブ", -0.3), fx="spin", pulse=True),
    big("MOD が <b>4 つ以上</b> のレアの<br><b>ランダムに 1 つ</b>を固定", 1100, 470, 760, L=0, o=w(0, "ランダムに", -0.3), fx="up", out_L=1),
    *[blink(i, 0, w(0, "ランダムに", 0.4) + i * 0.4) for i in range(4)],
    frac_tag("1/4", L=0, o=w(0, "固定する", 0.2), fx="pop", out_L=5, out_o=w(5, "3 分の 1", -0.4)),
    big("固定の確率 <b style='font-size:1.6em'>1/4</b>", 1100, 470, 760, L=1, o=w(1, "4 分の 1", -0.3), fx="up", out_L=2),
    ic(JAW, 150, 1120, 470, L=2, o=w(2, "顎骨", -0.3), fx="pop", out_L=3),
    ic(RIB, 150, 1330, 470, L=2, o=w(2, "肋骨", -0.3), fx="pop", out_L=3),
    plq("冒涜のカレンシー (骨)", 1100, 640, 640, L=2, o=w(2, "冒涜のカレンシー", -0.2), fx="right", out_L=3),
    plq("発現させない", 1100, 770, 640, L=2, o=w(2, "発現は", -0.2), fx="fade", out_L=3),
    *[P(num(i + 1), CX - 80, row_y(i) + 14, L=3, o=w(3, "4 つ", -1.2 + i * 0.3), fx="pop") for i in range(4)],
    P(f'<div style="width:{CW - 8}px;height:88px;background:rgba(11,8,7,.6)"></div>', CX + 4, row_y(3), L=4, o=w(4, "固定されない", -0.2), fx="fade", ok="薄める幕 (冒涜の行の上)"),
    plq("<b>✕</b>固定されない", CX + CW + 20, row_y(3) + 4, L=4, o=w(4, "固定されない", -0.3), fx="right"),
    *[blink(i, 5, w(5, "残りの 3 つ", 0.2) + i * 0.4) for i in range(3)],
    frac_tag("1/3", L=5, o=w(5, "3 分の 1", 0.2), fx="pop"),
    big("<span style='color:#9a8f7c'>1/4</span> → <b style='font-size:1.6em'>1/3</b>", 1180, 480, 640, L=5, o=w(5, "上がる", -0.4), fx="fade"),
    plq("外れが 1 つ減ったのと同じ", 1100, 760, 720, L=6, o=w(6, "減らした", -0.4), fx="fade")])

# --- 10〜14 行: 1.0 では打てなくなる ---
_v10 = [("m", "ところが 1.0 では、フラクチャーオーブの条件が「フラクチャーできる MOD が 4 つ以上」に変わるの。",
         "「1.0」の札が上から降りる。条件の札「MOD が 4 つ以上」が消され「フラクチャーできる MOD が 4 つ以上」"),
        ("z", "冒涜はフラクチャーできないから…。", "冒涜の行の数字「4」が外れ、1・2・3 だけ残る"),
        ("m", "数に入らない。この形だと 3 つしか無いから、フラクチャーオーブそのものが使えないわ。",
         "フラクチャーオーブが灰色になり ✕。札「打てない」"),
        ("z", "確率が下がるんじゃなくて、打てなくなるのだ…！", "(前の絵のまま)"),
        ("m", "1.0 では冒涜の MOD に「フラクチャーできない」とはっきり書かれるようにもなるわ。",
         "冒涜の行に「フラクチャーできない」の字が浮かぶ")]
_cant = '<span style="color:#ff7a6a;font-size:.72em;margin-left:18px" data-fx="fade" data-d="0.6" data-l="4" data-o="{o}">フラクチャーできない</span>'
S1_V10 = S("1-03-v10", "1.0 では<em>打てなくなる</em>", _v10, lambda w: [
    card("装備 (レア)", [("狙いの MOD", "g"), ("外れの MOD", "m"), ("外れの MOD", "m"),
                       (DSC + _cant.format(o=w(4, "フラクチャーできない", -0.3)), "w")], CX, CY, CW, t=0.0, fx="fade", d=0.3),
    P(f'<div style="width:{CW - 8}px;height:88px;background:rgba(11,8,7,.45)"></div>', CX + 4, row_y(3), t=0.0, fx="fade", d=0.3, ok="薄める幕 (冒涜の行の上)"),
    *[P(num(i + 1), CX - 80, row_y(i) + 14, t=0.0, fx="fade", d=0.3) for i in range(3)],
    P(num(4), CX - 80, row_y(3) + 14, t=0.0, fx="fade", d=0.3, out_L=1, out_o=w(1, "できない", -0.4)),
    P(f'<div class=serif style="font-size:64px;font-weight:900;color:#fff;background:{RED};padding:2px 34px;border:4px solid #ffd777;'
      'box-shadow:0 0 30px #e0503a">1.0</div>', 1100, 230, L=0, o=w(0, "1.0", -0.2), fx="down"),
    P(struck("MOD が 4 つ以上", L=0, o=w(0, "フラクチャーできる", -0.2)), 1100, 370, cls="big", L=0, o=w(0, "条件", -0.3), fx="right",
      style="font-size:52px;font-weight:900;color:#9a8f7c"),
    P('<div class=big style="font-size:52px"><b>フラクチャーできる</b> MOD が<br>4 つ以上</div>', 1100, 450, 760,
      L=0, o=w(0, "フラクチャーできる", 0.1), fx="up", pulse=True),
    ic(FR, 170, 1150, 660, L=2, o=w(2, "3 つしか", -0.3), fx="pop"),
    P('<div style="width:170px;height:170px;border-radius:50%;background:rgba(40,40,40,.7);mix-blend-mode:saturation"></div>', 1150, 660,
      L=2, o=w(2, "使えない", -0.4), fx="fade", ok="アイコンを灰色にする幕"),
    xmark(1150, 660, 170, 170, L=2, o=w(2, "使えない", -0.2), ok="アイコンに打つ ✕", fx="pop"),
    P('<div class=serif style="display:inline-block;transform:rotate(-8deg);border:6px solid #e0503a;color:#ff6a4a;font-size:56px;font-weight:900;'
      'padding:6px 22px;background:rgba(40,8,4,.75);box-shadow:0 0 30px rgba(224,80,58,.6)">打てない</div>', 1400, 700,
      L=2, o=w(2, "使えない", 0.2), fx="pop", d=0.45)])

# --- 15〜18 行: 1.0 での代わり ---
_alt = [("z", "じゃあ、1.0 ではどうすればいいのだ？", "カードが狙い 1・外れ 2・空き 1 の形に戻る"),
        ("m", "4 つ目は高貴なオーブで普通の MOD を足すの。確率は 4 分の 1 に戻るけど、ちゃんと打てるわ。",
         "高貴なオーブが飛んできて、空きに外れの行が入る。フラクチャーオーブ。狙いの行に「1/4」。「代わり」の札"),
        ("m", "平均で 3 回で済んでいた所が 4 回になる、と思っておくといいわね。", "横の棒 2 本: 今 3 回・1.0 4 回"),
        ("z", "骨の壁は ✕、代わりは高貴なオーブで 4 つ目なのだ。覚えたのだ！", "章の終わりの札: 骨の壁 ✕ / 代わり: 高貴なオーブで 4 つ目 (1/4)")]


def bar(label: str, n: int, y: int, color: str, **kw) -> str:
    return P(f'<div style="display:flex;align-items:center;gap:20px"><div class=serif style="width:150px;font-size:44px;font-weight:900">{label}</div>'
             f'<div style="width:{n * 130}px;height:64px;background:{color};box-shadow:0 0 20px {color}"></div>'
             f'<div class=serif style="font-size:52px;font-weight:900;color:#ffd36b">{n} 回</div></div>', 1060, y, fx="fade", d=0.8, **kw)


S1_ALT = S("1-04-alt", "1.0 での代わり = <em>高貴なオーブ</em>で 4 つ目", _alt, lambda w: [
    card("装備 (レア)", [("狙いの MOD", "g"), ("外れの MOD", "m"), ("外れの MOD", "m"),
                       dict(old=("(空き)", "d"), new=("外れの MOD", "m"), L=1, o=w(1, "普通の MOD", -0.3), lock=False, fr=False)],
         CX, CY, CW, L=0, o=0.2, fx="left", out_L=3, out_o=w(3, "覚えた", -0.6)),
    ic(EX, 160, 1150, 300, L=1, o=w(1, "高貴なオーブ", -0.4), fx="spin", out_L=2),
    ic(FR, 160, 1350, 300, L=1, o=w(1, "ちゃんと打てる", -0.4), fx="pop", out_L=2),
    frac_tag("1/4", L=1, o=w(1, "4 分の 1", -0.2), fx="pop", out_L=3, out_o=w(3, "覚えた", -0.6)),
    plq("代わり", 1560, 330, L=1, o=w(1, "ちゃんと打てる", 0.1), fx="right", out_L=2),
    bar("1.0 前", 3, 520, "#5fd068", L=2, o=w(2, "3 回", -0.3), out_L=3, out_o=w(3, "覚えた", -0.6)),
    bar("1.0", 4, 640, "#e0503a", L=2, o=w(2, "4 回", -0.3), out_L=3, out_o=w(3, "覚えた", -0.6)),
    P('<div class=plq style="font-size:60px;line-height:1.6;text-align:center;padding:30px 50px"><span data-term="P5">骨の壁</span> <b style="font-size:1.2em">✕</b><br>'
      '代わり: 高貴なオーブで 4 つ目 <span style="color:#ffd36b">(1/4)</span></div>', 360, 330, 1200,
      L=3, o=w(3, "覚えた", 0.1), fx="zoom", se="plaque")])

SLIDES = [S1_DOOR, S1_WALL, S1_V10, S1_ALT]
