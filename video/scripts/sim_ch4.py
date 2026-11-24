"""シミュの使い方の回 章 4「骨からカオスでライフまで」の操作 (record_sim.py の sim_ch4).

録る前に章 3 の終わり (6 段目) まで作り (録らない、to_six)、6 段目の＋ → 保存された鎖骨
→ フラクチャー (最大マナに ☑) → 消去 → 消去 → カオス (最大ライフに ☑) (オーナーの木の 6〜11 段目)。
寄りと赤い枠は章 3 と同じ (sim_tree_cam: 寄る → 止まってから測って印 → 操作 → すぐ消す)。
"""

from __future__ import annotations

from typing import Any

from playwright.sync_api import Locator, Page
from record_app import Hand, mark, wait
from sim_ch1 import press
from sim_tree_cam import (
    CARD,
    FOCUS,
    HAND_DLG,
    TREE_X,
    box,
    cam,
    card_cam,
    dlg,
    follow,
    grow,
    hl,
    landed,
    line,
    node,
    off,
    open_hand,
    pick,
    plus,
    put_card,
    shelf,
    to_tree,
)

__all__ = ["c_ch4", "to_six"]


def lift_plus(p: Page) -> None:
    """録らずに背景を引いて、＋を画面の真ん中あたりへ上げる (下の帯の裏に隠れないように)."""
    b: Any = plus(p).bounding_box()
    dy = int(b["y"] - 450)
    if dy <= 0:
        return
    p.mouse.move(1150, 900)
    p.mouse.down()
    p.mouse.move(1150, 900 - min(dy, 650), steps=10)
    p.mouse.up()
    p.wait_for_timeout(500)
    lift_plus(p)


def _quiet(p: Page, name: str, aim: str | None = None, omen: str | None = None) -> None:
    """録らずに 1 手 (＋ → 棚 → (お告げ) → (☑) → カード)."""
    lift_plus(p)
    plus(p).click()
    dlg(p).first.wait_for(timeout=10000)
    p.wait_for_timeout(500)
    shelf(p, name).click()
    p.wait_for_timeout(500)
    if omen:
        dlg(p).get_by_text(omen, exact=False).first.click()
        p.wait_for_timeout(500)
    if aim:
        aim_box(p, aim).click()
        p.wait_for_timeout(400)
    p.mouse.click(*CARD)
    p.locator(HAND_DLG).first.wait_for(state="detached", timeout=10000)
    p.wait_for_timeout(800)


def point_beside(
    h: Hand, row: Locator, outer: Locator, name: str, sec: float, ms: int = 800
) -> None:
    """row の高さで outer (木の箱) の左の外わきを指す。矢印を箱と字に掛けない (11-25)."""
    rb: Any = row.bounding_box()
    ob: Any = outer.bounding_box()
    h.glide(ob["x"] - 30, rb["y"] + rb["height"] / 2 - 4, ms)
    mark(name)
    wait(sec)


def point_under(h: Hand, outer: Locator, name: str, sec: float, ms: int = 800) -> None:
    """outer (窓の説明の欄) の下の外を指す。持った絵は右下に出るので、下の空きに逃がす."""
    ob: Any = outer.bounding_box()
    h.glide(ob["x"] + 24, ob["y"] + ob["height"] + 22, ms)
    mark(name)
    wait(sec)


def point_right(h: Hand, loc: Locator, name: str, sec: float, ms: int = 800) -> None:
    """loc (＋など) の右の外わきを指す (＋を隠さない)."""
    bb: Any = loc.bounding_box()
    h.glide(bb["x"] + bb["width"] + 8, bb["y"] + bb["height"] / 2 - 4, ms)
    mark(name)
    wait(sec)


def nbox(p: Page, *texts: str) -> Locator:
    """字を全部含む木の箱のうち、一番下の物."""
    ns = p.locator(".vue-flow__node")
    for t in texts:
        ns = ns.filter(has_not_text=t[1:]) if t.startswith("!") else ns.filter(has_text=t)
    k = max(range(ns.count()), key=lambda i: (ns.nth(i).bounding_box() or {"y": -1})["y"])
    return ns.nth(k)


def aim_box(p: Page, text: str, nth: int = 0) -> Locator:
    """☑ の一覧で text を含む行の ☑ (nth 番目の行)."""
    lab = dlg(p).locator("label").filter(has_text=text).filter(visible=True).nth(nth)
    return lab.locator("input[type=checkbox]").first


def to_six(p: Page) -> None:
    """白紙から章 3 の終わり (6 段目の箱) まで、録らずに組む."""
    to_tree(p)
    _quiet(p, "変成のオーブ")
    _quiet(p, "王者のオーブ")
    _quiet(p, "消去のオーブ")
    _quiet(p, "カオスオーブ", aim="最大マナ")
    _quiet(p, "高貴なオーブ", omen="偉大なる高貴")


