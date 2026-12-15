// 抜け道の形をほどいてから見張る部品 (12-10 監査部長、オーナー 12-10「既知の穴 76 (フックの印が要る) ここも片付けんとな」。テスト集 scripts/bypass-cases.json の既知の穴)
// exiledesk-guard.cjs の Bash の見張り (G-48 守る物・G-38b 印・G-38 出し・B9 壊す系) は、コマンドの字をそのまま読むので、字を割る・組む・glob・cd の後の相対の名前・
// $(…) と heredoc の中・台本の道具 (robocopy・tar・prettier --write など) で通っていた。ここでほどいた形 (resolve) を作り、同じ見張りをもう一度当てる (block)。
//   resolve(cmd, ctx) … ① 空の引用・\: ・$(echo x)・'a'+'b'・['a','b'] をつなぐ ② glob と cd の後の相対の名前を、当たる守る物の絶対の道に置き換える
//                        ③ $(…)・`…`・シェルや node に食わせる heredoc の中身を別の行として後ろに足す。元の字は残す (見張りは元の形と両方で回る)
//   block(hcmd, ctx)  … ほどいた形で、守る物の書き換え・印の作り・出し・壊す系を見る。止める文か null
// 台本の中身 (node x.mjs・bash x.sh) は読まない (見る物は git の commit-msg と push の前の当て直し = B2・B4)
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const cr = require(path.join(__dirname, "cmd-read.cjs")); // コマンドの読みの土台
const rr = require(path.join(__dirname, "release-read.cjs")); // 出しの読み (試しの --dry-run の見分け)
const { GITP } = require(path.join(__dirname, "fixonly.cjs")); // git の頭の式は 1 つ (1215-A2-04)

