#!/usr/bin/env node
// check-forge-motion.mjs — U-49e 夜の鍛冶場の動きの見張り (2026-12-11、デザイン部長)。
//   ① styles/motion.css の節がみな印 [data-look="forge"] の下 (輪 .fx-ring・線 .fx-prog・消えた行 .fx-gone は合図の部品なので除く)
//   ② 動きを減らす設定 (prefers-reduced-motion) の節があり、1ms と輪・線を出さない形
//   ③ 重なりの段は 1000 未満 (チュートリアルの段 U-17 ④ より下)
//   ④ @keyframes で動かすのは transform・opacity・clip-path・box-shadow・地の色・幅 (読み込みの線)・高さ (消えた行を畳む) だけ
// 使い方: node scripts/check-forge-motion.mjs   (落ちたら exit 1)
import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.join(process.cwd(), "src/styles/motion.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const bad = [];
const [main, reduce = ""] = css.split(/@media \(prefers-reduced-motion: reduce\)/);

// ① 印の下か
for (const m of main.matchAll(/(^|})\s*([^{}@]+)\{/g)) {
  const sel = m[2].trim();
  if (!sel || /^(from|to|\d+%)/.test(sel)) continue;
  const parts = []; let depth = 0, cur = "";
  for (const ch of sel) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && !depth) { parts.push(cur); cur = ""; } else cur += ch; }
  parts.push(cur);
  for (const s of parts.map((x) => x.trim())) {
    if (!s.includes('[data-look="forge"]') && !/^\.fx-(ring|prog|gone)\b/.test(s)) bad.push(`U-49e ① 印の外の節: ${s}`);
  }
}
// ②
if (!reduce) bad.push("U-49e ② prefers-reduced-motion の節が無い");
else {
  if (!/animation-duration:\s*1ms/.test(reduce) || !/transition-duration:\s*1ms/.test(reduce)) bad.push("U-49e ② 動きを減らす設定で 1ms になっていない");
  if (!/\.fx-ring/.test(reduce) || !/\.fx-prog/.test(reduce)) bad.push("U-49e ② 動きを減らす設定で輪と線を消していない");
}
// ③
for (const m of css.matchAll(/z-index:\s*(\d+)/g)) if (Number(m[1]) >= 1000) bad.push(`U-49e ③ 段 ${m[1]} が 1000 以上`);
// ④
const OK = new Set(["transform", "opacity", "clip-path", "box-shadow", "background-color", "background-size", "width", "height", "stroke-dashoffset"]);
for (const k of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) {
  for (const p of k[2].matchAll(/([\w-]+)\s*:/g)) if (!OK.has(p[1])) bad.push(`U-49e ④ @keyframes ${k[1]} が ${p[1]} を動かす`);
}

if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log("U-49e ok: motion.css は印の下・動きを減らす設定あり・段 1000 未満・動かす物は決まりの内");
