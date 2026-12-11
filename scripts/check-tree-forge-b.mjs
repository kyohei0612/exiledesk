#!/usr/bin/env node
// check-tree-forge-b.mjs — U-86b 木の画面の上の帯と外の枠「炉の計器盤」の見張り (2026-12-11、デザイン部長)。
//   ① src/styles/tree-forge-b.css の節がみな根の印 [data-tree-look-b] の下 (デイリーの中の木・スイッチ切りの画面に漏らさない)
//   ② 絵を使わない (url( が 1 つも無い)
//   ③ 読み込みは sim-forge.ts の 1 か所だけ (入っていれば。シミュ部長が足す前は「まだ」と知らせるだけ)
// 使い方: node scripts/check-tree-forge-b.mjs   (落ちたら exit 1)
import { readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const css = readFileSync(path.join(root, "src/styles/tree-forge-b.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const bad = [];
const body = css.replace(/@media[^{]*\{([\s\S]*?\})\s*\}/g, "$1");
for (const m of body.matchAll(/(^|})\s*([^{}@]+)\{/g)) {
  const sel = m[2].trim(); if (!sel) continue;
  const parts = []; let depth = 0, cur = "";
  for (const ch of sel) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && !depth) { parts.push(cur); cur = ""; } else cur += ch; }
  parts.push(cur);
  for (const s of parts.map((x) => x.trim())) if (!s.includes("[data-tree-look-b]")) bad.push(`U-86b ① 印の外の節: ${s}`);
}
if (/url\(/i.test(css)) bad.push("U-86b ② 絵 (url) を使っている");
const forge = readFileSync(path.join(root, "src/views/simulator/tree/sim-forge.ts"), "utf8");
const n = (forge.match(/tree-forge-b\.css/g) || []).length;
if (n > 1) bad.push(`U-86b ③ sim-forge.ts で ${n} 回読んでいる`);
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`U-86b ○ (節はみな印の下・絵 0・読み込み ${n ? "sim-forge.ts" : "まだ (シミュ部長が足す)"})`);
