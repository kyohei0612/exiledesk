# 全体の機械管理の抜け (12-21、監査部長。ブラック 272 の指図)

出どころ: オーナー 12-21「全体機械管理チェックしようか　抜けあるところとか機械的に管理できてないところを洗ってくれ」→「たてて」。
読むだけ (直さない、AU-04)。テストは回していない (vitest・cargo test は 0 回)。回したのは軽い見張りの台本だけ (地図の数え・check-guard-list・pre-deploy-guard --check・check-g05-names・check-spec-tidy)。HEAD = d127f951d (12-21 11:57) の作業場。
札: 〔回した〕台本を今の作業場で回した /〔記録〕check-all の記録を読んだ /〔理屈〕読んだだけ。
最後の列: **機械** = 機械で直せる (台本・一覧の生成・登録の足し) / **見張り** = 見張りを足す / **決め** = 決めが要る (オーナーかブラック)。

## ① 決まり ⇄ 見張り

### ①-1 見張りの無い行 (地図 rule-map の noWatch) 〔回した〕
頼みの「117 本」は再現できなかった (今の地図 11 枚の合計は 634。地図の紙と数えだけの回しで同じ数)。下は今の数。「数を持つ印」= 紙の文に数・上限 (n つまで・n 秒・n%・px・行) がある印の行 = テストか台本で見やすい物 (字の拾いなので粗い。人が読んで絞る)。

| 紙 | 見張り無し | うち口 | うち印 | 数を持つ印 | 数を持つ印の例 |
|---|---|---|---|---|---|
| README | 21 | 20 | 1 | 0 |  |
| app | 31 | 2 | 29 | 20 | A-01 A-02 A-11 A-13 A-14 A-16 A-17 A-22 A-23 A-24 A-25 A-31 A-33 A-34 A-35 A-40 A-41 A-42 A-44 A-45 |
| audit | 1 | 1 | 0 | 0 |  |
| daily | 145 | 6 | 139 | 93 | D-01 D-02b D-03 D-03d D-03f D-05b D-06c D-06d D-10 D-10c D-11 D-12 D-14 D-14b D-14c D-14e D-14f D-15 D-20 D-20b D-20c D-21 D-30 D-32 D-32c D-32d D-33 D-33b D-35b D-35c D-35d D-35e D-35e2 D-35g D-36b D-36d D-37 D-37b2 D-37e3 D-37e4 ほか |
| emu | 62 | 6 | 56 | 31 | M-02 M-03 M-05 M-06b M-06c M-06d M-11 M-12 M-14 M-16 M-17 M-18 M-18b M-18c M-19 M-20 M-21 M-30 M-31b M-32 M-33 M-44 M-46 M-52 M-53 M-54 M-60 M-61 M-62 M-64 M-70 |
| engine | 94 | 12 | 82 | 53 | E-03 E-10a E-11 E-11d E-11e E-11f E-11g E-11h E-11i E-18d E-21 E-24 E-27a E-28 E-29 E-29a E-29b E-35 E-37 E-38 E-40 E-42 E-43a E-50 E-52 E-55 E-56 E-57 E-60c E-61 E-66 E-69a E-70 E-71a E-74 E-75 E-76 E-76a E-78 E-79 ほか |
| post | 46 | 1 | 45 | 27 | P-02 P-04 P-05 P-07 P-09 P-09b P-24 P-25 P-26 P-27 P-22 P-30 P-32 P-33 P-35 P-42 P-52 P-71 P-72 P-73 P-76 P-79 P-79b P-104 P-98 P-94 P-95 |
| release | 18 | 12 | 6 | 3 | R-02 R-11 R-30 |
| shared-ui | 116 | 18 | 98 | 68 | U-05b U-05c U-05d U-05g U-10 U-10d U-11 U-12 U-12c U-12d U-12s U-12f U-12h U-12h2 U-12i U-12i2 U-12j U-12l U-12k U-12m U-12n U-12o U-12r4 U-12r5 U-12q U-12q2 U-12r3 U-34 U-13 U-13a U-13b U-13e U-13f U-13g U-14 U-15a U-16 U-18 U-19 U-20 ほか |
| system | 80 | 20 | 60 | 39 | Y-02 Y-13 Y-14 Y-20 Y-21 Y-22 Y-23 Y-24 Y-30 Y-32 Y-33 Y-34 Y-35 Y-35b Y-40 Y-42 Y-43 Y-43b Y-43c Y-44 Y-45 Y-46 Y-51 Y-60 Y-60b Y-61 Y-63 Y-66 Y-67 Y-72 Y-94 Y-94b Y-115 Y-117 Y-120b Y-100 Y-101 Y-104 Y-105 |
| tutorial | 20 | 4 | 16 | 7 | T-09 T-10 T-12 T-20 T-22 T-23 T-30 |
| 計 | 634 | 102 | 532 | 341 | |

