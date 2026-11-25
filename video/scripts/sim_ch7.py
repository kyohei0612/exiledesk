"""シミュの使い方の回 章 7「回して費用を見る」の操作 (record_sim.py の sim_ch7).

録る前に章 6 の終わり (14 段目まで組んで未設定 0) まで作り (録らない、to_fourteen)、
最終チェック → 合格 → 100 人回す → 100 人回した結果の欄 (1 個あたりの費用・安い 10% / 中央 /
高い 10%・カレンシー別の数・箱の上の人数)。数字は回すたびに変わるので、
返り値に撮った回の数字を残す。
寄り・赤い枠・カーソルは章 6 と同じ (止まってから測って枠、押したらすぐ消して外へ逃がす)。
"""

from __future__ import annotations

import re
from typing import Any

from playwright.sync_api import Locator, Page
from record_app import Hand, mark, wait
from sim_ch1 import btn, press
from sim_ch4 import _quiet, lift_plus, nbox, point_beside, point_under
from sim_ch6 import to_thirteen
from sim_tree_cam import FOCUS, TREE_X, box, cam, follow, grow, hl, line, off

__all__ = ["c_ch7", "to_fourteen"]

RESULT = "100 人回した結果"
PEOPLE = re.compile(r"^\s*\d+\s*人\s*$")


def to_fourteen(p: Page) -> None:
    """白紙から章 6 の終わり (14 段目、外れの箱は 13 段目へ戻す) まで、録らずに組む."""
    to_thirteen(p)
    _quiet(p, "保存された鎖骨", aim="キャストスピード", omen="アビスの反響のお告げ")
    lift_plus(p)
    hb: Any = nbox(p, "キャストスピード").get_by_text("金の指輪").first.bounding_box()
    p.mouse.click(hb["x"] + hb["width"] / 2, hb["y"] + hb["height"] / 2)
    p.wait_for_timeout(800)
    btn(p, "完成にする").click()
    p.wait_for_timeout(1500)
    FOCUS[:] = ["最大マナが4%", "外れ MOD"]
    _quiet(p, "消去のオーブ", omen="光のお告げ")
    FOCUS.clear()


def reach(p: Page, node: Locator) -> Locator:
    """箱の上の「N 人」の札 (箱の中ではなく回した結果の層にある)."""
    nid = node.get_attribute("data-id")
    return p.locator(f'[data-tree-run-reach][data-box-id="{nid}"]').first


def dodge(p: Page, h: Hand, x: float) -> None:
    """「消去 + 光のお告げ」の箱の下を回って x へ (箱に乗ると戻りの点線が光ってちらつく)."""
    e = box(nbox(p, "消去のオーブ", "光のお告げ"))
    y = max(h.y, e[3] + 40)
    h.glide(h.x, y, 400)
    h.glide(x, y, 700)


def union(*ls: Locator) -> list[int]:
    bs = [box(x) for x in ls]
    xs0, ys0, xs1, ys1 = zip(*bs, strict=True)
    return [min(xs0), min(ys0), max(xs1), max(ys1)]


def push(p: Page, h: Hand, b: Locator, name: str) -> None:
    """ボタンに寄って枠 → 押す → 枠を消す → 下の外へ逃がす."""
    def r() -> list[int]:
        return grow(box(b), 6, 6, 6)
    cam(grow(r(), 220, 60, 200))
    hl(r)
    bb: Any = b.bounding_box()
    press(p, h, b, 800, 0.05)
    off()
    h.glide(bb["x"] + 10, bb["y"] + bb["height"] + 40, 400)
    mark(name)


def show(
    h: Hand, f: Any, under: Locator, name: str, sec: float, pad: int = 80,
    beside: Locator | None = None,
) -> None:
    """結果の欄の一部に寄って枠 (f は実寸を返す) → 指す → 待つ → 枠を消す.

    beside があればその欄の左の外わきから指す (欄の中は下も字が詰まっている)。
    """
    cam(grow(f(), pad, pad, pad + 60))
    hl(f)
    if beside is not None:
        point_beside(h, under, beside, name, sec)
    else:
        point_under(h, under, name, sec)
    off()


