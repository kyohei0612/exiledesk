#!/usr/bin/env node
// check-emu-frame.mjs — U-49f エミュの面の枠の見張り (2026-12-12、デザイン部長)。
//   ① src/styles/emu-frame.css の節がみな印 [data-emu-frame] の下 (スイッチの閉じた本番・印の無い画面に漏らさない)
//   ② look-mark.ts の型の名前 EMU_FRAME の変数の組 (:root[data-emu-frame="<型>"]) が CSS にあり、要る変数 (--ef-img ほか) がみな書いてある
//   ③ 型の絵 (url("/ui-art/…")) が public/ にある  ④ 印は look-mark.ts の startLookMark でいつも付ける (markEmuFrame()。スイッチ emuFrame は 12-18 に片付けた、G-56)
// 使い方: node scripts/check-emu-frame.mjs   (落ちたら exit 1)
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const R = process.cwd();
const bad = [];
const css = readFileSync(path.join(R, "src/styles/emu-frame.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const look = readFileSync(path.join(R, "src/web/look-mark.ts"), "utf8");

// ① 節の頭 (セレクタ) がみな [data-emu-frame を含む
for (const m of css.matchAll(/([^{}]+)\{/g)) {
  const sel = m[1].trim();
  if (sel && !sel.includes("[data-emu-frame")) bad.push(`U-49f ① 印の外の節: ${sel.slice(0, 80)}`);
}
// ② 型の変数の組
const type = look.match(/const EMU_FRAME = "([^"]+)"/)?.[1];
if (!type) bad.push("U-49f ② look-mark.ts に EMU_FRAME が無い");
const block = type ? css.match(new RegExp(`:root\\[data-emu-frame="${type}"\\]\\s*\\{([^}]*)\\}`))?.[1] : null;
if (type && !block) bad.push(`U-49f ② 型 ${type} の変数の組が emu-frame.css に無い`);
const need = ["--ef-img", "--ef-slice", "--ef-w", "--ef-w-sec", "--ef-bg-in", "--ef-bg-in-sec", "--ef-bg", "--ef-card", "--ef-sep", "--ef-sep-w"];
for (const v of need) if (block && !block.includes(`${v}:`)) bad.push(`U-49f ② 型 ${type} に ${v} が無い`);
// ③ 絵が public にある
for (const m of css.matchAll(/url\("(\/ui-art\/[^"]+)"\)/g)) if (!existsSync(path.join(R, "public", m[1]))) bad.push(`U-49f ③ 絵が無い: public${m[1]}`);
// ④ 印をいつも付ける (startLookMark の中で markEmuFrame() を呼ぶ)
if (!/export function startLookMark\(\)[\s\S]*?\n  markEmuFrame\(\);/.test(look)) bad.push("U-49f ④ startLookMark で印 (markEmuFrame) をいつも付けていない");

if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`U-49f ok: 型 ${type}・変数 ${need.length}・節はみな印の下・絵あり・印はいつも`);
