/**
 * admin/release-pct.mjs — 出しの帯の完了の % (設計図 system.md Y-117)。オーナー 12-11「あと管理画面のさっきの項目ごとに％で完了までの表示も欲しい」。
 *   数は手元の記録の実際の数だけ (時間の当て推量は使わない):
 *     行のある段 (見張り・作り・出す前の見張り) = 通った・飛ばした行 ÷ 行の数、上げ = Uploaded n of m、先の見張り = check-all の済んだ本数 ÷ 本数 (counts、12-15)
 *     数えられる中身の無い段 (型・版の確認・push・D1・Worker) は % を出さない (pct = null、様子だけ)
 *     全体 = この出しにある段 (無い段は除く) のうち済みを 1、今・止まりはその段の % (無ければ 0)、まだを 0 として足した割合
 *   返り = { stages: { <段の id>: { pct, n, m, by } }, all: { pct, done, total } }。by = "行" | "ファイル" | null
 */
const OK = new Set(["done", "skip"]);

export function releasePct({ stages = [], items = {}, upload = null, counts = {} }) {
  const out = {};
  let sum = 0, total = 0, done = 0;
  for (const s of stages) {
    const rows = items[s.id] ?? [];
    let pct = null, n = null, m = null, by = null;
    if (s.id === "upload" && upload?.m) { n = upload.n; m = upload.m; by = "ファイル"; }
    else if (counts[s.id]?.m) ({ n, m, by } = counts[s.id]);
    else if (rows.length > 1) { n = rows.filter((r) => OK.has(r.state)).length; m = rows.length; by = "行"; }
    if (s.state === "done") pct = 100;
    else if (s.state === "wait" && m == null) pct = null;
    else if (m) pct = Math.min(100, Math.floor((n / m) * 100));
    if (s.state === "done" && m) n = m; // 済みの段は数も揃える (飛ばした行も通った数に入れる)
    out[s.id] = { pct: s.state === "skip" ? null : pct, n, m, by };
    if (s.state === "skip") continue;
    total += 1;
    if (s.state === "done") { done += 1; sum += 1; } else if (s.state === "run" || s.state === "fail") sum += (pct ?? 0) / 100;
  }
  return { stages: out, all: { pct: total ? Math.floor((sum / total) * 100) : null, done, total } };
}
