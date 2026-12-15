// org-guard.cjs — 組織の癖の見張りの部品 (exiledesk-guard.cjs・tree-checks-guard.cjs・rewrite.cjs・owner-send.cjs・own-write.cjs から呼ぶ)。
// 題の読み (G-41・60・66・68 の元)・コマンドの区切り・G-60 サーバー・G-45 ② 裏の回し・⑤ Monitor の形・G-52 空振りの監視・G-54 ③ 役と model・札の id
const fs = require("fs");
const os = require("os");
const path = require("path");
const cr = require(path.join(__dirname, "cmd-read.cjs")); // 行の継ぎ・注・heredoc・git の文の読みは土台 1 つ (ここで別に畳まない)

// ── 題 (1215-B-2・1215-B-3): 題は毎回紙から読む。覚えるのは紙の場所だけ (habits の ownSession と同じ読み) ──
const sessDir = () => path.resolve(process.env.APPDATA || "", "Claude", "claude-code-sessions");
const PLACE = path.join(os.tmpdir(), "exiledesk-session-titles.json");
const memo = new Map();
const readPaper = (p, id) => { try { const j = JSON.parse(fs.readFileSync(p, "utf8")); return j.cliSessionId === id ? { title: String(j.title || ""), local: String(j.sessionId || "") } : null; } catch { return null; } };
// 紙を探す: 頭の 512 字に cliSessionId がある (全部読むと 400MB を超える)。紙の形が変わって頭に無い時だけ丸ごと読む
function findPaper(dir, id) {
  const needle = `"cliSessionId":"${id}"`, buf = Buffer.alloc(512), all = [];
  let heads = 0, hit = "";
  const walk = (d, depth) => {
    let ents = [];
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (hit) return;
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 2) walk(p, depth + 1);
      else if (e.isFile() && e.name.startsWith("local_") && e.name.endsWith(".json")) {
        all.push(p);
        try { const fd = fs.openSync(p, "r"); const n = fs.readSync(fd, buf, 0, 512, 0); fs.closeSync(fd); const h = buf.toString("utf8", 0, n).replace(/\s+/g, ""); if (h.includes('"cliSessionId"')) heads++; if (h.includes(needle)) hit = p; } catch {}
      }
    }
  };
  walk(dir, 0);
  if (hit || heads) return hit;
  for (const p of all) { try { if (fs.readFileSync(p, "utf8").includes(id) && readPaper(p, id)) return p; } catch {} }
  return "";
}
/** セッションの題と local_ の id。引けなければ空。覚えの値は「紙の置き場の中の local_*.json で、中の cliSessionId が合う」時だけ使う (書き換えても題は偽れない) */
function sessionInfo(id) {
  id = String(id || "");
  if (!id) return { title: "", local: "" };
  if (memo.has(id)) return memo.get(id);
  const dir = sessDir(), key = "P" + id;
  let seen = {};
  try { seen = JSON.parse(fs.readFileSync(PLACE, "utf8")) || {}; } catch {}
  const inDir = (p) => typeof p === "string" && path.resolve(p).toLowerCase().startsWith(dir.toLowerCase() + path.sep) && /^local_[^\\/]*\.json$/.test(path.basename(p));
  let info = inDir(seen[key]) ? readPaper(seen[key], id) : null;
  if (!info) {
    const found = findPaper(dir, id);
    info = found ? readPaper(found, id) : null;
    if (info) {
      // 場所の覚えだけ残す (題を覚えていた古い行は捨てる)
      const keep = Object.entries(seen).filter(([k, v]) => /^P/.test(k) && typeof v === "string").slice(-400);
      try { fs.writeFileSync(PLACE, JSON.stringify({ ...Object.fromEntries(keep), [key]: found })); } catch {}
    }
  }
  info = info || { title: "", local: "" };
  memo.set(id, info);
  return info;
}

// ── コマンドの字をそろえる ──
const MSG = /(?:-m|--message)(?:\s+|=)("(?:[^"\\]|\\.)*"|'[^']*')/g;
/** 土台の bare でそろえ (行の継ぎを畳む・注を落とす・heredoc の中身と git の文を除く。heredoc の行の残り = | や && の後ろは残る)、git でない -m の文も除く。ps = PowerShell の読み */
const bare = (cmd, ps) => cr.bare(String(cmd), !!ps)
  // python -m "<モジュール>" は文ではない (残す)
  .replace(MSG, (all, q, at, s) => (/\b(?:py|python[\d.]*)(?:\.exe)?(?:\s+-[\w.]+)*\s*$/i.test(s.slice(0, at)) ? all : '-m ""'));
