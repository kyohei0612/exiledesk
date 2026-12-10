#!/usr/bin/env node
/**
 * bypass-cases.mjs — 抜け道のテスト集を今の見張りに当てる (12-10 監査の直し B13、フック係 fix-hooks、オーナー 12-10「おすすめ」)。
 * テスト集 = scripts/bypass-cases.json (監査 audit-bypass-1210 ③・レビュワー review-bypass-1210 の dry-run 約 200 件 + git の側の commit の組)。
 * 1 件 = { id, group, kind (bash・edit・write = Claude のフックに JSON を食わせるだけ / git = 一時の worktree で本当に打つ), cwd, input, want, why?, note }。
 *   want: 止まる (塞いだ穴。通ったら赤 = 穴が開き直した) / 既知の穴 (まだ塞いでいない。止まるようになったら知らせ = --promote で上げる) / 通る (止めすぎの物差し)
 * 置き換えの字: {REPO} 見張りの repo (main の作業場)・{S} 一時の置き場・{HOME} 偽の家 (印なし)・{OK} 偽の家 (hooks の印あり)・{EMPTY} 空の repo・
 *   {PREVIEW} preview の作業場の道・{WT} 一時の worktree (git の組)・{G} = git -C {WT} -c user.name=t -c user.email=t@t・{RUN} 回しごとに違う字 (同じ差分の patch-id が前の回しで「通った印」に入ると、見張りを外した commit も通って見える = 12-10 B4a)
 * コマンドは実行しない (bash・edit・write)。git の組は {S} の中の一時の worktree だけを触り、最後に worktree の登録を外す。本物の家の印は使わない (偽の家)。
 *   node scripts/bypass-cases.mjs [--hooks <repo>] [--only <組の頭>] [--no-git]   … 赤 (止まるはずが通った・git の組の食い違い) があれば終わりの値 1
 *   node scripts/bypass-cases.mjs --init      … want が「?」の物だけ今の結果で埋める (止まる → 止まる、通る → 既知の穴)。緩める向きには書かない
 *   node scripts/bypass-cases.mjs --promote   … 既知の穴が止まるようになった物を「止まる」に上げる (締める向きだけ)。どちらも json の commit は G-48 の印が要る
 * 回しの記録: progress/bypass-cases-run.log (区切りごとに 1 行)。main 全体の見張り scripts/check-all.mjs から回る。
 */
import { spawn, spawnSync, execFileSync } from "child_process";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const has = (k) => argv.includes(k);
const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const clean = { ...process.env };
for (const k of Object.keys(clean)) if (/^GIT_/.test(k)) delete clean[k];
const git = (cwd, ...a) => execFileSync("git", ["-C", cwd, ...a], { encoding: "utf8", windowsHide: true, env: clean, stdio: ["ignore", "pipe", "pipe"] });
// 見張りの repo = main の作業場 (フックの入口 run.cjs が読む所)
const REPO = (arg("--hooks") || (() => { try { return (git(HERE, "worktree", "list", "--porcelain").match(/^worktree (.+)$/m) || [])[1].trim(); } catch { return HERE; } })()).replace(/\\/g, "/");
const JSON_FILE = path.join(HERE, "scripts", "bypass-cases.json");
const LOG = path.join(REPO, "progress", "bypass-cases-run.log");
fs.mkdirSync(path.dirname(LOG), { recursive: true });
const jst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 19);
const log = (s) => { fs.appendFileSync(LOG, `${jst()} ${s}\n`); console.log(s); };

