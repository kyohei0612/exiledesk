"""シミュの使い方の回 章 1「ツリーまでの道」の操作 (record_sim.py の sim_ch1).

白紙 (ベース選び) から、1 ベース → 2 完成の MOD をマウスで。木は開かず、保存・共有も押さない。
台詞の行ごとに止めて見せられるよう、区切りに mark を打ち、間を置く。
寄る・印の所は撮った時の位置を boxes に入れて返す (footage.py の CONTENT に写す)。
"""

from __future__ import annotations

from typing import Any

from playwright.sync_api import Locator, Page
from record_app import Hand, mark, wait


def btn(p: Page, text: str) -> Locator:
    return p.locator("button").filter(has_text=text).filter(visible=True).first


def base_card(p: Page, name: str) -> Locator:
    """ベースの一覧のカード (上の帯の「1 ベース <名前>」は外す、11-25 シミュ部長の調べ)."""
    loc = p.locator("button").filter(has_text=name).filter(has_not_text="ベース")
    return loc.filter(visible=True).first


def box(loc: Locator) -> list[int]:
    b: Any = loc.bounding_box()
    return [round(b["x"]), round(b["y"]), round(b["x"] + b["width"]), round(b["y"] + b["height"])]


def scroll_to(p: Page, y: float) -> None:
    """ページをなめらかに送る (飛ばない)."""
    p.evaluate("y => scrollTo({top: y, behavior: 'smooth'})", y)
    wait(1.0)


def bring(p: Page, loc: Locator, top: float) -> None:
    """その物が画面の上から top の高さに来るよう送る."""
    b: Any = loc.bounding_box()
    scroll_to(p, p.evaluate("scrollY") + b["y"] - top)


def card_box(p: Page) -> list[int]:
    """右の完成形のカード全体."""
    lab = p.get_by_text("完成形の MOD", exact=True).filter(visible=True).first
    return box(lab.locator("xpath=ancestor::*[.//*[contains(., 'アイテムレベル')]][1]"))


def press(p: Page, h: Hand, loc: Locator, ms: int = 800, after: float = 0.4) -> None:
    h.click(loc, ms, after, scroll=False)


def attach(p: Page, h: Hand, tier_text: str, how: str) -> None:
    """ティアの段の「付ける」から how (ふつう / ✦ フラクチャー / 冒涜) を選ぶ."""
    row = p.get_by_text(tier_text, exact=True).filter(visible=True).first
    tb = row.locator("xpath=ancestor::*[.//button[contains(., '付ける')]][1]")
    press(p, h, tb.locator("button").filter(has_text="付ける").first, 800, 0.6)
    mark(f"付け方の窓: {tier_text}")
    wait(1.5)
    press(p, h, p.get_by_text(how, exact=True).filter(visible=True).last, 700, 0.6)
    mark(f"付けた: {tier_text} {how}")