def c_ch7(p: Page, h: Hand) -> dict[str, Any]:
    cam(None)
    mark("開いた")
    wait(0.5)
    line(0)  # 最終チェック
    dodge(p, h, box(nbox(p, "キャストスピード"))[0] - 120)  # 左の空きへ逃がしてから上へ
    wait(0.3)
    push(p, h, btn(p, "最終チェック"), "最終チェックを押した")
    ok = p.get_by_text("合格", exact=False).filter(visible=True).first
    ok.wait_for(timeout=30000)
    wait(2.0)
    line(1)  # 合格
    def okr() -> list[int]:
        return grow(box(ok), 6, 4, 4)
    show(h, okr, ok, "合格", 1.2)
    line(2)  # 100 人回す
    wait(1.5)
    push(p, h, btn(p, "100 人回す"), "回し始め")
    p.get_by_text(RESULT).first.wait_for(timeout=120000)
    mark("結果")
    line(3)  # すぐに結果
    cam(None)
    wait(1.5)
    res: dict[str, Any] = p.evaluate(RESULT_JS)
    pan = p.get_by_text(RESULT).first.locator("xpath=ancestor::*[contains(., 'カレンシー別')][1]")
    line(4)  # 1 個あたり、完成 %
    per = pan.get_by_text(re.compile(r"神\s*/\s*1\s*個")).first
    done = pan.get_by_text(re.compile(r"^\s*完成\s*\d+%\s*$")).first
    def head() -> list[int]:
        r = union(per, done)
        return [r[0] - 90, r[1] - 12, r[2] + 8, r[3] + 2]  # 左の数字まで・下は次の行に掛けない
    show(h, head, done, "1 個あたり", 3.5, beside=pan)
    line(5)  # 安い 10% / 中央 / 高い 10%
    lo = pan.get_by_text("安い 10%", exact=False).first
    hi = pan.get_by_text("高い 10%", exact=False).first
    def tiles() -> list[int]:
        r = union(lo, hi)
        return [r[0] - 40, r[1] - 12, r[2] + 40, r[3] + 34]
    show(h, tiles, lo, "費用の幅", 4.0, beside=pan)
    line(6)  # 48 から 225
    wait(2.5)
    line(7)  # カレンシー別、光のお告げ
    light = pan.get_by_text("光のお告げ", exact=True).first
    row = light.locator("xpath=ancestor::*[contains(., '神')][1]")
    def lr() -> list[int]:
        return grow(box(row), 6, 4, 4)
    cam(grow(lr(), 80, 80, 140))
    hl(lr)
    point_beside(h, row, pan, "光のお告げの行", 3.0)  # 下を指すと次の行の字に掛かる
    off()
    res["light"] = row.inner_text()
    line(8)  # 骨が外れた時のお告げ
    wait(2.5)
    line(9)  # 7.5 個、65 個分
    cam(grow(lr(), 80, 80, 140))
    hl(lr)
    wait(4.0)
    off()
    line(10)  # 箱の上の数字
    miss = nbox(p, "最大マナが4%", "外れ MOD")
    hit = nbox(p, "キャストスピード")
    follow(p, h, miss, 380, 560)
    cam(grow(union(hit, miss), 160, 120, 120), TREE_X)
    wait(1.5)
    line(11)  # その箱を通った人の数、外れは 89 人
    tag = reach(p, miss)
    def tr() -> list[int]:
        return grow(box(tag), 5, 4, 4)
    dodge(p, h, box(miss)[0] - 60)  # 外れの箱の左の空きへ (下の箱に乗らない)
    cam(grow(union(miss, tag), 120, 60, 40), TREE_X)  # 札が小さいので外れの箱に寄る
    wait(1.0)
    hl(tr)
    point_beside(h, tag, miss, "外れの箱の人数", 3.5)
    off()
    res["miss_people"] = tag.inner_text()
    res["hit_people"] = reach(p, hit).inner_text()
    line(12)  # これで分かった
    cam(None)
    gb: Any = hit.bounding_box()  # 止まった絵で枠が残らないよう手を動かす (木の左の空き)
    h.glide(gb["x"] - 160, gb["y"] + gb["height"] + 120, 1500)
    wait(3.0)
    mark("終わり")
    return res


RESULT_JS = r"""
() => { const t = document.body.innerText;
  const g = (re) => (t.match(re) || [])[1] || '';
  return { cost: g(/(\d+(?:\.\d+)?)\s*神\s*\/\s*1\s*個/), done: g(/完成\s*(\d+)%/),
    low: g(/安い 10%\s*\n?\s*([\d.]+)/), mid: g(/中央\s*\n?\s*([\d.]+)/),
    high: g(/高い 10%\s*\n?\s*([\d.]+)/) }; }
"""
