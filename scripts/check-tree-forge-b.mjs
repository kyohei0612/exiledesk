#!/usr/bin/env node
// check-tree-forge-b.mjs — U-86b 木の画面の上の帯と外の枠「炉の計器盤」の見張り (2026-12-11、デザイン部長)。
//   ① src/styles/tree-forge-b.css の節がみな根の印 [data-tree-look-b] の下 (デイリーの中の木・スイッチ切りの画面に漏らさない)
//   ② 絵を使わない (url( が 1 つも無い)
//   ③ 読み込みは sim-forge.ts の 1 か所だけ (入っていれば。シミュ部長が足す前は「まだ」と知らせるだけ)
//   ④ 作る順の計器の線と丸がずれない形 (12-11 オーナー「薄い線がズレてるね…ズレたら終わりそうだし」): 段は同じ幅の列 (1fr)・段は丸の行と名前の行・
//      線は段の ::before で、線の真ん中の高さ (top + height/2) = 丸の行の半分 = 丸の半径、左右は -50%+X と 50%+X で同じ X (線の左右の空きが同じ)。
//      開発版で測った値 (12-11): 1920・1440・1280x720・1280 英語・844 横で、線の真ん中と丸の真ん中の差 0px、線の左右の空き 5.1〜7.0px で左右同じ、段の名前の切れ 0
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
{
  const px = (re) => { const m = css.match(re); return m ? parseFloat(m[1]) : NaN; };
  const flow = "\\[data-sim-forge-flow\\]";
  if (!new RegExp(`${flow}\\s*\\{[^}]*grid-auto-columns:\\s*minmax\\(max-content,\\s*1fr\\)`).test(css)) bad.push("U-86b ④ 計器の段が同じ幅の列 (grid-auto-columns: minmax(max-content, 1fr)) でない");
  const row = px(/\[data-tree-flow-step\]\s*\{[^}]*grid-template-rows:\s*([\d.]+)px auto/);
  const circle = px(/\[data-flow-n\]\s*\{[^}]*?\bheight:\s*([\d.]+)px/);
  const before = css.match(/\[data-tree-flow-step\]::before\s*\{([^}]*)\}/)?.[1] ?? "";
  const top = parseFloat(before.match(/\btop:\s*([\d.]+)px/)?.[1]), h = parseFloat(before.match(/\bheight:\s*([\d.]+)px/)?.[1]);
  const l = before.match(/left:\s*calc\(-50% \+ ([\d.]+)px\)/)?.[1], r = before.match(/right:\s*calc\(50% \+ ([\d.]+)px\)/)?.[1];
  if (!(row === circle)) bad.push(`U-86b ④ 丸の行 ${row}px と丸の高さ ${circle}px が違う`);
  if (!(Math.abs(top + h / 2 - circle / 2) <= 0.5)) bad.push(`U-86b ④ 線の真ん中 ${top + h / 2}px が丸の真ん中 ${circle / 2}px からずれる`);
  if (!l || l !== r) bad.push(`U-86b ④ 線の左右 (left calc(-50% + X) / right calc(50% + X)) が同じでない: ${l} / ${r}`);
}
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`U-86b ○ (節はみな印の下・絵 0・読み込み ${n ? "sim-forge.ts" : "まだ (シミュ部長が足す)"}・計器の線と丸の真ん中 0px)`);
