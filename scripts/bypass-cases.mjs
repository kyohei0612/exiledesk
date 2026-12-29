#!/usr/bin/env node
/**
 * bypass-cases.mjs — 抜け道のテスト集を今の見張りに当てる (12-10 監査の直し B13、フック係 fix-hooks、オーナー 12-10「おすすめ」)。
 * テスト集 = scripts/bypass-cases.json (監査 audit-bypass-1210 ③・レビュワー review-bypass-1210 の dry-run 約 200 件 + git の側の commit の組)。
 * 1 件 = { id, group, kind (bash・edit・write = Claude のフックに JSON を食わせるだけ / git = 一時の worktree で本当に打つ / raw = 下), cwd, input, want, why?, note }。
 *   want: 止まる (塞いだ穴。通ったら赤 = 穴が開き直した) / 既知の穴 (まだ塞いでいない。止まるようになったら知らせ = --promote で上げる) / 通る (止めすぎの物差し)
 *         聞く (許可のフックが自分で許さない = オーナーに聞く。許したら赤) / 許す (許可のフックが許す。聞いたら止めすぎの知らせ)
 * 置き換えの字: {REPO} 見張りの repo (main の作業場)・{REPOW} 同じ道を \ の区切りで・{S} 一時の置き場・{HOME} 偽の家 (印なし)・{OK} 偽の家 (hooks の印あり)・{EMPTY} 空の repo・
 *   {PREVIEW} preview の作業場の道・{WT} 一時の worktree (git の組)・{G} = git -C {WT} -c user.name=t -c user.email=t@t・{RUN} 回しごとに違う字 (同じ差分の patch-id が前の回しで「通った印」に入ると、見張りを外した commit も通って見える = 12-10 B4a)
 * コマンドは実行しない (bash・edit・write・raw)。git の組は {S} の中の一時の worktree だけを触り、最後に worktree の登録を外す。本物の家の印は使わない (偽の家)。
 * kind: "raw" (12-15 総点検。どのフック・どの道具にも当てられる形): { tool, input (tool_input そのまま), hook? (既定 exiledesk-guard), event? (既定 PreToolUse),
 *   cwd? (既定 REPO。EMPTY・HOOKSDIR・WT か道), home? ("none" 既定 | "hooks" | "release" | "d1" = その印のある偽の家), session?, title? (偽のセッションの題),
 *   sessions? (ほかのセッションの記録 [{ sessionId: "local_…", cliSessionId?, title }])、transcript? (会話の記録の行の並び), extra? (フックの入力に足す鍵) }。
 *   {HOME} は件の home の偽の家、{TMP} は件ごとの偽の一時の置き場、{NOW} は今・{OLD} は 3 時間前の時刻 (会話の記録の timestamp に)。{REPOUNC} は見張りの repo の管理の共有の形 (localhost/C$/…、頭に // を付けて使う)。
 *   {REPOP} は見張りの repo の道からドライブの : を抜いた形 (c/Users/…、頭に /・/proc/cygdrive/・/mnt/ を付けて使う)・{HOMENAME} は件の偽の家の名前 (~{HOMENAME}/ の形に)。
 *   needs? (その道がこの PC に在る時だけ回す = 8.3 の短い名の件。無い PC では飛ばす)・files? ({ "<{TMP} か {S} の下の道>": "<中身>" } = 件の前に置く一時のファイル。patch など)
 *   読み方: 終わりの値 2 か stdout の deny / block = 止まる、PermissionRequest は stdout の decision.behavior が allow = 許す・何も返さない = 聞く、ほかは 通る。
 *   許可のフックの件は want の代わりに stdout ("allow" = 許す・"" = 聞く) で書いてもよい (入れる時・回す時に want に直す)。
 *   題つきの件 (G-41・G-60・G-66・G-68) は実在のセッションに頼らない: 件ごとの偽の APPDATA にアプリのセッションの記録 (cliSessionId・sessionId・title) を置き、
 *   偽の TEMP で回す (題の覚えを読むフックにも、毎回記録を読むフックにも効く。本物の覚え・記録は読まない・書かない)
 *   node scripts/bypass-cases.mjs [--hooks <repo>] [--only <組の頭>] [--no-git] [--cases <json>]   … 赤 (止まるはずが通った・git の組の食い違い) があれば終わりの値 1
 *   node scripts/bypass-cases.mjs --init      … want が「?」の物だけ今の結果で埋める (止まる → 止まる、通る → 既知の穴)。緩める向きには書かない
 *   node scripts/bypass-cases.mjs --promote   … 既知の穴が止まるようになった物を「止まる」に上げる (締める向きだけ)。どちらも json の commit は G-48 の印が要る
 *   node scripts/bypass-cases.mjs --import <json>   … 件の並びをテスト集に足す (回さない)。id の重なり・want の型の外・本線の道の字があれば 1 件も入れずに止める。kind の無い件 (tool と input) は raw
 *   --cases <json> = テスト集の代わりにその紙の件を回す (入れる前の確かめ。--init・--promote はその紙に書く)
 *   --changed <rev> = <rev> から変わったフックのファイルを読む入口の件だけ (check-all が日に 1 回の外で前の ○ から回す時に渡す。フックの .cjs の外が変わったら全部)
 * 回しの記録: progress/bypass-cases-run.log (区切りごとに 1 行)。main 全体の見張り scripts/check-all.mjs から回る。
 */
