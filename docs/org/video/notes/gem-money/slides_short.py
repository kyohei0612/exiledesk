"""ショート: 寝る前に 40 回コネたら、朝どうなる？ (縦 1080x1920、short-script.md の 12 行。オーナー 12-28「おｋ公開後ショート作っておｋ」)。
作り方は story-endgame1/slides_short.py と同じ: 本編の部品 (kit.py の札・判子、anim_kit のアイコン) を 720x793 の箱に組み、
箱ごと ZK 倍して見出しと字幕の間 (short_layout.PIC) に出す。置き場は short_layout.py (決まり 8)。
作り: voice.py --short・build_all.py --short・compose.py --short。"""

import base64
from pathlib import Path

from anim_kit import P, ic
from kit import GOLD, GREEN, PINK, RED, big, box, chip, slides_of, stamp
from short_layout import PIC, ZH, ZK, ZW

ROOT = Path(__file__).resolve().parents[5]
GRAY = "#8a8478"
S = slides_of("9")


def Z(parts: list[str]) -> list[str]:
    """部品を 720x793 の箱に入れ、箱ごと ZK 倍して見出しと字幕の間 (short_layout.PIC) に出す (字も ZK 倍)。"""
    return [f'<div style="position:absolute;left:{PIC[0]}px;top:{PIC[1]}px;width:{ZW}px;height:{ZH}px;transform:scale({ZK});transform-origin:0 0">'
            + "".join(parts) + "</div>"]


def ZS(sid: str, head: str, a: str, b: str, build):  # noqa: ANN001, ANN201
    return S(sid, head, a, b, lambda w: Z(build(w)))


def _thumb() -> str:
    """本編のサムネ (オーナーの絵)。"""
    f = ROOT / "video" / "output" / "gem_money-thumb" / "owner_final.jpg"
    return (f'<img src="data:image/jpeg;base64,{base64.b64encode(f.read_bytes()).decode()}" style="width:632px;height:356px;object-fit:cover;'
            'border:4px solid #c9a95a;box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">')


def count(label: str, n: str, x: int, color: str, **kw) -> str:
    """結果の箱 (名前 + 大きな数)。"""
    return P(f'<div class=serif style="width:214px;text-align:center;border:4px solid {color};border-radius:18px;background:rgba(20,16,11,.9);'
             f'box-shadow:0 0 24px {color}66;padding:14px 6px"><div style="font-size:34px;font-weight:900;color:{color};white-space:nowrap">{label}</div>'
             f'<div style="font-size:96px;font-weight:900;color:#f0e2bd;line-height:1.1">{n}<span style="font-size:40px"> 個</span></div></div>', x, 120, **kw)


# 9-1・9-2 つかみ: 寝る前に 40 回
SS_HOOK = ZS("s-01-hook", "寝る前に <em>40 回</em>", "9-1", "9-2", lambda w: [
    ic("gem_uncut_skill", 220, 250, 40, L=0, o=0.1, fx="up"),
    big("寝る前に 40 回コネたら", 0, 280, 720, size=58, L=0, o=w(0, "40 回", -0.2), se="title"),
    big("朝どうなる？", 0, 405, 720, size=58, color=GOLD, L=0, o=w(0, "朝", -0.1)),
    box("42 神 → 40 回", 110, 520, 500, color=GOLD, size=56, sub="天秤の予算", L=1, o=w(1, "42 神", -0.3), se="plaque"),
    chip("計算どおりならの例", 160, 712, PINK, size=40, L=1, o=w(1, "例", -0.3))])

