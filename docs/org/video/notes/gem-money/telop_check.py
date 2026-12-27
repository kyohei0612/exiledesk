"""字幕の見張り (ブラック 12-28 ①「字幕と名札も見張りの相手に足す」)。全台詞の字幕を compose.py の gem_telop と同じ形で描き、
字が 名札 (ずんだもん・四国めたん) に重なる所・枠の外にはみ出す所を数える。0 か所になるまで直す。

絵の見張り (video/scripts/check_overlap.py) は絵の部品どうしだけを見るので、字幕の帯の中はこちらで見る。

使い方: video/.venv/Scripts/python.exe -I telop_check.py
"""

from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))


def main() -> None:
    import numpy as np  # noqa: PLC0415
    from PIL import Image  # noqa: PLC0415

    from build_all import load  # noqa: PLC0415
    import compose  # noqa: PLC0415
    from compose import gem_telop, telop_rows  # noqa: PLC0415

    if "--old" in sys.argv:  # 直す前の形 (共通の _telop と同じ 40px・中心 1004 ± 0.55/0.62 × 40) で見張りが重なりを拾うかの確かめ
        compose.TELOP_2 = (40, 982, 1029)

    bad, n, two = [], 0, 0
    for s in load():
        for who, text, _ in s.lines:
            n += 1
            ln = SimpleNamespace(speaker="zundamon" if who == "z" else "metan", text=text, emotion="normal")
            img = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
            name, inner = gem_telop(img, ln, text_only=True)
            a = np.asarray(img)[:, :, 3] > 0
            rows = telop_rows(text)
            two += len(rows) == 2
            ys, xs = np.nonzero(a)
            if not len(ys):
                bad.append((s.id, text, "字が描かれていない"))
                continue
            # 名札の箱と字の重なり (2px の余白)
            nx0, ny0, nx1, ny1 = name
            hit = a[max(0, ny0 - 2):ny1 + 2, max(0, nx0 - 2):nx1 + 2].any()
            if hit:
                bad.append((s.id, text, f"名札に重なる (名札の下 {ny1}・字の上 {ys.min()})"))
            if ys.min() < inner[1] or ys.max() > inner[3] or xs.min() < inner[0] or xs.max() > inner[2]:
                bad.append((s.id, text, f"枠の外 (字 y {ys.min()}〜{ys.max()}・枠 {inner[1]}〜{inner[3]})"))
    for sid, text, why in bad:
        print(f"{sid}\t{why}\t{text[:40]}")
    print(f"字幕の見張り: {n} 行 (2 行の字幕 {two})・重なり / はみ出し {len(bad)} か所")


if __name__ == "__main__":
    main()
