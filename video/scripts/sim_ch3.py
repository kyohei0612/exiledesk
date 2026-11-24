"""シミュの使い方の回 章 3「実際に組み始める」の操作 (record_sim.py の sim_ch3).

録る前に章 2 の終わり (ツリーの画面) まで作り (録らない)、＋ → 次に打つ手の窓 → 変成 → 王者 → 消去
→ カオス (最大マナに ☑) → 高貴 + 偉大なる高貴なお告げ (オーナーの木の 1〜6 段目)。
寄る・印の所は「寄り」の印で events に残す (footage.py の camera_track、台本は scene.track)。
"""

from __future__ import annotations

from typing import Any

from playwright.sync_api import Page
from record_app import Hand, mark, wait
from sim_ch1 import press
from sim_ch2 import point
from sim_tree_cam import (
    TREE_X,
    box,
    cam,
    card_cam,
    dlg,
    drag_up,
    follow,
    grow,
    hl,
    landed,
    line,
    node,
    nothing,
    nrect,
    off,
    open_hand,
    pick,
    plus,
    put_card,
    put_hand,
    shelf,
    show_tree,
    tag,
    to_tree,
)

__all__ = ["c_ch3", "to_tree"]


def c_ch3(p: Page, h: Hand) -> dict[str, Any]:
    cam(None)
    mark("開いた")
    wait(0.5)
    line(0)  # スタートの箱の＋を押すと、次に打つ手の窓
    cam(grow(node(p), 260, 140, 120), TREE_X)
    hl(lambda: grow(box(plus(p)), 4, 4, 4))
    point(h, plus(p), "＋に乗せた", 3.0)
    open_hand(p, h, "手の窓")
    wait(2.0)
    line(1)  # 左が今のアイテム、右がカレンシーの棚
    card_cam(p)
    h.glide(404, 250, 800)
    mark("左のカード")
    wait(2.2)
    sl = dlg(p).locator("[data-tree-shelf]").first
    cam(grow(box(sl), 10, 10, 10))
    hl(lambda: grow(box(sl), 4, 4, 4))
    h.glide(1000, 245, 900)
    mark("右の棚")
    wait(2.0)
    line(2)  # 白い指輪だから変成のオーブ
    pick(p, h, shelf(p, "変成のオーブ"), "変成を持った")
    wait(2.0)
    line(3)  # 左の下の ☑ の一覧
    cam(grow(box(dlg(p).locator("[data-tree-hand-aims]").first), 10, 10, 10))
    h.glide(300, 700, 900)
    mark("☑ の一覧")
    wait(2.0)
    line(4)  # 狙い無し
    cam(nrect(p))
    hl(lambda: nrect(p))
    point(h, nothing(p), "狙い無し", 4.8)
    off()
    line(5)  # 左のカードを押すと次の箱
    card_cam(p)
    wait(0.6)
    put_card(p, h, "カードを置いた")
    landed(p, h)
    wait(0.8)
    line(6)  # 線の上の札
    t1 = tag(p, "変成のオーブ")
    if box(t1)[1] < 260:  # 札が上の帯の裏に隠れたら、木を少し下へ戻す
        drag_up(p, h, box(t1)[1] - 330, 300)
    cam(grow(box(t1), 264, 164, 204), TREE_X)
    hl(lambda: grow(box(t1), 4, 4, 4))  # 札の実寸 (左の絵から「狙い無し」まで)
    point(h, t1, "手の札", 3.0)
    off()
    line(7)  # それが打った手の札
    wait(1.5)
    line(8)  # 王者 (狙い無し)
    put_hand(p, h, "王者のオーブ", 2)
    line(9)  # 外れが 2 つ
    point(h, p.get_by_text("外れ MOD", exact=True).filter(visible=True).last, "外れ 2 つ", 1.6)
    off()
    line(10)  # 消去
    put_hand(p, h, "消去のオーブ", 3)
    line(11)  # 外れが 1 つ
    point(h, p.get_by_text("外れ MOD", exact=True).filter(visible=True).last, "外れ 1 つ", 1.6)
    off()
    line(12)  # カオス。フラクチャーの候補の最大マナに ☑
    cam(None)
    open_hand(p, h, "手の窓 4")
    pick(p, h, shelf(p, "カオスオーブ"), "カオスを持った")
    wait(1.2)
    frac = dlg(p).locator("input[type=checkbox]").filter(visible=True).first
    def fr() -> list[int]:  # 見出し (候補) から行まで
        return grow(box(frac.locator("xpath=ancestor::label[1]")), 8, 30, 6)
    cam(grow(fr(), 0, 60, 120))
    hl(fr)
    press(p, h, frac, 800, 0.05)
    off()
    mark("マナに ☑")
    wait(1.2)
    card_cam(p)
    wait(0.5)
    put_card(p, h, "カオスを置いた")
    line(13)  # 当たりの箱 (中身に最大マナ)
    cam(None)
    hit = p.get_by_text("最大マナ +125", exact=True).filter(visible=True).first
    follow(p, h, hit, 380, 560)
    hn = hit.locator("xpath=ancestor::*[contains(@class,'vue-flow__node')][1]")
    cam(grow(box(hn), 260, 140, 120), TREE_X)
    hl(lambda: box(hn))
    point(h, hit, "マナの箱", 1.5)
    off()
    line(14)  # 外れたら戻って打ち直す
    wait(6.5)
    line(15)  # 高貴にお告げ
    cam(None)
    follow(p, h, plus(p))
    open_hand(p, h, "手の窓 5")
    pick(p, h, shelf(p, "高貴なオーブ"), "高貴を持った")
    wait(0.5)
    line(16)  # 偉大なる高貴なお告げ (狙い無しのまま)
    pick(p, h, dlg(p).get_by_text("偉大なる高貴", exact=False).first, "お告げを押した")
    wait(1.0)
    cr = grow(box(dlg(p).locator("[data-tree-hand-card]").first), 10, 10, 10)
    cam(cr)  # 空きの 4 行でカードが縦に伸びる (枠は付けない)
    wait(1.4)
    cam(nrect(p))
    hl(lambda: nrect(p))
    point(h, nothing(p), "狙い無し 5", 1.2)
    off()
    cam(cr)
    wait(0.4)
    put_card(p, h, "お告げを置いた")
    line(17)  # 札が 2 行
    cam(None)
    t3 = tag(p, "偉大なる高貴")
    follow(p, h, t3, 380, 600)
    cam(grow(box(t3), 264, 164, 204), TREE_X)
    hl(lambda: grow(box(t3), 4, 4, 4))
    point(h, t3, "2 行の札", 1.0)
    off()
    line(18)  # 同じ手の札にまとめて
    wait(2.6)
    line(19)  # 持つ、☑ を選ぶ、カードを押す (組み上がった木を幹に寄ったまま流す)
    cam(None)
    show_tree(p, h)
    line(20)  # 次の箱
    plus4 = plus(p)
    follow(p, h, plus4, 420, 560)
    cam(grow(node(p), 260, 140, 120), TREE_X)
    hl(lambda: grow(box(plus4), 4, 4, 4))
    point(h, plus4, "次の箱", 0.8)
    off()
    line(21)
    wait(2.5)
    mark("終わり")
    return {"url": p.url}
