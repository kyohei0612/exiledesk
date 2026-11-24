"""シミュの使い方の回 章 3「実際に組み始める」の操作 (record_sim.py の sim_ch3).

録る前に章 2 の終わり (ツリーの画面、(b) 白から確定フラクチャー) まで作り (open_tree3、録らない)、
スタートの箱の＋ → 次に打つ手の窓 → 高貴 (狙い無し) → カードを押す
→ カオス (フラクチャーの候補の最大マナに ☑) → 高貴 + 偉大なる高貴なお告げ。
木の保存・共有・100 人回す・試走は押さない。
寄る・印の所は boxes で返す (footage.py の CONTENT に写す)。
"""

from __future__ import annotations

from typing import Any

from playwright.sync_api import Locator, Page
from record_app import Hand, mark, wait
from sim_ch1 import box, btn, press
from sim_ch2 import LIFT, lift, point, ready_mods, tap_at

CARD = (404, 300)  # 窓の左のカード (押すと手が置かれる)


def to_tree(p: Page) -> None:
    """章 1 の形から ツリーの画面まで (録らない、章 2 で見せた押し方)."""
    ready_mods(p)
    btn(p, "決めた").click()
    p.wait_for_timeout(1500)
    p.get_by_text("(b) 白から確定フラクチャー", exact=False).filter(visible=True).first.click()
    p.wait_for_timeout(800)
    btn(p, "これで始める").click()
    p.wait_for_url("**page=sim-tree**", timeout=15000)
    p.wait_for_timeout(3000)


def dlg(p: Page) -> Locator:
    return p.locator("[role=dialog]")


def plus(p: Page) -> Locator:
    return p.locator("button[title^='次に打つ手を足す']").filter(visible=True).first


def shelf(p: Page, name: str) -> Locator:
    return dlg(p).get_by_text(name, exact=True).filter(visible=True).first


def nothing(p: Page) -> Locator:
    return dlg(p).get_by_text("狙い無し (何が付いても次へ)", exact=False).filter(visible=True).first


def open_hand(p: Page, h: Hand, name: str) -> None:
    press(p, h, plus(p), 900, 0.5)
    dlg(p).first.wait_for(timeout=10000)
    mark(name)
    wait(0.8)


def put_card(p: Page, h: Hand, name: str) -> None:
    tap_at(p, h, CARD[0], CARD[1], 800)
    p.locator("[role=dialog]").first.wait_for(state="detached", timeout=10000)
    mark(name)
    wait(0.8)


def tag(p: Page, text: str) -> Locator:
    """線の上の手の札 (木の中)."""
    return p.locator("[data-tree-hand-name]").filter(has_text=text).filter(visible=True).last


def c_ch3(p: Page, h: Hand) -> dict[str, Any]:
    boxes: dict[str, list[int]] = {}
    mark("開いた")
    wait(1.0)
    # 1: スタートの箱の＋ → 次に打つ手の窓
    boxes["plus1"] = box(plus(p))
    point(h, plus(p), "＋に乗せた", 2.0)
    open_hand(p, h, "手の窓")
    wait(2.5)
    # 2: 左が今のアイテム、右がカレンシーの棚
    boxes["dlg_card"] = [125, 160, 684, 392]
    boxes["dlg_shelf"] = [700, 160, 1800, 330]
    h.glide(404, 250, 800)
    mark("左のカード")
    wait(2.5)
    h.glide(1100, 245, 900)
    mark("右の棚")
    wait(3.0)
    # 3: 高貴なオーブを持つ
    press(p, h, shelf(p, "高貴なオーブ"), 900, 0.5)
    mark("高貴を持った")
    wait(2.5)
    # 4〜5: 左の下の ☑ の一覧・狙い無し
    boxes["dlg_checks"] = [126, 490, 682, 960]
    h.glide(300, 700, 900)
    mark("☑ の一覧")
    wait(3.0)
    boxes["nothing"] = box(nothing(p))
    point(h, nothing(p), "狙い無し", 6.0)
    # 6: 右のお告げの並び
    boxes["omens"] = [700, 340, 1795, 530]
    h.glide(900, 440, 900)
    mark("お告げの枠")
    wait(4.5)
    # 7〜8: 左のカードを押す → 次の箱・線の上の札
    put_card(p, h, "カードを置いた")
    wait(2.5)
    t1 = tag(p, "高貴なオーブ")
    boxes["tag1"] = box(t1.locator("xpath=ancestor::*[contains(@class,'rounded')][1]"))
    point(h, t1, "手の札", 3.5)
    # 9〜11: ×1 (案の答え待ち。xone で差し替える)
    xone(p, h, boxes)
    # 12: 次はカオス。フラクチャーの候補の最大マナに ☑
    open_hand(p, h, "手の窓 2")
    press(p, h, shelf(p, "カオスオーブ"), 900, 0.5)
    mark("カオスを持った")
    wait(3.0)
    frac = dlg(p).locator("input[type=checkbox]").filter(visible=True).first
    boxes["frac"] = [126, 560, 682, 615]
    press(p, h, frac, 900, 0.5)
    mark("マナに ☑")
    wait(3.0)
    put_card(p, h, "カオスを置いた")
    # 13〜14: 当たりの箱「最大マナが付いた」
    hit = p.get_by_text("最大マナが付いた", exact=False).filter(visible=True).first
    boxes["hit"] = box(hit)[:2] + [box(hit)[2] + 46, box(hit)[3] + 66]
    point(h, hit, "マナの箱", 9.0)
    # 15〜16: 高貴 + 偉大なる高貴なお告げ (狙い無しのまま)
    open_hand(p, h, "手の窓 3")
    press(p, h, shelf(p, "高貴なオーブ"), 900, 0.5)
    mark("高貴を持った 3")
    wait(1.5)
    press(p, h, dlg(p).get_by_text("偉大なる高貴", exact=False).first, 900, 0.5)
    mark("お告げを押した")
    wait(4.0)
    point(h, nothing(p), "狙い無し 3", 2.0)
    put_card(p, h, "お告げを置いた")
    # 17〜18: 札が 2 行
    t3 = tag(p, "偉大なる高貴")
    boxes["tag3"] = box(t3)[:2] + [box(t3)[2] + 60, box(t3)[3] + 12]
    point(h, t3, "2 行の札", 6.0)
    # 19: 持つ、☑ を選ぶ、カードを押す (木を引いて見せる)
    h.glide(1100, 600, 900)
    mark("繰り返し")
    wait(5.0)
    # 20〜21: 次の箱 (案の答え待ち。last で差し替える)
    last(p, h, boxes)
    return {"boxes": boxes, "url": p.url}


def xone(p: Page, h: Hand, boxes: dict[str, list[int]]) -> None:
    """9 の後半〜11 の ×1 (今の本番の白紙の木では出ない。ブラックの答えで決める)."""
    mark("×1")
    wait(6.0)


def last(p: Page, h: Hand, boxes: dict[str, list[int]]) -> None:
    """20〜21 の 4 段目の箱 (テロップに隠れるので上へずらす)."""
    lift(p, LIFT)
    mark("上へずらした")
    plus4 = plus(p)
    boxes["box4"] = box(plus4)
    point(h, plus4, "次の箱", 6.0)
