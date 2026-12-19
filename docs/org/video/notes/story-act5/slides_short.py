"""ショート: アクト 5 のシンと兄イノセンスを 1 分で (縦 1080x1920、short-script.md の 13 行。題材は仮の決め = オーナー待ち)。
作り方はアクト 4 のショート (story-act4/slides_short.py) と同じ。本編の部品 (kit.py の肖像・札) を縦に組み直す。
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
INN, INN2 = "act_5_innocencefrail", "act_5_innocencehealthy"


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
             f'background:url({img_uri(f"video-act5/{name}.jpg")}) center/cover"></div>', x, y, **kw)


def _thumb() -> str:
    """本編のサムネ (オーナーの絵があればそれ、無ければ本編の題字の止めた 1 枚 = 仮)。"""
    own = ROOT / "video" / "output" / "story_act5-thumb" / "owner_final.jpg"
    f = own if own.exists() else HERE / "img" / "0-01-title-still.png"
    mime = "image/jpeg" if f.suffix == ".jpg" else "image/png"
    return (f'<img src="data:{mime};base64,{base64.b64encode(f.read_bytes()).decode()}" style="width:632px;height:356px;object-fit:cover;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


# 1・2 つかみ: 「貶められし者」の本当の意味…!? (サムネ R にそろえる)
SS_HOOK = ZS("s-01-hook", "<em>貶められし者</em>の意味…!?", 1, 2, lambda w: [
    face("act_1_hoodedone", "シン", "フードの神様", 180, 30, w=360, h=250, color=BLUE, L=0, o=0.3, fx="up"),
    stamp("本当の意味…！？", 130, 470, 70, L=0, o=w(0, "意味", -0.1)),
    chip("シンと兄を 1 分で", 150, 690, GOLD, size=50, L=1, o=w(1, "1 分", -0.3), se="plaque")])

# 3〜5 シンと兄
SS_SIN = ZS("s-02-sin", "シンと<em>兄</em>", 3, 5, lambda w: [
    face("act_1_hoodedone", "シン", "アクト 1 で<br>助けたフードの神", 20, 30, w=280, h=200, color=BLUE, L=0, o=1.0),
    box("貶められし者", 330, 60, 340, color=RED, size=44, sub="教団が<br>シンを呼ぶ名", L=0, o=w(0, "貶められし者", -0.3), se="plaque"),
    face(INN, "イノセンス", "祭壇に縛られていた", 200, 470, w=320, h=120, color=GOLD, L=1, o=w(1, "イノセンス", -0.3))])

# 6〜8 神様になった方法
SS_GOD = ZS("s-03-god", "神様になった<em>方法</em>", 6, 8, lambda w: [
    quote("弟を糾弾したのだ。<br>信じぬ者を焼いた。<br>既存の恐怖を利用した。<br>私はそうして神となった", "イノセンス", 20, 40, 680, size=46, L=0, o=1.0),
    stamp("兄が着せた罪", 190, 560, 70, L=2, o=w(2, "罪", -0.1))])

# 9・10 神性を弟へ
SS_GIVE = ZS("s-04-give", "神性を<em>弟へ</em>", 9, 10, lambda w: [
    chip("魔獣と戦う力が足りない", 120, 30, PURP, size=44, fg="#fff", L=0, o=0.2),
    quote("我が神性を私から切り離せ。<br>私の意思でお前に与える", "イノセンス", 20, 140, 680, size=44, L=0, o=w(0, "我が", -0.4)),
    face(INN2, "イノセンス", "人間になった", 30, 430, w=260, h=170, color=GOLD, L=1, o=0.1),
    quote("弟よ、お前は……<br>我が誇りだ", "イノセンス", 320, 450, 380, size=40, L=1, o=w(1, "弟よ", -0.4))])

# 11・12 ほかにも
SS_MORE = ZS("s-05-more", "アクト 5 では<em>ほかにも</em>", 11, 12, lambda w: [
    box("お母さんの亡骸", 120, 80, 480, color=GREEN, size=52, sub="兄弟のお母さん<br>穢れを防ぐ守り", L=1, o=w(1, "亡骸", -0.3), se="plaque"),
    box("救世主", 120, 420, 480, color=RED, size=60, sub="教団が育てた<br>完璧な指導者", L=1, o=w(1, "救世主", -0.3))])

# 13 続きは本編へ
SS_END = ZS("s-06-end", "<em>続き</em>は本編で", 13, 13, lambda w: [
    P(_thumb(), 44, 60, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("救世主との決戦", 170, 470, PINK, size=50, L=0, o=w(0, "続き", -0.3)),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=0, o=w(0, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_SIN, SS_GOD, SS_GIVE, SS_MORE, SS_END]
