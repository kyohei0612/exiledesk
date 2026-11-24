"""シミュの使い方の回 章 2「ボタンを左上から」の操作 (record_sim.py の sim_ch2).

録る前に章 1 の形 (金の指輪・完成の MOD 4 つ) を速く作り (ready_mods、録らない)、
「決めた」→ 始め方の窓で (b) 白から確定フラクチャー → ツリーの画面のボタンを左上から 1 つずつ指す。
押すのは MOD 一覧 (開いて棚の高貴なオーブを押し、閉じる) と白紙の 1 回目
(赤くなるだけ、Esc で戻す) だけ。保存・共有・100 人回す・試走・次へは押さない。
寄る・印の所は boxes で返す (footage.py の CONTENT に写す)。
"""

from __future__ import annotations

from typing import Any

from playwright.sync_api import Locator, Page
from record_app import Hand, mark, pause, wait
from sim_ch1 import base_card, box, btn, press


def _attach(p: Page, tier: str, how: str) -> None:
    row = p.get_by_text(tier, exact=True).filter(visible=True).first
    row.locator("xpath=ancestor::*[.//button[contains(., '付ける')]][1]").locator("button").filter(
        has_text="付ける"
    ).first.click()
    p.wait_for_timeout(600)
    p.get_by_text(how, exact=True).filter(visible=True).last.click()
    p.wait_for_timeout(800)


def ready_mods(p: Page) -> None:
    """白紙から章 1 の形まで (録らない)."""
    btn(p, "指輪").click()
    p.wait_for_timeout(1000)
    base_card(p, "金の指輪").click()  # 上の帯の「1 ベース 金の指輪」ではなく一覧のカード
    p.wait_for_url("**page=sim-mods**", timeout=15000)
    p.wait_for_timeout(1500)
    btn(p, "最大ライフ (100-119)").click()
    p.wait_for_timeout(600)
    p.get_by_text("もっと見る", exact=False).filter(visible=True).first.click()
    p.wait_for_timeout(600)
    _attach(p, "最大ライフ (60-69)", "ふつう")
    btn(p, "最大マナ (165-179)").click()
    p.wait_for_timeout(600)
    _attach(p, "最大マナ (125-149)", "✦ フラクチャー")
    btn(p, "エッセンス").click()
    p.wait_for_timeout(1000)
    btn(p, "最大マナが(4-6)%増加する").click()
    p.wait_for_timeout(600)
    _attach(p, "最大マナが(4-6)%増加する", "ふつう")
    btn(p, "一般").click()
    p.wait_for_timeout(1000)
    btn(p, "キャストスピードが(22-24)%増加する").click()
    p.wait_for_timeout(600)
    _attach(p, "キャストスピードが(16-18)%増加する", "冒涜")
    p.evaluate("scrollTo(0, 0)")
    p.wait_for_timeout(1000)


LIFT = 280  # 下の赤い帯・右下の道具はテロップ (y 950〜) に隠れる → その間だけページを上へずらす
LIFT_JS = r"""
y => { const a = document.getElementById('app'); document.body.style.background = '#0c0a08';
  a.style.transition = 'transform .8s ease'; a.style.transform = y ? `translateY(-${y}px)` : ''; }
"""


def lift(p: Page, y: int) -> None:
    p.evaluate(LIFT_JS, y)
    wait(1.0)


def point(h: Hand, loc: Locator, name: str, sec: float, ms: int = 800) -> None:
    h.glide_to(loc, ms)
    mark(name)
    wait(sec)


def tap_at(p: Page, h: Hand, x: float, y: float, ms: int = 800) -> None:
    h.glide(x, y, ms)
    pause(0.3)
    p.mouse.down()
    pause(0.07)
    p.mouse.up()


