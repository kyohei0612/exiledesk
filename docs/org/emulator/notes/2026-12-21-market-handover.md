# 相場 (カレンシーの値段) をジン部長が引き取る — 段取りと紙の案 (12-21 ジン部長、ブラック 272 の指図)

オーナー 12-21「ならジン部長へ移動管理と、ジェム部長新設で」→「たてて」。出どころを poe.ninja の 1 つにする案 (アプリ部長 `docs/org/app/notes/2026-12-21-web-ranking-plan.md`、オーナー「おすすめで」= 1〜5 全部おすすめ) のうち、B (サーバーの表)・C (Web の読み口と付け替え)・E (見せる分類の表) がジンへ来る。
この紙は ① の段 (引き取る前) の案。**決まりは変えていない** (engine.md・owners.txt はまだ触っていない。G-48 の印はブラックがオーナーに聞く)。

## 段取り
1. 今: アプリ部長がアプリのランキングを poe.ninja へ乗せ替え中 (`src/views/currency/ninja-economy.ts` は未 commit、作業ツリーに差分あり)。**ジンはその間 src/views/currency・state/market-store には手を出さない**。
2. 乗せ替えが commit されたら引き取る: owners.txt の書き換え (下の 2) をブラック経由で入れる → engine.md の相場の節 (下の 1) を入れる (G-20 = 設計図が先)。
3. 引き取った後: B (サーバーの表) → C (Web の読み口の付け替え) の順。サーバーの入口 (index.ts の道・wrangler の cron) と画面の札はほかの部の物なので、その所はブラックへ。本番のサーバーへ出すのは出しの時 (G-38)。

## 1. engine.md の相場の節 (案)
置き場: ③ の「データの出どころ」の次に小見出し `### 相場 (カレンシーの値段)`。番号は空いている E-07〜E-09 (E-01〜06 の続き。E-10 から MOD の節)。① の範囲の「データの出どころ」の行を「データの出どころと相場 (E-07〜09)」に。

- **E-07 相場の出どころは poe.ninja の economy (取引所の値) 1 つ。サーバー (server/live) が 1 時間に 1 回 (毎時 15 分) 取って 1 つの表にし、みなが同じ表を読む。** 読むのはアプリのランキング・Web のランキング・エミュ (打った費用・棚)・シミュ (木の費用)・デイリー (挑戦の費用)・ジェムコラプトの素材・エンジンの価格表 (`services/htc/prices.ts`)。画面の側は `state/market-store.ts` (`marketStore`) を通して読み、poe.ninja・poe2scout を直に取らない (取るのはサーバーだけ = Y-42)。配り口は `/boot.json` (今の相場の形 = 品の id・英語名・高貴建ての値段・リーグ) と `/ranking.json` (ランキングの表)。取れない時は前の表を残し、表の時刻が 2 時間より古ければ帯 `MarketNotice`。アプリは段 3 が出来るまで暫定で直に poe.ninja を取る (1 時間空け、A-10・A-11)。 — 予定 (段 3 で有効。今は poe2scout + フォージマークだけ poe.ninja = Y-51) / オーナー 12-21「アプリ版この際忍者で統一」「ウェブ版だと忍者からは1時間に1回がまるい？」・「おすすめで」 / 確かめ: /boot.json の market.at が 1 時間以内・src と server に poe2scout を取る所が無い (見張りの案、下の 4)
- **E-08 相場のリーグは今のリーグだけ。** 今のリーグ = poe.ninja の `index-state` の economyLeagues で 索引あり (indexed)・HC でない・Standard / Early Access でない物 (② の用語)。前のリーグ・Standard・HC は取らない・出さない。 — 予定 / オーナー 12-21「旧リーグは削除しておk」「ならいらんか　無視で」 / 確かめ: KV `market` のリーグ名と index-state
- **E-09 値段の形と出さない品。** 1 個の値段 = 神建ての `primaryValue`、高貴・カオスは同じ応答の `core.rates` で換える (高貴建ての値段 = primaryValue × rates.exalted)。取引の本数 (`volumePrimaryValue ÷ primaryValue`) が 10 本未満の品は値段を出さない (null = 画面は「—」、`NINJA_MIN_UNITS`)。7 日の線は `sparkline`、取引の推奨は一番よく取引される通貨 (`maxVolumeCurrency`・`maxVolumeRate`)。値の無い品の費用の数え方 (0 か除外か) は各画面の今のまま (エンジンは null を返すだけ)。品は英語名 (`Text`) で引く (エンジンの価格表 `priceByText`)、id で引く所 (ジェムコラプトの素材) は poe.ninja の品の id。 — 予定 / オーナー 12-21 (案の 1・2 = 推奨は一番よく取引される通貨・10 本未満は出さない) / 確かめ: 表を作る関数のテスト (書くだけ、回すのはオーナーが言った時)

