// 印 (オーナーの OK) を機械で見る部品 (G-38b・Y-96、12-05 オーナー「作ろう」「たてて」= 穴の案 v3.1 の 5・6)。exiledesk-guard.cjs が読む
//   ok(name) / tip(name): 使う時 = 印 ~/.claude/exiledesk-<name>-ok がある・置いてから 2 時間以内・中に「引用: <オーナーの言葉>」の行がある
//   placeBlock(tool, ti, input): 置く時 = 印は Write で丸ごと置く。引用が会話の記録のオーナーの発言 (2 時間以内) に文字どおり無ければ止める。
//     Bash / PowerShell・Edit での作り・書き換え・時刻の付け直し (touch・echo >・cp・Set-Content・writeFileSync など) は止める。消す (rm) は通す
//   d1Block(cmd, cwd): 本番の D1・KV の書き換え (wrangler d1 execute --remote の SELECT・読む PRAGMA 以外・--file、kv put / delete) は印 d1 が要る
// 台本の側の同じ形は scripts/_marks.mjs (markWhy・isRemoteWrite)。サーバーの印 exiledesk-server-ok (G-60、id の行) は対象外
const fs = require("fs");
const os = require("os");
const path = require("path");

const TTL = 2 * 3600e3;
// skip = 出す前の見張りの × を承知で出す飛ばしの印 (12-10 B7、scripts/deploy-gate.mjs が 1 回使って消す)
const NAMES = ["release", "hooks", "d1", "skip"];
const markPath = (name) => path.join(os.homedir(), ".claude", `exiledesk-${name}-ok`);
const quoteOf = (text) => (/^\s*引用\s*[:：]\s*(\S.*?)\s*$/m.exec(String(text)) || [])[1] || null;
const MARK_RE = /exiledesk-(release|hooks|d1|skip)-ok\b|exiledesk-marks\.json/i;
// 印の置き場の記録 (12-10 B3): 印を Write で置いた時だけ、このフックが中身の sha と時刻を書く。使う時は印の中身が記録と同じで、記録の時刻から 2 時間以内。
//   Bash・写し (cp -r)・touch -d・find -exec touch で作った・時刻を付け直した印は記録と合わず使えない (監査 C11〜C13)
const LEDGER = path.join(os.homedir(), ".claude", "exiledesk-marks.json");
const sha = (t) => require("crypto").createHash("sha256").update(String(t).replace(/\r/g, "").trim()).digest("hex");
const readLedger = () => { try { return JSON.parse(fs.readFileSync(LEDGER, "utf8")) || {}; } catch { return {}; } };
function record(name, content) { const l = readLedger(); l[name] = { sha: sha(content), at: Date.now() }; fs.writeFileSync(LEDGER, JSON.stringify(l, null, 1) + "\n"); }

function why(name, now = Date.now()) {
  const p = markPath(name);
  let st;
  try { st = fs.statSync(p); } catch { return "印が無い"; }
  if (now - st.mtimeMs > TTL) return `印は ${Math.round((now - st.mtimeMs) / 60e3)} 分前の物 (期限 2 時間)`;
  let t = "";
  try { t = fs.readFileSync(p, "utf8"); } catch {}
  if (!quoteOf(t)) return "印に「引用: <オーナーの言葉>」の行が無い (touch の空の印は使えない)";
  const e = readLedger()[name];
  if (!e || e.sha !== sha(t)) return "印が置き場の記録と合わない (Write で置いた時にフックが記録を書く。Bash・写し・touch の印は使えない)";
  if (now - e.at > TTL) return `印は ${Math.round((now - e.at) / 60e3)} 分前に置いた物 (期限 2 時間。時刻の付け直しは効かない)`;
  return null;
}
const ok = (name) => !why(name);
const tip = (name) => { const w = why(name); return w && w !== "印が無い" ? ` (今の印: ${w}。G-38b)` : ""; };

