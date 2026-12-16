// 印 (オーナーの OK) を機械で見る部品 (G-38b・Y-96、12-05 オーナー「作ろう」「たてて」= 穴の案 v3.1 の 5・6)。exiledesk-guard.cjs が読む
//   ok(name) / tip(name): 使う時 = 印 ~/.claude/exiledesk-<name>-ok がある・置いてから 2 時間以内・中に「引用: <オーナーの言葉>」の行がある
//   placeBlock(tool, ti, input): 置く時 = 印は Write で丸ごと置く。引用が会話の記録のオーナーの発言 (2 時間以内) に文字どおり無ければ止める。
//     Bash / PowerShell・Edit での作り・書き換え・時刻の付け直し (touch・echo >・cp・Set-Content・writeFileSync など) は止める。消す (rm) は通す
//   d1Block(cmd, cwd): 本番の D1・KV の書き換え (wrangler d1 execute --remote の SELECT・読む PRAGMA 以外・--file、kv put / delete) は印 d1 が要る
// 台本の側の同じ形は scripts/_marks.mjs (markWhy・isRemoteWrite)。
// 12-16 (オーナー「他おすすめで」、監査の既知の穴 C30〜C32): 動画の印 video (G-64 ③) は release と同じ形。読みの印 exiledesk-reading-ok/<台本>.json (G-58) は
//   JSON の "引用" に同じ照らし・期限なし (readingWhy)。サーバーの印 server (G-60、id の行) は題がブラックのセッションなら引用なし、ほかは「引用:」の行が要る
const fs = require("fs");
const os = require("os");
const path = require("path");