書き方の注 (G-20): E-07 が入る commit で、system.md の Y-51 (「相場の元は poe2scout、poe.ninja は穴埋めだけ」) と Y-42 (「相場 (poe2scout) は 1 時間おき」) を「E-07 の取り方」に言い直す (持ち主はサーバー管理人の紙なのでブラックへ)。app.md の A-10〜A-13 はアプリ部長が今言い直している最中なので、段 3 の後に「値は E-07 の表」と 1 行だけ足してもらう。

## 2. owners.txt の書き換えの一覧 (G-48 の印が要る、ブラックがオーナーに聞く)
部の名前は「共通」(持ち主はジン部長) にする。訳: 「ジン」は見張り check-engine-entry が **エンジン** として数える (F・H の数え方、G-42 の golden の範囲)。相場はエンジンでなく境目のデータなので、エンジンの外の「共通」が合う。

| パス | 今 | 案 | 訳 |
|---|---|---|---|
| `src/state/market-store.ts` | 共通 | 共通 (変えない) | もうジン部長の持ち物。README の地図に 1 行足すだけ |
| `src/services/market/**` (今は legacy-rune.ts の行だけ) | 共通 | `src/services/market/** 共通` の 1 行に (今の 1 ファイルの行と入れ替え) | B・C で読み口の小さな関数を足す置き場 |
| `src/api/poe2scout.ts`・`src/api/poe2scout/**` | 共通 | 共通 (変えない) | ④ で消す時もジン |
| `scripts/build-market-fallback.mjs` | 共通 | 共通 (変えない) | 控え market-fallback.json を poe.ninja の表から作るのはジン |
| `server/live/src/market.ts` | 分析 (`server/**`) | **共通** (行を足す、`server/** 分析` より下に) | 取り方と表の作りはジン |
| `server/live/src/market/**` (新しく) | 分析 | **共通** | B で market.ts が 500 行を越えないように取り (ninja の 16 本)・表の作り・ランキングの表を分ける置き場 |
| `src/views/currency/ninja-economy.ts` | アプリ (`src/views/**`) | **共通** (アプリ部長の乗せ替えの commit の後) | 値・換算・本数の切り・推奨 = 値の側。段 3 でサーバーの表を読む形に替える |
| `src/views/currency/ninja-categories.ts` | アプリ | **共通** | 品 → 分類の表 (案 E)。Web のランキングも同じ表を読む |
| `src/views/currency/useCurrencyRanking.ts`・`currency-ranking-cache.ts`・`format.ts` | アプリ | アプリ (変えない) | 画面の状態・前回の保存・見せ方 (説明の文の辞書) は画面の側 |
| `server/live/src/index.ts`・`server/live/wrangler.jsonc` | 分析 | 分析 (変えない) | 道 (`/boot.json`・新しい `/ranking.json`) と cron の表はサーバー管理人。B で足す道は 1 か所なので、そこはブラック経由でサーバー管理人に頼む |
| `src/web/boot.ts`・`MarketNotice.vue`・`WebFooter.vue` | デザイン | デザイン (変えない) | 読み口の呼び出しと札 (「poe2scout」→「poe.ninja」) はデザイン部長へ (C の ③) |

