# MOD の特殊な出どころの絵と色 (12-01、スイッチ modSource、U-12p 案)

オーナー 12-01「ウチアイコンなくてさみしいよね。各アイコン用意してくれ特殊MOD、鎖骨、変質、創生の樹等…高解像度処理を入れてあげてから」「エッセンスの彩度あげて…3パターン」「創生の樹ＭＯＤ…紫あたり」「ここもね色合い合わせてMODカードと」「タイトルのところ全体的に大きく」「DBとか参考に」。

## 1. 札・見出しの種類 × 出る画面

出どころの札・見出しは全部 MOD の表の土台 `for-share/mod-list/ModTable.vue` の 2 か所 (目次の札 `[data-mod-toc]` と節の見出し `<h3>`) で描く。種類の名前は `services/craft-stage/mod-list.ts` の GROUP_JA (エンジンの節 ModGroup)。

| 種類 (ModGroup) | 札の字 | エミュの MOD 一覧 (StageModList) | シミュの完成形 (TreeGoalPage の slot) | MOD 一覧の窓 (ModListWin、シミュ・デイリー) | デイリーの MOD 一覧 |
|---|---|---|---|---|---|
| normal | 一般 | ○ | ○ | ○ | ○ |
| desecrated | 冒涜専用 | ○ (指輪など) | ○ | ○ | ○ |
| otherworldly | 異界 (変質した鎖骨) | ○ | ○ | ○ | ○ |
| special | 創生の樹など (カレンシーでは付かない) | ○ | ○ | ○ | ○ |
| essence / perfect_essence | エッセンス (ジュエルはデリリウム) | ○ | ○ | ○ | ○ |
| rune (ルーンごとの節) | スルードの力・ウートレドの星読み・コルの狩り・カトラの陰鬱・ヴォラナの虐殺・メドヴェッドの世話 | ○ (武器・靴・手袋・兜・鎧) | ○ | ○ (ON / OFF の札は前から絵あり) | ○ |

ほかに出どころを示す物 (今回は触らない): アイテムのカードの行の札「エッセンス」「合金」「デリリウム」「ルーン」(StageItemCard の look。色だけ変数へ)、行の「⚗ エッセンスの名前」の札 (ModTable)、シミュの狙いの窓の「エッセンス」札 (TreeModPick)、発現の窓の緑の紋章 (RevealPanel、`ui-art/abyss-emblem.webp`)。

名前はジンのデータ `src/i18n/currency-hover-ja.json` で照らした: alteredcollarbone = 変質した鎖骨 (「…冒涜し、一定確率で異世界のモッドを付与する。」)、thrudsmight = スルードの力、uhtredssidereus = ウートレドの星読み、kolrshunt = コルの狩り、katlasgloom = カトラの陰鬱、voranascarnage = ヴォラナの虐殺、medvedstending = メドヴェッドの世話、essenceofthebody = 肉体のエッセンス、liquiddespair = 液化した絶望。

## 2. 絵

置き場 `public/ui-art/mod-src/` (sw.js の FILE_RE の ui-art、webp)。12-01 にオーナーの答え「アイコンの種類だけどそれぞれこのアイコン使って」「PNG は使うところにダウンロードから移動してつこておｋ」で、冒涜・創生の樹・エッセンス・異界をオーナーの絵に替えた (ダウンロードから `public/ui-art/mod-src/orig/` へ移した。前の版の webp は同じ名で上書き)。

| 種類 | 元の絵 | 元の大きさ | 処理 | 処理後 |
|---|---|---|---|---|
| 冒涜専用 → desecrated.webp | オーナーの 冒涜.png → orig/desecrated.png | 108×108 | Lanczos で拡大 + 軽いアンシャープ | 256×256 |
| 創生の樹など → genesis.webp | オーナーの 創生の樹.png → orig/genesis.png | 256×256 | そのまま (webp に) | 256×256 |
| エッセンス → essence.webp | オーナーの Essence_out.png → orig/essence.png | 256×256 | そのまま (webp に) | 256×256 |
| 異界 → otherworldly.webp | オーナーの 変質した.png → orig/otherworldly.png | 432×432 | Lanczos で縮めるだけ | 256×256 |
| デリリウム (ジュエル) → delirium.webp | public/base-art/Currency_DistilledEmotions_DistilledDespair.webp (液化した絶望) | 128×128 | Lanczos で拡大 + 軽いアンシャープ | 256×256 |
| ルーン 6 つ → rune-*.webp | public/rune-art/Currency_Expedition2_GameWarpRune{Fire,Time,Dex,Chaos,Physical,Cold}.webp (rune-art.json の対応) | 128×128 | Lanczos で拡大 + 軽いアンシャープ | 256×256 |
| 一般 | 付けない (特殊な出どころではない) | — | — | — |

処理: Python Pillow 11.3。拡大は Lanczos (RGBA は前乗算のまま) → 色の所だけ UnsharpMask (半径 1.6・70%・しきい値 2) → webp q92。台本はセッションの scratchpad の hd_icons.py・hd_owner.py (使い捨て)。
前の版 (12-01 の最初の案) は abyss-emblem.webp 96px・video/assets/icons の collarbone_altered.png 64px・肉体のエッセンス 64px を拡大した物だった。

## 3. 色 (札と行を同じ変数から、`src/styles/mod-source.css`)

決めた (オーナー 12-01「エッセンス色B創生の樹C」)。見比べの仮の口 ?essColor・?treeColor は外した。

| 変数 | 今 (スイッチ切) | 決めた色 | 見比べた案 (使わない) |
|---|---|---|---|
| `--mod-ess` エッセンス・合金の行の字と札 | `#b8c8ff` (--color-mod-crafted) | **`#38b4f2` 濃い水色 (案 B)** | A `#6fd0ff`・C `#a3ecff` |
| `--mod-tree` 創生の樹の行の字と札 | 行 `#8888ff` (一般と同じ)・札は灰色 | **`#e09cff` 赤みの紫 (案 C)** | A `#c39bff`・B `#a77bff` |
| `--mod-abyss` 冒涜・異界の札 | 札は深緑のグラデ・異界は青緑 | `#86b84a` (カードの行の緑の帯に寄せた 1 色) | — |

## 4. 区切りの見出し (poe2db の MOD 一覧の寸法と並べ方を参考)

節ごとに枠 (細い線・角 6px・薄い黒)、見出しの札 18px・絵 28px・系統の数 14px、節の間 28px。オーナー 12-01「見出しはおｋ」。開け閉めの丸・行の中のエッセンス名の札の色は今回は足さない (オーナーの答え)。

## 5. 撮った物

progress/design-mod-icons-emu.png (エミュの MOD 一覧 今 / 新)・design-mod-icons-zoom200.png・design-mod-icons-zoom200-toc.png (2 倍の画素)・design-mod-colors-essence.png・design-mod-colors-genesis.png (カードの行)・design-mod-colors-essence-list.png・design-mod-colors-genesis-list.png (MOD 一覧の札と行)。決めた後: design-mod-icons-emu.png・design-mod-icons-zoom200.png・design-mod-icons-genesis.png・design-mod-colors-final.png (撮り直し)。
