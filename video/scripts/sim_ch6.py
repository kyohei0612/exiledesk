"""シミュの使い方の回 章 6「骨の発現で完成」の操作 (record_sim.py の sim_ch6).

録る前に章 5 の終わり (13 段目、最大マナ 4% の箱) まで作り (録らない、to_thirteen)、
13 段目の＋ → 保存された鎖骨 + アビスの反響のお告げ (☑ キャストスピード) → 当たりの箱を
「完成にする」→ 横に出た外れの箱に 消去 + 光のお告げ (↩ 13 段目へ) → 「最終チェック」が出る
(オーナーの木の 13〜14 段目)。寄り・赤い枠・カーソルは章 5 と同じ (箱・説明の外わきから指す)。
"""

from __future__ import annotations

from typing import Any

from playwright.sync_api import Locator, Page
from record_app import Hand, mark, wait
from sim_ch1 import btn, press
from sim_ch4 import _quiet, aim_box, nbox, point_beside, point_right, point_under
from sim_ch5 import ESS, omen, to_eleven
from sim_tree_cam import (
    FOCUS,
    TREE_X,
    box,
    cam,
    card_cam,
    dlg,
    follow,
    grow,
    hl,
    line,
    node,
    off,
    open_hand,
    pick,
    plus,
    put_card,
    shelf,
)

__all__ = ["c_ch6", "to_thirteen"]

BONE = "保存された鎖骨"
CAST = "キャストスピード"


def to_thirteen(p: Page) -> None:
    """白紙から章 5 の終わり (13 段目の最大マナ 4% の箱) まで、録らずに組む."""
    to_eleven(p)
    _quiet(p, "高貴なオーブ", omen="右側の高貴なお告げ")
    _quiet(p, ESS, omen="右側の結晶化のお告げ")
    FOCUS[:] = ["最大マナが4%"]


def show_box(p: Page, h: Hand, n: Locator, row: str, name: str, sec: float) -> None:
    """木の箱 n に寄って枠を出し、row の行を箱の左の外わきから指す."""
    follow(p, h, n, 380, 560)
    cam(grow(box(n), 260, 140, 120), TREE_X)
    hl(lambda: box(n))
    point_beside(h, n.get_by_text(row, exact=False).first, n, name, sec)
    off()


def panel(p: Page, head: str) -> Locator:
    """窓の左の説明の欄 (head の見出しから「結果の箱」まで)."""
    return dlg(p).get_by_text(head, exact=False).first.locator(
        "xpath=ancestor::*[contains(., '結果の箱')][1]"
    )


def show_panel(p: Page, h: Hand, pn: Locator, name: str, sec: float) -> None:
    def r() -> list[int]:
        return grow(box(pn), 6, 6, 6)
    cam(grow(r(), 40, 80, 120))
    hl(r)
    point_under(h, pn, name, sec)
    off()