合わせて直す紙 (印は要らない): `docs/org/emulator/README.md` の地図に「相場: state/market-store.ts・services/market/・server/live/src/market*・views/currency/ninja-*.ts (値の側)」の 1 行、`docs/ARCHITECTURE.md` の部ごとの持ち場 (あれば)。

## 3. 引き取った後の B・C の中身 (作る時の段取り、今は作らない)
B (サーバーの表):
1. `server/live/src/market/` に取り (index-state 1 本 + 種類ごとの overview 約 16 本、間を少し空ける)・表の作り (E-09) を置く。アプリ部長の `ninja-economy.ts` の作り (行の形 NinjaRow) をサーバー側へ移し、アプリと 1 つの作りにする (写しを 2 つ持たない)。
2. KV `market` に ① 今の形 (`leagues`・`league`・`items` = ApiId / Text / CurrentPrice 高貴建て / CategoryApiId / IconUrl、ItemId は 0) と ② ランキングの表 (品・分類・3 通貨の値・本数・推奨・7 日の線・取った時刻)。① の形を保つので画面の読む所は触らない。
3. 取れない時は前の値を残し、異常の控え (Y-44) に 1 行。
4. 道 `/ranking.json` (index.ts、サーバー管理人) と cron は今の毎時 15 分のまま。

C (付け替えの照らし、作る前に必ず):
- **品の id**: 読む所で id を直に書いているのはジェムコラプトの素材 (`views/gem-corrupt/materials.ts` の MATERIAL_API) と取引所のペア (`services/trade2/exchange.ts` の itemIdOf、poe.ninja の表では ItemId が 0 = ペアは引かない)。poe2scout の ApiId と poe.ninja の id が同じかを、控え `market-fallback.json` と poe.ninja の写し (アプリ部長の scratchpad の物、外へは取りに行かない) で突き合わせる。
- **英語名**: エンジンの価格表 (`services/htc/prices.ts` → `priceByText`) と price-keys.json の英語名が poe.ninja の `name` に全部あるか。無い物の一覧を作る (費用が「—」になる品)。
- **品の数**: poe2scout にあって poe.ninja の取引所に無い品 (ユニークなど)。`uniquePriceOf` は今どこからも呼ばれていないので、付け替えの時に消す。
- **数の動き (G-20)**: エミュ・シミュ・デイリーの費用の数が数 % 動く・「—」が増え得る (確率は変わらない)。各画面の文で「poe2scout」と書いている所 (WebFooter・htc/prices の source の札・アプリの「Powered by poe2scout」) は各部長へ。
- 順は案の C どおり: ① サーバーの表 → ② Web のランキング (デザイン) → ③ /boot.json の中身を poe.ninja の表に → ④ 中継 `/api/poe2scout` を止める → 消す。

## 4. 見張りの案 (入れるかはブラック・監査へ)
- src と server/live で `poe2scout.com` を取る所が 0 (④ の後)。E-07 の確かめになる。

## 5. system.md の Y-51・Y-42 の言い直しの文の案 (サーバー管理人の紙。ブラックが G-48 の印と一緒に回す、12-21 ブラック)
入れるのは E-07〜09 と同じ commit (段 3 の B が動いた時)。それまでは今の文が正しい。

