"""絵のつなぎ目の見張り: 同じ画面が続くのに、次の絵の頭で一度消えて出直す所を探す (オーナー 12-28「2.00 から 2.05 の間でちらつき」)。

    python seam_check.py [--all]

前の絵の最後のコマ A、次の絵の頭 (0.12 秒) B0、落ち着いたコマ (0.9 秒) B1 を 1/10 の灰色で比べる。
A と B1 が似ている (同じ画面の続き) のに、B0 が A から大きく離れている (一度消えている) 所を「出直し」として出す。
章の変わり目 (中身が全部替わる) は A と B1 が似ないので出ない。--all で全部のつなぎ目の数を出す。
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from anim_lib import slide_html  # noqa: E402
from build_all import load  # noqa: E402

SAME = 14.0  # A と B1 の差がこれより小さい = 同じ画面の続き (0〜255 の平均の差)
DROP = 6.0  # B0 が A から、B1 より これ以上離れていたら「出直し」
T0, T1 = 0.04, 0.9


def gray(pg, t: float) -> np.ndarray:
    pg.evaluate(f"seek({t})")
    pg.wait_for_timeout(120)
    im = Image.open(io.BytesIO(pg.screenshot())).convert("L").resize((192, 108))
    return np.asarray(im, np.float32)[4:86, 4:188]  # 字幕の帯と枠の外を外す


def main() -> int:
    show_all = "--all" in sys.argv
    slides = load()
    bad = 0
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome")
        prev = None
        for sl in slides:
            pg = br.new_page(viewport={"width": 1920, "height": 1080})
            pg.set_content(slide_html(sl))
            pg.wait_for_timeout(300)
            b0, b1 = gray(pg, T0), gray(pg, T1)
            last = gray(pg, max(0.0, sl.dur() - sl.cut - 0.05))
            if prev is not None:
                pid, a = prev
                d1, d0 = float(np.abs(a - b1).mean()), float(np.abs(a - b0).mean())
                hit = d1 < SAME and d0 - d1 > DROP and pid.split("-")[0] == sl.id.split("-")[0]
                bad += hit
                if hit or show_all:
                    print(f"{'出直し' if hit else '      '} {pid} → {sl.id}: 落ち着き {d1:5.1f} / 頭 {d0:5.1f}")
            prev = (sl.id, last)
            pg.close()
        br.close()
    print(f"出直し {bad} か所 ({len(slides)} 枚)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
