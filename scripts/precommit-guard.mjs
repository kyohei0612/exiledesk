#!/usr/bin/env node
/**
 * precommit-guard.mjs — git の pre-commit (.githooks/pre-commit) から回す、決まりの地図と表の見張り (G-46)。
 * Claude のフック (exiledesk-guard.cjs) はコマンドの字から入るファイルを読むので、`commit -- $(cat files)`・xargs・台本の中の commit を読めず素通りした
 * (12-05 beaf2281e、シミュ部長の調べ)。ここは git が本当に入れるファイル (pre-commit の中の index = `-- パス` の commit も含む) で同じ見張りを回す。
 * 回す物: commit-more.cjs の ruleGuards (地図 7 紙・表の台本) と sim-rule-map --check --files (SR-10・SR-11)。止めたら終わりの値 1。
 * 外す時: 環境の変数 EXILEDESK_PRECOMMIT=off (オーナーの手の commit で急ぐ時だけ。Claude の --no-verify はフックが止める)。
 */
import { execFileSync, spawnSync } from "child_process";
import { createRequire } from "module";
import fs from "fs";
import path from "path";

if (process.env.EXILEDESK_PRECOMMIT === "off") process.exit(0);
const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const files = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"], { cwd: root, encoding: "utf8" })
  .split(/\r?\n/).filter(Boolean).map((f) => f.replace(/\\/g, "/"));
if (!files.length) process.exit(0);

const stops = [];
const more = path.join(root, ".claude", "hooks", "commit-more.cjs");
if (fs.existsSync(more)) {
  const { ruleGuards } = createRequire(import.meta.url)(more);
  stops.push(...ruleGuards(root, files).stops);
}
const simMap = path.join(root, "scripts", "sim-rule-map.mjs");
const simFiles = files.filter((f) => /(^|\/)(src|tests|scripts|server)\/.+\.(ts|vue|mjs|cjs|js)$/.test(f) || /docs\/spec\/sim-rules-[^/]+\.md$/.test(f));
if (simFiles.length && fs.existsSync(simMap)) {
  const r = spawnSync(process.execPath, [simMap, "--root", root, "--check", "--files", simFiles.join(",")], { cwd: root, encoding: "utf8", windowsHide: true, timeout: 60000 });
  const lines = `${r.stdout || ""}`.split(/\r?\n/).filter((l) => /^\[地図\]/.test(l));
  if (r.status === 1 && lines.length) stops.push(`紙の行 ⇄ コードの地図 (sim-map): ${lines.slice(0, 3).join(" / ")}`);
  else if (r.status !== 0 && r.status !== 1) stops.push(`地図の見張り (sim-rule-map) が回らなかった (終わりの値 ${r.status})`);
}
if (stops.length) {
  console.error(`[pre-commit の見張り] 止めました (G-46、入るファイル ${files.length} 本で見た):\n- ${stops.join("\n- ")}`);
  process.exit(1);
}
