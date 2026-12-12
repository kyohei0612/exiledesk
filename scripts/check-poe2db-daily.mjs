#!/usr/bin/env node
/**
 * check-poe2db-daily.mjs — poe2db の毎日の写し (Y-53b) の見張り。読むだけ。
 *
 * 台本 scripts/poe2db-daily.mjs の中身を読んで、設計図 Y-53b から外れていないかを見る:
 *   ① 写しを残す日付の数の既定が 3
 *   ② 外へ読みに行くのはうちの /boot.json だけ (poe2scout・poe.ninja・公式トレードの口が無い、Y-52・Y-42b)
 *   ③ D1・KV・Discord に書かない (wrangler・webhook の字が無い)
 *   ④ 日報に載せる 1 行を progress/poe2db-daily-last.json に書く
 * 手元の progress/poe2db-daily-last.json が 48 時間より古い時は知らせるだけ (止めない。PC が点いていない日がある)。
 * 落ちた所があれば exit 1。
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(resolve(ROOT, "scripts/poe2db-daily.mjs"), "utf8");
const bad = [];

// ① 残す日付の数 (Y-53b)
if (!/argOf\("keep",\s*"3"\)/.test(src)) bad.push("① 写しを残す日付の数の既定が 3 でない (Y-53b)");
// ② 外へ読む口 (Y-53b・Y-52)
const urls = [...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]);
const outside = urls.filter((u) => /poe2scout|poe\.ninja|pathofexile\.com\/api/.test(u));
if (outside.length) bad.push(`② 外の API の口がある: ${outside.join(" ")} (Y-52・Y-42b)`);
// ③ 書かない先 (Y-53b)
if (/wrangler|webhook|discord\.com\/api/i.test(src.replace(/^\s*(\*|\/\/).*$/gm, ""))) bad.push("③ wrangler・webhook・Discord への口がある (Y-53b は D1・KV・Discord に書かない)");
// ④ 日報の 1 行 (Y-53b)
if (!src.includes("poe2db-daily-last.json")) bad.push("④ progress/poe2db-daily-last.json を書いていない (Y-53b)");

for (const b of bad) console.log(`× ${b}`);
const last = resolve(ROOT, "progress/poe2db-daily-last.json");
if (existsSync(last)) {
  try {
    const j = JSON.parse(readFileSync(last, "utf8"));
    const h = (Date.now() - Date.parse(j.finishedAt)) / 3600e3;
    console.log(`${h > 48 ? "知らせ: 48 時間より古い" : "○"} 最後の回 ${j.finishedLocal ?? j.date}: ${j.line ?? "(line 無し)"}`);
  } catch (e) {
    console.log(`知らせ: last.json が読めない (${String(e).slice(0, 80)})`);
  }
} else {
  console.log("知らせ: progress/poe2db-daily-last.json がまだ無い (この PC では回っていない)");
}
if (!bad.length) console.log("○ poe2db-daily の台本は Y-53b のまま");
process.exit(bad.length ? 1 : 0);
