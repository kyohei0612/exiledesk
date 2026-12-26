// コマンドの読みの土台 (12-15 総点検 1215-A2-03・04・05・11・12・21、1215-A1-01・02)。動かす物は無い (読むだけの部品。guard・holes・commit-more・wreck・marks・auto-allow-bash が使う)。
// 見張りはコマンドの字をそのまま式で読んでいたので、行の継ぎ・# の注・>| ・引用符・\ ・包み ($( )・<( )・heredoc を | bash・-m "$(…)") で割れていた。ここで 1 回そろえる。
//   tidy(cmd, ps)    … 継ぎ (Bash は \⏎、PowerShell は `⏎) を畳む・# の注を落とす・>| &> >&名前 を > に。引用符の中と heredoc の中身はそのまま
//   bare(cmd, ps)    … tidy + heredoc の中身を除く + git の文 (commit / tag / merge / notes / stash の -m・-am・--message=) を除く
//   plain(cmd, ps)   … bare + 語の引用符と \ を外す (空白や記号の入る語はそのまま。\ の入る語がある時は \ を残した形も次の行に)
//   inners(cmd, ps)  … 中で動く物: $( )・` `・<( ) >( ) の中 (" " と文の中の物も)・シェルや node に食わせる heredoc の中身 (| bash も)
//   walk(cmd, o, fn) … 区切りを順に渡す (cd の先・かっこ・中で動く物・引用符の中のコマンドも)。fn(info) が返した最初の物を返す
//   gitCall(words)   … git の頭 (-C・-c・--git-dir・--work-tree) と sub と残りの語
//   splitOutside(s)・readOnly(seg)・verbText(seg)・expandVars(cmd)・resolveAt(dir, p)
const fs = require("fs");
const os = require("os");
const path = require("path");