**Y-42 (本文の「相場」の所だけを替える)**
- 今: 「相場 (poe2scout) は 1 時間おきの毎時 15 分 (poe2scout は GGG の … 乗り換えない。… 全部の乗り換えはしない、オーナー 12-17「穴埋めだけ」、Y-51)」「ブラウザは poe2scout を直に叩かず、要る時は `/api/poe2scout/…` の中継 (端のキャッシュ 10 分)」
- 案: 「相場 (poe.ninja の economy、取り方は engine.md E-07) は 1 時間おきの毎時 15 分 (12-15 オーナー「A」。元は GGG の取引所の 1 時間の写しなので、時間の頭より少し後に取る。12-21 に出どころを poe2scout から poe.ninja の 1 つにした、オーナー「アプリ版この際忍者で統一」「ウェブ版だと忍者からは1時間に1回がまるい？」)」「ブラウザ・アプリは poe.ninja・poe2scout を直に叩かず、/boot.json と /ranking.json を読む (中継 `/api/poe2scout/…` は段 3 の ④ で消した)」
- 例外の行: 「/boot.json で KV に相場が無い時だけ、その場で poe2scout へ取りに行く」→「/boot.json で KV に相場が無い時は控え (Y-41) で動く (その場では取りに行かない)」。※ その場で取るのを残すかは B を作る時にサーバー管理人と決める (残すなら「poe.ninja へ」に替えるだけ)。
- 出どころの行に「12-21 オーナー (出どころを poe.ninja へ、ブラック 272)」を足す。

**Y-51 (全文を替える)**
- 今: 「相場はサーバーが取って全員に同じ物を配る: poe2scout (値段の無いフォージマークの品 … だけ poe.ninja で埋める。…相場の元は poe2scout、poe.ninja は穴埋めだけ) → live の cron (毎時 15 分) → KV `market` → /boot.json → 画面 …」
- 案: 「**Y-51 相場はサーバーが取って全員に同じ物を配る**: poe.ninja の economy (取り方・リーグ・値段の形・出さない品は engine.md E-07〜09、持ち主はジン部長) → live の cron (毎時 15 分) → KV `market` (今の相場の形とランキングの表) → /boot.json (相場) と /ranking.json (ランキング) → 画面とアプリ (表示の通貨は `state/display-currency.ts`)。ビルドの時に控え `market-fallback.json` を作る。」
  「有効。出どころ: 10-07・10-10 (boot.ts・market.ts)、12-17 (フォージマークの穴埋め)、12-21 オーナー「おすすめで」(出どころを poe.ninja の 1 つに、持ち主をジン部長へ)。確かめ: /boot.json の market.at が 1 時間以内。」
- 置き換えの書き方 (G-20): 「相場の元は poe2scout、poe.ninja は穴埋めだけ (12-17)」を「poe.ninja の 1 つ (12-21)」に言い直した。消した古い道 = poe2scout の取り・フォージマークの穴埋め (fillForgemarks)。
- 道の表 (system.md の `/api/poe2scout/*` の行) は ④ で消す時に消す。`/ranking.json` の行 (GET・誰でも・端のキャッシュ・ランキングの表・持ち主 分析) を足す。

