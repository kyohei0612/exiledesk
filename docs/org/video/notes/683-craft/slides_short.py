"""ショート: 1.0.0 の新しいクラフト素材 (縦 1080x1920、short-script.md の 10 行、オーナー 12-08「台本おｋ」)。
1 章 (slides_1.py) の部品を縦に組み直す。台詞 z = ずんだもん、m = めたん。
置き場 (オーナー 12-08「2 人は下で字幕は真ん中」): 上の帯 y 0〜96・見出し y 130〜・絵の上の段 A = y 250〜720・字幕 y 760〜1060 (x 40〜940)・
絵の下の段 B = y 1100〜1380 (x 940 より右は YouTube の押しボタンなので字を置かない)・2 人 y 1440〜 (下の題の所は絵だけ)。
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


# 1 つかみ: 要らない MOD → 消えない MOD
_hook = [("z", "1.0.0 で、要らない MOD を「消えない MOD」に変えられるようになるのだ！", "装備の札の要らない MOD が光ってフラクチャー MOD に")]
SS_HOOK = S("s-01-hook", "1.0.0 の<em>新しい素材</em>", _hook, lambda w: [
    card("装備 (レア)", [("MOD 1", "m"), dict(old=("要らない MOD", "r"), new=("フラクチャー MOD", "g"), L=0, o=w(0, "消えない", -0.2), lock=True),
                       ("MOD 3", "m")], 90, 290, 900, L=0, o=0.1, fx="up"),
    big("要らない MOD が<br><b>消えない MOD</b> に", 40, 1110, 900, L=0, o=w(0, "消えない", 0.2), fx="up", se="plaque",
        style="text-align:center")])

# 2 城の宝物庫
_castle = [("m", "城を攻め落とすと見つかる宝物庫で、新しいクラフト素材が手に入るの。", "城を攻め落とす → 宝箱 → 素材 3 つ")]
SS_CASTLE = S("s-02-castle", "城の<em>宝物庫</em>で見つかる", _castle, lambda w: [
    plq("城を攻め落とす", 80, 380, 400, L=0, o=w(0, "城を", -0.2), fx="left"),
    arrow(500, 335, L=0, o=w(0, "見つかる", -0.3)),
    P(chest(240), 660, 300, L=0, o=w(0, "宝物庫", -0.3), fx="zoom", se="treasure"),
    plq("宝物庫", 700, 510, 200, L=0, o=w(0, "宝物庫", 0.2), fx="up", style="text-align:center"),
    *[ic(k, 160, 110 + i * 270, 1100, L=0, o=w(0, "新しいクラフト素材", 0.1 + i * 0.25), fx="spin", pulse=True) for i, k in enumerate(MATS)],
    P(serif("新しい<span style='color:#ffd36b'>クラフト素材</span>", 56, align="center"), 40, 1290, 900, L=0, o=w(0, "新しいクラフト素材", 0.2), fx="up")])

# 3 素材 3 種 (2 つは字幕の上、3 つ目は下)
_mats = [("m", "素材は 3 種類。武器と矢筒はクリムゾンアイアン、防具とベルトはスカーレットハイド、アミュレットと指輪はヴァーミリオンゴールドよ。", "3 つの段に素材と使う装備が順に出る")]
_mat_rows = [("クリムゾンアイアン", "武器・矢筒", [MACE, "Quivers_Basetypes_QuiverBroadhead"], "クリムゾン"),
             ("スカーレットハイド", "防具・ベルト", ["Armours_BodyArmours_Basetypes_BodyStr01", "Belts_Basetypes_Belt01"], "スカーレット"),
             ("ヴァーミリオンゴールド", "アミュレット・指輪", ["Amulets_Basetypes_AmberAmulet", "Rings_Basetypes_GoldRing"], "ヴァーミリオン")]
_row_box = ('<div style="width:880px;height:180px;border:4px solid #7a6535;background:linear-gradient(#1a1410e6,#0d0a08e6);'
            'box-shadow:0 0 0 3px #0b0807,0 0 0 5px #4a3d22,0 0 40px rgba(0,0,0,.9)"></div>')


def _mat_parts(w) -> list[str]:
    out = [P('<div class=serif style="font-size:30px;color:#b08d45">ゲームのデータ (poe2db) より</div>', 60, 680, L=0, o=0.2, fx="fade")]
    for i, (name, use, bases, key) in enumerate(_mat_rows):
        y, t = (270, 470, 1120)[i], w(0, key, -1.2)
        out += [P(_row_box, 50, y, L=0, o=t, fx="pop"),
                ic(MATS[i], 150, 75, y + 15, L=0, o=t + 0.2, fx="zoom", pulse=True),
                P(serif(name, 44, "#ffd36b"), 245, y + 22, L=0, o=t + 0.4, fx="left"),
                P(serif(use, 36), 245, y + 100, L=0, o=t + 0.7, fx="fade"),
                *[ic(b, 100, 690 + j * 110, y + 40, L=0, o=t + 0.8 + j * 0.15, fx="pop") for j, b in enumerate(bases)]]
    return out


SS_MATS = S("s-03-mats", "新しい素材は <em>3 種類</em>", _mats, _mat_parts)

# 4 印 → 台 → フラクチャー
_use = [("z", "どう使うのだ？", "装備の札"),
        ("m", "まず、要らない MOD を自分で選んで、「フォージマーク」という印を付けるわ。", "行を選ぶ枠 → 印 → 札"),
        ("m", "次に、フォージマスターズベンチでリフォージすると、印の MOD がランダムなフラクチャー MOD に変わる流れみたい。", "台 → 印の行が光ってフラクチャーに"),
        ("z", "フラクチャー MOD は、あとでクラフトしても消えずに残る MOD なのだ！", "鎖と錠、「消えない」")]
SS_USE = S("s-04-use", "印を付けて<em>台で作り直す</em>", _use, lambda w: [
    card("装備 (レア)", [("MOD 1", "m"), dict(old=("要らない MOD", "r"), new=("フラクチャー MOD", "g"), L=2, o=w(2, "ランダムな"), lock=True),
                       ("MOD 3", "m")], 90, 290, 900, L=0, o=0.1, fx="up"),
    P('<div style="width:872px;height:88px;border:5px solid #ffd36b;box-shadow:0 0 30px #ffd36b"></div>', 104, 472,
      L=1, o=w(1, "選んで"), fx="pop", pulse=True, out_L=2, out_o=w(2, "ランダムな")),
    P(mark(64), 880, 484, L=1, o=w(1, "印を", -0.2), fx="zoom", out_L=2, out_o=w(2, "ランダムな")),
    P(mark(100), 110, 1130, L=1, o=w(1, "フォージマーク", -0.1), fx="zoom", out_L=2, out_o=-0.1),
    plq("フォージマーク", 250, 1142, 420, L=1, o=w(1, "フォージマーク", 0.3), fx="right", pulse=True, se="plaque", out_L=2, out_o=-0.1),
    P('<div class=serif style="font-size:30px;color:#a9c4ea;border:2px solid #4a6a9a;padding:4px 16px;background:rgba(25,40,70,.6)">攻略サイトの事前情報</div>',
      90, 680, L=2, o=0.1, fx="fade", out_L=3, out_o=-0.1),
    P(anvil(200), 70, 1110, L=2, o=w(2, "フォージマスターズ", -0.2), fx="zoom", out_L=3, out_o=-0.1),
    plq("フォージマスターズベンチ", 300, 1120, 620, L=2, o=w(2, "フォージマスターズ", 0.3), fx="right", out_L=3, out_o=-0.1, style="text-align:center"),
    P(serif("リフォージ", 52, "#ffb060"), 500, 1230, L=2, o=w(2, "リフォージ"), fx="up", out_L=3, out_o=-0.1),
    P('<div class=chain style="position:relative;height:350px"></div>', 76, 290, 18, L=3, o=w(3, "消えずに", -0.3), fx="wipe"),
    P('<div class=chain style="position:relative;height:350px"></div>', 986, 290, 18, L=3, o=w(3, "消えずに", 0.0), fx="wipe"),
    P(lock(80), 80, 1140, L=3, o=w(3, "残る", -0.3), fx="down"),
    P(serif("あとでクラフトしても<br><span style='color:#ffd36b'>消えずに残る</span>", 54, align="center"), 140, 1110, 800,
      L=3, o=w(3, "クラフトしても", -0.2), fx="up", se="plaque")])

# 5 印のきまり → 本編へ
_rule = [("m", "印は何個も付けられるけど、一度フラクチャーが付いた装備には、もう付けられないそうよ。", "印 2 つ ✓ / フラクチャー済み ✕"),
         ("z", "細かい動きは、実装されたら試してみるのだ！", "判子"),
         ("m", "フラックスやフラクチャーの変更は、本編の動画で解説しているわ。", "本編のサムネ")]


def _thumb() -> str:
    b = (ROOT / "video" / "output" / "683-craft_thumb.jpg").read_bytes()
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(b).decode()}" style="width:800px;height:450px;'
            'border:5px solid #c9a95a;box-shadow:0 0 0 4px #0b0807,0 0 50px rgba(217,164,65,.6)">')


SS_RULE = S("s-05-rule", "印のきまり (事前情報)", _rule, lambda w: [
    card("装備 (レア)", [("MOD 1" + MK.format(mark(46)), "m"), ("MOD 2" + MK.format(mark(46)), "m"), ("MOD 3", "m")], 70, 270, 450,
         L=0, o=0.1, fx="left", out_L=2, out_o=-0.1),
    P(serif("何個も付けられる", 34, "#5fd068", "center"), 70, 655, 450, L=0, o=w(0, "何個も"), fx="up", out_L=2, out_o=-0.1),
    card("フラクチャー済み", [("フラクチャー MOD", "g"), ("MOD 2", "m"), ("MOD 3", "m")], 560, 270, 450,
         L=0, o=w(0, "一度"), fx="right", out_L=2, out_o=-0.1),
    P(mark(60), 860, 450, L=0, o=w(0, "もう", -0.3), fx="down", out_L=2, out_o=-0.1),
    xmark(800, 390, 180, 180, L=0, o=w(0, "付けられない"), out_L=2, out_o=-0.1),
    P(serif("もう付けられない", 34, "#ff7a6a", "center"), 560, 655, 450, L=0, o=w(0, "付けられない", 0.3), fx="up", out_L=2, out_o=-0.1),
    stamp("実装されたら 試す！", 220, 1150, 60, L=1, o=w(1, "実装", -0.2), fx="zoom", d=0.45, out_L=2, out_o=-0.1),
    P(_thumb(), 140, 260, L=2, o=0.1, fx="zoom", d=0.6, se="title"),
    plq("▶ 本編は関連動画から", 150, 1150, 640, L=2, o=w(2, "本編", -0.2), fx="up", pulse=True, style="text-align:center")])

SLIDES = [SS_HOOK, SS_CASTLE, SS_MATS, SS_USE, SS_RULE]
