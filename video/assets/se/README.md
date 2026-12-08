# SE (効果音)

出どころ: 効果音ラボ https://soundeffect-lab.info/ (2026-09-27 取得)
- 商用利用 (YouTube 収益化) 可、クレジット表記不要、再配布禁止 (このフォルダを配布しない)

| ファイル | 元の名前 | 使い所 |
|---|---|---|
| se_pop_1.mp3 | 決定ボタンを押す34 (ポン、柔らかい) | 小道具のポップイン |
| se_pop_2.mp3 | 決定ボタンを押す22 (ピコッ) | 予備 |
| se_slide_1.mp3 | データ表示2 (ウインドウが開く) | パネルのスライドイン (画面切替) |
| se_complete_1.mp3 | 成功音 | 完成工程 (バーン) |
| se_miss_1.mp3 | キャンセル3 (ピュッ) | 失敗した手 (applied=false) |

冒頭 (se_start) と驚き (se_shock) は youtube-pipeline/assets/se を流用。
探す順: `POE2Tube/assets/se/se_<kind>_1.mp3` → `youtube-pipeline/assets/se/se_<kind>_1.mp3`。
- se_tick_1.mp3: 効果音ラボ「ビープ音1」(button/beep1.mp3、2026-09-28 取得)。ショートのクイズのカウントダウン

## 見出しの SE (効果音ラボ、2026-12-08 取得・規約確認)

効果音ラボ https://soundeffect-lab.info/ : 商用・YouTube 収益化可、クレジット表記不要 (任意)、**再配布禁止**。
このリポは公開なので mp3 は git に入れない (video/.gitignore の `assets/se/se_lab_*.mp3`)。取り直しは `docs/org/video/notes/683-craft/fetch_se.py`。
使い方は sfx.py の GROUPS (見出しの種類ごとの組を回す)。

| ファイル | 効果音ラボの題 | 元のパス | 見出しの種類 |
|---|---|---|---|
| se_lab_metal_logo1.mp3 | 金属タイトル表示1 (ガキーン) | /sound/anime/mp3/metal-logo1.mp3 | title |
| se_lab_metal_logo3.mp3 | 金属タイトル表示3 | /sound/anime/mp3/metal-logo3.mp3 | title |
| se_lab_solemnity1.mp3 | 荘厳な雰囲気 (ドラを弱く) | /sound/anime/mp3/solemnity1.mp3 | title |
| se_lab_doon1.mp3 | ドーン (和太鼓とブラス) | /sound/anime/mp3/doon1.mp3 | chapter |
| se_lab_temple_bell1.mp3 | お寺の鐘 (ゴーン) | /sound/anime/mp3/temple-bell1.mp3 | chapter |
| se_lab_iron_door_open1.mp3 | 鉄の扉を開ける | /sound/various/mp3/iron-door-open1.mp3 | chapter |
| se_lab_gate_open1.mp3 | 門を開ける (ギギギ) | /sound/various/mp3/gate-open1.mp3 | chapter |
| se_lab_sword_drawn1.mp3 | 剣を抜く | /sound/battle/mp3/sword-drawn1.mp3 | head |
| se_lab_katana_hold1.mp3 | 刀を構える (チャキッ) | /sound/battle/mp3/katana-hold1.mp3 | head |
| se_lab_shine3.mp3 | きらきら輝く3 (鉄琴) | /sound/anime/mp3/shine3.mp3 | plaque |
| se_lab_magic_circle1.mp3 | 魔法陣を展開 | /sound/battle/mp3/magic-circle1.mp3 | head |
| se_lab_page1.mp3 | ページをめくる1 | /sound/various/mp3/page1.mp3 | plaque |
| se_lab_magic_charge1.mp3 | パワーチャージ | /sound/battle/mp3/magic-charge1.mp3 | plaque |
| se_lab_aura1.mp3 | オーラ1 | /sound/battle/mp3/aura1.mp3 | plaque |
| se_lab_peta1.mp3 | ペタッ (スタンプ) | /sound/anime/mp3/peta1.mp3 | stamp |
| se_lab_desk_hit1.mp3 | 机をドンと叩く | /sound/various/mp3/desk-hit1.mp3 | stamp |
| se_lab_treasure_chest1.mp3 | 宝箱を開ける | /sound/anime/mp3/treasure-chest1.mp3 | treasure |
| se_lab_item_get2.mp3 | アイテムを入手2 (お宝) | /sound/anime/mp3/item-get2.mp3 | treasure |
| se_lab_rock_break1.mp3 | 岩が真っ二つに割れる | /sound/battle/mp3/rock-break1.mp3 | miss |
| se_lab_glass_break2.mp3 | ガラスが割れる2 | /sound/various/mp3/glass-break2.mp3 | miss |
| se_lab_stone_break1.mp3 | 石が砕ける | /sound/various/mp3/stone-break1.mp3 | miss |
| se_lab_kira2.mp3 | キラッ2 | /sound/anime/mp3/kira2.mp3 | complete |
| se_lab_statusup1.mp3 | ステータス上昇魔法1 | /sound/battle/mp3/magic-statusup1.mp3 | complete |

12-08 から上の 6 つも git の管理から外した (手元には残す。公開リポで再配布になるため、オーナー 12-08)。取り直しは `docs/org/video/notes/683-craft/fetch_se.py`。
