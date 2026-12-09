# 設計図 (エンジン) — E-xx

持ち主: ジン部長。大本は `README.md` の G-01〜08 (特に G-01 ゲームどおり・G-02 書いてある効果どおり・G-05 名前はエンジン参照・G-06 エンジンが正)。
細かい表は写さず指す: カレンシーごとの対象・動作・制約 = `src/services/craft-stage/spec/*-specs.ts`、CoE との照らし = `docs/reviews/2026-10-16-coe-rule-check.md`、決着の一覧 = `docs/reviews/2026-10-17-rule-checklist.md`。

## ① この紙の範囲

- カレンシー・お告げ・エッセンス・骨 (冒涜・発現)・フラクチャー・品質・触媒の動き (打てるか・何が起きるか)。
- MOD の置き場・重み・段・系統・タグ・値。部位のまとまり。
- 名前 (日本語・英語) を取る関数。
- 確率の表と乱数。画面に出す % の式 (E-85〜88)。
- 遊び (木・デイリー・チュートリアル) がエンジンの答えを変える所の一覧 (E-100〜113。本文は画面の紙)。
- データの出どころ。
- 範囲の外: 画面の流れ・見せ方 (エミュ `emu.md`、シミュ `sim-tree.md`、部品 `shared-ui.md`)。シミュの「☑ の無い MOD は外れ」は G-03 / S-xx。

## ② 状態・用語の表

| 用語 | 意味 | コードの名前 |
|---|---|---|
| 側 | プレフィックス / サフィックス | `StageSide` (`prefix` / `suffix`) |
| 枠の上限 | レアリティの上限 + 暗黙の ±N (ジュエル・エッセンスの +1 枠など) | `limitOf` (stage-core.ts) |
| 上限超え | レアで、ある側の MOD が上限より多い状態 | `overLimit` |
| 行 | MOD の置き場の単位 (`Gloves_str`・`Wands_fire` など) | `classOfBase` (htc/bridge.ts) |
| 段 | 同じ MOD の強さの段 (T1 が一番上)。画面の言葉は「ティア」(画面の紙) | `tierIndex` |
| アイテムレベル | 品が落ちた場所のレベル。クラフトでは変わらない (エミュは選ぶ)。付く段の上限を決める (E-11b) | `itemLevel` |
| 段のレベル (MOD レベル) | その段が付くのに要るアイテムレベル。刻みは MOD ごとにばらばら (差 5〜30)、一般 MOD の一番上は 82、冒涜専用は全部 65 | `tiers[].ilvl`・`modLevel` |
| ドロップレベル | ベースが落ち始めるレベル。ベースの要求レベルと同じ (869 種中 861 種) | stage-bases.json の `lvl` |
| 品の要求レベル | 装備するのに要るキャラクターのレベル (E-11c) | `reqOfItem` (stage-bases.ts) |
| 系統 | 同時に 1 つしか付かない MOD のまとまり | `family` (直接比べない、E-11) |
| 一般 MOD / 冒涜専用 MOD / クラフト MOD | MOD の出どころ (言い方は E-95) | source `normal` / `desecrated` / `essence`・`perfect_essence` |
| 未発現 | 骨で付いた、まだ中身の決まっていない冒涜の枠 | `m.unrevealed` |
| 発現済みの冒涜 | 発現で決まった冒涜の MOD (一般 MOD のこともある) | `m.desecrated && !m.unrevealed` |
| 固定 (フラクチャー) | フラクチャーで固定した MOD。消す・振り直すの対象にならない | `m.fractured` |
| 印 | アビサルロードの紋章 (深淵のエッセンスで付く) | `noAbyssMark` ほか |
| 聖別済み | 聖別のお告げで神を打った後の品 | `SANCTIFIED_REASON` |
| 不成立 | 打ったが決まりで弾かれた。カレンシーは減らない | `skip` / `skipRandom` |
| 説明文の分解 | カレンシー = 対象・動作・制約・出どころのデータ (ADR-004) | `CurrencySpec` / `OmenSpec` (spec/types.ts) |

## ③ 決まり

書き方: **番号 決まり** — 状態 / 出どころ / 確かめ方。

### データの出どころ

- **E-01 出どころの正は poe2db。トレード (取引所のデータ) は確かめに使う。その次が Craft of Exile・オーナーのゲームでの確認。** 付く・付かない・段・ベースの有無は poe2db に合わせ、トレードのデータ (`services/items/tradeable-bases.json`・`i18n/trade2-*.json`、消さない) は照らすだけ。食い違ってもトレードに合わせて直さない (例: タリスマンの物理の段はトレードが P6、poe2db とデータは 9 段で T5 → データのまま)。クライアントは根拠にしない (今ある JSON の出どころの記録だけ、ARCHITECTURE の「データの出どころ」)。PoB は使わない。 — 有効 / G-01、オーナー 10-28「やっぱりdbにしようかトレードは確認くらいでおk」(タリスマンだけでなく全体の順) / 外の正解: `scripts/audit-poe2db-mods.mjs`・`audit-poe2db-tags.mjs` の `--check` (控えに無い食い違いが 0)
- **E-02 写しどうしが食い違って決まらない値は poe2db に合わせる。聞かない。** (例: 兜の憤怒 45 段目の秒) — 有効 / オーナー 10-20・10-23 / 外の正解: poe2db の部位のページ
- **E-03 公開値の無い重み・割合は Craft of Exile (beta) のデータと動きを正にする。** ルーンの特殊 MOD は CoE (Krakenbul の実測) → `htc/rune-weights.json`。冒涜専用 MOD どうしの重みは全部同じ。出どころの当て先はメモ craft-weight-sources。 — 有効 / ADR-004 の 4 / 外の正解: `data-cache/coe-beta-data.json`・`scripts/check-htc-odds-vs-coe`
- **E-03b オーナーが決めたルーンの重みは CoE より勝つ。** 手の表 `htc/rune-weights-hand.json` (台本で消えない) を `rune-weights.json` の後に重ねる。コルの狩り (手袋) のクリティカルヒット率増加は一般のクリティカルダメージボーナス、呪印スキルのレベルと投射物スキルのレベルは一般の近接スキルのレベルの重みを上の段から順に当てる: クリ率 Lv45/65/75 = 1000/500/250 (CoE は 1000/1000/500)、レベル Lv45/65 = 500/250 (CoE は 500/500)。呪印の効果・時間・速さなど他は CoE のまま。ユーザーが直した重み (MOD ごとの値) は残る。 — 有効 / オーナー 11-14「呪印投射物は近接レベルのティアの段と同じ。クリ率もダメと同じティア段でそろえるイメージ」 / 見張り: `pnpm check:data-fixes` (当て先の外れ)
- **E-04 こちらで決めた値には出どころと日付を付ける。** spec の `source` (client / poe2db / coe / owner / community / assumed) に書く。重みを埋めた・借りた MOD と、自前で作った部位の仮の重み 1000 (`extra-bases.json` の `weightSource: "client-placeholder"`、普通の MOD だけ。冒涜・ルーンは節の札) は `weight-overrides.ts` の `OVERRIDDEN` に入れ、画面は「重みは推定」の札を出す (11-09、重みは変えない)。 — 有効 / ADR-004 / 確かめ: spec を読む
- **E-05 データが poe2db と同じなら、貼り付けで段に収まらない行も直さず読めない行のまま (推し量らない)。** 例: 「パペットマスターの最大スタック数 +6」(poe2db・データとも合金 +(4—5))。 — 有効 〔口〕 / 10-28 の決め
- **E-06 データの直しは、当てる先 (MOD の id・部位の行・段のレベル) が無ければ飛ばすが、飛ばした物を 1 件ずつ控えに残す。控えに無い外れが出たら見張りが落ちる。** 読み込み (`patch.ts` の `applyExtras`) が重ねる直し = 重みの上書き (`weight-overrides.ts`)・poe2db に合わせる置き場と重み (`poe2db-pool-fixes.json`)・ルーンの重み (`rune-weights.json`)・タグ (`poe2db-tag-fixes.json`)・値 (`poe2db-value-fixes.ts`)・足すタグ (`spell-tags.json`)。読み込みは止めない (画面の動きは同じ)。置き場の直しは 2 つのファイルを順に重ねる: 台本の出力 `poe2db-pool-fixes.json` (`build-poe2db-fixes.mjs` が毎回 0 から書く) → 手で足した直し `poe2db-pool-fixes-hand.json` (グラスピングメイル = E-13 など。台本を回しても消えない)。手の直しは出力のファイルに書かない。控えは `htc/fix-misses.ts` の `fixMisses()`、見るのは `scripts/check-data-fixes.mjs`。データを作り直した後と出す前に回す。作り直しの順は 1 本道 `scripts/data-all.mjs` (`pnpm data:all` = 一覧、`--run` = 手元の写しで作れる段を順に。ネットに取りに行く段は `--net` を付けた時だけ) で、台本を足したらこの表に 1 行足す。 — 有効 / オーナー 11-12 (データの道具に OK) / 見張り: `pnpm check:data-fixes`

### MOD の置き場・重み・段

