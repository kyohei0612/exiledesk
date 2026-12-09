"""100tech (小ネタ編) の章 2 から使う部品。台詞は台本 (script-ch*.md) の表から読む (打ち間違いを無くす)。

カードは左 (x 200・幅 780)、右の列 (x 1060 から) にアイコン・札。字幕 (y 880 より下) と左下の顔には置かない。
重なりは video/scripts/check_overlap.py で 0 にしてから見本を出す (動画の決まり 4b)。
"""

from __future__ import annotations

import re
from pathlib import Path

from anim_kit import P, door, ic

HERE = Path(__file__).parent
CX, CW = 200, 780  # カードの左と幅
RX = 1060  # 右の列の左
WHO = {"ず": "z", "め": "m"}
_ROW = re.compile(r"^\|\s*(\d+)\s*\|\s*(ず|め)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$")


# 小ネタの名前 (章をまたいで同じ名前。T() で書くと data-term が付き、check_overlap.py が名前のずれを見張る)
TECH = {"P4": "置き石", "P1": "やり直しの道を選ぶ", "P3": "不在のアミュレット", "P2": "アストリッドの創造性", "P7": "ブリーチで品質を上げる",
        "P9": "置き石と触媒で全耐性", "P5": "骨の壁", "P6": "ブリーチを消して枠を空ける", "P8": "フラックスでまとめる"}


def T(key: str) -> str:
    return f'<span data-term="{key}">{TECH[key]}</span>'


def script(name: str) -> dict[int, tuple[str, str, str]]:
    """script-ch*.md の表 → {行の番号: (話す人 z/m, 台詞, 絵の指示)}。"""
    out = {}
    for ln in (HERE / name).read_text(encoding="utf-8").splitlines():
        m = _ROW.match(ln)
        if m:
            out[int(m.group(1))] = (WHO[m.group(2)], m.group(3), m.group(4))
    return out


def script_rows(name: str) -> list[tuple[str, str, str]]:
    """表の行を上から順に (章 4・5 のように 1 つの紙に表が 2 つあって番号が重なる時)。"""
    out = []
    for ln in (HERE / name).read_text(encoding="utf-8").splitlines():
        m = _ROW.match(ln)
        if m:
            out.append((WHO[m.group(2)], m.group(3), m.group(4)))
    return out


def row_y(cy: int, i: int) -> int:
    """カード (上端 cy) の i 行目の上端。名前の帯 約 95px + 行 88px。"""
    return cy + 95 + 88 * i


def mod(text: str, c: str) -> str:
    return f'<div class="mod {c}">{text}</div>'


def srow(states: list[tuple[str, str, int | None, float]]) -> str:
    """中身が順に替わる行。states = [(文, 色, 行 L, 秒 o)...]。最初は L=None (はじめから)。前の中身は次が出る時に消える。"""
    inner = ""
    for k, (txt, c, L, o) in enumerate(states):
        at = 'data-t="0"' if L is None else f'data-l="{L}" data-o="{o}"'
        nxt = states[k + 1] if k + 1 < len(states) else None
        out = f' data-ol="{nxt[2]}" data-oo="{nxt[3]}"' if nxt else ""
        inner += f'<div class="mod {c} ov" data-fx="fade" data-d="0.35" {at}{out}>{txt}</div>'
    return f'<div class=slot>{inner}</div>'


def kcard(name: str, rows: list[str], cy: int, *, icon: str | None = None, **kw) -> str:
    """装備のカード。rows = mod() か srow() の HTML。"""
    from anim_kit import ic_uri  # noqa: PLC0415

    im = f'<img src="{ic_uri(icon)}" style="height:52px;vertical-align:middle;margin-right:12px">' if icon else ""
    return P(f'<div class=item style="position:relative;width:{CW}px"><div class=nm>{im}{name}</div>{"".join(rows)}</div>', CX, cy, **kw)


def blink(cy: int, i: int, L: int, o: float, color: str = "#ffd36b") -> str:
    """i 行目を一瞬光らせる枠。"""
    return P(f'<div style="width:{CW - 52}px;height:84px;border:5px solid {color};box-shadow:0 0 30px {color},inset 0 0 24px {color}80"></div>',
             CX + 26, row_y(cy, i) + 2, L=L, o=o, fx="fade", d=0.15, out_L=L, out_o=o + 0.45, ok="光る枠 (行の上に重ねる)")


def glow(cy: int, i: int, color: str = "#ffd36b", **kw) -> str:
    """i 行目を囲んだままにする枠 (触らない・ゴールなど)。"""
    return P(f'<div style="width:{CW - 52}px;height:84px;border:4px solid {color};box-shadow:0 0 24px {color}"></div>',
             CX + 26, row_y(cy, i) + 2, fx="fade", ok="囲む枠 (行の上に重ねる)", **kw)


def tag(text: str, x: int, y: int, bg: str = "#ffd36b", fg: str = "#111", size: int = 40, **kw) -> str:
    """小さい札 (確率・名札)。"""
    return P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:{fg};background:{bg};padding:4px 18px;border-radius:10px;'
             f'box-shadow:0 0 18px {bg};white-space:nowrap">{text}</div>', x, y, **kw)


def stamp(text: str, x: int, y: int, size: int = 50, **kw) -> str:
    """赤い判子 (その場で出る。拡大で出すと周りにかかる)。"""
    kw.setdefault("fx", "pop")
    kw.setdefault("se", "stamp")
    return P(f'<div class=serif style="display:inline-block;transform:rotate(-8deg);border:6px solid #e0503a;color:#ff6a4a;'
             f'font-size:{size}px;font-weight:900;padding:6px 22px;background:rgba(40,8,4,.75);box-shadow:0 0 30px rgba(224,80,58,.6);white-space:nowrap">'
             f'{text}</div>', x, y, **kw)


def v10(x: int, y: int, **kw) -> str:
    """「1.0」の札。"""
    kw.setdefault("fx", "pop")  # 上から降ろすと途中で周りの字を横切る (重なりの見張り)
    return P('<div class=serif style="font-size:56px;font-weight:900;color:#fff;background:#c0392b;padding:0 30px;border:4px solid #ffd777;'
             'box-shadow:0 0 30px #e0503a">1.0</div>', x, y, **kw)


def slash(x: int, y: int, size: int, **kw) -> str:
    """アイコンに引く赤い斜線 (使わない)。"""
    return P(f'<div style="width:{size}px;height:{size}px;position:relative"><div style="position:absolute;left:-10%;top:46%;width:120%;height:12px;'
             f'background:#e0503a;transform:rotate(-40deg);box-shadow:0 0 16px #e0503a"></div></div>', x, y, fx="wipe", d=0.4,
             ok="アイコンに引く斜線", **kw)


def band(color: str) -> str:
    """章の切り替わり: 章の色の帯が右から左へ横切る。"""
    return P(f'<div style="width:1920px;height:300px;background:linear-gradient(90deg,{color}00,{color} 15%,{color} 85%,{color}00);'
             f'box-shadow:0 0 80px {color}"></div>', 0, 330, t=0.0, fx="sweep", d=0.8, ok="章の帯 (横切って抜ける)")


def chdoor(n: str, title: str, sub: str, icons: list[str], color: str) -> list[str]:
    return [band(color), *door(n, title, sub, icons)]


__all__ = ["CX", "CW", "RX", "P", "ic", "script", "row_y", "mod", "srow", "kcard", "blink", "glow", "tag", "stamp", "v10", "slash", "chdoor"]