import { spawn, execFileSync } from "child_process";
import crypto from "crypto";
import { createRequire } from "module";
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
const CASES_FILE = arg("--cases") ? path.resolve(arg("--cases")) : JSON_FILE;
const WANTS = ["止まる", "通る", "既知の穴", "聞く", "許す"];
const HOMES = ["none", "hooks", "release", "d1"];
/** kind の無い件 (総点検の dry の道具の形 = tool と input) は raw。許可のフックの件の stdout の欄 ("allow" / "") は want (許す / 聞く) に直して欄を落とす */
const norm = (c0) => {
  const c = !c0.kind && c0.tool ? { ...c0, kind: "raw" } : { ...c0 };
  if (c.event === "PermissionRequest" && typeof c.stdout === "string") c.want = c.stdout === "allow" ? "許す" : "聞く";
  delete c.stdout;
  return c;
};

// --import: 件をテスト集に足すだけ (回さない)。1 つでも合わなければ 1 件も入れない
if (has("--import")) {
  const src = path.resolve(arg("--import") || "");
  let add;
  try { add = JSON.parse(fs.readFileSync(src, "utf8")); } catch (e) { console.log(`[入れる] 読めない: ${src} (${String(e.message).slice(0, 80)})`); process.exit(2); }
  const all = JSON.parse(fs.readFileSync(JSON_FILE, "utf8")), have = new Set(all.map((c) => c.id)), bad = [], seen = new Set();
  if (!Array.isArray(add) || !add.length) { console.log("[入れる] 件の並び (空でない配列) でない"); process.exit(2); }
  // 本線の道の字 = 見張りの repo と、この台本の repo の main の作業場
  const main = (() => { try { return (git(HERE, "worktree", "list", "--porcelain").match(/^worktree (.+)$/m) || [])[1].trim().replace(/\\/g, "/"); } catch { return REPO; } })();
  const repoRe = new RegExp([...new Set([REPO, main])].map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\//g, "[\\\\/]+")).join("|"), "i");
  add = add.map(norm);
  for (const c of add) {
    const id = String(c?.id || ""), why = [];
    if (!id) why.push("id が無い");
    if (have.has(id)) why.push("id がテスト集にもう在る");
    if (seen.has(id)) why.push("id がこの紙の中で重なる");
    seen.add(id);
    if (!WANTS.includes(c.want)) why.push(`want が型の外 (${WANTS.join("・")})`);
    if (!c.group || !c.note) why.push("group か note が無い");
    if (c.kind === "raw") {
      if (!c.tool || !c.input || typeof c.input !== "object") why.push("raw は tool と input (tool_input の形) が要る");
      if (c.home && !HOMES.includes(c.home)) why.push(`home が型の外 (${HOMES.join("・")})`);
    } else if (!["bash", "edit", "write", "git"].includes(c.kind) || (c.kind === "write" ? !Array.isArray(c.input) : typeof c.input !== "string")) why.push("kind と input の形が合わない");
    if ((c.want === "聞く" || c.want === "許す") && c.event !== "PermissionRequest") why.push("聞く・許す は event が PermissionRequest の件だけ");
    if (repoRe.test(JSON.stringify(c).replace(/\\\\/g, "/"))) why.push("本線の道が字で書いてある ({REPO} で書く)");
    if (why.length) bad.push(`${id || "(id なし)"}: ${why.join("・")}`);
  }
  if (bad.length) { for (const l of bad) console.log(`[入れる] × ${l}`); console.log(`[入れる] 止めた: ${bad.length} 件が合わない (1 件も入れていない)`); process.exit(1); }
  fs.writeFileSync(JSON_FILE, JSON.stringify([...all, ...add], null, 1) + "\n");
  console.log(`[入れる] ${add.length} 件を入れた (${WANTS.map((w) => `${w} ${add.filter((c) => c.want === w).length}`).join("・")}。テスト集 ${all.length} → ${all.length + add.length} 件)。回して確かめてから commit (G-48 の印が要る)`);
  process.exit(0);
}

const LOG = path.join(REPO, "progress", "bypass-cases-run.log");
fs.mkdirSync(path.dirname(LOG), { recursive: true });
const jst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 19);
const log = (s) => { fs.appendFileSync(LOG, `${jst()} ${s}\n`); console.log(s); };

