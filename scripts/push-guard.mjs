#!/usr/bin/env node
/**
 * push-guard.mjs — push の前の見張り (12-10 監査の直し B4、監査部長 2 代目。git の pre-push = .githooks/pre-push から)。
 * 監査で、cherry-pick (55 本)・台本の中 (9 本)・別の index の commit が commit の見張りを通らずに main へ入っていた。
 * ここは push する commit のうち「通った印」(scripts/precommit-guard.mjs が通した差分の patch-id と、通した見張りの版の札。札の合わない印は無い物と同じ) の無い物だけを、
 * その commit の時点の見張りに 1 本ずつ当て直す (scripts/replay-commit.cjs、AU-10 と同じ形)。止まる commit が 1 本でもあれば push を止める。
 * merge の commit は当てない (main は fast-forward だけ。G-57)。印の付いた commit は数えるだけ (速い)。
 *   git の pre-push: node scripts/push-guard.mjs <遠くの名前> <URL>   (標準入力 = <local ref> <local sha> <remote ref> <remote sha> の行)
 *   手で: node scripts/push-guard.mjs --range <a>..<b>                (試し・当て直しだけ)
 * 回しの記録: progress/push-guard-run.log (区切りごとに 1 行)。止めたら終わりの値 1。
 */
import { execFileSync } from "child_process";
import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const req = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const { passedMap, trustOf, patchIdOfCommit, replay } = req(path.join(here, "replay-commit.cjs"));
const clean = { ...process.env };
for (const k of Object.keys(clean)) if (/^GIT_/.test(k)) delete clean[k];
const top = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8", windowsHide: true }).trim();
const git = (...a) => execFileSync("git", ["-C", top, ...a], { encoding: "utf8", windowsHide: true, env: clean, maxBuffer: 1 << 28 });
const LOG = path.join(top, "progress", "push-guard-run.log");
const jst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 19);
const log = (s) => { try { fs.mkdirSync(path.dirname(LOG), { recursive: true }); fs.appendFileSync(LOG, `${jst()} ${s}\n`); } catch {} };

// 1. push する commit (古い順、merge を除く)
const ZERO = /^0+$/;
const ranges = [];
const ri = process.argv.indexOf("--range");
if (ri >= 0) ranges.push(process.argv[ri + 1].split(".."));
else {
  const input = fs.readFileSync(0, "utf8");
  for (const l of input.split(/\r?\n/).filter(Boolean)) {
    const [, local, , remote] = l.split(" ");
    if (!local || ZERO.test(local)) continue; // 消す push
    ranges.push([ZERO.test(remote || "0") ? "" : remote, local]);
  }
}
const commits = [];
for (const [a, b] of ranges) {
  // 遠くの sha が手元に無い (ほかの人が進めた) 時は、手元の遠くの枝に無い物だけ
  let known = !!a;
  if (a) { try { git("cat-file", "-e", `${a}^{commit}`); } catch { known = false; } }
  const args = known ? [`${a}..${b}`] : [b, "--not", "--remotes"];
  for (const c of git("rev-list", "--reverse", "--no-merges", ...args).split(/\r?\n/).filter(Boolean)) if (!commits.includes(c)) commits.push(c);
}
if (!commits.length) process.exit(0);

// 2. 通った印の無い物だけ。印は「main の履歴にある見張りが通した」と合う札の付いた物だけ信じる (1215-C-01。素の patch-id を手で足した行・書き換えた見張りの印は当て直す)
const main = (git("worktree", "list", "--porcelain").match(/^worktree (.+)$/m) || [])[1]?.trim() || top;
const passed = passedMap(top);
const trusted = trustOf(main, ranges.map(([, b]) => b));
const todo = commits.filter((c) => { try { const id = patchIdOfCommit(top, c); return id && !trusted(id, passed.get(id)); } catch { return true; } });
log(`push の前: ${commits.length} 本中 通った印の無い物 ${todo.length} 本`);
if (!todo.length) process.exit(0);
console.error(`[push の前の見張り] 通った印の無い commit ${todo.length} 本を当て直す (B4。cherry-pick・am・見張りを外した commit。1 本 十数秒)`);

// 3. 当て直し (見張りの repo = main の作業場。node_modules をそこから繋ぐ)
const res = replay(main, todo, { wtName: `exiledesk-push-wt-${process.pid}`, log });
const bad = [...res.stop, ...res.markOnly];
log(`${bad.length ? "止まり" : "済み"} push の前: 当て直し ${res.n} 本・通った ${res.ok}・止まる ${res.stop.length}・印だけ ${res.markOnly.length}・見張り前 ${res.noGuard}`);
if (bad.length) {
  console.error(`[push の前の見張り] 止めました (B4、commit の見張りを通らずに入った commit):\n${bad.map((s) => `- ${s.commit} — ${s.why.join(" / ")}`).join("\n")}\n直して commit し直す (reset で消さず、直しの commit を足す) か、ブラックへ`);
  process.exit(1);
}
