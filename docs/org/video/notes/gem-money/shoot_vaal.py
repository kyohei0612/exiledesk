"""天秤の画面 (本番の Web 1.0.57、https://exiledesk.com/web.html?page=vaal) を撮る (ブラック 12-27「天秤の画面は本番の Web 1.0.57 で撮る」)。

開いて見るだけ (押す・打つ物は無し)。相場は本番のページが自分のサーバーから読む物だけ (trade・poe.ninja は叩かない)。
選ぶ前・選んだ所・値段を入れた後 (1920x1080) とページ全体 (縦に長い)を video/cache/gem-money/shots/ に。どの部品をどの場面に使うかは、撮った物を見て決める。

使い方: video/.venv/Scripts/python.exe -I shoot_vaal.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

URL = "https://exiledesk.com/web.html?page=vaal"
GEM_JA, GEM_EN = "スパーク", "Spark"  # 例のジェム (章 6 の見本の絵と同じ)。台詞はジェムの名前を言わない
PRICES = {0: 9, 1: 3, 2: 22, 3: 42}  # 欄の並び: レベル 21・品質 23%・完成品・予算 (神、台本の見本の値。実践編は 50 神のうち 42 神を入れる = 12-28)
ROUTE = "自作して、レベル +1 は売り、品質 23% は結晶"  # 今日の道 (台詞 3-2)
# 素材の単価も台本の見本の値 (神) に直す (本番の相場のままだと 60 回・別の道が一番上になり、台詞の「50 神で 55 回」と合わない)
MATERIALS = {"低レベルのジェム本体": 0.046, "宝石細工師のプリズム": 0.0099, "宝飾職人のオーブ (完全)": 0.408,
             "ヴァールオーブ": 0.014, "コラプトの結晶": 0.407, "スキルジェムの原石 (レベル 20)": 3.33}
OUT = Path(__file__).resolve().parents[5] / "video" / "cache" / "gem-money" / "shots"


def _btn_near(pg, el, text: str):  # noqa: ANN001, ANN202
    """el と同じ行で、el より右にある一番近い「直す」のボタン"""
    bb = el.bounding_box()
    cands = [(b.bounding_box()["x"] - bb["x"], b) for b in pg.locator("button, a").all()
             if b.is_visible() and b.inner_text().strip().endswith(text) and abs(b.bounding_box()["y"] - bb["y"]) < 30 and b.bounding_box()["x"] > bb["x"]]
    return min(cands, key=lambda c: c[0])[1]


def set_materials(pg) -> None:  # noqa: ANN001
    """「この答えに使った値」→ 素材の単価の「直す」を開き、素材ごとに 神 で見本の値を入れる"""
    _btn_near(pg, pg.get_by_text("素材の単価", exact=True).first, "直す").click()
    pg.wait_for_timeout(600)
    for name, v in MATERIALS.items():
        el = pg.get_by_text(name).first
        _btn_near(pg, el, "直す").click()
        pg.wait_for_timeout(400)
        bb = el.bounding_box()

        def near(e, bb=bb) -> bool:  # noqa: ANN001  同じ行 (y) で、同じ列 (名前の右 700px まで。右の列の欄を拾わない)
            eb = e.bounding_box()
            return e.is_visible() and abs(eb["y"] - bb["y"]) < 80 and bb["x"] < eb["x"] < bb["x"] + 700
        num = next(e for e in pg.locator("input[type=number]").all() if near(e))
        sel = next(e for e in pg.locator("select").all() if near(e))
        sel.select_option("divine")
        num.fill(str(v))
        num.press("Enter")
        pg.wait_for_timeout(400)


def main() -> None:
    from playwright.sync_api import sync_playwright  # noqa: PLC0415

    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome")
        pg = br.new_page(viewport={"width": 1920, "height": 1080}, locale="ja-JP", device_scale_factor=2)  # 2 倍で撮る (ブラック 12-28 ②「倍率を上げて」。並びは 1 倍と同じ、画素だけ 2 倍)
        pg.goto(URL, wait_until="networkidle", timeout=60000)
        pg.get_by_role("button", name="日本語").last.click()  # 初めての人の言語の窓
        pg.wait_for_timeout(400)
        pg.get_by_role("button", name="閉じる", exact=True).last.click()  # お知らせの窓
        pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / "vaal-empty.png"))  # ジェムを選ぶ前 (3-1 の頭)
        pg.fill("input[placeholder^='まず、作るジェム']", GEM_JA)
        pg.wait_for_timeout(600)
        pg.get_by_text(GEM_EN, exact=True).first.click()
        pg.wait_for_timeout(1200)
        pg.screenshot(path=str(OUT / "vaal-picked.png"))  # 選んだ所 (値段はまだ)
        for label, v in PRICES.items():  # 台本の見本の値 (神)。素材の単価は本番の相場のまま
            box = pg.locator("input[type=number]").nth(label)
            box.fill(str(v))
            pg.wait_for_timeout(300)
        pg.wait_for_timeout(800)
        set_materials(pg)
        pg.wait_for_timeout(800)
        # 「道」の欄で今日の道を選ぶ (ブラック 12-27 (a): 大きな札をこの道に。55 回だと 23% が 0 個で隣の道と同点のため)
        road = next(s for s in pg.locator("select").all() if s.is_visible() and ROUTE in s.inner_text())
        road.select_option(label=ROUTE)
        pg.wait_for_timeout(1500)
        info = pg.evaluate("() => (document.body.innerText.match(/予算[^\\n]*回[^\\n]*/) || [''])[0]")
        print(f"答えの行: {info}", file=sys.stderr)
        ver = pg.evaluate("() => (document.body.innerText.match(/v1\\.0\\.\\d+/) || [''])[0]")
        pg.screenshot(path=str(OUT / "vaal-view.png"))
        pg.screenshot(path=str(OUT / "vaal-full.png"), full_page=True)
        # 下の 2 つの欄を開いた全体 (「他の結果も見る」= 内訳・赤字の率、「収支をつける」= 6-22〜6-25 の欄。打つ物は無し)
        for head in ("他の結果も見る", "収支をつける"):
            pg.get_by_text(head).first.click()
            pg.wait_for_timeout(800)
        pg.screenshot(path=str(OUT / "vaal-full-open.png"), full_page=True)
        # 切り出しの位置を合わせるため、目印の字の箱 (ページの 1 倍の画素) を残す (1.0.58 で答えの下に「先に買う · 当たり用に残す」の行が増えた、12-28)
        rects = pg.evaluate("""(keys) => { const out = {}; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
          while ((n = w.nextNode())) { const s = n.textContent.trim(); const k = keys.find((k) => s.includes(k)); if (!k || out[k]) continue;
            const r = n.parentElement.getBoundingClientRect(); if (!r.width) continue;
            out[k] = [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.right), Math.round(r.bottom + scrollY), s.slice(0, 60)]; } return out; }""",
                            ["先に買う", "最大", "選んだ道", "自作して品質 23% かレベル +1 を売る", "品質 23% を買って結晶", "収支をつける", "この収支を履歴に残す",
                             "売れた物", "使った物", "レベル 21 (品質 20%)", "完成品 (21", "予算で計算"])
        (OUT / "rects.json").write_text(json.dumps(rects, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"撮った: {OUT} 版の字={ver!r} 題={pg.title()!r}", file=sys.stderr)
        br.close()


if __name__ == "__main__":
    main()
