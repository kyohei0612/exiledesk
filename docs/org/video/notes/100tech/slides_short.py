"""ショート: 骨の壁は 1.0 で使えない (縦 1080x1920、short-script.md の 10 行、オーナー 12-09「ショートおｋそれで」)。
章 1 (slides_1.py) の部品を縦に組み直す。台詞 z = ずんだもん、m = めたん。台詞は台本のまま (読みは reading-check-short.md)。
置き場は前のショート (683-craft/slides_short.py) と同じ: 上の帯 y 0〜96・見出し y 112〜・絵は Z() の箱 (720x793 で組み 1.5 倍して
x 0〜1080・y 250〜1440)・字幕 y 1452〜1692 (compose.py の SHORT_TELOP)・2 人は一番下で顔だけ。
作り: V683_SHORT=1 (build_all.py --short・voice.py --short・compose.py --short)。"""

import base64
from pathlib import Path

from anim_kit import P, card, ic, plq, xmark
from anim_lib import Slide, at_word
from kit100 import stamp, tag, v10

ROOT = Path(__file__).resolve().parents[5]
FR, JAW, RIB, EX = "fracture", "jawbone", "rib", "exalt"
DSC = '<span style="color:#c77dff">未発現の冒涜 ？</span>'
CX, CW = 40, 640  # カードの左と幅 (箱 720 の中。1.5 倍で x 60〜1020 = 画面の枠 40 より内)


def mk(lines, sid):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def serif(text: str, size: int, color: str = "#f0e2bd", align: str = "center") -> str:
    return (f'<div class=serif style="font-size:{size}px;font-weight:900;color:{color};text-align:{align};'
            f'line-height:1.3;text-shadow:0 3px 0 #000">{text}</div>')


ZW, ZH, ZTOP, ZK = 720, 793, 250, 1.5


def Z(parts: list[str]) -> list[str]:
    """部品を 720x793 の箱に入れ、箱ごと 1.5 倍して縦の画面の幅いっぱい (y 250〜1440) に出す (字も 1.5 倍)。"""
    return [f'<div style="position:absolute;left:0;top:{ZTOP}px;width:{ZW}px;height:{ZH}px;transform:scale({ZK});transform-origin:0 0">'
            + "".join(parts) + "</div>"]


def ZS(sid, head, lines, build) -> Slide:
    return Slide(sid, "", head, lines, Z(build(mk(lines, sid))))


def row_y(i: int) -> int:
    """カード (y 30) の i 行目の上端。"""
    return 30 + 95 + 88 * i


# 1・2 つかみ: 骨の壁は 1.0 で ✕
_hook = [("z", "フラクチャーの「骨の壁」、1.0 では使えなくなるのだ！", "見出し・骨の壁のカードに ✕ の判子"),
         ("m", "1.0 より前の骨の壁から見ていくわね。", "カードが元の色に戻る")]
SS_HOOK = ZS("s-01-hook", "<em>骨の壁</em>は 1.0 で使えない", _hook, lambda w: [
    card("装備 (レア)", [("狙いの MOD", "g"), ("外れの MOD", "m"), ("外れの MOD", "m"), (DSC, "w")], CX, 30, CW, L=0, o=0.1, fx="up"),
    ic(FR, 170, 70, 520, L=0, o=w(0, "フラクチャー", -0.2), fx="pop", out_L=1, out_o=-0.1),
    v10(290, 520, L=0, o=w(0, "1.0", -0.2), out_L=1, out_o=-0.1),
    stamp("使えない ✕", 290, 640, 52, L=0, o=w(0, "使えなく", -0.2), out_L=1, out_o=-0.1),
    P(serif("1.0 より前の骨の壁から", 54), 0, 580, 720, L=1, o=w(1, "1.0 より前", 0.1), fx="up")])

# 3〜5 今の骨の壁 (1/4 → 1/3)
_wall = [("m", "外れの 1 つの代わりに、骨、つまり顎骨や肋骨みたいな冒涜のカレンシーで、冒涜の MOD を付けておくの。発現はさせないでね。",
          "外れの 1 行が冒涜の行に替わる。顎骨・肋骨"),
         ("m", "でも冒涜の MOD は、フラクチャーでは固定されないの。", "冒涜の行に「固定されない」の札"),
         ("m", "だから選ばれるのは残りの 3 つ。狙いが固定される確率は 3 分の 1 に上がるわ。", "「1/4 → 1/3」の札")]