/** 引用の外で区切る。返り [{ text, sep }] (sep = 後ろの区切り ; && || | & 改行)。注釈 (# …) は読まない */
function segs(cmd) {
  const s = String(cmd), out = [];
  let cur = "", q = "";
  const push = (sep) => { if (cur.trim()) out.push({ text: cur, sep }); cur = ""; };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === "\\" && q === '"' && i + 1 < s.length) cur += ch + s[++i]; else { if (ch === q) q = ""; cur += ch; } continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; }
    else if (ch === "#" && (i === 0 || /[\s;&|(]/.test(s[i - 1]))) { while (i + 1 < s.length && s[i + 1] !== "\n") i++; }
    else if (ch === "\n" || ch === ";") push(ch);
    else if (ch === "&") {
      if (s[i + 1] === "&") { push("&&"); i++; }
      else if (s[i + 1] === ">" || s[i - 1] === ">" || s[i - 1] === "<") cur += ch;
      else push("&");
    } else if (ch === "|") { if (s[i + 1] === "|") { push("||"); i++; } else { if (s[i + 1] === "&") i++; push("|"); } }
    else cur += ch;
  }
  push("");
  return out;
}
/** 語に分ける (引用は外す) */
const words = (s) => (String(s).match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || []).map((w) => w.replace(/["']/g, ""));
// 読むだけの区切り (探す・並べる・止める)。$( )・` `・<( ) があれば読むだけと見ない
const RO_HEAD = /^\s*(?:grep|egrep|fgrep|rg|findstr|Select-String|sls|tasklist|ps|Get-Process|gps|pgrep|wc|ls|dir|cat|head|tail|less|type|Get-Content|gc|which|where(?:\.exe)?|netstat|taskkill(?:\.exe)?|Stop-Process|kill|pkill|sort|uniq|cut|jq|echo|printf|Write-Output|Write-Host|Where-Object|Select-Object|Measure-Object|Sort-Object|Format-Table|Format-List|git\s+(?:-C\s+\S+\s+|--no-pager\s+)*(?:show|log|grep|diff|blame|status|ls-files))(?=\s|$)/i;
const SUBST = /\$\(|`|<\(/;
const readOnly = (t) => RO_HEAD.test(t) && !SUBST.test(t);

// ── G-60 サーバーを立てる形 (1215-B-7・1215-B-8・1215-A2-19・1215-A2-22) ──
const INFO = /^(?:--version|-v|-V|--help|-h)$/;
const PM_VAL = /^(?:-C|--dir|--filter|-F|--prefix|--cwd|--workspace|--loglevel|--reporter)$/;
const SCRIPT = /^(?:dev(?::\S+)?|preview(?::\S+)?|serve|start)$/;
// 台本を回さない pnpm / npm の口 (pnpm why vite など)
const PM_QUIET = /^\s*(?:pnpm|npm|yarn|bun)(?:\.cmd)?\s+(?:-\S+\s+)*(?:why|add|install|i|remove|rm|uninstall|update|up|list|ls|outdated|info|view|show|audit|dedupe|prune|store|config|search|pkg)(?=\s|$)/i;
function binServer(toks) {
  const b = String(toks[0] || "").replace(/^.*[\\/]/, "").replace(/\.(?:cmd|exe|ps1|m?js)$/i, "").toLowerCase();
  const rest = toks.slice(1);
  if (rest.some((t) => INFO.test(t))) return false;
  const sub = rest.filter((t) => !t.startsWith("-"));
  if (b === "vite") return !sub.includes("build") && !sub.includes("optimize");
  if (b === "wrangler") return sub[0] === "dev" || (sub[0] === "pages" && sub[1] === "dev");
  return /^(?:serve|http-server|live-server)$/.test(b);
}
// 後ろの言葉を引数としてしか読まない頭 (gh の題・git の枝の名前・写す先の名前に vite・serve の字があるだけ)。$( )・` `・! (git / gh の別名で殻を呼ぶ形) があれば数えない
const ARG_ONLY = /^\s*(?:gh|git|curl|wget|mkdir|rm|rmdir|del|cp|mv|touch|diff|cmp|file|stat|Test-Path|Get-ChildItem|gci|Get-Command|gcm|Remove-Item|Copy-Item|Move-Item)(?:\.exe)?(?=\s|$)/i;
/** 1 つの区切りがサーバーを立てるか */
function serverSeg(t) {
  if (readOnly(t) || ((PM_QUIET.test(t) || (ARG_ONLY.test(t) && !t.includes("!"))) && !SUBST.test(t))) return false;
  // pnpm / npm / yarn / bun の台本 (口の値 -C <場所>・--dir <場所>・--filter <名前> を飛ばして台本の名前を読む) と npx / pnpm exec の道具
  for (const m of t.matchAll(/(?:^|[\s"'`;!(=\/\\])(pnpm|npm|yarn|bun|npx|bunx)(?:\.cmd|\.exe|\.ps1)?["']?(?=\s)/gi)) {
    const toks = words(t.slice(m.index + m[0].length));
    let i = 0;
    const flags = () => { while (i < toks.length && toks[i].startsWith("-")) i += PM_VAL.test(toks[i]) ? 2 : 1; };
    flags();
    const runner = /^(?:npx|bunx)$/i.test(m[1]);
    if (!runner && /^(?:run|run-script)$/.test(toks[i] || "")) { i++; flags(); if (SCRIPT.test(toks[i] || "")) return true; continue; }
    if (!runner && /^(?:exec|dlx|x)$/.test(toks[i] || "")) { i++; flags(); }
    else if (!runner && SCRIPT.test(toks[i] || "")) return true;
    if (binServer(toks.slice(i))) return true;
  }
  // 道具を直に (vite・serve・http-server・live-server・wrangler dev、node …/vite/bin/vite.js も)
  for (const m of t.matchAll(/(?:^|[\s"'`;!&|(=])((?:[^\s"'`]*[\\/]\.?bin[\\/])?(?:vite|serve|http-server|live-server|wrangler)(?:\.cmd|\.exe|\.ps1|\.m?js)?)(?=["'`\s]|$)/gi))
    if (binServer(words(t.slice(m.index + m[0].length - m[1].length)))) return true;
  if (/\b(?:py|python[\d.]*)(?:\.exe)?(?:\s+-[\w.]+)*\s+-m\s+["']?http\.server\b/i.test(t)) return true;
  // 台本を node で直に (pnpm preview:prod・dev:daily-api の中身)
  if (/\bnode(?:\.exe)?\b[^\n]*?(?:preview-prod|dev-daily-api|dev-post-servers)\.mjs\b(?![^\n]*\s--(?:reset|help)\b)/i.test(t)) return true;
  return false;
}
const isServer = (cmd, ps) => segs(bare(cmd, ps)).some((s) => serverSeg(s.text));

// ── G-45 ② 裏の回し (1215-B-9) ──
const LONG_RUN = /\b(vitest|playwright)\b|\b(pnpm|npm)(\s+-\S+)*\s+(run\s+)?test\b|tree-checks|check-all|audit-run|pre-deploy-guard|visual-guard|recipe-guards|tree-open-speed|tree-drift-guard|bypass-cases|held-odds-all|sweep|crawl|bisect|sim-watch/;
const BG_HEAD = /^\s*[({]?\s*(?:nohup|setsid|Start-Process|Start-Job|start\s+\/b)(?=\s)/i;
/** 返り "block" (長く回る台本を記録なしで裏へ)・"note" (ほかの裏の回し)・"" 。flag = run_in_background。旗が無くても `… &`・nohup・Start-Process は裏の回し */
function bgRun(cmd, flag, ps) {
  const list = segs(bare(cmd, ps));
  // 回しの記録は注釈の外・読むだけでない区切りに書いてある時だけ数える。
  //   1215-R4-3: 向け先 (> ・>>) が -run.log の区切りは、読むだけの道具 (echo "済み exit=$?" >> progress/x-run.log・printf) でも記録に数える (字の中の > は向け先でない)
  const toRunLog = (t) => cr.scan(t, ps).some((it) => it.seg && it.seg.parts.some((p) => p.w && p.w.redir && /^>/.test(p.w.redir) && /-run\.log$/i.test(p.w.t)));
  if (list.some((s) => /-run\.log/.test(s.text) && (!readOnly(s.text) || toRunLog(s.text)))) return "";
  // パイプでつないだ区切りは 1 つの組
  const groups = [];
  let cur = [];
  for (const s of list) { cur.push(s.text); if (s.sep !== "|") { groups.push({ text: cur.join(" | "), sep: s.sep }); cur = []; } }
  // ( a; b ) & は、かっこの中の区切りを全部裏の回しと数える
  const paren = groups.some((g) => g.sep === "&" && /[)}]\s*$/.test(g.text));
  const bg = flag || paren ? groups : groups.filter((g) => g.sep === "&" || BG_HEAD.test(g.text));
  if (!bg.length) return "";
  if (bg.some((g) => LONG_RUN.test(g.text) && !readOnly(g.text))) return "block";
  if (!flag || groups.some((g) => serverSeg(g.text))) return "";
  return "note";
}

// ── Monitor (1215-B-10): 回しの記録を見る形・G-52 空振りの監視 ──
// 回しの記録を指す字 (名前そのものか、glob で当たる形 = -run* ・ *.log ・ .lo? など)
const runLogish = (mc) => /-run\.log/i.test(mc) || (String(mc).match(/[^\s"'|;&<>]*[*?\[][^\s"'|;&<>]*/g) || []).some((t) => /-run|\.lo?g?[*?\]]*$|\.l[*?]/i.test(t));
/** 回しの記録の Monitor の通す形 = (cd <場所> &&) node <…>watch-run-log.mjs <記録> [--stall 秒] [--grep "…"] [--from-start] [2>&1] だけ。注釈・パイプ・ほかの読み手は付けない */
function monitorOk(mc) {
  const list = segs(cr.tidy(String(mc)));
  const rest = list.length === 2 && /^\s*cd\s+(?:"[^"]*"|'[^']*'|\S+)\s*$/.test(list[0].text) && /^(?:&&|;)$/.test(list[0].sep) ? list.slice(1) : list;
  // 語の中は 1 字ずつ (読み方は 1 通り。前の [^\s<>]+ は引用の語を 2 通りに読めて、語を並べると倍々に遅くなった = 1215-R1-4)。尻の 2>&1 (エラーも同じ出口へ) は付けてよい (1215-R2-9)
  return rest.length === 1 && !SUBST.test(rest[0].text) && /^\s*node(?:\.exe)?\s+["']?[^\s"']*watch-run-log\.mjs["']?(?:\s+(?:"[^"]*"|'[^']*'|[^\s<>"'])+)+(?:\s+2>&1)?\s*$/.test(rest[0].text);
}
// 会話の記録の末 (400KB) を行に
function tailRows(file, max = 400000) {
  try {
    const size = fs.statSync(file).size, n = Math.min(size, max), buf = Buffer.alloc(n);
    const fd = fs.openSync(file, "r"); fs.readSync(fd, buf, 0, n, size - n); fs.closeSync(fd);
    return buf.toString("utf8").split("\n").map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  } catch { return []; }
}
const rowText = (j) => { const c = j.message && j.message.content; return typeof c === "string" ? c : Array.isArray(c) ? c.filter((x) => x && x.type === "text").map((x) => x.text).join("\n") : ""; };
/** G-52: 一番新しい Monitor の期限切れが「新しい行 0」で、その後に係との送り合い・係を立てる事が無い。字が在るだけでは数えない (知らせの行・道具の呼び・ほかのセッションからの行で見る) */
function monitorStale(file) {
  const rows = tailRows(String(file || ""));
  let at = -1, empty = false;
  rows.forEach((j, i) => {
    if (j.type !== "user") return;
    const m = rowText(j).match(/Monitor expired after[^\]]*?with (no|\d+) events? delivered/);
    if (m) { at = i; empty = m[1] === "no"; }
  });
  if (at < 0 || !empty) return false;
  return !rows.slice(at + 1).some((j) => {
    if (j.type === "user") return (j.origin && j.origin.kind === "peer") || j.turnOrigin === "peer" || /^\s*(?:Another Claude session sent a message:\s*)?<cross-session-message from=/.test(rowText(j));
    if (j.type === "queue-operation") return /^\s*<cross-session-message from=/.test(String(j.content || ""));
    const c = j.type === "assistant" && j.message && j.message.content;
    return Array.isArray(c) && c.some((x) => x && x.type === "tool_use" && /^(SendMessage|mcp__ccd_session_mgmt__send_message|mcp__ccd_session__start_session)$/.test(String(x.name || "")));
  });
}

// ── 係を立てる (1215-B-14): 役と model (G-54 ③)・札の id ──
const STEP_ROLE = /最終チェック長|サーバー係|片付け係|調べ物|調べ係|猿|撮影|要望の返事|返事係/;
/** 役は題の中で先に出る名前で決める (「サーバー係 (ブラックの下)」は手順だけの役)。題に無ければ頼みの文の頭 (「あなたは…」) */
function roleOf(title, head) {
  const s = String(title).match(STEP_ROLE), t = String(title).match(/部長|ブラック/);
  if (t && (!s || t.index < s.index)) return { thinking: true, role: "" };
  return { thinking: false, role: (s || (/あなたは/.test(head) && String(head).match(STEP_ROLE)) || [])[0] || "" };
}
const MODEL_OK = /^(?:claude-)?(?:opus|sonnet|haiku|fable)(?:-\d[\w.-]*)?$/i;
/** 札の id (proposal_id) が、このセッションが出した札 (start_session の offer / own_initiative) の戻りにあるか */
function proposalOk(id, file) {
  id = String(id || "");
  if (!/^[\w-]{6,}$/.test(id)) return false;
  let raw = "";
  try { raw = fs.readFileSync(String(file || ""), "utf8"); } catch { return false; }
  const cards = new Set();
  for (const l of raw.split("\n")) {
    if (!l.includes("start_session") && !l.includes(id)) continue;
    let j; try { j = JSON.parse(l); } catch { continue; }
    const c = j.message && j.message.content;
    if (!Array.isArray(c)) continue;
    for (const x of c) {
      if (j.type === "assistant" && x.type === "tool_use" && x.name === "mcp__ccd_session__start_session" && x.input && /^(offer|own_initiative)$/.test(String(x.input.initiation || ""))) cards.add(x.id);
      if (j.type === "user" && x.type === "tool_result" && cards.has(x.tool_use_id) && JSON.stringify(x.content || "").includes(id)) return true;
    }
  }
  return false;
}
/** start_session の止める訳 (通すなら "")。model の見張りを飛ばすのは、札から始める・オーナーに聞く札・fork・クラウドだけ */
function startWhy(ti, file) {
  if (ti.proposal_id) return proposalOk(ti.proposal_id, file) ? "" : `proposal_id (${String(ti.proposal_id).slice(0, 40)}) は、このセッションが出した札 (start_session の offer / own_initiative) の戻りに無い。札の id は道具の戻りの task_id をそのまま使う (G-54 ③・G-68)`;
  if (ti.initiation === "offer" || ti.context === "fork" || ti.target === "cloud") return "";
  const m = String(ti.model || "");
  if (!m) return "係を立てる時は model を書く (G-54 ③)。考えの要る役 (ブラック・その控え・部長) は claude-opus-5-5、手順だけの役 (最終チェック長・サーバー係・片付け係・調べ物・猿・撮影・要望の返事) は claude-sonnet-5-5";
  if (!MODEL_OK.test(m)) return `model「${m.slice(0, 40)}」は名前の形でない (G-54 ③)。考えの要る役は claude-opus-5-5、手順だけの役は claude-sonnet-5-5`;
  const r = roleOf(String(ti.title || ""), String(ti.prompt || "").slice(0, 300));
  if (!r.thinking && r.role && !/sonnet/i.test(m)) return `「${r.role}」は手順だけの役なので Sonnet (claude-sonnet-5-5) で立てる (G-54 ③)。考えの要る役 (ブラック・その控え・部長) だけ claude-opus-5-5`;
  return "";
}

module.exports = { sessionInfo, bare, segs, words, readOnly, SUBST, serverSeg, isServer, bgRun, LONG_RUN, runLogish, monitorOk, monitorStale, tailRows, rowText, roleOf, STEP_ROLE, proposalOk, startWhy };
