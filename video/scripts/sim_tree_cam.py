"""シミュの木の撮りの部品 (章 3・4 で使う): 寄り (cam)・止まってから測る赤い枠 (hl / off)・
棚から持つ・カードを置く・付いた箱に寄る・木を流す。events の「寄り」「印」は footage.camera_track。
"""

from __future__ import annotations

import json
from typing import Any

from playwright.sync_api import Locator, Page
from record_app import Hand, mark, pause, wait
from sim_ch1 import box, btn, press
from sim_ch2 import ready_mods, tap_at

CARD = (404, 300)  # 窓の左のカード (押すと手が置かれる)
HAND_DLG = "[role=dialog]:not([data-rec=tree-goal])"  # 右の完成形の設定の欄も dialog なので外す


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
    # 木は等倍に戻し、スタートの箱を上の真ん中へ引いておく (オーナー 11-24「縮小で小さい」)
    p.locator("[data-tree-zoom-reset]").filter(visible=True).first.click()
    p.wait_for_timeout(1200)
    b: Any = plus(p).bounding_box()
    p.mouse.move(1150, 500)
    p.mouse.down()
    p.mouse.move(1150 + 760 - b["x"], 500 + 330 - b["y"], steps=20)
    p.mouse.up()
    p.wait_for_timeout(800)


def dlg(p: Page) -> Locator:
    return p.locator(HAND_DLG)


FOCUS: list[str] = []  # 空でない時、＋はこの字を全部含む箱のうち一番下 (章 4)。"!" の頭は含まない字
PLUS = "button[title^='次に打つ手を足す']"


def plus(p: Page) -> Locator:
    if not FOCUS:
        return p.locator(PLUS).filter(visible=True).first
    ns = p.locator(".vue-flow__node")
    for t in FOCUS:
        ns = ns.filter(has_not_text=t[1:]) if t.startswith("!") else ns.filter(has_text=t)
    ns = ns.filter(has=p.locator(PLUS))
    k = max(range(ns.count()), key=lambda i: (ns.nth(i).bounding_box() or {"y": -1})["y"])
    return ns.nth(k).locator(PLUS).first


def shelf(p: Page, name: str) -> Locator:
    return dlg(p).get_by_text(name, exact=True).filter(visible=True).first


def nothing(p: Page) -> Locator:
    return dlg(p).get_by_text("狙い無し (何が付いても次へ)", exact=False).filter(visible=True).first


def nrect(p: Page) -> list[int]:  # 「狙い無し」の見出しから行まで
    b = box(nothing(p))
    return [b[0] - 10, b[1] - 40, b[2] + 10, b[3] + 8]


def open_hand(p: Page, h: Hand, name: str) -> None:
    hl(lambda: grow(box(plus(p)), 4, 4, 4))
    press(p, h, plus(p), 900, 0.05)
    cam(None)  # 押した直後に枠を消して全体へ
    dlg(p).first.wait_for(timeout=10000)
    mark(name)
    wait(0.8)


def put_card(p: Page, h: Hand, name: str) -> None:
    tap_at(p, h, CARD[0], CARD[1], 800)
    cam(None)  # 窓が閉じる前に引く (閉じた後の木にカードの枠が残らない)
    p.locator(HAND_DLG).first.wait_for(state="detached", timeout=10000)
    mark(name)
    wait(0.8)


def tag(p: Page, text: str) -> Locator:
    """線の上の手の札 (木の中、左の絵から「狙い無し」までの全体)."""
    n = p.locator("[data-tree-hand-name]").filter(has_text=text).filter(visible=True).last
    return n.locator("xpath=ancestor::*[@data-tree-hand][1]")


def drag_up(p: Page, h: Hand, dy: int, y0: int = 860, ms: int = 900) -> None:
    """木の背景 (右の空き) を手で押さえて上へ引く (木が dy だけ上へ送られる、見える動き)."""
    off()  # 木が動く間は赤い枠を出さない
    h.glide(1150, y0, 700)
    pause(0.2)
    p.mouse.down()
    mark("引く")
    h.glide(1150, y0 - dy, ms)
    p.mouse.up()
    mark("引いた")
    wait(0.4)


def follow(p: Page, h: Hand, loc: Locator, top: int = 420, limit: int = 620) -> None:
    """見せる物が画面の下 (顔とテロップの所) へ行ったら、背景を引いて上へ送る."""
    b: Any = loc.bounding_box()
    if not b or b["y"] + b["height"] <= limit:
        return
    drag_up(p, h, min(int(b["y"] + b["height"] - top), 600))


