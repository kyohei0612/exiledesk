// 出しの読み (G-38 ①・G-44・G-65 ⑤、12-15 総点検)。動かす物は無い (読むだけの部品。exiledesk-guard・holes・admin-guard が使う)。
// 出しの見張りはコマンドの字を式で読んでいたので、打ち方を替える (node --run・pnpm の /式/ の名前・PNPM・Start-Process・--dry-run=false) と通っていた。
// ここは読みの土台 cmd-read.cjs の walk で区切りごとの語を読み、package.json の口は中身 (scripts) まで開いて同じ読みに通す。
//   kinds(cmd, { cwd, ps, repo, bare }) … { web, prod, direct, gate, swap, webDirs }
//     web = deploy:web / prod = 本番の出し (deploy:web・bump-version.mjs・release-log.mjs <版> deploy) / direct = サーバーの口・wrangler の出しと本番を変える wrangler・Cloudflare の API の書き
//     gate = 出しの門を見る直の wrangler (見ないのは先が server/live・server/signal と読める時だけ) / swap = 送り先を替える引数 / webDirs = deploy:web の見る場所
//   httpWrite(toks) … curl・wget・Invoke-WebRequest の語が書きか (true 書き・false 読むだけ・null その道具でない)
//   changelogMissing(dir) … G-44 (更新内容の日英と件数、各件は 2 字以上の文)
const fs = require("fs");
const path = require("path");
const cr = require(path.join(__dirname, "cmd-read.cjs"));

const lc = (p) => cr.slash(String(p || "")).replace(/\/+$/, "").toLowerCase();
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// 語を字に: git の文は除く。'run','deploy:web'・['wrangler','deploy'] は , と括りで割る。空白の入る引用の語は 1 つのまま (中は walk が別の区切りとして読む)
const toksOf = (info) => info.words.filter((w) => !w.msg).flatMap((w) => (w.q && /\s/.test(w.t) ? [w.t] : cr.clean(w.t).split(",").map((t) => t.replace(/^[@(\[{]+|[)\]};]+$/g, "")))).filter(Boolean);
const flat = (a) => a.flatMap((t) => String(t).split(/\s+/)).filter(Boolean);

// 1215-E-1: 試しの出しと読むのは、--dry-run の語が在り、どれも真の時だけ (=false・後ろの false・--no-dry-run・注の中は試しでない)
function isDry(args) {
  const hits = args.map((t, j) => [t, args[j + 1] || ""]).filter(([t]) => /^--(no-)?dry-?run(=|$)/i.test(t));
  return hits.length > 0 && hits.every(([t, nx]) => (/^--dry-?run$/i.test(t) ? !/^(false|0|no|off)$/i.test(nx) : /^--dry-?run=(true|1|yes|on)$/i.test(t)));
}
// 1215-R1-3: 引用の中の字は旗でない (--message "… --dry-run …")。語の読みは空白の入る引用の語を除いて見る (dryWords)。
//   字の区切りの読み (dryText) は、空白の入る引用の字のうち道具の名前 (wrangler・pnpm…) が中に無い物 = 文を除いて見る (bash -c "wrangler deploy --dry-run" は中が打つ形)
const dryWords = (toks) => isDry(toks.filter((t) => !/\s/.test(t)));
const dryText = (seg) => isDry(String(seg).replace(/"[^"]*"|'[^']*'/g, (q) => (/\s/.test(q) && !/\b(?:wrangler|pnpm|npm|yarn|npx|bunx)\b/.test(q) ? " " : q)).split(/[\s"']+/).filter(Boolean));
// 1215-R1-2: wrangler の名前。版つき (wrangler@latest)・中の入口 (wrangler/wrangler-dist/cli.js) も同じ道具
const isWrangler = (t) => /^wrangler(\.m?js)?$/.test(cr.baseName(t).replace(/@[\w.^~<>=*-]*$/, "")) || /(^|[\\/])wrangler[\\/]wrangler-dist[\\/]cli\.js$/i.test(String(t));
// 名前の後ろの語 (口へ足す引数): 空白の入る引用の語は割らずに 1 つのまま渡す (割ると文の中の --dry-run が旗に見える、1215-R1-3)。src = 語の並び、a = 割った並び、from = a の各語の元の番号、j = 名前の番号
const pieces = (src) => { const a = [], from = []; src.forEach((t, n) => flat([t]).forEach((x) => { a.push(x); from.push(n); })); return { a, from }; };
const tailOf = (src, p, j) => [...p.a.slice(j + 1).filter((x, m) => p.from[j + 1 + m] === p.from[j]), ...src.slice(p.from[j] + 1)].filter((t) => t !== "--");

const scriptCache = new Map();
function scriptsAt(dir) {
  if (!dir) return null;
  if (!scriptCache.has(dir)) {
    let s = null;
    try { s = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).scripts || {}; } catch {}
    scriptCache.set(dir, s);
  }
  return scriptCache.get(dir);
}
const quoteArg = (a) => (/^[\w.:=\/\\@~+-]+$/.test(a) ? a : `"${String(a).replace(/(["\\$`])/g, "\\$1")}"`);
// 口の頭が出しの門 (node …scripts/deploy-gate.mjs &&) なら、その口の中の wrangler は門の後
const GATE_HEAD = /^\s*node(?:\.exe)?\s+\S*scripts[\\/]deploy-gate\.mjs(?:\s+--direct)?\s*&&/;

