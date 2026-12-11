# クライアントのデータマイニングの試し (2026-12-11、リサーチ長)

オーナー 12-11 夜「データマイニングできんかなクライアントデータから」。試しだけ。エミュのデータ・コードは触っていない。

## 要点
1. **もうできる。しかも 1.0 の表が今日もう読める。** パッチのサーバー (`patch.pathofexile2.com:13060`) が `https://patch-poe2.poecdn.com/1.0.0.1/` を返し、配信の目録 `_.index.bin` (142,706,049 バイト、12-11 05:38 UTC) が置いてある。手元の Steam の `Bundles2/_.index.bin` も同じ大きさで 12-11 17:19 に更新済み = 手元に 1.0.0.1 が先に入っている (先行ダウンロード)。表の形 (poe-tool-dev/dat-schema) も 12-11 09:23 UTC に「1.0.0.1 で変わった PoE2 の表を直す」(#265) が入った。
2. **道具は新しく入れていない。** repo に 9 月から同じ道具がある: devDependency の `pathofexile-dat` 15.2.0 (SnosMe、poe-dat-viewer の作者)、台本 `scripts/build-*-from-client.mjs`・`client-export-config.mjs`・`data-all.mjs` の client の段、置き場 `data-cache/client-export-*` (29 の設定)。今の表の形は版 7 で、15.2.0 と合う。npm の最新は 16.1.0 (12-11 更新)。
3. **読み方**: repo の道具で手元の Steam の入れ物を読むだけ (`SteamBundleLoader` は readFile だけで書かない)。落とした物は表の形 `schema.min.json` 2.5MB だけ。配信からの読み (`"patch": "1.0.0.1"`) も同じ道具の設定 1 行でできる (目録 142MB + 要る束)。ブラックへ OK を頼んでから、新しい道具は要らないと分かって取り下げた。
4. **クライアントに重みは無い (0.x も 1.0 も同じ)。** `Mods.SpawnWeight_Values` は全部 0 か 1 (1.0: 0 が 9,985・1 が 8,206、ほかの値は 0 件)。クライアントで分かるのは「その部位に付くか」まで。重みの数 (1000・500 ほか) は今まで通り poe2db / CoE。ルビーのジュエルの「重みが全て非公表」もクライアントでは他と同じ 0/1 で、手掛かりは無い。
5. **1.0 の数値の変更はクライアントに入っている。** 装備の MOD (プレ・サフィ) で、9 月の書き出しから値か段が変わった物が 157。例: ライフ T5〜T13 (T9 L60 は 120-149 → 140-159)、両手の物理の追加ダメージは少し下がった、ジュエルの MOD の幅が狭まった (火ダメージ 5-15 → 8-12 ほか)、「Resonating」(アーマー破壊の時間) が「of Resonating」のサフィックスに変わった、ワンドの混沌ダメージ・雷スペルのレベルの MOD は `wand:0` で、ワンドに付かなくなった。MOD の数は 16,784 → 18,605 (増 1,913 = ユニーク 940・Assassin 263・Endgame 124 ほか、消 92)。

## 取り出した物 (ExileDesk の外)
`C:\Users\kyohei\ExileDesk-outside-keep\datamine-2026-12-11\` (48MB + 33MB)
- `tables/English/`・`tables/Japanese/` に 37 表 (EN/JA は同じ行の番号で対応): Mods・Stats・Tags・ModType・ModFamily・BaseItemTypes・ItemClasses・CurrencyItems・CurrencyExchange(+Categories)・Essences・EssenceMods・EssenceTargetItemCategories・SoulCores・SoulCoreStats・SoulCoreLimits・SoulCoreTypes・Talismans・Rarity・Words・ClientStrings(2)・Expedition2* ほか。列は repo の設定 7 つ (client-export・-mods・-currency・-currency-hover・-augment-rules・-runes・-stage) を合わせた物 (`config.json`)。
- `files/Data@StatDescriptions@stat_descriptions.csd` (MOD の文の原本、全部の言語、33MB)。
- `compare50.json` (下の MOD の 50 件)・`compare-currency.json` (下のカレンシー)・`export.log`・`scripts/` (使った台本 6 本: 版の問い合わせ `patchver.mjs`・設定を合わせる `make-config.mjs`・照らし `compare50.mjs`・`cmp-currency.mjs`・掘り `dig.mjs`・文の原本の読み出し `get-csd.mjs`)。

## 照らし 1: MOD 50 件 (poe2db 12-09 の写し × エミュ × クライアント 1.0.0.1)
部位 8 つ (指輪 7・アミュレット 7・ベルト 6・筋力の鎧 6・器用さの手袋 6・ワンド 6・弓 6・ルビーのジュエル 6) の poe2db の ModsView の行 (プレ・サフィ) を等間隔に 50 件。引き方: エミュは 部位 + 段の名前 + MOD レベル、クライアントは 名前 + MOD レベル + プレ/サフィ + 系統 (+ 部位のタグ)。

| 比べ | 合う | 違う | 無い |
|---|---|---|---|
| エミュの重み と poe2db | 44 | 6 (全部ルビーのジュエル: poe2db 1・エミュ 1000。どちらも全部同じ重みなので割合は同じ) | 0 |
| エミュの数値 と poe2db | 49 | 1 (出血の時間 -40〜-36 の符号を台本が見分けられなかっただけ。実際は合う) | 0 |
| クライアント 1.0 に行がある | 49 | — | 1 (「Resonating」→ 1.0 で「of Resonating」に変わった) |
| クライアント 1.0 の数値 と poe2db | 40 | 9 (全部 1.0 の変更: 指輪の火ダメージ L46 18-22 → 23-28、ライフ L60、ワンドの Conjuror's、弓のクリ L44、ジュエル 5 件) | — |
| クライアント 1.0 の置き場 と poe2db | 47 | 2 (ワンドの混沌ダメージ L2・雷スペルのレベル L2 が 1.0 で `wand:0`) | — |
| クライアントの重み | — | — | **49/49 で重みが無い (0/1 だけ)** |

読み: エミュ = poe2db (1.0 前) で揃っている。クライアントとの差は全部 1.0 の変更。poe2db は 12-09 の時点では 1.0 前のまま (todo の「④ の 2」の回しで拾う物) なので、**1.0 の数値・置き場は poe2db を待たずにクライアントから取れる**。重みだけは poe2db 待ち。
弓の「+(3.11-3.8)% to Critical Hit Chance」は 1.0 で `local_critical_strike_chance_+%` 37-46 になっている。「+% 足す」から「% 増加」に変わったのか、表の形の読み違いかは決めていない (要確かめ。パッチノートの紙 2026-12-10-patch100-jp-notes.md と照らす)。

## 照らし 2: カレンシーの名前・説明文 (`currency-hover-en/ja.json` 1,176 件 × クライアント 1.0.0.1)
鍵 = 英名を小文字・英数字だけにした物。クライアントは BaseItemTypes.Name と CurrencyItems.Description (EN/JA)。

| 比べ | 合う | 違う | 備考 |
|---|---|---|---|
| クライアントの CurrencyItems に行がある | 1,014 | — | 無い 162 = [DNT] 17・CurrencyItems の外の品 (アルダーの遺産ほか) 142・**1.0 で名前が消えた 3** (Rune of Acrobatics・Legacy of Horns of Bynden・Legacy of A Worthy Foe) |
| 英名 | 1,014 | 0 | |
| 日本語名 | 1,013 | **1** | `soulcoreofquipolatl`: エミュ「キポラトルのソウルコア」/ 1.0 のクライアント「クイポラトルのソウルコア」 |
| 説明文 (英) | 732 | 57 | クライアントの説明が空 225 |
| 説明文 (日) | 731 | 58 | |

説明文の違いは 1.0 の文の直しが多い: フラクチャーオーブ「4 個以上の**フラクチャー可能**モッド」、裂け目のエッセンス・強いリキッドの軽蔑「新しい保証された**フラクチャー**の**クラフト**モッド」、お告げの「will」が抜けた文、`[Armour]` → `[EquipArmour|Armour]` の札の名前、ほか。決まりの側 (E-42 のフラクチャー) は計画の紙 #4 で「済み」だが、**画面の説明文はまだ 1.0 前の文** (`build-currency-hover-ja.mjs` を 1.0 の書き出しで回し直せば揃う)。

**キポラトル / クイポラトル (蒸し返しか)**: 12-10 の紙 (2026-12-10-patch100-jp-notes.md) とコミット c63111edf で、公式の日本語のパッチノートに合わせて「キポラトル」に直した。1.0.0.1 のクライアントは「クイポラトル」(ソウルコアの品の名前)。repo の台本の頭の決まりは「クライアント側が正」。ゲームの中の名前はクライアントの文なので、戻すかはジン部長とオーナーが決める。ここでは直していない。

## 1.0 の時の段取り案 (出た日 12-12、ジン部長へ渡す形)
手元はもう 1.0.0.1 なので、12-12 を待たずに始められる。ただし 1.0 の公開の日に 1.0.0.2 などの直しが来る見込みなので、本番に出すデータは公開の後の版で取り直す。
1. **版を確かめる** (1 分): パッチのサーバーに聞く (`scripts/patchver.mjs` と同じ 2 バイトの問い合わせ) か、Steam の `_.index.bin` の日付と大きさを見る。版が変わったら下を回し直す。
2. **表の形の追いつきを見る** (1 分): `schema.min.json` を取り、29 の設定の列を全部照らす (今日の結果: 止まるのは 2 か所 = `client-export-mods` の `Mods.IsEssenceOnlyModifier` と `client-export-inherent` の `ItemInherentSkills.IsWeapon`。1.0 で名前が消えた。設定から抜くか、新しい名前を schema から探す)。
3. **ファイルの書き出しの止まりを避ける**: `pathofexile-dat` 15.2.0 は `files` があると `Art/UIDivinationImages.txt` (PoE2 1.0 で無くなった) を探して止まる。最新の master も同じ作り。`files` を持つ設定 3 つ (client-export の csd・gems-detail の 564・mapdesc の 4) は、`files` を空にして表だけ回し、ファイルはライブラリで読む (`get-csd.mjs` と同じ 10 行。`tryGetFileContents` で無い物は飛ばす)。道具の版上げは要らない (版 7 の表の形は 15.2.0 で読める)。
4. **書き出し → 差の紙**: いつもの client の段 (`pnpm data:client` / `data-all.mjs` の client・client2) を回す前に、今日の `compare50.mjs`・`dig.mjs` の形で「9 月の書き出し (または前の版) と 1.0 の差」を全部出す: MOD の値・段・置き場の差 (今日 157 + 置き場)、増・消、カレンシーの名前・説明文の差 (今日 57/58 + 名前 1 + 消えた 3)。
5. **ジン部長へ渡す形**: 差の紙 1 枚 `docs/org/emulator/notes/<日付>-client-1.0-diff.md` (表: Id・部位・前・1.0・計画の紙の何番に当たるか)。「表の数値・置き場・文はクライアントで直す / 重みは poe2db (todo 34 の回し) を待つ」を分けて書く。データの書き換え (client の段を回して src/ に入れる) はジン部長の仕事 (リサーチ長は紙だけ)。
6. **表の形が追いつかない時** (列が消えた・型が変わって読めない): (a) まずその列だけ設定から抜いて回す (今日の Mods のように、要る列は残っている事が多い)。(b) 要る列が読めない時は poe-dat-viewer (https://snosme.github.io/poe-dat-viewer、ブラウザで配信から読む) で列の位置を目で探し、その表だけ前の版の値を使い続け、紙に「古い」と書く。(c) dat-schema は 1.0.0.1 に当日のうちに追いついた (#263・#265) ので、半日待って `schema.min.json` を取り直すのが一番安い。
7. **poe2db との使い分け**: クライアント = 名前・文・MOD の値と段・置き場 (付く / 付かない)・ベース・カレンシーの表。poe2db / CoE = 重み・取引所から推した値。1.0 の後の poe2db の回し (todo 34) は重みと「poe2db が直したか」を見る物として続ける。

## どの部に何が効くか
| 部 | 効く事 |
|---|---|
| ジン部長 (データ・エンジン) | 1.0 の MOD の値・段・置き場がクライアントから今日取れる (157 + ワンドの置き場 2 + ジュエルの幅)。カレンシーの説明文 57/58 件が 1.0 前のまま (回し直しで揃う)。キポラトル / クイポラトルの名前。1.0 で消えた 3 品。設定 2 か所の列の名前の消え。 |
| リサーチ長 (poe2db の回し) | poe2db の 1.0 の回しは「重み」と「poe2db が直したか」に絞れる。数値・置き場の差はクライアントの差で先に分かる。 |
| ブラック | 新しい外の道具は要らない (repo の物で足りる)。表の書き出しは数分。 |

## 出どころ
- パッチのサーバー `patch.pathofexile2.com:13060` (2 バイト `01 07` を送ると配信の URL が返る)。配信 `https://patch-poe2.poecdn.com/1.0.0.1/Bundles2/_.index.bin` (HEAD だけ)。
- 道具: github.com/SnosMe/poe-dat-viewer (`lib/` = npm `pathofexile-dat`)。表の形: github.com/poe-tool-dev/dat-schema (releases の latest/schema.min.json、12-11 09:23 UTC)。https://poe-versions.obsoleet.org は 12-11 に PoE2 が `"error"` (使えない)。
- エミュ側: `src/i18n/currency-hover-en/ja.json`、アプリと同じデータ (`scripts/_audit-poe2db-entry.ts` の `loadPatchSync`)。poe2db: `data-cache/poe2db-pages-us-2026-12-09/`。前のクライアント: `data-cache/client-export-mods/` (9 月の書き出し)。

## 追加 (12-11 夜、オーナー「クライアントもやしdbも　まぁあればだけど」): 他の DB・ダンプ
調べた時刻は 12-11 19 時ごろ (JST)。取った物は `ExileDesk-outside-keep\datamine-2026-12-11\others\` (データの JSON だけ、どれも回していない)。照らしは上の 50 件 (`compare50.json`) と同じ行で。

| 出どころ | 中身 | 新しさ (12-11) | 1.0 の日に追いつくか | 決まり・規約 | 照らし |
|---|---|---|---|---|---|
| **クライアント** (上の節) | MOD の値・段・置き場 (0/1)・ベース・カレンシー・英日の文・MOD の文の原本 | **1.0.0.1** | 当日 (表の形の dat-schema も当日に追いついた) | GGG の規約: 入れ物を書き換えない・読むだけ | 上の節 |
| **RePoE** (repoe-fork.github.io/poe2、GitHub repoe-fork/repoe) | mods (重みは 0/1 = クライアントと同じ)・base_items・stat_translations・uniques・augments ほか。repo は前から使っている (`extract-mods-bundle.mjs`・`data-cache/mods.en.json`) | **0.5.5.10**、頁の更新は 11-19、台本は 12-04 | 数日〜の遅れ (0.4 の写しは別の repo で残す運用) | ライセンスの表示なし (GitHub は NOASSERTION) | 50 件中 47 件が Id で引けた (無い 3 = 1.0 で増えた・名前が変わった物)。数値は 44 合う・3 違う (毎分と毎秒など表示の倍率の差と見られる。中身は見ていない)。重みは 47/47 が 0/1 |
| **Craft of Exile** (beta.craftofexile.com/json/poe2/0.5.5.5/data.json) | **重み** (classmods = 部位 → MOD → 重み、MOD は GGG の Id)・MOD・エッセンス・ソケット品・値段 | **0.5.5.5**、データは 11-26 | 重みは手の実測なので遅れる (更新履歴は 12-08 まで PoE1 が中心)。手元の写し `data-cache/coe-beta-data.json` は 10-09 | 規約の表示なし。重みの元は Krakenbul ほか (メモ craft-weight-sources)。repo は前からルーンの重みに使っている | 50 件中 47 件が引けた。**poe2db の重みと 47/47 合う** (同じ出どころ)。エミュとは 42 合う・5 違う (全部ルビーのジュエル: CoE 1・エミュ 1000、全部同じ重みなので割合は同じ) |
| **公式の取引所の静的データ** (`/api/trade2/data/static`・`stats`・`items`、www と jp) | カレンシー・ルーン・エッセンスほかの品の名前 (英日)・取引の MOD の文 (英日、explicit 3,075・desecrated 747 ほか)・ベースの一覧。重み・段は無い | **もう 1.0 の物が入っている** (分類に Forgemarks 18・Verisium 25 がある) | 当日 (GGG の本物) | GGG の API。文書の無い窓口なので、名前の入った UA で少しだけ・頻度を抑える (Y-52) | 品の日本語名 601 件で エミュと **600 合う・1 違う** = またソウルコア (取引所も「クイポラトル」)。エミュに無い品 61 |
| **poe2db** (poe2db.tw) | 重み (DropChance)・段・置き場・英日の文。今の `pnpm poe2db:crawl` で取っている | 12-09 は 1.0 前のまま (上の節と README の 12-11 の節) | 数日 (手で直す所がある) | 公開の API・書き出しは無い (`/api` は 404)。robots.txt は `/*/marked`・`/*/markdown_history` だけ禁止 | 上の 50 件の基準 |
| **poe2wiki** (www.poe2wiki.net の cargo の API) | mods の表 (Id・名前・レベル・文)。重みの表 (spawn_weights) は問い合わせると 500 が返る | IncreasedLife9 がまだ 120-149 (= 1.0 前)。編集は 12-09 まで | 人手なので遅れる | 中身は CC BY-NC-SA と思われる (確かめていない) | 1 件だけ見た |
| **Path of Building (PoE2)** (GitHub PathOfBuildingCommunity/PathOfBuilding-PoE2) | `src/Data` の MOD・ベース (クライアントからの書き出し) | MOD の表は 09-10 の「0.5.5 を書き出し」が最後。repo 自体は 12-11 に動いている | 1.0 の書き出しは数日 | GitHub は NOASSERTION | 見ていない (repo のメモで「PoB は古い、確認は db」) |
| **GGG 公式のパッシブツリー** (GitHub grindinggear/poe2-skilltree-export) | パッシブツリーの JSON | **12-11 に更新** (1.0) | 当日 | GGG の公開物 | 見ていない (シミュ・パッシブ向け) |
| ほかの GitHub | LocalIdentity/poe2-datconverter (MIT、2024 で止まっている)・adamthedash/poe_data_tools (Apache-2.0、10-09)・rajtik76/poe2-toolkit (MIT、12-01) は道具で、版ごとの書き出しは出していない。poe.ninja は値段だけ | — | — | — | — |

読み:
1. **1.0 の当日に使えるのは クライアント と 公式の取引所 だけ。** RePoE・PoB・wiki・CoE・poe2db は 0.5.5 のまま (12-11)。RePoE はクライアントの写しなので、うちはクライアントを直に読めば RePoE を待つ理由が無い。
2. **重みの出どころは CoE と poe2db の 2 つ (中身は同じ)。** 50 件で一度も食い違わなかった。1.0 の重みはどちらかが実測で直すのを待つ。CoE の `data.json` は 1 ファイル 3MB で、版の名前 (今 0.5.5.5) が変わったら取れる。poe2db の回し (todo 34) と並べて「CoE の版が 1.0 になったか」も毎日 1 回見ると、重みの直しが早く分かる。
3. **ソウルコアの名前は 3 つの出どころで「クイポラトル」** (クライアント 1.0.0.1・取引所の jp・うちの前の名前)。「キポラトル」は公式の日本語のパッチノートだけ。
4. 取引所の jp の `stats` (MOD の文、英日) は、エミュの MOD の日本語の文 (`mod-text-ja*.json`) の照らしに使える (今回は見ていない)。

### 1.0 の段取り (上の案に足す)
- 当日: クライアント (表と文) + 取引所の static・stats (英日) を取る。名前と文はこの 2 つが合えば決まり。
- 毎日 1 回: poe2db の回しと一緒に CoE の版の名前 (beta.craftofexile.com のトップの `json/poe2/<版>/data.json`) を見る。1.0 になったら data.json を 1 回取り、重みの差 (classmods) を出す → ジン部長への差の紙に「重み」の節として足す。
- RePoE・PoB・wiki は使わない (遅く、クライアントの写しなので)。
