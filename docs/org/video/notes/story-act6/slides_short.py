"""ショート: アクト 6 の三人の悪夢を 1 分で (縦 1080x1920、short-script.md の 13 行。題材はオーナー 12-20「おけ」で決まり)。
作り方はアクト 5 のショート (story-act5/slides_short.py) と同じ。本編の部品 (kit.py の肖像・札) を縦に組み直す。
置き場は short_layout.py (決まり 8): 帯・見出し・絵は Z() の箱 (720x793 で組み ZK 倍して short_layout.PIC)・字幕 (compose.py)・2 人は字幕の下。
作り: build_all.py --short・voice.py --short・compose.py --short (run_short.sh)。"""

import base64
from pathlib import Path

from anim_lib import Slide, at_word
from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, img_uri, quote, script, stamp
from short_layout import PIC, ZH, ZK, ZW

ROOT = Path(__file__).resolve().parents[5]
HERE = Path(__file__).parent
SC = script("short-script.md")
PURP = "#9a6ad0"
B = "video-act6/bosses/"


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
             f'background:url({img_uri(f"video-act6/{name}.jpg")}) center/cover"></div>', x, y, **kw)


def _thumb() -> str:
    """本編のサムネ (オーナーの絵があればそれ、無ければ本編の題字の止めた 1 枚 = 仮)。"""
    own = ROOT / "video" / "output" / "story_act6-thumb" / "owner_final.jpg"
    f = own if own.exists() else HERE / "img" / "0-01-title-still.png"
    mime = "image/jpeg" if f.suffix == ".jpg" else "image/png"
    return (f'<img src="data:{mime};base64,{base64.b64encode(f.read_bytes()).decode()}" style="width:632px;height:356px;object-fit:cover;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ: 悪夢の中身…!?
SS_HOOK = ZS("s-01-hook", "魔獣が見せる<em>悪夢</em>…!?", 1, 2, lambda w: [
    pic("cocoon", 40, 30, 640, 360, color=PURP, L=0, o=0.2, fx="up"),
    stamp("悪夢の中身…！？", 130, 470, 70, L=0, o=w(0, "中身", -0.1)),
    chip("三人の悪夢を 1 分で", 130, 690, GOLD, size=50, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3〜5 魔獣は願いを映す
SS_WISH = ZS("s-02-wish", "魔獣は<em>願い</em>を映す", 3, 5, lambda w: [
    face("act_1_hoodedone", "シン", "フードの神様", 20, 30, w=280, h=200, color=BLUE, L=0, o=1.0),
    chip("大災害", 360, 60, RED, fg="#fff", size=52, L=0, o=w(0, "大災害", -0.3)),
    quote("魔獣はその主の願望を<br>反映しているだけなのだ", "シン", 20, 380, 680, size=44, L=0, o=w(0, "魔獣はその主", -0.4)),
    box("繭に囚われた仲間", 120, 650, 480, color=GREEN, size=46, L=1, o=w(1, "繭", -0.3), se="plaque")])

# 6 アサラ
SS_ASALA = ZS("s-03-asala", "アサラの<em>悪夢</em>", 6, 6, lambda w: [
    face("act_2_asala", "アサラ", "マラケスの長", 200, 30, w=320, h=230, color=GOLD, L=0, o=1.0),
    chip("疑う人を消す女神に", 140, 400, RED, fg="#fff", size=48, L=0, o=w(0, "女神", -0.3)),
    quote("私を疑う者はその思考を<br>終えられる前に塵を化すだろう", "女神の声", 20, 530, 680, size=40, L=0, o=w(0, "私を疑う", -0.4))])

# 7 ドリヤニ
SS_DOR = ZS("s-04-doryani", "ドリヤニの<em>悪夢</em>", 7, 7, lambda w: [
    face("", "奇才、ドリヤニ", "ヴァールの魔術師", 170, 30, w=380, h=380, file=B + "act6_Doryani.jpg", color=PURP, L=0, o=1.0),
    chip("民から痛みも肉体も取り去った", 40, 620, RED, fg="#fff", size=40, L=0, o=w(0, "痛みも", -0.3))])

# 8 タヴァカイ
SS_TAV = ZS("s-05-tavakai", "タヴァカイの<em>悪夢</em>", 8, 8, lambda w: [
    face("", "ナクラマコイ、タヴァカイ", "カルイの族長", 160, 30, w=400, h=260, file=B + "act6_Tavakai.jpg", color=RED, L=0, o=1.0),
    chip("世界に戦をしかける王に", 110, 420, RED, fg="#fff", size=46, L=0, o=w(0, "戦をしかける", -0.3)),
    quote("我こそが真のナクラマコイだ！", "タヴァカイ", 30, 530, 660, size=36, L=0, o=w(0, "我こそが", -0.4))])

# 9〜11 善い願いが悪夢に
SS_LESSON = ZS("s-06-lesson", "善い<em>願い</em>が悪夢に", 9, 11, lambda w: [
    chip("善い願いが悪夢に", 140, 60, RED, fg="#fff", size=56, L=0, o=0.3, se="plaque"),
    quote("魔獣の悪夢は予言ではなく、<br>教訓だ", "アサラ", 20, 250, 680, size=44, L=1, o=w(1, "予言", -0.4)),
    quote("あの夢は……<br>厳しい警告だった", "ドリヤニ", 20, 520, 680, size=44, L=2, o=w(2, "あの夢", -0.4))])

# 12・13 続きは本編へ
SS_END = ZS("s-07-end", "<em>続き</em>は本編で", 12, 13, lambda w: [
    P(_thumb(), 44, 60, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("オリアナの悪夢・シンの選択", 70, 470, PINK, size=44, L=0, o=w(0, "オリアナ", -0.3)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=1, o=w(1, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_WISH, SS_ASALA, SS_DOR, SS_TAV, SS_LESSON, SS_END]
