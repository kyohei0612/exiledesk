#!/usr/bin/env node
/**
 * check-g05-names.mjs — G-05 (名前はエンジン参照) の見張り: 画面のコード (src/views・src/web・src/components の .vue / .ts) に、
 * カレンシー・お告げ・エッセンス・骨などの名前 (ジンのデータ src/i18n/currency-hover-{ja,en}.json と 1.0 の重ね -100 の n) がそのまま書かれた数を数える。
 * 今の古い直書きはそのまま控え (scripts/check-g05-names.baseline.json) に持ち、ファイルごとの数が控えより増えたら赤、減ったら知らせ (lint-hex-ratchet と同じ締めるだけの形)。
 * 監査部長 12-18 (オーナー 12-18「全部すすめて」「たてて」、案 = 共有ノート audit-g01.md の G-05 の見張りの案)。
 * 数えない物: 注 (// ・/* *\/・<!-- -->)・import の字・<style>・画面に出ない開発の表 (SKIP = スイッチの中身の文 release-flags-list.ts)。テストと src/services・src/i18n (エンジン・データの側) は見ない。
 * 英語の名前は語の切れ目で当て、空白の無い 1 語の名前 (Chance など) は短い字に紛れるので 8 字以上だけ。日本語は 3 字以上。
 *   node scripts/check-g05-names.mjs [--root <dir>] [--list] [--write]
 *     --list  = 当たった所を全部出す (ファイル:行 名前)
 *     --write = 今の数がどのファイルも控え以下なら控えに書く (下げるだけ。上げる = 新しい直書きを控えに入れるのは G-48 の印と同じ扱いでブラックへ)
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const ri = argv.indexOf("--root");
const root = resolve(ri >= 0 ? argv[ri + 1] : join(dirname(fileURLToPath(import.meta.url)), ".."));
const BASE = join(root, "scripts", "check-g05-names.baseline.json");
const DIRS = ["src/views", "src/web", "src/components"];
// 画面に出ない開発の説明の表 (スイッチの中身の文 = 何を変えたかの記録で、品の名前を書くのが普通。12-18 ブラックの levelLine で赤になった)
const SKIP = new Set(["src/web/release-flags-list.ts"]);
const DICTS = ["currency-hover-ja", "currency-hover-en", "currency-hover-100-ja", "currency-hover-100-en"];

// ── 名前の一覧 ──
const ja = new Set(), en = new Set();
for (const d of DICTS) {
  const f = join(root, "src", "i18n", `${d}.json`);
  if (!existsSync(f)) { console.log(`[G-05] 回らなかった: 名前の表 ${relative(root, f)} が無い`); process.exit(2); }
  for (const v of Object.values(JSON.parse(readFileSync(f, "utf8")))) {
    const n = String(v?.n || "").trim();
    // 説明の無い札 (corrupt =「コラプト」などの状態の言葉) は品の名前でないので数えない
    if (!n || !(Array.isArray(v.e) ? v.e.join("") : String(v.e || "")).trim()) continue;
    if (/[぀-ヿ一-鿿]/.test(n)) { if ([...n].length >= 3) ja.add(n); }
    else if (/\s/.test(n) || n.length >= 8) en.add(n);
  }
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// 長い名前から先に当て、当たった字は消す (「完璧な○○のエッセンス」の中の「○○のエッセンス」を 2 度数えない)
const names = [...[...ja].map((n) => ({ n, re: new RegExp(esc(n), "g") })), ...[...en].map((n) => ({ n, re: new RegExp(`(?<![A-Za-z'])${esc(n)}(?![A-Za-z'])`, "g") }))].sort((a, b) => b.n.length - a.n.length);

// ── 字を取り出す (注を空白にし、.ts は引用の中だけ、.vue は <template> の字と <script> の引用の中) ──
function codeStrings(src) {
  // 返り = 引用の中の字だけを残し、ほかを空白にした同じ長さの字 (行の番号を保つ)
  let out = "", q = "", i = 0;
  while (i < src.length) {
    const ch = src[i], nx = src[i + 1];
    if (!q && ch === "/" && nx === "/") { while (i < src.length && src[i] !== "\n") { out += " "; i++; } continue; }
    if (!q && ch === "/" && nx === "*") { const e = src.indexOf("*/", i + 2); const end = e < 0 ? src.length : e + 2; out += src.slice(i, end).replace(/[^\n]/g, " "); i = end; continue; }
    if (!q && (ch === '"' || ch === "'" || ch === "`")) { q = ch; out += " "; i++; continue; }
    if (q) {
      if (ch === "\\") { out += "  "; i += 2; continue; }
      if (ch === q) { q = ""; out += "\u0001"; i++; continue; } // 字の切れ目 (前後の字をつながない)
      if (q === "`" && ch === "$" && nx === "{") { out += "\u0001\u0001"; i += 2; let d = 1; while (i < src.length && d) { if (src[i] === "{") d++; else if (src[i] === "}") d--; out += src[i] === "\n" ? "\n" : " "; i++; } continue; }
      if (q !== "`" && ch === "\n") q = "";
      out += ch; i++; continue;
    }
    out += ch === "\n" ? "\n" : " "; i++;
  }
  return out;
}
function textOf(file, src) {
  if (file.endsWith(".ts")) return codeStrings(src.replace(/^\s*(?:import|export)\s[^;\n]*\sfrom\s+["'][^"']+["'];?/gm, (m) => m.replace(/[^\n]/g, " ")));
  // .vue: 注を消し、<script> と <style> の中は引用の字だけ、ほか (template) はそのまま
  let s = src.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "));
  s = s.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g, (_, a, body, b) => a.replace(/[^\n]/g, " ") + textOf("x.ts", body) + b.replace(/[^\n]/g, " "));
  s = s.replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, (m) => m.replace(/[^\n]/g, " "));
  return s;
}

