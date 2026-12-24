#!/usr/bin/env node
/**
 * _base-full-items.mjs — ベースのフルチェック (2026-12-24) の続き: poe2db のベース 1 つずつの頁 (写し) で、
 *   ① 部位の頁に塊の無いベース (3 属性の兜・手袋・靴・胴の Garment、ジュエル 8) の数・要求・暗黙・日本語名・絵
 *   ② ソケットの上限 (Sockets.socket_info の届く一番大きい数、E-76) と socketCapOf
 * を照らす。読むだけ。 node scripts/_base-full-items.mjs [--dir data-cache/poe2db-items-2026-12-24]
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";
import { argOf } from "./_poe2db-common.mjs";
import { parseBlock } from "./_base-full-parse.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DIR = resolve(ROOT, argOf("dir", "data-cache/poe2db-items-2026-12-24"));
const M = await bundleEntry("scripts/_base-full-check-entry.ts");
const data = M.loadPatchSync();
const info = M.htcBaseInfo();

/** ベースの頁 → 頭の品の塊 (部位の頁の塊と同じ形に読む) と socket_info */
function readPage(file) {
  const h = readFileSync(file, "utf8").replace(/\n/g, " ");
  const pop = /newItemPopup NormalPopup(.*?)<div class="itemboximage">(.*?)<\/div>/.exec(h);
  if (!pop) return null;
  const name = /<span class="lc">([^<]+)<\/span>/.exec(pop[1])?.[1]?.trim();
  const b = parseBlock(`<a class="whiteitem x" href="x">${name}</a>${pop[1]}${pop[2]}`, "item");
  const si = /Sockets\.socket_info<\/div>\s*<div class="value">([^<]*)<\/div>/.exec(h)?.[1] ?? null;
  // 「数:要るレベル:重み」の並び。届く (レベル 9999 未満) 一番大きい数
  const cap = si == null ? null : Math.max(0, ...si.split(/[,\s]+/).filter(Boolean).map((x) => x.split(":").map(Number)).filter(([, lv]) => lv < 9999).map(([n]) => n));
  const drop = Number(/>DropLevel .*?<div class="value">(\d+)<\/div>/.exec(h)?.[1] ?? NaN);
  return { ...b, socketInfo: si, cap, drop };
}
const files = existsSync(resolve(DIR, "us")) ? readdirSync(resolve(DIR, "us")).filter((f) => f.endsWith(".html")) : [];
const ONLY_ITEM = ["Garment", "Grand Visage", "Grand Manchettes", "Grand Cuisses", "Ruby", "Emerald", "Sapphire", "Diamond", "Time-Lost Ruby", "Time-Lost Emerald", "Time-Lost Sapphire", "Time-Lost Diamond"];
let seen = 0, okSock = 0;
const sockDiff = [], full = [];
for (const f of files) {
  const p = readPage(resolve(DIR, "us", f));
  if (!p?.name || !info[p.name]) continue;
  const row = M.classOfBase(data, p.name);
  if (!row) continue;
  seen++;
  const capE = M.socketCapOf(p.name, row.category);
  if (p.cap == null) sockDiff.push(`${p.name}: poe2db に socket_info 無し (エミュ ${capE})`);
  else if (p.cap !== capE) sockDiff.push(`${p.name} (${row.id}): エミュ ${capE} / poe2db ${p.cap} (${p.socketInfo})`); else okSock++;
  if (!ONLY_ITEM.includes(p.name)) continue;
  const s = M.baseStatsOf(p.name) ?? {}, q = M.reqOfItem({ base: p.name, prefixes: [], suffixes: [] }) ?? {}, i = info[p.name];
  const jpFile = resolve(DIR, "jp", f), jp = existsSync(jpFile) ? readPage(jpFile) : null;
  const d = [];
  const cmp = (k, e, b) => { if (JSON.stringify(e) !== JSON.stringify(b)) d.push(`${k} ${JSON.stringify(e)}→${JSON.stringify(b)}`); };
  cmp("lvl", i.lvl, p.req.level ?? (Number.isNaN(p.drop) ? 1 : p.drop)); // 要求の無いジュエルはドロップレベル
  cmp("req", { level: q.level ?? 1, str: q.str ?? 0, dex: q.dex ?? 0, int: q.int ?? 0 }, { level: p.req.level ?? 1, str: p.req.str ?? 0, dex: p.req.dex ?? 0, int: p.req.int ?? 0 });
  cmp("def", [s.armour ?? 0, s.evasion ?? 0, s.es ?? 0], [p.armour ?? 0, p.evasion ?? 0, p.es ?? 0]);
  cmp("implicits", (i.implicits ?? []).map((x) => x.en.replace(/\s+/g, " ")), p.implicits);
  cmp("art", M.baseArtFile(p.name), p.img);
  if (jp?.name) cmp("ja", i.ja, jp.name);
  full.push(`${p.name}: ${d.length ? d.join("; ") : "合う"}`);
}
console.log(`ベースの頁 ${files.length} 枚・エミュのベース ${seen}・ソケットの上限が合う ${okSock}・違う ${sockDiff.length}`);
for (const l of sockDiff) console.log("  " + l);
console.log("部位の頁に塊の無いベース:");
for (const l of full) console.log("  " + l.slice(0, 400));