SS_WALL = ZS("s-02-wall", "骨の壁 = 冒涜で <em>4 つ目</em>", _wall, lambda w: [
    card("装備 (レア)", [("狙いの MOD", "g"), ("外れの MOD", "m"), ("外れの MOD", "m"),
                       dict(old=("外れの MOD", "m"), new=(DSC, "w"), L=0, o=w(0, "冒涜の MOD", -0.6), lock=False, fr=False)],
         CX, 30, CW, L=0, o=0.1, fx="fade"),
    ic(JAW, 150, 120, 520, L=0, o=w(0, "顎骨", -0.3), fx="pop", out_L=1, out_o=-0.1),
    ic(RIB, 150, 440, 520, L=0, o=w(0, "肋骨", -0.3), fx="pop", out_L=1, out_o=-0.1),
    P(serif("発現させない", 48, "#c77dff"), 0, 690, 720, L=0, o=w(0, "発現は", -0.2), fx="fade", out_L=1, out_o=-0.1),
    P(f'<div style="width:{CW - 8}px;height:88px;background:rgba(11,8,7,.6)"></div>', CX + 4, row_y(3), L=1, o=w(1, "固定されない", -0.2),
      fx="fade", ok="薄める幕 (冒涜の行の上)"),
    plq("<b>✕</b> 固定されない", 170, 540, None, L=1, o=w(1, "固定されない", -0.3), fx="up", out_L=2, out_o=-0.1),
    P(serif("<span style='color:#9a8f7c'>1/4</span> → <span style='color:#ffd36b;font-size:1.5em'>1/3</span>", 64), 0, 540, 720,
      L=2, o=w(2, "3 分の 1", -0.3), fx="fade", se="plaque"),
    P(serif("狙いが固定される確率", 40), 0, 700, 720, L=2, o=w(2, "狙いが", -0.1), fx="fade")])

# 6〜8 1.0 では打てなくなる
_v10 = [("m", "ところが 1.0 では、フラクチャーオーブの条件が「フラクチャーできる MOD が 4 つ以上」に変わるの。", "「1.0」・条件の札"),
        ("z", "冒涜はフラクチャーできないから…。", "冒涜の行が暗くなる"),
        ("m", "数に入らない。この形だと 3 つしか無いから、フラクチャーオーブそのものが使えないわ。", "フラクチャーオーブに ✕・「打てない」")]
SS_V10 = ZS("s-03-v10", "1.0 では<em>打てなくなる</em>", _v10, lambda w: [
    card("装備 (レア)", [("狙いの MOD", "g"), ("外れの MOD", "m"), ("外れの MOD", "m"), (DSC, "w")], CX, 30, CW, t=0.0, fx="fade", d=0.3),
    v10(40, 530, L=0, o=w(0, "1.0", -0.2), out_L=2, out_o=-0.1),
    P(serif("<span style='color:#ffd36b'>フラクチャーできる</span><br>MOD が 4 つ以上", 44, align="left"), 210, 510, 480,
      L=0, o=w(0, "フラクチャーできる", -0.1), fx="fade", out_L=2, out_o=-0.1),
    P(f'<div style="width:{CW - 8}px;height:88px;background:rgba(11,8,7,.7)"></div>', CX + 4, row_y(3), L=1, o=w(1, "できない", -0.3),
      fx="fade", ok="暗くする幕 (冒涜の行の上)"),
    tag("数えない", 440, row_y(3) + 20, "#e0503a", "#fff", 34, L=1, o=w(1, "できない", 0.0), fx="pop", ok="冒涜の行の上の札"),
    ic(FR, 170, 70, 540, L=2, o=w(2, "3 つしか", -0.3), fx="pop"),
    xmark(70, 540, 170, 170, L=2, o=w(2, "使えない", -0.2), ok="アイコンに打つ ✕", fx="pop"),
    stamp("打てない", 330, 590, 60, L=2, o=w(2, "使えない", 0.2))])

# 9・10 代わり → 本編へ
_alt = [("m", "4 つ目は高貴なオーブで普通の MOD を足すの。確率は 4 分の 1 に戻るけど、ちゃんと打てるわ。", "高貴なオーブ → 4 つ目の行。1/4"),
        ("z", "ほかの小ネタが 1.0 で使えるかは、本編で解説しているのだ！", "本編のサムネと「本編はこちら」")]


def _thumb() -> str:
    b = (ROOT / "video" / "output" / "100tech_thumb.jpg").read_bytes()
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(b).decode()}" style="width:632px;height:356px;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


SS_ALT = ZS("s-04-alt", "1.0 の代わり = <em>高貴なオーブ</em>", _alt, lambda w: [
    card("装備 (レア)", [("狙いの MOD", "g"), ("外れの MOD", "m"), ("外れの MOD", "m"),
                       dict(old=("(空き)", "d"), new=("外れの MOD", "m"), L=0, o=w(0, "普通の MOD", -0.3), lock=False, fr=False)],
         CX, 30, CW, L=0, o=0.1, fx="fade", out_L=1, out_o=-0.1),
    ic(EX, 150, 70, 540, L=0, o=w(0, "高貴なオーブ", -0.4), fx="pop", out_L=1, out_o=-0.1),
    P(serif("確率 <span style='color:#ffd36b;font-size:1.4em'>1/4</span><br>でも<span style='color:#5fd068'>打てる</span>", 52, align="left"),
      260, 540, 440, L=0, o=w(0, "4 分の 1", -0.3), fx="right", se="plaque", out_L=1, out_o=-0.1),
    P(_thumb(), 40, 100, L=1, o=0.1, fx="fade", d=0.6, se="title"),
    plq("<span style='font-size:50px'>▶ 本編は関連動画から</span>", 60, 580, 600, L=1, o=w(1, "本編", -0.2), fx="up", pulse=True,
        style="text-align:center")])

SLIDES = [SS_HOOK, SS_WALL, SS_V10, SS_ALT]