def c_ch2(p: Page, h: Hand) -> dict[str, Any]:
    boxes: dict[str, list[int]] = {}
    # 1: 「決めた (ツリーへ)」→ どこから始める？
    mark("開いた")
    wait(1.0)
    press(p, h, btn(p, "決めた"), 900, 0.8)
    mark("始め方の窓")
    boxes["dlg"] = box(p.get_by_text("どこから始める", exact=False).filter(visible=True).first)
    wait(2.5)
    # 2: フラクチャーにしたマナ (チェックの付いた行)
    mana = p.get_by_text("T3 以上 プレ 最大マナ (125-179)", exact=False).filter(visible=True).first
    boxes["dlg_mana"] = box(mana)
    point(h, mana, "フラクチャーのマナ", 3.5)
    # 3: (b) 白から確定フラクチャー を押す
    rb = p.get_by_text("(b) 白から確定フラクチャー", exact=False).filter(visible=True).first
    boxes["dlg_b"] = [684, 572, 1256, 770]  # (a)・(b) の 2 枠
    press(p, h, rb, 900, 0.6)
    mark("白から確定フラクチャー")
    wait(4.5)
    # 4: これで始める → ツリーの画面
    press(p, h, btn(p, "これで始める"), 800, 0.3)
    p.wait_for_url("**page=sim-tree**", timeout=15000)
    mark("ツリーの画面")
    wait(1.0)
    h.glide(1000, 700, 900)
    wait(2.5)
    # 5: 上の 4 つの段 (1・2 に指す)
    boxes["steps"] = box(btn(p, "1 ベース"))[:2] + box(btn(p, "4 結果"))[2:]
    point(h, btn(p, "1 ベース"), "段の 1", 1.5)
    point(h, btn(p, "2 完成の MOD"), "段の 2", 3.0, 600)
    # 6〜7: 青い札「割合・費用は目安」に乗せる → 説明
    tag = p.get_by_text("割合・費用は目安", exact=False).filter(visible=True).first
    boxes["tag"] = box(tag)
    point(h, tag, "札に乗せた", 4.0)
    boxes["tag_tip"] = [648, 150, 1058, 330]
    wait(4.0)
    # 8〜10: 100 人回す (灰色)・試走
    run = btn(p, "100 人回す")
    boxes["run"] = box(run)[:2] + box(btn(p, "試走"))[2:]
    point(h, run, "100 人回す", 6.0)
    mark("灰色")
    wait(2.5)
    point(h, btn(p, "試走"), "試走", 6.0)
    # 11: ツリー①
    tab = btn(p, "ツリー①")
    boxes["tab"] = box(tab)
    point(h, tab, "ツリーのタブ", 4.5)
    # 12: 新規・コピー
    boxes["newcopy"] = box(btn(p, "新規"))[:2] + box(btn(p, "コピー"))[2:]
    point(h, btn(p, "新規"), "新規", 3.0)
    point(h, btn(p, "コピー"), "コピー", 3.5, 600)
    # 13〜14: MOD 一覧を開き、棚の高貴なオーブを押す (一覧が「付く確率」に変わる) → 閉じる
    press(p, h, btn(p, "MOD 一覧"), 800, 0.3)
    mark("MOD 一覧")
    wait(3.5)
    boxes["shelf"] = [288, 237, 1534, 288]
    tap_at(p, h, 945, 262, 900)
    mark("棚を押した")
    wait(5.0)
    boxes["modlist"] = [250, 145, 1670, 935]
    mark("棚の後")
    wait(3.5)
    tap_at(p, h, 1611, 198, 900)  # 右上の ×
    wait(0.6)
    if p.get_by_text("何も付いていない状態").filter(visible=True).count():
        p.keyboard.press("Escape")
    wait(1.0)
    # 15: 戻す・矢印・白紙 (1 回目だけ押して赤く)
    undo = btn(p, "戻す")
    boxes["undo"] = box(undo)[:2] + [830, 215]
    point(h, undo, "戻す", 1.8)
    h.glide(726, 200, 500)
    mark("矢印")
    wait(1.8)
    press(p, h, btn(p, "白紙"), 600, 0.2)
    mark("白紙 1 回目")
    wait(3.0)
    p.keyboard.press("Escape")  # 1 回目の赤を戻す (押したままだと最後まで赤い)
    wait(0.5)
    h.glide(1000, 650, 700)
    wait(1.0)
    # 16: スタートの箱・1 段目
    start = p.get_by_text("スタート", exact=True).filter(visible=True).first
    boxes["start"] = [697, 255, 882, 362]
    point(h, start, "スタートの箱", 3.0)
    step1 = p.get_by_text("1 段目", exact=True).filter(visible=True).first
    boxes["step1"] = box(step1)
    point(h, step1, "1 段目", 3.0)
    # 17: 完成形・ティア調整
    goal = p.get_by_text("0 完成形の設定", exact=False).filter(visible=True).first
    boxes["goal"] = [1474, 178, 1868, 517]
    point(h, goal, "完成形", 2.5)
    point(h, btn(p, "ティア調整"), "ティア調整", 3.5, 600)
    # 18: エミュで試す
    emu = btn(p, "エミュで試す")
    boxes["emu"] = box(emu)
    point(h, emu, "エミュで試す", 5.5)
    # 19: 保存・レシピ・シェア
    save = btn(p, "保存")
    boxes["save"] = box(btn(p, "(未保存)"))[:2] + box(btn(p, "シェア"))[2:]
    point(h, save, "保存", 2.5)
    point(h, btn(p, "レシピ"), "レシピ", 2.5, 500)
    point(h, btn(p, "シェア"), "シェア", 2.5, 500)
    # 20: 閉じる (押さない)
    close = btn(p, "閉じる")
    boxes["close"] = box(close)
    point(h, close, "閉じる", 4.5)
    # 21〜22: 下の赤い帯・次へ (押さない)。ページを上へずらしてテロップの上に出す
    h.glide(1000, 600, 600)
    lift(p, LIFT)
    mark("上へずらした")
    band = btn(p, "未設定")
    boxes["band"] = box(band)
    point(h, band, "赤い帯", 3.0, 1000)
    mark("次へ")
    wait(5.0)
    # 23: 右下の見え方の道具
    tools = [
        p.locator(f"button[title^='{t}']").filter(visible=True).first
        for t in ("全体を表示", "縮める", "広げる", "ミニマップ")
    ]
    boxes["view"] = box(tools[0])[:2] + box(tools[-1])[2:]
    for loc, name in zip(tools, ("全体表示", "引く", "寄る", "ミニマップ"), strict=True):
        h.glide_to(loc, 500)
        mark(name)
        wait(1.2)
    # 24〜25: 箱の ＋ (ずらしを戻してから)
    h.glide(1000, 600, 600)
    lift(p, 0)
    mark("戻した")
    plus = p.locator("button[title^='次に打つ手を足す']").filter(visible=True).first
    boxes["plus"] = box(plus)
    point(h, plus, "＋", 6.0, 1000)
    return {"boxes": boxes, "url": p.url}
