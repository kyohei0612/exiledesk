#!/usr/bin/env node
/**
 * _db-100-tags-1215b.mjs — 1.0 の MOD のタグを poe2db (1.0 の us の写し) の表示に合わせる (2026-12-15、ジン。E-01「MOD のタグも poe2db の表示に合わせ、
 * クライアントと違う物は照らしの紙に一覧で残すだけ」オーナー 12-15「dbに合わせてね」→ ア)。
 * 中身は audit-poe2db-tags.mjs の結果 (data-cache/poe2db-tag-audit.json の diffs = poe2db の行が 1 つに決まって違う物) を 1.0 の重ね
 * src/services/htc/db-100.json の MOD に当てる。決まらない物 (ambiguous) は当てない。0.4 側の poe2db-tag-fixes.json は触らない (本番は client100)。
 * 置き換えるのは札に出すタグ (TAG_STYLE) と陣営だけ、内部のタグ (dexjewel など) は残す = poe2db-tag-fixes.ts・_db-100-fix-1215.mjs の ⑥ と同じ決め方。tags と displayTags の両方。
 * 何度回しても同じ (当てた後は audit の diffs が 0)。build-db-100.mjs で作り直した時は audit-poe2db-tags.mjs → これ の順で回し直す。照らしは
 * docs/org/emulator/notes/2026-12-15-tags-db.md
 *   node scripts/audit-poe2db-tags.mjs && node scripts/_db-100-tags-1215b.mjs [--dry]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const DB_PATH = resolve(ROOT, "src/services/htc/db-100.json");
const AUDIT = resolve(ROOT, "data-cache/poe2db-tag-audit.json");
const db = JSON.parse(readFileSync(DB_PATH, "utf8"));
const audit = JSON.parse(readFileSync(AUDIT, "utf8"));
process.env.CLIENT100 = "1";
const { loadPatchSync } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync(); // 今の画面と同じ MOD (db-100 を当てた後)
const { TAG_STYLE } = await bundleEntry("src/services/mods/tag-ja.ts");

const byId = new Map(db.mods.map((m, i) => [m.id, i]));
/** db-100 の MOD を返す (無ければ今の MOD を写して足す) */
const own = (id) => {
  if (byId.has(id)) return db.mods[byId.get(id)];
  const cur = data.mods.get(id);
  if (!cur) throw new Error(`MOD が無い: ${id}`);
  const m = JSON.parse(JSON.stringify(cur));
  byId.set(id, db.mods.push(m) - 1);
  return m;
};
const isFaction = (t) => /^(ulaman|amanamu|kurgal)_mod$/.test(t);
const replaceable = (t) => !!TAG_STYLE[t] || isFaction(t);
const keep = (xs) => (xs ?? []).filter((t) => !replaceable(t));
const same = (a, b) => JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...(b ?? [])].sort());

const log = [];
for (const d of audit.diffs ?? []) {
  if (d.db?.length !== 1) continue; // 1 つに決まった物だけ
  const want = d.db[0];
  const bad = want.filter((t) => !replaceable(t));
  if (bad.length) throw new Error(`札に無いタグ ${bad} (${d.id})`);
  const m = own(d.id);
  // 札のタグ (displayTags) を持つ MOD (ジュエルなど) の tags は出る場所の札 + 抽選のタグなので、poe2db に無いタグを外すだけで足さない (陣営は足す)。
  // 足すとジュエルの tags に life などが入り、均質化のお告げの当たり方が変わる (札に出る物だけ poe2db に合わせる)
  const tags = m.displayTags
    ? [...new Set([...keep(m.tags), ...(m.tags ?? []).filter((t) => replaceable(t) && want.includes(t)), ...want.filter(isFaction)])]
    : [...new Set([...keep(m.tags), ...want])];
  const disp = m.displayTags ? [...new Set([...keep(m.displayTags), ...want.filter((t) => !isFaction(t))])] : undefined;
  if (!same(m.tags, tags) || (disp && !same(m.displayTags, disp))) {
    log.push(`${d.id}: ${(m.tags ?? []).join(",") || "無し"} / 札 ${(m.displayTags ?? []).join(",") || "無し"} → ${tags.join(",") || "無し"} / 札 ${(disp ?? []).join(",") || "無し"}`);
    m.tags = tags;
    if (disp) m.displayTags = disp;
  }
}
db.tags1215 = { source: "scripts/_db-100-tags-1215b.mjs (poe2db 1.0 の us の写しの表示に合わせる、E-01)", count: log.length || db.tags1215?.count || 0 };
console.log(`タグの直し ${log.length}${DRY ? " (--dry、書かない)" : ""}`);
for (const l of log) console.log("  " + l);
if (!DRY && log.length) writeFileSync(DB_PATH, JSON.stringify(db) + "\n"); // db-100.json は build-db-100.mjs と同じ 1 行の形
