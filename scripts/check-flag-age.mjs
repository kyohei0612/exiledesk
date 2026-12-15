#!/usr/bin/env node
/**
 * check-flag-age.mjs — 本番入りから何版も経ったスイッチの古い道の見張り (G-56、フック係 11-23)。オーナー 11-23「これは必要だよね開発に」。
 * 本番入り (RELEASED) から OLD_AFTER 版以上経ったスイッチのうち、
 *   ① 道が残っている = src に flag("名前")・tut の unless: "名前"・CSS の data-flag-名前 がまだある (分かれ道と切った方のコード)
 *   ② 名前だけ残っている = 道は無いが、表 (release-flags-list.ts の FLAGS と release-flags.ts の RELEASED) に名前がある
 * を数える。フック exiledesk-guard.cjs は、FLAGS に新しい名前を足す commit で --gate を回し、① ② が 1 つでもあれば知らせる (今ある古い道の片付けが済むまでは止めない)。
 * 版の数え: RELEASED のその名前の行を git blame で引き、その commit より後に package.json の版が上がった回数 (行を書き直すと若く数える = 止めすぎない側)。
 * ② の消し方: 同じ commit で FLAGS と RELEASED の両方から名前を消す (RELEASED から消すだけで FLAGS にも名前が無い時は、出しの印 G-38 ② は要らない)。
 * count-growth.mjs (G-29b) の「読まれていないスイッチ」もここの ② を使う。
 *
 *   node scripts/check-flag-age.mjs          … 表 (古い順、① ② の数)。exit 0
 *   node scripts/check-flag-age.mjs --gate   … ① ② が 1 つでもあれば 1 行ずつ出して exit 1
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** 何版経ったら古いとするか (11-23 の案: 20 版 = 道の残り 14・名前だけ 114) */
export const OLD_AFTER = 20;

export function flagAges(root) {
  const git = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
  const relSrc = readFileSync(join(root, "src/web/release-flags.ts"), "utf8");
  const listSrc = readFileSync(join(root, "src/web/release-flags-list.ts"), "utf8");
  const keys = new Set([...listSrc.matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*)\s*:/gm)].map((m) => m[1]));
  const L = relSrc.split(/\r?\n/);
  const a = L.findIndex((l) => /^const RELEASED\b/.test(l));
  let b = a; while (b < L.length && !/^\]\)/.test(L[b])) b++;
  if (a < 0) throw new Error("RELEASED が見つからない");
  // 行 → commit の時刻 (blame)
  const blame = git("blame", "--line-porcelain", "-L", `${a + 1},${b + 1}`, "--", "src/web/release-flags.ts");
  const shaTime = {}; const lineSha = []; let cur = null;
  for (const l of blame.split("\n")) {
    const m = l.match(/^([0-9a-f]{40}) \d+ \d+/); if (m) { cur = m[1]; continue; }
    const t = l.match(/^committer-time (\d+)/); if (t) shaTime[cur] = +t[1];
    if (l.startsWith("\t")) lineSha.push({ t: () => shaTime[cur], sha: cur, text: l.slice(1) });
  }
  const releasedAt = new Map();
  for (const { sha, text } of lineSha) { const code = text.replace(/\/\/.*$/, ""); for (const m of code.matchAll(/"([A-Za-z0-9_]+)"/g)) releasedAt.set(m[1], shaTime[sha] ?? 0); }
  // 版が上がった時刻 (package.json の "version" の行が変わった commit)
  const bumps = [];
  { let t = null; for (const l of git("log", "-p", ...createRequire(import.meta.url)("../.claude/hooks/gitplain.cjs").TEXT, "--format=C %ct", "--", "package.json").split("\n")) { const c = l.match(/^C (\d+)$/); if (c) { t = +c[1]; continue; } if (t !== null && /^\+\s+"version": "/.test(l)) { bumps.push(t); t = null; } } }
  // src の中の道 (release-flags の 2 つは除く)
  const files = []; const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx|vue|css|js)$/.test(f) && !/release-flags(-list)?\.ts$/.test(f)) files.push(p); } };
  walk(join(root, "src"));
  const text = files.map((f) => readFileSync(f, "utf8")).join("\n");
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rows = [...releasedAt].map(([name, t]) => {
    const re = new RegExp(String.raw`flag\(\s*["'\`]${esc(name)}["'\`]|unless:\s*["'\`]${esc(name)}["'\`]|data-flag-${esc(name.toLowerCase())}(?![\w-])`, "g");
    return { name, age: bumps.filter((x) => x > t).length, code: (text.match(re) ?? []).length, inList: keys.has(name) };
  });
  return { rows: rows.sort((x, y) => y.age - x.age || x.name.localeCompare(y.name)), unreleased: [...keys].filter((k) => !releasedAt.has(k)), K: OLD_AFTER };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  if (!existsSync(join(root, "src/web/release-flags.ts"))) { console.log("回らなかった: src/web/release-flags.ts が無い"); process.exit(1); }
  const { rows, K } = flagAges(root);
  const old = rows.filter((r) => r.age >= K);
  const path = old.filter((r) => r.code > 0), names = old.filter((r) => r.code === 0);
  if (process.argv.includes("--gate")) {
    if (!path.length && !names.length) { console.log(`通る: ${K} 版より前に本番に入ったスイッチは残っていない`); process.exit(0); }
    if (path.length) console.log(`① 道が残っている ${path.length} 個 (src の flag("…")・data-flag-… を消して本番の側だけ残す): ${path.slice(0, 10).map((r) => `${r.name} (${r.age} 版前・${r.code} か所)`).join("、")}${path.length > 10 ? " ほか" : ""}`);
    if (names.length) console.log(`② 名前だけ残っている ${names.length} 個 (FLAGS と RELEASED の両方から名前を消す): ${names.slice(0, 12).map((r) => r.name).join(" ")}${names.length > 12 ? " ほか" : ""}`);
    process.exit(1);
  }
  console.log(`本番のスイッチ ${rows.length}・${K} 版以上前 ${old.length} (① 道あり ${path.length}・② 名前だけ ${names.length})`);
  for (const r of rows.slice(0, 40)) console.log(`${r.age}\t${r.code}\t${r.name}`);
}
