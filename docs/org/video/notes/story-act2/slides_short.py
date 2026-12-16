"""ショート: アクト 2 を 1 分で (縦 1080x1920、short-script.md の 11 行、ブラック 12-16 = オーナー「ショートも頼むわ」)。
作り方はアクト 1 のショート (story-act1/slides_short.py) と同じ。本編の部品 (kit.py の肖像・札・ボスの絵) を縦に組み直す。
台詞 z = ずんだもん、m = めたん。台詞は台本の表から読む (読みは reading-check-short.md)。
置き場は short_layout.py (決まり 8): 帯・見出し・絵は Z() の箱 (720x793 で組み ZK 倍して short_layout.PIC)・字幕 (compose.py)・2 人は字幕の下。
作り: build_all.py --short・voice.py --short・compose.py --short (run_short.sh)。"""

import base64
from pathlib import Path

from anim_lib import Slide, at_word
from kit import GOLD, GREEN, PINK, RED, P, box, chip, face, img_uri, quote, script, stamp, who_box
from short_layout import PIC, ZH, ZK, ZW

ROOT = Path(__file__).resolve().parents[5]
SC = script("short-script.md")
SAND = "#d8a048"
PURP = "#9a6ad0"


def Z(parts: list[str]) -> list[str]:
    """部品を 720x793 の箱に入れ、箱ごと ZK 倍して見出しと字幕の間 (short_layout.PIC) に出す (字も ZK 倍)。"""
    return [f'<div style="position:absolute;left:{PIC[0]}px;top:{PIC[1]}px;width:{ZW}px;height:{ZH}px;transform:scale({ZK});transform-origin:0 0">'
            + "".join(parts) + "</div>"]


def ZS(sid: str, head: str, a: int, b: int, build) -> Slide:  # noqa: ANN001
    ls = [SC[i] for i in range(a, b + 1)]
    return Slide(sid, "", head, ls, Z(build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead))))


def pic(name: str, x: int, y: int, w: int, h: int, color: str = GOLD, **kw) -> str:
    """場所の絵 (読み込み画面) を枠つきの札に。"""
    return P(f'<div style="width:{w}px;height:{h}px;border:4px solid {color};border-radius:18px;box-shadow:0 0 26px {color}55;'
             f'background:url({img_uri(f"video-act2/{name}.jpg")}) center/cover"></div>', x, y, **kw)


def _thumb() -> str:
    b = (ROOT / "video" / "output" / "story_act2-thumb" / "owner_final.jpg").read_bytes()
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(b).decode()}" style="width:632px;height:356px;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ: 王は一度死んだ英雄!?
SS_HOOK = ZS("s-01-hook", "王は<em>一度死んだ英雄</em>!?", 1, 2, lambda w: [
    face("", "ジャマンラ", "ファリドゥンの王", 200, 20, w=320, h=290, color=RED, file="bosses/act2_Jamanra_Risen.jpg", L=0, o=0.3, fx="up"),
    stamp("よみがえった！？", 140, 520, 60, L=0, o=w(0, "英雄", -0.1)),
    chip("アクト 2 を 1 分で", 155, 690, GOLD, size=50, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3・4 東の砂漠 → 味方のアサラ・敵のファリドゥン
SS_DESERT = ZS("s-02-desert", "東の砂漠<em>ヴァスティリ</em>", 3, 4, lambda w: [
    pic("caravan", 20, 10, 680, 300, color=SAND, L=0, o=1.0, fx="fade", out_L=1, out_o=-0.1),
    face("act_2_asala", "アサラ", "マラケスのリーダー", 20, 340, w=330, h=250, color=SAND, L=0, o=w(0, "アサラ", -0.3), out_L=1, out_o=-0.1),
    chip("味方になる", 390, 460, GREEN, size=48, L=0, o=w(0, "味方", -0.3), out_L=1, out_o=-0.1),
    box("ファリドゥン", 20, 30, 680, color=RED, size=68, sub="マラケスに置いていかれた人たちの民", L=1, o=0.1, se="plaque"),
    chip("その王が ジャマンラ", 130, 330, PURP, size=48, fg="#fff", L=1, o=w(1, "その王", -0.3))])

# 5・6 王をよみがえらせたのはオリアナ
SS_QUEEN = ZS("s-03-oriana", "よみがえらせたのは<em>オリアナ</em>", 5, 6, lambda w: [
    box("昔の英雄", 20, 30, 330, color=GOLD, size=56, sub="ジャマンラ", L=0, o=0.3),
    who_box("オリアナ", "伯爵夫人", 380, 10, w=320, h=260, L=0, o=w(0, "オリアナ", -0.3), fx="up"),
    chip("穢れの力で よみがえらせた", 60, 440, PINK, size=44, L=0, o=w(0, "穢れ", -0.3)),
    box("魔獣を育てさせる", 60, 560, 600, color=RED, size=56, L=0, o=w(0, "魔獣", -0.3), se="plaque", out_L=1, out_o=-0.1),
    stamp("また！", 240, 570, 72, L=1, o=0.1)])

# 7 砂嵐 → 牙・炎・水 → 角笛
SS_HORN = ZS("s-04-horn", "伝説の<em>角笛</em>", 7, 7, lambda w: [
    box("魔法の砂嵐", 20, 20, 680, color=RED, size=64, sub="王が道をふさぐ", L=0, o=1.0, se="plaque"),
    chip("牙", 60, 300, GOLD, size=64, L=0, o=w(0, "牙", -0.2)),
    chip("炎", 300, 300, RED, size=64, fg="#fff", L=0, o=w(0, "炎", -0.2)),
    chip("水", 540, 300, "#5aa0e0", size=64, L=0, o=w(0, "水", -0.2)),
    box("伝説の角笛", 60, 470, 600, color=GOLD, size=64, sub="嵐を晴らす", L=0, o=w(0, "伝説", -0.3))])

# 8・9 化け物になった王の最後
SS_LAST = ZS("s-05-last", "王の<em>最後</em>", 8, 9, lambda w: [
    face("", "アボミネーションの<br>ジャマンラ", "化け物の姿", 180, 30, w=360, h=330, color=RED, file="bosses/act2_Jamanra_Abom.png", L=0, o=0.3, fx="up",
         se="plaque"),
    quote("我は、真の戦士として死ぬ", "復活した王ジャマンラ", 20, 610, 680, size=44, L=0, o=w(0, "我は", -0.3))])

# 10・11 また逃げる → 本編へ
SS_END = ZS("s-06-end", "そして<em>また逃げる</em>", 10, 11, lambda w: [
    who_box("オリアナ", "魔獣を連れて", 200, 20, w=320, h=260, L=0, o=1.0, fx="fade", out_L=1, out_o=-0.1),
    chip("オリアナと魔獣は また逃げる", 75, 470, RED, size=44, fg="#fff", L=0, o=w(0, "また逃げ", -0.3), out_L=1, out_o=-0.1),
    P(_thumb(), 44, 60, L=1, o=0.1, fx="fade", d=0.6, se="title"),
    chip("フードをかぶった者の正体は？", 65, 470, PINK, size=44, L=1, o=w(1, "正体", -0.3)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=1, o=w(1, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_DESERT, SS_QUEEN, SS_HORN, SS_LAST, SS_END]
