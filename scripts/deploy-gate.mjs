#!/usr/bin/env node
/**
 * deploy-gate.mjs — 本番の web の出し (server/web の wrangler deploy) の門 (12-10 監査の直し B7、監査部長 2 代目)。
 * 監査で、出す前の見張り (pre-deploy-guard) の × を server/web の deploy の直打ちで 6 回飛ばしていた (v0.1.881〜883・894〜896、メンテ中の × が訳)。正規の飛ばしの口が無かった。
 * 門は 2 つのどちらかで開く:
 *   ① 通った印: pre-deploy-guard が全部 (⓪〜②) を止め 0 で通した時に書く data-cache/pre-deploy-pass.json。60 分以内で、今の dist-web の中身 (sha) と HEAD が同じ
 *   ② 飛ばしの印: オーナーの言葉入りの印 ~/.claude/exiledesk-skip-ok (Write で置く・引用はフックが会話の記録と照らす・2 時間、G-38b)。1 回使ったら消す
 * 使い方:
 *   node scripts/deploy-gate.mjs            … server/web の "deploy" の頭で (開かなければ終わりの値 1 = wrangler deploy に進まない)。② は使うと消す
 *   node scripts/deploy-gate.mjs --dry      … 開くかだけ (フックが wrangler deploy の直打ちの前に見る。印は消さない)
 *   node scripts/deploy-gate.mjs --stamp    … ① を書く (pre-deploy-guard の終わりから)
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { markWhy, markPath, quoteOf } from "./_marks.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const DIST = resolve(ROOT, "dist-web");
const STAMP = resolve(ROOT, "data-cache", "pre-deploy-pass.json");
const TTL = 60 * 60e3;

/** dist-web の中身の sha (道と中身。並びは名前順) */
function distSha(dir = DIST) {
  const h = createHash("sha256");
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else { h.update(relative(dir, p).replace(/\\/g, "/") + "\0"); h.update(readFileSync(p)); }
    }
  };
  if (!existsSync(dir)) return null;
  walk(dir);
  return h.digest("hex");
}
const head = () => { try { return execFileSync("git", ["-C", ROOT, "rev-parse", "HEAD"], { encoding: "utf8", windowsHide: true }).trim(); } catch { return ""; } };

if (args.includes("--stamp")) {
  mkdirSync(dirname(STAMP), { recursive: true });
  writeFileSync(STAMP, JSON.stringify({ at: Date.now(), head: head(), dist: distSha() }, null, 1) + "\n");
  console.log(`[出しの門] 通った印を書いた (${relative(ROOT, STAMP)})`);
  process.exit(0);
}

// ① 通った印
let why = "";
try {
  const s = JSON.parse(readFileSync(STAMP, "utf8"));
  if (Date.now() - s.at > TTL) why = `通った印は ${Math.round((Date.now() - s.at) / 60e3)} 分前 (60 分まで)`;
  else if (s.head !== head()) why = `通った印の HEAD ${String(s.head).slice(0, 9)} が今の HEAD でない`;
  else if (s.dist !== distSha()) why = "通った印の後に dist-web が変わった (作り直した・書き換えた)";
} catch { why = "通った印が無い (pre-deploy-guard を最後まで通していない)"; }
if (!why) { console.log("[出しの門] 開いた: 出す前の見張りが通った印 (60 分以内・同じ dist-web)"); process.exit(0); }

// ② 飛ばしの印 (オーナーの言葉入り)
const skip = markWhy("skip");
if (!skip) {
  const q = quoteOf(readFileSync(markPath("skip"), "utf8"));
  console.log(`[出しの門] 開いた: 飛ばしの印 (引用: ${q})。${args.includes("--dry") ? "" : "印は使ったので消す"}`);
  if (!args.includes("--dry")) rmSync(markPath("skip"), { force: true });
  process.exit(0);
}
console.error(`[出しの門] 止めました (B7): ${why}。\n- 正規の道: pnpm deploy:web (recipe-guards → build → pre-deploy-guard → この門 → deploy)\n- 見張りの × を承知で出す時: オーナーの言葉の後に、ブラックが Write で印 ${markPath("skip")} (1 行目「引用: <オーナーの言葉>」) を置いてから出す (1 回で消える、G-38b)`);
process.exit(1);
