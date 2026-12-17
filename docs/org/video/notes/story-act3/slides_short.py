"""ショート: アクト 3 のソウル・コアを 1 分で (縦 1080x1920、short-script.md の 13 行。オーナー 12-17「ソウルコアの当たりがインパクトあるからそこでショーっとにしよう」)。
作り方はアクト 2 のショート (story-act2/slides_short.py) と同じ。本編の部品 (kit.py の肖像・札・ボスの絵) を縦に組み直す。
台詞 z = ずんだもん、m = めたん。台詞は台本の表から読む (読みは reading-check-short.md)。
置き場は short_layout.py (決まり 8): 帯・見出し・絵は Z() の箱 (720x793 で組み ZK 倍して short_layout.PIC)・字幕 (compose.py)・2 人は字幕の下。
作り: build_all.py --short・voice.py --short・compose.py --short (run_short.sh)。"""

import base64
from pathlib import Path

from anim_lib import Slide, at_word
from kit import GOLD, GREEN, PINK, RED, P, box, chip, face, img_uri, quote, script, stamp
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
             f'background:url({img_uri(f"video-act3/{name}.jpg")}) center/cover"></div>', x, y, **kw)


def _thumb() -> str:
    b = (ROOT / "video" / "output" / "story_act3-thumb" / "owner_final.jpg").read_bytes()
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(b).decode()}" style="width:632px;height:356px;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ: ソウル・コアは生贄で作られる!?
SS_HOOK = ZS("s-01-hook", "<em>ソウル・コア</em>は生贄…!?", 1, 2, lambda w: [
    box("ソウル・コア", 20, 40, 680, color=RED, size=76, sub="ヴァールの赤い結晶", L=0, o=0.3, fx="up"),
    stamp("生贄…！？", 200, 330, 80, L=0, o=w(0, "生贄", -0.1)),
    chip("ソウル・コアを 1 分で", 125, 640, GOLD, size=50, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3〜5 水を抜くのに要る → 生きた人の命の結晶
SS_WHAT = ZS("s-02-what", "<em>ソウル・コア</em>って何？", 3, 5, lambda w: [
    pic("act3forestexpedition", 20, 50, 680, 280, color=GREEN, L=0, o=0.3, fx="fade", out_L=2, out_o=-0.1),
    chip("湖に沈んだ都ウトザール", 90, 365, GOLD, size=46, L=0, o=w(0, "湖", -0.3), out_L=2, out_o=-0.1),
    box("ソウル・コア", 20, 490, 680, color=RED, size=64, sub="水を抜く祭壇を動かすのに要る", L=0, o=w(0, "祭壇", -0.3), se="plaque",
        out_L=2, out_o=-0.1),
    pic("act3sacrifice", 20, 50, 680, 280, color=RED, L=2, o=0.1, fx="fade"),
    box("生きた人の命を<br>赤い結晶に閉じこめた物", 20, 380, 680, color=PINK, size=50, L=2, o=w(2, "赤い結晶", -0.3))])

# 6・7 中で今も苦しんでいる?
SS_PAIN = ZS("s-03-pain", "今も<em>苦しんでいる</em>？", 6, 7, lambda w: [
    box("犠牲になった人たちが<br>今も苦しみながら残っている", 20, 60, 680, color=PINK, size=48, sub="と考える人もいる", L=0, o=0.2, se="plaque"),
    stamp("こわい…", 230, 470, 80, L=1, o=0.1)])

# 8 工房の日誌: 出荷が七十四回
SS_DIARY = ZS("s-04-diary", "<em>ジクアニ</em>の日誌", 8, 8, lambda w: [
    box("ヴァールの動力", 20, 55, 680, color=GOLD, size=60, sub="機械や石の人形を動かす", L=0, o=0.2, se="plaque"),
    quote("ソウル・コアの出荷が七十四回。<br>それでも足りない", "ジクアニの日誌", 20, 345, 680, size=46, L=0, o=w(0, "工房", -0.3))])

# 9〜11 罰としてコアに → 日誌の最後の一言
SS_PUNISH = ZS("s-05-punish", "<em>罰</em>としてコアに", 9, 11, lambda w: [
    face("", "亡霊、黒き顎", "ボス", 180, 50, w=360, h=290, color=RED, file="video-act3/bosses/act3_Blackjaw.jpg", L=0, o=0.3, fx="up",
         se="plaque", out_L=1, out_o=-0.1),
    chip("罰でコアに閉じこめられた罪人", 50, 520, RED, size=40, fg="#fff", L=0, o=w(0, "罰", -0.3), out_L=1, out_o=-0.1),
    quote("死よりも恐ろしい罰に、<br>自分の命を流しこむ勇気が、<br>私にあるだろうか", "ジクアニの日誌", 20, 55, 680, size=44, L=1,
          o=-0.1, ok="黒き顎の札と入れ替わり (空の画面を作らない、オーナー 12-17「空を直して」)"),
    stamp("自分を…？", 220, 560, 72, L=2, o=0.1)])

# 12 番人ジコアトルの中にジクアニの魂?
SS_GUARD = ZS("s-06-guard", "コアの番人<em>ジコアトル</em>", 12, 12, lambda w: [
    face("", "コアの番人、<br>ジコアトル", "ボス", 180, 50, w=360, h=290, color=RED, file="video-act3/bosses/act3_Zicoatl.jpg", L=0, o=0.3, fx="up",
         se="plaque"),
    chip("中にジクアニの魂？", 150, 570, PINK, size=50, L=0, o=w(0, "ジクアニ", -0.3))])

# 13 続きは本編へ
SS_END = ZS("s-07-end", "<em>続き</em>は本編で", 13, 13, lambda w: [
    P(_thumb(), 44, 60, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("時の門と二千年前へ", 150, 470, PINK, size=50, L=0, o=w(0, "時の門", -0.3)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=0, o=w(0, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_WHAT, SS_PAIN, SS_DIARY, SS_PUNISH, SS_GUARD, SS_END]
