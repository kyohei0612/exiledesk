"""効果音 (SE) の時刻と音を決める (オーナー 12-08)。

- 鳴らすのは見出しが出る時だけ (「見出しに対して1回とかでいいかもね」)。部品に P(..., se="<種類>") と書いた物と、
  絵の見出し (Slide.head) だけが候補。ほかの部品の動きでは鳴らさない。
- 3 秒に 1 回まで (「連続効果音はいらない　SEは決まりとして3秒に1回で」)。3 秒の中は強い順 (RANK) に 1 つだけ。
  絵のつなぎ目もまたぐので、間引き (thin) は 1 本につなぐ時に全体でかける。
- 種類ごとに合う音の組 (GROUPS) を持ち、組の中を順に回す。前に鳴らした音と同じ音は続けない (「バリエーションが少ない」)。
- 音は video/assets/se/se_<名前>.mp3 (効果音ラボ。取るのは fetch_se.py)。大きさをそろえて -28 dB は compose.py。
"""

from __future__ import annotations

import re

GROUPS = {
    "title": ["lab_metal_logo1", "lab_solemnity1", "lab_metal_logo3"],  # 題字
    "chapter": ["lab_doon1", "lab_temple_bell1", "lab_iron_door_open1", "lab_gate_open1"],  # 章の扉
    "head": ["lab_sword_drawn1", "lab_magic_circle1", "lab_katana_hold1", "lab_shine3", "lab_page1"],  # 絵の見出し
    "plaque": ["lab_magic_charge1", "lab_aura1", "lab_shine3", "lab_page1"],  # 大きな札・まとめの字
    "stamp": ["lab_peta1", "lab_desk_hit1"],  # 判子
    "treasure": ["lab_treasure_chest1", "lab_item_get2"],  # 宝箱・新しい物
    "miss": ["lab_rock_break1", "lab_glass_break2", "lab_stone_break1"],  # ✕・崩れる
    "complete": ["lab_kira2", "lab_statusup1"],  # できた・✓
}
RANK = {"title": 0, "chapter": 0, "head": 1, "plaque": 2, "stamp": 3, "miss": 3, "treasure": 3, "complete": 4}
GAP = 3.0  # SE は 3 秒に 1 回まで
_TAG = re.compile(r"<[^>]*\bdata-se=\"([a-z]+)\"[^>]*>")


def _attr(tag: str, name: str) -> str | None:
    m = re.search(rf'\b{name}="([^"]*)"', tag)
    return m.group(1) if m else None


def events(html: str, starts: list[float], head: bool, scales: list[float] | None = None) -> list[tuple[float, str]]:
    """絵 1 枚の部品 (HTML) と見出しの有無から [(秒, 種類)] の候補を時刻順で返す (間引きは thin)。"""
    raw: list[tuple[float, str]] = [(0.2, "head")] if head else []
    for m in _TAG.finditer(html):
        tag, kind = m.group(0), m.group(1)
        if kind not in GROUPS:
            continue
        t = _attr(tag, "data-t")
        if t is not None:
            at = float(t)
        else:
            line, off = _attr(tag, "data-l"), _attr(tag, "data-o")
            if line is None or line == "None":
                continue
            at = starts[int(line)] + float(off or 0) * (scales[int(line)] if scales else 1.0)
        if _attr(tag, "data-fx") == "break":
            at += 0.6  # 崩れて割れる所で鳴らす
        raw.append((at, kind))
    return sorted(raw)


def thin(cands: list[tuple[float, str]]) -> list[tuple[float, str]]:
    """強い順・先の順に取り、取った音から GAP 秒以内の候補は鳴らさない。"""
    kept: list[tuple[float, str]] = []
    for at, kind in sorted(cands, key=lambda e: (RANK.get(e[1], 9), e[0])):
        if all(abs(at - k) >= GAP for k, _ in kept):
            kept.append((at, kind))
    return sorted(kept)


def pick(kept: list[tuple[float, str]]) -> list[tuple[float, str]]:
    """[(秒, 種類)] → [(秒, 音の名前)]。種類の組を順に回し、前の音と同じ音は飛ばす。"""
    turn = {k: 0 for k in GROUPS}
    out: list[tuple[float, str]] = []
    last = ""
    for at, kind in kept:
        g = GROUPS[kind]
        name = g[turn[kind] % len(g)]
        if name == last and len(g) > 1:
            turn[kind] += 1
            name = g[turn[kind] % len(g)]
        turn[kind] += 1
        out.append((at, name))
        last = name
    return out
