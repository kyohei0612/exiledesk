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

## 2. 絵 (repo の物だけ。外からは取っていない)

置き場 `public/ui-art/mod-src/` (sw.js の FILE_RE の ui-art、webp)。元の絵は消していない。

| 種類 | 選んだ元の絵 | 訳 | 元の大きさ | 処理後 |
|---|---|---|---|---|
| 冒涜専用 → desecrated.webp | public/ui-art/abyss-emblem.webp | 発現の窓の緑の紋章 (今の冒涜の見出しの絵) | 96×96 | 256×256 |
| 異界 → otherworldly.webp | video/assets/icons/collarbone_altered.png | 異界の MOD を付けるのは変質した鎖骨 | 64×64 | 256×256 |
| エッセンス → essence.webp | video/assets/icons/essence__normal__Amulets_Essence_IncreasedLife.png | 肉体のエッセンス | 64×64 | 256×256 |
| デリリウム (ジュエル) → delirium.webp | public/base-art/Currency_DistilledEmotions_DistilledDespair.webp | 液化した絶望 | 128×128 | 256×256 |
| ルーン 6 つ → rune-*.webp | public/rune-art/Currency_Expedition2_GameWarpRune{Fire,Time,Dex,Chaos,Physical,Cold}.webp (rune-art.json の対応) | そのルーン | 128×128 | 256×256 |
| 創生の樹など | **無い** (repo に創生の樹・ハンドラップの絵が無い) | 外から取るか質問 | — | — |
| 一般 | 付けない (特殊な出どころではない) | — | — | — |

高解像度の処理: Python Pillow 11.3 で Lanczos 拡大 (RGBA は前乗算のまま) → 色の所だけ UnsharpMask (半径 1.6・70%・しきい値 2) → webp q92。台本はセッションの scratchpad の hd_icons.py (使い捨て)。

## 3. 色 (札と行を同じ変数から、`src/styles/mod-source.css`)

| 変数 | 今 (スイッチ切) | 案 A (既定) | 案 B | 案 C |
|---|---|---|---|---|
| `--mod-ess` エッセンス・合金の行の字と札 | `#b8c8ff` (--color-mod-crafted) | `#6fd0ff` 鮮やかな水色 | `#38b4f2` 濃い水色 | `#a3ecff` 明るい水色 |
| `--mod-tree` 創生の樹の行の字と札 | 行 `#8888ff` (一般と同じ)・札は灰色 | `#c39bff` 薄い紫 | `#a77bff` 濃い紫 | `#e09cff` 赤みの紫 |
| `--mod-abyss` 冒涜・異界の札 | 札は深緑のグラデ・異界は青緑 | `#86b84a` (カードの行の緑の帯に寄せた 1 色) | — | — |

開発版の仮の口: `?essColor=a|b|c|now`・`?treeColor=a|b|c|now` (now = 今の色)。オーナーが選んだら 1 つにして口を外す。

## 4. 区切りの見出し (poe2db の MOD 一覧の寸法と並べ方を参考)

節ごとに枠 (細い線・角 6px・薄い黒)、見出しの札 18px・絵 28px・系統の数 14px、節の間 28px。開け閉めの丸は PC では足していない (スマホは今どおり見出しで畳む) — 足すかは質問。

## 5. 撮った物

progress/design-mod-icons-emu.png (エミュの MOD 一覧 今 / 新)・design-mod-icons-zoom200.png・design-mod-icons-zoom200-toc.png (2 倍の画素)・design-mod-colors-essence.png・design-mod-colors-genesis.png (カードの行)・design-mod-colors-essence-list.png・design-mod-colors-genesis-list.png (MOD 一覧の札と行)。