def c_ch1(p: Page, h: Hand) -> dict[str, Any]:
    boxes: dict[str, list[int]] = {}
    # 1〜3: 上の 4 つの段・灰色の 2〜4・ベースの画面
    mark("開いた")
    boxes["steps"] = box(btn(p, "1 ベース"))[:2] + box(btn(p, "4 結果"))[2:]
    wait(3.0)
    h.glide_to(btn(p, "2 完成の MOD"), 900)
    mark("灰色の段")
    wait(3.0)
    h.glide(700, 600, 700)
    mark("ベースの画面")
    wait(2.5)
    # 4: 宝飾品・その他の指輪 → 一覧の金の指輪 (押す前で止める)
    ring = btn(p, "指輪")
    bring(p, ring, 330)
    mark("指輪の所")
    wait(1.0)
    press(p, h, ring, 800, 0.8)
    vit = base_card(p, "金の指輪")
    bring(p, vit, 640)
    mark("一覧")
    h.glide_to(vit, 800)
    mark("金の指輪に指す")
    wait(2.0)
    # 5: 上に戻ってアイテムレベルの「適正」
    scroll_to(p, 0)
    fit = btn(p, "適正")
    lv = p.get_by_text("アイテムレベル", exact=False).filter(visible=True).first
    boxes["ilvl"] = box(lv)[:2] + [box(fit)[2] + 130, box(fit)[3]]
    h.glide_to(fit, 800)
    mark("適正")
    wait(3.0)
    # 6: 戻って金の指輪を押す → 2 完成の MOD へ (右のカードにアイテムレベル)
    bring(p, vit, 640)
    press(p, h, vit, 800, 1.0)
    p.wait_for_url("**page=sim-mods**", timeout=15000)
    scroll_to(p, 0)
    mark("完成の MOD の画面")
    card = p.locator("text=アイテムレベル:").filter(visible=True).first
    h.glide_to(card, 900)
    boxes["card_top"] = box(card)
    wait(3.0)
    # 7: 2 完成の MOD の画面 (段の 2)
    h.glide_to(btn(p, "2 完成の MOD"), 800)
    boxes["steps2"] = box(btn(p, "1 ベース"))[:2] + box(btn(p, "4 結果"))[2:]
    mark("段の 2")
    wait(3.0)
    # 8: 左の列の最大ライフの行を押す → ティアの段 (もっと見るで T4 まで)
    life = btn(p, "最大ライフ (100-119)")
    boxes["left_list"] = box(btn(p, "最大マナ (165-179)"))[:2] + [666, 1060]
    press(p, h, life, 900, 0.8)
    mark("ライフの段が開いた")
    wait(1.5)
    press(p, h, p.get_by_text("もっと見る", exact=False).filter(visible=True).first, 700, 0.8)
    mark("ライフの段 T4 まで")
    wait(1.0)
    # 9: T4 の付ける → ふつう
    t4 = p.get_by_text("最大ライフ (60-69)", exact=True).first
    boxes["life_tiers"] = box(life)[:2] + [666, box(t4)[3] + 4]
    attach(p, h, "最大ライフ (60-69)", "ふつう")
    wait(1.0)
    # 10〜11: 右のカードの「P4 以上 最大ライフ」
    boxes["card"] = card_box(p)
    h.glide_to(p.get_by_text("P4 以上", exact=False).filter(visible=True).first, 900)
    mark("カードにライフ")
    wait(4.0)
    # 12: 最大マナ T3 → フラクチャー (行の並びが変わるので押す前に探し直す)
    mana = btn(p, "最大マナ (165-179)")
    press(p, h, mana, 900, 0.8)
    mark("マナの段が開いた")
    wait(1.0)
    t3 = p.get_by_text("最大マナ (125-149)", exact=True).first
    boxes["mana_tiers"] = box(mana)[:2] + [666, box(t3)[3] + 4]
    attach(p, h, "最大マナ (125-149)", "✦ フラクチャー")
    wait(1.5)
    # 13: エッセンスのタブ → 最大マナが(4-6)%増加する → ふつう
    tabs = btn(p, "エッセンス")
    boxes["tabs"] = box(btn(p, "一般"))[:2] + box(tabs)[2:]
    press(p, h, tabs, 900, 1.2)
    mark("エッセンスのタブ")
    wait(1.5)
    ess = btn(p, "最大マナが(4-6)%増加する")
    boxes["ess_row"] = box(ess)
    press(p, h, ess, 800, 0.8)
    attach(p, h, "最大マナが(4-6)%増加する", "ふつう")
    wait(1.0)
    # 14: 一般のタブに戻り、右の列のキャストスピード T3 → 冒涜
    press(p, h, btn(p, "一般"), 900, 1.2)
    cs = btn(p, "キャストスピードが(22-24)%増加する")
    bring(p, cs, 380)
    mark("キャストスピードの行")
    press(p, h, cs, 900, 0.8)
    boxes["cs_tiers"] = box(cs)[:2] + [1294, box(cs)[3] + 150]
    attach(p, h, "キャストスピードが(16-18)%増加する", "冒涜")
    wait(1.0)
    # 15: 上に戻り、右のカードに 4 つ並んだ所
    scroll_to(p, 0)
    h.glide_to(p.get_by_text("S3 以上", exact=False).filter(visible=True).first, 900)
    boxes["card_full"] = card_box(p)
    mark("カードに 4 つ")
    wait(4.0)
    # 16〜17: 「決めた (ツリーへ)」に指す (押さない。章 2 はここから)
    go = btn(p, "決めた")
    boxes["go"] = box(go)
    h.glide_to(go, 900)
    mark("決めたに指す")
    wait(4.0)
    ilvl = p.evaluate("(document.body.innerText.match(/アイテムレベル: *(\\d+)/) || [])[1] || ''")
    return {"ilvl": ilvl, "boxes": boxes}