R = list[int] | None


def cam(z: R, x: float | None = None) -> None:
    """寄りの道筋 (footage.camera_track): ここから z に寄る (None = 全体)。赤い枠は消える."""
    mark("寄り " + json.dumps({"z": z, "m": None, "x": x}))


def hl(f: Any) -> None:
    """寄り終えて止まった絵で f() (部品の実寸) を測ってから赤い枠を出す。操作の後は off().

    kyohei 2026-11-24「寄った位置からマークつけて行動→行動後即マーク解除」
    「マーク付ける時は一旦スナップをしてからつけたら絶対ズレない」
    """
    wait(0.8)
    r = f()
    for _ in range(10):  # 2 回続けて同じ所 = 止まった
        wait(0.12)
        r2 = f()
        if r2 == r:
            break
        r = r2
    mark("印 " + json.dumps({"m": r}))


def off() -> None:
    mark('印 {"m": null}')


def grow(r: list[int], dx: int, up: int, down: int) -> list[int]:
    return [r[0] - dx, r[1] - up, r[2] + dx, r[3] + down]


def node(p: Page) -> list[int]:  # 今の一番下の箱 (＋の付いた箱) の枠
    b = plus(p)
    n = b.locator("xpath=ancestor::*[contains(@class,'vue-flow__node')][1]")
    return box(n) if n.count() else grow(box(b), 60, 110, 4)


def card_cam(p: Page) -> None:  # 付ける所に寄る。枠はカードの実寸 (MOD の行で伸びる)
    c = dlg(p).locator("[data-tree-hand-card]").first
    cam(grow(box(c), 20, 20, 40))
    hl(lambda: grow(box(c), 4, 4, 4))


def pick(p: Page, h: Hand, loc: Locator, name: str) -> None:
    """棚の物に寄ってから持つ (枠は棚の札の実寸 = 絵と字、持った直後に消す)."""
    s = loc.locator("xpath=ancestor-or-self::*[@data-shelf][1]")
    t = s if s.count() else loc
    def f() -> list[int]:
        return grow(box(t), 4, 4, 4) if t is s else grow(box(loc), 6, 72, 34)
    cam(grow(f(), 260, 60, 140))
    hl(f)
    press(p, h, loc, 800, 0.05)
    off()
    mark(name)
    wait(0.35)


TREE_X = 2.2  # 木の箱・札に寄る時の上限 (木は 50% で小さい。オーナー 11-24「後が小さい」)


def landed(p: Page, h: Hand) -> list[int]:
    """カードを置いた後: いったん全体 → 背景を引いて次の箱を上へ → 付いた箱に寄る."""
    cam(None)
    wait(0.6)
    follow(p, h, plus(p))
    wait(0.3)
    r = node(p)
    cam(grow(r, 260, 140, 120), TREE_X)
    hl(lambda: node(p))
    return r


def put_hand(p: Page, h: Hand, name: str, n: int) -> list[int]:
    """＋ → 棚から持つ → (狙い無しのまま) カードを押す → 付いた箱に寄る."""
    open_hand(p, h, f"手の窓 {n}")
    pick(p, h, shelf(p, name), f"{name}を持った")
    wait(1.0)
    card_cam(p)
    wait(0.5)
    put_card(p, h, f"{name}を置いた")
    return landed(p, h)


def show_tree(p: Page, h: Hand) -> None:
    """組み上がった木を、上の端から下の＋まで手でゆっくり引いて見せる (縮めない)."""
    ys = [box(n)[1] for n in p.locator(".vue-flow__node").all() if n.bounding_box()]
    cx = sum(box(plus(p))[0::2]) // 2
    down = min(650, max(0, 170 - min(ys)))
    if down:
        drag_up(p, h, -down, 200, 900)
    cam([cx - 330, 150, cx + 330, 520], 1.8)  # 木の幹に寄ったまま、木を下から上へ流す
    mark("木の上")
    wait(1.0)
    while True:
        b: Any = plus(p).bounding_box()
        dy = min(300, int(b["y"] + b["height"] - 470))
        if dy <= 20:
            break
        drag_up(p, h, dy, 820, 1500)
    mark("木の下")


def line(n: int) -> None:
    """台本の行の頭 (章 3 の n 行目、0 始まり)。台本の at/hold はこの印を隙間なくつなぐ."""
    mark(f"L{n}")