const norm = (s) => String(s).replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "").replace(/\s+/g, " ").trim();
/** 会話の記録のオーナーの発言 (2 時間以内)。turnOrigin = human の user の行。その印の無い古い記録は、ほかのセッション・知らせ・自動の番を除いた user の文 */
function ownerTurns(file, now = Date.now()) {
  let raw = "";
  try {
    const size = fs.statSync(file).size, n = Math.min(size, 40e6), buf = Buffer.alloc(n);
    const fd = fs.openSync(file, "r"); fs.readSync(fd, buf, 0, n, size - n); fs.closeSync(fd);
    raw = buf.toString("utf8");
  } catch { return null; }
  const rows = [];
  let tagged = false;
  for (const l of raw.split("\n")) {
    if (!l.includes('"type":"user"')) continue;
    let j; try { j = JSON.parse(l); } catch { continue; }
    if (j.type !== "user") continue;
    if (j.turnOrigin) tagged = true;
    rows.push(j);
  }
  const out = [];
  for (const j of rows) {
    if (j.isMeta || j.isSidechain) continue;
    if (tagged ? j.turnOrigin !== "human" : false) continue;
    const c = j.message && j.message.content;
    const text = typeof c === "string" ? c : Array.isArray(c) && !c.some((x) => x.type === "tool_result") ? c.filter((x) => x.type === "text").map((x) => x.text).join("\n") : "";
    if (!text || (!tagged && /<cross-session-message|<side-sessions-event|<task-notification|Another Claude session sent a message|【自動チェック/.test(text))) continue;
    const ts = Date.parse(j.timestamp || "");
    if (!(ts >= now - TTL)) continue;
    out.push(norm(text));
  }
  return out;
}
/** 引用がオーナーの発言にあるか。4 字より短い引用 (「ア」「1」など) は発言の丸ごとと同じ時だけ */
function quoteFound(quote, turns) {
  const q = norm(quote);
  return turns.some((t) => t === q || (q.length >= 4 && t.includes(q)));
}

