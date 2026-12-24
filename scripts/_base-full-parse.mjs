/**
 * _base-full-parse.mjs — poe2db の部位の頁 (写し) の白いベースの塊を読む (2026-12-24、ベースのフルチェック)。
 * 12-22 以降の写しは値が <span class="mod-value"> に入るので、タグを外してから読む (build-db-100-bases.mjs は触らない = 守られた台本の外)。
 *   parseDirs([dir...]) → Map<名前, 塊[]> (同じ名前が幾つもの頁にある時は頁ごと)
 *   塊 = { page, href, name, img, armour, evasion, es, ward, block, phys, ele, crit, aps, reload, spirit, req, implicits, grants }
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const strip = (h) => h
  .replace(/<span class="ndash">—<\/span>/g, "-").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/&#039;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const n = (s) => Number(s);

export function parseBlock(h, page, ord = 0) {
  if (/uniqueName/.test(h)) return null;
  const a = /<a class="whiteitem[^"]*"[^>]*href="([^"]+)">([^<]+)<\/a>/.exec(h);
  if (!a) return null;
  const o = { page, ord, href: a[1], name: a[2].trim(), img: /src="https:\/\/cdn\.poe2db\.tw\/image\/Art\/2DItems\/([^"]+)\.webp"/.exec(h)?.[1]?.replace(/\//g, "_") ?? null, implicits: [], grants: [], props: [] };
  for (const m of h.matchAll(/<div class="property">(.*?)<\/div>/g)) {
    const t = strip(m[1]);
    o.props.push(t);
    let q;
    if ((q = /^(?:[A-Za-z ]*?)Armour: (\d+)/.exec(t)) && !/Movement/.test(t)) o.armour = n(q[1]);
    else if ((q = /^Evasion Rating: (\d+)/.exec(t))) o.evasion = n(q[1]);
    else if ((q = /^Energy Shield: (\d+)/.exec(t))) o.es = n(q[1]);
    else if ((q = /^Runic Ward: (\d+)/.exec(t))) o.ward = n(q[1]);
    else if ((q = /^Block chance: (\d+)/i.exec(t))) o.block = n(q[1]);
    else if ((q = /^Physical Damage: ([\d.]+)-([\d.]+)/.exec(t))) o.phys = [n(q[1]), n(q[2])];
    else if ((q = /^(Fire|Cold|Lightning|Chaos) Damage: ([\d.]+)-([\d.]+)/.exec(t))) (o.ele ??= []).push(`${q[1]} ${q[2]}-${q[3]}`);
    else if ((q = /^Critical Hit Chance: ([\d.]+)%/.exec(t))) o.crit = n(q[1]);
    else if ((q = /^Attacks per Second: ([\d.]+)/.exec(t))) o.aps = n(q[1]);
    else if ((q = /^Reload Time: ([\d.]+)/.exec(t))) o.reload = n(q[1]);
    else if ((q = /^Spirit: (\d+)/.exec(t))) o.spirit = n(q[1]);
  }
  const r = /<div class="requirements">(.*?)<\/div>/.exec(h);
  o.req = {};
  if (r) for (const part of strip(r[1]).replace(/^Requires:\s*/, "").split(",").map((x) => x.trim())) {
    let q;
    if ((q = /^Level (\d+)/.exec(part))) o.req.level = n(q[1]);
    else if ((q = /^(\d+) (Str|Dex|Int)/.exec(part))) o.req[q[2].toLowerCase()] = n(q[1]);
  }
  for (const m of h.matchAll(/<div class="implicitMod">(.*?)<\/div>/g)) {
    const g = /^Grants Skill: (?:Level \d+ )?(.+)$/.exec(strip(m[1]));
    if (g) { o.grants.push(g[1].trim()); continue; }
    for (const line of m[1].split(/<br[^>]*>/)) {
      if (/class="secondary"/.test(line)) { (o.hidden ??= []).push(strip(line)); continue; } // 隠れた stat (poe2db の灰色の行)
      const t = strip(line);
      if (t) o.implicits.push(t);
    }
  }
  return o;
}

export function parseDirs(dirs) {
  const db = new Map();
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) {
      const h = readFileSync(resolve(dir, f), "utf8");
      const page = f.replace(/\.html$/, "");
      let ord = 0;
      for (const p of h.split(/<div class="col"><div class="d-flex border-top rounded">/).slice(1)) {
        if (!/<a class="whiteitem/.test(p) || /uniqueName/.test(p)) continue;
        const b = parseBlock(p, page, ord++);
        if (!b) continue;
        const list = db.get(b.name) ?? [];
        const key = JSON.stringify({ ...b, page: "", ord: 0 });
        if (!list.some((x) => JSON.stringify({ ...x, page: "", ord: 0 }) === key)) list.push(b);
        db.set(b.name, list);
      }
    }
  }
  return db;
}

/** jp の頁: 頁#並びの番号 → 日本語名 (us と同じ並び。同じ英語名の別ベースがあるので href では引かない) */
export function jaNames(dirs) {
  const out = new Map();
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) {
      const h = readFileSync(resolve(dir, f), "utf8");
      const page = f.replace(/\.html$/, "");
      let ord = 0;
      for (const p of h.split(/<div class="col"><div class="d-flex border-top rounded">/).slice(1)) {
        if (!/<a class="whiteitem/.test(p) || /uniqueName/.test(p)) continue;
        const m = /<a class="whiteitem[^"]*"[^>]*href="([^"]+)">([^<]+)<\/a>/.exec(p);
        out.set(`${page}#${ord++}`, { href: m?.[1], ja: m?.[2]?.trim(), imp: parseBlock(p, page)?.implicits ?? [] });
      }
    }
  }
  return out;
}