- **E-10 MOD の置き場・重み・段・文はエンジンの行 1 か所から取る。** 読み込みは `services/htc/patch.ts` の `loadHtcPatch()` (同梱 + `extra-bases.json` + `weight-overrides.ts` + `poe2db-pool-fixes.json`)、ベース名 → 行は `bridge.ts` の `classOfBase`、MOD を並べるのは `craft-stage/mod-list.ts` の `modListFor`。同じ系統をまとめた行の段を 1 つの MOD に絞るのは同じ所の `tiersOfMod(行, modId)` (行のまとめ方は変えない)。自前の表を作らない。ジュエルの液化した感情の MOD (E-73 の表、抽選の置き場には無い) も `modListFor` に「デリリウム」(group essence) の重み 0・割合 0 の行で出す (シミュの完成の MOD に選べるように。抽選の置き場は変えない)。 — 有効 / オーナー 09-29・10-05 / 見張り: `check-engine-entry` E (画面の中の .tiers・生の JSON)
- **E-10a (基本動作) 付け方ごとに引く置き場は決まっている。** 普通の MOD を足す手 (変成・増強・王者・高貴・アルケミー・カオスの付ける側) = 一般 MOD の置き場 (`pools.normal`)。骨の発現 = 一般 MOD + 冒涜専用 MOD (`BONE_POOLS`、変質した鎖骨は異界の MOD も、腐食のお告げは一般 MOD だけ)。エッセンス・合金 = エッセンスの置き場 (`pools.essence` = クライアントの EssenceMods、手と部位ごとに決まった MOD 1 つ)。液化した感情 = ジュエルごとの感情の表 (E-73)。ルーンの特殊 MOD は、そのルーンを差していれば一般 MOD の置き場に入る (足す手・発現の両方、`effectiveCls`)。「エッセンスの MOD は発現では付かない」(E-53) はこの置き場の結果。 — 有効 / 説明文 (EssenceMods・骨の説明文)、オーナー 11-02「今の挙動でいいはず」 / 見張り: golden・held-odds-parity
- **E-11 系統・重み・出やすさは `services/mods/mod-rules.ts`。** `m.family` を直接比べない。段の重みは `vendor/poe2htc/engine/pool.ts` の `modTierWeights` 1 本で、自分で足さない。 — 有効 / ARCHITECTURE / 見張り: `check-engine-entry` E
- **E-11a (基本動作) 同じ系統 (ModFamily) の MOD は 1 品に 1 つ。MOD が付く時は、付け方 (高貴・カオス・増強・王者・エッセンス・パーフェクトエッセンス・合金・骨の発現・お告げ・手で付ける) に例外なし。** 例外は E-73a。 系統は poe2db の ModFamilyList (データの `family` / `families`、2 つの系統を持つ MOD は両方)。エッセンス・パーフェクトエッセンス・合金の MOD の系統はクライアントの Mods の Families に揃える (vendor の取り込みは 1 つ目しか持たない。表 `htc/essence-families.json` は `scripts/build-essence-families-from-client.mjs` が作り、`essence-families.ts` が読み込みで載せる。12-05 は 1015 件中 14 件 = 迅速の合金の指輪の攻撃速度・手袋の詠唱速度 (詠唱速度 + 攻撃速度)、超越の合金の物理 + 全能力値 (筋力 + 器用さ + 知性))。同じ系統が付いていれば、普通の MOD を足す手は候補から外し、エッセンスは打てない (パーフェクトが 1 つ消す前に弾く)。判定はエンジンの `familiesOf` / `excluded` (pool.ts) の 1 か所だけで、付け方ごとの別の見方を持たない (`mod-rules.ts` の `familyBlocked`、エミュは `takenFamilies` + `familyBlocked`)。取引所に並ぶ同じ系統の品 (11-02) も E-73a。 — 有効 / オーナー 11-02「ファミリーで被るはないな」(要望 ff4eb935)・12-05「エッセンスのファミリーも同じように洗ってくれ」 / 外の正解: クライアントの Mods の Families (AlloyAttackSpeedRing1・AlloyCastSpeedGloves1 = IncreasedCastSpeed + IncreasedAttackSpeed)、poe2db (スタッフの雷スペル +# と全スペル +5 のエッセンスはどちらも IncreaseSocketedGemLevel)、CoE package.js (エッセンス・パーフェクト・合金は modgroups が付いている MOD と同じなら消す前に「The item already has a mod of this type」)
- **E-11b (基本動作) 段は、段のレベル (MOD レベル) がアイテムレベル以下の物だけ付く。** 付け方 (高貴・カオス・増強・王者・骨の発現の一般 MOD・お告げ) に関わらず同じ。段の下限 (上級・完全のオーブ・古代の骨・印の「レベル N 以上」) はこの上に重ねる別の決まり (E-11d)。例外は次の 3 つだけ: — 有効 / オーナー 11-02「おけ、それで設計図に書いて」 / 外の正解: 公式トレード 11-02 の実物 400 件で一般 MOD の段がアイテムレベルを超えた品は 0 件、CoE (`minlvl` と ilvl で候補を絞る)
  - 例外 冒涜専用 MOD: アイテムレベルを見ない (段は全部 65)。噛み切られた骨で付けた物だけはアイテムレベルを見る。 — 根拠: 公式トレード (アイテムレベル 8 のアミュレットに段 65 の冒涜専用 MOD、要求 52)、Reddit r/PathOfExile2 1x0tyod「Preserved rib can roll T1 mod on lower ilvl」(コメント「desecrated only modifier … exceptions to the ilvl rule」)、オーナー 10-10
  - 例外 エッセンス・合金: アイテムレベルを見ない (`essence-specs` の source)。 — 根拠: 公式トレード (エッセンス・合金の MOD で段 > アイテムレベルの品がある)、Reddit の同じコメント「some essences are exceptions」、poe2db (11-29、エッセンス 95 個の説明文はふつう・上位・パーフェクト・特殊のどれにもアイテムレベルの条件が無い。上級・完全のオーブの「Minimum Modifier Level」に当たる行が無い) = 全部のエッセンスで見ない。オーナー 11-29「poe2db確認」
  - 例外 ジュエル: アイテムレベルを見ない (judge.ts の `noIlvl`)。 — 根拠: オーナー 10-12、poe2db (11-29、ジュエル 8 種 = ルビー・エメラルド・サファイア・ダイヤモンド・タイムロスト 4 種の MOD 1,093 行の iLvl が全部 1。タイムレスにクラフトの MOD は無い)。オーナー 11-29「poe2db確認」
- **E-11c (基本動作) 品の要求レベル = max(ベースの要求レベル (= ドロップレベル)、floor(付いている明示 MOD のうち一番高い段のレベル × 0.8)、差したルーン・ソウルコアの要求レベル)。** 暗黙の MOD と品質は見ない。倍率は 0.8 の 1 つで、レベルの帯で変わらない (比が 0.75〜0.79 に見えるのは切り捨て)。未発現の冒涜は MOD レベル 1。例外なし (`stage-bases.ts` の `reqOfItem`)。 — 有効 / オーナー 11-02「おけ、それで設計図に書いて」 / 外の正解: 公式トレード 400 件中 395 件が式どおり (残りは要求の行が出ない・ルーン込み)、CoE (`getRequiredLevel`)、PoB2 Item.lua `m_floor(mod.level * 0.8)`、poe2db のエッセンスの Required Level (大いなる接地 48 = 60 × 0.8)
  - **1.0 のベースの要求レベル**: パッチノートの 25 ベース (張り詰めたクロスボウ 5・征服者のプレートほか 67・黒鉄のタワーシールドほか 16 個 61・聖別のスタッフ 58・呪詛のハンマー 57・麻痺のスタッフ 54・重層タージと電牙のタリスマン 45) を 1.0 の値で読む (`stage-bases.ts` の `REQ_LEVEL_100`)。式は同じ — パッチノート 1.0.0 のベースの必要レベルの行
- **E-11d (基本動作) 説明文に「レベル N 以上の MOD」とある手は、段のレベルが N 未満の段を候補から外す。アイテムレベルが N 未満の品には打てない。** E-11b (アイテムレベル以下) の上に重ねる下限で、候補は N ≤ 段のレベル ≤ アイテムレベル。N は手ごとに説明文 (poe2db の Minimum Modifier Level) の数: 上級の変成・増強 44 / 完全の変成・増強 70、上級の王者・高貴・カオス 35 / 完全の王者・高貴・カオス 50、古代の骨 (肋骨・顎骨・鎖骨) 40 (E-63)。印から打つ骨は消された元の MOD のレベル × 0.4 の四捨五入「以下」を外す (E-65、N = その値 + 1)。 (`CURRENCY_FLOOR`・`CHAOS_FLOOR`・`orbFloor`・`floorLimits` = 制約 `itemLevelAtLeast`、`ANCIENT_BONE_FLOOR`・`markFloorOf`) — 有効 / オーナー 11-02「おけ、それで設計図に書いて」、用語集 BetterCurrencyMinimumLevel / 外の正解: poe2db の各カレンシーのページの Minimum Modifier Level (11-02 に 13 個とも読み、コードの数と全部同じ)
- **E-11e (基本動作) 付く MOD の数は、プレフィックス・サフィックスそれぞれ枠の上限まで。** 枠の上限 = レアリティの上限 (マジック 1・1、レア 3・3、ジュエルのレア 2・2) + 暗黙の ±N (`limitOf`、決め打ちしない)。足す手は空きのある側にだけ付き、どこにも空きが無ければ付かない (説明文で「付ける」手は打てない、E-21)。枠が 0 の側しか無いベースに付ける手は、基本動作どおり何も付かない: 例 不在のアミュレット (暗黙でプレ -1 / サフィ -1) に変成を打つと MOD の無いマジックになる (要望 19c7d2de、オーナーがゲームで確認)。クラフト MOD・冒涜の MOD の数の上限は別 (E-11h・E-60)。 (`limitOf`・`room`・制約 `openSlot`、変成は `emptyOk`) — 有効 / オーナー 11-02「おけ、それで設計図に書いて」、メモ poe2-craft-rules-confirmed (マジックはプレ 1・サフィ 1) / 外の正解: CoE (部位の affixes、ジュエル 4)、オーナーのゲームでの確認 (不在のアミュレットの変成) / 見張り: golden
- **E-11f (基本動作) 普通の MOD を足す手は、空きのある側の候補をまとめて重みで 1 つ選ぶ。側の確率は、その側の候補の重みの合計に比例する (側を先に半々で決めない)。** 変成・増強・王者・高貴 (大いなる高貴の 2 つ目も)・アルケミーの 4 つ・カオスの付ける側に同じ。側を決めるのは左右のお告げだけ (E-11g)。空きは E-11e で、どこにも空きが無ければ付かない (増強・高貴は打てない、変成は MOD 無しのマジック、カオスは消しただけ)。例外は骨の発現の側 (E-61)。 (`addOne` (stage-draw.ts) = 空きのある側の `candidates` を 1 つの表にして `pickWeighted`) — 有効 / オーナー 11-02「CoE と照らしてから書いて」→ 照らして合った (K3) / 外の正解: CoE beta `package_poe2.js` の `rollAffix` (両側の候補を 1 つの表にして重みで選ぶ) / 見張り: held-odds-parity
- **E-11g (E-11f の例外) 左のお告げ (Sinistral) はプレフィックス、右のお告げ (Dextral) はサフィックスに、その手の側を決める。** お告げの行には効く手だけを書く。側は OmenSpec の効き目で 2 つに分けて持つ: 付ける側 `side` (左右の高貴・ネクロマンシー) / 消す側 `removeSide` (左右の消去・抹消・結晶化)。部品は土台 (`spec/basis.ts` の `addSidesOf`・`removeSideOf`) から引く。決めた側の扱いは手ごとに説明文とコードどおり: — 有効 / オーナー 11-02「おけ、それで設計図に書いて」(K5) / 外の正解: 各お告げの説明文 (poe2db・クライアントの currency-hover「プレフィックスモッドのみを追加する / 取り除く」)
  - 左右の高貴 (高貴のオーブ): 付けるのは決めた側だけ。決めた側に空きが無ければ打てない (judge.ts の `openSlot` がお告げの側を見る)。
  - 左右の抹消 (Erasure、混沌のオーブ): 消すのは決めた側から等しく 1 つ。決めた側に消せる MOD が無ければ打てない。付けるのは E-11f どおり空きのある側から。
  - 左右の消去 (Annulment、消去のオーブ): 消すのは決めた側から等しく 1 つ。決めた側に消せる MOD が無ければ打てない。
  - 左右のネクロマンシー (骨): 未発現は決めた側に付く。決めた側が埋まっていれば、その側の固定以外から等しく 1 つ消してから付く (固定だけなら打てない)。印がある時は使えない (E-67)。 — 根拠: poe2wiki (満杯ならその側を 1 つ消して付く、10-14)
  - 左右の結晶化 (パーフェクト・特別なエッセンス・合金): 消すのは決めた側から。決めた側に消せる MOD が無ければ打てない。エッセンスの MOD の側が埋まっていて反対の側を指すと打てない (E-51)。深淵のエッセンスの消す側と印の側は E-52。 — 根拠: オーナー 10-10、CoE も同じ
- **E-11h (基本動作) クラフト MOD (エッセンス・パーフェクトエッセンス・合金・液化した感情で付けた物) は 1 品に 1 つまで。アストリッドの創造性を差していれば 1 つにつき +1 (ソケットの効果が 100% 以上なら +2、E-14)。上限に達していれば、クラフト MOD を付ける手は打てない。** ジュエルはソケットが無いので 1 つ (液化した感情は `noCrafted`)。冒涜の MOD の上限 (1 つ、例外は E-69a) は E-60。 (`craftedLimitOf` (apply-essence.ts)・制約 `craftedSlot`) — 有効 / 用語集 Crafted、オーナー 11-02「今の挙動でいいはず」 / 見張り: golden
- **E-11i (基本動作) 付いている MOD が品に足すタグ (クライアントの adds_tags) で、そのタグに重み 0 を持つ MOD (spawn_weights で部位のタグより前) は付かない。** 付け方に例外なし。判定は E-11a と同じ 1 か所 (`occupiedFamiliesOf` が足すタグも塞ぎ、`excluded` が `blockedByTags` を見る)。今あるのはワンド・スタッフの `no_<属性>_spell_mods` だけ: 属性 (火・冷気・雷・混沌・物理) のダメージ増加・スペルのレベルは他の 4 属性を、点火・凍結・感電は他の 3 属性 (物理は除く) を止める = 別属性のスペルレベルとダメージ増加は一緒に付かない、凍結の後の物理ダメージ増加は付くが逆は付かない。追加ダメージ (DamageGainedAs…) は関わらない。表は `scripts/build-spell-tags-from-client.mjs` がクライアントの Mods から作る `htc/spell-tags.json` (手で書かない)、`htc/spell-tags.ts` が読み込みで行に載せる。 — 有効 / 要望 9322033b「冷気スペル +5 の決闘のワンドに火ダメージ T1 がつくのはおかしいかも」、オーナー 11-04 トレードで「いやないわ」 / 外の正解: 公式トレード 11-04 (ワンドで別属性のスペルレベルとダメージ増加の組は 0 件)、クライアントの Mods (adds_tags・spawn_weights)
- **E-12 部位のまとまりは `services/mods/item-classes.ts` から引く** (`inGroup`・`inAny`・`kindOf`・`categoriesIn`・`canFracture`)。部位の名前を手で並べない。カレンシーの使い先は説明文の言葉 (武器・マーシャル武器・ワンド / スタッフ / セプター・防具・宝飾品・指輪かアミュレット・矢筒・ジュエル)。表は poe2db と食い違ったら poe2db に合わせる。 — 有効 / 10-13 総点検 (`docs/archive/2026-10-13-item-class-audit.md`)・10-17 / 見張り: `tests/item-classes.test.ts`
- **E-13 暗黙が足すタグも置き場に入る。** 例: グラスピングメイルは鎧 (Body Armours、筋力・器用さ・知性の混合 = タグ `str_dex_int_armour`、要求 41 / 41 / 41、レベル 65) だが暗黙の adds_tags = ring で指輪の MOD が付き、カタリストも使える (専用の行 `Body_Armours_ring_str_dex_int`)。暗黙が一緒に足す `genesis_tree_caster`・`genesis_tree_minion` も置き場に入れ、指輪の置き場を全部持つ (スペル・ミニオン・呪い・アーケインサージなど。重みは CoE・poe2db どおり 1 が多い。行の名前には入れない。`readImplicitTags` (_htc-base-info.mjs))。冒涜・ソウルは 3 属性の鎧と同じく `poe2db-pool-fixes.json` で `Desecrated_…`・直した `Rune_soul_…` を写す (普通と冒涜で id が重なるため)。経緯は記録の紙。「この部位に◯◯は付かない」と言う前に暗黙を見る。ベースの選び画面の札は E-98。エッセンスの置き場は 3 属性の鎧 (`Body_Armours_str_dex_int`) と同じ 14 種 (深淵のエッセンスの紋章を含む。両方の行に `poe2db-pool-fixes.json` で足す)。 — 有効 / オーナー 11-06「グラスピングの暗黙の効果に準じて指輪のMOD足した方が良いな普通に」、エッセンスの置き場は poe2db の Body_Armours_ring_str_dex_int のページ、要望 a286ced8・poe2db (10-28 に読み直し)「Can roll Ring Modifiers」「Catalysts can be applied to this item」 / 外の正解: CoE beta の Grasping Mail の表、`tests/grasping-mail.test.ts`
- **E-14 MOD の値に固定値は無い。** +1 も stat の値で、品質・ソケットの効果・お告げなどで動く前提で持つ (`stage-runes.json` の effects.stats など)。丸めが分からない時はデータか実測で。 — 有効 / オーナー 10-10「固定値のものなんてのは存在しない」 / 外の正解: 実物 (セールの凱旋 +2)
- **E-15 暗黙にもタグがあり、カタリストの品質で伸びる。** タグ・品質・上の数値を触る時は暗黙 (`implicitRows`・`htc/implicit-stats.json`) も見る。 — 有効 / オーナー 10-12 / 確かめ: 暗黙の値の表示
- **E-15a 「明示 ○○ MOD の強さが N% 増加する」(ルーン・合金 Sovereign Alloy の「明示耐性 MOD の強さ」) は、その種類のタグを持つ明示 MOD の値に、カタリストの品質・獰猛と足し算で掛ける (素の値 × (1 + 品質 + 強さ + …)、切り捨ては E-72)。自分自身には掛けない。** 種類は MOD の能力値 `heist_enchantment_<種類>_mod_effect_+%` から取る (合金は resistance)。段に能力値の無い MOD (エッセンス・合金) はクライアントの表 (`filledStatsOf`) で引く。エミュの品 (`magnitudePct`) と貼り付けの読み取りは同じ口 `magnitudeTagOfMod` (stage-core.ts)。経緯は記録の紙。 — 有効 / オーナー 11-28「アでおｋ」 / 外の正解: PoB (PoE2) の Item.lua (品質の倍率に強さを足す)
- **E-16 MOD のタグと冒涜の陣営は poe2db に合わせる** (`htc/poe2db-tag-fixes.json`)。poe2db を取り直したら照合を回す。 — 有効 / 10-18 v0.1.572、`docs/reviews/2026-10-18-tag-audit.md` / 外の正解: `audit-poe2db-tags.mjs --check` (控えに無い食い違いが 0)
- **E-17 → E-11a (基本動作) を見る。** エッセンスで付けた系統に、後から骨・高貴・カオスで同じ系統は付かない。エッセンスだけの決まりではない。 — 有効 (11-02 に E-11a へまとめた) / メモ poe2-craft-rules-confirmed / 見張り: golden
- **E-18 フラスコ・チャームはエンジンに足さない。** (貼り付けでは「未対応」) — 有効 / オーナー 10-20
- **E-18a カレンシーで付かない MOD (創生の樹・ハンドラップ専用) は、置き場の重みが 0 でどの手の候補にも出ない。** MOD としてはあるので、MOD の一覧 (`modListFor`) には別の節 (group `special`) で並べ、手で付ける (指名) 時だけ付く。見分けはデータのタグ (`genesis_tree_*` ほか) と置き場 `pools.special`。グラスピングメイルの暗黙が足す分は E-13。 — 有効 / poe2db (創生の樹の MOD はクラフトの置き場に無い) / 確かめ: MOD の一覧の節
- **E-18b ジュエルにノーマル (白) は無い。** 新品はマジック (MOD なし) から (`freshItem`・始めの MOD の `startFrom`)。白のジュエルにはノーマルに打つ手 (変成・錬金など、対象のレアリティを持つ手) を打てない (`spec/judge` の targetBlock、理由「ジュエルにノーマル (白) は無い」)。外の正解 = poe2db のベース 1 つずつのページの `Mods.enable_rarity`: ジュエル 9 種 (ルビー・エメラルド・サファイア・ダイヤモンド・タイムロスト 4 種・タイムレス) は magic, rare, unique、ほかの装備は全部 normal から (26 種類を全部見た。フラスコ・チャームは normal, magic, unique)。 — 有効 / オーナー 11-14「③A」(ブラック 111 経由) / 外の正解
- **E-18c 創生の樹のベース 13 個と割れた湖のベース 8 個に白・マジックは無い。新品は MOD なしのレアから。** 創生の樹 13 個 = 指輪 Biostatic・Vitalic・Mnemonic・Kinetic・Oneiric・Grasping Ring・Breach Ring・Refined Breach Ring、帯 Forking・Invoking・Sinew・Stalking Belt、鎧 Grasping Mail。割れた湖 (Fragmented Mirror) 8 個 = Dusk・Gloam・Penumbra・Tenebrous の Ring と Amulet (`spec/judge` の `RARE_START_BASES`)。E-18b と 1 つの表 (`startRarityOf` = ジュエルはマジック・21 個はレア・ほかはノーマル) で、新品 (`freshItem`)・始めの MOD (`startFrom`) は頼まれたレアリティが表より下なら表のレアリティに上げる (`liftRarity`)。打てない手で止めるのはジュエルの白だけ (E-18b のまま、21 個は始まりの品だけ)。エミュ・シミュ・デイリーの新品は `freshItem` / `startFrom` を通るので画面のコードは替えない。poe2db の `enable_rarity` では 21 個も白ありの扱いなので、外の正解は公式トレード (経緯は history)。創生の樹の首飾り Absent・Corona・Lament・Portent Amulet はノーマルからある (トレードに白あり) ので入れない。Twisted・Distorted・Pearlescent Amulet もノーマルから。 — 有効 / オーナー 11-20「A」(MOD なしのレアから、ブラック 142 経由) / 外の正解: 公式トレード (Forbidden Rites・オフライン込みで 21 個とも白・マジック無し)
- **E-18d ユニーク専用のベース 16 個はベースの選びに出さない。** Veridical Chain・Warding Quarterstaff・Twisted Wand・Runic Fork・Aberrant Sledge・Venerable Defender・Heartwood Shortbow・Perching Staff・Tethering Bands・Primal Markings・Ancient Mail・Ancient Leggings・Ancient Visor・Ornate Ringmail・Tenebrous Crown・Glacial Fortress (`services/items/base-catalog.ts` の `UNIQUE_ONLY`・`isUniqueOnlyBase`)。白・マジック・レアの品がゲームに無いので、エミュ・シミュのベースの選び (`baseCatalog`) から外す。ヴェリシウムで作るベース (Runeforged・Runemastered) は前から出さない。作りは選びから外すだけ (貼り付け・保存した物は止めない)。 — 有効 / オーナー 11-20「ユニークはA」(ブラック 142 経由) / 外の正解: poe2db のベース 1 つずつのページ (中の名前がユニーク用・使うユニークが 1 つ・Starlit Ore などから作る)
- **E-19 コラプトで付く・変わる MOD と値の幅はエンジンが 1 か所に持つ** (`services/mods/corruption.ts` + `corruption-mods.json` ← `scripts/build-corruption-mods.mjs`、poe2db から)。 — 有効 / オーナー 10-20

### カレンシーの動き (全般)

- **E-20 カレンシーとお告げは説明文の分解で動かす。** 対象・動作の部品 (`setRarity`・`add`・`remove`・`addUnrevealed`・`reroll`・`fracture`・`quality`・`socket`/`augment` ほか)・制約で書き、お告げは `OmenEffect` (部品への修飾) で書く。カレンシー固有の処理・部位の例外を書き足さない。 — 有効 / ADR-004 (2026-10-14) / 見張り: `tests/currency-spec-golden.test.ts`
- **E-20a (基本動作) 土台は「付ける・消す・入れ替える」+「性質を変える」+「値」の 1 か所。打つ処理・確率の表・数え上げ・プレビュー・スパムは同じ土台を呼び、乱数で 1 つ選ぶか・全部の枝に分けるか・光らせるかだけが違う。** 置き場: — 有効 / オーナー 11-07「モッドを追加する挙動、消す挙動、入れ替える挙動…同じところを参照しないとイタチごっこなるで」 / 見張り: `tests/step-outcomes-all/` (数え上げ = 打った結果)、held-odds-parity
  - 手の種類: `spec/action-class.ts` の `actionClass(部品の並び)`・`actionClassOf(data, item, 鍵, お告げ)` → add / remove / replace (消してから付ける・発現) / property / values。鍵の文字 (`kindOf`) で振る舞いを分けない
  - 候補・枠・側: `spec/basis.ts` の `removalOf` (消える候補: 固定以外・お告げの側・削減・光・完全エッセンスの側・上限超え E-25)・`addCandidatesOf` (付く候補: 空きのある側 ∩ お告げの側・触媒の重み・打つ前の枠 E-30a)・`boneSlotOf` (骨の枠: 印・空き・満杯の側を消す・上限超え)・`addSidesOf` / `removeSideOf` (側)
  - お告げの層: E-27a
  - 鍵の読み: `key.ts` の `parseKey(鍵)` (`essence:<段>:<id>`・`essence:breach`・`reveal:N[:reroll]`・`qset:` などの手で決める欄・触媒・感情)。`kindOf` は `parseKey(鍵).kind`
  - 打てるかの判定: `spec/judge.ts` (`stateBlock` と、まだ説明文に移していない手を振り分ける `applyCurrency` の頭が `itemStateBlock`・`lockedStateBlock`・`removedOmenBlock` を共有)
  - 例外 (土台に乗らない) は 2 つだけ: **ヒネコラ** (結果を見てから使うかを選ぶ旗、消える決まりは E-79) と **神** (値の振り直し。エンジンでは `reroll` の部品で土台、数え上げ (`stepOutcomes` の外) とシミュの木 (値が箱の鍵に入らない) だけが例外)。準例外 5 (同じ軸の仲間・専用の数え上げがある): 聖別・発現・カタリスト n%・削減の差し替え・無限のエッセンス
  - 手ではない (土台に乗せない): 指名 `force:`・スパムの置き `spam:`・手で決める欄 (`qset:` ほか)・解呪 / サルベージ・シャード・鑑定・宝飾職人・ヴァールの道具・鏡・抽出・`unrune:`。`applyCurrency` から外さない: 指名はエミュの「付ける」とテストの手順 (`tests/fixtures/plan-essence-crit-spear.json`) が今も使い、鑑定・解呪・宝飾職人は動画の手順 (`video/data/briefs/act_*`・`video/data/results/act_*`) にある。遊ぶ人の保存・共有の URL にある手は数えられない
- **E-21 打てるかは乱数に関係ない条件だけで決める。** 部位・レアリティ・コラプト・空き枠・お告げの前提など。こちらで上限・下限を足さない (ゲームの文にある上限だけ)。打てるかの判定は `spec/judge.ts`、聞く口は `useReason`。 — 有効 / G-02、オーナー 10-12・10-20 / 見張り: golden、`tests/item-classes.test.ts`
- **E-22 説明文に書いてある効果はそのまま発動、書いていない所はランダム (候補から等しく)。** 付く物は重み (E-11f・E-62)、説明文に無い選び方 (消す物・固定する物・並んだ時・選べる能力値) は候補から等しく。E-30・E-33・E-41・E-50・E-61・E-66 の「等しく」はこれ。 — 有効 / オーナー 10-16「普通なんも書いてなかったらそのまま効果発動、書いてないやつはランダム」 / 外の正解: CoE
- **E-22a (基本動作) 固定 (フラクチャー) した MOD は、消えない・振り直されない・置き換わらない・元素も変わらない。** 消す手 (カオス・消去・パーフェクトエッセンス・合金・骨の満杯・腐食のお告げ・液化した感情)・振り直す手 (神・聖別)・置き換え (深淵のエッセンスの印・骨の印)・元素を変える手 (フラックス・アルダーのルーン) に同じで、例外なし。消す手の候補が固定だけなら、消せる物が無いとして各手の行どおり (打てない / 消さずに付ける)。E-34・E-35・E-52・E-61 の「固定以外」はこれ。 (`removeOne` (stage-draw.ts) ほか `!m.fractured`) — 有効 (コードは前からこの動き) / 用語集 Fracture「locking it in place」、オーナー 11-02「今の挙動でいいはず」 / 見張り: golden
- **E-23 決まりで弾かれたら不成立。カレンシーは減らず、ゲームと同じ文で理由を返す (日本語・英語の両方、`tr(ja, en)`・spec の `reason`)。** 打てるかの判定 (E-21) で止まる物も、打った後に乱数に関係なく弾かれる物も同じ。 — 有効 / メモ feedback-game-rules-as-written、G-04 / 確かめ: エミュの画面
- **E-24 → E-11e (基本動作) を見る。** 枠の上限 (マジック 1・1、レアは `limitOf`、ジュエルのレア 2・2 は `jewel-bases.json` の limits)。 — 有効 / メモ poe2-craft-rules-confirmed、ジュエルは CoE beta の部位の affixes 4 / 見張り: golden
- **E-25 上限を超えた側の MOD を消す手 (カオスなど) に当たったら手ごと不成立 (オーブも減らない)。** 反対の側に空きがあっても同じ。`remove` の制約として書く (`overLimitVoids`)。骨も上限を超えた側には付かない: 左右のネクロマンシーで決めた側が上限を超えていれば打てない (理由の文あり)、お告げ無しで両側が埋まっていて当たった側が上限を超えていれば手ごと不成立 (`addUnrevealed`、確率の表 `boneOdds` もその側を数えない。アビサルロードの紋章の置き換えは別)。同じ手の中で消えて上限が下がる時は E-30a。判定は土台の 1 か所 (`spec/basis.ts`: 消す手 = `removalOf` の `voids`、骨 = `boneSlotOf` の `over`) で、打つ処理・確率の表・数え上げ (`stepOutcomes`)・プレビュー (`previewUse`) が同じ物を呼ぶ。プレビューも上限を超えた側の MOD を光らせない。経緯は記録の紙。 (骨はオーナー 11-05「ジュエルでMOD超過してかつN側プラ1消えてたら冒涜かからんぞそもそも指定したがわに」= ゲームの事実) — 有効 / オーナーがゲームで確認 10-14 / 確かめ: ジン 11 本目の調べ (10-26、直しなし)
- **E-26 聖別済みの品には何も打てない。** 品質・カタリスト・オーブ・お告げ・エッセンス・骨・ルーンの差し替え・品質 / アイテムレベルの欄も止める。通すのは聖別の数値の帯・鏡・抽出・解呪・サルベージだけ (`apply-currency.ts` の入口、`SANCTIFIED_REASON`)。 — 有効 / オーナーがゲームで確認 10-22 / 見張り: golden
- **E-26a (基本動作) コラプトした品にはカレンシーを打てない。** 通すのは、コラプトした品が対象の手 (発現、コラプトの後にはめられるルーン・ソウルコア = E-77、棚に無いヴァール系の手 = E-29a) と、状態を問わない手 (E-26b) だけ。理由の文は「コラプトしたアイテムには使えない」。 (`spec/judge.ts` の `stateBlock`・CurrencySpec の `allowCorrupted`・`FOR_CORRUPTED`) — 有効 / 用語集 Corrupted / 見張り: golden
- **E-26b (基本動作) 壊れた・処分した・ミラーした・未鑑定の品にはどの手も打てない。** 鏡と抽出だけは品の状態を問わない (`ANY_STATE`)。未鑑定は鑑定だけ通す。判定は説明文で打つ手と、まだ説明文に移していない手で同じ 1 か所 (`spec/judge.ts` の `itemStateBlock`・`lockedStateBlock`)。 — 有効 / 説明文 (ミラー化したアイテムは変更できない) / 見張り: golden
- **E-27 お告げは打っても外さないのが既定。** 反対のお告げの掛け替え (`OMEN_EXCLUSIVE`) と、同じ組が両方入っている物を打つ時の読み替えは E-27a。 — 有効 / オーナー 10-18、読み替えはブラック 56 11-07 / 見張り: held-odds-parity
- **E-27a (基本動作) お告げは単体では動かず、掛かる手の動きを変える物。全部 1 つの層 (`spec/omen-layer.ts`) で、正は各 spec の `OmenSpec` のデータ。** 掛かる手 `appliesTo`・効き目 `effect`・一緒に効かない組 `exclusive` (左右の高貴・抹消・消去・結晶化・ネクロマンシー、勢力 3 つ)・上書き `supersedes` (光 → 左右の消去、E-68)・効かない状態 `idleWhen` (紋章のある骨のネクロマンシー、E-67)・単体 `alone` (腐食)。今効くお告げは `omensOfKind` の 1 か所で、打つ処理 (`planSpec`)・棚 (`omensFor`)・一言 (`omenNoteOf`)・確率の表・数え上げが同じ物を見る。画面で置く時は `toggleOmen(持っているお告げ, 掛ける物)` 1 本で掛け替える (同じ組の前の方を外す = 片方しか持てない、E-27)。同じ組が両方入っている物 (保存済みのレシピ・手順) を打つ時だけの読み替えとして、表 (`ALL_OMEN_SPECS`) の先の 1 つだけが効いて減る (左 > 右、ウラマン > アマナム > クルガル。光 > 左右の消去)。名前で指すお告げは定数 `OMEN_KEY` (`spec/omen-keys.ts`)、側のお告げは `omenFor(手の種類, 側)`、勢力のタグは `FACTION_TAG` (どれも OmenSpec から作る)。棚の並び `OMEN_FOR` は見せ方の表で、集まりが `appliesTo` と同じかを見張る。 — 有効 / オーナー 11-07「お告げはそのままカレンシーの性質を変えるもので、それ単体では機能しないからお告げは全て共有でいい」/ 見張り: `tests/omen-layer.test.ts`、held-odds-parity
- **E-28 ヴァールのオーブ・可能性のオーブは無い。足し直さない。** 残すのはヴァールのエンチャントの表と `applySanctify` (生贄・インフューザー・聖別のお告げが使う)。古い手順にあれば「まだ使えない」で飛ばす。ヤールのマックス・アーキテクトオーブ (動画に出る新しいヴァール系) も棚には足さない (アーキテクトオーブは古い手順の再生用に `apply-extra.ts` にだけある = E-29a)。 — 有効 / オーナー 10-13・10-16・11-05「ヴァール系は足さない」 / 確かめ: 棚に無い
- **E-29 棚に無い手 (ルーンを外す・解呪・サルベージ・宝飾職人・鑑定・ヴァール系の道具) は説明文の分解に移さない。** 古い手順の再生のためだけに残す。 — 有効 / ADR-004 の進み具合 10-17
- **E-29a 棚に無い手の中身は `apply-extra.ts` の 1 か所で、確率の公開されていない物は仮の値。** 生贄のオーブ 3 種 (レアのコラプトのエンチャントを上げ、MOD を等しく 1 つ消す)・アーキテクトオーブ (コラプトした装備を変えるか壊す、壊れる 50% = `ARCHITECT_DESTROY_P`)・ヴァール培養のオーブ (コラプトしたユニークを同じ種類の別のユニークへ)・ヴァールサイフォナー (コラプトしたレアの宝飾品にキル閾値、1 品 1 回)・カランドラの鏡 (ミラーした写し、以後何も打てない = E-26b)・抽出のオーブ (装備を壊してオーグメントを取り戻す)・ヴァールのインフューザー (E-74)。手順の再生では、確率で分かれる物は手の `outcome` で結果を指名できる。ヒネコラは E-79。 — 有効 / 説明文 (クライアントの currency-hover)、50% は poe2wiki / 確かめ: 手順の再生
- **E-29b 始めの状態 (手順 JSON の start = `StartSpec`、エンジンの `startFrom`) は 2 通りで MOD を付ける。`mods` (指名) はその時点で乱数で付きうる物だけ (付く MOD の指名 pick と同じ候補、強さの下限は無し、付かなければエラー)。`placed` (置く) は付きうるかを問わず、段 (添字)・値・印 (フラクチャー・冒涜・クラフト MOD) のまま置く = エッセンス・完全なエッセンス (合金)・ルーンの池・冒涜・クラフトの MOD もそのまま。** 置くのは完成形の品 (`placeMods` の指名の手で付けた物) を工程なしで写すためで、品の決まりは作った側が守った物をそのまま使う (置く時に枠・系統・上限を見直さない)。順はソケット → ルーン → 置く → 指名 → 品質 → 暗黙。`placed` がある時はソケットの数をベースの規格外の数 (E-76a) で止めない (ルーンのアストリッドの創造性などで増えた数のまま)。`implicit` (暗黙の値の振りの種 `rollSeed`・振り直した回数 `implicitRoll`・手で決めた値 `implicitFixed`) と品質 (`quality`・`qualityTag`・`catalystQuality`) も渡せる。品から全部を作るのは `startSpecOf` (置く MOD は `placedOf`)。手順 JSON に入るので 1 手戻す・共有の再生・CLI も同じ品から作り直せる。`placed` を書かない手順は前と同じ。 (`run-plan.ts` の `startFrom`・`placeStartMods`) — 有効 / オーナー 11-17「完成形につく奴全部エミュに対応したらいい」(ブラック 132 経由) / 確かめ: 台本でシミュの 37 本の完成形を置いて品が札と同じか

### オーブ

- **E-30 カオス = 消す + 付ける (別々の部品)。** 消した後に空きがある側 (両側が候補) から重みで付ける。どこにも空きが無ければ付かない。消した MOD と同じ物 (同じ段) もまた付きうる。`replace` の部品は作らない。上級・完全のカオスの段の下限は E-11d (35 / 50)。空きの数え方は E-30a。 — 有効 / ADR-004 の決め 2 (10-14)、リサーチ長が CoE で確認 10-26 / 外の正解: CoE
- **E-30a (基本動作) 1 つの手で消してから付ける時、付ける側の枠は打つ前の品の上限で見る。** 消えた MOD で上限が下がっても (ルーンの効果 % を足す合金でセールの凱旋の +2 が +1 に、ジュエルの侮蔑の +1 が消える)、その手は打つ前の上限で付け、超えた分は残る (上限を超えた状態)。次にその側の MOD に当たる手は E-25 で不成立。カオス・骨 (E-61)・パーフェクトエッセンス・液化した感情・確率の表に同じ。判定は `room(item, side, limitFrom)` (stage-core.ts) の 1 か所で、手の部品は打つ前の品 (`PartCtx.before`)、確率の表は `addCands` の `before` を渡す。上限は打つ前と今の大きい方 (同じ手の中でレアリティを上げる変成・王者・アルケミーは今の品の枠)。シミュの数え上げ (sim-engine の outcomes.ts の walk = stepOutcomes、木の枝・配置) も同じく打つ前の品で見る。経緯は記録の紙。 — 有効 / 要望 fd1bed1a、オーナー 11-05「確かに冒涜が可能ならカオスも可能ではそもそも」 / 外の正解: オーナーがゲームで確認 11-05 (サフィ満杯の品にカオスを打って合金が消えた時もサフィに付く)
- **E-31 大いなる高貴のお告げは 2 つ付ける。2 つ付く空きが無い時は使えない (左右の高貴のお告げと重ねた時はその側に 2 つ)。** 前提はお告げの limits の openSlot n=2 (judge.ts)、棚の一言は omens.ts。空きが 1 つでも打てて 1 つだけ付く (CoE rollAffixes) のは 12-06 にやめた。 — 有効 / オーナー 12-06「偉大のお告げはつかない場合は使用不可２MOD絶対つくときに空いてないとダメ」
- **E-32 触媒の高貴のお告げは品質の倍率 1 + 0.2 × 品質 (20% 超は +0.12 / %)。大いなる高貴と重ねると 2 つとも重くなる。** 使うのはカタリストの品質 (`catalystOf`) で、打つと全部使い切る (`spendCatalysing`)。カタリストの品質が 0 の品には、このお告げを掛けた高貴は打てない (制約 `hasCatalystQuality`)。グラスピングメイルの欄は E-71。 — 有効 / CoE exaltedParams / 外の正解: CoE
- **E-33 削減のお告げは一番低い MOD レベルを消す。並んだら等しく。未発現の枠は MOD レベル 1。** — 有効 / CoE poe2_chaos、poe2wiki 0.3.1 / 外の正解: CoE
- **E-34 神のオーブは固定以外 (E-22a)・未発現以外の値を振り直す。暗黙の値も、ユニークも振り直す。** — 有効 / オーナー 10-08・10-12 / 見張り: golden
- **E-35 聖別は振り直してから 0.78〜1.22 倍。段の上限を超えることもある。** 値の計算の順は 素の値 → 聖別 → 品質 (取引所の実物で +6 が出る順)。倍率は 0.01 刻みの一様 45 段で、画面の確率は `sanctifyChanceAtLeast(k)` (×1.10 以上 = 13/45)。打つ前の見本は `sanctifyPreview(data, item, k)` = 聖別が触る MOD (フラクチャー・未発現は除く) を今の値 × k にして文も作り直す。振り直さず、item も変えない (入口は engine.ts)。 — 有効 / 倍率の幅は poe2wiki (Omen of Sanctification)、振り直してから掛ける順は CoE、オーナー 10-17・10-21 / 外の正解: 取引所の実物
- **E-36 消去はノーマルに打てない。未発現の冒涜も普通の消去で消える。** — 有効 / CoE rarity_not_normal、オーナーがゲームで確認 10-08 / 見張り: golden
- **E-37 変成・増強・王者・高貴は説明文どおり: 変成 = ノーマル → マジックにして 1 つ、増強 = マジックに 1 つ、王者 = マジック → レアにして 1 つ、高貴 = レアに 1 つ。** 付く側と候補は E-11f (お告げは E-11g・E-31・E-32)、数は E-11e (増強・高貴は空きが無ければ打てない、変成の枠 0 は E-11e の例)、段は E-11b・E-11d、系統は E-11a、置き場は E-10a。この 4 つに固有の決まりは無い。 — 有効 / 説明文 (クライアントの currency-hover = poe2db、`tests/currency-spec-orbs.test.ts` が写しを確かめる) / 見張り: golden
- **E-38 アルケミーのオーブはノーマルかマジックに打てて、MOD を全部消してレアにし、4 つ付ける。マジックに打っても元の MOD は残らない。** 4 つは E-11f の付け方を 4 回 (枠は E-11e、置き場は E-10a)。段の下限は無い。 — 有効 / オーナー 11-02「基本データベース通りの挙動でおｋ」(K4)、0.3.1 パッチノート「the original modifiers are not retained」(要望 ㉞-1) / 外の正解: poe2db の説明文「Upgrades a Normal or Magic item to a Rare item with 4 random modifiers」(11-02 に読み、コードの文と同じ) / 見張り: golden
- **E-39 祝福のお告げを掛けた神のオーブは、暗黙の値だけを振り直す。明示 MOD は変わらない。振り直せる暗黙 (値に幅のある物) が無ければ打てない (E-23)。** (`implicitOnly`) — 有効 / 説明文「Divine Orb will only reroll Implicit Modifiers」、オーナー 11-02「今の挙動でいいはず」 / 見張り: golden

### フラクチャー

- **E-40 フラクチャーはレアで MOD 4 つ以上、固定は 1 つの品に 1 つまで。固定のある品・CanBeFractured でない部位には打てない。** 4 つの数には固定済みも入る (E-42 と同じ `allMods`)。打つたびに固定済み以外 (E-41) から等しく 1 つ。エミュの MOD を付けるのフラクチャー・右クリックも 1 つまで。シミュの木・デイリーの始め方も 1 つ。 (`modsAtLeast` 4・`noFractured` = `hasFractured`・`fracturableClass`、候補は `fractureCandidates`) — 有効 / 説明文、オーナーがゲームで確認 10-08 (1 つ)、オーナー 11-16「フラクチャーは今と同じ1つまで」・11-23「おススメでおk」で 1 つに決めた (前の 2 つまでの道は history/engine.md の E-40) / 見張り: golden
- **E-41 選ぶのは対象から等しく 1 つ。未発現の枠と冒涜で付いた MOD (冒涜専用でも一般 MOD でも) は選ばれない。クラフト・エッセンスの MOD は固定できる。** (`unfracturable`) — 有効 / オーナーが 24 回打って 0 回 (10-10)、CoE EmulatorManager.fracture (CoE は発現済みも選ぶので違う) / 外の正解: オーナーのゲーム
- **E-42 「MOD 4 つ以上」に数えるのはフラクチャーできる MOD (E-41 で選べる物) だけ。固定は選べる MOD (E-41) から等しく。** 未発現の枠・冒涜の MOD は数えず、普通 3 + 冒涜 1 には打てない (理由の札「フラクチャーできる MOD が 4 つ以上要る」)。(`modsAtLeast` の `fracturable`、選ぶのは `unfracturable` を抜いた物) — 有効 / パッチノート 1.0.0「Fracturing Orbs can now only be used on a Rare item with at least 4 Fracturable Modifiers (previously 4 Modifiers).」 / 見張り: `tests/desecrated-fracture.test.ts`
- **E-43 (1.0) フォージマーク・ブラッドマークの素材は、レアの品でプレイヤーが選んだ MOD 1 つを印の MOD (固定) に置き換える。他の MOD は触らない。** 素材 6 種と対象: クリムゾンアイアン / ブラッドヴァイアル・オブ・コマキ = 武器・矢筒、スカーレットハイド / エルドラ = 防具・ベルト、ヴァーミリオンゴールド / リスヴァ = アミュレット・指輪 (名前は英語の仮、currency-hover-ja.json に出たら差す)。フォージマーク (前の 3 つ) は品のアイテムレベル 64 まで、プレ・サフィックスどちらも選べる。ブラッドマーク (後の 3 つ) は選べるのはサフィックスだけで「MOD レベル 65 以上」(どちらの MOD かは E-43a)。選べない MOD = 固定・未発現 (E-41 にならう)。コラプトの品には打てない (E-26a)。付いた MOD は固定 (フラクチャー) なので、後にフラクチャーのオーブは打てない (E-40 `noFractured`)。E-40 の「MOD 4 つ以上」は印の札に無いので見ない (E-21)。**付く MOD は仮 = 選んだ MOD と同じ物 (同じ MOD・同じ段・同じ値) がそのまま固定になる** (本物は「ランダムな Fractured MOD」で中身は poe2db に無い)。品ごとの pool (`marks-100.json` の `pool: [{ modId, w }]`) を入れた品は仮をやめ pool から重みで引く: 選んだ MOD と同じ側、残りと同じ系統は付かない (E-11a)、段は条件に合う段から等しく (E-22)。選ぶ MOD は手のキーに持たせず、カオスの指名と同じ `hint.remove` (MOD の id か系統)。MOD を選ぶまでは棚の判定では打てる扱い。開発版だけ (スイッチ `mark100`、棚の鍵は `markKeys`、閉じている間は空で打てない)。(`apply-mark.ts`・表 `marks-100.json`) — 仮 (⑦ の 7) / poe2db 1.0 の素材の札 (リサーチ長 12-09 の取り込み、文は `marks-100.json` の text)・公式パッチノート (固定)・オーナー 12-09 OK (案 docs/org/emulator/notes/2026-12-09-e43-forge-draft.md、仮の結果は案 ア) / 見張り: golden (閉じている時に変わらない)
- **E-43a (1.0) 印の分からない決まりはスイッチ 5 つで置く (`marks-100.json` の `rules`、既定はオーナー 12-11 にゲームで確かめて決め直す)。** S1 `markMaxPerItem` 1 つの品の印の数 = **1** / 制限なし (null)。S2 `markOnFractured` 固定がもうある品に付くか = **付かない** (false) / 付く。S3 `markDesecratedTarget` 冒涜で付いた MOD を選べるか = **選べない** (false) / 選べる。S4 `bloodMinLevelOn` ブラッドマークの MOD レベル 65 以上が指す物 = **選んだ MOD** (chosen) / 付く MOD (rolled)、pool が空の仮の間はどちらでも選んだ MOD で見る。S5 `markApplyAt` 印が付く時 = **素材を使ってすぐ** (use) / 作業台の作り直しの時 (bench、作業台の手がエンジンに無いので打てない)。S2 が付かないなら 1 つ付けた品には S1 によらず 2 つ目は打てない (S1 が効くのは S2 が付くの時だけ)。印の MOD は `StageMod.mark` を持つ (S1 の数え)。差し替えは `setMarkRules` (開発版で読みを試す・確かめ用)。(`apply-mark.ts` の `markRules`・`markBlock`・`markTargets`) — 仮 (⑦ の 7) / 既定の理由は案の紙の 3 / 見張り: golden

### エッセンス

- **E-50 無限のエッセンスは筋力・器用さ・知性のうち付いていない系統から等しく 1 つ。** 「付いている」は E-11a どおり、どの付け方で付いた物も数える。全部付いていれば打てない。 (`infiniteChoices`) — 有効 / オーナー、CoE poe2_essence
- **E-51 パーフェクトエッセンスは、付ける側が埋まっていれば必ずその側から 1 つ消してから付く。** (`remove` の `side` = エッセンスの MOD の側、埋まっている時だけ) — 有効 / オーナーがゲームで確認 10-14 / 見張り: golden
  - **1.0 では、迅速の合金はベルトに付く物が無くなり打てない** (ベルトの「フラスコは毎秒 0.75〜1 チャージを得る」の行を置き場から外す。別の MOD に替わるかは poe2db の 1.0 の取り込み待ち)。(`apply-essence.ts` の `GONE_IN_100`) — パッチノート 1.0.0「Swift Alloy no longer grants Flasks gain 0.75-1 charges per second when used on Belts」
- **E-52 深淵のエッセンスは、消せる MOD (固定以外、未発現の冒涜も含む) から等しく 1 つ消して (ふつうのパーフェクトエッセンスと同じ。未発現の冒涜を必ず選ぶのではなく、残れば印と並ぶ)、印は消した後に空いている側から等しく 1 つに付ける (消した側とは限らない。例: プレ 3・サフィ 2 でプレが消えれば印はプレ・サフィ半々、サフィが消えればサフィ)。左右の結晶化のお告げは消す側だけを決め、印の側は同じく消した後に空いている側から等しく。消せる物が無ければお告げの側、お告げが無ければ空いている側から等しく。発現済みの冒涜があると打てない。固定した印は置き換えない。** (`noRevealedDesecrated`、ABYSS_ESSENCE_SPEC (essence-specs.ts)・addEssence の removedSide (parts.ts)、シミュの木は印の側で 2 枝 (sim-engine/outcomes.ts の rollStep)) — 有効 / オーナーがゲームで確認 10-16 夜・10-17 (発現済みで打てない)、オーナー 11-06「いれかわんねぇよ」(要望 2fa614e4 のゲームの写真 = 紋章と未発現の冒涜が並ぶ)、説明文「Removes a random modifier」、印の側はオーナー 11-25「先に消える→ロード先をサフィかプレランダムで付くって挙動だね」(お告げの時はブラックの読み) / 見張り: golden
- **E-53 → E-10a (置き場) を見る。** エッセンスの MOD は冒涜 (発現) では付かない (発現の置き場に無い)。 — 有効 (11-02 に E-10a へまとめた) / オーナー 10-18
- **E-55 レッサー・普通・大いなるエッセンスはマジックだけに打てて、レアにしてエッセンスの MOD を 1 つ付ける。** 付く MOD は手と部位ごとに決まった 1 つ (E-10a)、付く側はその MOD の側 (マジック → レアなので空きはある)。レアにはパーフェクト (E-51)。系統は E-11a、アイテムレベルは E-11b の例外、クラフト MOD の数は E-11h。 (`ESSENCE_SPEC`) — 有効 / 説明文「Upgrades a Magic item to a Rare item, adding a guaranteed modifier」、オーナー 11-02「今の挙動でいいはず」 / 見張り: golden
- **E-56 前の手で同じ系統の普通の MOD が付いている時、エッセンス / 合金で付く段と比べて「付く / 飛ばす / 塞がる」を決める (合金もエッセンスと全く同じ)。** 普通の MOD = クラフト MOD (エッセンス・パーフェクト・合金で付いた物) 以外。同じ系統が無い = 付く。系統が全部、MOD レベルがエッセンスの段と同じか上の普通の MOD で埋まっている = 飛ばす (その手は打たない。外れの枝も、パーフェクト・合金の「1 つ消す」も起きない)。それ以外で被る (低い段・クラフト MOD) = 塞がる。系統を 2 つ持つ MOD は片方でも塞がれば塞がる。無限のエッセンスは段を比べず、付いていない能力値が残れば付く・無ければ塞がる (E-50)。打てるか (クラフト MOD の数・結晶化のお告げの側など) は別で `useReason` (「付く」でも打てない事はある)。ゲームでは同じ系統があれば打てない (E-11a) ままで、これは木の枝の分け方の決まり。木の扱いは E-100 (木は系統が被るかだけこの関数に聞く)。 (`essenceTierVerdict` = { verdict, families (当たった系統) } (apply-essence.ts)、段は `essenceTierIndex`) — 有効 / オーナー 11-08「他OK」(シミュ部長の案「同じ族の普通の MOD がエッセンス / 合金で付く段と同格以上なら手を飛ばす、低い段なら塞がる、2 つ付く物は片方でも被れば塞がる、合金も同じ」) / 外の正解: poe2db (アミュレットの受けたダメージをライフで回収 30・44・56・68・79 とヒステリーのパーフェクトエッセンス 68、火耐性 …・48・60・… と大いなる絶縁のエッセンス 60、手袋 (器用さ) の攻撃速度 1・22・37・60 と適応の合金 25)
- **E-57 2 行のクラフト MOD (エッセンス・合金) の値の無い固定の行の数は、段の幅に入っていない。数として要る時は、その数の 1 点の幅を段の幅の後ろに文の順で足した写しを使う。** 例: 合金 Celestial Alloy「+# to maximum Mana / +1 to Level of all Spell Skills」の +1。対象は段に能力値を持たず、値の行 (#) の数 = 段の幅の数の MOD の、数が 1 つだけの行。写しは解き方の中だけで使い、出す時は元の MOD と元の値の数に戻す (品に付く MOD・打った結果は元のまま)。使い手はシミュの貼り付けの読み (同じ能力値の一般 MOD と並んだ「+1」と「+4」の 2 行・足した「+5」の 1 行を説明する)。 (`fixedLinesOf`・`withFixedLines`・`realOfFixed` (fixed-lines.ts)) — 有効 / デイリー 11-25 の決闘のワンドの貼り文 (シミュ部長の頼み)、文はデータ (mods.json) どおり / 外の正解 (poe2db・ゲームの実物) とは照らしていない

### 骨・冒涜・発現

- **E-60 冒涜の MOD は 1 つまで。冒涜の MOD (未発現・発現済み) がある品には骨は打てない (置き換わらない)。** 先に消去などで消す。例外は E-69a (腐食のお告げ)。 (`oneDesecratedMod`) — 有効 / 説明文、オーナー 10-24「消さんと入れ替わらんやろ」 / 見張り: golden
  - 指名の手 (force:、始めの状態の窓・手で付ける窓) も同じ: 付いている冒涜は入れ替えず「1 つまで」で弾く。冒涜でしか付かない MOD を「そのまま」・エッセンスで付けるのも弾く。理由は `forceReason` (付け方のせいか = `way`)
  - **E-60c シミュの完成形も、出どころが冒涜の MOD は「冒涜」の印 (d) で付ける。** (付けられるかの判定 `goalBlock` と完成形の品の組み立て `placeMods`。✦ で付ける物は ✦ のまま、エッセンス・合金の物はクラフト MOD の印。「1 つまで」は上のとおり (2 つ目の冒涜の狙いは品に入らない)。ふつう・✦ で冒涜の MOD は付かないまま。経緯は記録の紙。) (`start-fracture.ts` の `flagOf`) — 有効 / オーナー 11-18「この画面で何故か冒涜MODがつけれない。冒涜だけはつけれるはず。フラクチャーは冒涜はできないからグレーアウト普通のMODとしてもつけれないからグレーアウトはおｋ」 / 外の正解: poe2db の冒涜の MOD (出どころ desecrated)
- **E-61 (E-11f の例外) 骨の側は重みで選ばない: 両側が空いていれば半々、片側だけ空いていればその側。両側が埋まっていれば固定以外 (E-22a) から等しく 1 つ消して、消した側に付く (側の確率 = その側の消せる MOD の数に比例)。** 満杯・空きは E-11e の枠の上限で見る (マジックは側 1 つずつ)。その側に出うる冒涜の MOD が 1 つも無い側は選ばない。左右のネクロマンシーで側を決めた時は E-11g、印がある時は印の側 (E-65)。 (`unrevealedPlan` (parts-unrevealed.ts)、確率の表は `held-odds.ts` の同じ分け方) 消して付けるのはカオスと同じ 1 手の入れ替え (枠は打つ前の品の上限、E-30a)。 — 有効 / CoE poe2_desecrate (写し coe-beta-package_poe2.js)、poe2wiki「If it removes a Prefix, it will add a Prefix」、オーナー 11-09「両方埋まってたら1つ消して1つ付ける カオスと同じ挙動だね」 / 外の正解: CoE / 見張り: held-odds-parity (11-09 に 1,000 回打った数は記録の紙)
- **E-62 発現の候補は 3 つ。冒涜専用 MOD の個数は 1 / 2 / 3 個 = 85 / 14 / 1 %、冒涜専用どうしの重みは全部同じ、同じ系統は 2 つ出ない。** 残りは一般 MOD から重みで (同じ系統は抜く)。ルーンの MOD はルーンを差していれば候補に出る。候補を作るのは `drawOffers` 1 つ。出うる MOD と段 (重み > 0) の一覧は同じ置き場から `revealPool` (シミュの発現の窓の灰色、10-30。見せ方は画面の紙)。 — 有効 / Reddit の指輪 563 回 (他の部位も指輪の比率、オーナー 10-10)、CoE getRevealPicks、オーナーがトレードで確認 10-20 / 見張り: held-odds-parity
- **E-63 冒涜専用 MOD とアイテムレベルは E-11b の例外の行を見る。打てる品の決まり: 噛み切られた骨はアイテムレベル 64 以下にだけ打てる (`GNAWED_MAX_ILVL`)。古代の骨は段の下限 40 で、E-11d どおりアイテムレベル 40 未満に打てない。** — 有効 / メモ poe2-craft-rules-confirmed、用語集 / 見張り: golden
- **E-64 骨の部位は item-classes から (`desecrationBoneFor`)。** セプターにも打てる (候補は一般 MOD だけ)。ジュエルは保存された頭蓋骨だけ。変質した鎖骨は装飾品だけ。 — 有効 / poe2wiki「Sceptres do not have exclusive desecrated…」、オーナー 10-11・10-14 / 見張り: `tests/item-classes.test.ts`
- **E-65 印から打つ骨は、深淵のエッセンス (E-52) で消された元の MOD の段のレベル L × 0.4 の四捨五入「以下」の段を候補から外す (ちょうども出ない = 段のレベル > round(L × 0.4) だけ出る)。** L は印が覚える (`StageMod.markFrom`、`markFloorOf`)。骨そのものの下限 (古代の骨の 40 など、E-11d) とは大きい方を取る。確率の表 (`held-odds.ts` の骨) も打つ処理 (`unrevealedPlan`) と同じ値を使う。印 (固定していない物) があれば必ず印を置き換える。消した MOD が無い印 (消せる MOD が無く空きに付いた印 = E-52、今のコードで打てる。L を持つ前の保存・URL・レシピの印) は下限なし。消したのが未発現の冒涜なら L = 1 (MOD レベル 1 の仮の物) で、下限は実質なし。アイテムレベルの式はどこにも使わない。例: L = 75 → 30 → 段のレベル 30 は出ず 31 以上、L = 79 → 31.6 → 32 → 33 以上。 — 有効 / オーナー 11-06「消された元の MOD のレベルだね参照」(四捨五入・未発現を消した印の L = 1・消した MOD が無い印の下限なしも同じ日のオーナーの言葉、ちょうども出ないはブラックの読み。経緯は記録の紙) / 外の正解: オーナーの言葉 / 確かめの台本: `scripts/_mark-floor-probe.test.ts`
- **E-66 勢力のお告げは候補 3 つとも勢力の MOD を保証、足りない分は一般 MOD。武器・宝飾品・矢筒に使える。勢力の MOD どうしは等しい確率。** — 有効 / 説明文「保証」、オーナーがゲームで確認 10-16 夜、CoE (部位の縛り無し・重み 1) / 外の正解: CoE
- **E-67 印がある時の骨では左右のネクロマンシーのお告げは使えない (減らない)。** (OmenSpec の `idleWhen: "abyssMark"`、E-27a) — 有効 / オーナー 10-17、CoE と合う
  - お告げの一言 (`omens.ts` の `omenNoteOf`) も、この効かない状態を今効くお告げの層 `omensOfKind` に聞く (印のある品では「紋章を置き換えるので効かない」)。経緯は記録の紙
- **E-68 光のお告げは冒涜で付いた物 (未発現・発現済み) だけ消す。光を使う時は左右の消去のお告げは使えない。** (OmenSpec の `supersedes`、E-27a) — 有効 / CoE getRemovableModifiers、オーナー 10-17 (CoE と違う方)
- **E-69 反響のお告げで発現の候補をもう 1 組引ける。腐食のお告げは説明文どおり枠いっぱい。** — 有効 / CoE reveal の reroll、説明文 / チェックリスト
- **E-69a 腐食のお告げを掛けた骨は、固定以外 (E-22a) の MOD を全部消し、枠いっぱいまで未発現を付けて、品をコラプトする。** 発現の候補は一般 MOD だけ (E-10a) で、骨の段の下限 (E-11d) は掛からない。ほかのお告げと一緒には効かず単体で効く (OmenSpec の `alone`、E-27a)。コラプトするので、後に打てるのは発現だけ (E-26a)。 (`desecrate-specs.ts` の `PUTREFY`) — 有効 / 説明文 (全てのモッドを置き換え、未発現の冒涜モッドを最大 6 個、コラプト状態にする)、poe2wiki (発現は普通の MOD だけ) / 見張り: golden

### 品質・触媒・その他

- **E-70 装備の品質カレンシーは 1 個で +1% か +2% (半々、アイテムレベルを見ない)。フラスコ +1、ジェム +5、既定の上限 20%。** (`QUALITY_STEP_ITEM_ROLLS` = [1, 2]) — 有効 / オーナー 10-17「1〜2 の完全ランダム」(CoE の ilvl の式とは違う方) / 見張り: golden
- **E-70a 品質の上限は既定 20%。「最大品質 +N%」の MOD が付いていればその分上がる (ブリーチのエッセンスで 40%)。ヴァールのインフューザーは上限を 10% まで超えられる (届く最大は 50%)。** 上限は品から数える (`stage-core.ts` の `maxQualityOf` = ベースの上限 + 付いている MOD の +N)。数は `htc/quality.ts` の `BASE_MAX_QUALITY`・`RAISED_MAX_QUALITY`・`INFUSER_OVER_QUALITY`。インフューザーは棚に無く (E-29a)、品質の欄で手で入れられる上限 `qualityFieldMax` も今は超えの分を足さない。上限を上げた MOD が消えても品質は下げない (MOD を消す手は品質に触らない、上限を変える欄だけが今の品質を上限に揃える)。超えた時のコラプトは E-74。 — 有効 / 説明文 (ブリーチのエッセンス・インフューザー)、オーナー 12-03 (ゲームの動き)「ブリーチエッセンスMODが消えると無くなるんだけど、その状態で品質を上げてから消すと品質は上限突破のまま」 / 見張り: golden
  - **1.0 では、ブリーチのエッセンスの「最大品質 +20%」はフラクチャー (固定) の MOD として付く** (クラフト MOD の印も付いたまま。固定なので消えず、品にもう固定があるのでフラクチャーのオーブは打てない = E-40)。(`essence-specs.ts` の `prepareEssence`) — パッチノート 1.0.0「Essence of the Breach now applies +20% to Maximum Quality as a Fractured Modifier.」
- **E-71 触媒は種類を変えると品質は 0 から (ほかの種類を置き換える)。使えるのは指輪・アミュレット・暗黙で使える物 (E-13) とジュエル (精製されたカタリスト)。** 伸びるのはその種類のタグを持つ MOD 全部 (グラスピングメイルでも指輪の MOD に限らない。説明文は「◯◯の MOD を強化する」で部位の縛りが無い、E-22)。 — 有効 / 説明文「Replaces other quality types」、CoE Item.addQuality、グラスピングメイルは 10-28 (poe2db に乗る MOD の記載は無く、説明文どおり) / 見張り: `tests/grasping-mail.test.ts`
  - 「この品にこのカタリストで何 % まで入るか」(今の % = 違う種類なら 0・入る上限 = `maxQualityOf`・その種類でもう上限か) は `stage-core.ts` の `catalystRoom` 1 本 (入口 engine.ts)。打つ処理 (`spec/parts.ts` の catalyst)・最大まで打つ手 (`sim-engine/hand-effect.ts` の `catalystFull`・`fillCatalyst`) が同じ物を呼ぶ。
  - グラスピングメイル (E-13・E-71) はベースの品質とは別の欄 `catalystQuality` で、打てるかもその欄で見て、打つとその欄だけ 0 になる (ベースの品質は残る)。経緯は記録の紙。
- **E-71a カタリストの 1 個の品質の刻みは装備の品質カレンシー (E-70) と同じ。** 手順の再生だけは 1 手 = 1 個 = +1% で数える (`oneCatalyst`、同じ手順が同じ結果になるように)。上限は E-71 の `catalystRoom`。 (`spec/parts.ts` の `CATALYST_ROLLS`・`htc/catalysing-setup.ts` の `QUALITY_PER_CATALYST`) — 有効 / オーナー 10-17 (E-70 と同じ決め) / 見張り: `tests/step-outcomes-all/` (+1% / +2% の 2 枝)
- **E-72 品質で伸びた整数の値は切り捨て** (`quality.ts displayedValue`)。 — 有効 / オーナーの実物 10-18
- **E-73 液化した感情は付けられる側から等しくランダム。耐性はフラックスだけが変え、それ以外 (スキルレベル・エッセンスの物も) はアルダーが変える。表に無い MOD も兄弟の同じ段 / 同じ数値の一般 MOD の段として変わる** (`element-convert.ts`)。 — 有効 / オーナー 10-16・10-17
  - **1.0 では、軽蔑 (Potent Liquid Contempt・古代の物) で付く「プレフィックス / サフィックス +1 個」(系統 `MaxPrefixMaxSuffix`) はフラクチャー (固定) の MOD として付く** (消去で外せない)。(`parts.ts` の `addEmotion`) — パッチノート 1.0.0「The +1 Prefix Modifiers Allowed and +1 Suffix Modifier Allowed Jewel Modifiers granted by the Ancient Potent Liquid Contempt and Ancient Liquid Contempt are now considered Fractured Modifiers.」 / 見張り: `tests/jewel-video-flow.test.ts`
  - **1.0 のフラックス (オーナー 12-09 の仮・変わるかも。スイッチ無しの決まり)**: ① 変える耐性の MOD (今までの「全部」と同じ候補 = 固定・未発現でない、食う属性の耐性) のうち等しく 1 つだけをその属性の耐性に変える (値の位置・段の対応は今までと同じ変換表)。② その属性の耐性の MOD がもう付いている品には打てない (火耐性があれば火炎フラックスは打てない。数えるのは系統の名前に属性の言葉を含み Resistance で終わる物 = 火と混沌の耐性の冒涜なども、最大耐性・ミニオン・ジュエルの範囲の物は数えない。理由の札「同じ属性の耐性モッドがもう付いている」、棚の「使える物」から外れる)。説明文は 1.0 のデータまで前のまま。(`parts.ts` の `convertElements`・判定 `noSameRes`・`element-convert.ts` の `hasResOf`) — オーナー 12-09「フラックスはついてるMODのうち1つをランダムで選んでフラックスへ変換する。耐性は2個並ばない。（変更あるかも）」、パッチノート 1.0.0「Chilling, Blazing, Crackling and Void Fluxes now transform a single random modifier to their corresponding type, and can no longer create multiple modifiers of the same type.」
- **E-73a (E-11a の例外) 耐性のフラックス・アルダーのルーンで元素を変えた結果は、付いている MOD と系統が被ってよい。** 変えた先で同じ系統の MOD が付いていても止めず、両方残る (`convertByTable` は系統を見ない)。付く時の決まり (E-11a) とは別で、付いた後に元素を無理やり変える時だけ。 — 有効 / オーナー 10-10「耐性のフラックスで系統が被るのはあり」 / 外の正解: 公式トレード 11-02 (エッセンスの耐性と冒涜で出た同じ単体の耐性が並ぶ品)
  - 1.0 のフラックスは、変える先の属性の耐性が付いていると打てない (E-73 の 1.0 の行) ので、フラックスでは被らない。アルダーのルーンは今のまま
- **E-74 インフューザーで品質が上限を超えた時に、コラプトする確率は 25%。** 公式の値は無く、コミュニティの報告の値 (`INFUSER_CORRUPT_P`)。 — 有効 / オーナー 10-12「25% と言われてる、説明でコミュニティの確率参照で」
- **E-75 「はめた物の効果を兜 / 手袋 / 靴として得る」宝飾品 (グラスピングリング・コロナアミュレット・ストーキングベルト、暗黙の文で見分ける) に、部位を 1 つに指定したルーンははめられない。** 部位を 1 つに指定した物 = 効き目の行 (`stage-runes.json` の effects の cat) が 1 種類で、その区分が 1 つの部位だけの物 (コルの狩り・カトラの陰鬱 = 手袋、ヴォラナの虐殺 = 兜、ウートレドの星読み = 靴 など。名前を書き込まずデータで決める、ソウルコアも同じ)。ふつうのルーン・ソウルコア (全部位や複数の部位に効く物。セールの凱旋・アストリッドの創造性・砂漠のルーンなど) はその部位の効き目ではまる。抽選は変えない (宝飾品に `pools.rune` を作らない)。打てない理由は「◯◯は手袋を指定したルーンなので、手袋として効く宝飾品にははめられない」(`stage-runes.ts` の `applyRune`)。 — 有効 / オーナー 10-31「ルーンはめ込める奴は多分ルーン関係もしくはソウルコアとかかな　コルとかって手袋って指定があるでしょそもそも嵌めれるの エンジンがおかしいかもね」「指定があるルーンは無理だね」 / 外の正解: poe2db の Kolrs_Hunt の説明「手袋の空のオーグメントソケット」だけ (宝飾品にはめた実物の確かめは無い)、記録 `docs/org/math/notes/2026-10-31-socket-as-gear.md`・台本 `scripts/analysis/socket-as-gear-probe.mjs`
- **E-76 熟練工のオーブはマーシャル武器・ワンド・スタッフ・防具にオーグメントソケットを 1 つ足す。足せる数の上限はベースごとで、上限なら打てない。** 上限 = poe2db のベースのページの `Sockets.socket_info` (「数:要るレベル:重み」の並び) で届く (レベル 9999 未満) 一番大きい数 = 胴・両手武器・スタッフ 2 / ほかの武器・防具 1 / 宝飾品・矢筒・ジュエル 0。コードの数の持ち方は PoB の socketLimit − 2 のまま (PoB に無いベースは部位で) で、11-10 に置き場の行がある 1,612 ベース全部を poe2db と照らして合わない数 0。 (`ARTIFICER_SPEC`・制約 `socketsBelowCap`・`socketCapOf` (stage-runes.ts)) — 有効 / 説明文「Adds an Augment Socket to a Martial Weapon, wand, staff or Armour」、上限は poe2db の socket_info / 見張り: `tests/item-classes.test.ts`
- **E-76a 規格外の品のソケットの数は、熟練工のオーブで足せる上限 (E-76) + 1 = 胴・両手武器・スタッフ 3 / ほかの武器・防具 2。** 「はめた物の効果を兜 / 手袋 / 靴として得る」宝飾品 (E-75) は 1、ほかの宝飾品・矢筒・ジュエルは 0。熟練工のオーブでこの数には届かない (規格外は落ちた時からの数)。数を返すのは `stage-runes.ts` の `baseSocketsOf` の 1 か所で、どの画面が規格外の数で始めるかは画面の紙。 — 有効 / poe2db のベースのページ (Sockets.socket_info) / 確かめ: `tests/item-classes.test.ts`
- **E-77 ルーン・ソウルコア・アイドルはオーグメントソケットにはめる。はめられる部位・数・置き換え・コラプトの後にはめられるかは、説明文から作った表 (`augment-rules.json`) とクライアントの SoulCores の表で決まる。** 一度はめた物は別の物で置き換えられるが外せない。入るソケットは、指した番号 > 空き > 左から最初の置き換えられる物の順。聖別の後ははめられない (E-26)。部位を指定したルーンと宝飾品は E-75。 (`RUNE_SPEC`・`stage-runes.ts` の `applyRune`・`augment-rules.ts`) — 有効 / 用語集 Augment、SoulCores (Limit・CanSocketInCorruptedSanctified)、オーナー 10-22「聖別の後は本当に何もできない」・11-02「今の挙動でいいはず」 / 見張り: `tests/item-classes.test.ts`
  - **1.0 のルーン・ソウルコア・アイドルの表 (まだ読まない = 今は 0.4。金曜 12-11 の poe2db のデータで入れる、オーナー 12-09「ルーン関係ソウルコアは実装まだでいいや」)**: 入れた後は効き目の値と文・絆・有る無し・名前を 1.0 で読む (表 `stage-runes-100.json` を `stage-runes-data.ts` が重ねる。元の表は書き換えず、`runes100On()` が偽の間は 0.4。テストだけ環境変数 RUNES100=1)。中身はパッチノートの数と文のまま: 遺産のルーン 10 種 (毛深い猪・解き放たれし者 20%・ワンダーラスト 66%・豚狩り +3%・ルーンシーカーの呼び声 65%・微笑む騎士 50% と絆 15%・エディルンの牙・血の棘 10〜17 と絆・エレボアー・悪意の小花の絆)、ふつうのルーン 8 種の 4 段 (肉体・砂漠・氷河・嵐・鉄 (絆も)・精神・石・サカワルの空 7%)、分点のワードルーン 60%、マクサリウスのアイドル 0.3、スルルダーナのアイドル。キングスガードの遺産・先見のルーン 4 段は棚に出さない (今のゲームに無い、貼り付けは読む)、ヴィゾマのソウルコアは出す。名前: 好敵手の遺産 → ルーンファーザーの目の遺産、軽業のルーン → 解放のルーン (武器はチャームスロット +1。手順の鍵は前の英語名のまま)。クイポラトルのソウルコアは 1 つまで (`augment-rules.ts` の `IN100`)。1.0 の stat の id が分からない新しい効き目 (エディルン・エレボアー・毛深い猪の後ろ半分) は文だけ、石のルーンの防具の id は前のまま (poe2db 待ち)。**1.0 で増える物** (アルダーの遺産の新しい 7 種など) は同じ表の `added` に元の表と同じ形の行で入れ、スイッチの時だけ表の鍵 (棚・名前引き・絆) に出る。決まりは同じ上限の種類 (`rule.limitId`) の元の行を型に名前・部位だけ替える (遺産ならソケットバウンド・遺産でまとめて 1 個)。型の無い新しい種類は決まりを埋めない (`augment-rules.ts` の `augmentRuleIn100Added`) — パッチノート 1.0.0 [1342]〜[1372] / 見張り: `tests/runes-100-added.test.ts`
- **E-77a ソケットバウンドのオーグメント (セールの凱旋・アトジリのソウルコア・アルダーの物など) は、はめると外すことも置き換えることもできない。** ふつうのルーン・ソウルコアは置き換えられ (アストリッドの創造性は 1.0 でソケットバウンド、下の行)、置き換えで外れた物は壊れて戻らない。はまっている物を置き換えられるかは `augment-rules.ts` の `replaceBlock` (説明文の型から作った表、理由の文つき)。1 品にはめられる数の上限 (古代のオーグメント・アルダーの遺産) も同じ表。 — 有効 / 説明文 (ItemDescriptionSoulCore ほか) / 見張り: `tests/item-classes.test.ts`
  - **1.0 では、アストリッドの創造性もソケットバウンド (オーナー 12-09「ソケットバウンドはアストリッドは実装やな」)。アルダーの遺産のルーン (上限の種類 `AldursLegacyLimit1` の 63 種) もソケットバウンドになるが、ルーン系の 1.0 (上の行) と一緒に金曜のデータで入れる (今は置き換えられる、`runes100On()`)** (置き換えられない。表の行は書き換えず `augmentRule` が読む時に bound にする。表を通る画面・計算機・木はみな同じ)。 — パッチノート 1.0.0「The Astrid's Creativity Rune is now Socket-Bound.」「Aldur's Legacy Runes are now Socket-Bound.」 / 見張り: `tests/augment-rules.test.ts`
- **E-78 ルーンワードは元の防御から換算しない。防具のベースごとにルーンフォージ版 (Runeforged ○○) があり、ワードと残る防御はその版ごとに決まった値。品のワード = (版のワード + 平の + `local_ward`) × (1 + 増加 % `local_ward_+%` の和) × (1 + 品質 %)、アーマー・回避力と同じ形 (品質は別掛け、四捨五入は propRows と同じ)。版に残るアーマー・回避力・ES も今の MOD・品質で伸ばす (propRows と同じ式、版の素の値 + 平 × 増加 × 品質、11-09)。** 元のベースは名前でなく poe2db のレシピ (https://poe2db.tw/us/Runeforging) の Cost で決める (Cassis Helm → Runeforged Gladiatorial Helm のように名前が違う事がある)。**レシピのある版だけ** (オーナー 11-09「B」): ユニークから作る版 (Blackbraid → Runeforged Fur Plate など 4 つ) と、poe2db にレシピの載っていない版 (86 件、Runeforged Glorious Plate・Heroic Armour など。53 件は今のゲームに無いベースの物) は入れない (`runeforgedOf` は空。表示は画面の紙)。同じ元から値の違う版が幾つも作れるベース (Grasping Mail・Sacrificial Regalia の 2 つ、4 つずつ) は全部の版を返し、どれを出すかは画面が選ぶ (既定は 1 つ目)。値が全部同じ別の項目は 1 つにまとめる。ルーンマスター版 (Runemastered ○○) は入れない。武器・装飾品などルーンフォージ版の無いベースは空 / null。 (`stage-runeforged.ts` の `runeforgedOf`・`stage-props.ts` の `runicWardOf`・ワードと残る防御を伸ばした版 1 つ分 `runeforgedStatsOf`、表は `stage-runeforged.json` ← `scripts/build-runeforged.mjs`) — 有効 / 正は poe2db の防具の部位ページ (https://poe2db.tw/us/Body_Armours ほか 7 つ、取った写しは data-cache/poe2db-runeforged-2026-11-09)。PoB の Data/Bases は名前で全部の版を付けているので、11-09 の直し (レシピの元への付け替え・ユニークから・レシピ無しを外す) の 93 件が食い違う。品質はオーナー 11-08「品質で上がるよ」。例: Cryptic Crown 254 → 品質 20 で 305、Heroic Armour 430 → 516、Desert Buckler 134 → 161 / 確かめ: 台本の PoB との突き合わせ (食い違いは上の 93 件だけ)
- **E-79 ヒネコラの髪束を打つと、その品は「予見できる」状態になる。品を変える手を 1 つ打つと消える。** もう予見できる品には打てない。予見の中身は、持っているカレンシーを次の手と同じ乱数で打った結果 (打てばその通りになる、持ち替えると別の結果)。消える決まりは `apply-extra.ts` の `dropForesight` の 1 か所 (E-20a の例外の行) で、1 回打つ入口 `applyCurrency`・`applyBySpec` と数え上げ `stepOutcomes` の打てた枝の両方で呼ぶ。不成立の枝は打つ前のまま。エンジンが持つのは印 (`StageItem.foreseen`) と消える決まりだけで、見た結果を使うか使わないかは遊ぶ人が決める。 — 有効 / 説明文 (次に打つ手の結果を予見できる、アイテムが変わると消える) / 確かめ: エミュの画面

### 確率と乱数

- **E-80 確率の表は打つ処理と同じ部品から作る。** 候補は `spec/odds.ts` (planSpec と部品をたどる)、棚の表は `held-odds.ts`、次の手で狙うは `aim-odds.ts`、100 人は `route-race.ts`。消える・付く候補と骨の枠は土台 `spec/basis.ts` (E-20a)。打てない時は 0%、部位に合わない手は表を出さない。 — 有効 / ADR-004 進み具合 10-16 / 見張り: `tests/held-odds-parity.test.ts` (表 = 3000 回打った結果、表で 0% は出ない)
  - 狙いに当たったかの式は `aim-odds.ts` の `hits` (入口の名前 `aimHits`) の 1 本。同じ modId のほか、設定 `sameText` を渡すと同じ系統・同じ文の別 modId も当たり (エッセンスの MOD は別物)。`sameText` に加えて設定 `essence` を渡すと、一般の MOD の狙いに同じ系統・同じ文のエッセンスの MOD も当たり (段は段の名前の T。狙いがエッセンスの MOD の時は今どおり同じ modId だけ。どの画面が渡すかは画面の紙、11-26 オーナー)。「もう付いているか」`aimDone`・次の手で狙う `aimOdds`・`aimChain`・スパムの道の当たり `routeHitIndex` も同じ設定 (`AimHitOpts`) を受ける (省略 = 同じ modId だけ)。狙いの札に `anyEle` (n 番) があれば「いずれかの元素耐性」: 一般の火・冷気・雷耐性 (出どころ normal・クラフトと冒涜でない) のどれかで、`eleSkip` (元素を決めた狙いの系統) に無く、段の T が札の T 以上なら当たり、品に付いているか (`aimHeldIn`) は、札に置いた「いずれか」全部の段 `anyEleTiers` があれば割り当て (品の元素耐性を段の良い順、狙いを厳しい順に 1 本ずつ、残りの一番良い元素耐性が段を満たせば当て、満たさなければその本は飛ばす。自分の本に当たれば付いている。例: T2 以上・T3 以上の 2 本に T3 が 1 つ = T3 以上の本だけ)、無ければ当たる元素耐性が n 個以上 (札に anyEle が無ければ今まで通り。数える MOD か `anyEleMod`・同じ部位の火・冷気・雷の modId `anyEleIds` (`any-ele.ts`)、MOD の一覧で付いている元素耐性を数えない設定 `modListFor` の `withoutAnyEle`。オーナー 11-15「おｋ その形で作って」)。狙いの札の文 `aimLabel` の段の札は `tierRankLabel` (T1 は「T1」、ほかは「T3 以上」。`{ rank: false }` で段の札なし)。狙いの札に `skipTiers` (外した段の T の数字) があれば、「段の T が札の T 以上」のうちその段は当たりでない (例: T3 以上から T1 を外す = T2・T3 だけ当たり。「いずれか」の当たりも同じ、割り当て `anyEleTiers` は外しを見ない。`sameAimTarget` の `tier: true` は外した段の組も比べる。無ければ今まで通り。11-25 オーナー「選んだボタンを押したら選んだ解除でおｋ」、ブラック 172)。どの画面が何を渡すかと経緯は記録の紙
  - 画面が聞く口 (エミュ部長の頼み、11-07): 1 手の費用 `stepCost` (カレンシー + お告げ、発現は 0。狙うとスパムの道が同じ物)・狙うの回し方 `aimChainMode` (reveal / bone / spam / keep = aimChain の分かれ方そのまま)・発現の鍵 `revealKey(index, reroll)` (parseKey の逆)・未発現の数 `unrevealedCount`・スパムの道の理由は鍵 `routeOffKey` (RouteOffKey、共有の詰め物に入れる) と文 `routeOffText` (日英、前の共有の日本語の文も読める)、今のアイテムから始められるか `routeFromBlock` (レア・コラプトでない・MOD あり)
  - スパムの道 (増強・カオス・高貴) の 1 手の決め方は `route-race.ts` の `routeStep` の 1 本 (回すのは `routeRun`、数えるのは `sim-engine/spam-counts.ts`)、当たりの式は `routeHitMod` (aimHits の sameText)。増強 = ノーマルなら変成、まだ当たりの要る側に外れ (固定でない・当たりでない) があれば消去、無ければ増強 / カオス = 消せる MOD (固定でない) があればカオス、無ければ先に高貴 1 回 / 高貴 = 消せる MOD (固定でない・当たりでない) があれば消去、無ければ高貴 (空きが 2 つ以上なら偉大な高貴のお告げ)。経緯は記録の紙
  - 次の手で狙うのお告げの組 (`aim-odds.ts` の `omenSets`) は、その手のお告げ (`OMEN_FOR`) から一緒に掛けられない物を除いた組を全部作る (触媒の高貴・削減 + 抹消も入る)。骨は反響無し / 有りの両方の行 (反響を掛けた時だけ 2 組目を数える、E-69)。経緯は記録の紙
- **E-81 確率・お告げ・置き場を触ったら held-odds-parity に組み合わせを足して突き合わせる。golden はわざと変えた時だけ `GOLDEN_WRITE=1` で取り直す。** — 有効 〔口〕 / オーナー 10-09 (取り直しは変わった分を 1 件ずつ説明する)
- **E-82 乱数はどの部も `htc/rng.ts` の `mulberry32` 1 つ。** 画面で `Math.random` を使わない。 — 有効 / 見張り: `check-engine-entry` E
- **E-83 次の手で狙うの確率 (`aimChain`) は、今の状態から同じ打ち方を続けた時の、打った回数あたりの当たりの割合。** 当たり = 狙いが全部付き、今付いている MOD (未発現以外) が 1 つも消えていない (当たりの式は E-80 の `aimHits`)。当たったら今の状態に戻って続ける。今の MOD が消えた・コラプトした・打てない時は今の状態からやり直し、費用は足さず打った回数だけ数える。外れても続けられる時 (カオスで新しく付いた物だけ入れ替わった、高貴で空きがまだある) はその状態から続ける。冒涜は骨 → 発現の候補に残りの狙いが出れば当たり、外れたら今の状態から (次の骨はもう打てないため)。カオスはカオススパム: 今の MOD が消えても狙いが揃えば当たり、外れたら (コラプト以外は) その結果に続けて打つ。発現は毎回今の状態の候補で数える。分かれ方は `aimChainMode` (reveal / bone / spam / keep、E-80 の口)。付くまでの平均費用 = 1 回の費用 ÷ この割合 (画面の紙)。 — 有効 / オーナー 10-09「何回で成功するかで成功率出して、それに通貨当てはめて費用対効果でランキング」「消えたら外れで、やり直しは回数で」・10-16 要望 63f6d901 (カオススパム) / 出どころ: `src/services/craft-stage/aim-odds.ts` の `aimChain` (頭のコメントと中身) / 確かめ: コードを読む・見張り `tests/aim-odds.test.ts`
- **E-84 正しい値の分からない 3 つの数は、使う人が変えられる (既定はエンジンの値)。** ① 触媒の高貴の品質 1% ごとの倍率 (既定 0.2、E-32) ② 聖別の倍率 (既定は幅の中でランダム、決めると 78〜122 の 1 つ、E-35) ③ MOD ごとの重み (一番重い段の重みを決め、ほかの段は同じ比で動く、E-04 の「重みは推定」の MOD)。置き場は `craft-stage/stage-tuning.ts` の 1 か所で、打つ処理・確率の表・数え上げ・MOD の一覧が同じ値を読む (画面の側で計算しない)。null は既定のまま。エンジンの数を外から変える口はこれだけ。 — 有効 / オーナー 10-21「分からない所を使う人にいじらせたい」 / 確かめ: 画面
- **E-99 結果の種類は `stepOutcomes` が返す。** シミュの入口 `services/simulator/sim-engine.ts` の `stepOutcomes` (中身は `sim-engine/outcomes.ts`) は、カレンシー・お告げの説明文の分解 (E-20〜) から、1 手の起こりうる結果の品と確率を返す。乱数で打って集めない。付く MOD の組が数え上げの上限を超える手 (錬金など) は上限超え (`stepOutcomesOrTooMany` の `tooMany`) を返し、呼ぶ側 (木) が ☑ の狙いの付いた組で分ける。消す・付ける・骨の選び方は打つ処理と同じ土台 (E-20a の `removalOf`・`addCandidatesOf`・`boneSlotOf`) をたどる。全部の枝が当たり所で不成立の手 (上限を超えた側しか消せないカオスなど) は `[]` (打てない) と同じに返す約束。付く MOD の値は段の下限 (行き先の区別に値を使わない。値を数えるのは神の `divineChance`)。 札まとめの口 `stepOutcomesByCard` (スイッチ outsByCard、12-07 木の 0.1 秒) は、呼ぶ側の札 (MOD 1 つ → 鍵) ごとに行き先の割合を足して代表 (一番重い 1 本の道) を返す。候補の段階で重みを足す (最後の 1 つは札ごと、付ける部品だけが続く 1 つは MOD・側・札ごと = 次の候補は系統と側で決まり段に左右されない)。割合は 1 本ずつ数えて札でまとめた物と同じ。 — 有効 / オーナー 11-06「カオスのルールのゲーム仕様に当てはめるだけやん」/ 確率は E-80 の表と同じ部品 / 見張り: `tests/step-outcomes-all/` (11-07 jin-base。部位 × 状態 × 棚の全カレンシー × お告げ 0〜2 枚 (一緒に効かない組は除く) で、行き先 ⇄ 400 回打った結果。数え上げに無い結果・打てるかの食い違いはその場で落ちる)
  - `stepOutcomes(..., { all: true })` は数え上げの外だった部品も枝にする (11-07 jin-base3): ソケット・ルーン・元素の変換は 1 枝、品質・カタリストは +1% / +2% の半々の 2 枝 (打つ処理を 400 回打った分かれ方と合う、台本)。値の手 (神・聖別) と選ぶ手 (発現) は別の数え (divineChance・revealOutcomes)。渡さない呼び手は今まで通り null
  - 数えの口: MOD を変えない手か `keepsMods` (打って MOD の並びが変わらないか)・神 1 回で目標の値に届く割合 `divineChance` (`withValues` を刻んで、値ごとに掛け算) は `sim-engine/hand-effect.ts`。付きうる範囲を変えるお告げだけ `reachOmens` (重みだけの触媒の高貴 `omenWeightOnly` を抜く) は `spec/omen-layer.ts`

### 確率の見せ方 (画面に出す % の式)

画面に出す確率・割合の式はここが正。画面の紙はこの番号を指し、式を写さない。

- **E-85 出やすさ (何も持っていない時の %) = 同じ側・同じ種類の節の中で、今付く行の重みの割合。** 今付かない行 (同じ系統が付いている E-11a・付いている MOD のタグで止まる E-11i・もう付いている行) は分子にも分母にも入れず 0% (側ごとに付く物の合計が 100%)。束ねた行は付く MOD の分だけ数える。品を見ない表 (狙う MOD を選ぶだけの表) は全部で割る。 (`mods/mod-rules.ts` の `fillShares` の live、`modListFor` の行の `blocked`・`blockedBy` = family / tag) — 有効 / オーナー 11-05「つかない奴グレーアウトしないとそもそも」 / 確かめ: 画面
- **E-86 持っている時の % = そのカレンシーとお告げで次の 1 手に付く確率 (骨は次の発現で候補 3 つに出る確率、反響を掛けていれば引き直しの組も)。** 表は E-80 の `heldOdds`。その手で付かない行・段は 0%。差していないルーンの特殊 MOD は 0% (E-10a)、冒涜専用 MOD と異界の MOD は骨を持っている時だけ % を出す (骨でしか付かない、E-10a)。 — 有効 / オーナー 10-09 / 見張り: held-odds-parity
- **E-87 選んだ MOD のどれか 1 つでも付く確率: 1 つだけ足す手は確率の和 (同時には付かない)。幾つも足す手 (アルケミー・大いなる高貴・エッセンス) と骨は、打つ処理そのものを決まった乱数で回して数える (和では重なりを二重に数える)。** (`held-odds.ts` の `heldAnyOf`) — 有効 / 要望 c9dee700 (10-12) / 見張り: held-odds-parity
- **E-88 回して数える数字は目安。** 次の手で狙う (E-83)・行の「回す」・スパムの道 (E-80 の `routeRun`) は、今の状態から打つ処理を回した回数あたりの割合で、式で出した確率ではない。画面は目安の札を付ける (札の出し方は画面の紙)。 — 有効 〔口〕 / オーナー 10-09 / 確かめ: 画面
- **E-88a 回して数える表で、付く候補にあるのに 1 度も出なかった MOD・段は 0% と言わず「0.1% 未満」と出す。0% と出るのは本当に付かない物だけ。** 対象は打つ処理を回して数える表 (E-87 の 3 つ以上足す手 = アルケミー。重みのごく小さい MOD は決まった回数では 1 度も出ない事がある)。エッセンスは付く MOD が決まっていて、骨は式で出すので当たらない。エンジンは数字を作らず、印 `HeldOdds.unseen` (MOD の id → 段の番号) で返す。候補は E-80 と同じ土台 (`addOddsBySpec` の 1 つ目の候補 = 消した後の品に付きうる物の全部) から引き、数字のある物 `byMod` にも印にも無い物だけが本当に付かない。字の出し方は画面の紙。 (`held-odds.ts` の `withUnseen`) — 有効 / オーナー 11-12「ア」(グラスピングメイルで錬金を持った表の重み 1 の MOD が 0% と出て、打つと出た) / 見張り: `tests/held-odds-all/`・`tests/engine-rules.test.ts` の E-88a

### 名前 (G-05 の受け皿)

- **E-90 名前はデータの表から取り、訳さない。** 中身の置き場は下の 5 つ。 — 有効 / G-05、オーナー 09-22 (「黒血のお告げ」事故)・10-28「名前はエンジンのデータベース参照で固定」 / 確かめ: 画面
  - カレンシー・骨・お告げ: `services/htc/price-keys.json` の `ja`/`en` → `services/htc/game-names.ts` の `jaOfPriceKey(key, cls)` (骨は装備の種別で決まるので cls が要る)・`jaOfOmen(omenId)`
  - エッセンス: `services/htc/essence-key-table.ts` の `ESSENCE_KEYS`
  - ルーン・ソウルコア・アイドル: `craft-stage/stage-runes.ts` の `RUNES[en].ja` (`runeOf`・`runeNameOf`)
  - 液化した感情: `craft-stage/apply-emotion.ts` の `emotionNameOf`
  - 手の名前 (指名・発現・品質の欄・ルーンのソケットなど棚に無い手を含む): `craft-stage/run-plan.ts` の `stepJa(key, item)` / `stepEn(key)`
- **E-91 名前を使う側は E-90 の関数を通し、カレンシー・お告げ・エッセンス・ルーンの名前を直書きしない。** 言語で振り分ける口の置き場と、棚の見出しの扱いは共通の部品の紙 (棚の項目)。 — 有効 〔口〕 / G-05、オーナー 10-28 / 確かめ: 画面 (英語も)
- **E-92 MOD の文はエンジンが作る。** `craft-stage/stage-core.ts` の `makeStageMod`・`withValues`・`retext`・`boostedMod` が `textJa`/`textEn` を埋め、画面は `i18n/lang.ts` の `modText(m)` で出す。画面で # を埋めない。説明文のまま入っている MOD (無限のエッセンスの「筋力、器用さまたは知性」) は付いた 1 つの文で出す (`ONE_OF_TEXT`)。日本語の文はほかの MOD と同じ引き方 (`jaOfModLine`) で引く。値が負の「減少する」「低下する」(日本語) と「reduced」「less」(英語) の文は、ゲームの表示と同じく数字を正で出す (`NEGATIVE_WORDS`・`NEGATIVE_WORDS_EN`、値 `values` は負のまま)。 — 有効 / G-06、日本語 09-30 (要望 ㉑)・英語 10-28 / 見張り: `check-engine-entry` E (文の # を自分で埋める)
- **E-93 英語は poe2db の英語のページ (/us/) の同じ物から。推測で訳さない。名前・文が食い違ったら poe2db に合わせる。** — 有効 / オーナー 10-10・10-17 / 外の正解: poe2db

### 遊びごとの上書き (一覧だけ)

シミュの木・デイリー・チュートリアルが、エンジンの答えを取った後に変える所の一覧。**決まりの本文は右の番号の紙が正で、ここには写さない** (この章だけは画面の紙の番号を指してよい)。ゲームが変わってエンジンを直した時は、この一覧の行も一緒に見る。ここに無い上書きを画面の側に増やさない (G-40)。**当たりの上書き (E-100 の同格以上・E-105・E-110 と、デイリーの「いずれか」の割り当て) の作りはシミュの `src/services/simulator/tree/tree-hit.ts` 1 か所** で、デイリーは呼ぶだけ・系統の比べは mod-rules (E-11)。エンジンの式とデータは触らない (オーナー 11-22 (spec-fix-decisions.md の 3)「当たり云々はシミュ管理ではエンジンはデータベースやろ」)。

| 番号 | どこで変わるか | エンジンの答え | 上書き | 本文 | 状態 |
|---|---|---|---|---|---|
| E-100 | 木: エッセンス / 合金で同じ系統が付いている時 | 塞がるか飛ばすか (E-56 の `essenceTierVerdict`) | 前の手で同じ系統の MOD が付いて打てない人は、塞がる・同格以上を問わず打たずに「打てない」の枝 (未設定の箱、エッセンス / 合金の箱の下か、2 段以上前に付いたハズレ MOD はその付いた手の箱の横) へ。枝の無い形だけエッセンス / 合金の箱で止まる (予測不可に数える。同格以上も飛ばさない。同格以上かは値の下限どうし = `tree-hit` の essenceHold) | S-33e2・S-33e ⑧ | 有効 |
| E-102 | 木: 削減のお告げを掛けた手 | 一番低い MOD レベルを消す (E-33) | 外れの MOD レベルの出方ごとに分け、残った外れの下限を次の削減へ持ち回る | S-65b | 有効 〔口〕 |
| E-103 | 木: ヒネコラで予見した手 | 予見の印だけ (E-79) | 当たり以外が見えた人は打たず、品と費用は打つ前のまま進む | S-39 | 有効 〔口〕 |
| E-104 | ✦ の印があり、ベースから始める木 (デイリー・シミュ、✦ の数は問わない): フラクチャー | 固定できる MOD から等しく 1 つ (E-41・E-42) | 選んだ MOD が必ず固定され、費用は今の品でフラクチャーまでに使った物全部 (シミュは始まりの品の値段も) の n 回分。✦ の印の無いシミュの木でも、外れ (☑ 以外) が固定された結果は箱を作らず同じ n 回分の費用で数える (S-41b・sim-rules-hand H3。枝の突き合わせ S-210 はこの「箱が無い」をわざとに数える)。n (1.0、12-09 からスイッチ無し。0.4 は品によらず 3) = フラクチャーを打つ品で固定されうる MOD の数 (エンジンの `fractureCandidates` の数。冒涜・未発現は枠を取るが固定されず数えない、E-41・E-42 の 1.0 の行。4 つなら 4 回分。シミュは `sim-odds.ts` の `fracturePoolOf` で取るだけ、sim-rules-hand H10a、オーナー 12-09) | D-03・S-43a・S-41b | 有効 |
| E-105 | デイリー: お題の狙いに当たったか | エッセンスの MOD は別物 (E-80 の `aimHits`) | 同じ系統で文も同じなら、エッセンスの版も当たり。日の門の後のお題は段の幅の下の端で比べる (D-35b ⑤)。`tree-hit` の aimModHit・unmetAims | D-35b | 有効 〔口〕 |
| E-106 | チュートリアル: コースの手の結果 | 乱数どおり | 成功例の出る乱数を先に選ぶ (確率どおりではない。打つのはいつもの処理) | T-36 | 有効 |
| E-107 | 木: 耐性のフラックス | 当てはまる耐性から等しく 1 つ変える (E-73 の 1.0 の行、外れの耐性も候補。木の分け方は sim-rules-hand E6a、オーナー 12-09 の仮) | 狙いの MOD だけの品で打てるかを見る (外れの MOD は見えないので数えない。打てなければ棚で打てない) | S-31h | 有効 〔口〕 |
| E-109 | 木: 箱の見本 (代表の品) の外れ (表示と枝の代表だけ) | 手の枝の品のまま | 外れが木の狙いの族を段の足りない形で取る時、同じ手のほかの枝に出る族を取らない同じ側の外れと差し替えた品を代表にする (回す人・判定・枠は変えない。`tree-junk-frame`) | S-200 ③ | 有効 〔口〕 |
| E-110 | 木: エッセンス (上位含む) で付いた火・冷気・雷耐性 (スイッチ essChaosHit、0.1.863 で本番入り。その下は混沌耐性も = 破滅のエッセンス・虚無のフラックスで変えたエッセンスの耐性、12-03) が完成形の狙いに当たったか | エッセンスの MOD は別物 (E-80 の `aimHits`) | 値が狙いの段の下限以上なら当たり (同じ部位・同じ系統の一般の MOD の段へ値で読み替えた写しを当たり・外れの判定にだけ足す。品・表示・E-11h の数えは元の MOD。`tree-hit` の modHits・withEssEle) | S-10h ⑨ | 有効 〔口〕 |
| E-111 | 木: 箱の見本 (代表の品) の ☑ の狙い MOD (表示と下の手の数え上げの元だけ) | 手の枝の品のまま (重い枝の段) | その手で新しく付いた狙いの MOD (冒涜で付いた狙いも) を、狙いの段以上でアイテムレベルで付く一番低い段 (値は段の下限) にした品を代表にする。✦ の印・冒涜の印はそのまま。下に削減・目標を決めた神の手があれば替えず、エッセンス / 合金の手があればその系統だけ替えない (回す人・判定・枠は変えない。`tree-aim-floor`)。冒涜・発現の窓で段を選んだ置き石 (S-33h) は、道の上の置き石の札の段にする (下に削減があっても) | S-200 ③ | 有効 〔口〕 |
| E-112 | 木: 完成形のカードの「いずれかの元素耐性」(表示だけ) | 狙いの本ごとに品の行 (借りた元素の MOD) | 本の数だけ行を出し、行ごとに「いずれかの元素耐性 (幅)%」の札 (2 本以上の時は完成形の並びの番号 ①② を付ける = S-10h2 ⑥。木の判定は替えない) | S-10h ①・S-10h2 ⑥ | 有効 |
| E-113 | 木: 削減の手の下の箱 (下の段も) のカードの品 (表示だけ、スイッチ whittleShown (0.1.873 で本番入り)) | 手の枝の品のまま (E-109・box G5・G6 で差し替えた外れ・狙いの段を持つ) | 差し替えで入った MOD を親の見本の元の MOD に戻して出す (回す人・割合・判定の品は差し替えたまま)。入れ替わりの読みと戻しはエンジンの `modSwapsOf`・`undoModSwaps`・`sameStageMod` (mod-swap.ts)、どの差し替えかを選ぶのはシミュ | box G20 | 有効 〔口〕 |

## ④ 表示の決まり (エンジンが返す物の形)

- **E-95 MOD の種類の言い方は 一般 MOD / 冒涜専用 MOD / クラフト MOD (エッセンス)、ルーンの MOD は特殊 MOD。** 付け方の札 (冒涜・エッセンス・フラクチャーなど) とは別。「普通」は使わない。 — 有効 / オーナー 10-21 (v0.1.586)
- **E-96 MOD の数字は素の値と段で返す。** 品質・ルーン / ソウルコア・側の効果・聖別の上乗せを抜き、割り戻しはエンジンの入口 1 か所。盛った値は要る時だけ添える。防御・DPS の合計は盛ったまま。 — 有効 / オーナー 10-20
- **E-96b 札の MOD の数は 1 つ。** アイテムの札 (エミュ・シミュ・チュートリアル共通の StageItemCard) と工程の履歴は、聖別・品質・ルーン / ソウルコアの効果・側の効果を掛けた後の値をそのまま MOD の値として出し、括弧の小さい「盛った値」は出さない。エンジンが素の値を返すこと (E-96) は変えない。 — 有効 / オーナー 11-19「聖別は付けたらしっかり元のＭＯＤの値が上がるようにしてくれ　品質ももう上がるんならそのまま元の値にかけちゃってもいい気がするな。統一してＵＩ」 / 確かめ: 画面
- **E-97 → E-23 を見る。** 不成立の理由はゲームの文に合わせ、日本語・英語の両方を返す (`tr(ja, en)`、spec の `reason`)。 — 有効 (11-02 に E-23 へまとめた) / G-04
- **E-98 ベースの選び画面の札は、兜・鎧・手袋・靴が 7 つ (筋力 / 器用 / 知性 / 筋力・器用 / 筋力・知性 / 器用・知性 / 筋力・器用・知性、英語 Strength/Dexterity/Intelligence ほか)。** 3 属性の札にはガーメント・荘厳なレガリア・生贄のレガリア (鎧)、大いなる顔飾り (兜)、大いなるマンシェット (手袋)、大いなる脛当て (靴) が並び、鎧はグラスピングメイルも同じ札に並べる。札は `services/items/base-catalog.ts` の `baseCatalog()` が返す `CatalogRow.cls` (並べる札で、MOD の置き場の行とは限らない。グラスピングメイルの置き場は `Body_Armours_ring_str_dex_int` のまま、E-13)、3 属性の鎧とグラスピングメイルの 2 行を 1 つの札に並べるのは同じ所の `shelfCls`、札の英語の文は同じ所の `VARIANT_EN`。表示 (札の文の出し方) は U-16。 — 有効 / オーナー 10-28「なんか鎧のどっかにあると思うんだけどベースにないんだがUIに筋力知性器用さの奴がないからかな」、要求の属性は poe2db (Grasping Mail 41 / 41 / 41) / 確かめ: 画面 (10-28 のスナップ)
  - どの札にも無い行 (後ろに付け足しの付いた行。トラーサスキャノンの `Crossbows_cannon` など) は、付け足しを 1 段ずつ外して札のある親 (クロスボウ) に並べる。能力値の付け足し (`_str_dex_int` など) は札を分ける物なので畳まない。置き場 = `base-catalog.ts` の `shelfCls`。経緯は記録の紙。
  - オーナー 11-10「A+Bでおｋ」: 札に出ないベースが 1 つでもあれば落ちる見張り (A、見張りは ⑤)。取り込みの台本 `build-htc-bases-from-client.mjs` は最後に新しく入った行の札の有る無しを一覧に出す (B、落とさない)。経緯は記録の紙
- **E-98a 説明の文の数字・効き方もエンジンから引く。** お告げの効き方 (日英) と棚の一言は `spec/omen-words.ts` の `omenHelp`・`omenTag` (側の一言はお告げの効き目 `omenSideOf` から、触媒の倍率は `catalysingMultiplier`、聖別の幅は `SANCTIFY_MIN/MAX`)、カレンシーを打てる条件の文は `spec/use-words.ts` の `useConditions` (CurrencySpec の target のレアリティ・部位と limits の種類ごとの文。特殊なエッセンス・合金の使える部位は `essencePartsOf`。骨は部位ごとに別の骨なので品を渡すとその部位の骨の対象から、品が無い・部位に合う骨が無い時は部位の行を出さない (変質した鎖骨のように鍵に骨が 1 つだけなら出す))。 — 有効 / オーナー 11-07「全て」 / 確かめ: 画面。経緯は記録の紙

## ⑤ 不変条件 (見張りが確かめる)

| 不変条件 | 見張り |
|---|---|
| カレンシー・お告げを打った結果が控えと同じ (わざと変えた時だけ取り直す) | `tests/currency-spec-golden.test.ts` |
| 確率の表 = 実際に打った割合、表で 0% の物は出ない | `tests/held-odds-parity.test.ts` |
| 数え上げ (シミュの木の結果の箱) = 実際に打った結果、数え上げに無い結果は出ない | `tests/step-outcomes-all/` |
| お告げの棚の表・名前の定数・掛け替えの組が OmenSpec と同じ | `tests/omen-layer.test.ts` |
| 全部位 × 骨・お告げ・品質・触媒・ソケットの打てる / 打てない | `tests/item-classes.test.ts` |
| ベースの選び画面: baseCatalog の全ベースの `cls` が札の一覧 `CATALOG_ROWS` にある (置き場の行が無くてよいのはユニーク専用 `Golden …` と removed-bases.json の消えたベースだけ、E-98) | `scripts/check-base-shelves.mjs` (`pnpm check:base-shelves`) |
| データの直しが当て先を失っていない (控えに無い外れ 0、E-06) | `scripts/check-data-fixes.mjs` (`pnpm check:data-fixes`) |
| 置き場・段・タグが poe2db と合う (今ある食い違いは控えに入れ、控えに無い物が出たら落ちる) | `scripts/audit-poe2db-mods.mjs --check`・`audit-poe2db-tags.mjs --check` (控え `scripts/audit-poe2db.baseline.json`、減ったら `--save`) |
| 画面がエンジンの中身を自作しない (段・幅の直読み・# 埋め・生 JSON・Math.random) | `scripts/check-engine-entry.mjs` (E、控えから増えたら落ちる) |
| CoE と合う決まりは CoE の関数名を spec の `source.coe` に持つ | `docs/reviews/2026-10-16-coe-rule-check.md` |
| ⑧ 数の表 = コードの定数、③ の行の文が同じ数を書いている | `scripts/engine-num-table.mjs --check` (作り直しは付けずに回す) |
| 紙の行 ⇄ コードのコメントの印 (紙だけの行・紙に無い番号が控えより増えない。言葉だけの行は 〔口〕) | `scripts/rule-map.mjs --paper engine --prefix E --check` (控え `scripts/rule-map/engine.baseline.json`、地図 `docs/spec/rule-map/engine.md`) |

テストは「変わっていないか」の見張り。合格は外の正解・オーナーの目だけ (G-22)。
外の正解 (poe2db・CoE・説明文・オーナーのゲームでの確認) から期待値を写したテスト 24 本だけを回す口は `pnpm test:truth` (数秒。並びは package.json)。写した時点の正解なので、外が変わった時は写しを取り直して人が期待値を直す。
出す前に手元で回す束は `pnpm check:truth` (test:truth → データの直しの外れ → タグ・置き場の照らし)。外の写し (`data-cache/poe2db-pages`) が要り、無ければ「回らなかった」で落ちる。

## ⑥ 新しい物を足す手順

1. この紙に決まりを書く (番号・一文・状態・出どころ)。出どころは E-01 の順で探し、説明文 (poe2db) を写す (G-20)。先に「全部の付け方に効く基本動作か」を見て、基本動作なら ③ の基本の所に 1 本だけ書き、カレンシーの行はそれを指す (例外はゲームの実例がある時だけ)。
2. カレンシー・お告げなら `spec/*-specs.ts` に対象・動作・制約・`source` を足す。部品で書けない時だけ `parts.ts` に部品を足す (E-20)。
3. MOD・ベースなら poe2db に合わせ、トレードのデータで照らす (E-01)。直しは `poe2db-pool-fixes.json` / `poe2db-tag-fixes.json` (E-10・E-16)。
4. 名前は E-90 の表に足す (直書きしない)。英語も poe2db から (E-93)。
5. 確率に効くなら held-odds-parity に組み合わせを足す (E-81)。golden をわざと変えたら取り直す。
6. CoE で確かめられる物は CoE と照らし、違えばオーナーに 1 問で決めてもらう (決まるまで ⑦ に「仮」)。
7. 同じ commit でこの紙を直す。

## ⑦ 残っている仮・未決

| # | 何 | 今のコード | 待っている物 |
|---|---|---|---|
| 6 | 冒涜専用 MOD が貼り付けで段 0 か (10-28) | 段 0 の行はエッセンス → 冒涜専用の順の候補に並べる (`simulator/paste/item-text.ts` の zeroSrc、オーナー 10-24「冒涜専用も 0 かな多分」) | トレードの画面の見本 |
| 7 | E-43・E-43a (12-09): ① スイッチ 5 つ (E-43a) の既定をゲームで確かめる (印が付く時・固定のある品に付くか・1 品の数・MOD レベル 65 の指す物・冒涜の MOD を選べるか、印の後にフラクチャーのオーブが打てるか) ② 付く MOD の中身 (pool) の差し込み (今は仮 = 選んだ MOD がそのまま固定。普通の MOD か専用のブラッドライン MOD か) | `apply-mark.ts` の `markRules`・`markBlock`・`applyMark`、`marks-100.json` の `rules`・`pool` | ① 12-11 のオーナーのゲーム ② 12-11 以降の poe2db の Forgemark / Bloodmark の頁 |

⑦ の番号はほかから指されるので付け替えない。片付いた番号の行き先は記録の紙。

## ⑧ 数の表 (コードから作る)

<!-- 数の表 から作る (node scripts/engine-num-table.mjs)。手で書き換えない。正はコードの定数 (scripts/_engine-num-entry.ts) -->

③ の決まりの行が書いている数・一覧の正。数を変える時はコードの定数を変え、この台本で ⑧ を作り直し、③ の行の文も直す (文が古いと --check が止める)。

| 何 | 値 | 決まり | コードの置き場 |
|---|---|---|---|
| 品の要求レベルに数える段のレベルの倍率 (切り捨て) | × 0.8 | E-11c | stage-bases.ts REQ_LEVEL_RATIO |
| 段の下限 N (上級 / 完全) | 変成 44 / 70・増強 44 / 70・王者 35 / 50・高貴 35 / 50・カオス 35 / 50・古代の骨 40 | E-11d | vendor/poe2htc/engine/types.ts CURRENCY_FLOOR・spec/orb-specs.ts CHAOS_FLOOR・engine/probability.ts ANCIENT_BONE_FLOOR |
| 枠の上限 (プレ・サフィ) | マジック 1・1、レア 3・3 | E-11e | stage-core.ts MAGIC_LIMIT・engine/item.ts DEFAULT_LIMITS |
| 白・マジックの無いベース (21 個) | Biostatic Ring・Vitalic Ring・Mnemonic Ring・Kinetic Ring・Oneiric Ring・Grasping Ring・Breach Ring・Refined Breach Ring・Forking Belt・Invoking Belt・Sinew Belt・Stalking Belt・Grasping Mail・Dusk Ring・Gloam Ring・Penumbra Ring・Tenebrous Ring・Dusk Amulet・Gloam Amulet・Penumbra Amulet・Tenebrous Amulet | E-18c | spec/judge.ts RARE_START_BASES |
| ユニーク専用のベース (16 個) | Veridical Chain・Warding Quarterstaff・Twisted Wand・Runic Fork・Aberrant Sledge・Venerable Defender・Heartwood Shortbow・Perching Staff・Tethering Bands・Primal Markings・Ancient Mail・Ancient Leggings・Ancient Visor・Ornate Ringmail・Tenebrous Crown・Glacial Fortress | E-18d | items/base-catalog.ts UNIQUE_ONLY |
| 一緒に効かないお告げの組 (左が先 = 両方入っている時に効く方。(上書き) は組ごと効かなくする物) | 左手のネクロマンシーのお告げ > 右手のネクロマンシーのお告げ / 支配者のお告げ > 君主のお告げ > ブラックブラッドのお告げ / 光のお告げ (上書き) > 左側の消去のお告げ > 右側の消去のお告げ / 左側の高貴なお告げ > 右側の高貴なお告げ / 左側の抹消のお告げ > 右側の抹消のお告げ / 左側の結晶化のお告げ > 右側の結晶化のお告げ | E-27a | spec/omen-layer.ts ALL_OMEN_SPECS の exclusive・supersedes と並び (OMEN_EXCLUSIVE) |
| アーキテクトオーブで壊れる確率 | 50% | E-29a | apply-extra.ts ARCHITECT_DESTROY_P |
| 触媒の高貴の品質 1% ごとの倍率 (上限 20% を超えた分) | 0.2 (0.12) | E-32 | htc/catalysing-multiplier.ts CATALYSING_PER_PCT・OVER_PER_PCT |
| 聖別の倍率 (0.01 刻みの一様) | 0.78〜1.22 (45 段) | E-35 | stage-tuning.ts SANCTIFY_MIN・SANCTIFY_MAX |
| 発現の候補 3 つの冒涜専用 MOD の個数 1 / 2 / 3 | 1 個 85.3%・2 個 13.9%・3 個 0.9% | E-62 | engine/probability.ts DESECRATION_EXCLUSIVE_COUNT |
| 噛み切られた骨を打てるアイテムレベルの上限・古代の骨の段の下限 | 64・40 | E-63 | stage-core.ts GNAWED_MAX_ILVL・engine/probability.ts ANCIENT_BONE_FLOOR |
| 印から打つ骨の下限の倍率 (四捨五入 + 1) | × 0.4 | E-65 | spec/desecrate-specs.ts MARK_FLOOR_RATIO |
| 装備の品質カレンシー 1 個の品質 | +1% か +2% | E-70 | apply-act.ts QUALITY_STEP_ITEM_ROLLS |
| 品質の上限 (既定・最大品質の MOD・インフューザーの超え) | 20%・40%・+10% | E-70a | htc/quality.ts BASE_MAX_QUALITY・RAISED_MAX_QUALITY・INFUSER_OVER_QUALITY |
| カタリスト 1 個の品質 (手順の再生は 1 手 = 1 個) | +1% か +2% (手順 +1%) | E-71a | spec/parts.ts CATALYST_ROLLS・htc/catalysing-setup.ts QUALITY_PER_CATALYST |
| インフューザーで上限を超えた時にコラプトする確率 | 25% | E-74 | apply-extra.ts INFUSER_CORRUPT_P |
| 使う人が変えられる数の既定 (触媒の倍率・聖別の幅) | 0.2・78〜122 | E-84 | stage-tuning.ts |

<!-- ここまで 数の表 -->