const slash = (p) => String(p).replace(/\\/g, "/");
// 1215-R1-1: 長い道の頭 (\\?\ ・\\.\ ・\\?\UNC\) と管理の共有 (\\<名前>\C$\) は同じ場所の別の書き方。剥いてから解く
const devPath = (p) => slash(p).replace(/^\/\/[?.]\/UNC\//i, "//").replace(/^\/\/[?.]\/(?=[A-Za-z]:)/, "").replace(/^\/\/[^\/]+\/([A-Za-z])\$(?=\/|$)/, "$1:");
// Git Bash の /c/Users/… を C:/Users/… に。1215-R3-1: 同じ場所の別の書き方も解く = /usr/../c/… は . と .. を畳んでから (MSYS は字のまま畳む)、
//   /proc/cygdrive/<字>/・/cygdrive/<字>/・/mnt/<字>/・/dev/fs/<字>/ は <字>:/、/tmp は一時の置き場
const MOUNT = /^\/(?:(?:proc\/cygdrive|cygdrive|mnt|dev\/fs)\/)?([A-Za-z])(\/|$)/i;
const winPath = (p) => { let t = devPath(p); if (/^\/(?!\/)/.test(t) && /\/\.\.?(?:\/|$)/.test(t)) t = path.posix.normalize(t); return t.replace(MOUNT, (m, d, e) => `${d.toUpperCase()}:${e || "/"}`).replace(/^\/tmp(?=\/|$)/i, () => slash(os.tmpdir())); };
// 解けない頭の道 (~- ・知らない ~名前・/proc/… = resolveAt が null を返す)。使う側は「読めないから外す」でなく止める側に倒す
const oddHead = (p) => { const t = winPath(String(p).replace(/^["']|["']$/g, "")); return /^~[^\/]/.test(t) || /^\/proc(?:\/|$)/i.test(t); };
const homeDir = () => slash(process.env.USERPROFILE || process.env.HOME || os.homedir());
const baseName = (t) => String(t).replace(/^.*[\\/]/, "").replace(/\.(exe|cmd|bat|ps1)$/i, "").toLowerCase();
// cmd の ^ と PowerShell の ` で割った旗・sub を戻す (reset --h^ard)
const clean = (t) => String(t).replace(/[\^`](?=[A-Za-z-])/g, "");

// ---- 字を 1 回だけ読んで、区切り (seg)・語 (w)・中で動く物 (subs)・heredoc (docs) に分ける ----
const SIMPLE = /^[\w.,:@%+=\/\\~^-]+$/;
const wordOut = (w, mode) => (mode === "flat" ? w.raw : w.msg === true ? '""' : w.msg ? `${w.msg}""` : (mode === "plain" || (mode === "plain2" && !w.esc)) && !w.sub && SIMPLE.test(w.t) ? w.t : w.bare);
const render = (items, mode) => items.map((it) => (it.sep != null ? it.sep : it.doc ? (mode === "flat" ? it.doc.text : "") : it.seg.parts.map((p) => (p.w ? wordOut(p.w, mode) : p.s)).join(""))).join("");
const wordsOf = (seg) => seg.parts.filter((p) => p.w && !p.w.redir).map((p) => p.w);

const IS_GIT = /(^|[\\/])git(\.exe)?$/i;
function gitCall(ws) {
  const k = ws.findIndex((w) => IS_GIT.test(w.t));
  if (k < 0) return null;
  const g = { at: k, C: [], cfg: [], gitDir: null, workTree: null, sub: "", args: [] };
  let j = k + 1;
  for (; j < ws.length; j++) {
    const t = clean(ws[j].t), next = () => (ws[++j] ? ws[j].t : "");
    if (t === "-C") g.C.push(next());
    else if (t === "-c") g.cfg.push(next());
    else if (t === "--git-dir") g.gitDir = next();
    else if (t.startsWith("--git-dir=")) g.gitDir = t.slice(10);
    else if (t === "--work-tree") g.workTree = next();
    else if (t.startsWith("--work-tree=")) g.workTree = t.slice(12);
    else if (/^--(namespace|super-prefix|config-env|attr-source)$/.test(t)) next();
    else if (!t.startsWith("-")) break;
  }
  g.sub = clean(ws[j] ? ws[j].t : "").toLowerCase();
  g.args = ws.slice(j + 1);
  return g;
}
// git の文 (-m "…"・-am・-qm・--message=…) の語に印を付ける。文は見張りの字から除く (中の $( ) は subs に残る)
function markMsg(seg) {
  const g = gitCall(wordsOf(seg));
  if (!g || !/^(commit|tag|merge|notes|stash)$/.test(g.sub)) return;
  g.args.forEach((w, k) => {
    if (/^-[a-zA-Z]*m$/.test(w.t) || w.t === "--message") { if (g.args[k + 1]) g.args[k + 1].msg = true; }
    else if (w.q && /^--message=/.test(w.raw)) w.msg = "--message=";
    else if (w.q && /^-[a-zA-Z]*m["']/.test(w.raw)) w.msg = w.raw.match(/^-[a-zA-Z]*m/)[0];
  });
}

// 1215-R5-8: PowerShell は空白の類・ダッシュの類・丸い引用符を、ふつうの空白・- ・" ' と同じに読む。読む前に字をそろえる
const psChars = (t) => t.replace(/[\u00a0\u0085\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/g, " ").replace(/[\u2013\u2014\u2015]/g, "-").replace(/[\u2018\u2019\u201a\u201b]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"');
function scan(src, ps = false, nested = false) {
  const s = (ps ? psChars(String(src)) : String(src)).replace(/\r\n?/g, "\n"), N = s.length;
  let i = 0;
  const run = (closer) => {
    const items = [];
    let seg = { parts: [], subs: [], docs: [] }, word = null, pend = [], op = "", depth = 0;
    const W = () => word || (word = { raw: "", bare: "", t: "", q: false, sub: false });
    const put = (raw, t = raw) => { const w = W(); w.raw += raw; w.bare += raw; w.t += t; };
    const endWord = () => { if (!word) return; if (op) { word.redir = op; op = ""; } seg.parts.push({ w: word }); word = null; };
    const endSeg = (sep) => { endWord(); if (seg.parts.length) { markMsg(seg); items.push({ seg }); } if (sep) items.push({ sep }); seg = { parts: [], subs: [], docs: [] }; op = ""; };
    const sub = (open, close) => { i += open.length; const inner = run(close), w = W(), b = open + render(inner, "bare") + close; w.raw += open + render(inner, "flat") + close; w.bare += b; w.t += b; w.sub = true; seg.subs.push(inner); };
    const quoted = (q) => {
      const w = W(); w.q = true; w.raw += q; w.bare += q; i++;
      while (i < N) {
        const c = s[i], d = s[i + 1];
        if (c === q) { if (ps && d === q && q !== "`") { put(q + q, q); i += 2; continue; } break; }
        if (!ps && c === "\\" && d !== undefined) {
          if (nested) { if (d === q || d === "\\") { put(c + d, d); i += 2; continue; } }
          else if (q === '"' && d === "\n") { i += 2; continue; }
          else if (q === '"' && /[$`"\\]/.test(d)) { put(c + d, d); i += 2; continue; }
        }
        if (ps && q === '"' && c === "`" && d !== undefined) { if (d === "\n") { i += 2; continue; } put(c + d, d); i += 2; continue; }
        if (q === '"' && c === "$" && d === "(" && s[i + 2] !== "(") { sub("$(", ")"); continue; }
        if (q === '"' && c === "`" && !ps && !nested) { sub("`", "`"); continue; }
        put(c); i++;
      }
      w.raw += q; w.bare += q; i++;
    };
    const ansi = () => { // $'…' (\x77・\167・\u0077 は字に戻す = $'deploy:\x77eb' は deploy:web、1215-R1-6)
      const w = W(); w.q = true; w.raw += "$'"; w.bare += "$'"; i += 2;
      while (i < N && s[i] !== "'") {
        const m = s[i] === "\\" ? /^\\(?:x([0-9a-fA-F]{1,2})|u([0-9a-fA-F]{1,4})|([0-7]{1,3}))/.exec(s.slice(i, i + 6)) : null;
        if (m) { put(m[0], String.fromCharCode(parseInt(m[1] || m[2] || m[3], m[3] ? 8 : 16))); i += m[0].length; }
        else if (s[i] === "\\" && s[i + 1] !== undefined) { put(s[i] + s[i + 1], s[i + 1]); i += 2; } else { put(s[i]); i++; }
      }
      w.raw += "'"; w.bare += "'"; i++;
    };
    const readDoc = (doc) => {
      const a = i, body = [];
      while (i < N) {
        const nl = s.indexOf("\n", i), line = s.slice(i, nl < 0 ? N : nl), L = doc.strip ? line.replace(/^\t+/, "") : line;
        if (L.trimEnd() === doc.delim) { i = nl < 0 ? N : nl; break; }
        if (L.startsWith(doc.delim + ")")) { i += line.length - L.length + doc.delim.length; break; }
        body.push(line); i = nl < 0 ? N : nl + 1;
      }
      doc.body = body.join("\n"); items.push({ doc: { text: s.slice(a, i) } });
    };
    const heredoc = () => {
      endWord();
      let j = i + 2, strip = false;
      if (s[j] === "-") { strip = true; j++; }
      while (s[j] === " " || s[j] === "\t") j++;
      const m = /^(?:'([^'\n]*)'|"([^"\n]*)"|\\?([\w.+-]+))/.exec(s.slice(j, j + 200));
      if (!m) { seg.parts.push({ s: s.slice(i, j) }); i = j; return; }
      const doc = { delim: m[1] ?? m[2] ?? m[3], quoted: m[3] === undefined || m[0][0] === "\\", strip, body: "" };
      seg.docs.push(doc); pend.push(doc);
      seg.parts.push({ s: s.slice(i, j + m[0].length) }); i = j + m[0].length;
    };
    const redirect = () => {
      let fd = "";
      if (word && /^\d+$/.test(word.raw)) { fd = word.raw; word = null; } else endWord();
      if (s[i] === "&") i++; // &> は > と同じ向け先 (1215-A1-02)
      let o = s[i++];
      if (o === "<" && s[i] === "<" && s[i + 1] === "<") { i += 2; o = "<<<"; }
      else if (o === ">" && s[i] === ">") { i++; o = ">>"; }
      else if (o === ">" && s[i] === "|") i++; // >| は > と同じ (1215-A1-02)
      else if (o === "<" && s[i] === ">") { i++; o = "<>"; }
      if (s[i] === "&") { // 2>&1・>&- は番号の付け替え。>&名前 は名前へ書く
        const m = /^&(\d+|-)(?![\w.\/\\~$"'-])/.exec(s.slice(i, i + 12));
        if (m) { i += m[0].length; seg.parts.push({ s: fd + o + m[0] }); return; }
        i++;
      }
      seg.parts.push({ s: fd + o }); op = o;
    };
    while (i < N) {
      const c = s[i], d = s[i + 1];
      if (closer === "`" && c === "`") { i++; break; }
      if (c === ")") { i++; if (depth > 0) depth--; else if (closer === ")") break; endSeg(")"); continue; }
      if (c === "(") { depth++; i++; endSeg("("); continue; }
      if (c === "\n") { i++; endSeg("\n"); if (pend.length) { const p = pend; pend = []; p.forEach(readDoc); } continue; }
      if (c === ";") { i++; endSeg(";"); continue; }
      if (c === "|") { if (d === "|" || d === "&") { i += 2; endSeg(c + d); } else { i++; endSeg("|"); } continue; }
      if (c === "&") {
        if (d === "&") { i += 2; endSeg("&&"); continue; }
        if (d === ">" && !nested) { redirect(); continue; }
        i++; endSeg("&"); continue;
      }
      if ((c === ">" || c === "<") && !nested) {
        if (ps && c === "<" && d === "#") { const e = s.indexOf("#>", i + 2); i = e < 0 ? N : e + 2; continue; }
        if (!ps && c === "<" && d === "<" && s[i + 2] !== "<") { heredoc(); continue; }
        if (!ps && d === "(" && !word) { sub(c + "(", ")"); continue; }
        redirect(); continue;
      }
      if (c === " " || c === "\t") { endWord(); seg.parts.push({ s: c }); i++; continue; }
      // # の注 (語の頭の時だけ。1215-A2-07・1215-A2-24 の「# +1 commit」)
      if (c === "#" && !word && !nested) { const nl = s.indexOf("\n", i); i = nl < 0 ? N : nl; continue; }
      // 行の継ぎ (1215-A2-03): Bash は \⏎、PowerShell は `⏎ が 1 行と同じ意味。字の間の \ ・` は次の 1 字をそのまま (1215-A2-11)
      if ((ps ? c === "`" : c === "\\" && !nested) && d !== undefined) { if (d === "\n") { i += 2; continue; } put(c + d, d); word.esc = true; i += 2; continue; }
      if (c === "'" || c === '"') { quoted(c); continue; }
      if (c === "`" && !ps) { if (nested) quoted("`"); else sub("`", "`"); continue; }
      if (c === "$" && d === "'" && !ps && !nested) { ansi(); continue; }
      if (c === "$" && d === "(") {
        if (s[i + 2] === "(") { const e = s.indexOf("))", i), k = e < 0 ? N : e + 2; put(s.slice(i, k)); i = k; continue; }
        sub("$(", ")"); continue;
      }
      if (c === "$" && d === "{") { const e = s.indexOf("}", i), k = e < 0 ? N : e + 1; put(s.slice(i, k)); i = k; continue; }
      if (ps && c === "@" && (d === "'" || d === '"') && s[i + 2] === "\n") { // PowerShell の here-string は 1 つの語 (中身は字)
        const e = s.indexOf(`\n${d}@`, i + 2), k = e < 0 ? N : e + 3;
        W().q = true; put(s.slice(i, k), s.slice(i + 3, e < 0 ? N : e)); i = k; continue;
      }
      put(c); i++;
    }
    endSeg("");
    return items;
  };
  return run("");
}

const tidy = (cmd, ps) => render(scan(cmd, ps), "flat");
const bare = (cmd, ps) => render(scan(cmd, ps), "bare");
// \ の入る語は 2 通りに読める (Bash は次の 1 字、Windows の道は区切り)。違う時は \ を残した形を次の行に足す (見張りは両方で回る)
const plain = (cmd, ps) => { const it = scan(cmd, ps), a = render(it, "plain"), b = render(it, "plain2"); return a === b ? a : a + "\n" + b; };

// ---- 区切りの頭 (環境の変数と包みを飛ばした、打つコマンドの名前) ----
const WRAP = /^(sudo|env|command|exec|nohup|time|nice|winpty|busybox|xargs|timeout|npx|pnpx|bunx|shx|call|start|builtin|then|do|else|elif|if|while|until|!|\{)$/;
function head(ws) {
  let k = 0, xargs = false, xrep = null; // xrep = xargs の置き換えの語 (-I{}・-I <語>・-i・--replace(=<語>)、1215-R3-4)
  const env = {};
  for (; k < ws.length; k++) {
    const t = ws[k].t, m = /^(?:\$env:)?([A-Za-z_]\w*)=([\s\S]*)$/.exec(t);
    if (m && /^(?:\$env:)?[A-Za-z_]\w*=/.test(ws[k].raw)) { env[m[1]] = m[2]; continue; }
    const b = baseName(t);
    if (WRAP.test(b)) {
      if (b === "xargs") xargs = true;
      while (ws[k + 1] && /^-/.test(ws[k + 1].t)) {
        k++;
        const m = b === "xargs" ? /^(?:-I(.*)|-i(.*)|--replace(?:=(.*))?)$/.exec(ws[k].t) : null;
        if (m) xrep = m[1] != null ? m[1] || (ws[k + 1] || {}).t || "{}" : m[2] || m[3] || "{}";
        if (b === "xargs" && /^-[naIPdLsE]$/.test(ws[k].t)) k++;
      }
      if (b === "timeout" && ws[k + 1] && /^\d/.test(ws[k + 1].t)) k++;
      continue;
    }
    if (/^(pnpm|npm|yarn)$/.test(b) && ws[k + 1] && /^(exec|dlx|x)$/.test(ws[k + 1].t)) { k++; continue; }
    if (/^(foreach-object|foreach|%|where-object|\?)$/.test(b) && ws[k + 1] && ws[k + 1].t === "{") { k++; continue; } // PowerShell の ForEach-Object { <コマンド> }
    break;
  }
  return { name: ws[k] ? baseName(ws[k].t) : "", word: ws[k] || null, rest: ws.slice(k + 1), env, xargs, xrep, wrapped: k > 0 };
}

// 引用符の中が字 (動かない) と見てよい区切り: 読む・出すだけの道具で、管の先もそうで、中で動く物が無く、書く先が記録や紙の時だけ (1215-A2-21)
const DATA = /^(grep|egrep|fgrep|rg|cat|head|tail|less|more|wc|sort|uniq|cut|tr|echo|printf|findstr|select-string|sls|get-content|type|write-output|write-host|tee|set-content|add-content|out-file|true|jq|ls|dir)$/;
const RO_GIT = /^(log|show|diff|grep|blame|status|shortlog|rev-list|rev-parse|ls-files|ls-tree|cat-file|describe|name-rev|merge-base|show-ref|for-each-ref|whatchanged|count-objects)$/;
const DATA_FILE = /(\.(log|txt|md|json|jsonl|csv|tsv|out|tmp|patch|diff|html|ya?ml)|[\\/]dev[\\/]null)$|^(nul|\$null)$/i;
const SHELL = /^(bash|sh|zsh|dash|ksh|pwsh|powershell|cmd|node|deno|bun|python[\d.]*|py|perl|ruby|php|iex|invoke-expression|xargs|source|eval|\.|wsl|ssh)$/;
// 1215-R1-5: 字の式・道具の一覧に無い「書く道具」を語で読む。返り = 書く先の語の並び (書かなければ null)。
//   エディタ (vim -es・ex・ed = 残りの語の全部)・uniq <元> <先>・wget (-O - でなければ)・gzip の類 (-c・-k でなければ元を置き換える)・
//   出し先の旗 (-o <先>・--out… / --output…(=)<先>・-OutFile / -Destination <先> = sort・curl・tsc・esbuild・iwr など道具を問わない。読む・並べるだけの道具の -o は旗でない)
const EDITOR = /^(vi|vim|nvim|ex|ed|red|emacs|nano|pico)$/, ZIP = /^(gzip|gunzip|bzip2|bunzip2|xz|unxz|lzma|compress|uncompress)$/;
const NO_O = /^(grep|egrep|fgrep|rg|ag|ack|ls|dir|ps|find|git|cat|head|tail|wc|cut|tr|echo|printf|sed|awk|node|pnpm|npm|npx|yarn|stat|du|df|netstat|tasklist|jq|python[\d.]*|py)$/;
const OUT_LONG = /^(?:--?out(?:put)?(?:[-_]?(?:file|dir|document|path))?|--?dest(?:ination)?(?:path)?|--target-directory)(?:[=:](.*))?$/i;
function toolOut(info) {
  const n = info.name, t = info.rest.map((w) => w.t), plain = t.filter((x) => !/^-/.test(x));
  let out = [];
  if (EDITOR.test(n)) out = plain;
  else if (ZIP.test(n)) out = t.some((x) => /^-[a-zA-Z]*[cklt]|^--(stdout|to-stdout|keep|list|test)/.test(x)) ? [] : plain;
  else if (n === "uniq") out = plain.slice(1, 2);
  else if (n === "wget" && !t.some((x) => x === "--spider")) out = plain;
  t.forEach((x, k) => {
    const m = OUT_LONG.exec(x);
    if (m) out.push(m[1] != null ? m[1] : t[k + 1] || "");
    else if (/^-[a-zA-Z]*[oO]$/.test(x) && !NO_O.test(n)) out.push(t[k + 1] || "");
  });
  // wget -O - ・curl -o - は画面に出すだけ
  if (/^(wget|curl)$/.test(n) && t.some((x, k) => /^-[a-zA-Z]*[oO]-$/.test(x) || (/^(-[a-zA-Z]*[oO]|--output(-document)?)$/.test(x) && t[k + 1] === "-") || /^--output(-document)?=-$/.test(x))) return null;
  out = out.filter((x) => x && !/^(-|\/dev\/null|nul|\$null)$/i.test(x));
  return out.length ? out : null;
}
/** 字 (区切り 1 つ分でも丸ごとでも) の中の書く道具の書く先 (引用符の中のコマンド・包みの先も読む) */
const toolOuts = (text, ps) => { const out = []; walk(String(text), { ps: !!ps }, (info) => { out.push(...(toolOut(info) || [])); return null; }); return out; };
// 書く先の語: > ・>> の向け先と、tee・Set-Content の類の引数。引用符の中のコマンド (bash -c '… > r.txt') は > を語として読むので、> の次の語・>名前 の形も先 (1215-R3-6)
const outsOf = (info) => info.all.filter((w) => w.redir && /^>/.test(w.redir)).map((w) => w.t)
  .concat(/^(tee|set-content|add-content|out-file)$/.test(info.name) ? info.rest.filter((w) => !/^-/.test(w.t)).map((w) => w.t) : [])
  .concat(info.all.flatMap((w, k) => (w.q || w.esc || w.redir ? [] : /^\d*>>?$/.test(w.t) ? [(info.all[k + 1] || {}).t || ""] : (/^\d*>>?([^>&].*)$/.exec(w.t) || []).slice(1))));
function isData(info) {
  if (info.fed || info.wrapped || info.seg.subs.length || info.all.some((w) => w.sub) || toolOut(info)) return false;
  if (!outsOf(info).every((o) => DATA_FILE.test(o))) return false;
  if (DATA.test(info.name)) return true;
  const t = info.rest.map((w) => w.t);
  if (info.name === "git" && info.git) return RO_GIT.test(info.git.sub) && !info.git.cfg.length && !t.some((x) => /^(-O|--open-files-in-pager|--output|--ext-diff|--textconv)/.test(x));
  if (info.name === "sed") return t.includes("-n") && !t.some((x) => /^-[a-zA-Z]*i|^--in-place/.test(x)) && t.filter((x) => !x.startsWith("-")).slice(0, 1).every((x) => /^(\d+|\$)?(,(\+?\d+|\$))?p$/.test(x));
  return false;
}

// 1215-R3-6: 字を書いて同じコマンドで食わせる形 (echo "<コマンド>" > r.txt; bash r.txt・| tee r.txt; sh r.txt・bash < r.txt・eval "$(cat r.txt)"・xargs -a r.txt・git apply r.patch)。
//   書いた先の名前を、動かす道具 (シェル・通訳・xargs・patch・git apply / am・名前が変数や $( ) のコマンド) の語・< の先・管の前・中で動く物が食う時は、その管の区切りを字なだけと見ない。
//   名前の読めない先 (> $f) と、名前の読めない台本の語 (bash $f・eval "$x") も食うと見る。glob の語 (bash r.*) は書いた先の名前に当たる時だけ。
//   返り = 食わせる管の区切りの集まり (walk と inners が、echo・printf・tee の語と heredoc の中身をコマンドとして読む)
const OPEN = /[*?[$`]/, tailName = (t) => String(t).replace(/^.*[\\/]/, "");
function fedSegs(items) {
  const pipes = [];
  const flat = (its) => { let cur = null; for (const it of its) { if (it.seg) { const ws = wordsOf(it.seg); if (!cur) pipes.push((cur = [])); cur.push({ seg: it.seg, ...head(ws), git: gitCall(ws), all: it.seg.parts.filter((p) => p.w).map((p) => p.w) }); it.seg.subs.forEach(flat); } else if (it.sep != null && !/^\|&?$/.test(it.sep)) cur = null; } };
  flat(items);
  const deep = (seg) => seg.parts.filter((p) => p.w && !(p.w.redir && /^>/.test(p.w.redir))).map((p) => p.w).concat(seg.subs.flatMap((its) => its.filter((it) => it.seg).flatMap((it) => deep(it.seg))));
  let text = "", wild = false, any = false;
  const globs = [], script = (w) => { const b = tailName(w.t); if (/^-/.test(w.t) || !OPEN.test(b)) return; if (/[$`]/.test(b)) wild = true; else try { globs.push(new RegExp("^" + b.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i")); } catch { wild = true; } };
  for (const pipe of pipes) pipe.forEach((x, k) => {
    const odd = !!x.word && (x.word.sub || /^\$/.test(x.word.t)), every = odd || x.xargs || /^(eval|source|\.|patch|iex|invoke-expression)$/.test(x.name) || (x.git && /^(apply|am)$/.test(x.git.sub));
    if (!every && !SHELL.test(x.name)) return;
    any = true;
    for (const w of pipe.slice(0, k + 1).flatMap((p) => deep(p.seg))) text += w.t + "\n";
    // 台本として食う語: 管の前の語・< の先・中で動く物の語・自分の語 (eval・source・xargs・git apply は全部、bash・node などは頭の 1 つ = 台本。台本の字 -c "…" は除く)
    const own = x.rest.filter((w) => !/^-/.test(w.t) && !(w.q && !w.sub && /\s/.test(w.t)));
    [...pipe.slice(0, k).flatMap((p) => deep(p.seg)), ...x.all.filter((w) => w.redir), ...x.seg.subs.flatMap((its) => its.filter((it) => it.seg).flatMap((it) => deep(it.seg))), ...(odd ? [x.word] : []), ...(every ? own : own.slice(0, 1))].forEach(script);
  });
  const out = new Set();
  if (any) for (const pipe of pipes) if (pipe.some((x) => outsOf(x).some((o) => { const b = tailName(o); return !b || OPEN.test(b) || wild || text.includes(b) || globs.some((g) => g.test(b)); }))) pipe.forEach((x) => out.add(x.seg));
  return out;
}

/** 区切りを順に fn へ。info = { name, rest, words, all, git, env, genv, xargs, dir (その時の場所、分からなければ null)・dirs (dir と、cd が動かなかった時の場所)・moves (今の場所を言い切れない印)・
 *  up (引用符の中のコマンド・$( ) の外の区切り), data, pipe, depth, nested, seg }。fn が返した最初の物を返す。場所の追い方は隣の place-read.cjs (1215-R5-2・1215-R5-3) */
function walk(cmd, o, fn) {
  const ps = !!o.ps, place = require(path.join(__dirname, "place-read.cjs")), lost = place.lostText(cmd);
  let hit = null;
  const go = (items, dirs0, depth, f) => {
    let pipe = [];
    const of = new Map(), fed = f.fed || fedSegs(items);
    for (const it of items) {
      if (it.seg) { const ws = wordsOf(it.seg), info = { seg: it.seg, words: ws, all: it.seg.parts.filter((p) => p.w).map((p) => p.w), ...head(ws), git: gitCall(ws), depth, nested: !!f.nested, ps, pipe, fed: fed.has(it.seg), up: f.up || null }; pipe.push(info); of.set(it.seg, info); }
      else if (it.sep != null && !/^\|&?$/.test(it.sep)) pipe = [];
    }
    let genv = { ...(f.genv || {}) };
    const tr = place.tracker({ resolveAt, longName, homeDir, oddHead }, dirs0, ps, lost);
    for (const [k, it] of items.entries()) {
      if (it.sep != null) tr.sep(it.sep);
      if (!it.seg) continue;
      const info = of.get(it.seg);
      tr.enter(info);
      const dirs = info.dirs;
      // GIT_DIR・GIT_WORK_TREE・GIT_INDEX_FILE (別の index の read-tree を通す、監査 12-26 AU-21 H3) は、前の区切りで決めた物 (export・$env:) とこの区切りの頭の物
      const text = render([it], "plain"), gv = [...text.matchAll(/(?:^|[\s:])(GIT_DIR|GIT_WORK_TREE|GIT_INDEX_FILE)\s*=\s*["']?([^\s"';&|]+)/g)];
      info.genv = { ...genv, ...Object.fromEntries(gv.map((m) => [m[1], m[2]])) };
      if (gv.length && !info.git) genv = info.genv;
      if (info.data === undefined) { const d = info.pipe.every(isData); info.pipe.forEach((p) => (p.data = d)); }
      if (!f.subsOnly && !hit) hit = fn(info) || null;
      for (const inner of it.seg.subs) go(inner, dirs, depth, { genv, fed, up: info });
      if (depth < 4 && !f.subsOnly) {
        const sh = SHELL.test(info.name) ? info.name : (info.pipe.slice(info.pipe.indexOf(info) + 1).find((p) => SHELL.test(p.name)) || {}).name || (info.fed ? "bash" : undefined);
        for (const doc of it.seg.docs) {
          if (sh) go(scan(doc.body, false, !/^(bash|sh|zsh|dash|ksh)$/.test(sh)), dirs, depth + 1, { genv, nested: true, up: info });
          else if (!doc.quoted) go(scan(`"${doc.body.replace(/"/g, '\\"')}"`), dirs, depth + 1, { genv, subsOnly: true }); // 引用符の無い heredoc は中の $( )・` ` が動く
        }
        if (!info.data) for (const w of info.all) if (w.q && !w.msg && /\s/.test(w.t) && (!w.redir || SHELL.test(info.name) || (info.fed && w.redir === "<<<"))) go(scan(w.t, ps, true), dirs, depth + 1, { genv, nested: true, up: info });
        // 1215-R3-6: 食わせる字の echo・printf は、語を並べた形でもコマンドとして読む (引用なしの echo rm -rf <先> > r.txt; bash r.txt)
        if (info.fed && SAY.test(info.name)) go(scan(info.rest.map((w) => w.t).join(" "), ps, true), dirs, depth + 1, { genv, nested: true, up: info });
      }
      tr.leave(info, (items[k + 1] || {}).sep); // cd の先を次の区切りへ (管の中・かっこの中の cd は外へ出さない。1215-A2-05)
    }
  };
  go(o.items || scan(cmd, ps), [o.cwd ? winPath(o.cwd) : null], 0, {});
  return hit;
}

/** bare と同じ字で、字なだけの区切り (isData) の echo・printf・Write-Output・Write-Host の引用の語を "" にした物 (1215-R2-9: 頼みの紙に手順の字を書くだけの printf を、守る名前と書く言葉の字で止めない)。
 *  触らない物: 向け先の語・管の先が字なだけでない区切り (| bash)・中で動く物・向け先の名前が同じコマンドのほかの所に出る時 (> r.txt; bash r.txt) */
const SAY = /^(echo|printf|write-output|write-host)$/;
function quiet(cmd, ps) {
  const items = scan(cmd, ps), top = new Set(items.filter((it) => it.seg).map((it) => it.seg)), flat = render(items, "flat");
  walk(cmd, { ps, items }, (info) => {
    if (!top.has(info.seg) || !info.data || !SAY.test(info.name)) return null;
    const outs = info.all.filter((w) => w.redir && /^>/.test(w.redir)).map((w) => w.t.replace(/^.*[\\/]/, ""));
    if (outs.every((n) => n && flat.split(n).length === 2)) for (const w of info.rest) if (w.q && !w.sub && !w.redir && !w.msg) w.msg = true;
    return null;
  });
  return render(items, "bare");
}

/** 中で動く物を別の行として返す ($(cat …) だけの物は読むだけなので除く)。tagged = { text, code } で返す (code = シェルでない通訳 node・python に食わせる台本の字) */
const REAL_SHELL = /^(bash|sh|zsh|dash|ksh|pwsh|powershell|cmd|iex|invoke-expression|xargs|source|eval|\.|wsl|ssh)$/;
function inners(cmd, ps, tagged) {
  const out = [], put = (text, code) => out.push(tagged ? { text, code } : text);
  const go = (items, depth, fed0) => {
    const fed = fed0 || fedSegs(items);
    items.forEach((it, k) => {
      if (!it.seg) return;
      for (const inner of it.seg.subs) {
        const names = inner.filter((x) => x.seg).map((x) => head(wordsOf(x.seg)).name).filter(Boolean);
        if (!(names.length === 1 && names[0] === "cat")) put(render(inner, "bare"), false);
        go(inner, depth, fed);
      }
      if (depth > 3) return;
      const h = head(wordsOf(it.seg));
      // 1215-R3-6: 食わせる字 (echo "<コマンド>" > r.txt; bash r.txt) の引用の語と、echo・printf の語を並べた形は中で動く物
      if (fed.has(it.seg)) {
        for (const p of it.seg.parts) if (p.w && p.w.q && !p.w.msg && /\s/.test(p.w.t) && (!p.w.redir || p.w.redir === "<<<")) put(p.w.t, false);
        if (SAY.test(h.name)) put(h.rest.map((w) => w.t).join(" "), false);
      }
      // 管の頭の echo・printf が出す語は、xargs の先の道具の引数になる (echo <守る名前> | xargs sed -i …)
      if (h.xargs) { let j = k; while (j > 0 && (items[j - 1].seg || /^\|&?$/.test(items[j - 1].sep || ""))) j--; const h0 = j < k && items[j].seg ? head(wordsOf(items[j].seg)) : null; if (h0 && SAY.test(h0.name)) put(`${render([it], "bare")} ${h0.rest.map((w) => w.t).join(" ")}`, false); }
      // この区切りか、管の先がシェル・node なら heredoc の中身は動く (1215-A2-12 の cat <<'SH' | bash)
      const shOf = (seg) => { const n = head(wordsOf(seg)).name; return SHELL.test(n) ? n : ""; };
      let sh = shOf(it.seg);
      for (let j = k + 1; !sh && j < items.length && (items[j].seg || /^\|&?$/.test(items[j].sep || "")); j++) if (items[j].seg) sh = shOf(items[j].seg);
      if (!sh && fed.has(it.seg)) sh = "bash";
      for (const doc of it.seg.docs) {
        if (sh) { put(doc.body, !REAL_SHELL.test(sh)); go(scan(doc.body, false), depth + 1); }
        else if (!doc.quoted) go(scan(`"${doc.body.replace(/"/g, '\\"')}"`), depth + 1);
      }
    });
  };
  go(scan(cmd, ps), 0);
  return out;
}

// 8.3 の短い名 (EXILED~1) の入る道を実の名に (在る所まで解き、無い尻はそのまま)
function longName(r) {
  let h = r;
  const tail = [];
  for (let n = 0; n < 40; n++) {
    try { return [slash(fs.realpathSync.native(h)).replace(/\/+$/, ""), ...tail].join("/"); } catch {}
    const k = h.lastIndexOf("/");
    if (k <= 2) break;
    tail.unshift(h.slice(k + 1)); h = h.slice(0, k);
  }
  return r;
}
// 道を解く: ~・$HOME・$TEMP・/c/… ・長い道の頭を開き、dir から見た絶対の道に (.. も畳む)。8.3 の短い名は実の名に。読めない ($X が残る・dir が分からない相対・解けない装置の道 \\?\GLOBALROOT…) は null
//   1215-R3-1・1215-R3-5: ~+ は今の場所、~<家の名前> は家。ほかの ~… (~- ・知らない名前) と /proc/… (cygdrive の外) は解けない = null
function resolveAt(dir, p) {
  const home = homeDir(), tmp = slash(os.tmpdir());
  let t = devPath(String(p).replace(/^["']|["']$/g, ""));
  const tl = /^~([^\\/]+)(?=[\\/]|$)/.exec(t);
  if (tl) { const to = tl[1] === "+" ? dir : tl[1].toLowerCase() === home.replace(/\/+$/, "").split("/").pop().toLowerCase() ? home : null; if (!to) return null; t = to + t.slice(tl[0].length); }
  t = t
    .replace(/^~(?=[\\/]|$)/, home)
    .replace(/^(?:\$\{?(?:env:)?(?:HOME|USERPROFILE)\}?|%USERPROFILE%)(?=[\\/]|$)/i, home)
    .replace(/^(?:\$\{?(?:env:)?(?:TEMP|TMP|TMPDIR)\}?|%TE?MP%)(?=[\\/]|$)/i, tmp);
  if (dir) t = t.replace(/^(?:\$\{?PWD\}?|\$\(pwd\)|%CD%|\$\((?:Get-Location|gl)\))(?=[\\/]|$)/i, dir);
  if (/[$`]|%\w+%/.test(t) || /^\/\/[?.]\//.test(t)) return null;
  t = winPath(t);
  if (/^\/proc(?:\/|$)/i.test(t) || (!/^(?:[A-Za-z]:|\/)/.test(t) && !dir)) return null;
  const r = slash(path.resolve(dir || "/", t));
  return (/~\d/.test(r) ? longName(r) : r).replace(/\/+$/, "");
}
// Edit / Write の道の実の形 (1215-R1-1・1215-R1-6): 長い道の頭を剥ぐ・.. を畳む・末の . と空白・::$DATA を落とす・8.3 の短い名は実の名に
const tidySeg = (p) => p.split("/").map((x) => x.replace(/::\$data$/i, "").replace(/[. ]+$/, "")).join("/");
function filePath(p) {
  const a = tidySeg(slash(path.resolve(winPath(String(p || "").replace(/^["']|["']$/g, "")))));
  return /~\d/.test(a) ? tidySeg(longName(a)) : a;
}

// 区切り (; & | 改行) は引用符の外だけで切る。\ の次の 1 字は飛ばす (echo \" ; cmd ; echo \" の中を 1 つの字と読んでいた、1215-A2-12)。読み方が割れる時は両方の区切りを返す
function splitOutside(s) {
  const str = String(s);
  const cut = (esc) => {
    const out = [];
    let cur = "", q = "";
    for (let k = 0; k < str.length; k++) {
      const ch = str[k];
      if (esc && ch === "\\" && q !== "'" && k + 1 < str.length) { cur += ch + str[++k]; continue; }
      if (q) { if (ch === q) q = ""; cur += ch; }
      else if (ch === '"' || ch === "'") { q = ch; cur += ch; }
      else if (/[;&|\n]/.test(ch)) { if (cur.trim()) out.push(cur); cur = ""; }
      else cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out;
  };
  const a = cut(true), b = cut(false);
  return a.concat(b.filter((x) => !a.includes(x)));
}

// 読むだけの区切り。中で動く物 ($( )・` `・<( ) >( )・awk の system( ) があれば読むだけと見ない (1215-A2-12)。node --check <1 つ> は構文を見るだけ (1215-A2-24)
const RO = /^\s*(?:git(?:\.exe)?\s+(?:(?:-C\s+(?:"[^"]+"|'[^']+'|\S+)|--no-pager|-P|--no-optional-locks)\s+)*(?:show|log|grep|diff|blame|status)\b|(?:grep|rg|cat|head|tail|less|wc|awk|echo|Select-String|Get-Content|type|findstr)\b|sed\s+-n\b|node(?:\.exe)?\s+(?:--check|-c)\s+(?:"[^"]+"|'[^']+'|[^\s"'-]\S*)\s*$)/i;
const readOnly = (s) => RO.test(s) && !/\$\(|`|[<>]\(|\bsystem\s*\(/.test(s) && !/^\s*git\b.*\s-c\s/.test(s); // git -c <設定> は pager などを差せるので読むだけと見ない

// 書き換えの語を探す字 (G-48)。台本を「回すだけ」(node <台本> 引数) の引数と、書く言葉の無い node -e は語に数えない (1215-A1-01 の bump-version.mjs patch・1215-D-15)
const JS_WRITE = /\b(?:write|append|copy|cp|rm|rmdir|unlink|rename|truncate|mkdir|symlink|link|chmod|chown|utimes|createWriteStream|open)\w*\s*\(|child_process|\bexec\w*\s*\(|\bspawn\w*\s*\(|\bfork\s*\(|\beval\s*\(|\bFunction\s*\(|\bimport\s*\(|\brequire\s*\(\s*[^'"`\s]|process\.binding|\.promises\b|fs\/promises|\bfs\s*\[/;
function verbText(seg) {
  const s = String(seg);
  // 1215-R1-4: 旗は - の後ろに字 (読み方は 1 通り)。前の --?[\w-]+ は --a を 2 通りに読めて、旗を並べると倍々に遅くなった
  const run = /^(\s*node(?:\.exe)?\s+(?:--(?!eval|print|require|import|loader|experimental-loader)[\w-]+(?:=\S+)?\s+)*(?:"[^"]+"|'[^']+'|[^\s"'-]\S*)\.(?:mjs|cjs|js)["']?)((?:\s+(?:-[\w-]+(?:=[\w.,:\/-]*)?|[A-Za-z][\w-]*))+)\s*$/.exec(s.replace(/\s2>(?:&1|\s*\/dev\/null)?\s*$/, "")); // 末の 2>&1 (& で切れて 2> が残る形も)・2>/dev/null は引数の続きと同じ (12-27 版上げ)
  if (run) return run[1];
  const ev = /^\s*node(?:\.exe)?\s+(?:-[ep]|--eval|--print)\s+("(?:[^"\\]|\\.)*"|'[^']*')(?:\s+[^\s;&|<>]+)*\s*$/.exec(s);
  if (ev && !JS_WRITE.test(ev[1])) return "";
  return s;
}

// 同じコマンドの中で決めた変数 (Bash の R=… / G="git -C …"、PowerShell の $W = "…") を中身に置き換える。
// 11-06 の c3c16a66c・fae097c1e は「R=<worktree>; git -C $R commit」で、見張りが $R を場所と読めず golden を回さずに通した
function expandVars(cmd) {
  const vars = {};
  const sub = (s) => s.replace(/\$\{?([A-Za-z_]\w*)\}?/g, (m, n) => (n in vars ? vars[n] : m));
  // 1215-R5-4: 開きの入れ子 (a=$b$b; b=$c$c …) で倍々にしない = 長くなった値は追わない・開いた字が長くなりすぎたら元の字のまま
  for (const m of cmd.matchAll(/(?:^|[;&|\n]\s*)(?:export\s+)?\$?([A-Za-z_]\w*)\s*=\s*("[^"]*"|'[^']*'|[^\s;&|]+)/g)) {
    const v = sub(m[2].replace(/^["']|["']$/g, ""));
    if (v.length > 4000) delete vars[m[1]]; else vars[m[1]] = v;
  }
  if (!Object.keys(vars).length) return cmd;
  const out = sub(cmd);
  return out.length > cmd.length * 20 + 20000 ? cmd : out;
}

module.exports = { longName, scan, render, tidy, bare, quiet, plain, inners, walk, gitCall, head, wordsOf, splitOutside, readOnly, verbText, toolOut, toolOuts, expandVars, resolveAt, filePath, winPath, devPath, oddHead, slash, homeDir, baseName, clean, SHELL, REAL_SHELL };
