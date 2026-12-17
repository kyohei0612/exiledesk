#!/usr/bin/env node
/**
 * build-gems-client-100.mjs — src/i18n/gems-client.json (スキル / メタジェムの一覧) をクライアント 1.0 の書き出しから作り直す (12-17、監査 pre100 #11)。
 * 形と選び方は build-gems-from-client.mjs と同じ ({ en, ja, kind, spirit, minLevel, buyOnly? })。違うのは読む所だけ:
 *   - SkillGems (GemType・MinLevelReq・GemEffects)・GemEffects (GemTags)・GemTags (Id) = data-cache/client-export-gems-detail (12-15 の 1.0 の書き出し)
 *   - BaseItemTypes (Id・ItemClass・Name の英日)・ItemClasses = datamine-2026-12-11/dicts100 (1.0.0.1)。日本語名が英語のままの行だけ gems-detail の BaseItemTypes の Japanese (12-17)
 * 取れない物: 1.0 の書き出しに SkillGems の CraftingLevel の列が無いので buyOnly (原石から作れない) は 1.0 で決められない。
 *   前の表 (9 月) にある名前は前の buyOnly を引き継ぎ、1.0 で増えた名前は付けない (= 原石から作れる扱い)。数は最後に出す。
 * Usage: node scripts/build-gems-client-100.mjs [gems-detail の所] [datamine の所]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GD = resolve(ROOT, process.argv[2] ?? "data-cache/client-export-gems-detail");
const DM = (process.argv[3] ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11").replace(/\\/g, "/").replace(/\/$/, "") + "/dicts100";
const OUT = resolve(ROOT, "src/i18n/gems-client.json");
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const sg = J(`${GD}/tables/English/SkillGems.json`);
const ge = J(`${GD}/tables/English/GemEffects.json`);
const gt = J(`${GD}/tables/English/GemTags.json`);
const bGD = J(`${GD}/tables/English/BaseItemTypes.json`);
const bE = J(`${DM}/tables/English/BaseItemTypes.json`);
const bJ = J(`${DM}/tables/Japanese/BaseItemTypes.json`);
const ic = J(`${DM}/tables/English/ItemClasses.json`);
// 2 つの書き出しの BaseItemTypes は同じ行の並び (Id で確かめる)
const off = bGD.filter((r, i) => r.Id !== bE[i]?.Id).length;
if (off) throw new Error(`BaseItemTypes の並びが 2 つの書き出しで違う ${off} 行`);
const prev = new Map(J(OUT).map((g) => [g.en, g]));
// ベースの日本語名が英語のまま (1.0 で増えたトリガーのスキル 12 個: Blood Nova ほか。クライアントの BaseItemTypes の Japanese が英語) の時は、
// 12-15 の書き出し (gems-detail) の BaseItemTypes の Japanese の同じ行の名前を使う (そちらには日本語がある: 這い回る石・インペイリングブレード・トキシックパストゥールほか。
// MOD の文の日本語 = skill-grants.json の words と同じ名前)。頭で書かない (12-17 ジン)
const bGDJ = J(`${GD}/tables/Japanese/BaseItemTypes.json`);
const HAS_JA = /[぀-ヿ一-鿿]/;
let fromSkill = 0;

const tagsOf = (g) => new Set((g.GemEffects ?? []).flatMap((e) => (ge[e]?.GemTags ?? []).map((t) => gt[t]?.Id)));
const byName = new Map();
for (const g of sg) {
  const b = bE[g.BaseItemType];
  if (!b) continue;
  const id = b.Id ?? "";
  if (/PlayerDefault/.test(id) || /\/UniqueSkillGem/.test(id)) continue;
  const cls = ic[b.ItemClass]?.Id;
  if (cls !== "Active Skill Gem" && cls !== "Meta Skill Gem") continue;
  const en = (b.Name ?? "").trim();
  let ja = (bJ[g.BaseItemType]?.Name ?? "").trim();
  if (!en || en.startsWith("[DNT") || en.startsWith("[UNUSED")) continue;
  if (byName.has(en)) continue;
  if (!HAS_JA.test(ja)) { const s = (bGDJ[g.BaseItemType]?.Name ?? "").trim(); if (HAS_JA.test(s)) { ja = s; fromSkill++; } }
  const p = prev.get(en);
  byName.set(en, { en, ja: ja || en, kind: cls === "Meta Skill Gem" ? "meta" : "skill", spirit: tagsOf(g).has("persistent"), minLevel: g.MinLevelReq ?? 0, ...(p?.buyOnly ? { buyOnly: true } : {}) });
}
const out = [...byName.values()].sort((a, b) => a.ja.localeCompare(b.ja, "ja"));
writeFileSync(OUT, JSON.stringify(out, null, 0) + "\n", "utf8");
const added = out.filter((g) => !prev.has(g.en));
const gone = [...prev.keys()].filter((en) => !byName.has(en));
const changed = out.filter((g) => { const p = prev.get(g.en); return p && (p.ja !== g.ja || p.kind !== g.kind || p.spirit !== g.spirit || p.minLevel !== g.minLevel); });
const kinds = out.reduce((m, g) => ((m[g.kind] = (m[g.kind] ?? 0) + 1), m), {});
console.log(`[build-gems-100] ${out.length} (${JSON.stringify(kinds)}) 増 ${added.length}・減 ${gone.length}・中身の違い ${changed.length}。buyOnly は前の表から ${out.filter((g) => g.buyOnly).length} (増えた ${added.length} は決められない)`);
if (gone.length) console.log(`  減: ${gone.join(", ")}`);
const noJa = out.filter((g) => !HAS_JA.test(g.ja));
console.log(`  日本語名: 1.0.0.1 の名前が英語で 12-15 の書き出しから ${fromSkill}・どちらも英語 ${noJa.length}${noJa.length ? ` (${noJa.map((g) => g.en).join(", ")})` : ""}`);
for (const g of changed.slice(0, 15)) { const p = prev.get(g.en); console.log(`  違い ${g.en}: ${JSON.stringify({ ja: p.ja, kind: p.kind, spirit: p.spirit, minLevel: p.minLevel })} → ${JSON.stringify({ ja: g.ja, kind: g.kind, spirit: g.spirit, minLevel: g.minLevel })}`); }
