/**
 * pre-deploy-table.mjs — 出す前の見張り (scripts/pre-deploy-guard.mjs、shared-ui U-88) の前後の比べの表。1 行 = 部長の比べ 1 つ。
 * entry = 束ねて node で回す TS (export function run(): Record<string, unknown>、鍵 → 値の平たい形。本物の本番のデータは scripts/ か repo の見本から読む)。
 * 見張りは版ごとに結果を data-cache/pre-deploy-guard/<id>/versions/<版>.json に控え、前の版と鍵ごとに比べる。
 * strict = true の行は違いが 1 つでも出しを止める (変わってはいけない物)。false の行は違いの数と最初の鍵を知らせるだけ (決まりを変えた版では動くのが当たり前、R-06d と同じ)。
 * 行を足す時: 部長が entry を書いて行を足し、`node scripts/pre-deploy-guard.mjs --compare-only <id>` で 1 回回して控えを作る (前の版の控えが無い間は比べない)
 * 出しの中では、前の出しからその行の読むファイル (entry の取り込みの一覧) が変わった時だけ回る (scripts/pre-deploy-scope.mjs、12-05 出しを 5 分以内に)。
 * そのため entry は読む物をみな import で読む (fs で読む物があれば行に reads: ["道", …] を書く。書き漏れは変わっても飛ばされる)
 */
export const COMPARES = [
  { id: "design-art", owner: "design", ja: "ベースの絵の引き当て (全ベースとルーンフォージ版、U-19b) と棚の札の表 (U-13d)", entry: "scripts/_pre-deploy-design.ts", strict: false },
  // ブラック 263 の表 1 ② (12-04 デザイン部長): デイリー部長の一度きりの比べ (HEAD と今、本番の型 326 品) を常に。決まりを変えた版では動くのが当たり前なので知らせだけ。答えるのはデイリー部長
  { id: "daily-topic", owner: "daily", ja: "本番の型 326 品でお題を組む計算 (型 → 狙い・エッセンス・週の予定 2 週・お題・やさしい・フラクチャー禁止、D-06・D-04b・D-82・D-03g)", entry: "scripts/_pre-deploy-daily.ts", strict: false },
];

/**
 * release.md (R-xx) の印の置き場 (ブラック 263 の表 1、12-04 サーバー管理人の一覧 rules-spread-release-marks.md の「置く所」イ の行)。
 * 1 行 = 行の名前と、その名前をコメントに書く所 (files のどれか 1 つに行の名前の形で有れば ○)。入口が読み、無い数を知らせる (止めない。置くのは各持ち主)。
 * 表の行 = release.md の種類が 印 の行みな (〔口〕 の行 = 人の判断で台本で見張れない紙だけの行は入れない)。揃っているかは --check が rule-map の紙の行と照らして止める。
 * このコメントに行の名前をそのまま書かない (地図 rule-map がここを印と数えてしまう)
 */
export const RELEASE_MARKS = [
  { row: "R-02", files: ["src/web/release-flags.ts"], owner: "デザイン" },
  { row: "R-03", files: ["scripts/check-release-tidy.mjs", "scripts/count-growth.mjs"], owner: "共通" },
  { row: "R-06", files: ["scripts/bump-version.mjs", "scripts/build-changelog.mjs"], owner: "最終チェック" },
  { row: "R-06b", files: ["scripts/tree-open-speed.mjs"], owner: "共通" },
  { row: "R-06c", files: ["scripts/tree-reopen-guard.mjs"], owner: "共通" },
  { row: "R-06d", files: ["scripts/tree-drift-guard.mjs"], owner: "共通" },
  { row: "R-06e", files: ["scripts/recipe-guards.mjs", "scripts/visual-guard-scope.mjs"], owner: "共通" },
  { row: "R-07", files: ["scripts/build-changelog.mjs", "scripts/check-release-tidy.mjs"], owner: "最終チェック" },
  { row: "R-11", files: ["scripts/build-changelog.mjs"], owner: "最終チェック" },
  { row: "R-12", files: ["scripts/build-changelog.mjs"], owner: "最終チェック" },
  { row: "R-14", files: ["scripts/preview-prod.mjs"], owner: "サーバー" },
  { row: "R-20", files: ["server/live/src/feedback.ts", "server/signal/public/reply.txt"], owner: "分析" },
  { row: "R-30", files: ["src/services/simulator/tree/tree-box-shape.ts"], owner: "シミュ" },
  { row: "R-32", files: ["src/services/simulator/tree/tree-sample.ts", "src/services/simulator/tree/tree-sample-shape.ts"], owner: "シミュ" },
  { row: "R-33", files: ["scripts/check-ja-terms.mjs", "scripts/check-engine-entry.mjs"], owner: "共通 / ジン" },
  { row: "R-40", files: ["src-tauri/tauri.conf.json", "src-tauri/Cargo.toml", "scripts/check-app-release.mjs"], owner: "アプリ" },
  { row: "R-41", files: ["scripts/check-app-release.mjs"], owner: "アプリ" },
  { row: "R-42", files: ["scripts/asset-packs.mjs"], owner: "アプリ" },
  { row: "R-43", files: ["scripts/app-latest-json.mjs", "scripts/check-app-release.mjs"], owner: "アプリ" },
  { row: "R-44", files: ["scripts/check-app-release.mjs"], owner: "アプリ" },
];
