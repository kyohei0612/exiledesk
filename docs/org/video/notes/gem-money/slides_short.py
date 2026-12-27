"""ショート: 寝る前に 40 回コネたら、朝どうなる？ (縦 1080x1920、short-script.md の 12 行。オーナー 12-28「おｋ公開後ショート作っておｋ」)。
作り方は story-endgame1/slides_short.py と同じ: 部品を 720x793 の箱に組み、箱ごと ZK 倍して見出しと字幕の間 (short_layout.PIC) に出す。
12-28 の 2 回目 (ブラック): アイコン・札・数を枠いっぱいまで大きく (決まり 8「見出しと字幕の間に収まる一番大きい大きさ」)。
9-3・9-4 は 40 個の並びが段ごとに光って変わる・9-5 はその 40 個を 5・4・31 に色分け・9-8 は寝ているずんだもん (サムネの透過、原石無し)。
作り: voice.py --short・build_all.py --short・compose.py --short。"""

import base64
from pathlib import Path

from anim_kit import P, ic, ic_uri
from kit import GOLD, GREEN, PINK, RED, big, box, chip, slides_of, stamp
from short_layout import PIC, ZH, ZK, ZW

ROOT = Path(__file__).resolve().parents[5]
THUMB = ROOT / "video" / "output" / "gem_money-thumb"
GRAY = "#8a8478"
GEM = "SkillGemSpark_gem"  # 例のジェム (本編 6 章と同じスパーク)
S = slides_of("9")

# 置いてよい縦は箱の中の y 45〜760 (上は見出しが出る動き、下は字幕の名前の札に掛けない。重なりの見張りで測った)
# 40 個の並び: 8 × 5 マス (88px)。箱の中の x 2・y 255 から
GX, GY, GC, GCOLS, GROWS = 2, 255, 88, 8, 5
GW, GH = GCOLS * GC + 12, GROWS * GC + 12


def Z(parts: list[str]) -> list[str]:
    """部品を 720x793 の箱に入れ、箱ごと ZK 倍して見出しと字幕の間 (short_layout.PIC) に出す (字も ZK 倍)。"""
    return [f'<div style="position:absolute;left:{PIC[0]}px;top:{PIC[1]}px;width:{ZW}px;height:{ZH}px;transform:scale({ZK});transform-origin:0 0">'
            + "".join(parts) + "</div>"]


def ZS(sid: str, head: str, a: str, b: str, build):  # noqa: ANN001, ANN201
    return S(sid, head, a, b, lambda w: Z(build(w)))


def uri(f: Path) -> str:
    mime = "image/jpeg" if f.suffix == ".jpg" else "image/png"
    return f"data:{mime};base64," + base64.b64encode(f.read_bytes()).decode()


