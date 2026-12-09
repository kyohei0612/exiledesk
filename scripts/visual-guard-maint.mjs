/**
 * visual-guard-maint.mjs — 見た目の見張り (shared-ui U-87) が、止めるスイッチ (system.md Y-116) で止めているページの場面を飛ばすための読み。
 *   オーナー 12-09「それスキップのはず」(v0.1.897 の出しで、メンテで止めたデイリー・シミュの場面が「測れない」× 33 で止まった)。
 *   読む所はサイトと同じ合図 (signal.exiledesk.com/maint.txt)、読みは管理画面の台本と同じ parseMaint (scripts/admin/switch.mjs)。
 *   本番の作り (--prod) だけ読む: 開発版はサイトが合図を読まない (web/maint.ts の DEV_BUILD) ので、止めの画面が出ず全部測れる。
 *   読めない (つながらない・404・形が違う) 時は何も飛ばさない = 全部測る (Y-116 の「読めない時は開ける」と同じ向き)。
 * 場面 → ページは表の url で決める (人も AI も選ばない): ?page=daily / daily-start = デイリー (1 行目 メンテ 1)、#recipe= = シミュ、?page=base = エミュ (スパムシミュも)。
 *   チュートリアル・要望・記事など他の場面は止めないので必ず測る。
 */
import { MAINT_URL, parseMaint } from "./admin/switch.mjs";

/** 場面の url → 止めるスイッチのページ (無ければ null = 止めない場面) */
export function maintPageOf(scene) {
  const u = String(scene?.url ?? "");
  if (/[?&]page=daily(?:-start)?(?:&|$)/.test(u)) return "daily";
  if (u.includes("#recipe=")) return "sim";
  if (/[?&]page=base(?:&|$)/.test(u)) return "emu";
  return null;
}

/**
 * 合図を読み、飛ばす場面を返す。{ skip: Map<場面, ページの名前>, note: 記録の 1 行 }
 * prod でない・読めない時は skip が空 (全部測る)。
 */
export async function maintSkip(VG_SCENES, { prod }) {
  const none = (note) => ({ skip: new Map(), note });
  if (!prod) return none("メンテの合図: 開発版は読まない (サイトも読まないので全部測る)");
  let text;
  try {
    const r = await fetch(`${MAINT_URL}?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (r.status === 404) return none("メンテの合図: maint.txt が無い (404) = 何も止めていない");
    if (!r.ok) return none(`メンテの合図: 読めない (${r.status}) = 全部測る`);
    text = await r.text();
  } catch (e) {
    return none(`メンテの合図: 読めない (${String(e?.message ?? e).slice(0, 60)}) = 全部測る`);
  }
  const m = parseMaint(text);
  const off = new Set([...(m.daily ? ["daily"] : []), ...m.pages]);
  const JA = { daily: "デイリー", sim: "シミュ", emu: "エミュ" };
  const skip = new Map();
  for (const [id, s] of Object.entries(VG_SCENES)) { const p = maintPageOf(s); if (p && off.has(p)) skip.set(id, JA[p]); }
  const head = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(" / ");
  return { skip, note: `メンテの合図: 「${head}」→ 止めているページ ${[...off].map((p) => JA[p]).join("・") || "なし"}` };
}
