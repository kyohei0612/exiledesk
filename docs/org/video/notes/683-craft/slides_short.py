"""ショート: 1.0.0 の新しいクラフト素材 (縦 1080x1920、short-script.md の 10 行、オーナー 12-08「台本おｋ」)。
1 章 (slides_1.py) の部品を縦に組み直す。台詞 z = ずんだもん、m = めたん。
置き場 (オーナー 12-08「優先は動画のほうでその下に邪魔にならんよーに字幕、メタンとずんだもんはマジでめっちゃ↓に」): 上の帯 y 0〜96・見出し y 112〜・
絵は Z() の箱 (720x793 で組み、1.5 倍して x 0〜1080・y 250〜1440)・字幕 y 1452〜1692 (compose.py の SHORT_TELOP)・2 人は一番下で顔だけ。
作り: V683_SHORT=1 (build_all.py --short・voice.py --short・compose.py --short)。"""

import base64
from pathlib import Path

from anim_kit import P, anvil, arrow, big, cap, card, chest, ic, lock, mark, plq, xmark
from anim_lib import Slide, at_word
from slides_0 import stamp
from slides_1 import MACE, MATS

ROOT = Path(__file__).resolve().parents[5]
MK = '<span style="display:inline-block;vertical-align:middle;margin-left:14px">{}</span>'


def mk(lines, sid):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid, head, lines, build, **kw) -> Slide:
    return Slide(sid, "", head, lines, build(mk(lines, sid)), **kw)


def serif(text: str, size: int, color: str = "#f0e2bd", align: str = "left") -> str:
    return (f'<div class=serif style="font-size:{size}px;font-weight:900;color:{color};text-align:{align};'
            f'line-height:1.3;text-shadow:0 3px 0 #000">{text}</div>')


ZW, ZH, ZTOP, ZK = 720, 793, 250, 1.5


def Z(parts: list[str]) -> list[str]:
    """部品を 720x793 の箱に入れ、箱ごと 1.5 倍して縦の画面の幅いっぱい (y 250〜1440) に出す (字も 1.5 倍)。"""
    return [f'<div style="position:absolute;left:0;top:{ZTOP}px;width:{ZW}px;height:{ZH}px;transform:scale({ZK});transform-origin:0 0">'
            + "".join(parts) + "</div>"]


def ZS(sid, head, lines, build) -> Slide:
    return S(sid, head, lines, lambda w: Z(build(w)))


# 1 つかみ: 要らない MOD → 消えない MOD
_hook = [("z", "1.0.0 で、要らない MOD を「消えない MOD」に変えられるようになるのだ！", "装備の札の要らない MOD が光ってフラクチャー MOD に")]
SS_HOOK = ZS("s-01-hook", "1.0.0 の<em>新しい素材</em>", _hook, lambda w: [
    card("装備 (レア)", [("MOD 1", "m"), dict(old=("要らない MOD", "r"), new=("フラクチャー MOD", "g"), L=0, o=w(0, "消えない", -0.2), lock=True),
                       ("MOD 3", "m")], 20, 30, 680, L=0, o=0.1, fx="up"),
    *[ic(k, 130, 70 + i * 220, 460, L=0, o=w(0, "変えられる", -0.3 + i * 0.15), fx="pop") for i, k in enumerate(MATS)],
    P(serif("要らない MOD が<br><span style='color:#ffd36b'>消えない MOD</span> に", 58, align="center"), 0, 620, 720,
      L=0, o=w(0, "消えない", 0.2), fx="up", se="plaque")])

# 2 城の宝物庫
_castle = [("m", "城を攻め落とすと見つかる宝物庫で、新しいクラフト素材が手に入るの。", "城を攻め落とす → 宝箱 → 素材 3 つ")]
SS_CASTLE = ZS("s-02-castle", "城の<em>宝物庫</em>で見つかる", _castle, lambda w: [
    plq("城を攻め落とす", 10, 90, None, L=0, o=w(0, "城を", -0.2), fx="left"),
    P('<div class=arrow style="font-size:80px">→</div>', 370, 70, L=0, o=w(0, "見つかる", -0.3)),
    P(chest(200), 490, 30, L=0, o=w(0, "宝物庫", -0.3), fx="zoom", se="treasure"),
    plq("宝物庫", 515, 200, None, L=0, o=w(0, "宝物庫", 0.2), fx="up"),
    *[ic(k, 180, 20 + i * 240, 360, L=0, o=w(0, "新しいクラフト素材", 0.1 + i * 0.25), fx="spin", pulse=True) for i, k in enumerate(MATS)],
    P(serif("新しい<span style='color:#ffd36b'>クラフト素材</span>", 60, align="center"), 0, 610, 720, L=0, o=w(0, "新しいクラフト素材", 0.2), fx="up")])