def c_ch6(p: Page, h: Hand) -> dict[str, Any]:
    cam(None)
    mark("開いた")
    wait(0.5)
    line(0)  # 13 段目から。最後は骨の発現
    follow(p, h, plus(p))
    cam(grow(node(p), 260, 140, 120), TREE_X)
    hl(lambda: node(p))
    wait(2.5)
    off()
    line(1)  # 鎖骨を持って、アビスの反響のお告げ
    open_hand(p, h, "手の窓 13")
    pick(p, h, shelf(p, BONE), "鎖骨を持った")
    omen(p, h, "アビスの反響のお告げ", "反響を押した")
    line(2)  # 章 4 と何が違う
    wait(1.5)
    line(3)  # 章 4 は未発現、今度は発現
    show_panel(p, h, panel(p, "狙う MOD"), "発現の説明", 3.0)
    line(4)  # 魂の井戸で 3 つから 1 つ
    wait(3.5)
    line(5)  # 反響は何をする
    wait(1.5)
    line(6)  # 候補を 1 回だけ引き直せる
    # 窓の左の見出しにも同じ字があるので、棚の札 (後ろ) を取る
    o = dlg(p).get_by_text("アビスの反響のお告げ", exact=False).filter(visible=True).last
    def orc() -> list[int]:
        return grow(box(o), 34, 70, 30)
    cam(grow(orc(), 260, 60, 140))
    hl(orc)
    ob: Any = o.bounding_box()
    h.glide(ob["x"] - 60, ob["y"] - 50, 600)  # お告げの左上の外から
    mark("反響を指す")
    wait(4.0)
    off()
    line(7)  # ☑ キャストスピード、カードを押す
    cast = aim_box(p, CAST)
    def cr() -> list[int]:
        return grow(box(cast.locator("xpath=ancestor::label[1]")), 8, 6, 6)
    cam(grow(cr(), 0, 60, 120))
    hl(cr)
    press(p, h, cast, 800, 0.05)
    lb: Any = cast.locator("xpath=ancestor::label[1]").bounding_box()
    h.glide(lb["x"] - 64, lb["y"] - 6, 400)  # 押したら ☑ の左上の外へ
    off()
    mark("キャストスピードに ☑")
    wait(0.8)
    card_cam(p)
    wait(0.4)
    put_card(p, h, "骨を置いた")
    line(8)  # キャストスピードが付いた箱
    hit = nbox(p, CAST)
    show_box(p, h, hit, CAST, "当たりの箱", 1.5)
    line(9)  # 4 つそろった。箱を押して「完成にする」
    wait(1.5)
    head = hit.get_by_text("金の指輪", exact=False).first
    press(p, h, head, 800, 0.2)
    hb: Any = hit.bounding_box()
    h.glide(hb["x"] - 40, hb["y"] + hb["height"] / 2, 400)  # 押したら箱の左の外へ
    done = btn(p, "完成にする")
    def dr() -> list[int]:
        return grow(box(done), 6, 6, 6)
    cam(grow(dr(), 220, 120, 120), TREE_X)
    hl(dr)
    db: Any = done.bounding_box()  # 押すと消えるので先に測る
    press(p, h, done, 800, 0.05)
    off()  # ボタンは押すと消えるので、枠もすぐ消す
    h.glide(db["x"] - 50, db["y"] + db["height"] + 30, 400)  # 押したらボタンの左下の外へ
    mark("完成にした")
    cam(None)
    wait(1.2)
    line(10)  # 横に外れの箱
    miss = nbox(p, "最大マナが4%", "外れ MOD")
    show_box(p, h, miss, "外れ MOD", "外れの箱", 1.5)
    line(11)  # キャストスピードでない MOD、S に外れ
    wait(4.0)
    line(12)  # 消去 + 光のお告げ
    FOCUS[:] = ["最大マナが4%", "外れ MOD"]
    open_hand(p, h, "手の窓 14")
    pick(p, h, shelf(p, "消去のオーブ"), "消去を持った")
    omen(p, h, "光のお告げ", "光を押した")
    line(13)  # 最大ライフも消える?
    wait(1.5)
    line(14)  # 光 = 冒涜の MOD だけ
    card_cam(p)
    wait(4.0)
    off()
    line(15)  # 結果は 1 通り
    res = dlg(p).get_by_text("結果の箱", exact=False).filter(visible=True).first
    def rr() -> list[int]:
        return grow(box(res), 8, 6, 6)
    cam(grow(rr(), 40, 120, 120))
    hl(rr)
    point_under(h, res, "結果は 1 通り", 1.5)
    off()
    line(16)  # 13 段目と同じ中身、打ち直す
    put_card(p, h, "消去を置いた")
    back = p.get_by_text("13 段目へ", exact=False).filter(visible=True).last
    follow(p, h, back, 380, 560)
    mb, kb = box(miss), box(back)
    zone = [min(mb[0], kb[0]), mb[1], max(mb[2], kb[2]), kb[3]]
    cam(grow(zone, 240, 120, 120), TREE_X)  # 外れの箱から戻りの札までに寄る (全体のままだと小さい)
    wait(3.0)
    line(17)  # 13 段目へ戻る矢印
    def br() -> list[int]:
        return grow(box(back), 6, 6, 6)
    hl(br)
    point_right(h, back, "13 段目へ", 1.5)
    off()
    line(18)  # 未設定が無くなり、最終チェック
    cam(None)
    chk = btn(p, "最終チェック")
    def kr() -> list[int]:
        return grow(box(chk), 6, 6, 6)
    cam(grow(kr(), 200, 60, 200))
    hl(kr)
    point_under(h, chk, "最終チェック", 3.0)
    off()
    line(19)  # 次の章で回す
    cam(None)
    wait(2.5)
    mark("終わり")
    FOCUS.clear()
    return {"url": p.url}
