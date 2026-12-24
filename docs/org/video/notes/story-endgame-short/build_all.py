"""台本だけの段 (絵・声はまだ作らない、オーナー 12-24「サラッとで良さそう」): script-ch*.md の表を、読みの確かめ (reading_check.py) が読む形に並べる。
絵を作る時は story-endgame3 の build_all.py・slides_*.py の形に置き換える。"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

HERE = Path(__file__).parent
WHO = {"ず": "z", "め": "m"}
_ROW = re.compile(r"^\|\s*(\d+)\s*\|\s*(ず|め)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$")


@dataclass
class Part:
    id: str
    lines: list[tuple[str, str, str]]


def load() -> list[Part]:
    out = []
    for f in sorted(HERE.glob("script-ch*.md")):
        rows = [_ROW.match(ln) for ln in f.read_text(encoding="utf-8").splitlines()]
        out.append(Part(f.stem.replace("script-", ""), [(WHO[m.group(2)], m.group(3), m.group(4)) for m in rows if m]))
    return out
