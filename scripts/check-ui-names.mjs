#!/usr/bin/env node
/**
 * check-ui-names.mjs — Y-67 (押した数) の見張り: Web の画面の .vue で、自分の名前の無い押せる物 (button・select・summary・role="button" / "tab"・
 * checkbox / radio の input) を数える。名前 = data-ui か、その物の最初の data-* (src/web/ui-tally.ts の ① ②)。無い物は押した数で
 * 「?<近い親>」にまとめられ、どれが押されたか後から分からない (12-21 オーナー「どのクリックで押せるところ後から何回押されたとか色々分析できるように」)。
 * リンク (<a>) は名前が無くても行き先の種類 (link:poe.ninja など) で分かれるので数えない。
 * 今の名前の無い物は控え (scripts/check-ui-names.baseline.json) に持ち、ファイルごとの数が控えより増えたら赤、減ったら知らせ (check-g05-names と同じ締めるだけの形)。
 *   node scripts/check-ui-names.mjs [--root <dir>] [--list] [--write]
 *     --list  = 名前の無い物を全部出す (ファイル:行 字の頭)
 *     --write = 今の数がどのファイルも控え以下なら控えに書く (下げるだけ。上げるのは G-48 の印と同じ扱いでブラックへ)
 * 見る所: Web に出る画面 (analyze-logs.py の WEB_DIRS と同じ) と共有の部品 src/components (アプリだけの部品も入るが、控えで今の数を持つ)
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const ri = argv.indexOf("--root");
const root = resolve(ri >= 0 ? argv[ri + 1] : join(dirname(fileURLToPath(import.meta.url)), ".."));
const BASE = join(root, "scripts", "check-ui-names.baseline.json");
const DIRS = ["src/web", "src/views/simulator", "src/views/craft-stage", "src/views/daily", "src/views/tutorial", "src/views/skins", "src/components"];

const files = [];
const walk = (d) => { if (!existsSync(d)) return; for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith(".vue")) files.push(p); } };
for (const d of DIRS) walk(join(root, d));

// 押せる物の開きタグ (属性の中の > は引用の中なら飛ばす)
const TAG = /<(button|select|summary|input|div|span|li|article|section|label)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
const named = (attrs) => /(?<![\w@-]):?data-(?!v-)[a-z0-9-]+/.test(attrs);
const pressable = (tag, attrs) => {
  if (tag === "button" || tag === "select" || tag === "summary") return true;
  if (tag === "input") return /\btype="(?:checkbox|radio)"/.test(attrs);
  return /\brole="(?:button|tab)"/.test(attrs);
};

const now = {}, where = {};
for (const f of files) {
  const src = readFileSync(f, "utf8");
  const t0 = src.indexOf("<template"), t1 = src.lastIndexOf("</template>");
  if (t0 < 0) continue;
  const tpl = src.slice(t0, t1 < 0 ? src.length : t1).replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "));
  const rel = relative(root, f).replace(/\\/g, "/");
  for (const m of tpl.matchAll(TAG)) {
    if (!pressable(m[1], m[2]) || named(m[2])) continue;
    now[rel] = (now[rel] ?? 0) + 1;
    const line = src.slice(0, t0 + m.index).split("\n").length;
    (where[rel] ??= []).push(`${line} <${m[1]}${m[2].replace(/\s+/g, " ").slice(0, 70)}`);
  }
}

const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, "utf8")) : {};
const total = Object.values(now).reduce((a, b) => a + b, 0);
const up = Object.keys(now).filter((k) => now[k] > (base[k] ?? 0));
const down = Object.keys(base).filter((k) => (now[k] ?? 0) < base[k]);
if (argv.includes("--list")) for (const k of Object.keys(where).sort()) for (const w of where[k]) console.log(`${k}:${w}`);
if (argv.includes("--write")) {
  if (up.length && Object.keys(base).length) { console.log(`[Y-67] 書かなかった: 控えより増えたファイルがある (${up.join("・")})。増やすのはブラックへ`); process.exit(1); }
  writeFileSync(BASE, JSON.stringify(Object.fromEntries(Object.entries(now).sort()), null, 1) + "\n");
  console.log(`[Y-67] 控えに書いた: 名前の無い押せる物 ${total} (${Object.keys(now).length} ファイル)`);
  process.exit(0);
}
for (const k of down) console.log(`[Y-67] 減った: ${k} ${base[k]} → ${now[k] ?? 0} (--write で控えを下げる)`);
if (up.length) {
  for (const k of up) console.log(`[Y-67] × 名前の無い押せる物が増えた: ${k} ${base[k] ?? 0} → ${now[k]}\n  ${(where[k] ?? []).join("\n  ")}`);
  console.log("[Y-67] 押せる物には data-ui (短い英数、使い回しの部品は「.」で始める) か data-* を付ける。src/web/ui-tally.ts の名前の決まり");
  process.exit(1);
}
console.log(`[Y-67] ○ 名前の無い押せる物 ${total} (${Object.keys(now).length} ファイル、控え以下)`);
