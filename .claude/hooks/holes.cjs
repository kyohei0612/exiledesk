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

const slash = (p) => String(p).replace(/\\/g, "/");
const winPath = (p) => slash(String(p).replace(/^["']|["']$/g, "")).replace(/^\/([A-Za-z])(\/|$)/, (s, d, t) => `${d.toUpperCase()}:${t || "/"}`);
const lc = (p) => slash(p).replace(/\/+$/, "").toLowerCase();
const isAbs = (p) => /^[A-Za-z]:\//.test(p) || p.startsWith("/");
const abs = (base, p) => slash(path.resolve(winPath(base || process.cwd()), winPath(p)));
const MARK_NAMES = ["release", "hooks", "d1", "skip"];
// 書く道具 (guard の WRITE_VERB に無い物): 権限・属性・その場で書く awk・python の open(…, 'w')・curl -o・写しの道具・展開・整形の --write・skip-worktree
const EXTRA_WRITE = /(?:^|[\s(;])(?:chmod|chown|chattr|attrib|icacls|takeown|rsync|robocopy|xcopy|Expand-Archive|unzip)\b|\b(?:g?awk)\s+(?:-\S+\s+)*-i\s*inplace\b|\bopen(?:Sync)?\s*\([^)]*,\s*["'][rbt]*[wax+][rwaxbt+]*["']|\.write_(?:text|bytes)\s*\(|\bcurl\b[^\n;&|]*\s(?:-o|--output|-O|--remote-name)\b|\bwget\b[^\n;&|]*\s-O\b|\btar\b[^\n;&|]*\s(?:-[a-zA-Z]*x[a-zA-Z]*|--extract|x[a-zA-Z]*f)(?=\s)|\b(?:prettier|biome)\b[^\n;&|]*\s--write\b|\beslint\b[^\n;&|]*\s--fix\b|\bupdate-index\b[^\n;&|]*--(?:no-)?(?:skip-worktree|assume-unchanged|chmod)/i;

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

/** ① 字の割り・組みをほどく */
function unsplit(cmd) {
  return String(cmd)
    .replace(/\$\(\s*(?:echo|printf)\s+(?:-n\s+)?(["']?)([^()"'`$]*?)\1\s*\)/g, "$2")
    .replace(/`\s*(?:echo|printf)\s+(?:-n\s+)?(["']?)([^`"'$]*?)\1\s*`/g, "$2")
    .replace(/(['"])\1(?=[\w.\/\\:-])/g, "")
    .replace(/([\w.-])(['"])\2/g, "$1")
    .replace(/\\(?=[:=@])/g, "")
    .replace(/(['"`])\s*\+\s*\1/g, "")
    // ['a','b'].join('/')・path.join('a','b') の中だけをつなぐ (open('x','w') の字は残す)
    .replace(/\[([^\[\]]*)\]\s*\.join\(\s*(['"`])(.?)\2\s*\)/g, (m, inside, q, sep) => inside.replace(/(['"`])\s*,\s*\1/g, sep))
    .replace(/\bpath\.(?:join|resolve|posix\.join)\(([^()]*)\)/g, (m, inside) => inside.replace(/(['"`])\s*,\s*\1/g, "/"))
    .replace(/(^|[\s=])(["'])([\w.:@\/\\-]+)\2(?=[\s;&|)]|$)/g, "$1$3");
}

/** ③ $(…)・`…`・シェル / node / python に食わせる heredoc の中身 */
const HEREDOC = /<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g;
const MSG = /(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g;
function inner(cmd) {
  const out = [];
  // heredoc の中身と -m の文は見ない ($(cat <<EOF …) の commit の文で止めない)。$(cat …) も読むだけ
  const bare = String(cmd).replace(HEREDOC, "").replace(MSG, "");
  for (const m of bare.matchAll(/\$\(([^()]*(?:\([^()]*\)[^()]*)*)\)|`([^`]+)`/g)) { const x = m[1] || m[2]; if (!/^\s*cat\b/.test(x)) out.push(x); }
  for (const m of String(cmd).matchAll(/\b(?:bash|sh|zsh|pwsh|powershell|cmd|node|python3?|py|perl|ruby)(?:\.exe)?(?:\s+-\S+)*\s*<<-?\s*["']?(\w+)["']?[^\n]*\n([\s\S]*?)\n\1(?=\s|$)/g)) out.push(m[2]);
  return out;
}

/** ② glob・cd の後の相対の名前・名前だけ を守る物の絶対の道に。当たらない字は触らない */
function resolve(cmd, ctx) {
  const raw = String(cmd);
  // 字のほどきは毎回 (軽い)。道の置き換え (git ls-files を引く) は、glob・cd・ファイル名・印の名前がある時だけ
  const u = unsplit(raw.replace(HEREDOC, ""));
  const ins = inner(raw).map(unsplit);
  if (!/[*?[]|\bcd\b|[\w-]\.(?:cjs|mjs|js|json|ts|txt|ya?ml)\b|-ok\b/.test(u + ins.join("\n"))) return ins.length ? `${u}\n${ins.join("\n")}` : u;
  const P = protectedPaths(ctx.repo, ctx.hookFile());
  let cwd = winPath(ctx.cwd || process.cwd());
  const parts = (ins.length ? `${u}\n${ins.join("\n")}` : u).split(/([;&|\n]+)/);
  const out = parts.map((seg, i) => {
    if (i % 2) return seg;
    const cd = seg.match(/^\s*\(?\s*(?:cd|Set-Location|pushd)\s+("[^"]+"|'[^']+'|[^\s;&|)]+)\s*$/);
    if (cd) { cwd = abs(cwd, cd[1]); return seg; }
    return seg.replace(/(["']?)([^\s;&|()<>"'`]+)\1/g, (all, q, tok) => {
      if (/^-|^\$|^https?:|=/.test(tok)) return all;
      const p = winPath(tok);
      const full = lc(isAbs(p) ? p : abs(cwd, p));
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
const revFiles = (root, rev) => { try { return execFileSync("git", ["-C", root, "show", "--name-only", "--format=", rev], { encoding: "utf8", windowsHide: true, timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }).split(/\r?\n/).filter(Boolean); } catch { return []; } };
const SAFE_DIR = /ExileDesk-preview|[\\/](Temp|tmp|scratchpad)([\\/]|$)/i;

/** ほどいた形で見る。ctx = { cwd, repo, hookFile(), hookName(), hooksOk, releaseOk, WRITE_VERB, READ_ONLY, hooksWhy(), releaseKinds, splitOutside } */
function block(hcmd, ctx) {
  const s = String(hcmd);
  const segs = s.replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "").split(/[;&|\n]+/);
  const G = (re) => new RegExp(String.raw`\bgit\b(?:\s+(?:-C\s+\S+|-c\s+\S+|--\S+))*\s+` + re, "i");
  const cwd0 = winPath(ctx.cwd || process.cwd());
  // 守る物 (G-48)
  if (!ctx.hooksOk) {
    const NAME = ctx.hookName();
    const GITCFG = /\.git[\\/]+(?:config|hooks[\\/])/i;
    for (const seg of segs) {
      const named = NAME.test(seg) || GITCFG.test(seg);
      const writes = EXTRA_WRITE.test(seg) || (ctx.WRITE_VERB.test(seg) && !(ctx.READ_ONLY.test(seg) && !/\$\(|`/.test(seg)));
      if (named && (writes || new RegExp(String.raw`>\s*["']?[^\s;&|]*(?:${NAME.source}|\.git[\\/]+config)`, "i").test(seg))) return `${ctx.hooksWhy()}。字を割る・組む・glob・cd の後の名前・道具 (chmod・awk -i・open().write・curl -o・update-index など) での書き換えも同じ (「${seg.trim().slice(0, 60)}」)`;
      const dd = destDirs(seg, cwd0);
      if (dd.length && dd.some((d) => treeHits(d, protectedPaths(ctx.repo, ctx.hookFile()), ctx.repo, ONE.test(seg) && !REC.test(seg)))) return `${ctx.hooksWhy()}。写し・展開・整形の道具の行き先が守る物の置き場を含む (「${seg.trim().slice(0, 60)}」)。自分のファイルだけを道で`;
      const ap = seg.match(/\bgit\b[^\n]*?\s(apply|am)\b(.*)$|(?:^|\s)patch\b(.*)$/);
      if (ap && !/\s--(check|stat|numstat|summary|abort|skip|quit|continue|show-current-patch)\b/.test(seg)) {
        const rest = ap[2] || ap[3] || "";
        const file = ((rest.match(/(?:<|-i)\s*("[^"]+"|'[^']+'|\S+)/) || rest.match(/(?:^|\s)(?!-)("[^"]+"|'[^']+'|\S+\.(?:patch|diff))\b/) || [])[1] || "").replace(/^["']|["']$/g, "");
        const files = file ? patchFiles(abs(cwd0, file)) : null;
        if (files === null && (file || ap[1] === "am")) return `当てる patch が読めない (${file || "標準入力"})。中の道に守る物 (G-48) が無いかを見てから当てる。読める道で渡す`;
        if (files && files.some((f) => ctx.hookFile().test(f))) return `${ctx.hooksWhy()}。patch の中に守る物がある (${files.filter((f) => ctx.hookFile().test(f)).slice(0, 2).join("・")})`;
      }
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
  // 出し (G-38): ほどいた形で出しを読む・道具の足し
  if (!ctx.releaseOk) {
    const bare = s.replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
    const rel = ctx.releaseKinds(bare);
    const inServer = /server[\\/]+(web|live)\b/i.test(cwd0);
    if (rel.prod || rel.direct) return "本番の出し・サーバーの出しは、オーナーの「出して」の後にブラックが置く出しの印が要る (G-38・R-07)。字を割る ('' ・\\: ・$(echo))・$(…) の中・glob の名前でも同じ";
    for (const seg of ctx.splitOutside(bare).concat(segs)) {
      if (/--dry-run\b/.test(seg)) continue;
      if (/\b(?:pnpm|npm|yarn)\b/.test(seg) && /(?:^|\s)(?:run(?:-script)?\s+)?deploy(?=\s|$)/.test(seg) && (/server[\\/]+(web|live)\b/i.test(seg) || inServer)) return "サーバーの出し (server/web・server/live の deploy) は、オーナーの「出して」の後にブラックが置く印 (exiledesk-release-ok) が要る (G-38・R-07)。--filter・--prefix・--cwd・run-script・yarn も同じ";
      if (/\bwrangler(?:\.cmd)?\b[^\n]*\s(?:versions\s+(?:upload|deploy)|rollback|deployments?\s+rollback|secret\s+(?:put|delete|bulk)|publish)\b/.test(seg)) return "wrangler の versions upload・rollback・secret put も本番を変えるので、出しの印 (exiledesk-release-ok) が要る (G-38)";
      if (/\b(?:curl|wget|Invoke-WebRequest|Invoke-RestMethod|iwr|irm)\b[^\n]*api\.cloudflare\.com/i.test(seg) && /\s(?:-X\s*|--request\s+|-Method\s+)(?:PUT|POST|PATCH|DELETE)\b|\s(?:--data\S*|-d|-F|--form|-T|--upload-file)\s/i.test(seg)) return "Cloudflare の API を直に書く (PUT・POST・DELETE) のも出し。出しの印 (exiledesk-release-ok) が要る (G-38)";
      if (/\bxargs\b[^\n]*?\s(?:pnpm|npm|yarn|npx|wrangler)\b|\|\s*xargs\s+(?:-\S+\s+)*(?:pnpm|npm|yarn|npx|wrangler)\b/.test(seg)) return "xargs に pnpm・npm・wrangler を流さない (出しの字が見えない。G-38)。打つ物をそのまま書く";
      if (/release-flags\.ts\b/.test(seg) && (ctx.WRITE_VERB.test(seg) || EXTRA_WRITE.test(seg) || />\s*\S*release-flags\.ts/.test(seg)) && !ctx.READ_ONLY.test(seg)) return "release-flags.ts (RELEASED) を Bash で書き換えない。Edit で (名前の出入りを見張りが見る。G-38 ②)";
    }
  }
  // 壊す系 (B9) の足し: 本体で reset <rev> (mixed)・autostash を -c で・commit-tree
  for (const seg of segs) {
    if (/autostash\s*=\s*(true|1|yes|on)\b/i.test(seg) && /\bgit\b/.test(seg)) return "autostash を -c・config で入れない (G-32・R-08)";
    const at = (seg.match(/\bgit\s+(?:\S+\s+)*?-C\s+("[^"]+"|'[^']+'|\S+)/) || [])[1];
    if (SAFE_DIR.test(at || cwd0)) continue;
    if (G(String.raw`commit-tree\b`).test(seg)) return "本体で commit-tree は打たない (commit の見張りを通らずに commit を作れる、B9)。ふつうの git commit で";
    const rs = seg.match(G(String.raw`reset\b(.*)$`));
    if (rs && !/\s--(soft|hard|keep|merge)\b|\s--\s/.test(rs[1])) {
      const pos = rs[1].split(/\s+/).filter((t) => t && !t.startsWith("-"));
      if (pos.length === 1 && /^(?:(?:HEAD|@)(?:[~^]\d*)+|[0-9a-f]{7,40}|(?:origin|upstream)\/\S+|main|master)$/i.test(pos[0].replace(/^["']|["']$/g, "")))
        return "本体で git reset <rev> (mixed) はしない (ほかのセッションが index に置いた物まで外れる。G-34・B9)。まとめ直しは自分の数だけ git reset --soft HEAD~N (R-08)";
    }
  }
  return null;
}

module.exports = { resolve, block, unsplit, inner, EXTRA_WRITE };