## 6. 照らし (12-21、② の段。外へは poe.ninja 16 本 + 本番の /boot.json 1 本だけ。写しはジンの scratchpad の ninja-1221/)
- 種類の名前: アプリ部長が推した 10 個 (Fragments・UncutGems・LineageSupportGems・Idols・Runes・Ritual・Expedition・Delirium・Breach・Verisium) は 10 個とも 200 で取れた。15 種類で 684 品、取引 10 本以上 = 値ありは 601 品。神 = 323.1 高貴・24.32 カオス。
- 品の id: ジェムコラプトの素材の 6 つ (gcp・perfect-jewellers-orb・vaal・crystallised-corruption・uncut-skill-gem-20・uncut-spirit-gem-20) は poe2scout の ApiId と同じ文字で、6 つとも値あり。Thaumaturgic Flux (Level 20) も英語名で引ける (id thaumaturgic-flux-20)。
- エンジンの価格表 (price-keys.json): currency 79 個は全部表にある (10 本未満で「—」は Transmutation Shard・Regal Shard の 2 つ)。骨 11 個は全部値あり。お告げ 45 個のうち 12 個は poe.ninja の表に無い (Sinistral / Dextral Alchemy・Sinistral / Dextral Coronation・Corruption・Greater Annulment・Answered Prayers・Secret Compartments・Reinforcements・Homogenising Exaltation / Coronation・Recombination)、5 個は 10 本未満 (the Hunt・Chaotic の 4 つ)。今の poe2scout でも 12 個のうち 10 個は値段 0 で、値段が無くなるのは Secret Compartments (652 高貴) と Reinforcements (56 高貴) の 2 つ。
- poe2scout で値段があって poe.ninja で無くなる物 (品の種類ごと): ユニーク (装身具 96・防具 249・武器 119・フラスコ 19・ジュエル 14・地図の石板 9・聖域 5)、下位のルーン 37・下位のエッセンス 16・リネージュジェム 6・お告げ 7・鍵 5+1・神殿の論文 3・フラックス 4・Emergent Instinct・Revered Starlit Ore。ユニークの値段を読む所は無い (`uniquePriceOf` は呼ばれていない)。
- 値段の差 (G-20): 神は poe2scout 351.8 → poe.ninja 323.1 高貴 (約 −8%)。カオス・ヴァール・完璧な宝石細工のオーブ・光のお告げ・原石 Lv20 も同じくらい下がる、エッセンスは上がる物もある。エミュ・シミュ・デイリーの費用の数が数 % 動く (確率は変わらない)。
- サーバーの表は写しを返す偽の fetch で回した: 601 行・market 145 KB・ranking 187 KB。Essences が落ちた時は前の表の 66 行を残して failed に入る。

## 7. サーバーの入口の案 (index.ts・gates.ts はサーバー管理人の物。ブラックへ、本番は出しの時 = G-38)
1. `/ranking.json` の道 (index.ts の switch、/boot.json の隣): `const raw = await env.LIVE.get(RANKING_KEY, { cacheTtl: 300 });` → 無ければ 404 (`{"error":"not yet"}`)、あれば `raw` をそのまま `content-type: application/json`・`cache-control: public, max-age=${secondsUntilNextMarket(new Date())}`・CORS で返す。import に `RANKING_KEY` を足す。
2. gates.ts の表に `"/ranking.json": { method: "GET", access: "open", write: false, owner: "分析", limit: "端のキャッシュ (次の取り直しの 7 分後まで、Y-40)", what: "相場のランキングの表 (E-07)" }`。system.md の道の表に同じ 1 行 (持ち主 分析)。
3. index.ts の文: 頭の注の「相場 (poe2scout、値段の無いフォージマークは poe.ninja → KV "market")」→「相場 (poe.ninja → KV "market"・"ranking"、engine.md E-07)」、毎時 15 分の cron の注と alert の文「poe2scout から取れない」→「poe.ninja から取れない」。
4. 中継 `/api/poe2scout/*` は Web のランキング (デザイン) が出来て、読む所が 0 になってから止める (案 C の ④)。まだ src/api/poe2scout/http.ts が開発版と取引履歴の始まりの日 (fetchLeagueStartEpoch) で使っている。

## 8. 相場の読み先をランキングの表 1 つに揃える (12-21 オーナー「ウェブ相場はランキングを参照するから参照先がちがうね整理しようか」→「進めて」、段取りの案)
今: サーバーは同じ取りから KV を 2 つ書く (`market` = /boot.json の相場の形、`ranking` = /ranking.json)。中身の値は同じで形だけ違う。揃えた後: **読むのは KV `ranking` (= /ranking.json) 1 つ**。相場ストアの形 (品の id・英語名・高貴建て) は、読む側が同じ関数 `ninjaMarket` で表から作る。