// ---- package.json の口 (pnpm / npm / yarn / bun <名前>・node --run <名前>) ----
// 名前が deploy:web なら本番の出し。口の中身 (scripts) を同じ読みに通す = 別の名前の口・/式/ の名前 (1215-E-3) でも、中で wrangler deploy を打つ口は出し
function runScript(name, dirs, extra, ran, o, k, depth) {
  for (const D of dirs) {
    const scripts = scriptsAt(D);
    let names = [name];
    const rx = /^\/(.+)\/$/.exec(name);
    if (rx) {
      let re = null;
      try { re = new RegExp(rx[1]); } catch {}
      // 式の名前で、口の一覧か式が読めない時は止める側
      if (!scripts || !re) { k.direct = true; continue; }
      names = Object.keys(scripts).filter((n) => re.test(n));
    }
    for (const n of names) {
      if (n === "deploy:web") { k.web = k.prod = true; k.webDirs.push(D); }
      const body = scripts && typeof scripts[n] === "string" ? scripts[n] : null;
      if (body != null && depth < 3) read(`${body} ${extra.map(quoteArg).join(" ")}`, { ...o, cwd: D, ps: false }, k, depth + 1, { gated: GATE_HEAD.test(body) });
      else if (body == null && n === "deploy" && ran) k.direct = true; // 口の一覧が読めない場所の run deploy
    }
  }
}
function pmCall(toks, i, info, o, k, depth) {
  const src = toks.slice(i + 1), p = pieces(src), a = p.a;
  let dirOpt = null, ran = false, name = null, extra = [];
  for (let j = 0; j < a.length; j++) {
    const t = a[j];
    if (name != null) break;
    const m = /^(--dir|-C|--prefix|--cwd|--filter|-F)(?:=(.*))?$/.exec(t);
    if (m) { const v = m[2] != null ? m[2] : a[++j] || ""; if (!/^(--filter|-F)$/.test(m[1]) || /^\.|[\\/]/.test(v)) dirOpt = v.replace(/^\{|\}$/g, ""); continue; }
    if (t.startsWith("-")) continue;
    if (/^(run|run-script|rum|urn)$/.test(t)) { ran = true; continue; }
    if (/^(exec|dlx|x)$/.test(t)) return; // 道具を直に回す形。wrangler は下の読みが拾う
    name = t; extra = tailOf(src, p, j);
  }
  if (name == null) return;
  const dirs = info.dirs.map((d) => (dirOpt ? cr.resolveAt(d, dirOpt) : d));
  runScript(name, dirs, extra, ran, o, k, depth);
  // 名前の前に値つきの旗があって名前を読み違えた時の網: 後ろの語の deploy:web・/式/ も見る
  for (const t of extra) if (t === "deploy:web" || /^\/.+\/$/.test(t)) runScript(t, dirs, [], ran, o, k, depth);
}