読み:
- シミュの紙 (sim-rules-*.md、地図 sim-rule-map、持ち主シミュ部長) は上の表の外: 行 774・見張り無し 720 (〔回した〕`node scripts/sim-rule-map.mjs`)。古い番号の印 2031 か所・迷う印 1947 か所もあり、シミュの見張りの数えは別の大きな山。
- 印 532 行はコードに印があるがテストにも回る台本にも番号が無い。数を持つ 341 行が先に見張りにしやすい所。重いのはデイリー 93・一緒の部品 68・エンジン 53・システム 39。
- アプリ (12-21 新しい紙) は 34 印のうち 29 が見張り無し。見張りがあるのは R-40〜44 (check-app-release)・A-36 (check-gem-math) くらい。

### ①-2 数えの作りの穴 〔理屈〕
| 物 | 今 | 機械にする案 | 持ち主 | 区分 |
|---|---|---|---|---|
| Rust のテスト (`src-tauri` の `#[test]` 60 本。A-40 の 5 分 22 本は `trade2/pace.rs` に 6 本) | 地図は tests/ と回る台本だけを見張りに数えるので、Rust のテストに番号があっても「見張り無し」。しかも check-all も commit の見張りも `cargo test` を回さない = 書いただけ | check-all に `cargo test --manifest-path src-tauri/Cargo.toml` を「変わった時だけ」(src-tauri/ が変わった時) で 1 本足し、sim-rule-map の WATCH_DIR に `src-tauri/.*#[cfg(test)]` の所を数える形を足す | 監査 (台本) + アプリ / ジェム (テストの番号) | 見張り |
| 〔口〕の行は見張りがあっても「見張り無し」 | 地図は 口 の行を印の場所に関わらず全部見張り無しに数える (rule-map.mjs:169)。口 102 のうち 25 はコードに番号があり、回る台本が守る物もある (U-87・U-88 = pre-deploy-guard、R-08b = フック exiledesk-guard と deploy-signal、R-09 = pre-deploy-guard)。フックの .cjs に番号がある見張り無しの行は 16 (R-02・R-08・R-08b・R-09・U-87・U-88・E-11・E-12・E-33・Y-70b・Y-114・Y-117・G-07・G-08・G-22b・D-15) で、全部 口 | 口 でも回る台本・フックに番号があれば「見張りあり (口)」と分けて数える (rule-map の noWatch の数え方。控えの数が下がるだけで上げない) | 監査 (台本) | 機械 |
| 頼みの数 117 と地図の 634 の違い | どの数えで 117 か不明 | 出どころの数えを決める (地図の noWatch か、別の数えか) | ブラック | 決め |

