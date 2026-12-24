"""札を読み切れる秒を、無音の止めでなく「札を早く出す」で取る (オーナー 12-22「なんか空白多くない？なんも話してない期間」)。

前の直し (12-22「スライドが速すぎる」) は絵の最後に止め (tail) を足したので、声の無い間が 42 か所・70 秒になった。
ここでは止めを 0.1〜0.3 秒に戻し、足りない秒を次の順で取る (章ごとに後ろの絵から決める):
1. 札を絵の中で早く出す (見出しのある絵は 1.0 秒より前には出さない = 重なりの見張り)。
2. それでも足りない絵は、止めを 0.3 秒まで足す (継ぎ目の無音を 0.6 秒くらいまでに)。
3. まだ足りない絵は、前の絵の最後の台詞の途中から先に出す (Slide.pre。声の置き場はそのまま、前の絵の終わりを切る = cut)。
目安: 字の多い札 (8 字以上) は出てから max(3 秒, 字数/7 秒)、短い札 (判子など) は 1.5 秒。章の扉と題字は前の止めのまま。
"""

from __future__ import annotations

import html
import re

TAG = re.compile(r"<[^>]+>")
PART = re.compile(r'<div class="abs[^"]*"[^>]*?(?:data-t="([\d.]+)"|data-l="(\d+)" data-o="([-\d.]+)")[^>]*>')
LO = re.compile(r'data-l="(\d+)" data-o="([-\d.]+)"')
TT = re.compile(r'data-t="([-\d.]+)"')
TAIL, TAIL_MAX, PRE_MAX = 0.1, 0.3, 2.0
DOOR = 3.5  # 章の扉の長さ (keep の値が None の絵は、この長さになるよう止めを足す)
PRE_KEEP = 0.8  # 前の絵の最後の台詞は、頭からこの秒は前の絵のまま見せる


def need(p: str) -> float:
    ch = len(html.unescape(TAG.sub("", p)).strip())
    return max(3.0, ch / 7) if ch >= 8 else (1.5 if ch else 0.0)  # 短い札 (判子など) も 1.5 秒は見せる


def at_of(p: str, st: list[float], sc: list[float]) -> float | None:
    m = PART.search(p)
    if not m:
        return None
    if m.group(1):
        return float(m.group(1))
    L = int(m.group(2))
    return st[L] + float(m.group(3)) * sc[L]


def shift(p: str, st: list[float], sc: list[float], delta: float) -> str:
    """部品 p (中の子の部品も) の出る時刻を delta 秒ずらし、絵の頭からの秒 (data-t) で書き直す。消える時刻は変えない。"""
    p = TT.sub(lambda m: f'data-t="{round(float(m.group(1)) + delta, 2)}"', p)
    return LO.sub(lambda m: f'data-t="{round(st[int(m.group(1))] + float(m.group(2)) * sc[int(m.group(1))] + delta, 2)}"', p)


def short_of(sl) -> float:  # noqa: ANN001
    """いまの時刻のまま、一番足りない札の足りない秒。"""
    st, sc, d = sl.starts(), sl.scales(), sl.dur()
    out = 0.0
    for p in sl.parts:
        at, nd = at_of(p, st, sc), need(p)
        if at is not None and nd:
            out = max(out, nd - (d - at))
    return out


def pull(sl) -> None:  # noqa: ANN001
    """足りない札を、足りる所まで (見出しのある絵は 1.0 秒、無い絵は 0.3 秒より前にはしない) 早める。"""
    floor = 1.0 if sl.head else 0.3
    for _ in range(3):  # 早めた札が行から抜けると縮め率 (scales) が変わるので、変わらなくなるまで
        st, sc, d = sl.starts(), sl.scales(), sl.dur()
        moved = False
        for i, p in enumerate(sl.parts):
            at, nd = at_of(p, st, sc), need(p)
            if at is None or not nd or d - at >= nd - 0.01:
                continue
            new = max(min(floor, at), d - nd)
            if new < at - 0.01:
                sl.parts[i] = shift(p, st, sc, new - at)
                moved = True
        if not moved:
            return


def fit(slides: list, keep: dict[str, float]) -> None:  # noqa: ANN001
    """章 1 つぶんの絵の止め・先出し・札の時刻を決める。keep = 止めをそのまま残す絵 (章の扉など) の {id: 止め}。止めが None なら長さ DOOR 秒にする。"""
    for k in range(len(slides) - 1, -1, -1):
        sl = slides[k]
        if sl.id in keep:
            if keep[sl.id] is None:
                sl.tail = 0.0
                sl.tail = round(max(TAIL, DOOR - sl.dur()), 2)
            else:
                sl.tail = keep[sl.id]
            continue
        sl.tail = TAIL
        pull(sl)
        rest = short_of(sl)
        if rest > 0.01:
            sl.tail = round(min(TAIL_MAX, TAIL + rest), 2)
            rest = short_of(sl)
        prev = slides[k - 1] if k > 0 else None
        if rest > 0.01 and prev is not None and prev.id not in keep:
            ps = prev.starts()
            room = ps[-1] - ps[-2] - PRE_KEEP  # 前の絵の最後の台詞の長さ - 頭の PRE_KEEP 秒
            sl.pre = round(max(0.0, min(PRE_MAX, rest, room)), 2)
            prev.cut = sl.pre
        pull(sl)


def report(slides: list) -> list[tuple[str, float]]:  # noqa: ANN001
    """まだ足りない札のある絵 [(id, 足りない秒)]。"""
    return [(s.id, round(short_of(s), 1)) for s in slides if short_of(s) > 0.05]
