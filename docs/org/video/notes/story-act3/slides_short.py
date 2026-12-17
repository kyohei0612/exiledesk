"""ショート: アクト 3 を 1 分で (縦 1080x1920、short-script.md の 12 行、ブラック 12-17 = オーナー「ショートと X の案もたてて」)。
作り方はアクト 2 のショート (story-act2/slides_short.py) と同じ。本編の部品 (kit.py の肖像・札・ボスの絵) を縦に組み直す。
台詞 z = ずんだもん、m = めたん。台詞は台本の表から読む (読みは reading-check-short.md)。
置き場は short_layout.py (決まり 8): 帯・見出し・絵は Z() の箱 (720x793 で組み ZK 倍して short_layout.PIC)・字幕 (compose.py)・2 人は字幕の下。
作り: build_all.py --short・voice.py --short・compose.py --short (run_short.sh)。"""

import base64
from pathlib import Path

from anim_lib import Slide, at_word
from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, img_uri, quote, script, stamp
from short_layout import PIC, ZH, ZK, ZW

ROOT = Path(__file__).resolve().parents[5]
SC = script("short-script.md")
PURP = "#9a6ad0"
ALVA = "png/alvaportrait.png"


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
             f'background:url({img_uri(f"video-act3/{name}.jpg")}) center/cover"></div>', x, y, **kw)


def _thumb() -> str:
    b = (ROOT / "video" / "output" / "story_act3-thumb" / "owner_final.jpg").read_bytes()
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(b).decode()}" style="width:632px;height:356px;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ: 二千年前の魔術師を今の時代へ!?
SS_HOOK = ZS("s-01-hook", "<em>過去の偉人</em>を現代へ!?", 1, 2, lambda w: [
    face("act_4_doryanihelmet", "ドリヤニ", "二千年前の魔術師", 200, 20, w=320, h=290, color=PURP, L=0, o=0.3, fx="up"),
    stamp("時をこえる！？", 140, 520, 60, L=0, o=w(0, "今の時代", -0.1)),
    chip("アクト 3 を 1 分で", 155, 690, GOLD, size=50, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3・4 沈んだ都ウトザール → ヴァールは生贄の国
SS_CITY = ZS("s-02-utzaal", "沈んだ都<em>ウトザール</em>", 3, 4, lambda w: [
    pic("act3forestexpedition", 20, 10, 680, 300, color=GREEN, L=0, o=0.3, fx="fade"),
    chip("湖に沈んだヴァールの都", 90, 350, GOLD, size=46, L=0, o=w(0, "湖", -0.3)),
    box("ヴァール", 20, 480, 680, color=RED, size=64, sub="人を生贄にしていた大昔の国", L=1, o=0.1, se="plaque")])

# 5・6 ソウル・コア = 生きた人の命の結晶
SS_CORE = ZS("s-03-core", "<em>ソウル・コア</em>の正体", 5, 6, lambda w: [
    box("ソウル・コア", 20, 30, 680, color=RED, size=68, sub="湖の水を抜くのに要る", L=0, o=0.1, se="plaque"),
    box("生きた人の命を<br>赤い結晶に閉じこめた物", 20, 300, 680, color=PINK, size=50, L=0, o=w(0, "生きた", -0.3)),
    stamp("生贄…！？", 220, 600, 72, L=1, o=0.1)])

# 7 番人を倒して水を抜く
SS_DRAIN = ZS("s-04-drain", "番人を倒して<em>水を抜く</em>", 7, 7, lambda w: [
    face("", "コアの番人、<br>ジコアトル", "ボス", 180, 10, w=360, h=330, color=RED, file="video-act3/bosses/act3_Zicoatl.jpg", L=0, o=0.3, fx="up",
         se="plaque"),
    box("沈んだ都市", 60, 570, 600, color=GOLD, size=64, sub="湖の水が引いてあらわれる", L=0, o=w(0, "沈んだ都市", -0.3))])

# 8・9 時の門はアルヴァの血で動く
SS_GATE = ZS("s-05-gate", "ヴァールの装置<em>時の門</em>", 8, 9, lambda w: [
    box("時の門", 20, 20, 680, color=BLUE, size=72, sub="ヴァールの装置の正体", L=0, o=w(0, "時の門", -0.3), se="plaque"),
    face("", "アルヴァ", "血で門が動く", 200, 230, w=320, h=240, color=GOLD, file=ALVA, L=0, o=w(0, "アルヴァ", -0.3)),
    stamp("子孫！？", 250, 650, 64, L=1, o=0.1)])

# 10・11 二千年前のドリヤニ → 今の時代へ
SS_PAST = ZS("s-06-past", "二千年前の<em>ドリヤニ</em>", 10, 11, lambda w: [
    chip("二千年前のウトザール", 105, 10, PURP, size=46, fg="#fff", L=0, o=0.2),
    face("", "宮廷魔術師、<br>ドリヤニ", "ボス", 180, 110, w=360, h=320, color=RED, file="video-act3/bosses/act3_Doryani.jpg", L=0,
         o=w(0, "ドリヤニ", -0.3), se="plaque"),
    quote("私は、貴様の時代に行こう", "宮廷魔術師ドリヤニ", 20, 630, 680, size=44, L=1, o=w(1, "私は", -0.3))])

# 12 大災害の正体 → 本編へ
SS_END = ZS("s-07-end", "<em>大災害</em>の正体は？", 12, 12, lambda w: [
    P(_thumb(), 44, 60, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("大災害の正体は？", 175, 470, PINK, size=50, L=0, o=w(0, "大災害", -0.3)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=0, o=w(0, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_CITY, SS_CORE, SS_DRAIN, SS_GATE, SS_PAST, SS_END]
