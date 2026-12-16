// 見張りが信じる記録を道具で書かない・消さない (12-15 総点検 1215-B-1・1215-B-2・1215-B-16)。exiledesk-guard.cjs が Edit / Write / Bash / PowerShell の前に呼ぶ。
//   会話の記録 (.claude/projects/**.jsonl): オーナーの発言 (G-38b の印の引用・G-68 の「たてて」) はここと照らす。1 行書き足すと発言を偽れた
//   フックの覚え: 題の覚え (%TEMP%/exiledesk-session-titles.json = G-41・60・66・68 の元)・止める問いの覚え (~/.claude/exiledesk-stopasks.json、G-69)・
//     印の置き場の記録 (~/.claude/exiledesk-marks.json、G-38b)・照らしの覚え (%TEMP%/exiledesk-integrity-ok.json、G-48)
// 読むだけ (cat・grep・node -e の readFileSync・外への cp) は通す。フック自身が書くのは道具を通らないので止まらない。
//   keepBlock(tool, ti, cwd) … 止める文か null
const fs = require("fs");
const os = require("os");
const path = require("path");
const cr =require(path.join(__dirname, "cmd-read.cjs"));

const KEEP = /[\\/]\.claude[\\/]+projects[\\/][^\s"'`;&|<>]*\.jsonl(?![\w.-])|exiledesk-(?:session-titles|stopasks|marks|integrity-ok)\.json(?![\w.-])/i;
// 解いた 1 つの道 (空白も道の内) が記録・覚えか (1216-AL)。名前の式 KEEP は字の中から探すので空白で切れる
const KEEP_AT = /[\\/]\.claude[\\/]+projects[\\/].*\.jsonl$|(?:^|[\\/])exiledesk-(?:session-titles|stopasks|marks|integrity-ok)\.json$/i;
const WHY = "会話の記録 (.claude/projects/**.jsonl) とフックの覚え (exiledesk-session-titles・stopasks・marks・integrity-ok の .json) は道具で書かない・消さない (オーナーの発言の照らし G-38b・G-68 と、題・問いの覚え G-41・60・66・69 の元)。読むだけは通る";
// 書く・消す・動かす道具 (どの語に名前があっても)。写しの道具は行き先 (最後の語) だけ
const WRITER = /^(tee|mv|move-item|move|mi|ren|rename-item|rni|rm|del|erase|remove-item|ri|unlink|truncate|dd|install|ln|touch|shred|set-content|add-content|out-file|clear-content|new-item|ni|sc|ac|chmod|attrib|icacls)$/;
const COPY = /^(cp|copy-item|copy|cpi|rsync|scp|xcopy|robocopy)$/;
// 台本の字の中の書く言葉 (node -e・python -c・PowerShell の [IO.File])。stdout.write は画面に出すだけ
const CODE_WRITE = /(?<!std(?:out|err)\.)\b(?:write|append|copy|cp|rm|unlink|rename|truncate|utimes)(?:File)?\w*\s*\(|\bcreateWriteStream\s*\(|\bopen\w*\s*\([^)]*,\s*["'][rbt]*[wax+]|\[(?:System\.)?IO\.File\]::(?:Write|Append|Delete|Move|Copy|Create|Replace|OpenWrite|Set)|\bshutil\.|\bos\.(?:remove|rename|unlink|truncate|replace)\b/gi;
const CODE_TIP = "。台本の字で一時の置き場へ書く時は、書き先は字の道を第 1 引数に (名前で渡すなら const に字で 1 回だけ決める)";
// 道を作る物 (同じコマンドの中で一時の置き場の道を実の置き場へつなげる)。在れば台本の字の「一時の置き場の道」は言い切れない
const LINKS = /(?:^|[\s;&|(){}"'`])(?:ln|mklink|subst|junction|new-psdrive|mount)(?=[\s;"'`)]|$)|\bnet\s+use\b|-ItemType\s+["']?(?:Junction|SymbolicLink|HardLink)|symlink|linkSync|junction/i;
// 道を割って組む形 (path.join(home, ".claude", "projects", …, "x.jsonl")) も記録の名前と見る
const LOOSE = (s) => /\.claude/i.test(s) && /projects/i.test(s) && /jsonl/i.test(s);

// 1215-R2-9: 一時の置き場に作った偽の家 (<一時>/…/fake-home/.claude/exiledesk-stopasks.json) を字の絶対の道で書く試しは通す。
//   実の置き場 = <家>/.claude の覚え・<家>/.claude/projects/ の下の記録・一時の置き場の直下の覚え (inPlace)。道は junction・8.3 の短い名を実の名に解いてから比べる
const lc = (s) => String(s).toLowerCase();
const realOf = (p) => { let head = cr.slash(p), tail = ""; for (let k = 0; k < 40; k++) { try { return cr.slash(fs.realpathSync.native(head)) + tail; } catch {} const i = head.lastIndexOf("/"); if (i <= 2) break; tail = head.slice(i) + tail; head = head.slice(0, i); } return cr.slash(p); };
function inPlace(p) {
  const r = lc(realOf(p)), d = r.slice(0, r.lastIndexOf("/"));
  const homes = [...new Set([path.join(os.homedir(), ".claude"), cr.homeDir() + "/.claude"].map((h) => lc(realOf(h))))];
  return /\.jsonl$/.test(r) ? homes.some((h) => r.startsWith(h + "/projects/")) : homes.includes(d) || d === lc(realOf(os.tmpdir()));
}
const NAMES = /(?<![^\s"'`;&|<>()=,])[^\s"'`;&|<>()=,]*(?:\.jsonl|exiledesk-(?:session-titles|stopasks|marks|integrity-ok)\.json)(?![\w.-])/gi;
// 字の中の記録・覚えの名前のどれかが、実の置き場に在るか、場所が解けないか。台本の字 (code) は頭から書いた道 (C:/… ・/c/… ・~/…) だけ解く (os.tmpdir() + '/exiledesk-…' の尻の字は実の置き場と見る)
const FULL = /^(?:[A-Za-z]:[\\/]|\/[A-Za-z]\/|~[\\/])/;
// 1215-R3-2: 通すのは「解いた実の道が一時の置き場 (Temp・tmp・scratchpad) の中の置き場の下で、実の置き場でない」と確かに言える名前だけ。
//   確かに言えない形 (glob・{a,b}・/tmp の書き方・解けない道 = ~名前・/proc/…・$X) は名前で止める。場所を変える・道を作る物 (cd・pushd・ln・mklink・subst・junction・eval・CDPATH) が同居するコマンドは、どの名前も名前で止める (MOVES)
const UNSURE = /[*?[\]{}]|^["']?[\\/]tmp(?:[\\/]|$)/i;
const MOVES = /(?:^|[\s;&|(){}"'`])(?:cd|pushd|popd|chdir|set-location|sl|push-location|pop-location|ln|mklink|subst|junction|eval|iex|invoke-expression|new-psdrive|mount)(?=[\s;"'`)]|$)|CDPATH|\bnet\s+use\b|-ItemType\s+["']?(?:Junction|SymbolicLink|HardLink)|symlink|linkSync|junction/i;
const sure = (p) => /[\\/](?:temp|tmp|scratchpad)[\\/][^\\/]+[\\/]/i.test(realOf(p)) && !inPlace(p);
const real = (t, dirs, code) => { const ws = String(t).match(NAMES) || []; return !ws.length || ws.some((w) => (code && !FULL.test(w)) || UNSURE.test(w) || (dirs && dirs.length ? dirs : [null]).some((d) => { const p = cr.resolveAt(d, w); return !p || !sure(p); })); };

// 1215-R6-2: 台本の字の中で字に決めた名前。lits = 1 回だけ字に決めた const / let / var (const out = "<道>")、streams = 字の道 (か lits の名前) を渡した createWriteStream を受けた名前。
//   決め直し・分けて受ける形 ([out] = …)・関数の引数や回しの変数と同じ名前 ((out) => …・for (out of …)) が 1 つでも在る名前は入れない (= 言い切れない)
const ID = "[A-Za-z_$][\\w$]*", STR = "\\\\?([\"'`])((?:(?!\\2)[^\\\\\\n$])*)\\\\?\\2";
function litVars(s) {
  const lits = {}, streams = {}, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const once = (n0) => {
    const n = n0.replace(/\$/g, "\\$"), solo = "(?<![\\w$.])" + n + "(?![\\w$])";
    if ((s.match(new RegExp(solo + "\\s*(?:[-+*/%|&^]|\\|\\||&&|\\?\\?|\\*\\*|<<|>>>?)?=(?![=>])", "g")) || []).length !== 1) return false;
    return !new RegExp("[\\[{,(]\\s*(?:\\.\\.\\.)?" + solo + "\\s*(?:[\\]},][^;\\n]*=(?!=)|[^()]*\\)\\s*(?:=>|\\{))|" + solo + "\\s*=>|\\bfor\\s*\\([^)]*" + solo + "|\\bcatch\\s*\\(\\s*" + solo + "|" + solo + "\\s*(?:\\+\\+|--)|(?:\\+\\+|--)\\s*" + solo).test(s);
  };
  // ほどいた形 (隣の holes.cjs の unsplit) は = の後ろの字の引用符を外すので、引用符の無い頭から書いた道 (const out=C:/…/n.txt;) も同じ字と読む
  for (const m of s.matchAll(new RegExp("\\b(?:const|let|var)\\s+(" + ID + ")\\s*=\\s*(?:" + STR + "|((?:[A-Za-z]:[\\\\/]|\\/[A-Za-z]\\/|~\\/)[\\w.:@\\/\\\\-]*))\\s*(?=[;,\\n]|$)", "g"))) if (once(m[1])) lits[m[1]] = m[3] != null ? m[3] : m[4];
  for (const m of s.matchAll(new RegExp("\\b(?:const|let|var)\\s+(" + ID + ")\\s*=\\s*(?:[\\w$]+\\.)?createWriteStream\\s*\\(\\s*(?:" + STR + "|(" + ID + "))\\s*[,)]", "g"))) {
    const p = m[3] != null ? m[3] : has(lits, m[4]) ? lits[m[4]] : null;
    if (p != null && once(m[1])) streams[m[1]] = p;
  }
  return { lits, streams, has };
}
// 台本の字が記録に書くか: 書く呼びの引数の頭が字で、引数の字のどれも記録の名前でない時 (writeFileSync("<外>/out.json", …)) だけ書かないと見る。
//   1215-R6-2: 引数の頭が字に決めた名前 (litVars) の時と、字の道の createWriteStream を受けた名前の .write( は、その字が「一時の置き場の道」と言い切れる時 (sureLit) だけ書かないと見る。
//   sureLit を渡さない使い手 (prod-write.cjs) は名前を開かない
function codeWrites(s, hit, sureLit) {
  let vars = null;
  const V = () => vars || (vars = litVars(s));
  for (const m of s.matchAll(CODE_WRITE)) {
    if (!m[0].endsWith("(")) return true;
    const args = (/^[^)]*/.exec(s.slice(m.index + m[0].length)) || [""])[0];
    if ([...args.matchAll(/(["'`])((?:(?!\1).)*)\1/g)].some((x) => hit(x[2]))) return true;
    if (/^\s*(["'`])(?:(?!\1).)*\1\s*(?:,|$)/.test(args)) continue;
    if (!sureLit) return true;
    const recv = (/([A-Za-z_$][\w$]*)\s*\.\s*$/.exec(s.slice(Math.max(0, m.index - 80), m.index)) || [])[1], toStream = !!recv && /^write\s*\($/i.test(m[0]);
    if (toStream && V().has(V().streams, recv) && sureLit(V().streams[recv])) continue; // 字の道の流れへの .write(
    const id = (/^\s*([A-Za-z_$][\w$]*)\s*(?:,|$)/.exec(args) || [])[1];
    if (id && !toStream && V().has(V().lits, id) && sureLit(V().lits[id])) continue; // 字に決めた名前が書く先 (fs.writeFileSync(out, …))
    return true;
  }
  return false;
}

function keepBlock(tool, ti, cwd) {
  if (tool === "Edit" || tool === "Write" || tool === "MultiEdit") {
    // 道は解いてから照らす (.. ・8.3 の短い名・末の . と空白・::$DATA)
    const fp = cr.filePath(cr.resolveAt(null, String(ti.file_path || "")) || ti.file_path);
    return KEEP.test(fp) && (UNSURE.test(String(ti.file_path || "")) || !sure(fp)) ? WHY : null;
  }
  if (tool !== "Bash" && tool !== "PowerShell") return null;
  // 1215-R4-6: 同じコマンドの上の段で字に決めた変数だけ、上から順に開いてから読む (H="<一時>/aw/home"; … "$H/.claude/exiledesk-stopasks.json")。
  //   開くのは疑いが 1 つも無い時だけ (隣の wreck.cjs の expandSeq。決め直し・read・eval などが在れば開かない = 解けない道として止まる)
  const ps = tool === "PowerShell", cmd0 = cr.tidy(String(ti.command || ""), ps);
  const join = (s) => String(s).replace(/(["'`])\s*\+\s*\1/g, ""); // 字を割った 'a'+'b' はつないで探す
  const named = (t) => KEEP.test(join(t));
  if (!named(cmd0) && !KEEP.test(cmd0.replace(/["'`+\s]+/g, "")) && !LOOSE(cmd0)) return null; // 名前が無ければ見ない
  const cmd = require(path.join(__dirname, "wreck.cjs")).expandSeq(cmd0, ps), here = [cwd ? cr.winPath(cwd) : null], moved = MOVES.test(cmd);
  // 1216-AL (監査 audit-left): 空白の入る 1 つの語 (引用符の中の道) は名前の式で探さず、語を丸ごと解いた道 (.. を畳んだ実の道) で照らす。
  //   「…/projects/nope /../<記録>.jsonl」が名前の式 (空白で切れる) から漏れて通り、「<一時>/fake home/.claude/<覚え>」は空白の後ろだけを相対に読んで止めすぎた
  const spaced = (t, dirs) => {
    const s = String(t).trim();
    if (!/\s/.test(s)) return null;
    const ps = (dirs && dirs.length ? dirs : [null]).map((d) => { const p = cr.resolveAt(d, s); return p ? cr.filePath(p) : null; });
    const kept = (p) => p && KEEP_AT.test(p);
    if (!named(t) && !LOOSE(s) && !ps.some(kept)) return false;
    return moved || UNSURE.test(s) || ps.some((p) => !p || (kept(p) && !sure(p)));
  };
  const hit = (t, dirs) => { const sp = spaced(t, dirs || here); return sp != null ? sp : named(t) && (moved || real(join(t), dirs || here)); };
  const inCode = (t) => { const sp = FULL.test(String(t).trim()) ? spaced(t, here) : null; return sp != null ? sp : named(t) && (moved || real(join(t), here, true)); };
  // 台本の字 (引用符の外で区切る = node -e "…; …" は 1 つ。heredoc で食わせる台本も)
  // 1215-R6-2: 台本の字で書く先と言い切れる字 = 頭から書いた道で、実の道が一時の置き場の下、記録・覚えの名前でない。道を作る物が同居する時は言い切れない
  const linky = LINKS.test(cmd), sureLit = (t) => { if (linky || !FULL.test(t) || UNSURE.test(t) || named(t) || LOOSE(t)) return false; const p = cr.resolveAt(null, t); return !!p && sure(p); };
  if (cr.splitOutside(cr.bare(cmd, ps)).concat(cr.inners(cmd, ps)).some((s) => (inCode(s) || LOOSE(s)) && codeWrites(s, inCode, sureLit))) return WHY + CODE_TIP;
  return cr.walk(cmd, { cwd, ps }, (info) => {
    const at = (t) => hit(t, info.dirs);
    if (info.all.some((w) => w.redir && /^>/.test(w.redir) && at(w.t))) return WHY; // > ・>> の向け先
    if ((cr.toolOut(info) || []).some(at)) return WHY; // 1215-R1-5: 一覧に無い書く道具 (sort -o・vim -es・curl -o など) の書く先
    const args = info.rest.filter((w) => !/^-/.test(w.t));
    if (COPY.test(info.name)) return args.length && at(args[args.length - 1].t) ? WHY : null;
    if (WRITER.test(info.name) || (/^(sed|perl)$/.test(info.name) && info.rest.some((w) => /^-[a-zA-Z]*i|^--in-place/.test(w.t)))) return info.rest.some((w) => at(w.t)) ? WHY : null;
    return null;
  });
}

module.exports = { keepBlock, KEEP, WRITER, COPY, codeWrites }; // WRITER・COPY・codeWrites は隣の prod-write.cjs (止めるスイッチ・アナウンスの書き) も使う
