"""天秤の画面 (本番の Web 1.0.57、https://exiledesk.com/web.html?page=vaal) を撮る (ブラック 12-27「天秤の画面は本番の Web 1.0.57 で撮る」)。

開いて見るだけ (押す・打つ物は無し)。相場は本番のページが自分のサーバーから読む物だけ (trade・poe.ninja は叩かない)。
1920x1080 で 1 枚、ページ全体 (縦に長い) で 1 枚を video/cache/gem-money/shots/ に。どの部品をどの場面に使うかは、撮った物を見て決める。

使い方: video/.venv/Scripts/python.exe -I shoot_vaal.py
"""

from __future__ import annotations

import sys
from pathlib import Path

URL = "https://exiledesk.com/web.html?page=vaal"
OUT = Path(__file__).resolve().parents[5] / "video" / "cache" / "gem-money" / "shots"


def main() -> None:
    from playwright.sync_api import sync_playwright  # noqa: PLC0415

    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome")
        pg = br.new_page(viewport={"width": 1920, "height": 1080}, locale="ja-JP")
        pg.goto(URL, wait_until="networkidle", timeout=60000)
        pg.wait_for_timeout(2500)
        ver = pg.evaluate("() => (document.body.innerText.match(/v?1\\.0\\.\\d+/) || [''])[0]")
        pg.screenshot(path=str(OUT / "vaal-view.png"))
        pg.screenshot(path=str(OUT / "vaal-full.png"), full_page=True)
        print(f"撮った: {OUT} 版の字={ver!r} 題={pg.title()!r}", file=sys.stderr)
        br.close()


if __name__ == "__main__":
    main()
