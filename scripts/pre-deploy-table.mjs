/**
 * pre-deploy-table.mjs — 出す前の見張り (scripts/pre-deploy-guard.mjs、shared-ui U-88) の前後の比べの表。1 行 = 部長の比べ 1 つ。
 * entry = 束ねて node で回す TS (export function run(): Record<string, unknown>、鍵 → 値の平たい形。本物の本番のデータは scripts/ か repo の見本から読む)。
 * 見張りは版ごとに結果を data-cache/pre-deploy-guard/<id>/versions/<版>.json に控え、前の版と鍵ごとに比べる。
 * strict = true の行は違いが 1 つでも出しを止める (変わってはいけない物)。false の行は違いの数と最初の鍵を知らせるだけ (決まりを変えた版では動くのが当たり前、R-06d と同じ)。
 * 行を足す時: 部長が entry を書いて行を足し、`node scripts/pre-deploy-guard.mjs --compare-only <id>` で 1 回回して控えを作る (前の版の控えが無い間は比べない)
 */
export const COMPARES = [
  { id: "design-art", owner: "design", ja: "ベースの絵の引き当て (全ベースとルーンフォージ版、U-19b) と棚の札の表 (U-13d)", entry: "scripts/_pre-deploy-design.ts", strict: false },
];