// ---- wrangler ----
const WR_VAL = /^(-c|--config|--cwd|--name|--env|-e|--assets)$/;
function wranglerCall(toks, i, info, o, k, depth, script) {
  const a = flat(toks.slice(i + 1));
  const pos = [], opt = {};
  for (let j = 0; j < a.length; j++) {
    const t = a[j], m = /^(--?[A-Za-z][\w-]*)(?:=(.*))?$/.exec(t);
    if (m && WR_VAL.test(m[1])) { opt[m[1]] = m[2] != null ? m[2] : a[++j] || ""; continue; }
    if (!t.startsWith("-")) pos.push(t.toLowerCase());
  }
  const [p0 = "", p1 = "", p2 = ""] = pos;
  const deployish = /^(deploy|publish)$/.test(p0) || (p0 === "versions" && /^(upload|deploy)$/.test(p1)) || (p0 === "pages" && /^(deploy|publish)$/.test(p1));
  // 本番を変える・丸ごと消す wrangler (1215-E-5): rollback・secret・delete・KV の置き場・Pages・R2・Queues。--dry-run では除かない
  const SEC = /^(put|delete|bulk)$/;
  const other = p0 === "rollback" || (p0 === "deployments" && p1 === "rollback") || p0 === "secret:bulk" || (p0 === "secret" && SEC.test(p1)) || (/^(versions|pages)$/.test(p0) && p1 === "secret" && SEC.test(p2)) ||
    p0 === "delete" || (p0 === "pages" && /^(project|deployment)$/.test(p1) && p2 === "delete") || (p0 === "kv:namespace" && /^(delete|rename)$/.test(p1)) || (p0 === "kv" && p1 === "namespace" && /^(delete|rename)$/.test(p2)) ||
    (p0 === "r2" && ((p1 === "object" && /^(delete|put)$/.test(p2)) || (p1 === "bucket" && p2 === "delete"))) || (p0 === "queues" && p1 === "delete") || (p0 === "triggers" && p1 === "deploy");
  if (other) { k.direct = true; return; }
  if (!deployish || dryWords(toks.slice(i + 1))) return;
  k.direct = true;
  // 1215-E-9: 送り先・送る物を替える引数。口 (package.json の deploy) に足した時は設定の置き場の替えも
  const sw = ["--assets", "--name", "--env", "-e"].concat(depth > 0 ? ["-c", "--config", "--cwd"] : []).find((f) => f in opt);
  if (sw) k.swap = sw;
  // 1215-E-8: 門を見ないのは、先 (設定の置き場、無ければ場所) が server/live・server/signal と読める時だけ。口の頭が門の時はその口の中で見る
  if (script && script.gated) return;
  const safe = new RegExp(`^${esc(lc(o.repo))}(-[^/]+|/\\.claude/worktrees/[^/]+)?/server/(live|signal)(/|$)`);
  const ok = info.dirs.every((d) => {
    const eff = opt["--cwd"] ? cr.resolveAt(d, opt["--cwd"]) : d;
    const cfg = opt["-c"] || opt["--config"];
    const tgt = cfg ? (cr.resolveAt(eff, cfg) || "").replace(/\/[^/]*$/, "") : eff;
    return !!tgt && safe.test(lc(tgt));
  });
  if (!ok || sw) k.gate = true;
}

