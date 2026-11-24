"""ウェブ版のシミュレーター (本番 exiledesk.com) を操作して録る。シミュの使い方の回の画面.

木はオーナーの r/3hFbZyZj (金の指輪、11-24 に作り直し)。開いて読むだけ、保存・共有は押さない。
短い URL で木を読んでから、同じタブで録画モード (?rec=1&lang=ja&page=sim-tree) に開き直す
(短い URL のままだと録画モードの口が付かない、11-24 の下見)。

録る物 (1 つ 1 ファイル + 押した時刻 <clip>.events.json + 画面の数字 <clip>.json):
  sim_intro  開いた所 (完成形のカード・スタートの箱) → 全体表示 → 最終チェック → 100 人回す → 結果
  sim_ch1    白紙から: 1 ベース (指輪 → 金の指輪) → 2 完成の MOD
             (ライフ T4・マナ T3 フラクチャー・エッセンスのマナ %・キャストスピード T3 冒涜)
             → 「決めた」に指す (押さない)。
             木は開かない。寄る所の位置は <clip>.json の boxes (footage.py の CONTENT に写す)
  sim_ch2    章 1 の形を録らずに作り → 「決めた」→ (b) 白から確定フラクチャー
             → ツリーのボタンを左上から
  sim_ch3    章 2 の終わり (ツリーの画面) を録らずに作り → ＋ → 高貴 → カオス → 高貴 + お告げ

    python scripts/record_sim.py output/app_rec
    python scripts/record_sim.py output/app_rec sim_intro
"""

from __future__ import annotations

import argparse
import json
import os
import time
from pathlib import Path
from typing import Any

import structlog
from playwright.sync_api import Page, sync_playwright
from record_app import PAGE, Hand, mark, pause, wait
from record_app_js import APP_FX_FIXED, CURSOR_JS
from record_app_rec import Screencast
from sim_ch1 import c_ch1
from sim_ch2 import c_ch2, ready_mods
from sim_ch3 import c_ch3, to_tree
from sim_ch4 import c_ch4, to_six
from sim_ch5 import c_ch5, to_eleven
from sim_ch6 import c_ch6, to_thirteen
from sim_ch7 import c_ch7, to_fourteen

log = structlog.get_logger()
SHORT = "https://exiledesk.com/r/3hFbZyZj"
# 白紙 (保存の無いブラウザ) はベース選びから。直しが本番より先の時は
# SIM_ORIGIN=http://localhost:1440/web.html で開発版を撮る (sim_intro は短い URL なので本番のまま)
ORIGIN = os.environ.get("SIM_ORIGIN", "https://exiledesk.com/")
BLANK = ORIGIN + "?rec=1&lang=ja&page=sim-tree"
LOG = Path(__file__).resolve().parents[2] / "progress" / "video-sim13-run.log"
ALL = ["sim_intro", "sim_ch1", "sim_ch2", "sim_ch3", "sim_ch4", "sim_ch5", "sim_ch6", "sim_ch7"]
UNHIDE_ASIDE = r"""
() => { for (const s of document.querySelectorAll('style'))
  if (s.textContent.includes('aside { display: none'))
    s.textContent = s.textContent.replace(', aside {', ' {'); }
"""
FIT = (1693, 1026)  # 右下の「全体表示」(字の無いボタン、1920x1080 の位置)
RESULT_JS = r"""
() => { const t = document.body.innerText;
  const g = (re) => (t.match(re) || [])[1] || '';
  return { cost: g(/(\d+(?:\.\d+)?)\s*神\s*\/\s*1\s*個/), done: g(/完成\s*(\d+)%/),
    low: g(/安い 10%\s*\n?\s*([\d.]+)/), mid: g(/中央\s*\n?\s*([\d.]+)/),
    high: g(/高い 10%\s*\n?\s*([\d.]+)/),
    chaos: g(/カオスオーブ\s*\n?\s*([\d.]+)\s*個/), stop: g(/(止まり \d+ 人 · 沼った場所 \d+ 人)/),
    odd: g(/(予期せぬ狙い MOD \d+ 回)/) }; }
"""


def note(s: str) -> None:
    with LOG.open("a", encoding="utf-8") as f:
        f.write(time.strftime("%H:%M") + " 撮り " + s + "\n")


def button(p: Page, text: str) -> Any:
    return p.locator("button").filter(has_text=text).filter(visible=True).first