# 9-3・9-4 全部に まとめて
SS_STEPS = ZS("s-02-steps", "全部に <em>まとめて</em>", "9-3", "9-4", lambda w: [
    ic("gemcutter", 170, 30, 60, L=0, o=w(0, "品質", -0.3)),
    chip("品質 20%", 8, 250, GREEN, size=34, L=0, o=w(0, "20%", -0.2)),
    ic("jeweller_perfect", 170, 275, 60, L=0, o=w(0, "宝飾職人", -0.3)),
    chip("5 ソケット", 248, 250, GOLD, size=34, L=0, o=w(0, "5 個", -0.2)),
    ic("vaal", 170, 520, 60, L=1, o=w(1, "ヴァールオーブ", -0.3)),
    chip("コラプト", 520, 250, RED, fg="#fff", size=34, L=1, o=w(1, "ヴァールオーブ", 0.1)),
    big("40 個 全部に", 0, 420, 720, size=84, L=0, o=w(0, "全部", -0.2), se="plaque")])

# 9-5・9-6 結果
SS_RESULT = ZS("s-03-result", "この例の <em>結果</em>", "9-5", "9-6", lambda w: [
    count("レベル +1", "5", 10, GREEN, L=0, o=w(0, "レベル", -0.3), se="plaque"),
    count("品質 23%", "4", 253, GOLD, L=0, o=w(0, "品質", -0.3)),
    count("失敗品", "31", 496, GRAY, L=0, o=w(0, "失敗品", -0.3)),
    big("？", 290, 420, 140, size=150, color=GOLD, L=1, o=w(1, "どうする", -0.2))])

# 9-7 品質 23% に結晶
SS_CRYS = ZS("s-04-crystal", "品質 23% に <em>結晶</em>", "9-7", "9-7", lambda w: [
    ic("crystallised_corruption", 200, 260, 50, L=0, o=w(0, "結晶", -0.3), fx="pop"),
    chip("壊れて消えた × 2", 160, 270, RED, fg="#fff", size=44, L=0, o=w(0, "壊れて", -0.2)),
    chip("外れ × 1", 250, 390, GRAY, fg="#fff", size=44, L=0, o=w(0, "外れ", -0.2)),
    chip("完成品 × 1", 220, 510, GREEN, size=52, L=0, o=w(0, "完成品", -0.2)),
    stamp("完成品！", 230, 650, 60, color=GREEN, L=0, o=w(0, "なったわ", 0.0))])

# 9-8・9-9 出品して寝る → 朝
SS_NIGHT = ZS("s-05-night", "出品して <em>寝る</em>だけ", "9-8", "9-9", lambda w: [
    big("z z Z", 0, 80, 720, size=120, color="#c8e6ff", L=0, o=w(0, "寝る", -0.2), out_L=1, out_o=0.0),
    big("出品して寝るだけ", 0, 300, 720, size=64, L=0, o=w(0, "出品", -0.2), out_L=1, out_o=0.0),
    chip("おはよう", 250, 560, GOLD, size=52, L=1, o=w(1, "おはよう", -0.2)),
    stamp("売れた！", 210, 330, 92, color=RED, L=1, o=w(1, "売れて", -0.1))])

# 9-10・9-11 収支 (計算)
SS_SUM = ZS("s-06-sum", "この例の <em>収支</em>", "9-10", "9-11", lambda w: [
    box("売上 67 神", 110, 40, 500, color=GOLD, size=60, sub="レベル 21 × 5 ・ 完成品 × 1", L=0, o=0.2, fx="fade", se="plaque"),
    box("素材代 約 42 神", 110, 250, 500, color=RED, size=56, L=0, o=w(0, "42 神", -0.3)),
    box("約 +25 神 (計算)", 80, 412, 560, color=GREEN, size=64, L=0, o=w(0, "25 神", -0.3)),
    chip("値段 ＝ 例 ・ 確率 ＝ 推定", 105, 635, PINK, size=40, L=1, o=w(1, "推定", -0.4))])

# 9-12 続きは本編へ
SS_END = ZS("s-07-end", "<em>続き</em>は本編で", "9-12", "9-12", lambda w: [
    P(_thumb(), 44, 60, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("手順と計算の中身", 180, 470, PINK, size=44, L=0, o=0.3),
    chip("▶ 本編は関連動画から", 110, 600, RED, size=48, fg="#fff", L=0, o=w(0, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_STEPS, SS_RESULT, SS_CRYS, SS_NIGHT, SS_SUM, SS_END]
