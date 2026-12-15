// own-write.cjs — 持ち場 (G-41) の部品 (exiledesk-guard.cjs・tree-checks-guard.cjs から呼ぶ)。
// realPath … 道の実の形 (8.3 の短い名前・junction を解く、1215-B-6)
// writeTargets … Bash / PowerShell のコマンドが書く先を字から解く (sed -i・cp・mv・rm・tee・> ・git checkout / restore・node -e / python -c の書く呼び、1215-B-4)。
//   返り = 絶対の道か、頭の分からない道の「src/…」からの残り。台本のファイルの中身 (node x.mjs) と字で追えない組み立ては読まない
// commitFiles … git commit に入るファイル (-- なしの道・フォルダーの add・cwd が下の時の相対、1215-B-5)
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const org = require(path.join(__dirname, "org-guard.cjs"));
const fixonly = require(path.join(__dirname, "fixonly.cjs"));
const cr = require(path.join(__dirname, "cmd-read.cjs"));

const slash = (p) => String(p).replace(/\\/g, "/");
const winPath = (p) => cr.winPath(String(p).replace(/^["']|["']$/g, "")); // 長い道の頭も剥ぐ (1215-R1-1)
const DIRS = /(?:^|[\\/])((?:src|server|scripts)[\\/][^\s"'`]*)$/;
const REPO = slash(path.resolve(__dirname, "../..")).replace(/\/+$/, "");
// 1215-R6-1: 字そのままの道が持ち物の表で引ける形 (repo の中の絶対の道・頭の語が根の直下の置き場 = admin/src/…・/tests/scripts/…) なら、その道を返す。
//   途中の src/… だけを抜いて読まない (admin/src/components/… をデザインの src/components/… と読み違えない)。頭が src・server・scripts の道と、根に無い頭の道は null (= 途中の合わせで見る)
function rooted(p) {
  const t = slash(winPath(p));
  if (/^[A-Za-z]:\//.test(t)) return t.toLowerCase().startsWith(`${REPO.toLowerCase()}/`) ? t : null;
  const rel = path.posix.normalize(t.replace(/^(?:\.?\/)+/, "")), first = rel.split("/")[0];
  if (!first || first === ".." || /^(?:src|server|scripts)$/i.test(first)) return null;
  try { return fs.statSync(`${REPO}/${first}`).isDirectory() ? `${REPO}/${rel}` : null; } catch { return null; }
}

function realPath(p) {
  let cur = path.resolve(winPath(p));
  const tail = [];
  for (let i = 0; i < 40; i++) {
    try { return slash(path.join(fs.realpathSync.native(cur), ...tail)); } catch {}
    const up = path.dirname(cur);
    if (up === cur) break;
    tail.unshift(path.basename(cur));
    cur = up;
  }
  return slash(path.resolve(winPath(p)));
}

// 語に分ける。raw = 引用つきのまま、val = 外側の引用を外した中身 (node -e "…" の台本を取り出すため)
function toks(text) {
  return (String(text).match(/(?:[^\s"']+|"(?:[^"\\]|\\.)*"|'[^']*')+/g) || []).map((raw) => {
    if (/^"(?:[^"\\]|\\.)*"$/.test(raw)) return { raw, val: raw.slice(1, -1).replace(/\\(["$`\\])/g, "$1") };
    if (/^'[^']*'$/.test(raw)) return { raw, val: raw.slice(1, -1) };
    return { raw, val: raw.replace(/["']/g, "") };
  });
}
const INTERP = /^(?:node|python[\d.]*|py|perl|ruby|deno|bun)$/i;
const SHELL = /^(?:bash|sh|zsh|pwsh|powershell|cmd)$/i;
const bin = (s) => String(s || "").replace(/^.*[\\/]/, "").replace(/\.(?:exe|cmd)$/i, "");

// ── 台本の字 (node -e・python -c・heredoc) の書く呼び ──
const CALL = /\b((?:write|append|copy)File(?:Sync)?|(?:rm|cp|rmdir|unlink|rename|truncate|open)Sync|createWriteStream|open)\s*\(|\bfs\w*(?:\.promises)?\.(rm|cp|rmdir|unlink|rename|truncate|writeFile|appendFile|copyFile)\s*\(|\.(write_text|write_bytes)\s*\(|\bshutil\.(copy2?|copyfile|copytree|move|rmtree)\s*\(|\bos\.(remove|unlink|rename|replace)\s*\(|\[(?:System\.)?IO\.File\]::(Write\w*|Append\w*|Copy|Move|Delete)\s*\(/g;
const LIT = /^(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1$/;
// かっこの中の引数を上の段のコンマで分ける (start = 開きかっこの次)
function argsAt(code, start) {
  const out = [];
  let depth = 0, q = "", cur = "";
  for (let i = start; i < code.length && i < start + 600; i++) {
    const ch = code[i];
    if (q) { cur += ch; if (ch === "\\") cur += code[++i] || ""; else if (ch === q) q = ""; continue; }
    if (ch === '"' || ch === "'" || ch === "`") { q = ch; cur += ch; }
    else if (ch === "(" || ch === "[" || ch === "{") { depth++; cur += ch; }
    else if (ch === ")" || ch === "]" || ch === "}") { if (depth === 0) { out.push(cur.trim()); return out; } depth--; cur += ch; }
    else if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
// 式を道の字に (字そのもの・字を入れた変数・字のつなぎ)。追えなければ null。open = 追えない部分が混じる
function exprPath(expr, code, depth = 0) {
  const e = String(expr || "").trim();
  if (!e) return null;
  const lit = e.match(LIT);
  if (lit && !/\$\{/.test(lit[2])) return { s: lit[2], open: false };
  if (/^[A-Za-z_$][\w$]*$/.test(e)) {
    if (depth > 3) return null;
    const m = code.match(new RegExp(`(?:^|[\\s;,({])(?:const\\s+|let\\s+|var\\s+)?${e.replace(/\$/g, "\\$")}\\s*=(?!=)\\s*([^;\\n]+)`));
    // 1215-R2-4: 値は上の段のコンマまで (let f = "…", s = fs.readFileSync(f, "utf8") の後ろの決めを道に混ぜない)
    return m ? exprPath(argsAt(m[1], 0)[0].replace(/[,)]\s*$/, ""), code, depth + 1) : null;
  }
  // つなぎ ('a' + b・path.join(a, 'b')・`${a}/b`): 字と、字に追える変数だけを並べる
  const join = /\b(?:join|resolve)\s*\(/.test(e) ? "/" : "";
  const parts = [];
  let open = false;
  for (const m of e.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1|\$\{\s*([A-Za-z_$][\w$]*)\s*\}|(?<![\w$.])([A-Za-z_$][\w$]*)(?![\w$]*\s*[.(])/g)) {
    if (m[1]) {
      if (m[1] === "`") parts.push(m[2].replace(/\$\{\s*([A-Za-z_$][\w$]*)\s*\}/g, (a, id) => { const r = depth > 3 ? null : exprPath(id, code, depth + 1); if (!r) { open = true; return ""; } return r.s; }));
      else parts.push(m[2]);
    } else {
      const r = depth > 3 ? null : exprPath(m[3] || m[4], code, depth + 1);
      if (r) { parts.push(r.s); open = open || r.open; } else open = true;
    }
  }
  if (!parts.length) return null;
  return { s: parts.join(join).replace(/\/{2,}/g, "/"), open: open || /[^\s"'`+,()\w$.{}\\/-]/.test(e.replace(/(["'`])(?:(?!\1)[^\\\n]|\\.)*\1/g, "")) };
}
function codeTargets(code, cwd, add) {
  code = String(code);
  let lost = false;
  const put = (expr) => {
    const r = exprPath(expr, code);
    if (!r) { lost = true; return; }
    add(r.s);
    // 頭が追えない (REPO + '/src/…') 時は「src/…」からの残りで照らす
    const t = r.open && slash(r.s).match(DIRS);
    if (t) { const w = rooted(r.s); if (w) add(w); else add(t[1], null); }
  };
  for (const m of code.matchAll(CALL)) {
    const name = m[1] || m[2] || m[3] || m[4] || m[5] || m[6] || "";
    const a = argsAt(code, m.index + m[0].length);
    if (/^open(Sync)?$/.test(name)) {
      // 書く開き方 (python / node の 'w'・'a'・'x'・'+'、perl の '>'・'>>'・'>道') の時だけ
      const mode = a.slice(1).map((x) => (x.match(LIT) || [])[2]).filter((x) => x != null);
      const perl = mode.find((x) => /^>>?\s*\S/.test(x));
      if (perl) add(perl.replace(/^>>?\s*/, ""));
      else if (mode.some((x) => /^>>?$/.test(x))) put(a[a.length - 1]);
      else if (mode.some((x) => /^[rwaxbt+]*[wax+][rwaxbt+]*$/.test(x))) put(a[0]);
    } else if (/^write_(text|bytes)$/.test(name)) {
      const before = code.slice(Math.max(0, m.index - 200), m.index);
      const recv = before.match(/(?:Path\s*\(\s*([^()]*)\)|([A-Za-z_][\w]*))\s*$/);
      if (recv) put(recv[1] || recv[2]); else lost = true;
    } else if (/^(rename|move|replace|Move)/.test(name)) { put(a[0]); put(a[1]); }
    else if (/^(copy|cp|Copy)/.test(name)) put(a[1]);
    else put(a[0]);
  }
  // 書く先が字で追えない (回しの変数など) 時は、台本の中の src・server・scripts の道の字を全部書く先と数える (止める側)
  if (lost) for (const m of code.matchAll(/(["'`])((?:(?!\1)[^\\\n$]|\\.)*)\1/g)) { const t = slash(m[2]).match(DIRS); if (t) { add(m[2]); const w = rooted(m[2]); if (w) add(w); else add(t[1], null); } }
}

/** Bash / PowerShell のコマンドが書く先 */
function writeTargets(cmd, cwd0, depth = 0, ps = false) {
  const out = [];
  let cwd = winPath(cwd0 || process.cwd());
  // base = null は「src/…」からの残り (頭の分からない道) をそのまま返す
  const add = (p, base = cwd) => {
    let s = winPath(String(p || "").trim());
    if (!s || /^[-$&]|^(?:\/dev\/null|nul|\$null)$/i.test(s)) return;
    if (/[*?[]/.test(s)) s = s.replace(/[^\\/]*[*?[][\s\S]*$/, ""); // glob は当たる前の場所まで
    if (s) out.push(base === null ? slash(s) : slash(path.resolve(base, s)));
  };
  // 差分の紙が変えるファイル (+++ b/<道>) を書く先に数える (git apply・git am・patch)
  const diffFiles = (pf, base) => { try { for (const m of fs.readFileSync(path.resolve(base, winPath(pf)), "utf8").matchAll(/^\+\+\+ (?:b\/)?(\S+)/gm)) if (m[1] !== "/dev/null") add(m[1], base); } catch {} };
  // heredoc: 通訳 (node・python・シェル) に食わせる中身は台本として読む。ほかの中身は読まない
  const docs = [];
  const body = cr.tidy(String(cmd), ps) // 行の継ぎ・注・>| は土台でそろえる
    .replace(/([^\n;&|]*)<<-?\s*(["']?)(\w+)\2([^\n]*)\n([\s\S]*?)\n[ \t]*\3(?=\s|$)/g, (all, head, q, tag, rest, doc) => {
      const who = toks(head).map((t) => bin(t.val)).find((x) => INTERP.test(x) || SHELL.test(x));
      if (who) docs.push({ shell: SHELL.test(who), doc });
      return `${head} ${rest}`;
    })
    .replace(/(?:-m|--message)(?:\s+|=)("(?:[^"\\]|\\.)*"|'[^']*')/g, '-m ""');
  for (const { text } of org.segs(body)) {
    const all = toks(text);
    // 向け先 (> >>) は先に抜く。引用の中の > ・2>&1・>/dev/null は数えない
    const t = [];
    for (let k = 0; k < all.length; k++) {
      const x = all[k];
      const m = /^["']/.test(x.raw) ? null : x.raw.match(/^([^"']*?)>{1,2}([^>]*)$/);
      if (!m || /[=<-]$/.test(m[1])) { t.push(x); continue; }
      const to = m[2] ? m[2].replace(/["']/g, "") : (all[++k] || {}).val || "";
      if (to && !/^&/.test(to)) add(to);
      if (m[1] && !/^[12&]$/.test(m[1])) t.push({ raw: m[1], val: m[1] });
    }
    let i = 0;
    while (i < t.length && (/^(?:nohup|time|exec|command|sudo|env|npx|bunx|\(|\{|&)$/.test(t[i].val) || /^\w+=/.test(t[i].raw))) i++;
    if (/^(?:pnpm|yarn|npm)(?:\.cmd)?$/i.test((t[i] || {}).val || "") && /^(?:exec|dlx|x)$/.test((t[i + 1] || {}).val || "")) i += 2;
    const verb = bin((t[i] || {}).val), v = verb.toLowerCase();
    const args = t.slice(i + 1), vals = args.map((a) => a.val);
    const plain = vals.filter((a) => a && !/^-/.test(a) && !/^\d*</.test(a));
    if (/^(?:cd|pushd|set-location|sl)$/.test(v) && plain[0]) { cwd = path.resolve(cwd, winPath(plain[0])); continue; }
    const flag = (re) => vals.some((a) => re.test(a));
    const after = (re) => { const k = vals.findIndex((a) => re.test(a)); return k >= 0 ? vals[k + 1] : ""; };
    if ((v === "sed" && flag(/^-[a-zA-Z]*i|^--in-place/)) || (v === "perl" && flag(/^-[a-zA-Z]*i/))) plain.forEach((a) => add(a));
    else if (/^(?:tee|rm|del|erase|rmdir|unlink|truncate|remove-item|ri|set-content|add-content|out-file|clear-content|new-item|ni)$/.test(v)) plain.forEach((a) => add(a));
    else if ((/^(?:prettier|biome)$/.test(v) && flag(/^--write$/)) || (v === "eslint" && flag(/^--fix$/))) plain.forEach((a) => add(a));
    else if (/^(?:cp|copy|copy-item|cpi|install|rsync|xcopy|robocopy|ln|mv|move|move-item|mi|ren|rename-item)$/.test(v)) {
      const named = after(/^-(?:Destination|t)$|^--target-directory$/i);
      const dest = named || (v === "robocopy" ? plain[1] : plain.length >= 2 ? plain[plain.length - 1] : "");
      const srcs = plain.filter((a) => a !== dest);
      if (dest) { add(dest); if (v !== "robocopy") srcs.forEach((s) => add(`${slash(winPath(dest)).replace(/\/+$/, "")}/${slash(s).split("/").pop()}`)); }
      if (/^(?:mv|move|move-item|mi|ren|rename-item)$/.test(v)) srcs.forEach((s) => add(s));
    } else if (v === "dd") { const of = vals.find((a) => /^of=/.test(a)); if (of) add(of.slice(3)); }
    else if (v === "curl" || v === "wget") { const o = after(v === "curl" ? /^(?:-o|--output)$/ : /^(?:-O|--output-document)$/); if (o) add(o); }
    else if (v === "git") {
      let base = cwd, k = 0;
      while (k < vals.length && /^-/.test(vals[k])) { if (/^(?:-C|-c)$/.test(vals[k])) { if (vals[k] === "-C") base = path.resolve(base, winPath(vals[k + 1] || "")); k += 2; } else k++; }
      const sub = vals[k] || "", rest = vals.slice(k + 1), paths = rest.filter((a) => a && !/^-/.test(a) && !/^\d*[<>]/.test(a));
      const staged = rest.some((a) => /^(?:--staged|-S|--cached)$/.test(a)) && !rest.some((a) => /^(?:--worktree|-W)$/.test(a));
      if (/^(?:checkout|restore|rm|mv|clean)$/.test(sub) && !staged) paths.forEach((a) => add(a, base));
      else if (/^(?:apply|am)$/.test(sub) && !rest.some((a) => /^--(?:check|stat|numstat|summary)$/.test(a))) paths.forEach((pf) => diffFiles(pf, base));
    } else if (v === "patch" && !flag(/^--dry-run$/)) {
      // 1215-R2-9: patch -p1 -i <差分>・patch < <差分> も、差分の中の道で見る
      const src = after(/^(?:-i|--input)$/) || (vals.find((a) => /^--input=/.test(a)) || "").slice(8) || (text.match(/<\s*(?!<)["']?([^\s"'<>|;&]+)/) || [])[1];
      if (src) diffFiles(src, cwd);
    } else if (INTERP.test(verb)) {
      const k = vals.findIndex((a) => /^(?:-e|-p|-pe|-E|--eval|--print|-c)$/.test(a));
      if (k >= 0 && vals[k + 1]) codeTargets(vals[k + 1], cwd, add);
    } else if (SHELL.test(verb) && depth < 2) {
      const k = vals.findIndex((a) => /^(?:-c|-lc|-Command|\/c)$/i.test(a));
      if (k >= 0 && vals[k + 1]) out.push(...writeTargets(vals.slice(k + 1).join(" "), cwd, depth + 1, /^(?:pwsh|powershell)$/i.test(verb)));
    }
  }
  for (const d of docs) { if (d.shell) { if (depth < 2) out.push(...writeTargets(d.doc, cwd, depth + 1, false)); } else codeTargets(d.doc, cwd, add); }
  return [...new Set(out)];
}

/** git commit に入るファイル (作業場の頭からの相対)。root = commit を打つ場所 (-C の先か cwd) */
function commitFiles(ecmd, root, ps) {
  const re = (sub, f = "") => new RegExp(fixonly.GITP + sub, f);
  const run = (...a) => { try { return execFileSync("git", ["-C", root, ...a], { encoding: "utf8", windowsHide: true, timeout: 5000, maxBuffer: 1 << 24, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
  const rows = (s) => s.split(/\r?\n/).filter(Boolean);
  const top = run("rev-parse", "--show-toplevel").trim();
  const abs = (f) => path.resolve(root, winPath(f));
  // 道は commit を打つ場所から解く (cwd が src の下でも同じ名前に)
  const rel = (f) => { if (!top) return slash(winPath(f)); const r = slash(path.relative(top, abs(f))); return r && !r.startsWith("..") && !path.isAbsolute(r) ? r : slash(abs(f)); };
  const files = new Set(), pending = [];
  const body = org.bare(ecmd, ps);
  const at = body.search(re(String.raw`commit\b`));
  const seg = at >= 0 ? ((org.segs(body.slice(at))[0] || {}).text || "") : "";
  const w = org.words(seg.replace(re(String.raw`commit\b`), ""));
  const VAL = /^(?:--message|--file|--reuse-message|--reedit-message|--template|--author|--date|--cleanup|--fixup|--squash|--trailer|--pathspec-from-file|-[a-zA-Z]*[mFCct])$/;
  // `git commit … -- <道>` と `git commit … <道>` (= --only) はその道だけ入れる。フォルダーは中の書きかけに開く
  const only = [];
  for (let i = 0, dd = false; i < w.length; i++) {
    const t = w[i];
    if (dd) only.push(t);
    else if (t === "--") dd = true;
    else if (/^\d*[<>]/.test(t)) { if (/^\d*[<>]+$/.test(t)) i++; }
    else if (/^-/.test(t)) { if (VAL.test(t)) i++; }
    else only.push(t);
  }
  const names = only.filter(Boolean);
  if (names.length) { names.forEach((f) => files.add(rel(f))); rows(run("diff", "HEAD", "--name-only", "--", ...names.map(abs))).forEach((f) => files.add(f)); }
  else rows(run("diff", "--cached", "--name-only")).forEach((f) => files.add(f));
  const all = /(?:^|\s)(?:-[b-zA-Z]*a[a-zA-Z]*|--all)(?=\s|$)/.test(seg.replace(re(String.raw`commit\b`), ""));
  if (all) rows(run("diff", "HEAD", "--name-only")).forEach((f) => files.add(f));
  // 同じコマンドの中の git add <道> (フォルダーは中の書きかけ・新しいファイルに開く)
  for (const m of body.matchAll(re(String.raw`add\s+([^;&|\n]+)`, "g"))) {
    const adds = org.words(m[1]).filter((a) => a && !a.startsWith("-") && !/^\d*[<>]/.test(a));
    adds.forEach((f) => { files.add(rel(f)); pending.push(winPath(f)); });
    if (adds.length) rows(run("ls-files", "-m", "-o", "-d", "--exclude-standard", "--full-name", "--", ...adds.map(abs))).forEach((f) => files.add(f));
  }
  return { files: [...files], pending, all, amend: /--amend\b/.test(ecmd) };
}

module.exports = { realPath, writeTargets, commitFiles };
