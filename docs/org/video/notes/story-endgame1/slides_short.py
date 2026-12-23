"""ショート: 結局アービターって何者!? 二体の番人を 1 分で (縦 1080x1920、short-script.md の 13 行。オーナー 12-23「ショートもね」)。
作り方はアクト 6 のショート (story-act6/slides_short.py) と同じ。本編の部品 (kit.py の肖像・札) を縦に組み直す。
置き場は short_layout.py (決まり 8): 帯・見出し・絵は Z() の箱 (720x793 で組み ZK 倍して short_layout.PIC)・字幕 (compose.py)・2 人は字幕の下。
作り: build_all.py --short・voice.py --short・compose.py --short (run_short.sh)。"""

import base64
from pathlib import Path

from anim_lib import Slide, at_word
from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, quote, script, stamp
from short_layout import PIC, ZH, ZK, ZW

ROOT = Path(__file__).resolve().parents[5]
HERE = Path(__file__).parent
SC = script("short-script.md")
PURP = "#9a6ad0"
ASH = "video-endgame/bosses/eg_ArbiterAsh.jpg"
BUST = "video-endgame/bosses/eg_ArbiterDivinity_bust.png"
DORY = "act_4_doryani"


def Z(parts: list[str]) -> list[str]:
    """部品を 720x793 の箱に入れ、箱ごと ZK 倍して見出しと字幕の間 (short_layout.PIC) に出す (字も ZK 倍)。"""
    return [f'<div style="position:absolute;left:{PIC[0]}px;top:{PIC[1]}px;width:{ZW}px;height:{ZH}px;transform:scale({ZK});transform-origin:0 0">'
            + "".join(parts) + "</div>"]


def ZS(sid: str, head: str, a: int, b: int, build) -> Slide:  # noqa: ANN001
    ls = [SC[i] for i in range(a, b + 1)]
    return Slide(sid, "", head, ls, Z(build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead))))


def _thumb() -> str:
    """本編のサムネ (オーナーの絵)。"""
    f = ROOT / "video" / "output" / "story_endgame1-thumb" / "owner_final.jpg"
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(f.read_bytes()).decode()}" style="width:632px;height:356px;object-fit:cover;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ
SS_HOOK = ZS("s-01-hook", "結局<em>アービター</em>って何者!?", 1, 2, lambda w: [
    face("", "灰のアービター", "", 30, 30, w=320, h=290, file=ASH, color=RED, L=0, o=0.2, fx="up"),
    face("", "神性のアービター", "", 370, 30, w=320, h=290, file=BUST, color=BLUE, L=0, o=0.5, fx="up"),
    stamp("アービターって何者!?", 110, 470, 56, L=0, o=w(0, "何者", -0.1)),
    chip("二体の番人を 1 分で", 150, 640, GOLD, size=50, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3・4 番人 = 先人が作った
SS_WHO = ZS("s-02-who", "アービター ＝ <em>番人</em>", 3, 4, lambda w: [
    box("アービター ＝ 番人", 80, 40, 560, color=GOLD, size=52, sub="先人が、切り札を守らせるために作った", L=0, o=w(0, "番人", -0.3), se="plaque"),
    face(DORY, "ドリヤニ", "大昔の魔術師", 220, 232, w=280, h=130, color=PURP, L=1, o=0.1),
    quote("炎の種子の守護者は<br>その任務のために<br>意図的に作り出されたようだな", "ドリヤニ", 20, 505, 680, size=34, L=1, o=w(1, "炎の種子", -0.4))])

# 5〜7 灰のアービター
SS_ASH = ZS("s-03-ash", "一体目 <em>灰のアービター</em>", 5, 7, lambda w: [
    face("", "灰のアービター", "炎の柱の番人", 30, 30, w=330, h=340, file=ASH, color=RED, L=0, o=1.0),
    box("炎の種子", 390, 80, 300, color=RED, size=48, sub="世界を丸ごと焼く<br>先人の切り札", L=1, o=w(1, "炎の種子", -0.3)),
    chip("死霊の王テクロドに", 150, 518, GREEN, fg="#fff", size=44, L=2, o=w(2, "テクロド", -0.3)),
    stamp("うばわれた！", 200, 662, 50, L=2, o=w(2, "うばわれて", -0.1))])

# 8・9 神性のアービター
SS_DIV = ZS("s-04-div", "二体目 <em>神性のアービター</em>", 8, 9, lambda w: [
    face("", "神性のアービター", "塔の天辺の番人", 110, 30, w=500, h=400, file=BUST, color=BLUE, L=0, o=1.0),
    chip("テクロドを踏みつけて、はねのける", 30, 590, RED, fg="#fff", size=40, L=0, o=w(0, "踏みつけ", -0.3), se="plaque")])

# 10・11 だれも許さない
SS_ENEMY = ZS("s-05-enemy", "<em>味方</em>じゃない", 10, 11, lambda w: [
    quote("次は……お前だ", "神性のアービター", 60, 40, 600, size=56, L=0, o=w(0, "次は", -0.4)),
    stamp("味方じゃない", 190, 290, 56, L=0, o=w(0, "許さない", -0.3)),
    quote("最初の神性は……<br>決して復活してはならぬ", "神性のアービター", 20, 470, 680, size=44, L=1, o=w(1, "最初の神性", -0.4))])

# 12・13 続きは本編へ
SS_END = ZS("s-06-end", "<em>続き</em>は本編で", 12, 13, lambda w: [
    P(_thumb(), 44, 60, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("先人の四つの切り札・テクロドのその後", 20, 470, PINK, size=40, L=0, o=w(0, "四つ", -0.3)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=1, o=w(1, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_WHO, SS_ASH, SS_DIV, SS_ENEMY, SS_END]
