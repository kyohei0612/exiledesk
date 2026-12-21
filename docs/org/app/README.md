# アプリ部長

デスクトップアプリ (Tauri 2 = 画面は Vue・裏は Rust `src-tauri/`) の持ち主。12-21 に置いた (オーナー「アプリも設計からなにまで機械チェックで設計開発監視しよう」「バグ等あればこっちも更新したい」、ブラック 272)。アプリはオーナーの自分用で、本番は Web (G-07)。残した画面はカレンシーランキング・取引履歴・ヴァールの天秤 (ジェムコラプトの賭け・自動ジェム監視)・設定の 4 つ。

## 決まり (docs/org/dev/README.md の「全部の部」の決まりが先。アプリの決まりの正は docs/spec/app.md の A-xx、ここは番号を指すだけ)
1. 新しい事・決まりの変わる直しは先に app.md (G-20)。バグの直しは決まりを変えない (G-25)。
2. 外の API (poe2scout・取引所) は調べ物で叩かない (Y-52)。取引所の検索の間隔の守りは A-40。
3. Web と共有のファイル (owners.txt で「共通」「デザイン」の物) は直さず持ち主へ (G-41)。アプリだけの物は owners.txt の「アプリ」。
4. 型 `pnpm -s exec vue-tsc --noEmit -p tsconfig.json` 0・`cargo check --manifest-path src-tauri/Cargo.toml` 警告 0 で commit (`--only`、文に A 番号)。push とリリースはブラックに頼む (手順 R-40〜R-44)。
5. 見た目・操作の変更はオーナーの OK の後 (G-08。アプリにスイッチは無いので、作った版をオーナーが手元で触って OK の後にリリース)。
6. 配下の手伝いは `.claude/agents/app.md` の型 (置くまでは general-purpose に README を読ませる)。

## 地図
- 入口: `src/main.ts` → `src/App.vue` (左の一覧 `components/LeftSidebar.vue`・中 `CenterContent.vue`・選んだ画面 `state/app-nav.ts`)。
- 画面: カレンシーランキング `views/CurrencyRanking.vue` + `views/currency/` + `components/currency/`、取引履歴 `views/TradeHistory.vue` + `views/trade-history/` + `services/trade-history*`、設定 `views/Settings*.vue`・`views/useAppSettings.ts`。
- 裏 (Rust): `src-tauri/src/` (取引所の門番・捌き速度・画像の束・更新)。設定 `src-tauri/tauri.conf.json` (版・updater の公開鍵と latest.json の置き場)。
- 持ち物: owners.txt の「アプリ」(`src/views/**` の残り・`src-tauri/**`・アプリだけの部品と状態)。Web と共有の物 (`services/trade2/` の一部など) は「共通」。12-21 の付け替え (1d209b40e): 相場 (ランキングの値と分類 `views/currency/ninja-*`・相場ストア・server/live の market.ts) は共通 = ジン部長、ヴァールの天秤 (app.md の D 節、`views/VaalScales.vue`・`views/gem-corrupt/`・`views/gem-watch/` ほか) はジェム部長 (docs/org/gem)。アプリ部長はランキングの画面の外枠・取引履歴・設定・外枠・アプリのリリース。
- 記録: やる事は todo.md、終わった調べは notes/。