段取り (上から順。1〜3 は 1 つの出しに入れる):
1. ジン (共通): 表の形と組み立ての関数を、Tauri を読まない `src/services/market/ninja-table.ts` に移す (NinjaEconomy・NinjaRow・ninjaMarket・ninjaRanked・ninjaTrends・ninjaBaseTrends。今は views/currency/ninja-economy.ts の中)。`state/market-store.ts` の読み口の既定を「/ranking.json → ninjaMarket」にし、poe2scout の取り (fetchLeagues・fetchItems) への落ちを消す。`/ranking.json` が取れない時は、ビルドの控え `/ranking-fallback.json` を読む (`services/market/ranking.ts`)。`scripts/build-market-fallback.mjs` は /ranking.json を写す。engine.md E-07 を「みなランキングの表 1 つ」に言い直す (同じ commit)。
2. ほかの部の 1〜2 行 (ブラック経由):
   - デザイン `src/web/main.ts`: /boot.json から相場を入れる setMarketLoader を外す (相場ストアの既定に任せる)。`src/web/boot.ts`: 型 Boot の market と控え /market-fallback.json の読みを外す (live・visitors だけ)。`MarketNotice.vue` は marketStore を見るだけなら触らない。
   - アプリ `src/main.ts`: setMarketLoader を外す (アプリは段取り 4 までは ninja-economy の直の取りを読み口にするので、今のままでもよい。外すのは 4 の時)。
   - デイリー `server/live/src/daily/routes.ts`: お題の相場の写し `prices` を KV market でなく、`market.ts` が出す `marketJsonOf(env)` (KV ranking から ninjaMarket と同じ形) に。D1 の過去のお題の写しは今の形のままなので、daily-cost.ts は触らない。
   - サーバー管理人 `server/live/src/index.ts`: /boot.json の market の欄は移りの間 (段取り 3) は残す。
3. 古い版のブラウザ: 出しの前に読み込んだ古い JS は /boot.json の market を読む。移りの間はサーバーが KV market を ranking から作って書き続け、/boot.json の market の欄も残す (値は同じ表から = ずれない)。次の出し (Web の新しい JS が行き渡った後) で、サーバー管理人が /boot.json の market の欄を外し、ジンが KV market を書くのをやめる (デイリーは 2 の marketJsonOf で KV ranking から作るので困らない)。ビルドの /market-fallback.json もその時に止める。
4. アプリ (段取り ②): 本番に /ranking.json が出た後の版で、`ninja-economy.ts` の直の取り (fetchAll・index-state・15 本) を消し、`getNinjaEconomy` を /ranking.json 1 本に (ジン)。`src/main.ts` の読み口 (アプリ部長) と `src-tauri/capabilities` の poe.ninja の許可 (アプリ部長) を外す。A-10・A-11 の言い直しはアプリ部長。
5. 中継 `/api/poe2scout` (④): 1 で相場ストアの落ち先が無くなり、Web で poe2scout を読むのは取引履歴の始まりの日 (アプリだけ) と取引所のペア (アプリだけ) だけになる。Web のランキングの画面が出来たらサーバー管理人が道を止める。

設計図: E-07 (ジン、1 で)。Y-40 (開いた時に聞くのは /boot.json と /ranking.json の 2 本、どちらも次の取り直しの 7 分後まで覚える)・Y-41 (控えは /ranking-fallback.json)・Y-51 (KV は ranking 1 つ、移りの間だけ market も) はサーバー管理人の紙なので、文の案を 1 の commit に入れるかはブラックが決める。
別の形 (選ばない): /boot.json の market の欄にランキングの表をそのまま入れる (開いた時の問い合わせは 1 本のまま)。古い JS が欄の形の違いで控えに落ちるので、移りが荒い。

## 9. ほかの部へ渡す差分の案 (8 の段取り 2、ジンの 1 が入った後に入れる)
**デザイン `src/web/main.ts`** (デザイン部長): 相場を /boot.json から入れる読み口を外す。外すと相場ストアの既定 (/ranking.json → 控え /ranking-fallback.json) で入る。
- 消す行: `// 相場はサーバーが 1 時間おきに取った物を /boot.json で受け取る …` の注と `setMarketLoader(async () => { const b = await loadBoot(); return b?.market?.items?.length ? … : null; });` の 4 行。
- 使わなくなる import (`setMarketLoader`・`League`・`CurrencyItem`、`loadBoot` はほかで使っていなければ) を外す。

