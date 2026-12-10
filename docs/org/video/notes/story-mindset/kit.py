"""心構えの回 (story_mindset) の部品。台詞は台本 (script-ch*.md) の表から読む (打ち間違いを無くす)。

実ゲーム画面・アイコンは使わず、字の札・箱・矢印だけで見せる (頼みの紙の決まり)。
置いてよい所: x 40〜1880・y 40〜880 (字幕の帯は y 880 より下、左下の顔は x 340 まで・y 840 より下)。
重なりは video/scripts/check_overlap.py で 0 にしてから見本を出す (動画の決まり 4b)。
"""

from __future__ import annotations

import re
from pathlib import Path

from anim_kit import P, door
from anim_lib import Slide, at_word

HERE = Path(__file__).parent
WHO = {"ず": "z", "め": "m"}
_ROW = re.compile(r"^\|\s*(\d+)\s*\|\s*(ず|め)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$")
GOLD, RED, GREEN, BLUE, PINK = "#ffd36b", "#e0503a", "#5fd068", "#7fb2ff", "#ff8fc8"


def script(name: str) -> dict[int, tuple[str, str, str]]:
    """script-ch*.md の表 → {行の番号: (話す人 z/m, 台詞, 絵の指示)}。"""
    out = {}
    for ln in (HERE / name).read_text(encoding="utf-8").splitlines():
        m = _ROW.match(ln)
        if m:
            out[int(m.group(1))] = (WHO[m.group(2)], m.group(3), m.group(4))
    return out


def slides_of(ch: str):  # noqa: ANN201
    """章 ch の台本から S(id, 見出し, 始めの行, 終わりの行, 部品を作る関数) を返す。"""
    sc = script(f"script-ch{ch}.md")

    def S(sid: str, head: str, a: int, b: int, build) -> Slide:  # noqa: ANN001, N802
        ls = [sc[i] for i in range(a, b + 1)]
        return Slide(sid, "", head, ls, build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead)))

    return S


def box(text: str, x: int, y: int, w: int, color: str = GOLD, size: int = 48, sub: str = "", **kw) -> str:
    """字の札 (枠つき)。sub = 下に小さい字。"""
    s = f'<div style="font-size:{int(size * .6)}px;color:#b8a888;margin-top:8px;font-weight:700">{sub}</div>' if sub else ""
    return P(f'<div class=serif style="width:{w}px;text-align:center;border:4px solid {color};border-radius:18px;background:rgba(20,16,11,.88);'
             f'box-shadow:0 0 26px {color}66;padding:22px 18px;font-size:{size}px;font-weight:900;color:#f0e2bd;line-height:1.35">{text}{s}</div>',
             x, y, **kw)


def chip(text: str, x: int, y: int, color: str = GOLD, size: int = 44, fg: str = "#111", **kw) -> str:
    """色の札 (短い言葉)。"""
    return P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:{fg};background:{color};padding:8px 28px;border-radius:14px;'
             f'box-shadow:0 0 22px {color}99;white-space:nowrap">{text}</div>', x, y, **kw)


def big(text: str, x: int, y: int, w: int, size: int = 84, color: str = "#f0e2bd", **kw) -> str:
    """大きな字 (真ん中そろえ)。"""
    return P(f'<div class=serif style="width:{w}px;text-align:center;font-size:{size}px;font-weight:900;color:{color};line-height:1.3;'
             f'text-shadow:0 4px 0 #000,0 0 30px rgba(200,120,40,.45)">{text}</div>', x, y, **kw)


def quote(text: str, who: str, x: int, y: int, w: int, size: int = 50, **kw) -> str:
    """引用の札 (左に金の帯、下に誰の言葉か)。"""
    return P(f'<div style="width:{w}px;border-left:12px solid {GOLD};background:rgba(30,24,14,.9);padding:26px 34px;box-shadow:0 0 30px #000">'
             f'<div class=serif style="font-size:{size}px;font-weight:900;color:#fff1c8;line-height:1.45">「{text}」</div>'
             f'<div style="font-size:30px;color:#b08d45;margin-top:14px;font-weight:700;text-align:right">{who}</div></div>', x, y, **kw)


def arrow(x: int, y: int, sym: str = "→", size: int = 96, color: str = RED, **kw) -> str:
    return P(f'<div style="font-size:{size}px;font-weight:900;color:{color};line-height:1;text-shadow:0 0 20px {color}aa;font-family:sans-serif">{sym}</div>',
             x, y, **kw)


def stamp(text: str, x: int, y: int, size: int = 54, color: str = RED, **kw) -> str:
    """判子 (その場で出る)。"""
    kw.setdefault("fx", "pop")
    kw.setdefault("se", "stamp")
    return P(f'<div class=serif style="display:inline-block;transform:rotate(-8deg);border:6px solid {color};color:{color};'
             f'font-size:{size}px;font-weight:900;padding:6px 26px;background:rgba(40,8,4,.75);box-shadow:0 0 30px {color}99;white-space:nowrap">'
             f'{text}</div>', x, y, **kw)


def xmark(x: int, y: int, size: int = 150, **kw) -> str:
    """大きな ✕ (札に打つ)。"""
    kw.setdefault("se", "miss")
    return P(f'<div style="font-size:{size}px;font-weight:900;color:#e03a2a;line-height:1;text-shadow:0 0 30px #8a1a10;font-family:sans-serif">✕</div>',
             x, y, **kw)


def band(color: str) -> str:
    """章の切り替わり: 章の色の帯が右から左へ横切る。"""
    return P(f'<div style="width:1920px;height:300px;background:linear-gradient(90deg,{color}00,{color} 15%,{color} 85%,{color}00);'
             f'box-shadow:0 0 80px {color}"></div>', 0, 330, t=0.0, fx="sweep", d=0.8, ok="章の帯 (横切って抜ける)")


def chdoor(n: str, title: str, sub: str, color: str) -> list[str]:
    return [band(color), *door(n, title, sub, [])]


CORE = ("ストーリーで<span style='color:#e0503a'>燃え尽きない</span>で<br>参考にする人を<span style='color:#ffd36b'>見つけて</span><br>"
        "<span style='color:#5fd068'>エンドゲーム</span>まで行こう")


def core(x: int, y: int, w: int, size: int = 66, **kw) -> str:
    """芯の一言の大きな札 (章 0 と章 5 で同じ物)。"""
    return P(f'<div class=serif style="width:{w}px;text-align:center;border:6px solid {GOLD};border-radius:26px;background:rgba(24,18,10,.92);'
             f'box-shadow:0 0 0 4px #0b0807,0 0 60px {GOLD}88;padding:34px 20px;font-size:{size}px;font-weight:900;color:#f0e2bd;line-height:1.45">'
             f'{CORE}</div>', x, y, **kw)


__all__ = ["P", "GOLD", "RED", "GREEN", "BLUE", "PINK", "slides_of", "box", "chip", "big", "quote", "arrow", "stamp", "xmark", "chdoor", "core"]
