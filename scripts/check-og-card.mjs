#!/usr/bin/env node
// check-og-card.mjs — U-49d URL のカード (OGP) の既定の絵と文の見張り (2026-12-10、デザイン部長)。
//   ① public/web/og.png が 1200×630 の PNG  ② web.html の og:image に ?v= (替えた時に上げる)
//   ③ og:description が X の小さいカードの 2 行で切れない長さ (70 字まで)  ④ twitter:description が og:description と同じ
//   ⑤ twitter:image が og:image と同じ  ⑥ 右の列の記事の予備の絵 (SideReads.vue) の ?v= が og:image と同じ
// 使い方: node scripts/check-og-card.mjs   (落ちたら exit 1)
import { readFileSync } from "node:fs";
import path from "node:path";

const R = process.cwd();
const bad = [];
const png = readFileSync(path.join(R, "public/web/og.png"));
const isPng = png.subarray(1, 4).toString("ascii") === "PNG";
const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
if (!isPng || w !== 1200 || h !== 630) bad.push(`U-49d ① og.png が 1200×630 の PNG でない (${isPng ? `${w}×${h}` : "PNG でない"})`);

const html = readFileSync(path.join(R, "web.html"), "utf8");
const meta = (attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1] ?? null;
const img = meta("property", "og:image");
if (!img || !/\/web\/og\.png\?v=\d+$/.test(img)) bad.push(`U-49d ② og:image が /web/og.png?v=<数> でない (${img})`);
const od = meta("property", "og:description");
const td = meta("name", "twitter:description");
if (!od || [...od].length > 70) bad.push(`U-49d ③ og:description が無いか 70 字を超える (${od ? [...od].length : 0} 字)`);
if (td !== od) bad.push("U-49d ④ twitter:description が og:description と違う");
// ⑤ twitter:image が og:image と同じ URL (無いと X が前の絵を覚えたまま、12-12)
const ti = meta("name", "twitter:image");
if (ti !== img) bad.push(`U-49d ⑤ twitter:image が og:image と違う (${ti})`);
// ⑥ 右の列の記事の予備の絵 (SideReads.vue) の ?v= が og:image と同じ
const side = readFileSync(path.join(R, "src/web/SideReads.vue"), "utf8").match(/"\/web\/og\.png(\?v=\d+)?"/)?.[1] ?? "";
if (side !== (img?.match(/\?v=\d+$/)?.[0] ?? "")) bad.push(`U-49d ⑥ SideReads.vue の予備の絵の ?v= が og:image と違う (${side || "無し"})`);

if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`U-49d ok: og.png ${w}×${h}・${img.replace(/^.*\//, "")}・カードの文 ${[...od].length} 字`);
