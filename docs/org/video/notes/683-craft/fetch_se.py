"""効果音 (効果音ラボ) を video/assets/se/ に取る。mp3 は git に入れない (公開リポで再配布になるため)。

効果音ラボ https://soundeffect-lab.info/ : 商用・YouTube 可、クレジット不要、再配布禁止 (2026-12-08 に規約を確認)。
使い方: video/.venv/Scripts/python.exe -I fetch_se.py   (有る物は取らない)
"""

from __future__ import annotations

import time
import urllib.request
from pathlib import Path

DEST = Path(__file__).resolve().parents[5] / "video" / "assets" / "se"
BASE = "https://soundeffect-lab.info"
# 置く名前: (効果音ラボのパス, 題)。見出しの種類ごとの組は sfx.py の GROUPS
SE = {
    # 前の動画からの 6 つ (12-08 に git の管理から外した。中身は同じ物と確かめ済み)
    "pop_1": ("/sound/button/mp3/decision34.mp3", "決定ボタンを押す34 (ポン)"),
    "pop_2": ("/sound/button/mp3/decision22.mp3", "決定ボタンを押す22 (ピコッ)"),
    "slide_1": ("/sound/button/mp3/data-display2.mp3", "データ表示2 (ウインドウが開く)"),
    "complete_1": ("/sound/button/mp3/success1.mp3", "成功音"),
    "miss_1": ("/sound/button/mp3/cancel3.mp3", "キャンセル3 (ピュッ)"),
    "tick_1": ("/sound/button/mp3/beep1.mp3", "ビープ音1"),
    "lab_metal_logo1": ("/sound/anime/mp3/metal-logo1.mp3", "金属タイトル表示1 (ガキーン)"),
    "lab_metal_logo3": ("/sound/anime/mp3/metal-logo3.mp3", "金属タイトル表示3"),
    "lab_solemnity1": ("/sound/anime/mp3/solemnity1.mp3", "荘厳な雰囲気 (ドラを弱く)"),
    "lab_doon1": ("/sound/anime/mp3/doon1.mp3", "ドーン (和太鼓とブラス)"),
    "lab_temple_bell1": ("/sound/anime/mp3/temple-bell1.mp3", "お寺の鐘 (ゴーン)"),
    "lab_iron_door_open1": ("/sound/various/mp3/iron-door-open1.mp3", "鉄の扉を開ける"),
    "lab_gate_open1": ("/sound/various/mp3/gate-open1.mp3", "門を開ける (ギギギ)"),
    "lab_sword_drawn1": ("/sound/battle/mp3/sword-drawn1.mp3", "剣を抜く"),
    "lab_katana_hold1": ("/sound/battle/mp3/katana-hold1.mp3", "刀を構える (チャキッ)"),
    "lab_shine3": ("/sound/anime/mp3/shine3.mp3", "きらきら輝く3 (鉄琴)"),
    "lab_magic_circle1": ("/sound/battle/mp3/magic-circle1.mp3", "魔法陣を展開"),
    "lab_page1": ("/sound/various/mp3/page1.mp3", "ページをめくる1"),
    "lab_magic_charge1": ("/sound/battle/mp3/magic-charge1.mp3", "パワーチャージ"),
    "lab_aura1": ("/sound/battle/mp3/aura1.mp3", "オーラ1"),
    "lab_peta1": ("/sound/anime/mp3/peta1.mp3", "ペタッ (スタンプ)"),
    "lab_desk_hit1": ("/sound/various/mp3/desk-hit1.mp3", "机をドンと叩く"),
    "lab_treasure_chest1": ("/sound/anime/mp3/treasure-chest1.mp3", "宝箱を開ける"),
    "lab_item_get2": ("/sound/anime/mp3/item-get2.mp3", "アイテムを入手2 (お宝)"),
    "lab_rock_break1": ("/sound/battle/mp3/rock-break1.mp3", "岩が真っ二つに割れる"),
    "lab_glass_break2": ("/sound/various/mp3/glass-break2.mp3", "ガラスが割れる2"),
    "lab_stone_break1": ("/sound/various/mp3/stone-break1.mp3", "石が砕ける"),
    "lab_kira2": ("/sound/anime/mp3/kira2.mp3", "キラッ2"),
    "lab_statusup1": ("/sound/battle/mp3/magic-statusup1.mp3", "ステータス上昇魔法1"),
}


def main() -> None:
    DEST.mkdir(parents=True, exist_ok=True)
    for name, (path, _) in SE.items():
        out = DEST / f"se_{name}.mp3"
        if out.exists():
            continue
        req = urllib.request.Request(BASE + path, headers={"User-Agent": "Mozilla/5.0", "Referer": BASE + path.split("mp3/")[0]})
        with urllib.request.urlopen(req, timeout=60) as r:
            out.write_bytes(r.read())
        time.sleep(0.5)


if __name__ == "__main__":
    main()