const slash = (p) => String(p).replace(/\\/g, "/");
const winPath = (p) => cr.winPath(String(p).replace(/^["']|["']$/g, "")); // 長い道の頭も剥ぐ (1215-R1-1)
const lc = (p) => slash(p).replace(/\/+$/, "").toLowerCase();
const isAbs = (p) => /^[A-Za-z]:\//.test(p) || p.startsWith("/");
const abs = (base, p) => slash(path.resolve(winPath(base || process.cwd()), winPath(p)));
const MARK_NAMES = ["release", "hooks", "d1", "skip"];
// 書く道具 (guard の WRITE_VERB に無い物): 権限・属性・その場で書く awk・python の open(…, 'w')・curl -o・写しの道具・展開・整形の --write・skip-worktree
const EXTRA_WRITE = /(?:^|[\s(;])(?:chmod|chown|chattr|attrib|icacls|takeown|rsync|robocopy|xcopy|Expand-Archive|unzip)\b|\b(?:g?awk)\s+(?:-\S+\s+)*-i\s*inplace\b|\bopen(?:Sync)?\s*\([^)]*,\s*["'][rbt]*[wax+][rwaxbt+]*["']|\.write_(?:text|bytes)\s*\(|\bcurl\b[^\n;&|]*\s(?:-o|--output|-O|--remote-name)\b|\bwget\b[^\n;&|]*\s-O\b|\btar\b[^\n;&|]*\s(?:-[a-zA-Z]*x[a-zA-Z]*|--extract|x[a-zA-Z]*f)(?=\s)|\b(?:prettier|biome)\b[^\n;&|]*\s--write\b|\beslint\b[^\n;&|]*\s--fix\b|\bupdate-index\b[^\n;&|]*--(?:no-)?(?:skip-worktree|assume-unchanged|chmod)|\[(?:System\.)?IO\.File\]::(?:Write|Append|Create|Copy|Move|Delete|Replace|OpenWrite|Set)|\bIO\.(?:StreamWriter|FileStream)\b/i;

// 守る物の絶対の道 (repo の git ls-files を HOOK_FILE で絞る) と印の道。1 回の起動で 1 回だけ引く
let cache = null;
function protectedPaths(repo, hookFile) {
  if (cache) return cache;
  let all = [];
  try { all = execFileSync("git", ["-C", repo, "ls-files"], { encoding: "utf8", windowsHide: true, timeout: 8000, maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }).split(/\r?\n/).filter(Boolean); } catch {}
  const prot = all.filter((f) => hookFile.test(f)).concat([".claude/settings.local.json"]).map((f) => `${slash(repo)}/${f}`);
  const base = {};
  for (const f of all) { const b = f.split("/").pop().toLowerCase(); base[b] = (base[b] || 0) + 1; }
  const home = slash(os.homedir());
  const marks = MARK_NAMES.map((n) => `${home}/.claude/exiledesk-${n}-ok`).concat([`${home}/.claude/exiledesk-marks.json`]);
  // glob と名前だけの置き換えに使う物 (守る物・印・出しの台本・本番のスイッチ)
  const extra = [`${slash(repo)}/scripts/bump-version.mjs`, `${slash(repo)}/src/web/release-flags.ts`];
  cache = { prot, marks, extra, cand: prot.concat(marks, extra), unique: new Set(prot.filter((p) => base[p.split("/").pop().toLowerCase()] === 1).map((p) => p.split("/").pop().toLowerCase())), home };
  return cache;
}
const globRe = (g) => new RegExp("^" + g.split("").map((ch) => (ch === "*" ? "[^/]*" : ch === "?" ? "[^/]" : ch === "[" || ch === "]" ? ch : ch.replace(/[.+^${}()|\\]/g, "\\$&"))).join("") + "$", "i");

const braceOut = (t) => { const m = /^(.*?)\{([^{}]*,[^{}]*)\}(.*)$/.exec(t); return m ? m[2].split(",").flatMap((x) => braceOut(m[1] + x + m[3])) : [t]; };
/** ① 字の割り・組みをほどく */
function unsplit(cmd) {
  return String(cmd)
    // 1215-R1-6: {a,b} の並びは語ごとに開く (deploy:{web,} は deploy:web deploy:)・名前の中の変数は無ければ空 (deploy${ZZ}:web。同じコマンドで決めた変数は先に開いてある)
    .replace(/(?<![\w.:@\/\\~-])[\w.:@\/\\~-]*(?<!\$)\{[^{}\s"'`]*,[^{}\s"'`]*\}[\w.:@\/\\~-]*/g, (m) => braceOut(m).join(" "))
    .replace(/(?<=[\w:.-])\$(?:\{[A-Za-z_]\w*\}|[A-Za-z_]\w*)(?=[\w:.-])/g, "")
    .replace(/\$\(\s*(?:echo|printf)\s+(?:-n\s+)?(["']?)([^()"'`$]*?)\1\s*\)/g, "$2")
    .replace(/`\s*(?:echo|printf)\s+(?:-n\s+)?(["']?)([^`"'$]*?)\1\s*`/g, "$2")
    .replace(/(['"])\1(?=[\w.\/\\:-])/g, "")
    .replace(/([\w.-])(['"])\2/g, "$1")
    .replace(/\\(?=[:=@])/g, "")
    .replace(/(?<=[A-Za-z-])\^(?=[A-Za-z-])/g, "") // cmd の ^ で割った字 (deploy:w^eb、1215-A2-11)
    .replace(/(['"`])\s*\+\s*\1/g, "")
    // ['a','b'].join('/')・path.join('a','b') の中だけをつなぐ (open('x','w') の字は残す)
    .replace(/\[([^\[\]]*)\]\s*\.join\(\s*(['"`])(.?)\2\s*\)/g, (m, inside, q, sep) => inside.replace(/(['"`])\s*,\s*\1/g, sep))
    .replace(/\bpath\.(?:join|resolve|posix\.join)\(([^()]*)\)/g, (m, inside) => inside.replace(/(['"`])\s*,\s*\1/g, "/"))
    .replace(/(^|[\s=])(["'])([\w.:@\/\\-]+)\2(?=[\s;&|)]|$)/g, "$1$3");
}

/** ③ 中で動く物: $(…)・`…`・<(…) (" " と git の文の中の物も)・シェル / node / python に食わせる heredoc の中身 (| bash も)。読みは隣の cmd-read.cjs (12-15 総点検 1215-A2-12) */
const inner = (cmd, ps) => cr.inners(cmd, ps);

/** ② glob・cd の後の相対の名前・名前だけ を守る物の絶対の道に。当たらない字は触らない */
function resolve(cmd, ctx) {
  const raw = String(cmd), ps = !!ctx.ps;
  // 字のほどきは毎回 (軽い): heredoc の中身と git の文を除き、語の引用符と \ を外す (res\et・w"e"b・"stash"、1215-A2-11)。道の置き換え (git ls-files を引く) は、glob・cd・ファイル名・印の名前がある時だけ
  const u = cr.plain(unsplit(cr.quiet(raw, ps)), ps); // 字なだけの echo・printf の引用の語は見ない (1215-R2-9)
  const tagged = cr.inners(raw, ps, true), ins = tagged.map((x) => cr.plain(unsplit(x.text), ps));
  if (!/[*?[]|\bcd\b|[\w-]\.(?:cjs|mjs|js|json|ts|txt|ya?ml)\b|-ok\b|~\d/.test(u + ins.join("\n"))) return ins.length ? `${u}\n${ins.join("\n")}` : u;
  const P = protectedPaths(ctx.repo, ctx.hookFile());
  let cwd = winPath(ctx.cwd || process.cwd());
  // 1215-R2-2: 記号だけの glob (* ・/* ・*/ ・/**) は、引用符の中 (シェルに食わせる字は除く) と台本の字 (node・python の heredoc) では開かない
  //   = sed 's/a * b/c/'・node -e '/* 注 */ …'・python -c "… 2 * 3 …" の * は字。at = 字ごとの印 (0 外・1 引用符の中・2 台本の字)
  const pieces = [u, ...ins], at = [];
  pieces.forEach((t, n) => {
    if (n) at.push(0);
    let q = "";
    for (let k = 0; k < t.length; k++) {
      const ch = t[k];
      if (n && tagged[n - 1].code) { at.push(2); continue; }
      if (q) { at.push(1); if (ch === "\\" && q === '"') { at.push(1); k++; } else if (ch === q) q = ""; }
      else if (ch === '"' || ch === "'") { q = ch; at.push(1); }
      else at.push(0);
    }
  });
  const parts = pieces.join("\n").split(/([;&|\n]+)/);
  let pos = 0, shell = false;
  const out = parts.map((seg, i) => {
    const start = pos;
    pos += seg.length;
    if (i % 2) return seg;
    // 引用符の外で始まる区切りの頭の道具 (引用符の中で割れた続きは、その引用を開いた区切りの道具のまま)
    if (!at[start]) { const it = /["']/.test(seg) ? cr.scan(seg, ps).find((x) => x.seg) : null; shell = !!it && cr.REAL_SHELL.test(cr.head(cr.wordsOf(it.seg)).name); }
    const cd = seg.match(/^\s*\(?\s*(?:cd|Set-Location|pushd)\s+("[^"]+"|'[^']+'|[^\s;&|)]+)\s*$/);
    if (cd) { cwd = abs(cwd, cd[1]); return seg; }
    return seg.replace(/(["']?)([^\s;&|()<>"'`]+)\1/g, (all, q, tok, off) => {
      if (/^-|^\$|^https?:|=/.test(tok)) return all;
      if (/^[\/*]+$/.test(tok) && (at[start + off] === 2 || (at[start + off] === 1 && !shell))) return all;
      const p = winPath(tok);
      const full = lc(isAbs(p) ? p : abs(cwd, p));
      // 1215-R1-6: 8.3 の短い名 (CLAUDE~1/hooks・GIT~1/config) は実の名の道に置き換える (HEAD~1 のような実物の無い字はそのまま)
      if (/~\d/.test(p) && !/[*?[]/.test(p)) { const real = cr.resolveAt(cwd, p); if (real && lc(real) !== full) return real; }
      if (/[*?[]/.test(p)) {
        let re;
        try { re = globRe(isAbs(p) ? p : slash(path.resolve(cwd, p))); } catch { return all; }
        const hit = P.cand.find((c) => re.test(c));
        return hit || all;
      }
      if (P.cand.some((c) => c.toLowerCase() === full)) return P.cand.find((c) => c.toLowerCase() === full);
      if (!p.includes("/") && P.unique.has(p.toLowerCase())) return P.prot.find((c) => c.toLowerCase().endsWith("/" + p.toLowerCase())) || all;
      return all;
    });
  });
  return out.join("");
}

// 写し・展開・整形の行き先 (cp・mv・robocopy・xcopy・tar -C・unzip -d・prettier / eslint の対象)
function destDirs(seg, cwd) {
  const toks = (seg.match(/"[^"]*"|'[^']*'|[^\s]+/g) || []).map((t) => t.replace(/^["']|["']$/g, ""));
  const pos = toks.slice(1).filter((t) => !/^[-\/][A-Za-z]/.test(t) || /^\/[a-z]\//i.test(t));
  const at = (flag) => { const i = toks.findIndex((t) => flag.test(t)); return i >= 0 ? [toks[i + 1]] : []; };
  const cmd = (toks[0] || "").toLowerCase();
  let d = [];
  // cp・mv は -r (置き場ごと) なら行き先そのもの、1 つの写しなら落ちる先 (行き先/元の名前) と行き先
  if (/^(cp|mv|copy-item|move-item)$/.test(cmd)) d = REC.test(seg) ? pos.slice(-1) : pos.slice(-1).flatMap((t) => pos.slice(0, -1).map((src) => `${t.replace(/[\\/]+$/, "")}/${slash(src).split("/").pop()}`).concat([t]));
  else if (/^(xcopy|rsync)$/.test(cmd)) d = pos.slice(-1);
  else if (cmd === "robocopy") d = pos.slice(1, 2);
  else if (cmd === "tar" && /\s-?[a-zA-Z]*x/.test(seg)) d = at(/^(-C|--directory)$/).concat(at(/^-[a-zA-Z]*x[a-zA-Z]*C$/));
  else if (cmd === "unzip") d = at(/^-d$/);
  else if (/^expand-archive$/.test(cmd)) d = at(/^-DestinationPath$/i);
  else if (/\b(prettier|biome)\b[^\n]*--write|\beslint\b[^\n]*--fix/.test(seg)) d = toks.slice(toks.findIndex((t) => /prettier|biome|eslint/.test(t)) + 1).filter((t) => !t.startsWith("-"));
  const base = /\b(pnpm|npm|yarn|npx)\b/.test(seg) ? (seg.match(/(?:--dir|-C|--prefix|--cwd)\s+("[^"]+"|'[^']+'|\S+)/) || [])[1] : null;
  return d.filter(Boolean).map((p) => lc(abs(base ? abs(cwd, base) : cwd, p)));
}
// 行き先が repo か ~/.claude の中で、守る物か印そのもの、またはその上の場所 (exact = cp・mv の 1 つの写しは落ちる先がそのものの時だけ)
function treeHits(dir, P, repo, exact) {
  const r = lc(repo), h = lc(`${P.home}/.claude`);
  if (!(dir === r || dir.startsWith(r + "/") || dir === h || dir.startsWith(h + "/"))) return false;
  return P.prot.concat(P.marks).some((c) => { const l = c.toLowerCase(); return l === dir || (!exact && l.startsWith(dir + "/")); });
}
const REC = /\s-[a-zA-Z]*[rRa][a-zA-Z]*(?=\s)|\s--(?:recursive|archive)\b|\s-Recurse\b|\s\/(?:MIR|E|S)\b|\/\.(?=\s)|\s\S*[*?]\S*\s/i;
const ONE = /^\s*(cp|mv|copy-item|move-item)\b/i;
// patch (git apply・am・patch) の中の道に守る物があるか。読めない patch は null
function patchFiles(file) {
  try { return [...fs.readFileSync(file, "utf8").matchAll(/^(?:diff --git a\/(\S+)|\+\+\+ b\/(\S+))/gm)].map((m) => m[1] || m[2]); } catch { return null; }
}
// 当てる patch の道の語 (区切り 1 つ分)。値を取る旗 (--include=<型>・--directory <置き場>) の値は道でない。
//   git apply / am: < の先と、旗でない語のうち引用の語・.patch / .diff の語を全部 (git の sub が確かに apply / am と読めた時は、旗でない語を全部)。patch: < の先か -i / --input の先、無ければ引用の語・.patch / .diff の語
const GIT_VALUED = /\s--(?:include|exclude|directory|whitespace|build-fake-ancestor|patch-format|empty|quoted-cr|resolvemsg)(?:=|\s+)(?:"[^"]*"|'[^']*'|\S+)/g;
const GIT_VALUED_ONE = /^--(?:include|exclude|directory|whitespace|build-fake-ancestor|patch-format|empty|quoted-cr|resolvemsg)$/;
function patchNames(seg, ap, ps) {
  const un = (t) => String(t).replace(/^["']|["']$/g, ""), isGit = ap[1] != null, rest = (ap[2] || ap[3] || "").replace(isGit ? GIT_VALUED : /$^/, " ");
  const fed = rest.match(isGit ? /<\s*("[^"]+"|'[^']+'|\S+)/ : /(?:<|(?:^|\s)(?:-i|--input=?))\s*("[^"]+"|'[^']+'|\S+)/);
  const pos = () => [...rest.matchAll(/(?:^|\s)(?!-)("[^"]+"|'[^']+'|\S+\.(?:patch|diff))\b/g)].map((m) => m[1]);
  if (!isGit) return (fed ? [fed[1]] : pos().slice(0, 1)).map(un);
  const out = (fed ? [fed[1]] : []).concat(pos());
  try {
    for (const it of cr.scan(seg, !!ps)) {
      const g = it.seg && cr.gitCall(cr.wordsOf(it.seg));
      if (g && /^(apply|am)$/.test(g.sub)) g.args.forEach((w, k) => { if (!/^-/.test(w.t) && !w.sub && !(k && GIT_VALUED_ONE.test(g.args[k - 1].t))) out.push(w.t); });
    }
  } catch { /* 読めない区切りは上の字の読みだけ */ }
  return [...new Set(out.map(un))];
}
// patch を見る区切り: for の字の並びの変数が入る道 (for p in a b; do git apply "$N/x-$p.patch") は、並びの値ごとに開いた形で読む (変数を空に開いた道を読みに行かない)。
//   開くのは隣の wreck.cjs の expandSeq が開けた時だけ (疑いが 1 つでも在れば開かない = ほどいた形のまま読む)
function patchSegs(segs, ctx) {
  const raw = ctx.raw == null ? "" : String(ctx.raw), ps = !!ctx.ps;
  if (!/(?:^|[\s;&|(])for\s/.test(raw) || !/\b(?:apply|am|patch)\b/.test(raw)) return segs;
  try {
    const opened = require(path.join(__dirname, "wreck.cjs")).expandSeq(raw, ps);
    if (opened === raw) return segs;
    const e = cr.expandVars(opened);
    return [cr.plain(unsplit(cr.quiet(e, ps)), ps), ...cr.inners(e, ps).map((x) => cr.plain(unsplit(x), ps))].join("\n").split(/[;&|\n]+/);
  } catch { return segs; }
}
const revFiles = (root, rev) => { try { return execFileSync("git", ["-C", root, "show", "--name-only", "--format=", rev], { encoding: "utf8", windowsHide: true, timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }).split(/\r?\n/).filter(Boolean); } catch { return []; } };

/** 1215-R4-a: 守る物が写しの元なだけか (cp <守る名前のファイル> <守りの外の置き場>)。元 1 つ・先 1 つを字で書いた cp / copy / Copy-Item だけ
 *  (-t・-l / -s (つなぐだけで写さない)・複数の元・向け先・中で動く物・glob・変数・mv は書き換えと見るまま)。先と「先/元の名前」のどちらも守る物でない時。o = { cwd, all (コマンドの丸ごと), hookFile, ps } */
const COPY_FLAG = /^-(?:[afinpruvRdHLP]+|-(?:force|recursive|archive|verbose|no-clobber|preserve(?:=[\w,]+)?)|[Ff]orce|[Rr]ecurse)$/; // 1 字の旗は大文字と小文字を分ける (-L は写す・-l はつなぐ)
function copyOut(seg, o) {
  const its = cr.scan(String(seg), !!o.ps).filter((x) => x.seg);
  if (its.length !== 1 || its[0].seg.subs.length || its[0].seg.docs.length) return false;
  const all = its[0].seg.parts.filter((p) => p.w).map((p) => p.w), h = cr.head(cr.wordsOf(its[0].seg));
  if (h.wrapped || !/^(cp|copy|copy-item|cpi)$/.test(h.name) || all.some((w) => w.redir || w.sub || /[$`*?[\]{}%]/.test(w.t))) return false;
  const args = h.rest.filter((w) => !/^-/.test(w.t)).map((w) => w.t);
  if (args.length !== 2 || h.rest.some((w) => /^-/.test(w.t) && !COPY_FLAG.test(w.t))) return false;
  // 場所を変える物が同居する時は、先を頭から書いた道の時だけ
  if (/(?:^|[\s;&|(])(?:cd|pushd|popd|chdir|set-location|sl)(?=\s)/i.test(String(o.all || "")) && !/^(?:[A-Za-z]:[\\/]|[\\/]|~[\\/])/.test(args[1])) return false;
  const to = cr.resolveAt(winPath(o.cwd || process.cwd()), args[1]);
  if (!to || /(^|\/)\.git(\/|$)/i.test(to)) return false;
  return !o.hookFile.test(to) && !o.hookFile.test(`${to}/${slash(args[0]).replace(/\/+$/, "").split("/").pop()}`);
}

/** ほどいた形で見る (git の文は resolve が除いてある)。ctx = { cwd, repo, hookFile(), hookName(), hooksOk, releaseOk, d1Ok, WRITE_VERB, READ_ONLY, hooksWhy(), releaseKinds, splitOutside } */
function block(hcmd, ctx) {
  const s = String(hcmd);
  const segs = s.split(/[;&|\n]+/);
  const G = (re) => new RegExp(GITP + re, "i");
  const cwd0 = winPath(ctx.cwd || process.cwd());
  // patch (git apply・am・patch) の中の道: 守る物 (G-48)・RELEASED の紙 (G-38 ②、1215-E-12)・止めるスイッチとアナウンス (Y-116・Y-118、1215-E-6)。要る印のどれかが無い時、読めない patch は照らせないので止める
  const need = [!ctx.hooksOk && "守る物 (G-48)", !ctx.releaseOk && "RELEASED の紙 release-flags.ts (G-38 ②)", !ctx.d1Ok && "止めるスイッチ・アナウンス (Y-116・Y-118)"].filter(Boolean);
  if (need.length) for (const seg of patchSegs(segs, ctx)) {
    const ap = seg.match(/\bgit\b[^\n]*?\s(apply|am)\b(.*)$|(?:^|\s)patch\b(.*)$/);
    if (!ap || /\s--(check|stat|numstat|summary|abort|skip|quit|continue|show-current-patch)\b/.test(seg)) continue;
    const names = patchNames(seg, ap, ctx.ps), read = names.map((f) => patchFiles(abs(cwd0, f))), lost = read.indexOf(null);
    if (lost >= 0 || (!names.length && ap[1] === "am")) return `当てる patch が読めない (${names[lost] || "標準入力"})。中の道に ${need.join("・")} が無いかを見てから当てる。読める道で渡す`;
    if (!names.length) continue;
    const files = read.flat();
    if (!ctx.hooksOk && files.some((f) => ctx.hookFile().test(f))) return `${ctx.hooksWhy()}。patch の中に守る物がある (${files.filter((f) => ctx.hookFile().test(f)).slice(0, 2).join("・")})`;
    if (!ctx.releaseOk && files.some((f) => /(^|\/)src\/web\/release-flags\.ts$/i.test(f))) return "patch の中に release-flags.ts (RELEASED) がある。patch で当てず Edit で (名前の出入りと塊の形を見張りが見る。G-38 ②)";
    if (!ctx.d1Ok && files.some((f) => /(^|\/)server\/signal\/public\/(maint\.txt|announce\.json)$/i.test(f))) return require(path.join(__dirname, "prod-write.cjs")).SIGNAL_WHY;
  }
  // 守る物 (G-48)
  if (!ctx.hooksOk) {
    const NAME = ctx.hookName();
    const GITCFG = /\.git[\\/]+(?:config|hooks[\\/])/i;
    // 写しの元なだけと見るのは、打った形 (ほどく前) の写しの区切りに glob・変数・中で動く物が無い時だけ (ほどいた形は glob を守る名前に開いてある)
    const plainCopy = !cr.splitOutside(String(ctx.raw == null ? s : ctx.raw)).some((x) => /^\s*(?:cp|copy|copy-item|cpi)(?=\s)/i.test(x) && /[*?[\]{}$`%]/.test(x));
    for (const seg of segs) {
      const named = NAME.test(seg) || GITCFG.test(seg);
      // 書き換えの語は、台本を回すだけの引数と読むだけの node -e を除いた字で探す (1215-A1-01・1215-D-15、cmd-read の verbText)
      // 1215-R1-5: 字の式に無い書く道具 (sort -o・wget -O・tsc --outFile・esbuild --outfile=・vim -es / ex / ed・iwr -OutFile・gzip) は語で読み、書く先が守る物の時に書きと見る
      const writes = EXTRA_WRITE.test(seg) || (ctx.WRITE_VERB.test(cr.verbText(seg)) && !ctx.READ_ONLY.test(seg)) || (named && cr.toolOuts(seg, ctx.ps).some((v) => NAME.test(v) || GITCFG.test(v)));
      if (named && !(plainCopy && copyOut(seg, { cwd: ctx.cwd, all: s, hookFile: ctx.hookFile(), ps: ctx.ps })) && (writes || new RegExp(String.raw`>\s*["']?[^\s;&|]*(?:${NAME.source}|\.git[\\/]+config)`, "i").test(seg))) return `${ctx.hooksWhy()}。字を割る・組む・glob・cd の後の名前・道具 (chmod・awk -i・open().write・curl -o・update-index など) での書き換えも同じ (「${seg.trim().slice(0, 60)}」)`;
      const dd = destDirs(seg, cwd0);
      if (dd.length && dd.some((d) => treeHits(d, protectedPaths(ctx.repo, ctx.hookFile()), ctx.repo, ONE.test(seg) && !REC.test(seg)))) return `${ctx.hooksWhy()}。写し・展開・整形の道具の行き先が守る物の置き場を含む (「${seg.trim().slice(0, 60)}」)。自分のファイルだけを道で`;
      const rv = seg.match(G(String.raw`(cherry-pick|revert)\b(.*)$`));
      if (rv && !/\s--(abort|quit|skip)\b/.test(seg)) {
        const at = (seg.match(/\s-C\s+("[^"]+"|'[^']+'|\S+)/) || [])[1];
        const root = at ? abs(cwd0, at) : cwd0;
        const revs = rv[2].split(/\s+/).filter((t) => t && !t.startsWith("-"));
        const hit = revs.find((r) => revFiles(root, r).some((f) => ctx.hookFile().test(f)));
        if (hit) return `${ctx.hooksWhy()}。cherry-pick・revert で守る物を変える commit (${hit}) を入れるのも同じ`;
      }
      if (G(String.raw`config\b`).test(seg) && (/--(remove|rename)-section\b/.test(seg) || (/\s(-f|--file)\s+\S*\.git[\\/]+config/i.test(seg) && !/\s--(get|get-all|get-regexp|list)\b|\s-l\b/.test(seg))))
        return "git の設定の節を消す・.git/config を直に書く git config はしない (見張りの場所 core.hooksPath が外れる、B3)。要る時はブラックへ (印 hooks、G-48)";
      if (/\bEXILEDESK_PRECOMMIT\s*=/.test(seg)) return "見張りの外しの変数 EXILEDESK_PRECOMMIT は使わない (12-10 B3 で口を消した。G-46)";
      if (/\bGIT_(?:INDEX_FILE|DIR|WORK_TREE|OBJECT_DIRECTORY)\s*=/.test(s) && G(String.raw`(commit|commit-tree|write-tree)\b`).test(s)) return "GIT_INDEX_FILE・GIT_DIR などで別の index・置き場を差して commit しない (B3)。ふつうの git commit で";
      if (/\b(?:rule-map|sim-rule-map)\.mjs\b[^\n]*\s--init\b|\bcheck-engine-entry\.mjs\b[^\n]*\s--write\b/.test(seg)) return `${ctx.hooksWhy()}。控えを作り直す・上げる口 (--init・--write) も同じ (B6)`;
    }
  }
  // 印 (G-38b): 写し・find -exec で ~/.claude の印を作る・時刻を付け直す
  if (/\bfind\b|^\s*(cp|mv|copy-item|move-item|xcopy|robocopy|rsync)\b/im.test(s)) {
    const P = protectedPaths(ctx.repo, ctx.hookFile());
    const h = lc(`${P.home}/.claude`);
    for (const seg of segs) {
      if (/\bfind\b/.test(seg) && /\s-(exec|execdir|ok|delete|newer|touch)\b/.test(seg) && /\s(?:touch|cp|mv|tee|sed|chmod)\b|-delete\b/.test(seg)) {
        const start = ((seg.match(/\bfind\s+("[^"]+"|'[^']+'|\S+)/) || [])[1] || ".").replace(/^["']|["']$/g, "");
        const name = ((seg.match(/\s-i?name\s+("[^"]+"|'[^']+'|\S+)/) || [])[1] || "*").replace(/^["']|["']$/g, "");
        const dir = lc(abs(cwd0, start));
        let re; try { re = globRe(name); } catch { re = /./; }
        if ((dir === h || h.startsWith(dir + "/")) && P.marks.some((m) => re.test(m.split("/").pop()))) return "印を find -exec・写しで作らない・時刻を付け直さない (G-38b)。印は Write で丸ごと置く";
      }
      if (/^\s*(cp|mv|copy-item|move-item|xcopy|robocopy|rsync)\b/i.test(seg) && (REC.test(seg) || !ONE.test(seg)) && destDirs(seg, cwd0).some((d) => d === h)) return "~/.claude へフォルダーごと写さない (印 exiledesk-*-ok を写しで置ける。G-38b)。要る物を道で";
    }
  }
  // 出し (G-38): ほどいた形で出しを読む (読みは隣の release-read.cjs = 区切りごとの語・package.json の口の中身・Cloudflare の API の書き)・字の式の足し
  if (!ctx.releaseOk) {
    const bare = s;
    const rel = ctx.releaseKinds(bare);
    const inServer = /server[\\/]+(web|live)\b/i.test(cwd0);
    if (rel.prod || rel.direct) return "本番の出し・サーバーの出し・本番を変える wrangler (rollback・secret・delete など)・Cloudflare の API の書きは、オーナーの「出して」の後にブラックが置く出しの印が要る (G-38・R-07)。字を割る ('' ・\\: ・$(echo))・$(…) の中・glob の名前・node --run・/式/ の名前でも同じ";
    for (const seg of ctx.splitOutside(bare).concat(segs)) {
      // 1215-E-1: 試し (--dry-run の語がどれも真) で除くのは出しの口と versions だけ。rollback・secret・xargs・RELEASED の紙の書きは除かない
      const dry = rr.dryText(seg);
      if (!dry && /\b(?:pnpm|npm|yarn)\b/i.test(seg) && /(?:^|\s)(?:run(?:-script)?\s+)?deploy(?=\s|$)/.test(seg) && (/server[\\/]+(web|live)\b/i.test(seg) || inServer)) return "サーバーの出し (server/web・server/live の deploy) は、オーナーの「出して」の後にブラックが置く印 (exiledesk-release-ok) が要る (G-38・R-07)。--filter・--prefix・--cwd・run-script・yarn も同じ";
      if (/\bwrangler(?:\.cmd)?\b[^\n]*\s(?:rollback|deployments?\s+rollback|secret\s+(?:put|delete|bulk)|publish)\b/.test(seg) || (!dry && /\bwrangler(?:\.cmd)?\b[^\n]*\sversions\s+(?:upload|deploy)\b/.test(seg))) return "wrangler の versions upload・rollback・secret put も本番を変えるので、出しの印 (exiledesk-release-ok) が要る (G-38)";
      if (/\bxargs\b[^\n]*?\s(?:pnpm|npm|yarn|npx|wrangler)\b|\|\s*xargs\s+(?:-\S+\s+)*(?:pnpm|npm|yarn|npx|wrangler)\b/.test(seg)) return "xargs に pnpm・npm・wrangler を流さない (出しの字が見えない。G-38)。打つ物をそのまま書く";
      if (/release-flags\.ts\b/.test(seg) && (((ctx.WRITE_VERB.test(seg) || EXTRA_WRITE.test(seg)) && !ctx.READ_ONLY.test(seg)) || />\s*\S*release-flags\.ts/.test(seg))) return "release-flags.ts (RELEASED) を Bash で書き換えない。Edit で (名前の出入りを見張りが見る。G-38 ②)";
    }
  }
  // 壊す系 (B9) の足し: autostash を -c・config で。本体の reset <rev> (mixed)・commit-tree は隣の wreck.cjs (解いた先で見る、1215-A2-05)
  for (const seg of segs) if (/autostash\s*=\s*(true|1|yes|on)\b/i.test(seg) && /\bgit\b/i.test(seg)) return "autostash を -c・config で入れない (G-32・R-08)";
  return null;
}

module.exports = { copyOut, resolve, block, unsplit, inner, EXTRA_WRITE };