def open_tree(p: Page) -> None:
    """短い URL で木を読み、録画モードで開き直す."""
    p.goto(SHORT, wait_until="networkidle", timeout=90000)
    p.wait_for_timeout(3000)
    head, _, frag = p.url.partition("#")
    full = head.split("?")[0] + "?rec=1&lang=ja&page=sim-tree" + ("#" + frag if frag else "")
    p.goto(full, wait_until="networkidle", timeout=90000)
    p.wait_for_timeout(5000)
    fx(p)


def open_blank(p: Page) -> None:
    """何も保存の無いブラウザで開く (ベース選びの画面から)."""
    p.goto(BLANK, wait_until="networkidle", timeout=90000)
    p.wait_for_timeout(4000)
    fx(p)


def open_mods(p: Page) -> None:
    """白紙から章 1 の形まで作った所 (章 2 はここから録る)."""
    open_blank(p)
    ready_mods(p)


def open_tree3(p: Page) -> None:
    """白紙から章 2 の終わり (ツリーの画面) まで作った所 (章 3 はここから録る)."""
    open_blank(p)
    to_tree(p)


def open_six(p: Page) -> None:
    """白紙から章 3 の終わり (6 段目) まで作った所 (章 4 はここから録る)."""
    open_blank(p)
    to_six(p)


def open_eleven(p: Page) -> None:
    """白紙から章 4 の終わり (11 段目) まで作った所 (章 5 はここから録る)."""
    open_blank(p)
    to_eleven(p)


def open_thirteen(p: Page) -> None:
    """白紙から章 5 の終わり (13 段目) まで作った所 (章 6 はここから録る)."""
    open_blank(p)
    to_thirteen(p)


def open_fourteen(p: Page) -> None:
    """白紙から章 6 の終わり (14 段目) まで作った所 (章 7 はここから録る)."""
    open_blank(p)
    to_fourteen(p)


def fx(p: Page) -> None:
    p.evaluate(CURSOR_JS, APP_FX_FIXED)
    # CURSOR_JS はアプリのサイドバー (aside) を隠す。シミュの右の列も aside なので隠す決まりから外す
    p.evaluate(UNHIDE_ASIDE)


def c_intro(p: Page, h: Hand) -> dict[str, Any]:
    mark("開いた")  # 完成形のカード (右)・スタートの箱 (真ん中の上)
    wait(6.0)
    h.glide(1240, 640, 900)
    pause(0.3)
    h.glide(FIT[0], FIT[1], 900)
    pause(0.3)
    mark("押す: 全体表示")
    p.mouse.down()
    pause(0.07)
    p.mouse.up()
    wait(1.5)
    mark("全体")
    wait(5.0)
    h.click(button(p, "最終チェック"), 800, 0.3)
    p.get_by_text("合格", exact=False).filter(visible=True).first.wait_for(timeout=30000)
    mark("合格")
    wait(2.0)
    h.click(button(p, "100 人回す"), 800, 0.3)
    mark("回し始め")
    p.get_by_text("100 人回した結果").first.wait_for(timeout=120000)
    mark("結果")
    wait(8.0)
    res: dict[str, Any] = p.evaluate(RESULT_JS)
    return res


CLIPS = {
    "sim_intro": c_intro, "sim_ch1": c_ch1, "sim_ch2": c_ch2, "sim_ch3": c_ch3, "sim_ch4": c_ch4,
    "sim_ch5": c_ch5, "sim_ch6": c_ch6,
    "sim_ch7": c_ch7,
}
# 無い物は open_tree (オーナーの木)
OPEN = {
    "sim_ch1": open_blank, "sim_ch2": open_mods, "sim_ch3": open_tree3, "sim_ch4": open_six,
    "sim_ch5": open_eleven, "sim_ch6": open_thirteen,
    "sim_ch7": open_fourteen,
}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("out", type=Path)
    ap.add_argument("only", nargs="*", default=ALL)
    a = ap.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        PAGE.append(page)
        hand = Hand(page)
        for name in [n for n in CLIPS if n in a.only]:
            note(f"{name} 開く")
            OPEN.get(name, open_tree)(page)
            page.mouse.move(hand.x, hand.y)
            rec = Screencast(page, a.out / f"{name}.mp4")
            pause(1.0)
            res = CLIPS[name](page, hand)
            rec.stop()
            (a.out / f"{name}.json").write_text(
                json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8"
            )
            page.screenshot(path=str(a.out / f"{name}_end.png"))
            note(f"{name} 済み {res}")
            log.info("recorded", clip=name, result=res)
        browser.close()


if __name__ == "__main__":
    main()
