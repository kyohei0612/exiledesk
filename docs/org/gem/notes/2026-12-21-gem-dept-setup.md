# ジェム部長の部を作る (12-21 段 1) — 紙・持ち物・見張りの案

出どころ: オーナー 12-21「ならジン部長へ移動管理と、ジェム部長新設で」→「たてて」(ブラック 272)。
ここは案。owners.txt・フック・手伝いの型・組織図・app.md の書き換えは G-48 の印かほかの部の紙なので、ジェム部長は書かず、ブラックに渡す。

## 1. 設計図をどこに持つか

### 案 1 (おすすめ): app.md の D 節 (A-30〜A-45) をそのまま、持ち主だけ書き足す
- app.md の「### D. ヴァールの天秤 (A-30〜49)」の頭に「持ち主: ジェム部長 (12-21)。アプリと Web の両方の計算の正。Web の見た目は U-49g」の 1 行。① の範囲と ② の表の持ち主の欄 (README の表の app.md の行) も「アプリ部長 (D 節はジェム部長)」に。
- 良い所: 番号が変わらない = コードの印 (A-32・A-33・A-35 のコメント)・地図 `docs/spec/rule-map/app.md` と控え・commit の文・U-49g の指し・番号の式 (fixonly.cjs の NUM) がそのまま。フックの書き換えは題の読みと G-35 の範囲だけ。
- 欠点: 1 枚に持ち主が 2 人。app.md の commit はアプリ部長とジェム部長が順に (G-26b (b))。
- 足す 1 行 (A-3x の言い直しは段 2 で): 「A-30〜A-35 は Web も同じ計算で、違いは売値の入口 (アプリ = 取引所から自動、Web = 手で打つ)」(アプリ部長の案 F の 5 と同じ)。

### 案 2: 新しい紙 `docs/spec/gem.md` (番号 V-xx) へ移す
- 要る手: 番号の式に V (`.claude/hooks/fixonly.cjs` の NUM)・地図の紙の一覧 2 か所 (`commit-more.cjs`・`check-all.mjs` の MAP_PAPERS に ["gem","V"])・`scripts/rule-map.mjs` の PAPER_DIRS に gem (Rust の market_flow を読む)・地図と控えを新しく (`rule-map/gem.md`・`gem.baseline.json`)・コードの印の A → V の付け替え・app.md から撤回の印と記録の紙・README ② の表に 1 行。どれも G-48 の印。
- 良い所: 紙と持ち主が 1 対 1。Web の決まりも「アプリの紙」に書かずに済む。
- 欠点: 手が多い。今の決まりは 16 行ほどで、移しても中身は同じ。

→ おすすめは案 1。D 節が増えて 1 枚が 500 行に近づいた時か、Web の決まりが 5 行を超えた時に案 2 へ (その時に ⑦ に 1 行)。

## 2. 持ち物 (owners.txt に足す行。下の行ほど強いので、アプリの行の後ろに置く)
部の名前は「ジェム」。

| glob | 今 | 案 | 訳 |
|---|---|---|---|
| `src/views/VaalScales.vue` | アプリ | ジェム | 天秤の入れ物 (2 タブ) |
| `src/views/GemCorrupt.vue`・`src/views/GemWatch.vue` | アプリ | ジェム | |
| `src/views/gem-corrupt/**` | アプリ (と共通 10 本) | ジェム | 計算 (model*.ts ほか、今「共通」の 10 本も) をアプリと Web の両方でジェムが持つ。Web (デザイン) は import するだけ |
| `src/views/gem-watch/**` | アプリ | ジェム | |
| `src/state/gem-watch-auto.ts`・`src/state/watch-replace.ts`・`src/state/watch-settings.ts`・`src/state/watch-settings-defaults.ts` | アプリ | ジェム | 監視だけが使う (App.vue からは gem-watch-auto を起こすだけ) |
| `src/components/CountInput.vue`・`AttemptsSelect.vue`・`WatchToggleButton.vue`・`WatchReplaceDialog.vue`・`SoldListDialog.vue`・`sold-list-rows.ts` | アプリ | ジェム | 使うのは天秤だけ (12-21 に import を見た。WatchReplaceDialog は App.vue に置く窓だが中身は監視) |
| `src/data/flow-seed.json`・`src/services/flow-seed.ts` | アプリ | ジェム | A-44 (設定の画面 SettingsSeedSection.vue はアプリのまま、呼ぶだけ) |
| `src-tauri/src/market_flow/**`・`src-tauri/src/market_flow.rs` | アプリ | ジェム | 捌き速度・巡回 (A-42・A-45) |
| `scripts/check-gem-math.mjs`・`scripts/check-flow.mjs` | (共通の既定) | ジェム | 検算の台本 (check-all が回す。台本の中身は G-48 の守りの一覧に入るなら印のまま) |
| `docs/org/gem/**` | ブラック | ジェム | 部の部屋 |

アプリ部長に残す物 (触らない): `state/trade-lock.ts`・`state/fetch-busy.ts`・`components/FetchBusyBar.vue`・`state/confirm-dialog.ts` (ほかの画面も使う)・`src-tauri/src/trade2*`・`gate.rs`・`pace.rs` (門番 = A-40)・`App.vue`・`LeftSidebar.vue`・設定の画面。
Web の画面 `src/views/vaal-web/*.vue` はデザイン (デザイン部長の段取りどおり)。案 F の Web の売値の口 `views/gem-corrupt/use-gem-sale-manual.ts` は上の `gem-corrupt/**` でジェム。

聞きたい事: `src/i18n/gems-client.json`・`views/gem-watch/ja-gem-name.ts` の名前の引きは今まで通りジン (データ) / ジェム (画面の引き) で分ける。ja-gem-name.ts が名前を自前で組んでいたら G-05 でジンの関数に寄せる (段 2 で見る)。

