/**
 * admin/plan.mjs — 週の予定を管理画面で直す (設計図 daily.md D-80g・system.md Y-113、オーナー 12-06「お題とかお題設定とか聖別やらティアやらの変更とかお題に対してのルールも簡単に変更可能にしてくれ」)。
 *   直せるのは、まだお題になっていない日 (daily_topics に無い・その日の 16:00 より前) の daily_plan の 1 行だけ。15:50〜16:10 は止める。
 *   直せる物: base・ilvl・aims (MOD と段。聖別あり難易度は aims[].noFrac = 1 の印、1 つまで)・quality ({tag, value})。直した日は pinned = 1。
 *   書く前に、9:00 の組みと同じ検査 planCheck (src/views/daily/daily-check.ts、デイリー部長) を通し、通った狙い (段を上げた物) だけを書く。落ちたら訳を返して書かない。
 *   書く前の行を記録 (kind plan) に残し、記録から戻せる (write.mjs の undo)。
 */
import { bundleEntry } from "../_bundle-ts.mjs";
import { topicStart } from "./read.mjs";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const q = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const parse = (s, d = null) => { try { return typeof s === "string" ? JSON.parse(s) : s ?? d; } catch { return d; } };

/** エンジンを持つ束ね (9:00 の台本と同じ入口)。重いので 1 回だけ */
let engine = null;
async function loadEngine() {
  if (!engine) engine = (async () => {
    globalThis.location ??= { hostname: "", href: "", search: "", hash: "", pathname: "/" };
    globalThis.history ??= { state: null, replaceState() {}, pushState() {}, back() {} };
    const M = await bundleEntry("scripts/_daily-roll-entry.ts");
    return { M, data: M.loadPatchSync() };
  })().catch((e) => { engine = null; throw e; });
  return engine;
}

/** 今日の前の日から 14 日分の予定。返り = { rows, cols (quality・pinned の列があるか), checker (planCheck があるか) } */
export async function planList(src, now = Date.now()) {
  const from = new Date(now + 9 * 3600e3 - 86400e3).toISOString().slice(0, 10);
  const [rows, topics] = await Promise.all([
    src.d1Read("exiledesk-logs", `SELECT * FROM daily_plan WHERE day >= ${q(from)} ORDER BY day LIMIT 14`),
    src.d1Read("exiledesk-logs", `SELECT day FROM daily_topics WHERE day >= ${q(from)}`),
  ]);
  const shown = new Set(topics.map((t) => t.day));
  const cols = rows.length ? "pinned" in rows[0] && "quality" in rows[0] : null;
  let checker = false;
  try { checker = typeof (await loadEngine()).M.planCheck === "function"; } catch { /* 束ねが落ちたら検査なし扱い */ }
  return {
    cols, checker,
    rows: rows.map((r) => ({
      day: r.day, week: r.week, slot: r.slot, itemClass: r.item_class ?? null, base: r.base, baseJa: r.base_ja ?? null, ilvl: r.ilvl ?? null,
      aims: parse(r.aims, null), quality: parse(r.quality, null), pinned: !!r.pinned, checked: r.checked ?? null,
      topic: shown.has(r.day), editable: !shown.has(r.day) && now < topicStart(r.day),
    })),
  };
}

/** 1 日分を書く。b = { base, ilvl, aims, quality } */
export async function planSet(ctx, day, b, { withWrite, logBefore, logDone, lotteryWindow, HttpError, by, tag = "" }) {
  const now = ctx.now();
  if (!DAY_RE.test(day ?? "")) throw new HttpError(400, "日の形が違う");
  if (lotteryWindow(now)) throw new HttpError(409, "切り替えの前後なので止めています");
  const { rows, cols } = await planList(ctx.src, now);
  const row = rows.find((r) => r.day === day);
  if (!row) throw new HttpError(404, "その日の予定が無い (週の予定は日曜 16:05 に組む)");
  if (!row.editable) throw new HttpError(409, "その日はもうお題になっている (変えるのは「お題を変える」の側)");
  if (!cols) throw new HttpError(409, "予定の表に品質・pinned の列がまだ無い (migration 0026 の出しの後に使える)");
  const { M, data } = await loadEngine();
  if (typeof M.planCheck !== "function") throw new HttpError(409, "検査 planCheck がまだ無い (デイリー部長の作り待ち)");
  if (typeof b.base !== "string" || !b.base.trim() || !Number.isInteger(b.ilvl) || !Array.isArray(b.aims) || !b.aims.length) throw new HttpError(400, "base・ilvl・aims が要る");
  if (b.aims.filter((a) => a?.noFrac).length > 1) throw new HttpError(400, "聖別 (フラクチャーできない MOD) は 1 つまで");
  const res = M.planCheck(data, { base: b.base.trim(), ilvl: b.ilvl, aims: b.aims, quality: b.quality ?? null });
  if (!res || res.why || !Array.isArray(res.aims)) throw new HttpError(409, `通らない: ${res?.why ?? "検査が答えない"}`);
  // 書くのは送った物でなく検査が返した物 (段を D-04 に上げた狙い・整えた ilvl と品質、D-80g)
  const ilvl = Number.isInteger(res.ilvl) ? res.ilvl : b.ilvl;
  const after = { base: b.base.trim(), base_ja: typeof M.jaTypeName === "function" ? M.jaTypeName(b.base.trim()) ?? null : row.baseJa, ilvl, aims: JSON.stringify(res.aims), quality: res.quality ? JSON.stringify(res.quality) : null, pinned: 1 };
  return writeRow(ctx, day, row, after, `予定 ${day} を直す${tag ? ` ${tag}` : ""}`, { withWrite, logBefore, logDone, HttpError, by });
}

/** 行を before → after に。WHERE にお題になっていない事を入れる (読んだ後にお題が置かれたら書かない) */
export async function writeRow(ctx, day, row, after, what, { withWrite, logBefore, logDone, HttpError, by }) {
  const before = { base: row.base, base_ja: row.baseJa, ilvl: row.ilvl, aims: row.aims ? JSON.stringify(row.aims) : null, quality: row.quality ? JSON.stringify(row.quality) : null, pinned: row.pinned ? 1 : 0 };
  const logId = logBefore({ by, kind: "plan", what, target: `daily_plan:${day}`, before, after, bookmark: await ctx.src.bookmark("exiledesk-logs") });
  try {
    await withWrite(ctx, "plan", async () => {
      const db = await ctx.src.writer("exiledesk-logs");
      const keys = Object.keys(after);
      await db.batch([db.prepare(`UPDATE daily_plan SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE day = ? AND NOT EXISTS (SELECT 1 FROM daily_topics WHERE day = ?)`).bind(...keys.map((k) => after[k]), day, day)]);
    });
    const [now2] = await ctx.src.d1Read("exiledesk-logs", `SELECT * FROM daily_plan WHERE day = ${q(day)}`);
    const ok = now2 && Object.keys(after).every((k) => String(now2[k] ?? "") === String(after[k] ?? ""));
    logDone(logId, !!ok, ok ? "" : "書いた後に読んだ値が合わない (間にお題が置かれたかもしれない)");
    if (!ok) throw new HttpError(409, "書いた後の値が合わない。取り直して見る");
    return { ok: true, logId, day };
  } catch (e) {
    if (!(e instanceof HttpError)) logDone(logId, false, e.message);
    throw e;
  }
}
