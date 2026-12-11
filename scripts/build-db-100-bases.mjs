#!/usr/bin/env node
/**
 * build-db-100-bases.mjs — 装備のベースの 1.0 の表 (client-100-bases.json) を poe2db に合わせる (スイッチ client100)
 *
 * オーナー 12-11「dbに全て形合わせてくれ」= 形・数の正は poe2db、日本語だけクライアント (ブラック 269 経由)。
 * build-client-100-bases.mjs (クライアントの Id で名前の入れ替わりを追った表) の後に回し、poe2db の部位の頁 (us) の白いベースの塊
 * (名前・防御・武器の数・ブロック・要求・スキル・暗黙・絵の Art のパス) と比べて、違う所を poe2db にして書き戻す。違いは notes.db に全部残す。
 *   - 暗黙の英語は poe2db の文。日本語はクライアントの行 (英語が正規化で同じ時)、無ければ無し (notes.noJa)
 *   - poe2db の頁に無いベース (エミュにはある) は残して notes.notInDb、poe2db にだけあるベースは notes.onlyDb (置き場の行は作らない)
 *   node scripts/build-db-100-bases.mjs [--cache data-cache/poe2db-pages-us-2026-12-11]
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const CACHE = resolve(ROOT, argOf("cache", "data-cache/poe2db-pages-us-2026-12-11"));
const FILE = resolve(ROOT, "src/services/htc/client-100-bases.json");
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const table = J(FILE);
const { loadPatchSync, htcBaseInfo } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync();
const info = htcBaseInfo();
const stage = J(resolve(ROOT, "src/services/craft-stage/stage-bases.json")).bases;
for (const [n, v] of Object.entries(J(resolve(ROOT, "src/services/craft-stage/stage-bases-100.json")).bases)) if (stage[n]) stage[n] = { ...stage[n], ...v };
const reqs = J(resolve(ROOT, "src/services/craft-stage/stage-bases-pob.json")).reqs;
const rowOf = new Map();
for (const cls of data.bases.values()) for (const n of cls.bases ?? []) rowOf.set(n, cls.id);

const txt = (h) => h.replace(/<span class="ndash">—<\/span>/g, "—").replace(/<br[^>]*>/g, "\n").replace(/<div class="separator[^>]*>/g, "\n##\n").replace(/<\/?div[^>]*>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ");
const num = (s) => Number(s);
/** 白いベースの塊 → 数 */
function parseBlock(h) {
  const name = /<a class="whiteitem[^"]*"[^>]*>([^<]+)<\/a>/.exec(h)?.[1]?.trim();
  if (!name) return null;
  const img = /src="https:\/\/cdn\.poe2db\.tw\/image\/(Art\/[^"]+)\.webp"/.exec(h)?.[1] ?? null;
  const lines = txt(h).split("\n").map((l) => l.trim()).filter(Boolean);
  const o = { name, img, implicits: [], grants: [] };
  let afterSep = false;
  for (const l of lines) {
    let m;
    if (l === "##") { afterSep = true; continue; }
    if ((m = /^Armour: (\d+)/.exec(l))) o.armour = num(m[1]);
    else if ((m = /^Evasion Rating: (\d+)/.exec(l))) o.evasion = num(m[1]);
    else if ((m = /^Energy Shield: (\d+)/.exec(l))) o.es = num(m[1]);
    else if ((m = /^Block chance: (\d+)/i.exec(l))) o.block = num(m[1]);
    else if ((m = /^Physical Damage: ([\d.]+)-([\d.]+)/.exec(l))) o.phys = [num(m[1]), num(m[2])];
    else if ((m = /^(Fire|Cold|Lightning|Chaos) Damage: ([\d.]+)-([\d.]+)/.exec(l))) (o.ele ??= []).push(`${m[1]} ${m[2]}-${m[3]}`);
    else if ((m = /^Critical Hit Chance: ([\d.]+)%/.exec(l))) o.crit = num(m[1]);
    else if ((m = /^Attacks per Second: ([\d.]+)/.exec(l))) o.aps = num(m[1]);
    else if ((m = /^Requires: (.+)$/.exec(l))) {
      o.req = {};
      for (const part of m[1].split(",").map((x) => x.trim())) {
        let q;
        if ((q = /^Level (\d+)/.exec(part))) o.req.level = num(q[1]);
        else if ((q = /^(\d+) (Str|Dex|Int)/.exec(part))) o.req[q[2].toLowerCase()] = num(q[1]);
      }
    } else if ((m = /^Grants Skill: (.+)$/.exec(l))) o.grants.push(m[1].replace(/^Level \d+ /, "").trim());
    else if (afterSep) continue; // 区切りの後 = ユニークの明示 MOD など
    else if (/^(Quality|Reload Time|Weapon Range|Spirit|Movement Speed|Runic Ward|Charm Slots|Limited to|Radius)\b/.test(l)) continue;
    else if (l !== name && !/^(One|Two) Hand|^[A-Z][a-z]+s$|^Body Armours$|^Quarterstaves$|^Foci$|^Staves$/.test(l) && /\d|\b(to|of|with|is|are|has|have)\b/.test(l)) o.implicits.push(l.replace(/\s*%/g, "%").replace(/\(\s*(-?[\d.]+)\s*—\s*(-?[\d.]+)\s*\)/g, "($1-$2)"));
  }
  return o;
}
const db = new Map(); // 名前 → [塊] (ふつう版と残酷版が同じ名前)
for (const f of readdirSync(CACHE).filter((x) => x.endsWith(".html"))) {
  const h = readFileSync(resolve(CACHE, f), "utf8");
  for (const p of h.split(/<div class="col"><div class="d-flex border-top rounded">/).slice(1)) {
    if (!/<a class="whiteitem/.test(p) || /uniqueName/.test(p)) continue;
    const b = parseBlock(p);
    if (b) db.set(b.name, [...(db.get(b.name) ?? []).filter((x) => JSON.stringify(x) !== JSON.stringify(b)), b]);
  }
}

const norm = (t) => (t ?? "").toLowerCase().replace(/\(?-?[\d.]+(?:-[\d.]+)?\)?/g, "#").replace(/\s+/g, " ").trim();
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const clean = (o) => { for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o; };
const notes = { db: [], notInDb: [], onlyDb: [], noJa: [] };
const counts = { checked: 0, changed: 0, stats: 0, req: 0, lvl: 0, grants: 0, implicits: 0, notInDb: 0, onlyDb: 0 };
const T = table.bases;
// 今の 1.0 の形 (表 → エミュ) を名前ごとに
const nowOf = (n) => {
  const e = T[n] ?? {}, i = info[n] ?? {};
  return {
    lvl: e.lvl ?? i.lvl, implicits: e.implicits ?? (i.implicits ?? []).map((x) => ({ en: x.en, ja: x.ja })), grants: (e.grants ?? i.grants ?? []).map((g) => g.en),
    stats: e.stats ?? stage[n], req: e.req ?? reqs[n],
  };
};
const names = new Set([...Object.keys(info).filter((n) => rowOf.has(n) && !table.gone.includes(n)), ...Object.keys(T).filter((n) => T[n].row)]);
for (const n of names) {
  if (/^(Runeforged|Runemastered|Runefather's) /.test(n)) continue;
  const cand = db.get(n);
  if (!cand) {
    counts.notInDb++; notes.notInDb.push(n);
    // 1.0 で新しく入れるベースが poe2db の部位の頁に無い = 形の正 (poe2db) に無いので入れない (今あるベースは残す)
    if (T[n]?.row && !T[n].was) { delete T[n]; notes.notInDb[notes.notInDb.length - 1] += " (入れない)"; }
    continue;
  }
  counts.checked++;
  const now = nowOf(n);
  const d = cand.find((x) => x.req?.level === now.lvl) ?? [...cand].sort((a, b) => (b.req?.level ?? 0) - (a.req?.level ?? 0))[0];
  const e = { ...(T[n] ?? {}) };
  const diffs = [];
  // 数 (stage-bases の形)
  const st = clean({ ...(now.stats ?? { cls: "" }), armour: d.armour, evasion: d.evasion, es: d.es, block: d.block, phys: d.phys, aps: d.aps, crit: d.crit, lvl: d.req?.level ?? now.stats?.lvl });
  for (const k of ["armour", "evasion", "es", "block", "phys", "aps", "crit"]) if (d[k] == null) delete st[k];
  // poe2db は暗黙の変換 (物理の一部を火に) の後の数を分けて書く = 素の物理ではないので替えない。クリ 0% (クォータースタッフ) も今のまま
  if (d.ele) st.phys = now.stats?.phys;
  if (d.crit === 0) { if (now.stats?.crit == null) delete st.crit; else st.crit = now.stats.crit; }
  clean(st);
  if (!same(clean({ ...now.stats }), st)) { diffs.push(`数 ${JSON.stringify(now.stats)} → ${JSON.stringify(st)}`); e.stats = st; counts.stats++; }
  // 要求レベル 1 は poe2db の塊に書かれない (無い = 今のまま)
  const rq = clean({ level: d.req?.level ?? now.req?.level, str: d.req?.str, dex: d.req?.dex, int: d.req?.int });
  const nrq = clean({ level: now.req?.level, str: now.req?.str, dex: now.req?.dex, int: now.req?.int });
  if (!same(nrq, rq)) { diffs.push(`要求 ${JSON.stringify(nrq)} → ${JSON.stringify(rq)}`); e.req = rq; counts.req++; }
  if (d.req?.level != null && d.req.level !== now.lvl) { diffs.push(`レベル ${now.lvl} → ${d.req.level}`); e.lvl = d.req.level; counts.lvl++; }
  if (!same([...now.grants].sort(), [...d.grants].sort()) && d.grants.length) { diffs.push(`スキル ${now.grants.join("+")} → ${d.grants.join("+")}`); e.grants = d.grants.map((g) => ({ en: g })); counts.grants++; }
  if (d.ele) diffs.push(`属性ダメージ ${d.ele.join(" / ")} (エミュの数の形に無い。紙だけ)`);
  // 暗黙は部位の頁の白いベースの塊に出ない = 比べない (クライアントの文のまま)
  const nowImp = ""; void now.implicits.map((x) => norm(x.en.split("\n").join(" "))).sort().join(" ¦ ");
  const dbImp = "";
  if (nowImp !== dbImp) {
    // 英語は poe2db、日本語は今の行の英語と正規化で同じ物だけ引き継ぐ
    const imps = d.implicits.map((en) => { const hit = now.implicits.find((x) => norm(x.en.split("\n").join(" ")) === norm(en)); if (!hit) notes.noJa.push(`${n}: ${en}`); return { en, ja: hit?.ja ?? en }; });
    diffs.push(`暗黙 ${now.implicits.map((x) => x.en).join(" / ")} → ${d.implicits.join(" / ")}`);
    e.implicits = imps; delete e.implicitStats; counts.implicits++;
  }
  if (diffs.length) { counts.changed++; notes.db.push(`${n}: ${diffs.join("; ")}`); T[n] = e; }
}
for (const [n, c] of db) if (!names.has(n) && !/^(Runeforged|Runemastered|Runefather's|Golden) /.test(n) && !table.noRow.some((r) => r.en === n)) { counts.onlyDb++; notes.onlyDb.push(`${n} (Lv${c[0].req?.level ?? "?"})`); }
table.dbCheck = { source: `poe2db の部位の頁 ${CACHE.replace(/^.*[\\/]data-cache[\\/]/, "data-cache/")} (白いベースの塊)。scripts/build-db-100-bases.mjs`, counts, notes };
writeFileSync(FILE, JSON.stringify(table) + "\n");
console.log(counts);
for (const l of notes.db.slice(0, 25)) console.log("  " + l.slice(0, 220));
console.log("poe2db に無い", notes.notInDb.length, notes.notInDb.slice(0, 20).join(", "));
console.log("poe2db にだけ", notes.onlyDb.length, notes.onlyDb.slice(0, 20).join(", "));
