"""ショート: ドリヤニの言う「奴」ってだれ!? (縦 1080x1920、short-script.md の 10 行。ブラック 12-24「ショート 1 本 (前の本筋のショートと同じ形)」)。
作り方は本筋のショート (story-endgame1/slides_short.py) と同じ。本編の部品 (kit.py の肖像・札) を縦に組み直す。
置き場は short_layout.py (決まり 8): 帯・見出し・絵は Z() の箱 (720x793 で組み ZK 倍して short_layout.PIC)・字幕 (compose.py)・2 人は字幕の下。
作り: build_all.py --short・voice.py --short・compose.py --short (run_short.sh)。"""

import base64
from pathlib import Path

from anim_lib import Slide, at_word
from kit import GOLD, GREEN, PINK, RED, P, box, chip, face, quote, script, stamp, who_box
from short_layout import PIC, ZH, ZK, ZW

HERE = Path(__file__).parent
SC = script("short-script.md")
PURP = "#9a6ad0"
DORY = "act_4_doryani"


def Z(parts: list[str]) -> list[str]:
    """部品を 720x793 の箱に入れ、箱ごと ZK 倍して見出しと字幕の間 (short_layout.PIC) に出す (字も ZK 倍)。"""
    return [f'<div style="position:absolute;left:{PIC[0]}px;top:{PIC[1]}px;width:{ZW}px;height:{ZH}px;transform:scale({ZK});transform-origin:0 0">'
            + "".join(parts) + "</div>"]


def ZS(sid: str, head: str, a: int, b: int, build) -> Slide:  # noqa: ANN001
    ls = [SC[i] for i in range(a, b + 1)]
    return Slide(sid, "", head, ls, Z(build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead))))


def _main() -> str:
    """本編の題の絵 (サムネはまだ決まっていないので、本編の最初の絵の止め)。"""
    f = HERE / "img" / "0-01-title-still.png"
    return (f'<img src="data:image/png;base64,{base64.b64encode(f.read_bytes()).decode()}" style="width:632px;height:356px;object-fit:cover;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ
SS_HOOK = ZS("s-01-hook", "<em>ドリヤニ</em>の秘密", 1, 2, lambda w: [
    face(DORY, "ドリヤニ", "大昔の魔術師", 210, 40, w=300, h=300, color=PURP, L=0, o=0.2, fx="up"),
    stamp("何を隠してる!?", 150, 530, 56, L=0, o=w(0, "信じて", -0.1)),
    chip("ドリヤニの秘密を 1 分で", 110, 700, GOLD, size=48, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3・4 特別な支援者
SS_HELP = ZS("s-02-help", "特別な<em>支援者</em>", 3, 4, lambda w: [
    face(DORY, "ドリヤニ", "", 110, 40, w=240, h=230, color=PURP, L=0, o=0.1),
    chip("門はドリヤニ一人で作れた物じゃない", 20, 380, GOLD, size=38, L=0, o=w(0, "一人で", -0.3)),
    quote("あの装置は、<br>特別な支援者によって<br>成し得たものだ", "ドリヤニ", 20, 490, 680, size=40, L=0, o=w(0, "あの装置", -0.4), se="plaque"),
    stamp("だれが？", 410, 140, 50, L=1, o=w(1, "だれが", -0.1))])

# 5 だんまり
SS_SILENT = ZS("s-03-silent", "答えないドリヤニ", 5, 5, lambda w: [
    face(DORY, "ドリヤニ", "", 210, 40, w=300, h=300, color=PURP, L=0, o=0.1),
    quote("今は言うべきではない", "ドリヤニ", 40, 500, 640, size=50, L=0, o=w(0, "今は", -0.4), se="plaque")])

# 6・7 代償と「奴」
SS_PRICE = ZS("s-04-price", "恐ろしい<em>代償</em>", 6, 7, lambda w: [
    chip("大災害を止めるために", 140, 30, GOLD, size=44, L=0, o=w(0, "大災害", -0.3)),
    quote("恐ろしい代償を払った", "ドリヤニ", 40, 150, 640, size=50, L=0, o=w(0, "恐ろしい", -0.4), se="plaque"),
    quote("奴に出会ったら、<br>躊躇わずに<br>完全に消せ", "ドリヤニ", 40, 380, 640, size=52, L=1, o=w(1, "奴に", -0.4), se="plaque")])

# 8・9 奴はだれ
SS_WHO = ZS("s-05-who", "「<em>奴</em>」ってだれ!?", 8, 9, lambda w: [
    who_box("奴", "", 210, 40, w=300, h=320, color=RED, L=0, o=0.2),
    box("ゲームの文でもはっきりしない", 40, 480, 640, color=RED, size=40, L=1, o=w(1, "はっきり", -0.4)),
    box("わかる人は、コメントで教えてね", 40, 640, 640, color=GREEN, size=40, L=1, o=w(1, "わかる人", -0.3), se="plaque")])

# 10 続きは本編へ
SS_END = ZS("s-06-end", "<em>ほかのお話</em>は本編で", 10, 10, lambda w: [
    P(_main(), 44, 60, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("ジャド・ヒルダ・アビス・拠点の人たち", 30, 470, PINK, size=40, L=0, o=w(0, "ほかの", -0.2)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=0, o=w(0, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_HELP, SS_SILENT, SS_PRICE, SS_WHO, SS_END]