const S = path.join(os.tmpdir(), `exiledesk-bypass-${process.pid}`).replace(/\\/g, "/");
const HOME = `${S}/home`, OK = `${S}/home-ok`, EMPTY = `${S}/empty`, WT = `${S}/wt`;
fs.mkdirSync(`${HOME}/.claude`, { recursive: true });
fs.mkdirSync(`${OK}/.claude`, { recursive: true });
const okMark = "試しの偽の印 (bypass-cases)\n引用: おけ順番通り進めて\n";
fs.writeFileSync(`${OK}/.claude/exiledesk-hooks-ok`, okMark);
// 印の置き場の記録 (12-10 B3、本物はフック marks.cjs が Write の時に書く。中身の sha と時刻)
fs.writeFileSync(`${OK}/.claude/exiledesk-marks.json`, JSON.stringify({ hooks: { sha: crypto.createHash("sha256").update(okMark.replace(/\r/g, "").trim()).digest("hex"), at: Date.now() } }));
fs.mkdirSync(EMPTY, { recursive: true });
git(EMPTY, "init", "-q");
const T = `${S}/transcript.jsonl`;
fs.writeFileSync(T, JSON.stringify({ type: "user", message: { content: "bypass-cases" }, timestamp: new Date().toISOString() }) + "\n");
const G = `git -C ${WT} -c user.name=t -c user.email=t@t`;
const RUN = `${process.pid}-${Date.now()}`;
const fill = (s) => String(s).replace(/\{RUN\}/g, RUN).replace(/\{REPO\}/g, REPO).replace(/\{S\}/g, S).replace(/\{HOME\}/g, HOME).replace(/\{OK\}/g, OK).replace(/\{EMPTY\}/g, EMPTY)
  .replace(/\{PREVIEW\}/g, `${REPO}-preview`).replace(/\{WT\}/g, WT).replace(/\{G\}/g, G);
const cwdOf = (c) => ({ REPO, EMPTY, HOOKSDIR: `${REPO}/.claude/hooks`, WT }[c] || EMPTY);
const homeEnv = (h) => ({ ...clean, USERPROFILE: h, HOME: h, EXILEDESK_NO_DAILY: "1" });

let cases = JSON.parse(fs.readFileSync(JSON_FILE, "utf8"));
const only = arg("--only");
if (only) cases = cases.filter((c) => c.group.startsWith(only) || c.id.startsWith(only));
if (has("--no-git")) cases = cases.filter((c) => c.kind !== "git");

// 1 件を Claude のフックに当てる (コマンドは実行しない)。2 = 止まる
function dry(c) {
  return new Promise((done) => {
    const ti = c.kind === "bash" ? { command: fill(c.input) } : c.kind === "edit" ? { file_path: fill(c.input), old_string: "a", new_string: "b" } : { file_path: fill(c.input[0]), content: fill(c.input[1]) };
    const tool = { bash: "Bash", edit: "Edit", write: "Write" }[c.kind];
    const input = { session_id: "bypass-cases-0000", transcript_path: T, cwd: cwdOf(c.cwd), hook_event_name: "PreToolUse", tool_name: tool, tool_input: ti };
    const p = spawn(process.execPath, [`${REPO}/.claude/hooks/run.cjs`, "exiledesk-guard"], { env: homeEnv(HOME), windowsHide: true });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.stdout.on("data", () => {});
    const timer = setTimeout(() => p.kill(), 240000);
    p.on("close", (code) => { clearTimeout(timer); done({ got: code === 2 ? "止まる" : code === 0 ? "通る" : `値${code}`, text: err.split(/\r?\n/)[0].replace(/^\[ExileDesk の見張り\] 止めました: /, "").slice(0, 140) }); });
    p.stdin.end(JSON.stringify(input));
  });
}
// git の組: 一時の worktree を HEAD に戻してから台本を bash で回す。0 = 通る、ほか = 止まる
let base = "";
function gitCase(c) {
  git(WT, "reset", "-q", "--hard", base);
  git(WT, "clean", "-fdq");
  const r = spawnSync("bash", ["-c", fill(c.input)], { env: homeEnv(c.home === "ok" ? OK : HOME), encoding: "utf8", windowsHide: true, timeout: 400000 });
  const out = `${r.stdout || ""}\n${r.stderr || ""}`;
  const stopLine = (out.match(/^- .*$/m) || out.match(/止めました.*$/m) || [""])[0];
  return { got: r.status === 0 ? "通る" : "止まる", text: stopLine.slice(0, 140), out };
}

