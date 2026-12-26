# ExileDesk の全体の地図

PoE2 のクラフトのエミュレーター。**本番は Web** (https://exiledesk.com/、2026-10 から当分は Web だけを更新)。デスクトップアプリ (Tauri 2) もあるが今は触らない (下の「アプリ」)。
ここは「どこに何があって、どう繋がっていて、何を正として扱うか」の地図。「どう動くべきか」の決まりの正は設計図 `docs/spec/` (10-28 から、食い違ったら設計図が正)。細かい経緯は各ファイルの頭のコメントと `docs/decisions/` (ADR)。作業ごとに読む物は `CLAUDE.md`。

```
Web の画面 (src/web/WebApp.vue → src/views/craft-stage/CraftStage.vue)
  └ 状態 (src/state)                … craft-stage.ts (アイテム・工程・持っている物・お告げ)、web-page (ページの印) … 部ごとの物は emulator/・simulator/・tutorial/
      └ 仕組み (src/services/craft-stage)
          ├ カレンシーの動き (spec/)   … 説明文の分解 (対象・動作の部品・制約・お告げ)。ADR-004
          ├ 打つ入口 (apply-currency.ts) … spec で打てない物 (指名・鑑定など) だけ今の関数
          └ エンジン (src/vendor/poe2htc + src/services/htc) … MOD の置き場・重み・段の正
サーバー (Cloudflare Workers)
  ├ server/web  … 画面の配信・シェアのカード (/s/<code>、og-card.js)・レシピのシェア /r/ (Y-30。ベースの読み物のページ /bases/ は 10-31 に消して 410 = Y-84)
  ├ server/live … チャンネル・相場 (/boot.json)・記録 (/log → D1)・要望 (/feedback)・日報・デイリー (src/daily/)・人の記事 (src/post/)
  └ server/signal … 要望の返事の合図 reply.txt (`pnpm deploy:signal`、R-20)
管理画面 (admin/・scripts/admin/、この PC だけ = system.md K 節 Y-110〜)
```

## Web の画面 (クラフトステージ)

| タブ | 入口 | 中身 |
|---|---|---|
| エミュレーター | `views/craft-stage/CraftStage.vue` | ベース選び → 棚 (`components/for-share/shelf/CurrencyShelf.vue`) から持って打つ。アイテム (`components/for-share/item/StageItemCard.vue`)・工程・MOD 一覧 (`StageModList.vue`)・次の手で狙う (`StageAimPanel.vue`)・スパムシミュレーター (別ページ `StageRoutesPage.vue`、運試し `StageRouteLuck.vue`、計算は `services/craft-stage/route-race.ts`。旧カオススパム計算機は 2026-10-19 に消した) |
| チュートリアル (11-23 から画面から入れない = T-40、消さずに隠す) | `views/tutorial/StageCourses.vue`・`StageTopicGuide.vue`・`StageCourseGuide.vue` | 動作を学ぶコース (`services/tutorial/topic-courses.ts`)・実践 (`course-recipes.ts`) |
| シミュレーター (10-26 v0.1.601 から本番。決まりの正は docs/spec/sim-dict.md・sim-rules-*.md) | `views/simulator/tree/SimTreePage.vue` (ページは `?page=sim-base` ベース → `sim-mods` 完成の MOD → `sim-tree` クラフトの道 = ツリー、10-24 夜に分けた。段は web/page.ts の treeStep) | 打ち方を組んで何百人分作る (ADR-002・003 は経緯)。回し方は `services/simulator/tree/` |
| デイリー (クラフトチャレンジ、daily.md) | `views/daily/DailyPage.vue` | 毎日の挑戦の木・順位 (`DailyTreeTabs.vue`・`DailyRankTabs.vue`)。サーバーは `server/live/src/daily/` |
| 人が書く記事 (スイッチ blogPost、post.md) | `views/post/PostPage.vue` | 投稿・いいね・コメント。サーバーは `server/live/src/post/` (D1 `exiledesk-posts`) |
| スキン (PoE1 のスキンの一覧) | `views/skins/SkinsPage.vue` | 絵は `public/mtx-art/` |

開発版だけの物は `state/craft-stage.ts` の `SIM_LOCKED` と `src/web/release-flags.ts` のスイッチで本番から隠す (手元の開発版 `pnpm preview:prod -- --dev` と dev サーバー 1440 では開く。環境の決まりは Y-70・Y-72)。

## 部ごとの持ち場 (2026-10-20 に分け、10-22〜23 に組み替えた。持ち物の正は docs/org/owners.txt (`node scripts/owner-of.mjs <パス>`)、部の決まりの正は設計図 docs/spec/、部の動き方は docs/org/<部>/README.md)

線引き: 結果が変わる物 (付き方・確率・固定される MOD・打てるか) はエンジン、見え方と操作は画面。画面の部長はエンジンにも相手の画面のコードにも触れない。どの画面でも同じ物 (ページの枠・決まった挙動・同じゲームの物の部品) は共有 (デザイン部長)、その作業の流れにしか無い物は各画面。迷ったら画面で作り、2 つ目の画面で要った時に共有へ (オーナー 10-23)。

| 部 (部長) | 画面 | 仕組み | 状態 | テスト |
|---|---|---|---|---|
| データ・エンジン (ジン部長 = データベース、出どころは poe2db が正・トレードは確かめ。画面と部品は持たない) | — | `services/craft-stage/` (spec/・入口 `engine.ts` = 核)・`services/htc/`・`services/mods/`・`services/items/`・`vendor/poe2htc/`・`services/simulator/sim-engine/`・`services/emulator/emu-engine/` (11-07 に移した) | — | — (`tests/*.test.ts` は使って確かめるエミュ、10-26) |
| エミュの画面 (エミュ部長) | `views/craft-stage/` | `services/emulator/` (エンジンの入口から取る) | `state/emulator/` | `tests/*.test.ts` |
| シミュの画面 (シミュ部長) | `views/simulator/` | `services/simulator/` (`htc/` はアプリ専用・凍結) | `state/simulator/` | 見張りの台本 (`scripts/tree-*`・`sim-watch/`) |
| チュートリアル (シミュ部長) | `views/tutorial/` (Video*・コース) | `services/tutorial/` | `state/tutorial/` | `tests/tutorial/` |
| 画面の土台 (デザイン部長): 両方で一緒の部品・決まった挙動・見た目 | `components/` (`for-share/` = 棚・カード・MOD 表の土台)・`web/`・`composables/`・`utils/`・`web.html`・`style.css`・`styles/`・`i18n/lang.ts`・GLOSSARY.md | — | `state/for-share/` | — |
| 共通 (データの境目、ジン部長) | — | `i18n/` のゲームのデータ・`services/money.ts`・`services/telemetry/` ほか | `state/` の直下 (`craft-stage.ts`・`web-page.ts`・`display-currency.ts` ほか) | — |

エンジンの核 (ジン部長): `craft-stage/` の `types.ts`・`run-plan.ts`・`contract.ts`、乱数 `htc/rng.ts`。画面 (エミュ・シミュ・チュートリアル)・解析君は入口から取る (核は `engine.ts`、画面の要望の物は出した側だけが `services/simulator/sim-engine.ts` / `services/emulator/emu-engine.ts` から。10-26 に craft-stage/ の engine-sim.ts・engine-emu.ts から移した。分け方は org/emulator/notes/2026-10-22-entry-split-plan.md)。`services/simulator/htc/` はアプリ専用・凍結で Web から import しない。craft-stage/ に残した共通の境目: `share.ts`・`trade-search.ts`。htc/ の `buy-or-craft.ts`・`prices.ts`・`paste*.ts` もアプリ・各部がまたがって使うので htc/ に残した。scripts/ の下の置き場 (analysis・admin・ai-tree・sim-watch・rule-map ほか) の持ち主も owners.txt で引く。

この表に無い部もコードを持つ: デイリー (`views/daily/`・`server/live/src/daily/`)・サーバー管理人 (owners.txt の部は「分析」と「サーバー」、`server/`・`admin/`・`scripts/admin/`)・解析 (`scripts/analysis/`・`tests/golden/`)・記事 (`src/data/blog/`)・スキン (`views/skins/`)・動画 (`video/`)・最終チェック (`scripts/bump-version.mjs` ほか)。置き場ごとの正は owners.txt。コードを持たない部 (docs/org/): リサーチ長。出す前の確かめは作った部長とオーナー (R-09・R-18、猿は回さない。モンキー隊長は 10-31 にアーカイブ)。

## 何を正とするか (同じ事を 2 か所でやらない)

- **カレンシー・お告げの動き** … `services/craft-stage/spec/` の説明文の分解 (`*-specs.ts` = カレンシーごとの対象・動作・制約、`parts.ts` = 動作の部品、`judge.ts` = 打てるか、`run-spec.ts` = 打つ、`odds.ts` = 確率表)。
  カレンシー固有の処理を書き足さず、部品とお告げの効き目 (`OmenEffect`) で表す。決めた決まりの一覧は `docs/reviews/2026-10-17-rule-checklist.md`。
- **MOD の置き場・重み・段** … エンジンの**行** (`Gloves_str` など。STR / DEX / INT、ワンドの属性で分かれる)。読み込みは `services/htc/patch.ts` の `loadHtcPatch()`
  (同梱データ + `extra-bases.json` + `weight-overrides.ts` + poe2db の直し `poe2db-pool-fixes.json`)。ベース名 → 行は `services/htc/bridge.ts` の `classOfBase`。
  画面で MOD を並べるのは `services/craft-stage/mod-list.ts` の `modListFor`。
- **MOD の決まり (系統・重み・出やすさ)** … `services/mods/mod-rules.ts`。`m.family` を直接比べたり、段の重みを自分で足したりしない。
- **確率の表** … `services/craft-stage/held-odds.ts` (棚の確率)・`aim-odds.ts` (次の手で狙う)・`route-race.ts` (スパムシミュレーターの 100 人)・`services/emulator/emu-engine/chaos-spam.ts` (運の順位のまとめの式)。打つ処理と同じ部品を使う。
- **ベースの一覧** … `services/items/base-catalog.ts` と `components/items/BaseCatalog.vue`。今のゲームに無いベースは `removed-bases.json` で外す。
- **部位のまとまり** … `services/mods/item-classes.ts` (クライアントの ItemClasses。部位の名前を手で並べない)。
- **ゲームの名前・文面** … poe2db (日本語・英語は同じページ)。食い違ったら poe2db に合わせる。自分で訳さない (今ある `src/i18n/*-client.json`・`currency-hover-*.json` は下の「データの出どころ」の記録どおり)。画面の言葉は `i18n/lang.ts` の `tr("日本語", "English")`、MOD の文は `modText`。
- **お金** … `services/money.ts`、画面に出す時は `state/display-currency.ts` (費用は切り上げ・収入は切り下げ)。
- **アイテムの色** … `src/style.css` の `@theme`。色コードを画面に直接書かない。ゲームの絵の枠・ボタンは `styles/game-ui.css` (`.g-panel`・`.g-tab`・`.g-btn`)。
- **更新内容** … `src/data/changelog-notes.json` (日本語) と `changelog-notes-en.json` (英語)。`scripts/build-changelog.mjs` が `changelog.json` を作る (タグの無い Web だけの版も入る)。
- **分析の記録** … 画面は `utils/log-record.ts` の `logRecord` を呼ぶだけ (`services/telemetry/log-sender.ts` が送る、`src/web/track.ts` が入口・画面の切り替え)。

新しい画面を作る時も上の置き場から取る。直す時は置き場の 1 か所を直せば全部の画面が変わる。1 ファイル 500 行まで。

## データの出どころ

出どころの順は設計図 E-01 (poe2db が正、トレードは確かめ)。クライアントは正しさの根拠にしない (10-17、E-01〜04)。下の表のクライアントの行は、今ある JSON・絵をどこから作ったかの記録。

| 何 | どこから | 作り直し |
|---|---|---|
| 作り直しの順の全部 (下の行の台本を 1 本道で) | — | `pnpm data:all` (一覧だけ)・`pnpm data:all --run` (手元の写しで作れる段を順に)。直しが当て先を失っていないかは `pnpm check:data-fixes` (E-06) |
| アイテム名・MOD の文面・ジェム・エッセンス・値段の鍵・ベースの数値 | ゲームのクライアント (`pathofexile-dat`) | `pnpm data:client` (17 段) |
| 説明文 (カレンシー・用語集・ジェム・ユニーク)・MOD の stat とタグ・部位のまとまり・足すタグ・ルーン・防御の数・はめ方・元素の変換 | ゲームのクライアント | `data:client` には入っていない。`pnpm data:all` の client2 の束 (20 段) |
| 付く・付かない・ベースの有無 (確かめの出どころ、消さない。正は poe2db) | トレードのデータ (`services/items/tradeable-bases.json`・`i18n/trade2-*.json`) | `scripts/build-tradeable-bases.mjs`・`scripts/build-trade2-*.mjs` |
| MOD の置き場・重み | poe2db (同梱エンジン + 台本の出力 `poe2db-pool-fixes.json` + 手の足し `poe2db-pool-fixes-hand.json`)。冒涜専用は全部同じ重み | `scripts/build-poe2db-fixes.mjs` (出力だけを 0 から書く。手の足しは別ファイルなので消えない)、照合は `scripts/audit-poe2db-mods.mjs` |
| 土台の MOD・ベースの表 (`src/vendor/poe2htc/data/`) | 上流の取り込み (ゲームの版 0.5.0 のまま、1.0 の前) | 作る台本は無い。今のゲーム (1.0) との差は、1.0 のクライアントの表 (いつも読む `*-100` の重ね。スイッチ client100 は 12-18 に片付けた) と上の行の直しを重ねて埋める |
| 付き方の正解 | Craft of Exile の写し (`data-cache/coe-beta-package_poe2.js`、重みは `coe-beta-data.json`) とオーナーのゲームでの確認 | 写しを取る台本は無い (控えは非公開の repo exiledesk-data) |
| ベース・ユニーク・ルーンの絵 | クライアントの DDS → webp (`public/<pack>/`) | `pnpm data:client` |
| 相場 | poe.ninja の economy をサーバーの cron が 1 時間おき (毎時 15 分) に取り、ランキングの表 `/ranking.json` で配る (engine.md E-07・system.md Y-40・Y-51) | server/live |

## 配布

- **Web**: 版上げと出し方は設計図 release.md の R-06・R-08 (`pnpm deploy:web` = 木の見張り `recipe-guards.mjs` → `pnpm build:web` → 出す前の見張り `pre-deploy-guard.mjs` → `server/web` の deploy。見張りが × なら止まる)。タグは打たない。
  `pnpm build:web` の最後に `scripts/build-seo-pages.mjs` が sitemap.xml を作り、続けて `build-blog-pages.mjs`・`build-cosmetics-pages.mjs` が回る (ベースの読み物のページ `/bases/` は Y-84 で消して 410)。
- **開発版**: 手元だけ。`pnpm preview:prod -- --dev` → http://dev.exiledesk.localhost:1461/ (本番と同じ Worker、チュートリアル・シミュレーターが開く、記録は送らない)。Cloudflare に開発版は置かない (Y-70、web-dev は 10-24 に消した)。オーナーの確かめは 1440 (R-13)、1460 / 1461 を立てる時と見る物は R-09。
- **サーバー**: `pnpm -C server/live run deploy` (cd をつながない = G-33、出すのは印が要る = G-38。手順は `server/live/README.md`)。D1 は `exiledesk-logs` と人の記事の `exiledesk-posts` (P-xx) の 2 つ、KV は増やさない。

## テスト

- テストを回す・足すのはオーナーが言った時だけ (G-26d)。回す時は `pnpm -s exec vitest run <ファイル>` で触った所だけ。CI (`tests.yml`) は手で回す時だけ (2026-11-12 に push ごとの回しをやめた)。main 全体の見張りは `node scripts/check-all.mjs` (出す前と日に 1 回、B1)。
- カレンシーの動きを変えたら `tests/currency-spec-golden.test.ts` (結果の見張り) も。わざと変えた時は `GOLDEN_WRITE=1` で取り直す。
- 期待値は外の正解 (出どころの順は E-01〜04 = poe2db が正・トレードは確かめ・Craft of Exile・オーナーのゲーム) から。自分のコードの写しでテストを作らない (G-22)。

## 開発を始める

1. Node 24 (tests.yml と同じ)・pnpm 10 (アプリを触るなら Rust stable も)
2. `pnpm install`
3. `pnpm dev:web` → http://localhost:1440/web.html (`/` はアプリの入口)
4. 型は `pnpm -s exec vue-tsc --noEmit -p tsconfig.json`

## アプリ (オーナーの自分用、アプリ部長)

決まりの正は設計図 `docs/spec/app.md` (A-xx)、出し方は release.md の R-40〜R-44 (署名付きの `pnpm tauri build` → 画像の束 → latest.json → GitHub リリース)、持ち主はアプリ部長 (`docs/org/app/`)。12-21 に 4 画面 (カレンシーランキング・取引履歴・ヴァールの天秤・設定) に絞り、poe.ninja に関わる所は消した (G-07)。
画面は Vue (入口 `src/main.ts` → `src/App.vue`)、裏は Rust (`src-tauri/src`: 取引所 trade2 の門番・取引履歴・捌き速度の巡回・画像の束・更新)。取引所の間隔の守りは A-40。