# 3 素材 3 種
_mats = [("m", "素材は 3 種類。武器と矢筒はクリムゾンアイアン、防具とベルトはスカーレットハイド、アミュレットと指輪はヴァーミリオンゴールドよ。", "3 つの段に素材と使う装備が順に出る")]
_mat_rows = [("クリムゾンアイアン", "武器・矢筒", [MACE, "Quivers_Basetypes_QuiverBroadhead"], "クリムゾン"),
             ("スカーレットハイド", "防具・ベルト", ["Armours_BodyArmours_Basetypes_BodyStr01", "Belts_Basetypes_Belt01"], "スカーレット"),
             ("ヴァーミリオンゴールド", "アミュレット・指輪", ["Amulets_Basetypes_AmberAmulet", "Rings_Basetypes_GoldRing"], "ヴァーミリオン")]
_row_box = ('<div style="width:680px;height:220px;border:3px solid #7a6535;background:linear-gradient(#1a1410e6,#0d0a08e6);'
            'box-shadow:0 0 0 2px #0b0807,0 0 0 4px #4a3d22,0 0 30px rgba(0,0,0,.9)"></div>')


def _mat_parts(w) -> list[str]:
    out = []
    for i, (name, use, bases, key) in enumerate(_mat_rows):
        y, t = 10 + i * 240, w(0, key, -1.2)
        out += [P(_row_box, 20, y, L=0, o=t, fx="pop"),
                ic(MATS[i], 150, 35, y + 35, L=0, o=t + 0.2, fx="zoom", pulse=True),
                P(serif(name, 42, "#ffd36b"), 200, y + 30, L=0, o=t + 0.4, fx="left"),
                P(serif(use, 36), 200, y + 105, L=0, o=t + 0.7, fx="fade"),
                *[ic(b, 80, 530 + j * 85, y + 120, L=0, o=t + 0.8 + j * 0.15, fx="pop") for j, b in enumerate(bases)]]
    out.append(P('<div class=serif style="font-size:22px;color:#b08d45;text-align:center">ゲームのデータ (poe2db) より</div>', 0, 740, 720, L=0, o=0.2, fx="fade"))
    return out


SS_MATS = ZS("s-03-mats", "新しい素材は <em>3 種類</em>", _mats, _mat_parts)

# 4 印 → 台 → フラクチャー
_use = [("z", "どう使うのだ？", "装備の札"),
        ("m", "まず、要らない MOD を自分で選んで、「フォージマーク」という印を付けるわ。", "行を選ぶ枠 → 印 → 札"),
        ("m", "次に、フォージマスターズベンチでリフォージすると、印の MOD がランダムなフラクチャー MOD に変わる流れみたい。", "台 → 印の行が光ってフラクチャーに"),
        ("z", "フラクチャー MOD は、あとでクラフトしても消えずに残る MOD なのだ！", "鎖と錠、「消えない」")]