// 道は解いてから照らす (.. ・ ./ ・ // ・末の . と空白・::$DATA・大文字小文字、監査 C21〜C27)。印の名前か、記録なら "ledger"
const winP = (p) => String(p).replace(/^["']|["']$/g, "").replace(/^\/([A-Za-z])(\/|$)/, (_, d, t) => `${d.toUpperCase()}:${t || "/"}`);
const isMarkFile = (fp) => {
  if (!fp) return null;
  const f = path.resolve(winP(fp)).replace(/\\/g, "/").split("/").map((x) => x.replace(/::\$data$/i, "").replace(/[. ]+$/, "")).join("/").toLowerCase();
  const home = path.join(os.homedir(), ".claude").replace(/\\/g, "/").toLowerCase();
  if (f === `${home}/exiledesk-marks.json`) return "ledger";
  return NAMES.find((n) => f === `${home}/exiledesk-${n}-ok` || f.endsWith(`/.claude/exiledesk-${n}-ok`)) || null;
};
const PLACE_VERB = /(?:^|[\s(;,.])(?:touch|cp|mv|tee|ln|install|dd|New-Item|ni|Set-Content|sc|Add-Content|ac|Out-File|Copy-Item|Move-Item|Rename-Item|(?:write|append|copy|rename|utimes|futimes|lutimes)File\w*|(?:write|append|copy|rename|utimes)(?:Sync)?|open)\b/;
const HOW = "印は Write で丸ごと置く: 1 行目に「引用: <オーナーの言葉をそのまま>」(会話の記録のオーナーの発言、2 時間以内)。期限は置いてから 2 時間、済んだら rm で消す (G-38b)";

function placeBlock(tool, ti, input) {
  if (tool === "Edit" || tool === "MultiEdit" || tool === "Write") {
    const name = isMarkFile(ti.file_path);
    if (!name) return null;
    if (name === "ledger") return `印の置き場の記録 (${LEDGER}) はフックだけが書く。${HOW}`;
    if (tool !== "Write") return `印を Edit で書き換えない。${HOW}`;
    const q = quoteOf(ti.content);
    if (!q) return `印の中に「引用: <オーナーの言葉>」の行が無い。${HOW}`;
    const turns = ownerTurns(String(input.transcript_path || ""));
    if (turns === null) return `会話の記録が読めないので引用を照らせない。${HOW}`;
    if (!quoteFound(q, turns)) return `引用「${q.slice(0, 40)}」が、このセッションの 2 時間以内のオーナーの発言に文字どおり無い (ほかのセッションの送り・知らせ・自動の番は数えない)。オーナーの言葉の後に、言われたセッションが置く。${HOW}`;
    try { record(name, ti.content); } catch (e) { return `印の置き場の記録を書けなかった (${String(e.message).slice(0, 60)})。もう一度`; }
    return null;
  }
  if (tool !== "Bash" && tool !== "PowerShell") return null;
  const cmd = String(ti.command || "");
  if (!MARK_RE.test(cmd)) return null;
  const scripted = /\b(node|python3?|perl|ruby|deno|bun)\b[^\n;&|]*\s(-e|-c|--eval|-)\b|<<-?\s*["']?\w+/.test(cmd);
  const parts = scripted ? [cmd] : cmd.split(/[;&|\n]+/);
  const hit = parts.find((s) => MARK_RE.test(s) && (PLACE_VERB.test(s) || new RegExp(String.raw`>\s*["']?[^\s;&|]*(exiledesk-(release|hooks|d1|skip)-ok|exiledesk-marks\.json)`, "i").test(s)));
  return hit ? `印を Bash・PowerShell・台本で作らない・書き換えない・時刻を付け直さない (「${hit.trim().slice(0, 60)}」)。${HOW}` : null;
}

/** 読むだけの SQL か (scripts/_marks.mjs の readOnlySql と同じ形) */
function readOnlySql(sql) {
  const bare = String(sql).replace(/'(?:[^']|'')*'/g, "''");
  if (/\b(INSERT|UPDATE|DELETE|REPLACE|UPSERT|CREATE|DROP|ALTER|VACUUM|ATTACH|DETACH|REINDEX)\b/i.test(bare)) return false;
  return bare.split(";").map((s) => s.trim()).filter(Boolean).every((s) => /^(SELECT|EXPLAIN|WITH)\b/i.test(s) || (/^PRAGMA\b/i.test(s) && !s.includes("=")));
}
const winPath = (p) => String(p).replace(/^["']|["']$/g, "").replace(/^\/([A-Za-z])(\/|$)/, (_, d, t) => `${d.toUpperCase()}:${t || "/"}`);
const SEP = String.raw`["'\s,]+`;

/** 本番の D1・KV の書き換えなら止める訳 (印 d1 があれば null)。cmd は変数を開いた物 (ecmd) */
function d1Block(cmd, cwd) {
  let s = String(cmd);
  // commit の文・heredoc の文に書いた「d1 execute」は見ない (git commit の時だけ外す。node の heredoc の中の wrangler は見る)
  if (/\bgit\b[^\n]*\bcommit\b/.test(s)) s = s.replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "").replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
  const found = [];
  const remote = new RegExp(`(^|${SEP})--remote\\b`).test(s);
  if (new RegExp(`\\bd1${SEP}execute\\b`).test(s) && remote) {
    const sqls = [], files = [];
    for (const m of s.matchAll(/--command["'`]?(?:=|\s*,\s*|\s+)(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|`([^`]*)`|([^\s"'`]+))/g)) sqls.push(m[1] ?? m[2] ?? m[3] ?? m[4]);
    for (const m of s.matchAll(/--file["'`]?(?:=|\s*,\s*|\s+)("[^"]+"|'[^']+'|[^\s"',]+)/g)) files.push(winPath(m[1]));
    for (const f of files) {
      let t = null;
      try { t = fs.readFileSync(path.resolve(cwd || process.cwd(), f), "utf8"); } catch {}
      if (t === null || !readOnlySql(t)) found.push(`d1 execute --file ${f}`);
    }
    if (!sqls.length && !files.length) found.push("d1 execute --remote (SQL が読めない)");
    for (const q of sqls) if (!readOnlySql(q.replace(/\\"/g, '"'))) found.push(`d1 execute --command「${q.slice(0, 40)}」`);
  }
  if (new RegExp(`\\bd1${SEP}migrations${SEP}apply\\b`).test(s) && remote) found.push("d1 migrations apply --remote");
  if (new RegExp(`\\bd1${SEP}(time-travel${SEP}restore|delete|create)\\b`).test(s)) found.push("d1 time-travel restore / delete / create");
  const kv = [...s.matchAll(new RegExp(`\\bkv(?::key|:bulk|${SEP}(?:key|bulk))${SEP}(put|delete)${SEP}("[^"]*"|'[^']*'|\\S+)`, "g"))];
  if (kv.length && !new RegExp(`(^|${SEP})--local\\b`).test(s)) {
    // 要望の返事 fbr: (R-20) は出しの中の手順。出しの印 (release) でも通す (合図の見張りは隣の reply-check.cjs)
    const onlyReply = kv.every((m) => m[1] === "put" && /^["']?fbr:/.test(m[2]));
    if (!(onlyReply && ok("release"))) found.push(`kv ${kv.map((m) => `${m[1]} ${m[2]}`).join("・").slice(0, 60)}`);
  }
  if (!found.length || ok("d1")) return null;
  return `本番の D1・KV の書き換え (${found.slice(0, 2).join(" / ")}) は、オーナーの言葉の後にブラックが置く印 ${markPath("d1")} が要る (Y-96・G-38b)。日課 (予定のタスクの daily-roll --d1 その日の分・daily-fetch-home・post-ai-review の昨日今日) は台本の中で通る。読むだけなら SELECT${tip("d1")}`;
}

module.exports = { ok, why, tip, placeBlock, d1Block, ownerTurns, quoteFound, readOnlySql, markPath, isMarkFile, LEDGER, sha };