// ── 数える ──
const files = [];
const walk = (d) => { let es = []; try { es = readdirSync(d); } catch { return; } for (const e of es) { const p = join(d, e); const st = statSync(p); if (st.isDirectory()) { if (!/^(node_modules|__tests__|tests?)$/.test(e)) walk(p); } else if (/\.(vue|ts)$/.test(e) && !/\.(test|spec|d)\.ts$/.test(e)) files.push(p); } };
DIRS.forEach((d) => walk(join(root, d)));
const by = {}, hits = [];
let total = 0;
for (const f of files.sort()) {
  const rel = relative(root, f).replace(/\\/g, "/");
  if (SKIP.has(rel)) continue;
  let t = textOf(f, readFileSync(f, "utf8"));
  let n = 0;
  for (const { n: name, re } of names) {
    t = t.replace(re, (m, at) => {
      n++;
      hits.push(`${rel}:${t.slice(0, at).split("\n").length} ${name}`);
      return m.replace(/[^\n]/g, " ");
    });
  }
  if (n) { by[rel] = n; total += n; }
}

const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, "utf8")) : null;
if (argv.includes("--list")) hits.forEach((h) => console.log(h));
if (!base) {
  if (argv.includes("--write")) { writeFileSync(BASE, JSON.stringify({ note: "G-05 の画面の名前の直書きの控え (check-g05-names.mjs)。減らすだけ", total, files: by }, null, 1) + "\n"); console.log(`[G-05] 控えを作った: ${total} か所・${Object.keys(by).length} ファイル`); process.exit(0); }
  console.log(`[G-05] 控え ${relative(root, BASE)} が無い (今 ${total} か所)`); process.exit(1);
}
const up = Object.entries(by).filter(([f, n]) => n > (base.files[f] || 0));
const down = Object.entries(base.files).filter(([f, n]) => (by[f] || 0) < n);
if (up.length) {
  console.log(`[G-05] 画面に名前の直書きが増えた (名前はエンジン・データの関数から取る、README G-05):`);
  for (const [f, n] of up) { console.log(`  ${f}: ${n} (控え ${base.files[f] || 0})`); hits.filter((h) => h.startsWith(`${f}:`)).slice(0, 8).forEach((h) => console.log(`    ${h}`)); }
  process.exit(1);
}
if (down.length) {
  if (argv.includes("--write")) { writeFileSync(BASE, JSON.stringify({ ...base, total, files: by }, null, 1) + "\n"); console.log(`[知らせ] G-05 の控えを ${base.total} → ${total} に下げた`); }
  else console.log(`[知らせ] G-05 の直書きが減った (${base.total} → ${total})。node scripts/check-g05-names.mjs --write で控えを下げる`);
}
console.log(`[G-05] ○ ${total} か所・${Object.keys(by).length} ファイル (控え ${base.total})`);