def cell(i: int) -> tuple[int, int]:
    """並びの i 番目のマスの左上 (並びの窓の中)"""
    return 6 + (i % GCOLS) * GC, 6 + (i // GCOLS) * GC


def grid(key: str, **kw) -> str:
    """40 個の並び (マスの窓 + アイコン)。"""
    src = ic_uri(key)
    cells = "".join(f'<div style="position:absolute;left:{x}px;top:{y}px;width:{GC - 4}px;height:{GC - 4}px;background:linear-gradient(#17130e,#0d0b08);'
                    f'border:1px solid #3a3226"></div><img src="{src}" style="position:absolute;left:{x + 6}px;top:{y + 6}px;width:{GC - 16}px;height:{GC - 16}px">'
                    for x, y in (cell(i) for i in range(40)))
    return P(f'<div style="position:relative;width:{GW}px;height:{GH}px;border:3px solid #6b5a3a;border-radius:8px;background:rgba(10,8,6,.94);'
             f'box-shadow:0 0 40px #000">{cells}</div>', GX, GY, **kw)


def marks(idx: range, color: str, gray: bool = False, **kw) -> str:
    """並びの一部のマスに色の枠 (gray = 暗くする)。"""
    inner = "".join(
        f'<div style="position:absolute;left:{x + 3}px;top:{y + 3}px;width:{GC - 4}px;height:{GC - 4}px;border-radius:4px;'
        + ("background:rgba(0,0,0,.62);" if gray else f"border:5px solid {color};box-shadow:0 0 16px {color},inset 0 0 14px {color}88;")
        + '"></div>' for x, y in (cell(i) for i in idx))
    kw.setdefault("ok", "並びのマスの色分け")
    kw.setdefault("se", "none")
    return P(f'<div style="position:relative;width:{GW}px;height:{GH}px">{inner}</div>', GX, GY, fx="fade", d=0.25, **kw)


def sweep(color: str, L: int, o: float) -> list[str]:
    """並びを上の行から順に光らせる (全部が変わる様子)"""
    return [P(f'<div style="width:{GW - 12}px;height:{GC - 2}px;border-radius:6px;background:{color}66;box-shadow:0 0 22px {color}"></div>',
              GX + 6, GY + 6 + r * GC, L=L, o=o + 0.09 * r, fx="fade", d=0.2, out_L=L, out_o=o + 0.09 * r + 0.45, se="none", ok="並びを光らせる")
            for r in range(GROWS)]


def count(label: str, n: str, x: int, color: str, **kw) -> str:
    """結果の箱 (名前 + 大きな数)。"""
    return P(f'<div class=serif style="width:220px;text-align:center;border:5px solid {color};border-radius:18px;background:rgba(20,16,11,.92);'
             f'box-shadow:0 0 26px {color}77;padding:10px 4px"><div style="font-size:38px;font-weight:900;color:{color};white-space:nowrap">{label}</div>'
             f'<div style="font-size:104px;font-weight:900;color:#f0e2bd;line-height:1.05">{n}<span style="font-size:44px"> 個</span></div></div>', x, 45, **kw)


def step_top(key: str, label: str, color: str, L: int, o: float, out_L: int, out_o: float) -> list[str]:
    """段の大きなアイコンと名前 (次の段で入れ替わる)"""
    return [ic(key, 190, 50, 50, L=L, o=o, fx="fade", d=0.25, out_L=out_L, out_o=out_o, se="none"),
            big(label, 260, 95, 450, size=76, color=color, L=L, o=o, fx="fade", d=0.25, out_L=out_L, out_o=out_o)]


# 9-1・9-2 つかみ: 寝る前に 40 回
SS_HOOK = ZS("s-01-hook", "寝る前に <em>40 回</em>", "9-1", "9-2", lambda w: [
    ic("gem_uncut_skill", 170, 275, 45, L=0, o=0.1, fx="fade"),
    big("寝る前に 40 回コネたら", 0, 232, 720, size=52, L=0, o=w(0, "40 回", -0.2), se="title"),
    big("朝どうなる？", 0, 330, 720, size=76, color=GOLD, L=0, o=w(0, "朝", -0.1)),
    box("42 神 → 40 回", 50, 452, 620, color=GOLD, size=70, sub="天秤の予算", L=1, o=w(1, "42 神", -0.3), fx="fade", se="plaque"),
    chip("計算どおりならの例", 160, 676, PINK, size=40, L=1, o=w(1, "例", -0.3))])

# 9-3・9-4 40 個を全部 まとめて
SS_STEPS = ZS("s-02-steps", "40 個を <em>まとめて</em>", "9-3", "9-4", lambda w: [
    grid(GEM, t=0.0, fx="fade", d=0.3, se="none"),
    big("ジェム 40 個", 0, 90, 720, size=84, t=0.0, fx="fade", d=0.3, out_L=0, out_o=w(0, "品質", -0.4)),
    *step_top("gemcutter", "品質 20%", GREEN, 0, w(0, "品質", -0.3), 0, w(0, "宝飾職人", -0.45)),
    *sweep(GREEN, 0, w(0, "20%", -0.2)),
    *step_top("jeweller_perfect", "5 ソケット", GOLD, 0, w(0, "宝飾職人", -0.3), 1, w(1, "ヴァールオーブ", -0.45)),
    *sweep(GOLD, 0, w(0, "5 個", -0.2)),
    *step_top("vaal", "コラプト", RED, 1, w(1, "ヴァールオーブ", -0.3), 1, 99.0),
    *sweep(RED, 1, w(1, "ヴァールオーブ", 0.0)),
    marks(range(40), RED, L=1, o=w(1, "ヴァールオーブ", 0.5), ok="コラプトした並び (赤い枠)")])

# 9-5・9-6 この例の結果: 40 個を 5・4・31 に色分け
SS_RESULT = ZS("s-03-result", "この例の <em>結果</em>", "9-5", "9-6", lambda w: [
    grid(GEM, t=0.0, fx="fade", d=0.2, se="none"),
    count("レベル +1", "5", 8, GREEN, L=0, o=w(0, "レベル", -0.3), fx="fade", se="plaque"),
    marks(range(0, 5), GREEN, L=0, o=w(0, "レベル", -0.2)),
    count("品質 23%", "4", 250, GOLD, L=0, o=w(0, "品質", -0.3), fx="fade"),
    marks(range(5, 9), GOLD, L=0, o=w(0, "品質", -0.2)),
    count("失敗品", "31", 492, GRAY, L=0, o=w(0, "失敗品", -0.3), fx="fade"),
    marks(range(9, 40), GRAY, gray=True, L=0, o=w(0, "失敗品", -0.2)),
    stamp("23% は どうする？", 110, 420, 60, color=GOLD, L=1, o=w(1, "どうする", -0.3), ok="40 個の並びの上に出す問い")])


def crys_cell(i: int) -> tuple[int, int]:
    return 14 + i * 176, 285


def gem4() -> str:
    src = ic_uri(GEM)
    return "".join(f'<div style="position:absolute;left:{x}px;top:{y}px;width:160px;height:160px;border:3px solid {GOLD};border-radius:10px;'
                   f'background:radial-gradient(circle,#2a2216,#0d0b08)"><img src="{src}" style="width:150px;height:150px;margin:2px"></div>'
                   for x, y in (crys_cell(i) for i in range(4)))


def crys_mark(i: int, kind: str, **kw) -> str:
    x, y = crys_cell(i)
    if kind == "broken":
        inner = ('<div style="width:166px;height:166px;border-radius:10px;background:rgba(40,0,0,.72);display:flex;align-items:center;justify-content:center;'
                 f'font-size:150px;font-weight:900;color:{RED};text-shadow:0 0 18px #000">✕</div>')
    elif kind == "miss":
        inner = '<div style="width:166px;height:166px;border-radius:10px;background:rgba(0,0,0,.66)"></div>'
    else:
        inner = f'<div style="width:156px;height:156px;border-radius:10px;border:5px solid {GREEN};box-shadow:0 0 34px {GREEN},inset 0 0 22px {GREEN}"></div>'
    kw.setdefault("ok", "4 個のマスに重ねる印")
    kw.setdefault("se", "none")
    return P(inner, x, y, fx="fade", d=0.25, **kw)


# 9-7 品質 23% の 4 個に結晶
SS_CRYS = ZS("s-04-crystal", "4 個に <em>結晶</em>", "9-7", "9-7", lambda w: [
    ic("crystallised_corruption", 220, 250, 50, L=0, o=0.05, fx="fade"),
    P(f'<div style="position:relative;width:720px;height:480px">{gem4()}</div>', 0, 0, t=0.0, fx="fade", d=0.3, se="none", ok="4 個のマス (箱の中の位置)"),
    crys_mark(0, "broken", L=0, o=w(0, "壊れて", -0.2)),
    crys_mark(1, "broken", L=0, o=w(0, "壊れて", 0.0)),
    chip("壊れて消えた × 2", 8, 475, RED, fg="#fff", size=36, L=0, o=w(0, "壊れて", -0.1)),
    crys_mark(2, "miss", L=0, o=w(0, "外れ", -0.2)),
    chip("外れ × 1", 470, 475, GRAY, fg="#fff", size=36, L=0, o=w(0, "外れ", -0.1)),
    crys_mark(3, "win", L=0, o=w(0, "完成品", -0.2)),
    stamp("完成品 × 1", 180, 590, 76, color=GREEN, L=0, o=w(0, "完成品", -0.1))])


def sold_card(i: int, name: str, color: str, **kw) -> str:
    x, y = 20 + (i % 2) * 350, 165 + (i // 2) * 190
    return P(f'<div style="width:330px;height:172px;border:4px solid {color};border-radius:14px;background:rgba(14,12,9,.94);box-shadow:0 0 24px {color}77;'
             f'display:flex;align-items:center;gap:14px;padding:0 16px;box-sizing:border-box"><img src="{ic_uri(GEM)}" style="width:110px;height:110px">'
             f'<div class=serif style="font-weight:900;line-height:1.25"><div style="font-size:38px;color:#f0e2bd;white-space:nowrap">{name}</div>'
             f'<div style="font-size:44px;color:{GREEN};white-space:nowrap">売れた ✓</div></div></div>', x, y, fx="pop", d=0.3, **kw)


# 9-8・9-9 出品して寝る → 朝に売れた札が並ぶ
SS_NIGHT = ZS("s-05-night", "出品して <em>寝る</em>だけ", "9-8", "9-9", lambda w: [
    P(f'<img src="{uri(THUMB / "透過_ずんだもん_寝る.png")}" style="width:624px;height:700px">', 48, 50, L=0, o=0.05, fx="fade", d=0.4,
      out_L=1, out_o=0.0, se="title"),
    P(f'<img src="{uri(THUMB / "透過_Z.png")}" style="width:170px;height:165px">', 548, 45, L=0, o=w(0, "寝る", -0.2), fx="fade", d=0.4,
      out_L=1, out_o=0.0, se="none", ok="寝ているずんだもんの頭の上の Z"),
    chip("おはよう", 245, 50, GOLD, size=56, L=1, o=0.45),
    *[sold_card(i, "レベル 21" if i < 5 else "完成品", GREEN if i < 5 else GOLD, L=1, o=max(0.6, w(1, "売れて", -0.5)) + 0.12 * i,
                se="stamp" if i == 0 else "none") for i in range(6)]])

# 9-10・9-11 この例の収支 (計算)
SS_SUM = ZS("s-06-sum", "この例の <em>収支</em>", "9-10", "9-11", lambda w: [
    box("売上 67 神", 30, 45, 660, color=GOLD, size=78, sub="レベル 21 × 5 ・ 完成品 × 1", L=0, o=0.2, fx="fade", se="plaque"),
    box("− 素材代 約 42 神", 30, 285, 660, color=RED, size=70, L=0, o=w(0, "42 神", -0.3)),
    box("＝ 約 +25 神 (計算)", 30, 445, 660, color=GREEN, size=78, L=0, o=w(0, "25 神", -0.3)),
    chip("値段 ＝ 例 ・ 確率 ＝ 推定", 70, 640, PINK, size=48, L=1, o=w(1, "推定", -0.4))])

# 9-12 続きは本編へ
SS_END = ZS("s-07-end", "<em>続き</em>は本編で", "9-12", "9-12", lambda w: [
    P(f'<img src="{uri(THUMB / "owner_final.jpg")}" style="width:712px;height:400px;object-fit:cover;border:4px solid #c9a95a;'
      'box-shadow:0 0 0 3px #0b0807,0 0 40px rgba(217,164,65,.6)">', 0, 45, L=0, o=0.1, fx="fade", d=0.6, se="title"),
    chip("手順と計算の中身", 150, 490, PINK, size=52, L=0, o=0.3),
    chip("▶ 本編は関連動画から", 70, 610, RED, size=56, fg="#fff", L=0, o=w(0, "本編", -0.3), pulse=True)])

SLIDES = [SS_HOOK, SS_STEPS, SS_RESULT, SS_CRYS, SS_NIGHT, SS_SUM, SS_END]