### ①-3 見張りが指す決まりの無い台本 〔回した〕(check-all の CHECKS の台本の頭と中の番号を拾った)
| 台本 | 今 | 案 | 持ち主 | 区分 |
|---|---|---|---|---|
| `scripts/check-flow.mjs` (捌き速度の判定の検算、check-all の 1 本) | 台本の中に決まりの番号が 1 つも無い。紙にも名前が出てこない | app.md の取引履歴の節 (A-2x) か A-44 に番号を足し、台本の頭に書く | ジェム (owners.txt) / アプリ | 機械 |
| `scripts/check-client-vs-db-100.mjs`・`check-currency-db-100.mjs` | 番号なし (AU-11 の文に名前だけ) | E-10 / E-01 を台本の頭に | ジン | 機械 |
| `scripts/audit-poe2db-tags.mjs` | 番号は check-all の札 (E-01) だけ | 台本の頭に E-01 | ジン | 機械 |
| フックの `gitplain.cjs`・`place-read.cjs`・`run.cjs` | 番号なし (部品なら良い) | 部品と書く | ブラック | 決め |

## ② 手で並べている一覧
手伝いの Agent (監査の 2 人目) が読み、重い所 (1・2・Web のタブ) は監査部長が読み直した。重い順。

| # | 物 | 手書きの場所 | 今の見張り | 機械にする案 | 持ち主 | 区分 |
|---|---|---|---|---|---|---|
| 1 | 地図の紙の一覧 **ずれ** | `scripts/rule-paper-touch.mjs:20` の PAPERS は 9 枚 (app・audit が無い)。`scripts/audit-run.mjs:32` はそれに audit を足すだけ (app 無し)。check-all・commit-more の MAP_PAPERS は 11 枚 | 無し。A-xx・AU-xx の印のコードを変えても「紙も一緒に」(B15) が効かない。監査の回 (AU-13) も app.md を数えない〔回した: 行を読んだ〕 | 正を 1 つ (`docs/spec/rule-map/*.md` を readdir、sim-rule-map はもうこの形) にして 4 か所が読む | 監査 (rule-paper-touch・audit-run)、commit-more はブラック | 機械 |
| 2 | Web の `?page=` の一覧 (page.ts の中に 4 つ) **ずれ** | `src/web/page.ts` の URL を作る所 332-344・題 351-365・読む所 399-426・ページを移った印 455-467 | 無し。印の所に `page=vaal`・`page=market` が無く、天秤と相場のページを移った印 (Y-13・Y-105) が送られていない〔回した: 行を読んだ〕 | ページの表 1 つ (web-tabs.json を広げる) から q・題 ja/en・印の名を回す | デザイン (印の要る・要らないは分析) | 機械 (印を足すかは決め) |
| 3 | 管理画面のスイッチ = Web のタブ | 54d26e8ed で `src/web/web-tabs.json` が正になった | `scripts/check-web-tabs.mjs` は今 OK (タブ 6 = スイッチ 6)〔回した〕。ただし check-all・commit-more・PROTECTED のどれにも登録が無い = 回らない | check-all の CHECKS と commit の見張り、PROTECTED に足す (G-48) | サーバー + ブラック | 見張り |
| 4 | 守りの一覧 PROTECTED | `scripts/commit-index.cjs:35-61` | check-guard-list (check-all 登録済み) が今赤、守りの外 6 本 (④) | PROTECTED に足すか WAIT に訳つきで | ブラック (G-48) | 決め |
| 5 | 見た目の見張りの場面 | `src/web/visual-scene-table.ts` に page=vaal・page=market の場面が無い | 「どのページにも場面がある」を見る物が無い (天秤は check-vaal-look が別に見る) | 2 のページの表と突き合わせる台本 | デザイン | 決め |
| 6 | アプリの左のタブの id | `LeftSidebar.vue:22`・`:38-45`・`CenterContent.vue:16-20`・`useKeyboardShortcuts.ts:42-44`・`app-nav.ts:14` (`ref<string>` で型が縛らない) | 無し | id を `as const` の表 1 つにして union 型 = vue-tsc が抜けを見る | アプリ | 機械 |
| 7 | poe.ninja の種類 NINJA_TYPES (15) | `src/views/currency/ninja-categories.ts:20` と `server/live/src/market/ninja.ts:14` (今は同じ並び) | テストは別々に長さ 15 を見るだけ | 片方を正にして import か、揃いを見るテスト 1 本 | ジン (共通) | 機械 |
| 8 | MAP_PAPERS・TABLES の写し | `scripts/check-all.mjs:111,113` と `.claude/hooks/commit-more.cjs:37,40`。MAP_PAPERS は 11 で揃う。TABLES は 9 と 11 (残り 2 は check-all の別の行) | 無し (12-10 B11 で手で揃えた) | check-all が commit-more の表を読む | 監査 + ブラック (G-48) | 機械 |
| 9 | 部の一覧 | `docs/org/owners.txt` 19 部・`exiledesk-guard.cjs:44-60` の DEPTS (owners.txt に無い「モンキー」)・`docs/org/*/` 16・`.claude/agents/` 15・CLAUDE.md の表 | 無し | owners.txt に部の札 (題の頭・フォルダ名・手伝いの型) の表を足し、揃いを見る台本 | ブラック + 監査 | 決め |
| 10 | サイトマップの固定の URL | `scripts/build-seo-pages.mjs:196` の fixed 10 本 | 無し | `public/**/*.html` を読んで作る | サーバー | 機械 |
| 11 | 更新内容の ja/en | `changelog-notes.json` 485 版・`-en.json` 427 版 (差は英語を始める前の 0.1.448〜0.1.507) | `build-changelog.mjs:75` は次の版だけ知らせ (止めない)。出しはフック G-44 が止める | 知らせを止めに (G-44 と重ならないかも見る) | 最終チェック | 見張り |
| 12 | 1.0 のカレンシーの説明 ja/en | `currency-hover-100-ja.json` 230・`-en` 259 (ja だけ 6・en だけ 35) | 揃いを見ているか読めなかった | 抜けが意図かを決め、揃いを見る | ジン | 決め |
| 13 | 言葉 keywords ja/en | 924 / 921 (ja だけ ChaosOrb・OrbOfTransmutation・RegalOrb) | 読めなかった | 意図なら札 | ジン | 決め |
| 14 | 設計図の紙の表 | `docs/spec/README.md` ② の表・CLAUDE.md の表・`docs/spec/*.md` | 見つからなかった | ② の表と実物の紙の揃いを見る台本 | ブラック | 見張り |
| 15 | owners.txt の置き場 | ③ の「owners.txt の置き場の足し忘れ」 | 無し | ③ と同じ | — | 見張り |

