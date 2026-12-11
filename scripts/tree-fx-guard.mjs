#!/usr/bin/env node
/**
 * tree-fx-guard.mjs — 木の動きと案 3 の見た目 (view G7・view G8・view G9・run C13・run C14) がスイッチ treeFx の下だけにあるかの見張り (読むだけ)。
 * オーナー 12-11「ダメだったら戻せるように」= 本番の作り (スイッチが閉じた形) の見た目・動きを変えない。
 *   ① 入口 tree/use-tree-fx.ts の treeFx() が flag("treeFx") とデイリーの外 (!dailyPage) の両方を見ている
 *   ② 部品 web/tree-fx.ts は動的 import だけ (静的に import すると本番の作りに入る)
 *   ③ tree/ で案 3 の印 (a3-box・a3-hand・a3-lines・a3-panel・:flat) を書くファイルは、tree-a3.ts の a3On か use-tree-fx の treeFx を読んでいる
 *   ④ 回し終えて窓を開かない所 (TreeRunBar) は treeFx() の時だけ return している
 * 使い方: node scripts/tree-fx-guard.mjs  (落ちがあれば exit 1)
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TREE = join(ROOT, "src/views/simulator/tree");
const read = (p) => readFileSync(p, "utf8");
const bad = [];

// ①
const entry = read(join(TREE, "use-tree-fx.ts"));
if (!/flag\("treeFx"\)\s*&&\s*!dailyPage\.value/.test(entry)) bad.push("① use-tree-fx.ts の treeFx() が flag(\"treeFx\") && !dailyPage.value の形でない");
// ②
const staticFx = /^import\s[^;]*from\s+["'][./]*(?:web\/)?tree-fx["']/m;
for (const dir of [TREE, join(ROOT, "src/web"), join(ROOT, "src/components")]) {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.(ts|vue)$/.test(e.name) ? [join(d, e.name)] : []));
  for (const f of walk(dir)) if (staticFx.test(read(f)) && !/import type/.test(read(f).match(staticFx)?.[0] ?? "")) bad.push(`② ${f.slice(ROOT.length + 1)} が web/tree-fx を静的に import している (動的 import だけ)`);
}
// ③
for (const name of readdirSync(TREE).filter((n) => /\.(vue|ts)$/.test(n) && n !== "tree-a3.ts")) {
  const s = read(join(TREE, name));
  if (/["' ]a3-(box|hand|lines|panel)\b|:flat="a3"/.test(s) && !/a3On\(\)|treeFx\(\)/.test(s)) bad.push(`③ ${name} が案 3 の印を書くのにスイッチ (a3On / treeFx) を読んでいない`);
}
// ④
const bar = read(join(TREE, "TreeRunBar.vue"));
if (!/if \(treeFx\(\)\) \{[^}]*runFx\([^}]*return;\s*\}/.test(bar.replace(/\r/g, ""))) bad.push("④ TreeRunBar.vue の回し終えた所が treeFx() の時だけ窓を開かない形でない (run C13)");

if (bad.length) { for (const b of bad) console.log(`[木の動きの見張り] ${b}`); process.exit(1); }
console.log("[木の動きの見張り] 落ち 0 (view G7・G8・G9・run C13・C14 はスイッチ treeFx の下だけ)");