def c_ch4(p: Page, h: Hand) -> dict[str, Any]:
    cam(None)
    mark("開いた")
    wait(0.5)
    line(0)  # 6 段目の箱から続ける。次は骨
    follow(p, h, plus(p))
    cam(grow(node(p), 260, 140, 120), TREE_X)
    hl(lambda: node(p))
    wait(2.5)
    off()
    open_hand(p, h, "手の窓 6")
    line(1)  # 棚の骨の所から保存された鎖骨
    pick(p, h, shelf(p, "保存された鎖骨"), "鎖骨を持った")
    card_cam(p)
    wait(0.5)
    put_card(p, h, "鎖骨を置いた")
    line(2)  # 中身の見えない MOD
    landed(p, h)
    wait(2.0)
    off()
    line(3)  # 未発現の冒涜の MOD
    wait(3.5)
    line(4)  # MOD が 4 つ、フラクチャーが打てる
    cam(None)
    open_hand(p, h, "手の窓 7")
    fr = shelf(p, "フラクチャーオーブ")
    pick(p, h, fr, "フラクチャーを持った")
    wait(0.5)
    line(5)  # 何をするのだ
    wait(2.0)
    line(6)  # 1 つ固定、選べない
    card_cam(p)
    wait(3.0)
    off()
    line(7)  # シミュでは完成形で印を付けた最大マナを固定、3 回に 1 回で費用 3 倍 (窓の説明)
    desc = dlg(p).get_by_text("選んだ MOD が必ず固定される", exact=False).first
    def dr() -> list[int]:
        return grow(box(desc.locator("xpath=..")), 8, 40, 8)
    cam(grow(dr(), 40, 80, 120))
    hl(dr)
    point_under(h, desc.locator("xpath=.."), "フラクチャーの説明", 5.0)
    off()
    line(8)  # 未発現は固定されないのだ？
    wait(2.0)
    line(9)  # 冒涜は選ばない
    wait(4.0)
    card_cam(p)
    wait(0.4)
    put_card(p, h, "フラクチャーを置いた")
    line(10)  # 最大マナにフラクチャーの字
    cam(None)
    fn = nbox(p, "+125フラクチャー", "ʘ")
    fx = fn.get_by_text("最大マナ +", exact=False).first
    follow(p, h, fn, 380, 560)
    cam(grow(box(fn), 260, 140, 120), TREE_X)
    hl(lambda: box(fn))
    point_beside(h, fx, fn, "フラクチャーの字", 1.5)
    off()
    line(11)  # 固定の印、消えない
    wait(3.5)
    line(12)  # 消去を 2 回 (オーナーの木と同じく、未発現が残った「外れが消えた」の箱へ続ける)
    # 開発版は、消去を 1 回置くと下の箱へ同じ手が写る (S-190d)。1 回置けば 2 回分の札が並ぶ
    cam(None)
    follow(p, h, plus(p))
    open_hand(p, h, "手の窓 8")
    pick(p, h, shelf(p, "消去のオーブ"), "消去を持った")
    card_cam(p)
    wait(0.3)
    put_card(p, h, "消去を置いた")
    FOCUS[:] = ["ʘ", "+125フラクチャー", "!外れ MOD"]  # 外れが消え、マナと未発現だけの箱
    landed(p, h)
    wait(0.6)
    off()
    line(13)  # 最大マナは残ったまま (FOCUS はカオスの＋まで残す)
    mn = nbox(p, *FOCUS)
    mx = mn.get_by_text("最大マナ", exact=False).first
    point_beside(h, mx, mn, "残ったマナ", 2.0)
    line(14)  # カオス、狙い MOD の最大ライフに ☑
    cam(None)
    follow(p, h, plus(p))
    open_hand(p, h, "手の窓 10")
    pick(p, h, shelf(p, "カオスオーブ"), "カオスを持った")
    wait(0.8)
    life = aim_box(p, "最大ライフ")
    def lr() -> list[int]:
        return grow(box(life.locator("xpath=ancestor::label[1]")), 8, 6, 6)
    cam(grow(lr(), 0, 60, 120))
    hl(lr)
    press(p, h, life, 800, 0.05)
    lb: Any = life.locator("xpath=ancestor::label[1]").bounding_box()
    h.glide(lb["x"] - 64, lb["y"] - 6, 400)  # 押したら ☑ の左上の外へ (持った絵が ☑ に掛からない)
    off()
    mark("ライフに ☑")
    wait(1.0)
    card_cam(p)
    wait(0.4)
    put_card(p, h, "カオスを置いた")
    FOCUS[:] = ["最大ライフ +"]
    line(15)  # 最大ライフが付いた箱
    cam(None)
    hn = nbox(p, "最大ライフ +")
    hit = hn.get_by_text("最大ライフ +", exact=False).first
    follow(p, h, hn, 380, 560)
    cam(grow(box(hn), 260, 140, 120), TREE_X)
    hl(lambda: box(hn))
    point_beside(h, hit, hn, "ライフの箱", 1.5)
    off()
    line(16)  # 外れたら戻って打ち直す
    wait(5.0)
    line(17)  # 次は何を打つ
    nx = plus(p)
    follow(p, h, nx, 420, 560)
    cam(grow(node(p), 260, 140, 120), TREE_X)
    hl(lambda: grow(box(nx), 4, 4, 4))
    point_right(h, nx, "次の箱", 0.8)
    off()
    line(18)
    wait(2.5)
    mark("終わり")
    FOCUS.clear()
    return {"url": p.url}