**デザイン `src/web/boot.ts`** (デザイン部長): 相場を読まない形に。移りの間もサーバーは /boot.json の market を返すが、新しい JS は読まない。
- 型: `export interface Boot { live: unknown; visitors?: { today: number; at: string; yesterday: number | null } | null }` (market を外す)。
- `load()`: `return get<Boot>(\`${WEB_API_BASE}/boot.json\`);` だけに (`/market-fallback.json` の控えの読みを外す。相場の控えは services/market/ranking.ts が /ranking-fallback.json を読む = Y-41)。
- 頭の注の「サーバーの /boot.json = 配信の情報 + 相場」「poe2scout (フォージマークの一部は poe.ninja)」を「配信の情報 + 本日の訪問者。相場は /ranking.json (engine.md E-07)」に。
- `WebApp.vue:117` の `marketStore.refreshMarket()` はそのままでよい (45 分で戻った時に表を読み直す)。

**デイリー `server/live/src/daily/routes.ts`** (ブラックが入れる):
- 3 行目の注: 「相場の写し (お題の prices) は KV の "market" (1 時間おきの cron が書く物) をそのまま使う」→「相場の写し (お題の prices) は KV の "ranking" (相場のランキングの表) から今の形を作る (market.ts の marketJsonOf、engine.md E-07)」
- 27 行目: `const prices = () => env.LIVE.get(marketKey);` → `const prices = () => marketJsonOf(env);` と `import { marketJsonOf } from "../market";` を足す。
- 引数 `marketKey` は使わなくなる。`dailyRoute(…, marketKey: string)` の引数と `index.ts:146` の呼び出しの `MARKET_KEY` を外すのは、サーバー管理人の index.ts と同じ commit (8 の段取り 3) でよい (今は残しても動く。noUnusedParameters で型が落ちるなら `_marketKey` に)。
- D1 の過去のお題の写し (prices) は今の形のまま読めるので、`src/views/daily/daily-cost.ts` は触らない (marketJsonOf の返りは /boot.json の market と同じ形)。

**サーバー管理人 `server/live/src/index.ts`** (8 の段取り 3 = 次の出し): /boot.json の `market` の欄を外す (`env.LIVE.get(MARKET_KEY)` と、KV に無い時の `refreshMarket(env)` の呼び出し)。同じ時にジンが market.ts の KV market の書きと、build-market-fallback.mjs の market-fallback.json を止める。