見張りがあって揃っている物 (足さなくてよい): スイッチの名前 (`release-flags-list.ts` の型・check-spec-tidy F-3・pre-deploy-guard の data-flag・check-release-tidy は今ずれ 0〔回した〕)・カレンシー / ジェムの説明 ja/en (1176/1176・1367/1367、build 台本が作る)・画面の文 (`tr("日本語","English")` の対で鍵のファイルが無い)。

## ③ 12-21 に増えた所

| 物 | 今 | 機械にする案 | 持ち主 | 区分 |
|---|---|---|---|---|
| 書いただけで回していないテスト 〔記録〕 | `tests/app-changelog-off.test.ts` (11:25)・`tests/currency-ninja-categories.test.ts` (11:13) は最後の vitest 全部 (11:04、c9458c874) より後で、check-all で 1 度も回っていない。`tests/market-ninja.test.ts` (10:42) は 11:04 の回しに入った (その回の赤は live-worker の 1 本だけ = market-ninja は ○ の見込み〔記録〕) | 新しい test の commit で git の commit-msg が裏の `check-all --only "vitest 全部"` を立てる (今はフックと json だけ) か、check-all に「足した test だけ」の軽い 1 本 | 監査 (台本) + ブラック (登録) | 見張り |
| Rust のテスト 60 本 〔理屈〕 | どの見張りも `cargo test` を回さない (①-2 と同じ)。アプリの出し (R-40〜44) は cargo check の警告 0 だけ | check-app-release か check-all に cargo test | アプリ・ジェム + 監査 | 見張り |
| 管理画面 `admin/` の型 〔理屈〕 | 型 vue-tsc は `tsconfig.json` (src だけ)。`admin/tsconfig.admin.json`・`server/live/tsconfig.json` の型は check-all に無い | check-all に `vue-tsc -p admin/tsconfig.admin.json`・`tsc -p server/live` を「変わった時だけ」で | 監査 + サーバー | 見張り |
| owners.txt の置き場の足し忘れ 〔回した〕 | 12-20〜21 に足したファイルで、持ち主が既定の `**` 共通 (= ジン) に落ちる物: `docs/spec/app.md` (アプリ)・`scripts/check-app-release.mjs`・`scripts/app-latest-json.mjs` (アプリ)・`scripts/check-vaal-look.mjs` (デザイン)・`scripts/check-web-tabs.mjs` (サーバー)・`server/live/src/market/ninja.ts`・`src/services/market/*`・`scripts/dev-ranking-fallback.mjs`。新しいテスト 3 本は `tests/*.test.ts` = エミュに落ちる (中身はアプリ・ジン) | check-all に「新しいファイルが `**` に落ちたら知らせ」の 1 本 (owner-of.mjs の --status の形で、前の出しから足したファイルだけ)。owners.txt の書き換えは G-48 | 監査 (台本)、owners.txt はブラック | 見張り |
| 決まりと動きのずれ: 古い中継 `/api/poe2scout/*` 〔理屈〕 | Y-42 は相場を poe.ninja 1 つにしたが、受け口の表 (`server/live/src/gates.ts:83`) と `src/api/poe2scout/http.ts` は中継を残す (Y-42 の文は「古い中継」と書いて止め時を持つ)。止め時の見張りは無い | Y-42 に止める日を書き、check-all の受け口の表 (gates-table) で日を過ぎたら赤 | サーバー・ジン | 決め |
| アプリの紙 app.md 〔回した〕 | 34 印のうち 29 が見張り無し。数を持つ 20 行 (A-41 の 7 つまで・A-42 の 1〜24 時間・A-11 の 1 時間・A-40 の間隔 ほか) は TS / Rust の定数で見やすい | A-41・A-42 は `watch-settings-defaults.ts` の定数のテスト、A-40 は pace.rs のテストに番号 + cargo test を回す | アプリ・ジェム | 見張り |
| 相場 E-07〜09・/ranking.json 〔回した〕 | E-07〜09 は見張りあり (market-ninja・currency-ninja-categories)。/ranking.json は受け口の表 (gates.ts:80) にあり | — (足りている) | ジン・サーバー | — |
| Web のヴァールの天秤・相場のタブ 〔回した〕 | U-49g・U-49h は `check-vaal-look.mjs` (d127f951d で入った、check-all の 1 本)。ただし守りの一覧 (PROTECTED) の外で check-guard-list が赤 | ④ の guard-list と同じ | デザイン / ブラック | 機械 |
| 管理画面のスイッチ = Web のタブ 〔回した〕 | 54d26e8ed で入った。check-web-tabs は今 OK だが、どの見張りにも登録が無い (② 3) | 登録 (check-all・commit の見張り・PROTECTED) | サーバー + ブラック | 見張り |