SS_USE = ZS("s-04-use", "印を付けて<em>台で作り直す</em>", _use, lambda w: [
    card("装備 (レア)", [("MOD 1", "m"), dict(old=("要らない MOD", "r"), new=("フラクチャー MOD", "g"), L=2, o=w(2, "ランダムな"), lock=True),
                       ("MOD 3", "m")], 20, 30, 680, L=0, o=0.1, fx="up"),
    P('<div style="width:652px;height:88px;border:5px solid #ffd36b;box-shadow:0 0 30px #ffd36b"></div>', 34, 212,
      L=1, o=w(1, "選んで"), fx="pop", pulse=True, out_L=2, out_o=w(2, "ランダムな")),
    P(mark(64), 590, 224, L=1, o=w(1, "印を", -0.2), fx="zoom", out_L=2, out_o=w(2, "ランダムな")),
    P(mark(120), 77, 520, L=1, o=w(1, "フォージマーク", -0.1), fx="zoom", out_L=2, out_o=-0.1),
    plq("<span style='font-size:52px'>フォージマーク</span>", 227, 535, None, L=1, o=w(1, "フォージマーク", 0.3), fx="right", pulse=True, se="plaque",
        out_L=2, out_o=-0.1),
    P('<div class=serif style="font-size:24px;color:#a9c4ea;border:2px solid #4a6a9a;padding:2px 12px;background:rgba(25,40,70,.6)">攻略サイトの事前情報</div>',
      430, 440, L=2, o=0.1, fx="fade", out_L=3, out_o=-0.1),
    P(anvil(170), 35, 505, L=2, o=w(2, "フォージマスターズ", -0.2), fx="zoom", out_L=3, out_o=-0.1),
    plq("<span style='font-size:34px'>フォージマスターズベンチ</span>", 220, 520, None, L=2, o=w(2, "フォージマスターズ", 0.3), fx="right",
        out_L=3, out_o=-0.1),
    P(serif("リフォージ", 48, "#ffb060"), 330, 620, L=2, o=w(2, "リフォージ"), fx="up", out_L=3, out_o=-0.1),
    P('<div class=chain style="position:relative;height:390px"></div>', 8, 30, 14, L=3, o=w(3, "消えずに", -0.3), fx="wipe"),
    P('<div class=chain style="position:relative;height:390px"></div>', 698, 30, 14, L=3, o=w(3, "消えずに", 0.0), fx="wipe"),
    P(lock(110), 305, 470, L=3, o=w(3, "残る", -0.3), fx="down"),
    P(serif("あとでクラフトしても<br><span style='color:#ffd36b'>消えずに残る</span>", 52, align="center"), 0, 610, 720,
      L=3, o=w(3, "クラフトしても", -0.2), fx="up", se="plaque")])

# 5 印のきまり → 本編へ
_rule = [("m", "印は何個も付けられるけど、一度フラクチャーが付いた装備には、もう付けられないそうよ。", "印 2 つ ✓ / フラクチャー済み ✕"),
         ("z", "細かい動きは、実装されたら試してみるのだ！", "判子"),
         ("m", "フラックスやフラクチャーの変更は、本編の動画で解説しているわ。", "本編のサムネ")]


def _thumb() -> str:
    b = (ROOT / "video" / "output" / "683-craft_thumb.jpg").read_bytes()
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(b).decode()}" style="width:680px;height:383px;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


SS_RULE = ZS("s-05-rule", "印のきまり (事前情報)", _rule, lambda w: [
    P(mark(100), 55, 60, L=0, o=w(0, "印は", -0.1), fx="zoom", out_L=1, out_o=-0.1),
    P(mark(100), 185, 60, L=0, o=w(0, "何個も", -0.2), fx="zoom", out_L=1, out_o=-0.1),
    P(serif("何個も<br>付けられる", 50, "#5fd068", "center"), 20, 200, 300, L=0, o=w(0, "何個も"), fx="up", out_L=1, out_o=-0.1),
    card("フラクチャー済み", [("フラクチャー", "g"), ("MOD 2", "m"), ("MOD 3", "m")], 330, 30, 370,
         L=0, o=w(0, "一度"), fx="right", out_L=1, out_o=-0.1),
    P(mark(60), 610, 140, L=0, o=w(0, "もう", -0.3), fx="down", out_L=1, out_o=-0.1),
    xmark(430, 110, 180, 180, L=0, o=w(0, "付けられない"), out_L=1, out_o=-0.1),
    P(serif("もう<br>付けられない", 50, "#ff7a6a", "center"), 330, 450, 370, L=0, o=w(0, "付けられない", 0.3), fx="up", out_L=1, out_o=-0.1),
    stamp("実装されたら試す！", 95, 300, 54, L=1, o=w(1, "実装", -0.2), fx="zoom", d=0.45, out_L=2, out_o=-0.1),
    P(_thumb(), 20, 60, L=2, o=0.1, fx="zoom", d=0.6, se="title"),
    plq("<span style='font-size:50px'>▶ 本編は関連動画から</span>", 60, 560, 600, L=2, o=w(2, "本編", -0.2), fx="up", pulse=True,
        style="text-align:center")])

SLIDES = [SS_HOOK, SS_CASTLE, SS_MATS, SS_USE, SS_RULE]