## 10. 段取り 3・5 の差分 (12-21 午後、Web 1.0.29 とサーバーが本番に出た後。ブラックが 1 回で当てる)
差分 = `docs/org/emulator/notes/2026-12-21-market-step35.patch` (4f18d6356 の上で `git apply --check` 通過)。当て方: `git apply docs/org/emulator/notes/2026-12-21-market-step35.patch` → 13 本を `--only` で 1 つの commit に。持ち主がジンでない物が多いので、ブラックが入れる (G-41)。
- サーバー (分析) `server/live/src/index.ts`: /boot.json から相場の欄 (`market`) と KV market の読み・その場の取りを外す (live と visitors だけ)。/ranking.json は KV に表が無い時その場で 1 回取る (前の /boot.json と同じ)。中継 `proxyScout` と道 `/api/poe2scout/…` を消す。dailyRoute の最後の引数 (使っていない `_marketKey`) は RANKING_KEY を渡す。`gates.ts`: 受け口の表から中継の行を外す。
- ジン `server/live/src/market.ts`: `MARKET_KEY` を消し、`refreshMarket` は KV ranking だけに書いて表 (NinjaEconomy) を返す。`scripts/build-market-fallback.mjs`: market-fallback.json を作るのをやめる。`src/api/poe2scout/http.ts`: 注だけ (Web の中継が無い)。
- デイリー `scripts/daily-roll.mjs`: お題の相場の写しを KV market でなく KV ranking から作る (server の marketJsonOf と同じ形、`marketOf` を bundleEntry で読む)。**これを入れないと KV market が古いまま残り、お題の値段が止まる**。
- サーバー (サーバー管理人) `scripts/preview-prod.mjs`・`compare-prod-local.mjs`: 手元の本番の作りの相場の控えを /ranking-fallback.json に。
- 分析 `tests/live-worker.test.ts`: 中継の 2 本を消し、/boot.json の 1 本を「相場の欄は無い・/ranking.json はその場で取る・KV market は書かない」に。
- 設計図: E-07 (ジン)・Y-40・Y-41・Y-42・Y-51 (文だけ) と地図 engine・system。
確かめ (HEAD の写しに当てて): server/live の tsc 0・vue-tsc 0・vitest tests/live-worker.test.ts 18 本通過 (オーナーの「進めて」の 1 本)・地図は差分に入れた。
出しの順: サーバーと Web を同じ出しで (Web の JS は 1986424f5 から /boot.json の相場を読まないので、どちらが先でもよい)。出した後に KV の `market` の鍵は残るが読まれない (消すのは任意、`wrangler kv key delete market --binding LIVE --remote`)。
段取り 4 (アプリ) は 4f18d6356 で入れた。残りはアプリ部長の物: `src/main.ts` の注「素のブラウザでは null を返し…」の言い直しと、`src-tauri/capabilities` の poe.ninja の許可 (もう使わない) を外す事。`src/web/config.ts` (デザイン) の頭の注に「相場の中継 (/api/poe2scout/…)」が残る。

## 11. 値段の推移 (ランキングの行を押すと線、12-21 オーナー「カレンシーランキングはクリックで忍者よろしく値段の推移見ようか」、アプリ部長と決めた形。作り始めはブラックの合図の後)
- 出どころ: cron が毎時の表を作る時に、品ごとの値 (神建て) を貯める (案 B)。貯まるまでの 7 日は表の spark で埋める (案 A、画面の側)。poe.ninja の品ごとの履歴は取らない (Y-42・Y-52)。
- KV 2 つ (無料枠: 書き 1,000/日・cron の CPU 10ms): `ranking-hourly` = 直近 48 時間の毎時の点、毎時書き直す。`ranking-daily` = 日ごと 1 点 (その日の最後の値)、1 日 1 回足す。どちらも列の形 `{league, t0, step, ids:[…], v:[[…]]}`、値は有効 4 桁。リーグが変わったら作り直す。
- 配り口: `/ranking-history.json?id=<品の id>` → `{ hourly: {t0, step, v:[…]}, daily: {t0, step, v:[…]} }` (古い → 新しい、神建て、無い点は null)。端のキャッシュ (Cache API) に次の cron の 7 分後まで。道は index.ts (サーバー管理人) なのでブラック経由。
- 画面の期間の札: 48 時間 (毎時) と 7 日・30 日・リーグ (日ごと)。
- 12-21 オーナー「7日までの推移にしようか…」で日ごとは直近 7 日 (DAILY_POINTS)。返す形はアプリ部長の読む形 (無い側は v が空、両方無ければ 404)。
- 12-21 作った: 貯め (server/live/src/market/history.ts・market.ts の recordHistory) と E-07・Y-51 は b89c5e9e9。道 `/ranking-history.json` (index.ts・gates.ts、分析の持ち物) と受け口の表 (system.md、gates-table --write で作った物) と地図 system は差分 `docs/org/emulator/notes/2026-12-21-ranking-history-route.patch` (4 本、HEAD の写しで gates-table --check ずれ 0・server tsc 0)。当てるのはブラック: `git apply` → 4 本を `--only` で 1 つの commit に。本番は次の出し (cron が 1 回回れば hourly・daily とも 1 点目が入る)。