// ---- curl・wget・PowerShell の語が書きか (1215-A2-16・1215-F-6・1215-F-7: 短い旗は大文字小文字を分ける = -d と -D、-F と -f) ----
const HTTP = /^(curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod|http|https|xh|curlie)$/;
const SAFE_METHOD = /^(get|head|options)$/i;
const CURL_VAL = "AbcCDeEHKmoPQrtuUwxyYz"; // 値を取る短い旗 (後ろの語は値)
function httpWrite(toks) {
  const i = toks.findIndex((t) => HTTP.test(cr.baseName(t)));
  if (i < 0) return null;
  const a = flat(toks.slice(i + 1));
  for (let j = 0; j < a.length; j++) {
    const t = a[j];
    if (t.startsWith("--")) {
      const [n, v] = [t.slice(2).split("=")[0].toLowerCase(), t.includes("=") ? t.slice(t.indexOf("=") + 1) : null];
      if (/^(request|method)$/.test(n)) { if (!SAFE_METHOD.test(v != null ? v : a[++j] || "")) return true; }
      else if (/^(data(-[\w-]+)?|json|form(-[\w-]+)?|upload-file|post-data|post-file|body-data|body-file|post\d*)$/.test(n)) return true;
      continue;
    }
    if (/^-method$/i.test(t)) { if (!SAFE_METHOD.test(a[++j] || "")) return true; continue; }
    if (/^-(body|infile|form)$/i.test(t)) return true;
    if (!/^-[A-Za-z]/.test(t)) continue;
    for (let c = 1; c < t.length; c++) {
      const ch = t[c], rest = t.slice(c + 1);
      if ("dFT".includes(ch)) return true;
      if (ch === "X") { if (!SAFE_METHOD.test(rest || a[++j] || "")) return true; break; }
      if (CURL_VAL.includes(ch)) { if (!rest) j++; break; }
    }
  }
  return false;
}
// 台本の字 (node -e・python -c) の中の書きの言葉
const CODE_HTTP_WRITE = /\b(method|post|put|patch|delete|body|upload|write|request|send)\b/i;

function readSeg(info, o, k, depth, script) {
  if (info.data) return;
  const toks = toksOf(info);
  toks.forEach((t, i) => {
    const b = cr.baseName(t);
    if (/^(pnpm|npm|yarn|bun)$/.test(b)) pmCall(toks, i, info, o, k, depth);
    else if (isWrangler(t)) wranglerCall(toks, i, info, o, k, depth, script);
    else if (/^(node|bun|deno|tsx)$/.test(b)) {
      const src = toks.slice(i + 1), p = pieces(src), a = p.a;
      // 1215-E-2: node --run <名前> は package.json の口を回す
      const r = a.findIndex((x) => /^--run(=|$)/.test(x));
      if (r >= 0 && a.slice(0, r).every((x) => x.startsWith("-"))) {
        const eq = a[r].includes("="), name = eq ? a[r].slice(6) : a[r + 1];
        if (name) runScript(name, info.dirs, tailOf(src, p, eq ? r : r + 1), true, o, k, depth);
      }
      const f = a.some((x) => /^(--check|-c)$/.test(x)) ? -1 : a.findIndex((x) => !x.startsWith("-")); // node --check <台本> は構文を見るだけ
      if (f >= 0 && /(^|[\\/])bump-version\.mjs$/i.test(a[f])) k.prod = true;
      // 1215-F-1: 出しの記録の台本の deploy は中で pnpm deploy:web を回す
      if (f >= 0 && /(^|[\\/])release-log\.mjs$/i.test(a[f]) && a[f + 2] === "deploy") { k.web = k.prod = true; k.webDirs.push(...info.dirs); }
    }
  });
  // 1215-A2-16: Cloudflare の API を直に書く (読むだけ = GET と分かる curl は通す)
  const text = toks.join(" ");
  if (/api\.cloudflare\.com/i.test(text)) {
    const w = httpWrite(toks);
    if (w === true || (w === null && CODE_HTTP_WRITE.test(text))) k.direct = true;
  }
}
function read(text, o, k, depth, script) {
  cr.walk(String(text), { cwd: o.cwd, ps: !!o.ps }, (info) => { readSeg(info, o, k, depth, script); return null; });
}