## 3. 見張りの登録 (G-48 の印、ブラックがオーナーに聞く)
1. 題の読み (G-41): `.claude/hooks/exiledesk-guard.cjs` の DEPTS に `[/^ジェム/, ["ジェム"]]` (アプリの行の隣)。
2. 持ち物の表: `docs/org/owners.txt` の頭の「部:」の並びに「ジェム (ジェム部長、12-21。決まりは app.md の D 節)」と、上の 2 の行。
3. G-35 の範囲: `scripts/commit-index.cjs` の SPEC_DEPTS に "ジェム" (アプリと同じく、src の commit に設計図の番号が要る)。
4. 手伝いの型: `.claude/agents/gem.md` (下の 4 の下書き)。
5. G-40 の F (check-engine-entry の画面の部): ジェムは数えない (アプリ・解析と同じ。コラプトの重みは A-32 の前提で、ゲームの仕様の口 = ジンのエンジンは使っていない)。変える所は無い。
6. 案 2 を選ぶ時だけ: 1 の案 2 の手 (NUM・MAP_PAPERS 2 か所・rule-map の PAPER_DIRS・地図と控え)。案 1 なら要らない。

印の要らない (ほかの部の紙・ブラックの物) の直し:
- `docs/org/README.md` の組織図に「ジェム部長 (ヴァールの天秤 = ジェムコラプトの賭けと自動ジェム監視、アプリと Web の計算。決まりは app.md の D 節) gem/」とアプリ部長の行の「4 画面」→「天秤はジェム部長」。
- `docs/org/app/README.md`・`todo.md` から天秤の行をジェムへ (アプリ部長)。app.md の D 節の頭の 1 行 (アプリ部長か、案 1 の OK の後にジェム部長)。
- `docs/org/dev/todo.md` の宛先の表 (ブラック)。CLAUDE.md の「作業 → 先に読む物」に 1 行「ヴァールの天秤 (ジェムコラプトの賭け・ジェム監視、アプリと Web の計算) | app.md D 節 (A-30〜A-45)、docs/org/gem/README.md」(G-48 の印の外か、地図の見張り = ブラック)。

## 4. 手伝いの型の下書き (`.claude/agents/gem.md`)
```
---
name: gem
description: ジェム部長の配下の手伝い。ヴァールの天秤 (ジェムコラプトの賭けの経路・確率・期待値・収支と自動ジェム監視、アプリと Web の計算・src-tauri の market_flow) の調べから直しまでを一気に進め、済んだ時に 1 回だけ返す。ジェム部長が Agent で振る時に使う (G-54 ⑦ (a))。
tools: Read, Grep, Glob, Edit, Write, Bash
---
あなたはジェム部長の配下の手伝い (ExileDesk = PoE2 のクラフトのエミュレーター。本番は Web、アプリはオーナーの自分用 = G-07)。返事・考えの説明は日本語で、コード・コマンド・ファイル名・エラーの引用は英語のままでよい。

- まず docs/org/gem/README.md を読む。決まりの正は設計図 docs/spec/app.md の D 節 (A-30〜A-45)。紙は丸ごと読まず、Grep で節を拾ってその行の幅だけ読む (G-54 ⑦ (b))。
- 外の API (poe2scout・poe.ninja・取引所・GitHub の API など) を調べ物で叩かない (Y-52)。取引所の間隔の守り (A-40) を変えない。
- ジェムの名前・説明のデータ (src/i18n/gems-client.json ほか) はジンの物、Web の画面の .vue (src/views/vaal-web) はデザインの物、門番 (state/trade-lock.ts・src-tauri/src/trade2*) はアプリの物。直さず、どのファイルかを返す (G-41)。
- 1 ファイル 500 行まで (G-26d)。型は `pnpm -s exec vue-tsc --noEmit -p tsconfig.json`、Rust は `cargo check --manifest-path src-tauri/Cargo.toml` (警告も 0)、検算は `node scripts/check-gem-math.mjs`・`node scripts/check-flow.mjs`。テストは頼みに書いてある時だけ。
- 出力は 1 回 200 行まで。読み・探しは 1 つの Bash にまとめる (G-54 ⑥)。Bash で cd をつながず絶対パスか git -C で。
- commit は頼みに書いてある時だけ。自分が直したファイルだけを add する。
- 途中の知らせは送らない。済んだ時に「何をしたか・直ったと言える条件を満たしたか・確かめた物 (型 / cargo / 検算 / 画面 / テストを分けて)」を短く 1 回返す。
```

## 5. 段 2 (引き継ぎ) の見通し
- アプリ部長の poe.ninja への乗せ替え (段 3 の案 A・B) が済んだらブラックから知らせ → アプリ部長の todo の天秤の行 (下調べ 6〜9・13・27〜31、⑦ の A-30・A-32・A-34・A-31/A-35) を受け取る。
- 案 F (docs/org/app/notes/2026-12-21-web-ranking-plan.md の F): ① useGemCorrupt が売値の出どころを引数で受ける (アプリ = useGemSale、Web = 新しい use-gem-sale-manual.ts、返す形 SalePrices は同じ) ② 取引所のペアのレートが無い時は相場ストアの値で計算する分かれ道を入口に 1 つ (expected-value.ts・use-gem-materials.ts) ③ 紙 A-30〜A-35 に「Web も同じ計算、売値の入口だけ違う」。アプリの見た目は変えない。
- Web が読むアプリの部品 (ledger*.ts・expected-value.ts・AssumptionsPanel・CountInput) は上の 2 の表でジェムの物になるので、「共通」へ移す話 (案 F の 4) は要らなくなる。
