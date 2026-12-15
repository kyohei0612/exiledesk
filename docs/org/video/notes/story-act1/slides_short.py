"""ショート: アクト 1 を 1 分で (縦 1080x1920、short-script.md の 10 行、ブラック 12-15 = オーナー「ショート向けでも分かりやすいように1分でまとめて」)。
本編の部品 (kit.py の肖像・札) を縦に組み直す。台詞 z = ずんだもん、m = めたん。台詞は台本の表から読む (読みは reading-check-short.md)。
置き場は short_layout.py (決まり 8): 帯・見出し・絵は Z() の箱 (720x793 で組み ZK 倍して short_layout.PIC)・字幕 (compose.py)・2 人は字幕の下。
作り: build_all.py --short・voice.py --short・compose.py --short (run_short.sh)。"""

import base64
from pathlib import Path

from anim_lib import Slide, at_word
from kit import BLUE, GOLD, GREEN, PINK, RED, P, box, chip, face, img_uri, quote, script, stamp, who_box
from short_layout import PIC, ZH, ZK, ZW

ROOT = Path(__file__).resolve().parents[5]
SC = script("short-script.md")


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
             f'background:url({img_uri(f"video-act1/{name}.jpg")}) center/cover"></div>', x, y, **kw)


def _thumb() -> str:
    b = (ROOT / "video" / "output" / "story_act1-thumb" / "owner_final.jpg").read_bytes()
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(b).decode()}" style="width:632px;height:356px;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ: 伯爵は妻に騙されていた!?
SS_HOOK = ZS("s-01-hook", "伯爵は<em>妻に騙された</em>!?", 1, 2, lambda w: [
    face("ironcount", "ジオノール伯爵", "オガムの伯爵", 20, 20, w=330, h=320, color=RED, L=0, o=1.0, fx="up"),
    who_box("伯爵夫人<br>オリアナ", "伯爵の奥さん", 370, 20, w=330, h=272, L=0, o=max(1.3, w(0, "奥さん", -0.2)), fx="fade"),
    stamp("騙された！？", 170, 520, 64, L=0, o=w(0, "騙され", -0.1)),
    chip("アクト 1 を 1 分で", 155, 680, GOLD, size=50, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3・4 伯爵が種子を奪う → オガムの病
SS_SEED = ZS("s-02-seed", "伯爵が<em>種子</em>を奪う", 3, 4, lambda w: [
    pic("village", 20, 10, 680, 300, L=0, o=1.0, fx="fade", out_L=1, out_o=-0.1),
    chip("森の土地 オガム", 190, 330, GREEN, size=44, L=0, o=max(1.5, w(0, "オガム", -0.2)), out_L=1, out_o=-0.1),
    face("ironcount", "ジオノール", "オガムの伯爵", 20, 430, w=300, h=200, color=RED, L=0, o=w(0, "ジオノール", -0.3)),
    box("種子", 350, 450, 350, color=PINK, size=72, sub="とても危ない物", L=0, o=w(0, "種子", -0.3), se="plaque"),
    box("オガムの病", 20, 30, 680, color=RED, size=68, sub="死んだ人が起き上がる", L=1, o=w(1, "死んだ", -0.3), se="plaque"),
    chip("中身は 闇の力のかたまり", 95, 290, PINK, size=40, L=1, o=w(1, "闇の力", -0.3))])

# 5 縛られた男を助けて館へ
SS_HOOD = ZS("s-03-hood", "<em>縛られた男</em>を助ける", 5, 5, lambda w: [
    pic("oldforest", 20, 10, 680, 260, L=0, o=1.0, fx="fade"),
    face("hoodedone", "フードをかぶった者", "種子を守っていた", 150, 290, w=420, h=250, color=BLUE, L=0, o=w(0, "フード", -0.3)),
    chip("→ 伯爵の館へ", 215, 700, GOLD, size=46, L=0, o=w(0, "館へ", -0.3), se="plaque")])

# 6〜8 伯爵夫人オリアナ
SS_ORIANA = ZS("s-04-oriana", "伯爵夫人<em>オリアナ</em>", 6, 8, lambda w: [
    who_box("オリアナ", "伯爵の奥さん", 20, 20, w=320, h=300, L=0, o=1.0, fx="up", out_L=1, out_o=-0.1),
    box("「力をあげる」", 360, 110, 340, color=PINK, size=44, sub="ささやき続けた", L=0, o=w(0, "力を", -0.3), out_L=1, out_o=-0.1),
    quote("約束したものを<br>寄越せ！", "伯爵", 20, 10, 680, size=44, L=1, o=w(1, "約束", -0.3)),
    quote("お前は期待外れだった。<br>……さようなら", "伯爵夫人オリアナ", 20, 290, 680, size=44, L=1, o=w(1, "でもオリアナ", -0.3)),
    chip("魔獣を連れて去る", 170, 580, RED, size=46, fg="#fff", L=1, o=w(1, "魔獣", -0.3), out_L=2, out_o=-0.1),
    stamp("捨てられた！", 180, 570, 60, L=2, o=0.1)])

# 9・10 東へ → 本編へ
SS_EAST = ZS("s-05-east", "そして<em>東へ</em>", 9, 10, lambda w: [
    chip("伯爵を倒す", 220, 40, RED, size=50, fg="#fff", L=0, o=w(0, "倒して", -0.3), out_L=1, out_o=-0.1),
    box("東の砂漠へ", 60, 200, 600, color=GOLD, size=72, sub="魔獣を追って旅立つ", L=0, o=w(0, "東の砂漠", -0.3), se="plaque",
        out_L=1, out_o=-0.1),
    P(_thumb(), 44, 60, L=1, o=0.1, fx="fade", d=0.6, se="title"),
    chip("裏で糸を引いていたのは？", 80, 470, PINK, size=44, L=1, o=w(1, "糸を", -0.3)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=1, o=w(1, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_SEED, SS_HOOD, SS_ORIANA, SS_EAST]
