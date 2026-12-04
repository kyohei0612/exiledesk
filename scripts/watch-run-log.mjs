#!/usr/bin/env node
/**
 * watch-run-log.mjs — 回しの記録 (progress/<名前>-run.log) を Monitor で見る時の見張り (設計図 README G-45 ⑤。12-04 デザイン部長、オーナー「機械管理するにあたっておすすめを頼む」= ア)。
 * tail と grep の代わり: 足された行のうち「済み・中止・エラー・止ま・詰ま」(--grep で替える) を出す。
 * 記録が --stall 秒 (既定 600 = 10 分) 伸びず、最後の行が「済み」「中止」で終わっていなければ「止まり: …」を 1 行出して終わる
 * (待っている AI がそれで起き、回しを TaskStop で止めてブラックへ 1 行。12-04 シミュ部長が 22 分止まった件)。
 *   node scripts/watch-run-log.mjs <記録> [--stall 600] [--grep "済み|中止|エラー|止ま|詰ま"] [--from-start]
 * 記録がまだ無い時は出来るまで待つ (その間も止まりの時計は進む)。--from-start = 今ある行も見る (既定は今の末から)
 */
import { closeSync, existsSync, openSync, readSync, statSync } from "node:fs";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const file = args.find((a, i) => !a.startsWith("--") && !["--stall", "--grep"].includes(args[i - 1]));
if (!file) { console.log("中止: 記録のパスが無い (node scripts/watch-run-log.mjs <記録>)"); process.exit(2); }
const STALL = Number(opt("--stall", "600")) * 1000;
const PICK = new RegExp(opt("--grep", "済み|中止|エラー|止ま|詰ま"));
const END = /(済み|中止)[^\n]*$/;

let pos = existsSync(file) && !args.includes("--from-start") ? statSync(file).size : 0;
let last = Date.now(), lastLine = "", rest = "";

const tick = () => {
  if (existsSync(file)) {
    const size = statSync(file).size;
    if (size < pos) pos = 0; // 書き直された
    if (size > pos) {
      const fd = openSync(file, "r"); const buf = Buffer.alloc(size - pos); readSync(fd, buf, 0, buf.length, pos); closeSync(fd);
      pos = size; last = Date.now();
      const lines = (rest + buf.toString("utf8")).split(/\r?\n/); rest = lines.pop() ?? "";
      for (const l of lines) { if (!l.trim()) continue; lastLine = l; if (PICK.test(l)) console.log(l); }
    }
  }
  const quiet = Date.now() - last;
  if (quiet >= STALL && !END.test(lastLine)) {
    console.log(`止まり: ${file} が ${Math.round(quiet / 1000)} 秒伸びない (最後: ${lastLine.slice(0, 160) || "行なし"})。回しを TaskStop で止めてブラックへ 1 行 (G-45 ⑤)`);
    process.exit(1);
  }
  if (quiet >= STALL) last = Date.now(); // 済み・中止で止まっている = 次の回しを待つだけ。時計を戻す
};
setInterval(tick, Math.min(5000, Math.max(500, STALL / 10)));
tick();