## ④ main 全体の見張り (check-all) の赤

11:05 の回し (`--release`、HEAD c9458c874、55 本) の赤 6 本と、今 (d127f951d の作業場) 軽い台本を回し直した結果。今朝 09:24 の日に 1 回 (51 本) は赤 0、12-20 09:13 の日に 1 回は vitest 全部の 1 本。

| 赤 | 中身 (11:05) | 今 | 持ち主 | 区分 |
|---|---|---|---|---|
| check-vaal-look (U-49g) | 回らなかった: 台本が無い (check-all に先に登録され、台本の commit が後) | 台本は d127f951d で入った〔回した: 有る〕。次の回しで消える見込み。代わりに check-guard-list の守りの外に入った | デザイン | 機械 (次の回しで消える) |
| G-05 画面の名前の直書き (控え) | `src/views/currency/ninja-economy.ts:187〜189` に Exalted Orb など 3 つ | ninja-economy は直ったが、`src/views/currency/ninja-categories.ts` に 12 (控え 0) で赤のまま〔回した〕 | owners.txt では共通 (= ジン)。書いたのはアプリ部長 (dd160a63c・c689da147) | 機械 (名前をデータから引く) か決め (控えを上げる = G-48) |
| check-spec-tidy (前の出し f7edde999 から) | A-35 に経緯 (オーナーの言葉が 2 つ以上)。A-34 の 23% は知らせだけ | 同じで赤〔回した〕 | ジェム (A-35 は D 節) | 機械 (経緯を history/app.md へ) |
| 出す前の表 pre-deploy-guard --check | RELEASE_MARKS に R-40〜44 が無い | 699fc81b1 (11:06 最終チェック) で直り、今 ○〔回した〕 | 最終チェック | 済 |
| 守りの一覧の足し忘れ check-guard-list (G-48) | 守りの外 5: check-gem-math・check-flow・check-app-release・asset-packs・app-latest-json | 6 に増えた (+ check-vaal-look)〔回した〕 | PROTECTED はブラック (G-48 の印)。台本の持ち主はジェム・アプリ・デザイン | 機械 (印の後に PROTECTED へ足す) |
| vitest 全部 | `tests/live-worker.test.ts` の「/boot.json は配信の情報と相場を 1 回で…」1 本が落ちた | テストの偽の fetch が poe2scout の形 (`ApiId`・`CurrentPrice`・`/Leagues`) のまま。相場を poe.ninja に替えた (d7d78b780・b2ccefeff・9700f8c71・cf969f179) のにテストが古い見込み〔理屈、回していない〕 | テストは分析 (owners.txt `tests/live-worker*`)、動きを変えたのはジン・サーバー | 機械 (テストを poe.ninja の形に) |

