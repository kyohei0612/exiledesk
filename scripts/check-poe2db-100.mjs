#!/usr/bin/env node
/**
 * check-poe2db-100.mjs — スイッチ client100 (1.0) の MOD を poe2db 1.0 の写しと段ごとに照らす見張り (G-01 ゲームどおりの MOD の付き方・E-01・E-10 の client100 の行、ジン部長 12-11)
 *
 * オーナー 12-11「dbに全て形合わせてくれ」「その次見張りの適応かな」(ブラック経由)。
 * (0.4 の見張り audit-poe2db-mods.mjs --check と 0.4 の控えは 12-18 #17 に外し、毎朝の流れ poe2db-crawl-all.mjs の 3 もこれを回す。解析君) 1.0 の形 (CLIENT100=1) を
 * 1.0 の写し (控え の cache が指す物。12-13 の時点で data-cache/poe2db-pages-us-2026-12-13。db-100.json を作ったのは 12-11 の写しで、12-13 に poe2db が消した段は
 * scripts/_db-100-drop-gone.mjs で表から外した。12-13 の写しは盾の頁 Shields_str ほかが 404 で無いので盾は見ない) と比べるのがここ。台本は同じ audit-poe2db-mods.mjs を
 * 別の写し・別の出口 (--out) で回し、数は自分の控え (scripts/check-poe2db-100.baseline.json) と比べる (0.4 の控えは触らない)。
 *   - 控えより増えた所 (部位・置き場・種類ごとの数) があれば落ちる (exit 1)
 *   - 重みの差 (poe2db が 1 = 未公開でこちらは 0.4 の重みのまま) は控えに入れて数だけ見る (決め: 0.4 から続く段は前の重みを据え置き)。
 *     新しい段の仮の重み (重ね表 weights-100.json) の差は、こちらの重みが表の重みと同じ時だけ数えない
 *   node scripts/check-poe2db-100.mjs [--cache data-cache/poe2db-pages-us-<日付> (既定は控えの cache)] [--save]
 * 2 分ほどかかるので run_in_background で回す (G-45)
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = "data-cache/poe2db-mod-audit-100.json";
const BASE = resolve(ROOT, "scripts/check-poe2db-100.baseline.json");
// 写しの既定 = 控えの cache (日付を手で書かない。--cache X --save で控えと一緒に進む。check-all.mjs も同じ所を読む、監査部長 12-14)
const CACHE = argOf("cache", (() => { try { return JSON.parse(readFileSync(BASE, "utf8")).cache || ""; } catch { return ""; } })());
if (!CACHE) { console.log(`写しが決まらない (控え ${BASE} に cache が無い)。--cache data-cache/poe2db-pages-us-<日付> を付けて回す`); process.exit(1); }
const SAVE = process.argv.includes("--save");
if (!existsSync(resolve(ROOT, CACHE))) { console.log(`写しが無い (${CACHE})。poe2db の 1.0 の頁を取ってから回す`); process.exit(1); }

execFileSync(process.execPath, [resolve(ROOT, "scripts/audit-poe2db-mods.mjs"), "--cache", CACHE, "--out", OUT], { cwd: ROOT, env: { ...process.env, CLIENT100: "1" }, stdio: ["ignore", "ignore", "inherit"], maxBuffer: 1 << 28 });
const audit = JSON.parse(readFileSync(resolve(ROOT, OUT), "utf8"));
// 重ね表 weights-100.json の段 (poe2db が 1 = 未公開の段に入れた仮・測った重み) の重みの差は数えない (こちらが 1 でないのは決めどおり)
const GUESS = new Map(Object.entries(JSON.parse(readFileSync(resolve(ROOT, "src/services/htc/weights-100.json"), "utf8")).rows).map(([k, r]) => [k.split("|").slice(0, 2).join("|"), r.w]));
// 表の重みと同じ時だけ (表の当て損ない・別の MOD に取り違えた時は数える、2 人目の読み)
const guessed = (k, line) => k === "weight" && /db 1 \//.test(line) && (() => { const id = /\(([^()]+)\)\s*$/.exec(line)?.[1]; const lv = / Lv(\d+) /.exec(line)?.[1]; const ours = Number(/こちら (\d+)/.exec(line)?.[1]); return id && lv && GUESS.get(`${id}|${lv}`) === ours; })();
const counts = {};
let skipped = 0;
for (const [pg, groups] of Object.entries(audit.pages)) for (const [g, kinds] of Object.entries(groups ?? {})) for (const [k, list] of Object.entries(kinds ?? {})) {
  // 頁の無い部位にだけある段 (audit-poe2db-mods.mjs の noPage) は poe2db の表に出ないだけなので数えない (12-18 #17)
  if (!Array.isArray(list) || k === "noPage") continue;
  const kept = list.filter((l) => !guessed(k, l));
  skipped += list.length - kept.length;
  if (kept.length) counts[`${pg} ${g} ${k}`] = kept.length;
}
console.log(`仮の重みの差 ${skipped} は数えない`);
const total = Object.values(counts).reduce((a, b) => a + b, 0);
if (SAVE || !existsSync(BASE)) {
  writeFileSync(BASE, JSON.stringify({ saved: new Date().toISOString().slice(0, 10), cache: CACHE, note: "CLIENT100=1 の MOD と poe2db 1.0 の写しの差の数 (部位 置き場 種類)。増えたら check-poe2db-100.mjs が落ちる。減ったら --save で取り直す", counts }, null, 1) + "\n");
  console.log(`控えを書いた: ${Object.keys(counts).length} か所・差 ${total}`);
  process.exit(0);
}
const base = JSON.parse(readFileSync(BASE, "utf8")).counts;
const up = Object.entries(counts).filter(([k, n]) => n > (base[k] ?? 0));
const down = Object.entries(base).filter(([k, n]) => (counts[k] ?? 0) < n);
for (const [k, n] of up) console.log(`控えより増えた: ${k} ${base[k] ?? 0} → ${n}`);
if (down.length) console.log(`控えから減った所 ${down.length} か所 (直った。--save で控えを取り直す)`);
console.log(up.length ? `NG: 控えより増えた所 ${up.length} か所 (中身は ${OUT})` : `OK: 1.0 の MOD と poe2db 1.0 の差 ${total} (控えどおり)`);
process.exit(up.length ? 1 : 0);
