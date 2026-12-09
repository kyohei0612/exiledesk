"""章 5 まとめ (script-ch4-5.md の後の表、8 行)。表は導入の目次 (slides_0.col) と同じ形。締めに高評価・チャンネル登録。"""

from anim_kit import ic_uri
from anim_lib import Slide, at_word
from kit100 import P, T, band, script_rows, tag

CH = "⑤ まとめ"
GRAY = "#6e665a"
SC = script_rows("script-ch4-5.md")[9:]
GREEN, YEL, RED = "#5fd068", "#ffd36b", "#e0503a"
JAW, ESS, ABSENT = "jawbone", "essence__greater__Amulets_Essence_IncreasedLife", "Amulets_Basetypes_AbsentAmulet"
ASTRID, BREACH, CATA = "rune__Astrid's Creativity", "essence_breach", "OmenofCatalysingExaltation"
FR, FLUX = "fracture", "flux_lightning"


def S(sid: str, head: str, a: int, b: int, build, ch: str = CH) -> Slide:
    ls = SC[a - 1 : b]
    return Slide(sid, ch, head, ls, build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead)))


def col(x: int, sym: str, title: str, color: str, items: list[tuple[str, str]], L: int, o: float) -> list[str]:
    head = P(f'<div class=serif style="width:520px;text-align:center;font-size:46px;font-weight:900;color:#111;background:{color};padding:8px 0;'
             f'border-radius:12px;box-shadow:0 0 24px {color}">{sym} {title}</div>', x, 240, L=0, o=0.6, fx="up")
    lit = P(f'<div style="width:540px;height:470px;border:5px solid {color};border-radius:16px;box-shadow:0 0 40px {color}"></div>', x - 10, 232,
            L=L, o=o, fx="fade", ok="列を囲む枠")
    rows = [P(f'<div style="display:flex;align-items:center;gap:18px;width:520px"><img class=ic alt="{k}" src="{ic_uri(k)}" style="width:96px;height:96px;object-fit:contain">'
              f'<div class=serif style="font-size:34px;font-weight:900;color:#f0e2bd">{nm}</div></div>', x, 350 + i * 115, L=0, o=0.9 + i * 0.12, fx="up")
            for i, (k, nm) in enumerate(items)]
    return [head, lit, *rows]


S5_TABLE = S("5-01-table", "9 個の小ネタ と 1.0", 1, 5, lambda w: [
    band(GRAY),
    *col(110, "○", "そのまま使える", GREEN, [(JAW, T("P4")), (ESS, T("P1")), (ABSENT, T("P3"))], 1, w(1, "そのまま使える", -0.2)),
    *col(700, "△", "癖がある", YEL, [(ASTRID, T("P2")), (BREACH, T("P7")), (CATA, T("P9"))], 2, w(2, "癖が出る", -0.2)),
    *col(1290, "✕", "使えない", RED, [(FR, T("P5")), (BREACH, T("P6")), (FLUX, T("P8"))], 3, w(3, "使えなくなる", -0.2)),
    tag("アストリッドの創造性は外せない", 700, 730, bg=YEL, size=30, L=2, o=w(2, "外せなく", -0.2), fx="pop", out_L=4),
    tag("ブリーチの MOD は消えない", 700, 800, bg=YEL, size=30, L=2, o=w(2, "消えなく", -0.2), fx="pop", out_L=4),
    P('<div class=plq style="font-size:34px">代わり: 骨の壁 → 高貴なオーブで 4 つ目 ／ フラックス → 欲しい属性を直接</div>', 400, 740, 1420,
      L=4, o=w(4, "代わり", -0.4), fx="fade", se="plaque")])

TITLE = ('<div class=serif style="text-align:center;font-size:100px;font-weight:900;color:#f0e2bd;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '今の小ネタ、<span style="color:#e0503a">1.0</span> で使える？</div>')


def button(text: str, color: str, L: int, o: float, press: float) -> str:
    inner = (f'<div data-fx="press" data-d="0.5" data-l="{L}" data-o="{press}" class=serif style="font-size:52px;font-weight:900;color:#fff;background:{color};'
             f'padding:14px 48px;border-radius:18px;box-shadow:0 6px 0 #0008,0 0 30px {color}">{text}</div>')
    return P(inner, 0, 0, L=L, o=o, fx="pop", style="position:absolute")


def btn(text: str, color: str, x: int, L: int, o: float, press: float) -> str:
    return button(text, color, L, o, press).replace('style="left:0px;top:0px;', f'style="left:{x}px;top:560px;', 1)


S5_END = S("5-02-end", "", 6, 8, lambda w: [
    P(TITLE, 0, 280, 1920, L=0, o=0.2, fx="fade"),
    P('<div class=serif style="text-align:center;font-size:46px;font-weight:700;color:#b08d45">新しい決まりに合わせて工夫しよう</div>', 0, 440, 1920,
      L=0, o=w(0, "工夫", -0.4), fx="fade"),
    btn("👍 高評価", "#c0392b", 520, 1, w(1, "高評価", -0.4), w(1, "高評価", 0.2)),
    btn("チャンネル登録", "#c0392b", 1000, 1, w(1, "チャンネル登録", -0.4), w(1, "チャンネル登録", 0.2))], ch="")

SLIDES = [S5_TABLE, S5_END]