const TTL = 2 * 3600e3;
// skip = 出す前の見張りの × を承知で出す飛ばしの印 (12-10 B7、scripts/deploy-gate.mjs が 1 回使って消す)
const NAMES = ["release", "hooks", "d1", "skip", "video"];
const markPath = (name) => path.join(os.homedir(), ".claude", `exiledesk-${name}-ok`);
const quoteOf = (text) => (/^\s*引用\s*[:：]\s*(\S.*?)\s*$/m.exec(String(text)) || [])[1] || null;
const MARK_SRC = String.raw`exiledesk-(release|hooks|d1|skip|video|server)-ok\b|exiledesk-reading-ok|exiledesk-marks\.json`;
const MARK_RE = new RegExp(MARK_SRC, "i");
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
const isMarkFile = (fp) => {
  if (!fp) return null;
  const f = require(path.join(__dirname, "cmd-read.cjs")).filePath(fp).toLowerCase(); // 長い道の頭・8.3 の短い名も実の形に (1215-R1-1・1215-R1-6)
  const home = path.join(os.homedir(), ".claude").replace(/\\/g, "/").toLowerCase();
  if (f === `${home}/exiledesk-marks.json`) return "ledger";
  const rd = /\/\.claude\/exiledesk-reading-ok(?:\/([^/]+))?$/.exec(f);
  if (rd) return rd[1] ? `reading:${rd[1].replace(/\.json$/, "")}` : "reading-dir";
  if (f === `${home}/exiledesk-server-ok` || f.endsWith("/.claude/exiledesk-server-ok")) return "server";
  return NAMES.find((n) => f === `${home}/exiledesk-${n}-ok` || f.endsWith(`/.claude/exiledesk-${n}-ok`)) || null;
};
// 読みの印 (G-58) の中の引用 = JSON の "引用"。読めない JSON は null
const readingQuote = (text) => { try { const q = JSON.parse(String(text))["引用"]; return typeof q === "string" && q.trim() ? q.trim() : null; } catch { return null; } };
// 12-16 より前に置いた引用の無い読みの印は、そのまま使える (移り。Bash・touch の時刻の付け直しは placeBlock が止める)
const READING_SINCE = Date.parse("2026-12-16T14:00:00+09:00");
/** 読みの印 exiledesk-reading-ok/<name>.json が使えなければその訳 (期限は無い: 章を作るのは OK から日が空く) */
function readingWhy(name) {
  const p = path.join(os.homedir(), ".claude", "exiledesk-reading-ok", `${name}.json`);
  let st, t = "";
  try { st = fs.statSync(p); t = fs.readFileSync(p, "utf8"); } catch { return "印が無い"; }
  if (!readingQuote(t)) return st.mtimeMs < READING_SINCE ? null : "読みの印に \"引用\" (オーナーの言葉) が無い";
  const e = readLedger()[`reading:${name}`];
  return e && e.sha === sha(t) ? null : "読みの印が置き場の記録と合わない (Write で置いた時にフックが記録を書く。Bash・写し・台本の印は使えない)";
}
const isBlack = (input) => { try { return /^ブラック/.test(require(path.join(__dirname, "org-guard.cjs")).sessionInfo(String(input.session_id || "")).title || ""); } catch { return false; } };
const PLACE_VERB = /(?:^|[\s(;,.])(?:touch|cp|mv|tee|ln|install|dd|New-Item|ni|Set-Content|sc|Add-Content|ac|Out-File|Copy-Item|Move-Item|Rename-Item|(?:write|append|copy|rename|utimes|futimes|lutimes)File\w*|(?:write|append|copy|rename|utimes)(?:Sync)?|open)\b|\[(?:System\.)?IO\.\w+\]::/;
const HOW = "印は Write で丸ごと置く: 1 行目に「引用: <オーナーの言葉をそのまま>」(会話の記録のオーナーの発言、2 時間以内)。期限は置いてから 2 時間、済んだら rm で消す (G-38b)";

function placeBlock(tool, ti, input) {
  if (tool === "Edit" || tool === "MultiEdit" || tool === "Write") {
    const name = isMarkFile(ti.file_path);
    if (!name) return null;
    if (name === "ledger") return `印の置き場の記録 (${LEDGER}) はフックだけが書く。${HOW}`;
    if (name === "reading-dir") return null;
    // サーバーの印 (G-60): 係の頼みでブラックが id の行を足す・消す (Edit も可)。ブラックの題のセッションは引用なし、ほかは引用の行を照らす (記録は使わない)
    if (name === "server") {
      if (isBlack(input)) return null;
      const body = tool === "Write" ? ti.content : `${ti.new_string || ""}\n${(ti.edits || []).map((e) => e.new_string).join("\n")}`;
      const sq = quoteOf(body);
      const st = sq ? ownerTurns(String(input.transcript_path || "")) : null;
      if (sq && st && quoteFound(sq, st)) return null;
      return `サーバーの印 (exiledesk-server-ok、G-60) に id の行を足すのは、係の「質問: サーバーを立てたい」を受けたブラックのセッション。ほかのセッションは「引用: <オーナーの言葉>」(このセッションの 2 時間以内のオーナーの発言) の行が要る${sq ? ` (引用「${sq.slice(0, 40)}」が発言に無い)` : ""}`;
    }
    if (tool !== "Write") return `印を Edit で書き換えない。${HOW}`;
    // 読みの印 (G-58): JSON の "引用" をオーナーの発言と照らし、記録に書く
    if (name.startsWith("reading:")) {
      const rq = readingQuote(ti.content);
      if (!rq) return `読みの印 (G-58) は JSON に "引用": "<オーナーの言葉>" を入れて Write で丸ごと置く (例 {"引用":"…","sections":[0],"consist":{"0":0}})`;
      const rt = ownerTurns(String(input.transcript_path || ""));
      if (rt === null) return `会話の記録が読めないので引用を照らせない。${HOW}`;
      if (!quoteFound(rq, rt)) return `読みの印の引用「${rq.slice(0, 40)}」が、このセッションの 2 時間以内のオーナーの発言に文字どおり無い (ほかのセッションの送りは数えない)。読みの確かめ表に OK を言われたセッションが置く (G-58)`;
      try { record(name, ti.content); } catch (e) { return `印の置き場の記録を書けなかった (${String(e.message).slice(0, 60)})。もう一度`; }
      return null;
    }
    const q = quoteOf(ti.content);
    if (!q) return `印の中に「引用: <オーナーの言葉>」の行が無い。${HOW}`;
    const turns = ownerTurns(String(input.transcript_path || ""));
    if (turns === null) return `会話の記録が読めないので引用を照らせない。${HOW}`;
    if (!quoteFound(q, turns)) return `引用「${q.slice(0, 40)}」が、このセッションの 2 時間以内のオーナーの発言に文字どおり無い (ほかのセッションの送り・知らせ・自動の番は数えない)。オーナーの言葉の後に、言われたセッションが置く。${HOW}`;
    // 1215-E-13: 飛ばしの印は、出す前の見張りの × を承知で飛ばす言葉 (飛ばす・スキップ・skip・×) の入った発言でだけ置ける (「出して」だけでは置けない)
    if (name === "skip" && !/飛ば|スキップ|skip|×/i.test(q)) return `飛ばしの印 (exiledesk-skip-ok) の引用「${q.slice(0, 40)}」に、見張りを飛ばす言葉 (飛ばす・スキップ・skip・×) が無い。オーナーが × を承知で飛ばすと言った発言を引く (G-38b・G-65 ⑤)`;
    try { record(name, ti.content); } catch (e) { return `印の置き場の記録を書けなかった (${String(e.message).slice(0, 60)})。もう一度`; }
    return null;
  }
  if (tool !== "Bash" && tool !== "PowerShell") return null;
  // 先に 1 回そろえる (12-15 総点検 1215-A1-02・1215-A2-03): >| ・&> ・>&名前 は > と同じ向け先、行の継ぎは 1 行。そろえないと | で区切りが割れて > と名前が離れる
  const cr = require(path.join(__dirname, "cmd-read.cjs")), ps = tool === "PowerShell";
  const cmd = cr.tidy(String(ti.command || ""), ps);
  if (!MARK_RE.test(cmd)) return null;
  const scripted = /\b(node|python3?|perl|ruby|deno|bun)\b[^\n;&|]*\s(-e|-c|--eval|-)\b|<<-?\s*["']?\w+/.test(cmd);
  const parts = scripted ? [cmd] : cmd.split(/[;&|\n]+/);
  // 1215-R1-5: 字の式に無い書く道具 (sort -o・vim -es・curl -o など) は語で読み、書く先が印・記録の時に作りと見る
  const hit = parts.find((s) => MARK_RE.test(s) && (PLACE_VERB.test(s) || new RegExp(String.raw`>\s*["']?[^\s;&|]*(${MARK_SRC})`, "i").test(s) || cr.toolOuts(s, ps).some((v) => MARK_RE.test(v))));
  return hit ? `印を Bash・PowerShell・台本で作らない・書き換えない・時刻を付け直さない (「${hit.trim().slice(0, 60)}」)。${HOW}` : null;
}

// SQL の字 ('…')・名前 ("…"・`…`・[…]) を外した形。注 (-- ・/* */) と閉じていない引用は読めない = null (1215-F-3: 注の中の ' で書きの文が字の中に見えていた)
function sqlBare(sql) {
  const s = String(sql);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'" || c === '"' || c === "`" || c === "[") {
      const close = c === "[" ? "]" : c;
      let j = i + 1;
      for (; ; j++) {
        if (j >= s.length) return null;
        if (s[j] !== close) continue;
        if (close !== "]" && s[j + 1] === close) { j++; continue; }
        break;
      }
      out += c === "'" ? "''" : " x ";
      i = j;
    } else if ((c === "-" && s[i + 1] === "-") || (c === "/" && s[i + 1] === "*")) return null;
    else out += c;
  }
  return out;
}
// 読む PRAGMA: 引数つきは表・索引を読む物だけ (user_version(5) は書き、1215-A2-17)、引数なしは片付けの物 (optimize など) を除く
const PRAGMA_READ = /^PRAGMA\s+(?:\w+\.)?(?:(?:table_info|table_xinfo|table_list|index_list|index_info|index_xinfo|foreign_key_list|foreign_key_check|integrity_check|quick_check)\s*(?:\(\s*[\w'. ]*\s*\))?|(?!optimize|incremental_vacuum|wal_checkpoint|shrink_memory)\w+)$/i;
/** 読むだけの SQL か (scripts/_marks.mjs の readOnlySql と同じ形): どの文も SELECT・EXPLAIN・WITH・読む PRAGMA で、字と名前の外に書きの語が無い。replace( は関数 (1215-A2-24) */
function readOnlySql(sql) {
  const bare = sqlBare(sql);
  if (bare === null) return false;
  if (/\b(INSERT|UPDATE|DELETE|UPSERT|CREATE|DROP|ALTER|VACUUM|ATTACH|DETACH|REINDEX)\b/i.test(bare) || /\bREPLACE\b(?!\s*\()/i.test(bare)) return false;
  return bare.split(";").map((s) => s.trim()).filter(Boolean).every((s) => /^(SELECT|EXPLAIN|WITH)\b/i.test(s) || PRAGMA_READ.test(s));
}
const winPath = (p) => String(p).replace(/^["']|["']$/g, "").replace(/^\/([A-Za-z])(\/|$)/, (_, d, t) => `${d.toUpperCase()}:${t || "/"}`);
const SEP = String.raw`["'\s,]+`;

// 1 つの区切り (か、食わせる台本の丸ごと) の字 s の中の本番の D1・KV の書き。info があれば打った形 = 語で読む
function d1Found(s, info, found, lax) {
  const has = (re) => new RegExp(re).test(s);
  const flag = (f) => has(`(^|${SEP})--${f}\\b`);
  const remote = flag("remote") || flag("preview"); // --preview も本番の側の置き場 (1215-A2-17)
  if (has(`\\bd1${SEP}execute\\b`) && remote) {
    const sqls = [], files = [];
    let unread = false, dangling = false;
    const ws = info ? info.words : [];
    if (ws.some((w) => /^--command(=|$)/.test(w.t))) {
      // 打った形: SQL は語の中身で読む (引用符をつないだ字も 1 つ)。中に $( )・` `・変数があれば読めない (1215-F-5)
      ws.forEach((w, k) => {
        if (!/^--command(=|$)/.test(w.t)) return;
        const v = w.t.includes("=") ? w : ws[k + 1];
        // 1215-R4-5: 開けた決めの中身 (lax) が値の無い --command で終わる時は SQL がまだ無い。開いた先 ($W "<SQL>") の区切りで読む
        if (!v && lax) { dangling = true; return; }
        if (!v || v.sub || /\$[A-Za-z_{(]|`/.test(v.t)) unread = true;
        else sqls.push(v.t.replace(/^--command=/, ""));
      });
    } else for (const m of s.matchAll(/--command["'`]?(?:=|\s*,\s*|\s+)(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|`([^`]*)`|([^\s"'`]+))/g)) {
      const q = (m[1] ?? m[2] ?? m[3] ?? m[4]).replace(/\\"/g, '"');
      if (/\$[A-Za-z_{(]|`/.test(q)) unread = true; else sqls.push(q);
    }
    for (const m of s.matchAll(/--file["'`]?(?:=|\s*,\s*|\s+)("[^"]+"|'[^']+'|[^\s"',]+)/g)) files.push(winPath(m[1]));
    // --file は中身を問わず書きに数える (G-38b・_marks.mjs の isRemoteWrite と同じ。同じコマンドで先に書いた .sql は見張りの時に読めない)
    for (const f of files) found.push(`d1 execute --file ${f}`);
    if (unread || (!sqls.length && !files.length && !dangling)) found.push("d1 execute --remote (SQL が読めない)");
    for (const q of sqls) if (!readOnlySql(q)) found.push(`d1 execute --command「${q.slice(0, 40)}」`);
  }
  if (has(`\\bd1${SEP}migrations${SEP}apply\\b`) && remote) found.push("d1 migrations apply --remote");
  if (has(`\\bd1${SEP}(time-travel${SEP}restore|delete|create)\\b`)) found.push("d1 time-travel restore / delete / create");
  // 1215-F-8: wrangler dev --remote は手元の口から本番の D1・KV に書ける。版つきの名前 (wrangler@latest)・中の入口 (wrangler-dist/cli.js) も同じ道具 (1215-R1-2)
  if (has(`\\b(?:wrangler(?:@[\\w.^~-]+)?(?:\\.cmd|\\.js)?|wrangler-dist[\\\\/]+cli\\.js)${SEP}(?:(?:-c|--config|--cwd|--env|-e)${SEP}\\S+${SEP})*(?:pages${SEP})?dev(${SEP}|$)`) && flag("remote")) found.push("wrangler dev --remote");
  const kv = [...s.matchAll(new RegExp(`\\bkv(?::key|:bulk|${SEP}(?:key|bulk))${SEP}(put|delete)${SEP}("[^"]*"|'[^']*'|\\S+)`, "g"))];
  if (kv.length && !flag("local")) {
    // 要望の返事 fbr: (R-20) は出しの中の手順。出しの印 (release) でも通す (合図の見張りは隣の reply-check.cjs)
    const onlyReply = kv.every((m) => m[1] === "put" && /^["']?fbr:/.test(m[2]));
    if (!(onlyReply && ok("release"))) found.push(`kv ${kv.map((m) => `${m[1]} ${m[2]}`).join("・").slice(0, 60)}`);
  }
}

/** 本番の D1・KV の書き換えなら止める訳 (印 d1 があれば null)。cmd は変数を開いた物 (ecmd) か、ほどいた形 (hcmd、1215-F-5)。
 *  区切りごとに見る (1215-A2-17: --local の区切りの後ろの --remote・1215-A2-24: 手元の INSERT と本番の SELECT)。字を探す・出すだけの区切りと git の文は見ない (1215-A2-21) */
function d1Block(cmd, cwd, ps) {
  const cr = require(path.join(__dirname, "cmd-read.cjs"));
  const found = [];
  // 1215-R4-5: 開けた決め (W="<コマンド>" を字で決め、使う所が全部その字に開いてある) は打つ形でない = 使う所の開いた形で読む。
  //   開けたと言えるのは、字だけの決め (配列・$( ) でない) で、名前がコマンドの中にその 1 回しか出ず (使いが残っていない・名前で指す物が無い)、同じ字がほかの所にも開いて出ている時だけ
  //   (PowerShell の $W = "…" は開いた形で決めの頭も置き換わるので、ここには来ない = 前のとおり読む)
  const text = String(cmd), flat = (v) => String(v).trim().split(/\s+/).join(" "), vals = new Set();
  const once = (n) => (text.match(new RegExp(`(?<!\\w)${n}(?!\\w)`, "g")) || []).length === 1;
  const opened = (info) => {
    if (ps || info.nested || info.seg.subs.length || info.word || !info.words.length) return false;
    const defs = info.words.map((w) => /^([A-Za-z_]\w*)=(?!\()([\s\S]*)$/.exec(w.t));
    if (!defs.every((d) => d && once(d[1]) && (d[2].length < 4 || text.split(d[2]).length > 2))) return false;
    for (const d of defs) vals.add(flat(d[0]));
    return true;
  };
  cr.walk(text, { cwd, ps: !!ps }, (info) => { if (!info.data && !opened(info)) d1Found(cr.render([{ seg: info.seg }], "plain"), info, found, info.nested && vals.has(flat(info.words.map((w) => w.t).join(" ")))); return null; });
  // 食わせる台本 ($( )・シェルや node の heredoc) は丸ごとでも見る (行をまたぐ配列の中の d1・execute・--remote)
  for (const body of cr.inners(String(cmd), !!ps)) d1Found(body, null, found);
  if (!found.length || ok("d1")) return null;
  return `本番の D1・KV の書き換え (${[...new Set(found)].slice(0, 2).join(" / ")}) は、オーナーの言葉の後にブラックが置く印 ${markPath("d1")} が要る (Y-96・G-38b)。日課 (予定のタスクの daily-roll --d1 その日の分・post-ai-review の昨日今日) は台本の中で通る。読むだけなら SELECT${tip("d1")}`;
}

module.exports = { ok, why, tip, readingWhy, placeBlock, d1Block, ownerTurns, quoteFound, readOnlySql, sqlBare, markPath, isMarkFile, LEDGER, sha };