// 字の式の網 (前からの読み。区切りごと・読むだけの区切りは除く): 引用の中の打つ形・台本の字の中の出しを拾う。打つ形だけを出しと見る (字が在るだけの node -e・ls は見ない)
const PROD_WEB = /\b(?:pnpm|npm|yarn)(?:\.cmd)?\b[^\n]*?\s(?:run(?:-script)?\s+)?["']?deploy:web(?![\w:-])/i;
const BUMP = /\bnode(?:\.exe)?\b[^\n]*?(?:\s["']?[^\s"'-][^\s"']*bump-version\.mjs|(?:require|import)\s*\(?\s*["'`][^"'`]*bump-version\.mjs)/;
const DIRECT = [/\bwrangler(?:\.cmd)?\b[^\n]*?\s(?:versions\s+)?deploy\b/, /\b(?:pnpm|npm|yarn)\b[^\n]*\brun\s+deploy(?![:\w-])/, /\bpnpm\b[^\n]*(?:--dir|-C)\s+\S*server[\\/](?:web|live)\S*\s+deploy(?![:\w-])/];

function kinds(cmd, o = {}) {
  const k = { web: false, prod: false, direct: false, gate: false, swap: "", webDirs: [] };
  const opt = { ...o, repo: o.repo || path.resolve(__dirname, "../..") };
  read(cmd, opt, k, 0, null);
  const segs = cr.splitOutside(o.bare ? String(cmd) : cr.bare(String(cmd), !!o.ps)).filter((s) => !cr.readOnly(s));
  const any = (re) => segs.some((s) => re.test(s));
  if (any(PROD_WEB)) k.web = k.prod = true;
  if (any(BUMP)) k.prod = true;
  if (segs.some((s) => !dryText(s) && DIRECT.some((re) => re.test(s)))) k.direct = true;
  k.webDirs = [...new Set(k.webDirs.filter(Boolean))];
  if (k.web && !k.webDirs.length) k.webDirs = [cr.winPath(o.cwd || process.cwd())];
  return k;
}
const merge = (a, b) => (!b ? a : { web: a.web || b.web, prod: a.prod || b.prod, direct: a.direct || b.direct, gate: a.gate || b.gate, swap: a.swap || b.swap, webDirs: [...new Set([...a.webDirs, ...b.webDirs])] });

// 更新内容 (G-44): 出す版の日本語・英語の文が同じ数あり、changelog.json のその版が文と同じ数か。各件は 2 字以上の文 (1215-E-11: 空の文で数だけ合わせない)。足りなければ理由を返す
function changelogMissing(dir) {
  try {
    const rd = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const v = rd("package.json").version;
    const jaAll = rd("src/data/changelog-notes.json");
    const ja = jaAll[v] || [];
    const en = rd("src/data/changelog-notes-en.json")[v] || [];
    const items = (rd("src/data/changelog.json").find((e) => e.v === v) || {}).items || [];
    // 裏方の版 (R-07) = 日本語に "0.1.N": [] と空で書き、英語も空・changelog.json も 0 件なら通す
    if (Array.isArray(jaAll[v]) && !ja.length && !en.length && !items.length) return "";
    if (!ja.length) return `src/data/changelog-notes.json に ${v} の文が無い (裏方の版なら R-07 のとおり "${v}": [] と空で書く)`;
    if (en.length !== ja.length) return `src/data/changelog-notes-en.json の ${v} が日本語と同じ数 (${ja.length}) でない (${en.length})`;
    if (items.length !== ja.length) return `src/data/changelog.json の ${v} が ${items.length} 件 (文は ${ja.length} 件)。node scripts/build-changelog.mjs で作り直す`;
    const thin = (x) => typeof x !== "string" || x.trim().length < 2;
    if (ja.some(thin) || en.some(thin)) return `${v} の更新内容に空の文・文でない物がある (各件は 2 字以上の文)`;
    if (items.some((it) => (typeof it === "string" ? thin(it) : !it || thin(it.text)))) return `src/data/changelog.json の ${v} に空の件がある。node scripts/build-changelog.mjs で作り直す`;
    return "";
  } catch (e) { return `更新内容を読めない (${String(e.message).slice(0, 80)})`; }
}

module.exports = { kinds, merge, isDry, dryText, httpWrite, toksOf, CODE_HTTP_WRITE, changelogMissing };
