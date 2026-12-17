"""ショート: アクト 4 のカヌの裏切りを 1 分で (縦 1080x1920、short-script.md の 13 行。題材は仮の決め = オーナー待ち)。
作り方はアクト 3 のショート (story-act3/slides_short.py) と同じ。本編の部品 (kit.py の肖像・札) を縦に組み直す。
置き場は short_layout.py (決まり 8): 帯・見出し・絵は Z() の箱 (720x793 で組み ZK 倍して short_layout.PIC)・字幕 (compose.py)・2 人は字幕の下。
作り: build_all.py --short・voice.py --short・compose.py --short (run_short.sh)。"""

import base64
from pathlib import Path

from anim_lib import Slide, at_word
from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, img_uri, quote, script, stamp, who_box
from short_layout import PIC, ZH, ZK, ZW

ROOT = Path(__file__).resolve().parents[5]
HERE = Path(__file__).parent
SC = script("short-script.md")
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
             f'background:url({img_uri(f"video-act4/{name}.jpg")}) center/cover"></div>', x, y, **kw)


def _thumb() -> str:
    """本編のサムネ (オーナーの絵があればそれ、無ければ本編の題字の止めた 1 枚 = 仮)。"""
    own = ROOT / "video" / "output" / "story_act4-thumb" / "owner_final.jpg"
    f = own if own.exists() else HERE / "img" / "0-01-title-still.png"
    mime = "image/jpeg" if f.suffix == ".jpg" else "image/png"
    return (f'<img src="data:{mime};base64,{base64.b64encode(f.read_bytes()).decode()}" style="width:632px;height:356px;object-fit:cover;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ: 船の仲間が裏切り者!?
SS_HOOK = ZS("s-01-hook", "船の仲間が<em>裏切り者</em>…!?", 1, 2, lambda w: [
    face("act_4_kanufirstmate", "カヌ", "一等航海士", 180, 30, w=360, h=250, color=GREEN, L=0, o=0.3, fx="up"),
    stamp("裏切り…！？", 190, 470, 76, L=0, o=w(0, "裏切り", -0.1)),
    chip("カヌの裏切りを 1 分で", 110, 690, GOLD, size=50, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3〜5 船と仲間
SS_SHIP = ZS("s-02-ship", "<em>オーロラ・メイ号</em>の仲間", 3, 5, lambda w: [
    pic("act4sailing", 20, 40, 680, 250, color=BLUE, L=0, o=0.3, fx="fade"),
    chip("武器の部品を探す船旅", 130, 320, GOLD, size=46, L=0, o=w(0, "武器", -0.3)),
    face("act_4_makoru", "マコル", "船長", 40, 430, w=300, h=200, color=GOLD, L=0, o=w(0, "マコル", -0.3)),
    face("act_4_kanufirstmate", "カヌ", "マコルをしたう", 380, 430, w=300, h=200, color=GREEN, L=1, o=w(1, "カヌ", -0.3), se="plaque")])

# 6・7 鍛冶場はアラスタス → 発掘現場にカヌ
SS_ISLE = ZS("s-03-isle", "教団の島<em>アラスタス</em>", 6, 7, lambda w: [
    box("アラスタス", 20, 40, 680, color=PURP, size=64, sub="黄昏の教団の島<br>教えてくれたのはカヌ", L=0, o=0.3, se="plaque"),
    chip("発掘現場にカヌと教団の幹部", 60, 330, RED, size=42, fg="#fff", L=1, o=w(1, "発掘現場", -0.3)),
    quote("カヌ！なんてことを！？", "マコル", 20, 460, 680, size=50, L=1, o=w(1, "マコルは", -0.3))])

# 8〜10 オリアナ = 第三の母
SS_ORIANA = ZS("s-04-oriana", "<em>オリアナ</em>の正体", 8, 10, lambda w: [
    who_box("伯爵夫人オリアナ", "アクト 1 から<br>追ってきた女", 180, 30, w=360, h=260, color=PURP, L=0, o=1.0, fx="up", out_L=1, out_o=-0.1),
    box("第三の母、オリアナ", 20, 60, 680, color=PURP, size=60, sub="島の手紙の署名<br>黄昏の教団の頭の一人", L=1, o=-0.1, se="plaque",
        ok="オリアナの札と入れ替わり (空の画面を作らない)"),
    stamp("教団の頭…！", 200, 420, 64, L=2, o=0.1)])

# 11・12 魔獣はオリアス
SS_ORIATH = ZS("s-05-oriath", "魔獣の<em>居場所</em>", 11, 12, lambda w: [
    quote("魔獣の居場所を知っている！<br>オリアスだ！", "カヌ (命ごい)", 20, 50, 680, size=50, L=0, o=w(0, "魔獣の", -0.4)),
    box("オリアス", 160, 340, 400, color=RED, size=64, sub="魔獣はここに", L=0, o=w(0, "オリアス", -0.2), se="plaque"),
    chip("裏切りは許されない", 150, 620, PURP, size=48, fg="#fff", L=1, o=0.2)])

# 13 続きは本編へ
SS_END = ZS("s-06-end", "<em>続き</em>は本編で", 13, 13, lambda w: [
    P(_thumb(), 44, 60, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("武器と族長タヴァカイ", 120, 470, PINK, size=50, L=0, o=w(0, "武器", -0.3)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=0, o=w(0, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_SHIP, SS_ISLE, SS_ORIANA, SS_ORIATH, SS_END]
