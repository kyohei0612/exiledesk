# ジェム部長

ヴァールの天秤 (ジェムコラプトの賭け = 経路・確率・期待値・収支、自動ジェム監視) の持ち主。アプリ (オーナーの自分用 = G-07) と Web の両方の計算と決まりを持つ。12-21 に置いた (オーナー「ならジン部長へ移動管理と、ジェム部長新設で」→「たてて」、ブラック 272)。

## 決まり (docs/org/dev/README.md の「全部の部」の決まりが先。決まりの正は設計図の番号、ここは指すだけ)
1. ヴァールの天秤の決まりの正は `docs/spec/app.md` の D 節 (A-30〜A-45)。新しい事・決まりの変わる直しは先に紙 (G-20)、バグの直しは決まりを変えない (G-25)。
2. ジェムの名前・説明・一覧のデータ (`src/i18n/gems-client.json` ほか) はジン部長の物。直す時はブラック経由でジンへ。コラプトの結果の重み・結晶の壊れる率は A-32 の前提 (ゲームの正は E-01 の順で照らす)。
3. Web の天秤の画面 (`src/web/vaal/`・`src/styles/vaal-web.css`、決まりは U-49g) もジェム部長 (12-25 オーナー「置いて」、アプリと Web を 1 つの画面にする)。両方で使う共通の部品 (`src/components/`) はデザイン部長、アプリの外枠・取引所の門番 (A-40・`state/trade-lock.ts`・`src-tauri/src/trade2*`) はアプリ部長。
4. 外の API (poe2scout・poe.ninja・取引所) は調べ物で叩かない (Y-52)。取引所の間隔の守り (A-40) を変えない。
5. 型 `pnpm -s exec vue-tsc --noEmit -p tsconfig.json` 0・`cargo check --manifest-path src-tauri/Cargo.toml` 警告 0 で commit (`--only`、文に A 番号)。テストはオーナーが言った時だけ (G-26d)。push とリリースはブラックへ (R-40〜R-44)。
6. 見た目・操作の変更はオーナーの OK の後 (G-08)。
7. 配下の手伝いは `.claude/agents/gem.md` の型 (置くまでは general-purpose にこの README を読ませる)。

## 地図
- アプリの画面: `views/VaalScales.vue` (2 つのタブ) → `GemCorrupt.vue` + `views/gem-corrupt/` (賭け)・`GemWatch.vue` + `views/gem-watch/` + `state/gem-watch-auto.ts`・`state/watch-*.ts` (監視)。
- 計算: `views/gem-corrupt/` の model*.ts (経路・確率・個数)・materials.ts・ledger*.ts (帳簿)・expected-value.ts。検算の台本 `scripts/check-gem-math.mjs`・`scripts/check-flow.mjs`。
- 捌き速度・巡回 (Rust): `src-tauri/src/market_flow/`、同梱のデータ `src/data/flow-seed.json`・`services/flow-seed.ts`。
- Web: `src/web/vaal/`・`src/styles/vaal-web.css` (計算は `views/gem-corrupt/` から import)。
- 持ち物の案と見張りの一覧: notes/2026-12-21-gem-dept-setup.md。やる事は todo.md。
