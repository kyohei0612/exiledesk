/**
 * admin/release-summary.mjs — 出しが済んだ時の帯の短いまとめ (設計図 system.md Y-117)。
 *   オーナー 12-06「この状態で済みですっていわれてもね　なにしてんのかわからんよね」(ブラック 264 経由)
 *   各 1 行、手で書かず機械で拾う:
 *     出した中身   = docs/pending-release.md のその版の「済み」の行の「= 」から最初の「。」まで
 *     スイッチ     = 同じ行の頭の括弧の 1 つ目 (「RELEASED に …」「スイッチ無し」)
 *     止まって回し直した所 = run.log の 止まり・詰まり の行と、その次の 回し直し・やり直し・だけ の行
 *     飛ばした所と訳 = 段の中身 (release-steps.mjs) の 飛ばした 行、止まり (✕) のまま先へ進めた行とその決めの run.log の行、この出しで無い段
 *   返り = [{ k: "出した中身" | …, text }]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.env.EXILEDESK_RELEASE_SRC || process.cwd();
const cut = (s, n = 240) => { const t = s.trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/** pending-release の「済み (…v<版>…): …」の行 */
function pendingRow(ver) {
  let md = "";
  try { md = readFileSync(join(ROOT, "docs", "pending-release.md"), "utf8").replace(/\r/g, ""); } catch { return null; }
  return md.split("\n").find((l) => l.startsWith("済み (") && new RegExp(`v${ver.replace(/\./g, "\\.")}(?![\\d.])`).test(l.slice(0, l.indexOf("):") + 1))) ?? null;
}

export function releaseSummary({ ver, runLines = [], stages = [], items = {} }) {
  const out = [];
  const row = ver ? pendingRow(ver) : null;
  if (row) {
    const body = row.slice(row.indexOf("):") + 2).trim();
    const what = (/=\s*(.*?)。/.exec(body)?.[1] ?? body.split("。")[0]).trim();
    out.push({ k: "出した中身", text: cut(what) });
    const head = /^済み \(([^、)]+)/.exec(row)?.[1] ?? "";
    out.push({ k: "スイッチ", text: /RELEASED|スイッチ/.test(head) ? head : "pending-release の行に書きが無い" });
  } else out.push({ k: "出した中身", text: `docs/pending-release.md に v${ver} の済みの行がまだ無い` });

  // 止まって回し直した所
  const stops = [];
  runLines.forEach((l, i) => {
    if (!/^(止まり|詰まり)|止まり[:：]|詰まり[:：]/.test(l.text)) return;
    const next = runLines.slice(i + 1).find((n) => /回し直し|やり直し|だけ/.test(n.text));
    stops.push(`${l.hm} ${l.text}${next ? ` → ${next.hm} ${next.text}` : ""}`);
  });
  for (const s of stops) out.push({ k: "止まって回し直し", text: cut(s, 300) });
  if (!stops.length) out.push({ k: "止まって回し直し", text: "なし" });

  // 飛ばした所と訳
  const skips = [];
  const none = stages.filter((s) => s.state === "skip").map((s) => s.ja);
  if (none.length) skips.push(`この出しで無い段: ${none.join("・")}`);
  for (const s of stages) for (const it of items[s.id] ?? []) {
    const name = `${it.label}${it.rule ? ` (${it.rule})` : ""}`;
    if (it.state === "skip" && s.state !== "skip") skips.push(`${s.ja}: ${name} — ${it.note || "飛ばした"}`);
    if (it.state === "fail" && s.state === "done") {
      const why = (it.history ?? []).filter((h) => /だけ|飛ばし|回さ/.test(h)).at(-1);
      skips.push(`${s.ja}: ${name} ✕ ${it.note}${why ? ` → ${why}` : " → 先へ進めた (訳は run.log に無い)"}`);
    }
  }
  for (const s of skips) out.push({ k: "飛ばした所", text: cut(s, 300) });
  if (!skips.length) out.push({ k: "飛ばした所", text: "なし" });
  return out;
}
