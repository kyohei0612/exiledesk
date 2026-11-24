"""シミュの使い方の回 章 5「お告げで枠を選ぶ」の操作 (record_sim.py の sim_ch5).

録る前に章 4 の終わり (11 段目、最大ライフが付いた箱) まで作り (録らない、to_eleven)、
11 段目の＋ → 高貴 + 右側の高貴なお告げ (狙い無し) → 精神のパーフェクトエッセンス
+ 右側の結晶化のお告げ (オーナーの木の 11〜13 段目)。
寄りと赤い枠は章 4 と同じ。カーソルは箱・説明の外わきから指し、字や箱の上に残さない (11-25)。
"""

from __future__ import annotations

from typing import Any

from playwright.sync_api import Page
from record_app import Hand, mark, wait
from sim_ch1 import press
from sim_ch4 import _quiet, nbox, point_beside, point_right, point_under, to_six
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

__all__ = ["c_ch5", "to_eleven"]

ESS = "精神のパーフェクトエッセンス"


def to_eleven(p: Page) -> None:
    """白紙から章 4 の終わり (11 段目の最大ライフの箱) まで、録らずに組む."""
    to_six(p)
    _quiet(p, "保存された鎖骨")
    _quiet(p, "フラクチャーオーブ")
    _quiet(p, "消去のオーブ")  # 開発版は下の箱へ同じ手が写る (S-190d) ので 1 回で 2 回分
    FOCUS[:] = ["ʘ", "+125フラクチャー", "!外れ MOD"]
    _quiet(p, "カオスオーブ", aim="最大ライフ")
    FOCUS[:] = ["最大ライフ +"]


def omen(p: Page, h: Hand, name: str, label: str) -> None:
    """持った物の下の「掛けられるお告げ」から name を押す (寄って、枠を出して、押したら消す)."""
    o = dlg(p).get_by_text(name, exact=False).filter(visible=True).first
    def f() -> list[int]:
        return grow(box(o), 34, 70, 30)
    cam(grow(f(), 260, 60, 140))
    hl(f)
    press(p, h, o, 800, 0.05)
    off()
    mark(label)
    b: Any = o.bounding_box()
    h.glide(b["x"] - 60, b["y"] - 50, 400)  # 押したらお告げの外へ逃がす


def c_ch5(p: Page, h: Hand) -> dict[str, Any]:
    cam(None)
    mark("開いた")
    wait(0.5)
    line(0)  # 11 段目から。高貴に右側の高貴なお告げ
    follow(p, h, plus(p))
    cam(grow(node(p), 260, 140, 120), TREE_X)
    hl(lambda: node(p))
    wait(2.5)
    off()
    open_hand(p, h, "手の窓 11")
    pick(p, h, shelf(p, "高貴なオーブ"), "高貴を持った")
    line(1)  # 右側って
    wait(1.5)
    line(2)  # 右側 = サフィックス。お告げでカードに「サフィックスの空き」が出る
    omen(p, h, "右側の高貴なお告げ", "右側の高貴を押した")
    card_cam(p)
    wait(3.5)
    off()
    line(3)  # 狙い無しのまま、カードを押す
    wait(1.5)
    put_card(p, h, "高貴を置いた")
    line(4)  # S に外れ
    hn = nbox(p, "最大ライフ +", "外れ MOD")
    hx = hn.get_by_text("外れ MOD", exact=False).first
    follow(p, h, hn, 380, 560)
    cam(grow(box(hn), 260, 140, 120), TREE_X)
    hl(lambda: box(hn))
    point_beside(h, hx, hn, "外れのサフィックス", 1.5)
    off()
    line(5)  # 次の手で消すための MOD
    wait(3.0)
    line(6)  # 精神のパーフェクトエッセンス
    cam(None)
    open_hand(p, h, "手の窓 12")
    pick(p, h, shelf(p, ESS), "エッセンスを持った")
    wait(0.8)
    line(7)  # 1 つ消して決まった MOD を足す、選べない
    # 窓の欄: 付ける狙い (最大マナ %) と「全部消えてよい」(消える MOD は選べない)
    panel = dlg(p).get_by_text("付ける狙い", exact=False).first.locator(
        "xpath=ancestor::*[contains(., '結果の箱')][1]"
    )
    def dr() -> list[int]:
        return grow(box(panel), 6, 6, 6)
    cam(grow(dr(), 40, 80, 120))
    hl(dr)
    point_under(h, panel, "エッセンスの説明", 4.0)
    off()
    line(8)  # ライフが消えるかも
    wait(2.0)
    line(9)  # 右側の結晶化
    omen(p, h, "右側の結晶化のお告げ", "右側の結晶化を押した")
    wait(1.5)
    line(10)  # サフィックスは外れだけ
    card_cam(p)
    wait(3.0)
    put_card(p, h, "エッセンスを置いた")
    line(11)  # 最大マナ 4%
    en = nbox(p, "最大ライフ +", "最大マナが4%")
    ex = en.get_by_text("最大マナが4%", exact=False).first
    follow(p, h, en, 380, 560)
    cam(grow(box(en), 260, 140, 120), TREE_X)
    hl(lambda: box(en))
    point_beside(h, ex, en, "エッセンスの MOD", 1.5)
    off()
    line(12)  # 精神のエッセンスの MOD
    wait(3.0)
    line(13)  # エッセンスの MOD は 1 つまで
    wait(4.0)
    line(14)  # 当たりと外れが無い
    wait(1.5)
    line(15)  # 結果は 1 通り、次の箱も 1 つ
    wait(3.5)
    line(16)  # 次は何を打つ
    nx = plus(p)
    follow(p, h, nx, 420, 560)
    cam(grow(node(p), 260, 140, 120), TREE_X)
    hl(lambda: grow(box(nx), 4, 4, 4))
    point_right(h, nx, "次の箱", 0.8)
    off()
    line(17)
    wait(2.5)
    mark("終わり")
    FOCUS.clear()
    return {"url": p.url}
