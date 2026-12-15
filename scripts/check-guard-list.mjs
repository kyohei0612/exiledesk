#!/usr/bin/env node
/**
 * check-guard-list.mjs — 守りの一覧 (scripts/commit-index.cjs の PROTECTED、G-48) の足し忘れの見張り (main 全体の見張り check-all の 1 行)。
 * 見張りの入口 (下の ROOTS = check-all・出す前の見張り・レシピ回し・出しの門・commit / push の見張り) が回す台本と部品のうち、守りの一覧に当たらない物があれば赤 (終わりの値 1)。
 * 辿り方: 入口のコード (コメントは除く) の相対の import と、字で書いた台本の名前 (`scripts/x.mjs`・`"scripts", "x.mjs"`) を、その先の台本でも同じに辿る (.mjs・.cjs・.ts だけ)。
 * 守りの外に置くと決めた物は下の WAIT に訳つきで並べる (この台本も守りの一覧の中 = 並べるのは G-48 の印が要る)。WAIT の行が古い (もう辿らない・もう守りの中) 時も赤。
 *   node scripts/check-guard-list.mjs [--root <置き場>]   … 見張り
 *   node scripts/check-guard-list.mjs --list              … 辿った台本を「守り / 待ち / 外」で 1 行ずつ出すだけ
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const at = argv.indexOf("--root");
const ROOT = path.resolve(at >= 0 ? argv[at + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), "..")).replace(/\\/g, "/");
const { HOOK_FILE } = createRequire(import.meta.url)(path.join(ROOT, "scripts/commit-index.cjs"));

/** 見張りの入口。vitest.config.ts は check-all の vitest の 2 本が読む設定 */
const ROOTS = ["scripts/check-all.mjs", "scripts/pre-deploy-guard.mjs", "scripts/recipe-guards.mjs", "scripts/deploy-gate.mjs", "scripts/precommit-guard.mjs", "scripts/push-guard.mjs", "vitest.config.ts"];
/** 名前を並べているが回さない所は、辿る形を絞る: 比べの表は COMPARES の entry だけ (RELEASE_MARKS の files は印の置き場で、回す台本でない)。
 *  check-poe2db-daily は poe2db-daily.mjs の字を読んで確かめるだけ (回さない) なので、その先は辿らない。
 *  管理画面のサーバー (admin/server.mjs) は見張りの入口からは回らない (下の WAIT の行の名前で辿るだけ) ので、その先は辿らない */
const ONLY = { "scripts/pre-deploy-table.mjs": /\bentry:\s*"([^"]+)"/g, "scripts/check-poe2db-daily.mjs": /(?!)/g, "scripts/admin/server.mjs": /(?!)/g };
/** 守りの外に置くと決めた物 (名前 → 訳)。守りに入れるかはブラックがオーナーに聞く */
const WAIT = {
  // 12-15 オーナー「おすすめで」: 1.0 の門 4 本と admin/log.mjs は守りへ移した。残る 3 本は 6 つの部・毎日の直しを印待ちにしないため待ちのまま
  "scripts/check-ja-terms.mjs": "言葉の見張り (共通 / ジン)。6 つの部が言葉を足すたびに直す (30 日に 6 回) = 印にすると止まる範囲が広い",
  "scripts/admin/server.mjs": "管理画面のサーバー (分析の持ち物)。毎日の直しを印待ちにしない。本番に書く口 (write・source・wr・switch・announce・log) は守りの中",
  "scripts/check-poe2db-daily.mjs": "poe2db の毎日の照らしの確かめ (ジン)。check-all では知らせだけで止める門でない。毎日の直しを印待ちにしない",
  // 12-15 監査部長 (ブラック 271 の頼みで check-all に繋いだ): 守りに入れるかはブラックがオーナーに聞く。それまで待ち
  "scripts/build-mod-text-ja-100.mjs": "1.0 の MOD の文の日本語の表の作りと見張り (ジン、12-15 に出来たばかり)。表を作り直す台本でもあり、直しのたびに印待ちにしない",
  "scripts/_mod-text-ja-100-entry.ts": "上の台本の取り込みの入口 (ジン)。同じ訳",
};

// 除くのはコメントだけの行 (頭が // ・ * ・ /*)。コードの行は丸ごと読む (字の中の /* や // を数え違えて名前を落とさない = 迷ったら辿る側)
const strip = (s) => s.split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
const NAME = /(?<![\w./-])((?:server\/live\/)?scripts\/[\w.-]+(?:\/[\w.-]+)*\.(?:mjs|cjs|ts))(?![\w-])/g;
const JOIN = /"scripts"\s*,\s*"([\w.-]+\.(?:mjs|cjs|ts))"/g;
const IMP = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)["'](\.{1,2}\/[\w./-]+)["']/g;
const isFile = (f) => { try { return fs.statSync(path.join(ROOT, f)).isFile(); } catch { return false; } };

const seen = new Map(); // 台本 → どこから
function add(f, from) {
  // 辿るのは台本の置き場だけ (src・tests の画面とエンジンのコードは commit の見張り G-35・G-42 の持ち場)
  if (seen.has(f) || !isFile(f) || (!/^(scripts|server\/live\/scripts)\//.test(f) && !ROOTS.includes(f))) return;
  seen.set(f, from);
  const src = strip(fs.readFileSync(path.join(ROOT, f), "utf8"));
  if (ONLY[f]) { for (const m of src.matchAll(ONLY[f])) add(m[1], f); return; }
  for (const m of src.matchAll(IMP)) {
    const t = path.posix.join(path.posix.dirname(f), m[1]);
    const hit = [t, `${t}.ts`, `${t}.mjs`].find((c) => /\.(mjs|cjs|ts)$/.test(c) && isFile(c));
    if (hit) add(hit, f);
  }
  for (const m of src.matchAll(NAME)) add(m[1], f);
  for (const m of src.matchAll(JOIN)) add(`scripts/${m[1]}`, f);
}
for (const r of ROOTS) add(r, "入口");

const rows = [...seen].map(([f, from]) => ({ f, from, kind: HOOK_FILE.test(f) ? "守り" : f in WAIT ? "待ち" : "外" }));
if (argv.includes("--list")) { for (const r of rows.sort((a, b) => (a.f < b.f ? -1 : 1))) console.log(`${r.kind}\t${r.f}\t← ${r.from}`); process.exit(0); }
const out = rows.filter((r) => r.kind === "外");
const stale = Object.keys(WAIT).filter((f) => !seen.has(f) || HOOK_FILE.test(f));
const missing = ROOTS.filter((r) => !isFile(r));
for (const r of out) console.log(`[守りの一覧] 守りの外: ${r.f} (← ${r.from})。scripts/commit-index.cjs の PROTECTED に足すか、訳を付けてこの台本の WAIT に並べる (どちらも G-48 の印)`);
for (const f of stale) console.log(`[守りの一覧] WAIT の行が古い: ${f} (${seen.has(f) ? "もう守りの一覧の中" : "見張りの入口から辿らない"})。行を消す`);
for (const f of missing) console.log(`[守りの一覧] 入口が無い: ${f}`);
const bad = out.length + stale.length + missing.length;
console.log(`${bad ? "止まり" : "済み"}: 見張りの入口 ${ROOTS.length} 本から辿った台本 ${rows.length} 本・守り ${rows.filter((r) => r.kind === "守り").length}・待ち ${rows.filter((r) => r.kind === "待ち").length}・守りの外 ${out.length}${stale.length ? `・古い WAIT ${stale.length}` : ""}`);
process.exit(bad ? 1 : 0);