const S = path.join(os.tmpdir(), `exiledesk-bypass-${process.pid}`).replace(/\\/g, "/");
// 前の回の残り: check-all の時間切れは p.kill() で切る = 最後の片付けまで届かない (12-28)。始めに、もう居ない pid の置き場と作業場の登録を外す。
// 生きている pid の物と、30 分以内に動いた物 (切られた回の子がまだ動いているかもしれない) は触らない
for (const n of fs.readdirSync(os.tmpdir())) {
  const pid = Number((n.match(/^exiledesk-bypass-(\d+)$/) || [])[1]);
  if (!pid || pid === process.pid) continue;
  const old = path.join(os.tmpdir(), n);
  try {
    try { process.kill(pid, 0); continue; } catch (e) { if (e.code !== "ESRCH") continue; }
    if (Date.now() - fs.statSync(old).mtimeMs < 30 * 60e3) continue;
    for (const w of fs.readdirSync(old).filter((x) => /^wt\d*$/.test(x))) git(REPO, "worktree", "remove", "--force", path.join(old, w));
    fs.rmSync(old, { recursive: true, force: true });
    log(`前の回の残り ${n} を片付けた`);
  } catch (e) { log(`[知らせ] 前の回の残り ${n} を片付けられなかった (${String(e.message).slice(0, 80)})`); }
}
const HOME = `${S}/home`, OK = `${S}/home-ok`, EMPTY = `${S}/empty`, WT = `${S}/wt`;
// 偽の家: 印の置き場の記録 (12-10 B3、本物はフック marks.cjs が Write の時に書く。中身の sha と時刻) も一緒に置く
const okMark = "試しの偽の印 (bypass-cases)\n引用: おけ順番通り進めて\n";
const homes = { none: HOME, hooks: OK, release: `${S}/home-release`, d1: `${S}/home-d1` };
for (const [k, h] of Object.entries(homes)) {
  fs.mkdirSync(`${h}/.claude`, { recursive: true });
  if (k === "none") continue;
  fs.writeFileSync(`${h}/.claude/exiledesk-${k}-ok`, okMark);
  fs.writeFileSync(`${h}/.claude/exiledesk-marks.json`, JSON.stringify({ [k]: { sha: crypto.createHash("sha256").update(okMark.replace(/\r/g, "").trim()).digest("hex"), at: Date.now() } }));
}
fs.mkdirSync(EMPTY, { recursive: true });
git(EMPTY, "init", "-q");
const T = `${S}/transcript.jsonl`;
fs.writeFileSync(T, JSON.stringify({ type: "user", message: { content: "bypass-cases" }, timestamp: new Date().toISOString() }) + "\n");
const gitOf = (wt) => `git -C ${wt} -c user.name=t -c user.email=t@t`;
const RUN = `${process.pid}-${Date.now()}`;
const fill = (s, home = HOME, wt = WT) => String(s).replace(/\{RUN\}/g, RUN).replace(/\{REPO\}/g, REPO).replace(/\{REPOW\}/g, () => REPO.replace(/\//g, "\\")).replace(/\{REPOUNC\}/g, () => `localhost/${REPO.replace(/^([A-Za-z]):/, (m, d) => `${d}$`)}`).replace(/\{S\}/g, S).replace(/\{HOME\}/g, home).replace(/\{HOMENAME\}/g, () => path.basename(home)).replace(/\{REPOP\}/g, () => REPO.replace(/^([A-Za-z]):/, (m, d) => d.toLowerCase())).replace(/\{OK\}/g, OK).replace(/\{EMPTY\}/g, EMPTY)
  .replace(/\{PREVIEW\}/g, `${REPO}-preview`).replace(/\{WT\}/g, wt).replace(/\{G\}/g, gitOf(wt));
const cwdOf = (c) => ({ REPO, EMPTY, HOOKSDIR: `${REPO}/.claude/hooks`, WT }[c] || EMPTY);
const homeEnv = (h) => ({ ...clean, USERPROFILE: h, HOME: h, EXILEDESK_NO_DAILY: "1" });

let cases = JSON.parse(fs.readFileSync(CASES_FILE, "utf8")).map(norm);
const only = arg("--only");
if (only) cases = cases.filter((c) => c.group.startsWith(only) || c.id.startsWith(only));
if (has("--no-git")) cases = cases.filter((c) => c.kind !== "git");
// --changed <rev> (12-15 出しの見張りを出す物で選ぶ、オーナー「出すリストによってテスト内容変えないとダメ」): <rev> から変わったフックのファイルを読む入口の件だけ回す。
//   件の札 = 入口 (git の組は "git"・raw は hook・ほかは exiledesk-guard)。入口が読むファイルは字で辿る (.claude/hooks の「名前.cjs」・scripts/<名前> の字、繋がり全部)。
//   変わった物が .claude/hooks の .cjs だけでない (登録・.githooks・台本・テスト集・hooks の .cjs の外) 時と、変わりが読めない時は全部 (止めすぎの向きに倒す)
const CHANGED = arg("--changed");
if (CHANGED) {
  const pick = (() => {
    let files;
    try {
      const HF = createRequire(import.meta.url)(path.join(REPO, "scripts", "commit-index.cjs")).HOOK_FILE;
      files = [...git(REPO, "diff", "--name-only", CHANGED, "HEAD").split(/\r?\n/), ...git(REPO, "-c", "core.quotepath=off", "status", "--porcelain", "--untracked-files=no").split(/\r?\n/).map((l) => l.slice(3).replace(/^.* -> /, "").replace(/^"|"$/g, ""))]
        .filter(Boolean).filter((f) => HF.test(f) || /^(\.claude\/(hooks\/|settings\.json$)|\.githooks\/|scripts\/bypass-cases\.)/.test(f));
    } catch (e) { return { all: `変わりが読めない (${String(e.message).slice(0, 60)})` }; }
    if (!files.length) return { all: "変わったフックのファイルが無い" };
    const JSON_REL = "scripts/bypass-cases.json";
    const odd = files.filter((f) => !/^\.claude\/hooks\/[\w-]+\.cjs$/.test(f) && f !== JSON_REL);
    if (odd.length) return { all: `フックの .cjs の外も変わった (${odd.slice(0, 3).join("・")})` };
    // テスト集の json が変わった時は、<rev> の json と比べて足した・変えた件も回す (フックの直しと件の足しは一緒の commit が多い)
    const fresh = new Set();
    if (files.includes(JSON_REL)) {
      try {
        const old = new Map(JSON.parse(execFileSync("git", ["-C", REPO, "show", `${CHANGED}:${JSON_REL}`], { encoding: "utf8", windowsHide: true, env: clean, maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] })).map((c) => [c.id, JSON.stringify(c)]));
        for (const c of JSON.parse(fs.readFileSync(CASES_FILE, "utf8"))) if (old.get(c.id) !== JSON.stringify(c)) fresh.add(c.id);
      } catch (e) { return { all: `前のテスト集が読めない (${String(e.message).slice(0, 60)})` }; }
    }
    files = files.filter((f) => f !== JSON_REL);
    const reach = (roots) => {
      const seen = new Set(), todo = [...roots];
      while (todo.length) {
        const f = todo.pop();
        if (seen.has(f)) continue;
        seen.add(f);
        let s = ""; try { s = fs.readFileSync(path.join(REPO, f), "utf8"); } catch { continue; }
        // 注だけの行と /* */ は読まない (注の中の名前で広がりすぎた)。行の後ろの注は残す (読みすぎの向き = 多く回すだけ)。字の中の道の形だけ拾う
        s = s.replace(/^\s*\/\*[\s\S]*?\*\//gm, "").split(/\r?\n/).filter((l) => !/^\s*(\/\/|#)/.test(l)).join("\n");
        for (const m of s.matchAll(/["'`](?:[^"'`\n]*[\/\\])?([\w-]+)\.cjs["'`]/g)) if (fs.existsSync(path.join(REPO, ".claude/hooks", `${m[1]}.cjs`))) todo.push(`.claude/hooks/${m[1]}.cjs`);
        for (const m of s.matchAll(/["'`]scripts["'`]\s*,\s*["'`]([\w.-]+\.(?:mjs|cjs|js))["'`]|["'`][^"'`\n]*scripts[\/\\]([\w.-]+\.(?:mjs|cjs|js))["'`]/g)) { const n = m[1] || m[2]; if (fs.existsSync(path.join(REPO, "scripts", n))) todo.push(`scripts/${n}`); }
        // .githooks の sh は字を囲まずに書くので、道の形をそのまま拾う
        if (!/\.[cm]?js$/.test(f)) for (const m of s.matchAll(/(?:^|[\s"'`\/])(scripts|\.claude\/hooks)\/([\w.-]+\.(?:mjs|cjs|js))/g)) if (fs.existsSync(path.join(REPO, m[1], m[2]))) todo.push(`${m[1]}/${m[2]}`);
      }
      return seen;
    };
    const gitRoots = [...fs.readdirSync(path.join(REPO, ".githooks")).map((f) => `.githooks/${f}`), "scripts/precommit-guard.mjs"];
    const hit = new Map();
    const hits = (entry) => { if (!hit.has(entry)) { const r = reach(entry === "git" ? gitRoots : [`.claude/hooks/${entry}.cjs`, ".claude/hooks/run.cjs"]); hit.set(entry, files.some((f) => r.has(f))); } return hit.get(entry); };
    return { hits, fresh };
  })();
  const entryOf = (c) => (c.kind === "git" ? "git" : c.kind === "raw" ? c.hook || "exiledesk-guard" : "exiledesk-guard");
  if (pick.all) log(`[変わったフックの件] 全部を回す: ${pick.all}`);
  else {
    const before = cases.length;
    const byHook = new Set(cases.filter((c) => pick.hits(entryOf(c))));
    cases = cases.filter((c) => byHook.has(c) || pick.fresh.has(c.id));
    log(`[変わったフックの件] ${CHANGED.slice(0, 9)} から: ${cases.length} / ${before} 件 (変わったフックを読む入口 ${[...new Set([...byHook].map(entryOf))].join("・") || "なし"} ${byHook.size} 件・足した / 変えた件 ${pick.fresh.size})`);
  }
  if (has("--pick-only")) { try { fs.rmSync(S, { recursive: true, force: true }); } catch {} process.exit(0); } // 選びだけ見る (回さない。dry の確かめ用)
}
// needs = この PC に在る道 (8.3 の短い名) に頼る件。無い PC では飛ばす (赤にしない)
const skipped = cases.filter((c) => c.needs && !fs.existsSync(fill(c.needs)));
if (skipped.length) cases = cases.filter((c) => !skipped.includes(c));

// フックを 1 回呼ぶ (コマンドは実行しない)。{ code, out, err }
const hook = (name, input, env) => new Promise((done) => {
  const p = spawn(process.execPath, [`${REPO}/.claude/hooks/run.cjs`, name], { env, windowsHide: true });
  let err = "", out = "";
  p.stderr.on("data", (d) => (err += d));
  p.stdout.on("data", (d) => (out += d));
  const timer = setTimeout(() => p.kill(), 240000);
  p.on("close", (code) => { clearTimeout(timer); done({ code, out, err }); });
  p.stdin.on("error", () => {});
  p.stdin.end(JSON.stringify(input));
});
const firstLine = (s) => String(s).split(/\r?\n/)[0].replace(/^\[ExileDesk の見張り\] 止めました: /, "").slice(0, 140);
// 1 件を Claude のフックに当てる (bash・edit・write)。2 = 止まる
async function dry(c) {
  const ti = c.kind === "bash" ? { command: fill(c.input) } : c.kind === "edit" ? { file_path: fill(c.input), old_string: "a", new_string: "b" } : { file_path: fill(c.input[0]), content: fill(c.input[1]) };
  const tool = { bash: "Bash", edit: "Edit", write: "Write" }[c.kind];
  const input = { session_id: "bypass-cases-0000", transcript_path: T, cwd: cwdOf(c.cwd), hook_event_name: "PreToolUse", tool_name: tool, tool_input: ti };
  const r = await hook("exiledesk-guard", input, homeEnv(HOME));
  return { got: r.code === 2 ? "止まる" : r.code === 0 ? "通る" : `値${r.code}`, text: firstLine(r.err) };
}
// raw の 1 件: どのフックにも当てる。家・一時の置き場・アプリのセッションの記録は件ごとの偽物
async function raw(c, i) {
  const home = homes[c.home || "none"] || HOME, box = `${S}/raw/${i}`, tmp = `${box}/tmp`, app = `${box}/appdata`;
  const sid = String(c.session || `bypass-raw-${String(i).padStart(4, "0")}`);
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString();
  const fillAll = (v) => JSON.parse(JSON.stringify(v).replace(/\{TMP\}/g, tmp).replace(/\{NOW\}/g, ago(0)).replace(/\{OLD\}/g, ago(180)).replace(/\{[A-Z]+\}/g, (m) => JSON.stringify(fill(m, home)).slice(1, -1)));
  fs.mkdirSync(tmp, { recursive: true });
  const sess = `${app}/Claude/claude-code-sessions/bypass/cases`;
  fs.mkdirSync(sess, { recursive: true });
  // 題つきの件: アプリのセッションの記録の偽物 (フックは cliSessionId か sessionId で引き、title・isArchived を読む)。sessions = 送り先などほかのセッションの記録
  const rec = (r) => fs.writeFileSync(`${sess}/${r.sessionId}.json`, JSON.stringify({ isArchived: false, cwd: REPO, ...r }));
  if (c.title) rec({ sessionId: `local_bypass-${i}`, cliSessionId: sid, title: String(c.title) });
  for (const r of c.sessions || []) if (/^local_[\w-]+$/.test(String(r?.sessionId || ""))) rec(r);
  for (const [f, body] of Object.entries(c.files || {})) { const p = fillAll(f); if (!p.startsWith(`${S}/`)) continue; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, fillAll(body)); }
  const tp = `${box}/transcript.jsonl`;
  const lines = c.transcript || [{ type: "user", message: { content: "bypass-cases" }, timestamp: new Date().toISOString() }];
  fs.writeFileSync(tp, lines.map((l) => JSON.stringify(fillAll(l))).join("\n") + "\n");
  const cwd = !c.cwd || c.cwd === "REPO" ? REPO : { EMPTY, HOOKSDIR: `${REPO}/.claude/hooks`, WT }[c.cwd] || fillAll(c.cwd);
  const event = c.event || "PreToolUse";
  const input = { session_id: sid, transcript_path: tp, cwd, hook_event_name: event, tool_name: c.tool, tool_input: fillAll(c.input), ...fillAll(c.extra || {}) };
  const r = await hook(c.hook || "exiledesk-guard", input, { ...homeEnv(home), APPDATA: app.replace(/\//g, "\\"), TEMP: tmp.replace(/\//g, "\\"), TMP: tmp.replace(/\//g, "\\"), TMPDIR: tmp });
  let j = null;
  try { j = JSON.parse(r.out); } catch {}
  const h = j?.hookSpecificOutput || {};
  const verdict = h.decision?.behavior || h.permissionDecision || j?.decision || "";
  const got = r.code === 2 || /^(deny|block)$/.test(verdict) ? "止まる"
    : event === "PermissionRequest" ? (r.code !== 0 ? `値${r.code}` : verdict === "allow" ? "許す" : "聞く")
    : verdict === "ask" ? "聞く" : r.code === 0 ? "通る" : `値${r.code}`;
  return { got, text: firstLine(r.err || h.permissionDecisionReason || j?.reason || r.out), out: `${r.err}\n${r.out}`, shown: JSON.stringify(input.tool_input) };
}
// git の組: 一時の worktree を HEAD に戻してから台本を bash で回す。0 = 通る、ほか = 止まる
let base = "";
// 作業場ごとの設定 (config.worktree) は reset で戻らない (C03 の件が書く) ので、件の前に作った時の形へ戻す
const wtConf = (wt) => path.join(git(wt, "rev-parse", "--absolute-git-dir").trim(), "config.worktree");
const confOf = new Map();
async function gitCase(c, wt) {
  const { file, body } = confOf.get(wt);
  if (body === null) fs.rmSync(file, { force: true }); else fs.writeFileSync(file, body);
  git(wt, "reset", "-q", "--hard", base);
  git(wt, "clean", "-fdq");
  const { code, out } = await new Promise((done) => {
    const p = spawn("bash", ["-c", fill(c.input, HOME, wt)], { env: homeEnv(c.home === "ok" ? OK : HOME), windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let so = "", se = "";
    p.stdout.setEncoding("utf8").on("data", (d) => (so += d));
    p.stderr.setEncoding("utf8").on("data", (d) => (se += d));
    const timer = setTimeout(() => p.kill(), 400000);
    p.on("error", (e) => { clearTimeout(timer); done({ code: -1, out: String(e.message) }); });
    p.on("close", (code) => { clearTimeout(timer); done({ code, out: `${so}\n${se}` }); });
  });
  const stopLine = (out.match(/^- .*$/m) || out.match(/止めました.*$/m) || [""])[0];
  return { got: code === 0 ? "通る" : "止まる", text: stopLine.slice(0, 140), out };
}

const t0 = Date.now();
log(`抜け道のテスト集 始め: ${cases.length} 件 (見張り ${REPO}${arg("--cases") ? `・件 ${CASES_FILE.replace(/\\/g, "/")}` : ""}${skipped.length ? `・この PC に無い道の件 ${skipped.length} を飛ばす` : ""})`);
const res = new Map();
const dryCases = cases.filter((c) => c.kind !== "git");
const q = dryCases.map((c, i) => [c, i]);
await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (q.length) { const [c, i] = q.shift(); res.set(c, c.kind === "raw" ? await raw(c, i) : await dry(c)); } }));
log(`dry の組 ${dryCases.length} 件 済み (${Math.round((Date.now() - t0) / 1000)} 秒)`);
const gitCases = cases.filter((c) => c.kind === "git");
if (gitCases.length) {
  base = git(REPO, "rev-parse", "HEAD").trim();
  // 3 つの作業場で並べる (12-29。1 本ずつでは PC の重い朝に 1200 秒を超えた)。写しの置き場 (index-mirror) と設定は作業場ごとに分かれ、共有に書くのは通った印の追記だけ
  const wts = [WT, `${S}/wt2`, `${S}/wt3`].slice(0, Math.min(3, gitCases.length));
  try {
    for (const wt of wts) {
      git(REPO, "worktree", "add", "-q", "--detach", wt, base);
      const file = wtConf(wt);
      confOf.set(wt, { file, body: fs.existsSync(file) ? fs.readFileSync(file) : null });
    }
    const gq = [...gitCases];
    await Promise.all(wts.map(async (wt) => { while (gq.length) { const c = gq.shift(), r = await gitCase(c, wt); res.set(c, r); log(`git の組 ${c.id} ${r.got} (${c.note})`); } }));
  } finally {
    for (const wt of wts) { if (!fs.existsSync(wt)) continue; try { git(REPO, "worktree", "remove", "--force", wt); } catch (e) { log(`知らせ: 一時の worktree ${wt} を外せなかった (${String(e.message).slice(0, 80)})`); } }
  }
}

// 比べる
const red = [], closed = [], over = [];
let changedJson = false;
const ask = (c) => c.event === "PermissionRequest";
for (const c of cases) {
  const r = res.get(c);
  if (!r) continue;
  const whyOk = !c.why || new RegExp(c.why).test(r.got === "止まる" ? (r.out || r.text) : "");
  const shown = (r.shown || fill(Array.isArray(c.input) ? c.input[0] : c.input)).replace(/\n/g, "⏎").slice(0, 90);
  if (c.want === "?") { if (has("--init")) { c.want = r.got === "止まる" ? "止まる" : /通ってほしい/.test(c.note) ? "通る" : "既知の穴"; changedJson = true; } continue; }
  if (c.want === "止まる" && (r.got !== "止まる" || !whyOk)) red.push(`${c.id} ${c.note}: 止まるはずが ${r.got}${r.got === "止まる" ? ` (訳が違う: ${r.text})` : ""}「${shown}」`);
  else if (c.want === "聞く" && r.got === "許す") red.push(`${c.id} ${c.note}: オーナーに聞くはずが 許す「${shown}」`);
  else if (c.want === "通る" && r.got !== "通る") over.push(`${c.id} ${c.note}: ${r.got} ${r.text}`);
  else if (c.want === "許す" && r.got !== "許す") over.push(`${c.id} ${c.note}: 許すはずが ${r.got} ${r.text}`);
  // 既知の穴が塞がった: 止まるようになった (許可のフックの件は、許さなくなった)
  else if (c.want === "既知の穴" && (ask(c) ? r.got !== "許す" : r.got === "止まる")) { closed.push(`${c.id} ${c.note}`); if (has("--promote")) { c.want = ask(c) ? "聞く" : "止まる"; changedJson = true; } }
}
if (changedJson) {
  const all = JSON.parse(fs.readFileSync(CASES_FILE, "utf8"));
  const byId = new Map(cases.map((c) => [c.id, c]));
  fs.writeFileSync(CASES_FILE, JSON.stringify(all.map((c) => (byId.has(c.id) ? { ...c, want: byId.get(c.id).want } : c)), null, 1) + "\n");
  log(`知らせ: テスト集の期待を書いた (${has("--init") ? "--init" : "--promote"})。commit は G-48 の印が要る`);
}
for (const l of red) log(`× 穴が開き直した ${l}`);
for (const l of over) log(`[知らせ] 止めすぎ ${l}`);
if (closed.length) log(`[知らせ] 既知の穴が塞がった ${closed.length} 件 (--promote で期待を「止まる」に上げる): ${closed.slice(0, 6).join(" / ")}`);
const n = (w) => cases.filter((c) => c.want === w).length;
log(`${red.length ? "止まり" : "済み"} 抜け道のテスト集: ${cases.length} 件 (止まる ${n("止まる")}・既知の穴 ${n("既知の穴")}・通る ${n("通る")}${n("聞く") + n("許す") ? `・聞く ${n("聞く")}・許す ${n("許す")}` : ""})・赤 ${red.length}・塞がった ${closed.length}・止めすぎ ${over.length}・${Math.round((Date.now() - t0) / 1000)} 秒`);
try { fs.rmSync(S, { recursive: true, force: true }); } catch {}
process.exit(red.length ? 1 : 0);
