#!/usr/bin/env node
/**
 * deploy-gate.mjs — 本番の web の出し (server/web の wrangler deploy) の門 (12-10 監査の直し B7、監査部長 2 代目)。
 * 監査で、出す前の見張り (pre-deploy-guard) の × を server/web の deploy の直打ちで 6 回飛ばしていた (v0.1.881〜883・894〜896、メンテ中の × が訳)。正規の飛ばしの口が無かった。
 * 門が開くのは ⓪ が全部そろい、① か ② のどちらかがある時:
 *   ⓪ 出しの印 ~/.claude/exiledesk-release-ok が使える (G-38。フックを通らない道 = 台本の中から回した deploy:web もここで止まる、12-15 総点検 1215-F-1)・
 *      送る置き場 = server/web/wrangler.jsonc の assets.directory が ../../dist-web (1215-E-9)・dist-web が今の版の作り (入口の塊に package.json の version、1215-E-15)
 *   ① 通った印: pre-deploy-guard が全部 (⓪〜②) を止め 0 で通した時に書く data-cache/pre-deploy-pass.json。60 分以内で、今の dist-web の中身 (sha) と HEAD が同じ
 *   ② 飛ばしの印: オーナーの言葉入りの印 ~/.claude/exiledesk-skip-ok (Write で置く・引用はフックが会話の記録と照らす・2 時間、G-38b)。1 回使ったら消す
 * 使い方:
 *   node scripts/deploy-gate.mjs            … server/web の "deploy" の頭で (開かなければ終わりの値 1 = wrangler deploy に進まない)。② は使うと消す
 *   node scripts/deploy-gate.mjs --dry      … 開くかだけ (印は消さない)
 *   node scripts/deploy-gate.mjs --direct   … wrangler deploy の直打ちの前にフックが見る口: 開くかを見て、② で開いた時は印を消す (直打ちはこの後に門を通らないので、残すと 2 時間使い回せる。1215-E-13)
 * 通った印を書く口はここに無い (pre-deploy-guard.mjs が止め 0 の終わりに自分で書く。置き場は G-48 の守りの一覧、1215-E-4)
 */
import { readFileSync, rmSync } from "node:fs";
import { markWhy, markPath, quoteOf } from "./_marks.mjs";
import { STAMP, assetsDirWhy, distSha, distVersionWhy, headOf } from "./_deploy-stamp.mjs";

const args = process.argv.slice(2);
const TTL = 60 * 60e3;
const dry = args.includes("--dry"), direct = args.includes("--direct");
const stop = (s) => { console.error(`[出しの門] 止めました (B7): ${s}`); process.exit(1); };

// ⓪ 出しの印・送る置き場・作りの版 (① ② のどちらで開く時も)
const rel = markWhy("release");
if (rel) stop(`出しの印が使えない (${rel})。本番の出しはオーナーの「出して」の後にブラックが置く印が要る (G-38)`);
const dirWhy = assetsDirWhy();
if (dirWhy) stop(dirWhy);
const verWhy = distVersionWhy();
if (verWhy) stop(verWhy);

// ① 通った印
let why = "";
try {
  const s = JSON.parse(readFileSync(STAMP, "utf8"));
  const age = Date.now() - s.at; // 数でない・先の時刻の印は使わない
  if (!(age >= -60e3 && age <= TTL)) why = `通った印は ${Math.round(age / 60e3)} 分前 (60 分まで)`;
  else if (!s.head || s.head !== headOf()) why = `通った印の HEAD ${String(s.head).slice(0, 9)} が今の HEAD でない`;
  else if (!s.dist || s.dist !== distSha()) why = "通った印の後に dist-web が変わった (作り直した・書き換えた)";
} catch { why = "通った印が無い (pre-deploy-guard を最後まで通していない)"; }
if (!why) { console.log("[出しの門] 開いた: 出す前の見張りが通った印 (60 分以内・同じ dist-web)"); process.exit(0); }

// ② 飛ばしの印 (オーナーの言葉入り)
const skip = markWhy("skip");
if (!skip) {
  const q = quoteOf(readFileSync(markPath("skip"), "utf8"));
  console.log(`[出しの門] 開いた: 飛ばしの印 (引用: ${q})。${dry && !direct ? "" : "印は使ったので消す"}`);
  if (!dry || direct) rmSync(markPath("skip"), { force: true });
  process.exit(0);
}
stop(`${why}。\n- 正規の道: pnpm deploy:web (recipe-guards → build → pre-deploy-guard → この門 → deploy)\n- 見張りの × を承知で出す時: オーナーの言葉の後に、ブラックが Write で印 ${markPath("skip")} (1 行目「引用: <オーナーの言葉>」) を置いてから出す (1 回で消える、G-38b)`);