既知の赤の札 (known-red.json) は 0 件。

## 直しの案 (おすすめ順、振るのはブラック)
1. **地図の紙の一覧を 1 つに** (② 1・8): rule-paper-touch・audit-run が app.md を見ていない = 12-21 の紙が「紙も一緒に」の外。監査の台本 2 本は監査部長が直せる (readdir)。commit-more の写しはブラック (G-48)。
2. **check-all の今の赤を消す** (④): live-worker のテストを poe.ninja の形に (分析 / ジン)・A-35 の経緯を history へ (ジェム)・ninja-categories の名前 12 (アプリ / ジン、データから引くか控えを上げるかの決め)・PROTECTED に 6 本 (ブラック、G-48 の印)。
3. **書いた見張りを登録する** (② 3・③): check-web-tabs を check-all と commit の見張りへ、新しい test を足した commit で vitest を裏で回す (ブラック、G-48)。
4. **Web のページの表を 1 つに** (② 2・5): ページを移った印の抜け (page=vaal・page=market) が今の実害。デザインと分析。
5. **回っていない土台の見張り** (①-2・③): `cargo test` (Rust 60 本、A-40 の間隔の守りを含む)・admin と server/live の型を check-all の「変わった時だけ」に。監査 (台本) + アプリ・ジェム・サーバー。
6. **owners.txt の落ちを見る台本** (③): 足したファイルが既定 `**` 共通に落ちたら知らせ。監査が台本、owners.txt はブラック。
7. **口 の行の数え方** (①-2): 回る台本・フックに番号のある 口 を「見張りあり (口)」に分ける。監査。
8. **数を持つ印 341 行から見張りへ** (①-1): 部ごとに上から。先はアプリ (A-41・A-42・A-40) とデイリー・エンジン。各部長。
9. 決め: 117 と 634 の数えの違い・部の一覧の正・1.0 の ja/en の抜け・`/api/poe2scout` の止め日・台本に番号の無い check-flow など。