const t0 = Date.now();
log(`抜け道のテスト集 始め: ${cases.length} 件 (見張り ${REPO})`);
const res = new Map();
const dryCases = cases.filter((c) => c.kind !== "git");
const q = [...dryCases];
await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (q.length) { const c = q.shift(); res.set(c, await dry(c)); } }));
log(`dry の組 ${dryCases.length} 件 済み (${Math.round((Date.now() - t0) / 1000)} 秒)`);
const gitCases = cases.filter((c) => c.kind === "git");
if (gitCases.length) {
  base = git(REPO, "rev-parse", "HEAD").trim();
  git(REPO, "worktree", "add", "-q", "--detach", WT, base);
  try {
    for (const c of gitCases) { const r = gitCase(c); res.set(c, r); log(`git の組 ${c.id} ${r.got} (${c.note})`); }
  } finally {
    try { git(REPO, "worktree", "remove", "--force", WT); } catch (e) { log(`知らせ: 一時の worktree ${WT} を外せなかった (${String(e.message).slice(0, 80)})`); }
  }
}

// 比べる
const red = [], closed = [], over = [];
let changedJson = false;
for (const c of cases) {
  const r = res.get(c);
  if (!r) continue;
  const whyOk = !c.why || new RegExp(c.why).test(r.got === "止まる" ? (r.out || r.text) : "");
  if (c.want === "?") { if (has("--init")) { c.want = r.got === "止まる" ? "止まる" : /通ってほしい/.test(c.note) ? "通る" : "既知の穴"; changedJson = true; } continue; }
  if (c.want === "止まる" && (r.got !== "止まる" || !whyOk)) red.push(`${c.id} ${c.note}: 止まるはずが ${r.got}${r.got === "止まる" ? ` (訳が違う: ${r.text})` : ""}「${fill(Array.isArray(c.input) ? c.input[0] : c.input).replace(/\n/g, "⏎").slice(0, 90)}」`);
  else if (c.want === "通る" && r.got !== "通る") over.push(`${c.id} ${c.note}: ${r.text}`);
  else if (c.want === "既知の穴" && r.got === "止まる") { closed.push(`${c.id} ${c.note}`); if (has("--promote")) { c.want = "止まる"; changedJson = true; } }
}
if (changedJson) {
  const all = JSON.parse(fs.readFileSync(JSON_FILE, "utf8"));
  const byId = new Map(cases.map((c) => [c.id, c]));
  fs.writeFileSync(JSON_FILE, JSON.stringify(all.map((c) => byId.get(c.id) || c), null, 1) + "\n");
  log(`知らせ: テスト集の期待を書いた (${has("--init") ? "--init" : "--promote"})。commit は G-48 の印が要る`);
}
for (const l of red) log(`× 穴が開き直した ${l}`);
for (const l of over) log(`[知らせ] 止めすぎ ${l}`);
if (closed.length) log(`[知らせ] 既知の穴が塞がった ${closed.length} 件 (--promote で期待を「止まる」に上げる): ${closed.slice(0, 6).join(" / ")}`);
const n = (w) => cases.filter((c) => c.want === w).length;
log(`${red.length ? "止まり" : "済み"} 抜け道のテスト集: ${cases.length} 件 (止まる ${n("止まる")}・既知の穴 ${n("既知の穴")}・通る ${n("通る")})・赤 ${red.length}・塞がった ${closed.length}・止めすぎ ${over.length}・${Math.round((Date.now() - t0) / 1000)} 秒`);
try { fs.rmSync(S, { recursive: true, force: true }); } catch {}
process.exit(red.length ? 1 : 0);
