// ExileDesk の PreToolUse の見張り (10-28 夜に始め、決まりの正は設計図 docs/spec/README.md ⑥ G-30〜62)
// G-32 stash・autostash・add -A / G-33 cd のつなぎ / G-34 本体の reset --hard・ブランチの切り替え
// commit の時: G-35 設計図が先・G-40 エンジンの見張り・G-41 持ち場・G-42 golden
// commit の時 (12-04 足した): 決まりの機械管理 = 6 紙 (daily・shared-ui・emu・system・release・engine) の地図 rule-map.mjs と表の台本 6 本 (部品 commit-more.cjs の ruleGuards)
// G-38 ① 本番の出し・② RELEASED は印 ~/.claude/exiledesk-release-ok (オーナーの「出して」の後にブラックが作り、出し終えたら消す) が要る・G-44 更新内容の日英
// G-38b 印は引用を入れて Write で置き 2 時間で切れる・Y-96 本番の D1・KV の書き換えは日課のほか印 d1 (部品 marks.cjs)
// G-45 立てる頼みの進み具合・裏の回しの記録・表の 2 分超え / G-59 返事は強制で
// 止める時は exit 2 + stderr に理由 (Claude に返る)
const fs = require("fs");
const os = require("os");
const path = require("path");
// 足すのでなく直す (案 B と commit の文の取り出し)。このファイルの隣の部品
const fixonly = require(path.join(__dirname, "fixonly.cjs"));
// commit の時の G-56 (古いスイッチ)
const more = require(path.join(__dirname, "commit-more.cjs"));
const longOut = require(path.join(__dirname, "long-output.cjs")); // G-54 ⑥ 長い出力 (Bash・PowerShell・Read・Grep)
const ownerSend = require(path.join(__dirname, "owner-send.cjs")); // G-53 ③④・G-64 オーナーへ送る物と問い
const marks = require(path.join(__dirname, "marks.cjs")); // G-38b 印の置き方と期限・Y-96 本番の D1・KV の 2 段

const MARK = path.join(os.homedir(), ".claude", "exiledesk-release-ok");
// repo の中の物 (.claude/hooks/、入口 run.cjs が main の作業場の物を読む)。道はこのファイルの置き場から引く
const REPO = path.resolve(__dirname, "../..").replace(/\\/g, "/");
// フックと登録 (.claude/hooks/・.claude/settings.json) の書き換えは、出しの印とは別の印が要る (オーナーの OK の後にブラックが置き、済んだら消す)
const HOOKS_MARK = path.join(os.homedir(), ".claude", "exiledesk-hooks-ok");
// 係がサーバーを立ててよい印 (G-60、ブラックが 1 行 1 つ題の中の名前を書き、済んだら消す)
const SERVER_MARK = path.join(os.homedir(), ".claude", "exiledesk-server-ok");
// 11-22 (再レビュー 2): フックが呼ぶ台本と控え・持ち物の表・作業場ごとの登録 (settings.local.json) も同じ印で守る
const HOOK_FILE = /(^|\/)(\.claude\/(hooks\/[^/]+|settings(\.local)?\.json)|scripts\/(check-spec-tidy\.mjs|check-sim-rules\.mjs|sim-dict-count\.mjs|check-golden\.mjs|check-golden\.drift\.json|check-engine-entry\.mjs|check-engine-entry\.baseline\.json|check-release-tidy\.mjs|owner-of\.mjs|check-flag-age\.mjs|sim-row-table\.mjs|sim-box-table\.mjs|check-sim-rows\.mjs|check-sim-rows\.baseline\.json|sim-rule-map\.mjs|sim-rule-map\.baseline\.json|rule-map\.mjs|rule-map\/[^/]+\.baseline\.json|daily-rules-table\.mjs|daily-rows-table\.mjs|_daily-rows-entry\.ts|shared-ui-table\.mjs|emu-rule-table\.mjs|emu-case-table\.mjs|_emu-case-entry\.ts|tut-rule-table\.mjs|engine-num-table\.mjs|_marks\.mjs|_d1-shim\.mjs|post-ai-review\.mjs|tree-shown-guard\.mjs|tree-count-baseline\.json|post-num-table\.mjs|precommit-guard\.mjs|tree-checks\.mjs|full-copy-guard\.mjs)|data-cache\/tree-checks-ok\.json|server\/live\/scripts\/gates-table\.mjs|docs\/org\/owners\.txt|\.githooks\/[^/]+)$/;
// Bash / PowerShell のコマンドの中の守る物の名前 (区切りの中に書き換えの語があれば止める)
const HOOK_NAME = /\.claude[\\/]+(hooks[\\/]|settings(\.local)?\.json)|check-spec-tidy\.mjs|check-sim-rules\.mjs|sim-dict-count\.mjs|check-golden\.(mjs|drift\.json)|check-engine-entry\.(mjs|baseline\.json)|check-release-tidy\.mjs|owner-of\.mjs|check-flag-age\.mjs|sim-row-table\.mjs|sim-box-table\.mjs|check-sim-rows\.(mjs|baseline\.json)|sim-rule-map\.(mjs|baseline\.json)|(?<![\w-])rule-map(\.mjs|[\\/]+[^\\/\s]+\.baseline\.json)|daily-rules-table\.mjs|daily-rows-table\.mjs|_daily-rows-entry\.ts|shared-ui-table\.mjs|emu-rule-table\.mjs|emu-case-table\.mjs|_emu-case-entry\.ts|gates-table\.mjs|tut-rule-table\.mjs|engine-num-table\.mjs|_marks\.mjs|_d1-shim\.mjs|post-ai-review\.mjs|tree-shown-guard\.mjs|tree-count-baseline\.json|owners\.txt|post-num-table\.mjs|precommit-guard\.mjs|tree-checks(\.mjs|-ok\.json|-guard)|full-copy-guard\.mjs|\.githooks[\\/]/i;
const WRITE_VERB = /(?:^|[\s(])(?:sed\s+(?:-[^\s]*\s+)*-[a-zA-Z]*i|perl\s+-[a-zA-Z]*i|tee|cp|mv|rm|ln|truncate|install|dd|Set-Content|Out-File|Add-Content|Clear-Content|Copy-Item|Move-Item|Remove-Item|New-Item|Rename-Item|sc|ac|del|copy|move|ren)\b|\b(?:write|append|copy|rm|unlink|rename|truncate)File\w*|\bfs\.(?:write|append|copy|rm|unlink|rename|truncate)\w*|\bgit\s+(?:-C\s+\S+\s+)?(?:checkout|restore|apply|mv|rm|am)\b|\bpatch\b|\[IO\.File\]::Write/i;
// 止めずに知らせる文 (G-51 など)。終わりに 1 回だけ Claude へ返す
const notes = [];
const hooksWhy = () => `フック・登録・フックが呼ぶ台本と控え・持ち物の表 (.claude/hooks/・.claude/settings(.local).json・scripts/check-spec-tidy・check-sim-rules・sim-dict-count・check-golden・check-engine-entry・check-release-tidy・owner-of・sim-row-table・sim-box-table・check-sim-rows (+ 控え)・sim-rule-map (+ 控え)・rule-map (+ 控え scripts/rule-map/*.baseline.json)・daily-rules-table・daily-rows-table (+ 入口 _daily-rows-entry)・shared-ui-table・emu-rule-table・emu-case-table (+ 入口 _emu-case-entry)・tut-rule-table・engine-num-table・server/live/scripts/gates-table・本番の書く口 scripts/_marks・_d1-shim・post-ai-review・数えが甘くなった時に止める tree-shown-guard (+ 控え scripts/tree-count-baseline.json、recipe E20)・docs/org/owners.txt) の書き換えは、オーナーの OK の後にブラックが置く印 (${HOOKS_MARK}) が要る (G-48)${marks.tip("hooks")}`;
// git の前の全体の口 (-C <場所>・-c k=v・--no-pager など) を挟んだ git <sub> を読む。式は部品 fixonly.cjs の GITP 1 つ
const gitRe = (sub, flags = "") => new RegExp(fixonly.GITP + sub, flags);

// セッションの題の頭 → 触ってよい部 (owners.txt の部の名前)。ブラック・最終チェック長は全部の部を触るので載せない
const DEPTS = [
  [/^シミュ|^チュートリアル/, ["シミュ", "チュートリアル"]],
  [/^エミュ/, ["エミュ"]],
  [/^ジン/, ["ジン"]],
  [/^デザイン/, ["デザイン"]],
  [/^記事/, ["記事"]],
  [/^(サーバー|分析)/, ["サーバー", "分析"]],
  [/^動画/, ["動画"]],
  [/^デイリー/, ["デイリー"]],
  [/^スキン/, ["スキン"]],
  [/^解析/, ["解析"]],
  [/^モンキー/, ["モンキー"]],
  [/^リサーチ/, ["リサーチ"]],
];
// どの部でも触ってよい持ち主 (共通 = 境目、アプリ = src/views の既定で凍結の物)
const OPEN = new Set(["共通", "アプリ"]);

// Git Bash の /c/Users/… を C:/Users/… に (Windows の node は /c/ を C:\c\ と読む)
const winPath = (p) => String(p).replace(/^["']|["']$/g, "").replace(/^\/([A-Za-z])(\/|$)/, (s, d, t) => `${d.toUpperCase()}:${t || "/"}`);
// 同じコマンドの中で決めた変数 (Bash の R=… / G="git -C …"、PowerShell の $W = "…") を中身に置き換える。
// 11-06 の c3c16a66c・fae097c1e は「R=<worktree>; git -C $R commit」で、見張りが $R を場所と読めず golden を回さずに通した
function expandVars(cmd) {
  const vars = {};
  const sub = (s) => s.replace(/\$\{?([A-Za-z_]\w*)\}?/g, (m, n) => (n in vars ? vars[n] : m));
  for (const m of cmd.matchAll(/(?:^|[;&|\n]\s*)(?:export\s+)?\$?([A-Za-z_]\w*)\s*=\s*("[^"]*"|'[^']*'|[^\s;&|]+)/g))
    vars[m[1]] = sub(m[2].replace(/^["']|["']$/g, ""));
  return Object.keys(vars).length ? sub(cmd) : cmd;
}

// デスクトップのセッションの題を session_id から引く (全セッションの JSON を読むので一度引いたら覚える)。引けなければ空
// セッションの id (local_…)。sessionTitle が覚えに書いた物を読む (G-60)
function sessionLocal(id) {
  if (!id) return "";
  sessionTitle(id);
  try { return JSON.parse(fs.readFileSync(path.join(os.tmpdir(), "exiledesk-session-titles.json"), "utf8"))["L" + id] || ""; } catch { return ""; }
}
function sessionTitle(id) {
  if (!id) return "";
  const cache = path.join(os.tmpdir(), "exiledesk-session-titles.json");
  let seen = {};
  try { seen = JSON.parse(fs.readFileSync(cache, "utf8")); } catch {}
  if (seen[id] && ("L" + id) in seen) return seen[id];
  const walk = (d, depth) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 2) { const t = walk(p, depth + 1); if (t) return t; }
      else if (e.isFile() && e.name.startsWith("local_") && e.name.endsWith(".json")) {
        const text = fs.readFileSync(p, "utf8");
        if (text.includes(id)) { const j = JSON.parse(text); if (j.cliSessionId === id) { seen["L" + id] = j.sessionId || ""; return j.title || ""; } }
      }
    }
    return "";
  };
  const title = walk(path.join(process.env.APPDATA || "", "Claude", "claude-code-sessions"), 0);
  if (title) { seen[id] = title; try { fs.writeFileSync(cache, JSON.stringify(seen)); } catch {} }
  return title;
}

// 持ち場 (G-41): 題から読んだ部の物でないファイルを返す。部の分からないセッションは見ない
function foreignFiles(input, files) {
  try {
    const title = sessionTitle(input.session_id);
    const dept = DEPTS.find(([re]) => re.test(title));
    if (!dept) return null;
    const rel = files
      .map((f) => f.replace(/\\/g, "/").replace(new RegExp(`^${REPO}/(\\.claude/worktrees/[^/]+/)?`, "i"), ""))
      .filter((f) => /^(src|server|scripts)\//.test(f));
    if (!rel.length) return null;
    const out = require("child_process").execFileSync("node", ["scripts/owner-of.mjs", ...rel], { cwd: REPO, encoding: "utf8", windowsHide: true, timeout: 8000 });
    const bad = out.split(/\r?\n/).filter(Boolean).map((l) => l.split("\t")).filter(([o]) => !OPEN.has(o) && !dept[1].includes(o));
    return bad.length ? { title, bad } : null;
  } catch { return null; }
}
const foreignWhy = (r) => `持ち場 (G-41、Y-04): 「${r.title}」は ${r.bad.slice(0, 3).map(([o, f]) => `${f} (${o})`).join("・")} を触らない。持ち主の部へ頼むか、ブラックへ`;

// エンジンの見張り (G-40): commit するファイルに控えからの増えがあれば返す (ほかの部の書きかけの増えは見ない)
// root = commit する作業ツリー (git -C の先。worktree の commit はその worktree の台本と控えで数える、11-07 ブラック 57)
function engineGrowth(files, root = REPO) {
  try {
    const dir = fs.existsSync(path.join(root, "scripts/check-engine-entry.mjs")) ? root : REPO;
    let out = "";
    try {
      out = require("child_process").execFileSync("node", ["scripts/check-engine-entry.mjs"], { cwd: dir, encoding: "utf8", windowsHide: true, timeout: 15000 });
    } catch (e) { out = String(e.stdout || ""); }
    const pre = dir.replace(/\\/g, "/").replace(/[.*+?^${}()|[\]]/g, "\\$&");
    const rel = files.map((f) => f.replace(/\\/g, "/").replace(new RegExp(`^${pre}/`, "i"), ""));
    return out.split(/\r?\n/).filter((l) => /^増えた:/.test(l) && rel.some((f) => l.includes(f)));
  } catch { return []; }
}

// エンジンの控え (G-42、オーナー 11-03「フックしといてくれ」): エンジンを含む commit の時だけ golden を回し (約 25 秒)、新しく増えた落ちを返す。
// 控え (tests/golden/currency-golden.json) を取り直す commit は、文に「設計図どおり」(何の決まりどおりに変わったか) が要る
// dir = commit する作業ツリー (git -C の先か cwd)。台本が無ければ「回らなかった」で止める (黙って通さない)
// エンジンのコード (G-35・G-42・G-51 の範囲): 持ち物の表 docs/org/owners.txt で「ジン」の src (craft-stage・htc・mods・items・vendor/poe2htc・sim-engine・emu-engine)
// と src/services/craft-stage/ の全部 (境目の共通の物も)。表は root の scripts/owner-of.mjs で引き、引けない時は止める (ownersWhy)
// srcOwners = src のファイルの持ち主の組 [[部, ファイル]…]。引けない時は null
const srcRel = (files, root) => {
  const pre = String(root).replace(/\\/g, "/").replace(/[.*+?^${}()|[\]]/g, "\\$&");
  return [...new Set(files.map((f) => f.replace(/\\/g, "/").replace(new RegExp(`^${pre}/`, "i"), "").replace(new RegExp(`^${REPO}/(\\.claude/worktrees/[^/]+/)?`, "i"), "")))].filter((f) => /^src\//.test(f));
};
const ownerCache = new Map();
function srcOwners(files, root = REPO) {
  const rel = srcRel(files, root);
  if (!rel.length) return [];
  const key = root + "\n" + rel.join("\n");
  if (ownerCache.has(key)) return ownerCache.get(key);
  const dir = fs.existsSync(path.join(root, "scripts/owner-of.mjs")) ? root : REPO;
  let res = null;
  try {
    const out = require("child_process").execFileSync("node", ["scripts/owner-of.mjs", ...rel], { cwd: dir, encoding: "utf8", windowsHide: true, timeout: 8000 });
    res = out.split(/\r?\n/).map((l) => l.split("\t")).filter(([o, f]) => o && f);
  } catch { res = null; }
  ownerCache.set(key, res);
  return res;
}
// 持ち物の表が引けない時は、src の入った commit を止める (11-22、再レビュー 2 = 黙って craft-stage だけに戻っていた)
const ownersWhy = "持ち物の表 (docs/org/owners.txt) を scripts/owner-of.mjs で引けなかった (8 秒を超えた・台本が落ちた)。エンジンの範囲 (G-42) と設計図が先 (G-35) を見られないので止めた。もう一度か、ブラックへ";
function engineFiles(files, root = REPO) {
  const rel = srcRel(files, root);
  const stage = rel.filter((f) => /^src\/services\/craft-stage\//.test(f));
  if (!rel.length) return [];
  const own = srcOwners(files, root);
  if (!own) return null;
  return [...new Set([...stage, ...own.filter(([o]) => o === "ジン").map(([, f]) => f)])];
}
// 設計図が先 (G-35) の範囲: 設計図の紙のある部の src (owners.txt のジン・エミュ・シミュ・チュートリアル・デイリー・デザイン、11-22 に daily・tutorial・web・state も入れた)
const SPEC_DEPTS = new Set(["ジン", "エミュ", "シミュ", "チュートリアル", "デイリー", "デザイン"]);

function goldenBreaks(cmd, dir, files, engine = []) {
  if (!engine.length && !files.some((f) => /(^|\/)(src\/services\/craft-stage\/|docs\/spec\/engine\.md$|tests\/golden\/|tests\/currency-spec-golden)/.test(f))) return [];
  if (files.some((f) => /(^|\/)tests\/golden\/currency-golden\.json$/.test(f)) && !/設計図どおり/.test(cmd))
    return ["控えを取り直す commit は、文に「設計図どおり」と、どの番号 (E-xx) のとおりに結果が変わったかを書く"];
  if (!fs.existsSync(path.join(dir, "scripts/check-golden.mjs"))) return [`golden が回らなかった (${dir} に scripts/check-golden.mjs が無い)`];
  try {
    require("child_process").execFileSync("node", ["scripts/check-golden.mjs"], { cwd: dir, encoding: "utf8", windowsHide: true, timeout: 170000 });
    return [];
  } catch (e) {
    const out = String(e.stdout || "").split(/\r?\n/).filter(Boolean);
    return out.length ? [...out, "結果を変えたのがわざとなら設計図を直して GOLDEN_WRITE=1 で取り直す (scripts/check-golden.mjs の頭)"] : [`golden が回らなかった (${String(e.message).slice(0, 80)})`];
  }
}

// 出しの見張り (G-38・G-44・G-42) の判定。コマンドを区切り (; & | 改行) ごとに見て、1 つでも当たれば出し:
// prod = 本番の出し (deploy:web・bump-version.mjs) / web = deploy:web /
// direct = サーバーの口を直に呼ぶ・wrangler deploy (--dry-run の区切りは除く)。bare は heredoc と -m の文を除いた物
// 読むだけの区切り (git show / log / grep / diff、grep・rg・cat・head・tail・sed -n・Select-String・Get-Content など) は字が入っていても出しと見ない
const PROD_WEB = /\bdeploy:web(?![\w:-])/;
const READ_ONLY = /^\s*(?:git\s+(?:-C\s+\S+\s+|--no-pager\s+)*(?:show|log|grep|diff|blame|status)\b|(?:grep|rg|cat|head|tail|less|wc|awk|echo|Select-String|Get-Content|type|findstr)\b|sed\s+-n\b)/i;
function releaseKinds(bare) {
  const segs = String(bare).split(/[;&|\n]+/).filter((s) => !READ_ONLY.test(s));
  const any = (re) => segs.some((s) => re.test(s));
  return {
    web: any(PROD_WEB),
    prod: any(PROD_WEB) || any(/bump-version\.mjs/),
    direct: segs.some((seg) =>
      !/--dry-run\b/.test(seg) &&
      (/\bwrangler(?:\.cmd)?\b[^\n]*?\s(?:versions\s+)?deploy\b/.test(seg) ||
        /\b(?:pnpm|npm|yarn)\b[^\n]*\brun\s+deploy(?![:\w-])/.test(seg) ||
        /\bpnpm\b[^\n]*(?:--dir|-C)\s+\S*server[\\/](?:web|live)\S*\s+deploy(?![:\w-])/.test(seg))),
  };
}
// 更新内容 (G-44): 出す版の日本語・英語の文が同じ数あり、changelog.json のその版が文と同じ数か。足りなければ理由を返す
function changelogMissing(cmd, input) {
  const dir = (cmd.match(/(?:--dir|-C)\s+("[^"]+"|'[^']+'|\S+)/)?.[1] || "").replace(/^["']|["']$/g, "") || input.cwd || process.cwd();
  try {
    const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const v = read("package.json").version;
    const jaAll = read("src/data/changelog-notes.json");
    const ja = jaAll[v] || [];
    const en = read("src/data/changelog-notes-en.json")[v] || [];
    // 裏方の版 (R-07) = 日本語に "0.1.N": [] と空で書き、英語も空・changelog.json も 0 件なら通す
    const items0 = (read("src/data/changelog.json").find((e) => e.v === v) || {}).items || [];
    if (Array.isArray(jaAll[v]) && !ja.length && !en.length && !items0.length) return "";
    if (!ja.length) return `src/data/changelog-notes.json に ${v} の文が無い (裏方の版なら R-07 のとおり "${v}": [] と空で書く)`;
    if (en.length !== ja.length) return `src/data/changelog-notes-en.json の ${v} が日本語と同じ数 (${ja.length}) でない (${en.length})`;
    const items = (read("src/data/changelog.json").find((e) => e.v === v) || {}).items || [];
    if (items.length !== ja.length) return `src/data/changelog.json の ${v} が ${items.length} 件 (文は ${ja.length} 件)。node scripts/build-changelog.mjs で作り直す`;
    return "";
  } catch (e) { return `更新内容を読めない (${String(e.message).slice(0, 80)})`; }
}

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let input;
  try { input = JSON.parse(raw); } catch { process.exit(0); }
  const tool = input.tool_name || "";
  const ti = input.tool_input || {};

  const block = (why) => {
    process.stderr.write(`[ExileDesk の見張り] 止めました: ${why}\n`);
    process.exit(2);
  };
  const releaseOk = () => marks.ok("release"); // G-38b: ある・2 時間以内・引用の行
  { const lo = longOut.why(tool, ti, input.cwd); if (lo) block(lo); }
  // G-38b 印 (release・hooks・d1) は Write で引用を入れて置く。引用は会話の記録のオーナーの発言 (2 時間以内) と照らす。Bash での作り・touch は止める
  { const pb = marks.placeBlock(tool, ti, input); if (pb) block(pb); }

  // G-52 空振りの監視を立て直さない (オーナー 11-14「何も動いてなかったら即監視解いて良いよ」「フックしといてこれ夜中トークンめっちゃつかったやろ」)
  // 一番新しい Monitor の期限切れが「新しい行 0」で、その後に係との送り合い・係を立てる事が無ければ止める
  if (tool === "Monitor") {
    let t = "";
    try {
      const f = String(input.transcript_path || "");
      const size = fs.statSync(f).size, n = Math.min(size, 400000), buf = Buffer.alloc(n);
      const fd = fs.openSync(f, "r"); fs.readSync(fd, buf, 0, n, size - n); fs.closeSync(fd);
      t = buf.toString("utf8");
    } catch {}
    const at = t.lastIndexOf("Monitor expired after");
    if (at >= 0 && /^Monitor expired after[^\]]*with no events delivered/.test(t.slice(at, at + 200))) {
      const after = t.slice(at);
      if (!/cross-session-message|"name":"SendMessage"|"name":"mcp__ccd_session__start_session"/.test(after))
        block("前の監視は新しい行 0 のまま期限が来た。何も動いていない時は立て直さない (G-52)。係に頼みを出したか係から知らせが来てから立てる");
    }
    // G-45 ②⑤ (オーナー 11-18「トークンの減りがぐろい」・12-04「機械管理するにあたっておすすめを頼む」= ア): 回しの記録を見る見張りは scripts/watch-run-log.mjs を通す。
    // 済み・中止・エラーなどの行だけ通し (1 行ごとに起こすと毎回会話を全部読み直す)、記録が 10 分伸びなければ「止まり」を出して起こす (12-04 シミュ部長が 22 分止まった)
    const mc = String(ti.command || "");
    if (/-run\.log/.test(mc) && !/watch-run-log\.mjs/.test(mc))
      block("回しの記録の見張りは scripts/watch-run-log.mjs を通す (G-45 ②⑤)。node scripts/watch-run-log.mjs progress/<名前>-run.log で、済み・中止・エラー・止ま・詰ま の行だけと、10 分伸びない時の「止まり」が出る。止まりが出たら回しを TaskStop で止めてブラックへ 1 行");
  }

  // G-54 ③ (オーナー 11-18「フックでお勧め」「フェーブルは週間上限も使うよ」): 係を立てる時はモデルを書く。サーバー係は Sonnet
  if (tool === "mcp__ccd_session__start_session" && !ti.proposal_id && ti.initiation !== "offer" && ti.context !== "fork" && !ti.target) {
    const m = String(ti.model || "");
    if (!m) block("係を立てる時は model を書く (G-54 ③)。考えの要る役 (ブラック・その控え・部長) は claude-opus-5-5、手順だけの役 (最終チェック長・サーバー係・片付け係・調べ物・猿・撮影・要望の返事) は claude-sonnet-5-5");
    // 11-29 オーナー「1と2でいこう」: 手順だけの役は Sonnet。役は題と、頼みの文の頭 (「あなたは…」の 300 字) で見る。題が部長・ブラックなら見ない
    const title = String(ti.title || "");
    const head = String(ti.prompt || "").slice(0, 300);
    const STEP_ROLE = /最終チェック長|サーバー係|片付け係|調べ物|調べ係|猿|撮影|要望の返事|返事係/;
    const thinking = /部長|ブラック/.test(title);
    const role = (title.match(STEP_ROLE) || (/あなたは/.test(head) && head.match(STEP_ROLE)) || [])[0];
    if (!thinking && role && !/sonnet/i.test(m)) block(`「${role}」は手順だけの役なので Sonnet (claude-sonnet-5-5) で立てる (G-54 ③)。考えの要る役 (ブラック・その控え・部長) だけ claude-opus-5-5`);
  }

  // G-60 係は自分でサーバーを立てない (オーナー 11-29「セッションでされると気づかないからこれフックね立てる許可はブラックで許可を出す」「そやで結構止まるんよな」)
  // 係の許可の窓はオーナーが気づかず止まる。ブラック・サーバー係は通す。ほかは印 SERVER_MARK (1 行 1 つ、題の中の名前) に自分の題の名前があれば通す
  {
    const sc = tool === "Bash" || tool === "PowerShell" ? String(ti.command || "") : "";
    const sb = sc.replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "").replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
    const server = (tool === "mcp__Claude_Browser__preview_start" && ti.name) ||
      /(?:^|[\s;&|(])(?:npx\s+|pnpm\s+(?:exec\s+)?)?vite(?:\.cmd)?(?=\s|$)(?![^\n;&|]*\bbuild\b)|\b(?:pnpm|npm|yarn)(?:\s+-\S+)*\s+(?:run\s+)?(?:dev(?::\S+)?|preview(?::\S+)?|serve|start)(?=\s|$)|\bwrangler(?:\.cmd)?\s+(?:pages\s+)?dev\b|(?:^|[\s;&|(])(?:npx\s+)?(?:serve|http-server|live-server)(?=\s|$)|\bpython3?\s+-m\s+http\.server\b/.test(sb);
    if (server) {
      const title = sessionTitle(String(input.session_id || ""));
      let ok = !title || /^ブラック|サーバー係|サーバー長|最終チェック長/.test(title);
      // 印の行はセッションの id (local_…、頭の 8 字でも可) か cli の id
      const ids = [String(input.session_id || ""), sessionLocal(String(input.session_id || ""))].filter(Boolean);
      if (!ok) { try { ok = fs.readFileSync(SERVER_MARK, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s.length >= 8).some((n) => ids.some((i) => i.startsWith(n))); } catch {} }
      if (!ok) block(`係は自分でサーバー (dev サーバー・preview・wrangler dev など) を立てない (G-60)。係の許可の窓はオーナーが気づかず止まる。今ある開発版 http://localhost:1440 (サーバー係) で足りるならそれを使う。どうしても要る時はブラックに「質問: サーバーを立てたい = 何を・port・訳」と 1 行送り、ブラックが印 ~/.claude/exiledesk-server-ok にこのセッションの id (${ids[1] || ids[0]}) の行を足すのを待つ`);
    }
  }

  // 回し物の見張り (G-45、オーナー 11-06「さっきの見張りルールフックしといて」「1分毎に結果をそのセッションに出すとブラックやセッション見た奴が中止するか否か即わかる」)
  // 1. セッションを立てる頼みの文 (start_session の prompt・今の作業を渡す hand_off_to_session の remaining_plan) に、
  //    進み具合の板 (progress/<名前>.md) と回しの記録 (<名前>-run.log) の決まりが要る
  const plan = tool === "mcp__ccd_session__start_session" && !ti.proposal_id ? ti.prompt : tool === "mcp__ccd_session__hand_off_to_session" ? ti.remaining_plan : "";
  if (plan) {
    const p = String(plan);
    if (!/progress[\\/]/.test(p) || !/-run\.log/.test(p))
      block("立てる頼みの文に進み具合の決まりが要る (G-45): 「進み具合は <共有メモ>\\progress\\<名前>.md の一番上の 今・詰まり・更新 を段ごとに書き換え、回す時は progress\\<名前>-run.log に区切りごとに 1 行足し、Monitor で見る (grep --line-buffered -E \"済み|中止|エラー|止ま|詰ま\")」を足してもう一度");
    // Y-117 出しの頼みの記録の名前 (12-08 オーナー「おｋ」。release888-run.log で管理画面の出しの帯が止まって見えた)
    const rn = require(path.join(__dirname, "release-names.cjs")).releaseNamesBlock(p);
    if (rn) block(rn);
  }

  if (tool === "Bash" || tool === "PowerShell") {
    const cmd = String(ti.command || "");
    // 2a. 2 分を超えて待つ表の回しは止める (途中が見えないまま最大 10 分回る)。長い物は裏で回し、記録と Monitor を通す
    if (!ti.run_in_background && Number(ti.timeout) > 120000)
      block("2 分を超えて待つ回しは表で回さない (G-45、途中が見えない)。run_in_background で回し、出力を progress\\<名前>-run.log へ区切りごとに 1 行書き足して、Monitor で見張る");
    // 2. 裏で回す物は回しの記録 (-run.log) に書く。dev サーバー (vite・dev:web・preview) は除く
    // (「preview」は pnpm / npm の台本の名前の時だけ。ExileDesk-preview のパスの台本は除かない)
    if (ti.run_in_background && !/-run\.log/.test(cmd) && !/\b(vite|dev:web|preview:prod|serve)\b|\b(pnpm|npm)(\s+-\S+)*\s+(run\s+)?preview\b/.test(cmd))
      block("裏で回す物は回しの記録が要る (G-45): 台本の出力を progress\\<名前>-run.log へ区切りごとに 1 行 (時刻・何通り目 / 全部・今の所・止まりと理由・JS エラーの数、最後に「済み」) 書き足す形にし、立てた後すぐ Monitor でその run.log を見張る (grep で済み・中止・エラー・止ま・詰まの行だけ通す、G-45 ②)。進んでいない・同じ所の繰り返しならすぐ止める (G-26)");
    // 作業場 ExileDesk-preview* での checkout / reset は出す・見張りの段取りなので通す
    const inPreview = /git\s+-C\s+["']?[^"'\s]*ExileDesk-preview/i.test(cmd);

    if (gitRe(String.raw`stash\b`).test(cmd)) block("git stash は使わない (ほかの部長の書きかけが消える。G-32・R-08)");
    if (/--autostash\b/.test(cmd)) block("--autostash は使わない (G-32・R-08)");
    if (gitRe(String.raw`add\s+(-A\b|--all\b|\.(\s|$|;|&))`).test(cmd)) block("git add -A / git add . は使わない。自分のファイルだけパスで add する (G-32・R-08)");
    if (!inPreview && gitRe(String.raw`reset\s+--hard\b`).test(cmd)) block("git reset --hard は使わない (本体の書きかけが消える。G-34)");
    // 12-02 (メモの整理 5 代目、オーナー「おｋすすめて」): origin への soft reset と PR を止める (R-08)
    if (gitRe(String.raw`reset\s+(\S+\s+)*--soft\s+(\S+\s+)*["']?(refs/remotes/)?origin/`).test(cmd)) block("git reset --soft origin/… は使わない (ほかのセッションの fetch で進んだ分を打ち消す。まとめ直しは自分の数だけ HEAD~N。G-34・R-08)");
    if (/\bgh\s+pr\s+create\b/.test(cmd)) block("PR は作らない (main に直接 commit・push。G-34・R-08)");
    if (!inPreview && gitRe(String.raw`(switch|checkout)\s+(?!--\s)`).test(cmd)) block("本体でブランチを切り替えない (main に直接。作業場 ExileDesk-preview は git -C で。G-34)");
    // G-48 (11-22): Bash / PowerShell からフック・台本・持ち物の表を書き換える (sed -i・>・tee・cp・Set-Content・writeFileSync など) のも印が要る。
    //    区切り (; & | 改行) ごとに、守る物の名前と書き換えの語が同じ区切りにあれば止める。heredoc の中身は見ない
    if (!marks.ok("hooks")) {
      const noDoc = cmd.replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "");
      const hit = noDoc.split(/[;&|\n]+/).find((s) => HOOK_NAME.test(s) && ((!READ_ONLY.test(s) && WRITE_VERB.test(s)) || new RegExp(String.raw`>\s*["']?[^\s;&|]*(?:${HOOK_NAME.source})`, "i").test(s)));
      if (hit) block(`${hooksWhy()}。Bash・PowerShell・台本からの書き換えも同じ (「${hit.trim().slice(0, 60)}」)`);
    }
    // recipe E20 (12-05 オーナー「作ろう」= 穴の案 v3.1 の 4): 数えの控えの書き直し (tree-shown-guard.mjs --write-baseline) も印 hooks (G-38b、引用入り) が要る
    if (/tree-shown-guard\.mjs[^;&|\n]*--write-baseline/.test(cmd) && !marks.ok("hooks")) block(`数えの控え (scripts/tree-count-baseline.json) の書き直しは、オーナーの OK の後にブラックが置く印 (${HOOKS_MARK}) が要る (G-48・G-38b・recipe E20)${marks.tip("hooks")}`);
    if (/(^|[;&|]\s*)cd\s+[^;&|\n]+?\s*(&&|;)/.test(cmd)) block("cd をつながない (許可の窓で止まる。G-33。git -C や絶対パスで)");

    // 設計図が先 (G-35、10-29 オーナー「全部フックでええんやないか」、G-20): エンジン・エミュ・シミュ・共通の部品のコードの commit は、
    //    同じ commit に docs/spec/ があるか、commit の文に設計図の番号 (S-50b・M-31・E-33 など) が要る
    const ecmd = expandVars(cmd);
    // G-59 要望の返事は強制で届ける (隣の reply-check.cjs)
    const rp = require(path.join(__dirname, "reply-check.cjs")).replyBlock(ecmd, REPO);
    if (rp) block(rp);
    // G-58 動画の章を作る前の読みの確かめ (隣の reading-check.cjs、12-09 戻した)
    { const rd = require(path.join(__dirname, "reading-check.cjs")).readingBlock(ecmd, REPO); if (rd) block(rd); }
    { const gb = require(path.join(__dirname, "commit-more.cjs")).gateBlock(ecmd, marks.ok("hooks")); if (gb) block(gb); } // G-46 git の pre-commit (12-05)
    { const ab = require(path.join(__dirname, "admin-guard.cjs")).adminBlock(ecmd); if (ab) block(ab); } // Y-114 AI は管理画面の書く口を叩かない (12-06)
    // Y-96 本番の D1・KV の書き換え (d1 execute --remote の SELECT 以外・--file・kv put / delete) は印 d1。日課は台本の中 (scripts/_marks.mjs) で通る
    { const d1 = marks.d1Block(ecmd, input.cwd); if (d1) block(d1); }
    // --amend も同じに見る (11-07 オーナー OK = S3)。amend は元の commit (HEAD) のファイルと文も合わせて見る
    if (gitRe(String.raw`commit\b`).test(ecmd)) {
      const files = new Set();
      const base = input.cwd || process.cwd();
      const pre = (ecmd.match(gitRe(String.raw`commit\b`)) || [""])[0];
      const cdir = (pre.match(/\s-C\s+("[^"]+"|'[^']+'|\S+)/) || [])[1];
      const root = cdir ? path.resolve(base, winPath(cdir)) : base;
      // 場所を読めない commit (中身の分からない変数・$(…)) は、見張りが全部素通りになるので止める
      if (cdir && (/\$/.test(cdir) || !fs.existsSync(root)))
        block(`commit の場所を見張りが読めない (${cdir})。git -C には絶対パスか、同じコマンドの中で決めた変数 (R=…; git -C $R) を使う (G-35・G-40〜42 が効かなくなる)`);
      // git の外 (台本の置き場など) では git の文句を止めの理由に混ぜない
      const git = (args) => { try { return require("child_process").execSync(`git ${args}`, { cwd: root, encoding: "utf8", windowsHide: true, timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
      git("diff --cached --name-only").split(/\r?\n/).filter(Boolean).forEach((f) => files.add(f));
      // commit -a / --all は作業中の追われているファイルが全部入る (設計図の見張り・案 B も同じ物を見る)
      const all = /\bcommit\b[^;&|\n]*\s(?:-[b-zA-Z]*a[a-zA-Z]*|--all)\b/.test(ecmd.replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, ""));
      if (all) git("diff HEAD --name-only").split(/\r?\n/).filter(Boolean).forEach((f) => files.add(f));
      const amend = /--amend\b/.test(ecmd);
      let msg = ecmd;
      if (amend) {
        git("diff-tree --no-commit-id --name-only -r HEAD").split(/\r?\n/).filter(Boolean).forEach((f) => files.add(f));
        msg += "\n" + git("log -1 --format=%B");
      }
      // 同じコマンドの git add / commit -- で入れるファイル (まだ index に無いので、設計図の見張りはその紙だけ作業中の物を読む)
      const pending = [];
      for (const m of ecmd.matchAll(gitRe(String.raw`add\s+([^;&|\n]+)`, "g")))
        m[1].split(/\s+/).filter((a) => a && !a.startsWith("-")).forEach((f) => { files.add(winPath(f)); pending.push(winPath(f)); });
      // commit の後の最後の「 -- 」からパス (後ろに ; echo などが続いても、文に ; があっても拾う)
      const after = ecmd.slice(ecmd.search(gitRe(String.raw`commit\b`)));
      const dd = after.lastIndexOf(" -- ");
      if (dd >= 0) after.slice(dd + 4).split(/[;&|\n]/)[0].split(/\s+/).filter(Boolean).forEach((f) => { files.add(winPath(f)); pending.push(winPath(f)); });
      const list = [...files].map((f) => f.replace(/\\/g, "/"));
      if (list.some((f) => HOOK_FILE.test(f)) && !marks.ok("hooks")) block(hooksWhy());
      // フックを変える時は README ⑥ の表を同じ時に直す (⑥ の頭、11-22 から見張る)。決まりの変わらない直しは文にその G 番号を書けば通す
      if (list.some((f) => /(^|\/)\.claude\/hooks\/[^/]+\.cjs$/.test(f)) && !list.some((f) => /(^|\/)docs\/spec\/README\.md$/.test(f)) && !/\bG-\d{2}[a-z]?\b/.test(msg))
        block("フック (.claude/hooks/) を変える commit は、同じ commit で設計図 README ⑥ の表を直す (⑥ の頭)。決まりの変わらない直しなら commit の文にその番号 (G-38 など) を書く");
      const foreign = foreignFiles(input, list);
      if (foreign) block(foreignWhy(foreign));
      const growth = engineGrowth(list, root);
      if (growth.length) block(`エンジンの見張り (G-40): ${growth.slice(0, 3).join(" / ")}。エミュ⇄シミュは直に繋がず、エンジンの中身は関数を呼ぶ`);
      const engine = engineFiles(list, root);
      if (engine === null) block(ownersWhy);
      const golden = goldenBreaks(msg, root, list, engine);
      if (golden.length) block(`エンジンの控え golden (G-42): ${golden.slice(0, 3).join(" / ")}`);
      // 古いスイッチ (G-56、オーナー 11-23「これは必要だよね開発に」)。今ある古い道の片付けが済むまでは止めず知らせるだけ (オーナー 11-23「おすすめでおk」)
      const fa = more.flagAgeBreaks(root, list, { all, amend, pending });
      if (fa.length) notes.push(`古いスイッチ (G-56): ${fa.slice(0, 3).join(" / ")}`);
      const owned = (srcOwners(list, root) || []).filter(([o]) => SPEC_DEPTS.has(o)).map(([, f]) => f);
      const code = [...new Set([...engine, ...owned])];
      // 経緯の紙 (docs/spec/history/) だけでは設計図を直した事にしない (11-22、再レビュー 2)
      const spec = list.some((f) => /docs\/spec\/(?!history\/)/.test(f));
      const num = fixonly.numRe().test(msg);
      if (code.length && !spec && !num)
        block(`設計図が先 (G-20): ${code.slice(0, 3).join("・")} などの commit には、同じ commit の docs/spec/ か、commit の文に設計図の番号 (S-50b・M-31 など) が要る。設計図に無い事なら先に設計図に書く`);
      // 足すのでなく直す (案 B、G-29 ③ と同じねらい・オーナー 11-23): 直し (fix) の commit で新しい部品・スイッチを足すだけで古い道を消していなければ、一言を求める
      //    文が読めない (-F - に流したなど) 時は、fix の字がコマンドにあって足すだけなら、読める書き方を求める
      const ct = fixonly.commitText(ecmd, root);
      const text = ct.text || (amend && !ct.unreadable ? git("log -1 --format=%B") : "");
      if ((fixonly.isFix(text) && !fixonly.FIX_WORD.test(text)) || (ct.unreadable && /\b(?:hot)?fix\b/i.test(ecmd))) {
        const added = fixonly.fixGaps(root, { pending, all, amend });
        if (added.length) block(ct.unreadable ? fixonly.unreadWhy : fixonly.fixWhy(added));
      }
      // 枝の突き合わせを回す知らせ (G-51、オーナー 11-12「新しい挙動や追加の際だろうなそれやる時。」「ア」): エンジンの挙動か木の分け方の commit で、
      //    このセッションに scripts/sim-watch/branch を回した跡が無ければ 1 行知らせる (止めない)
      if (engine.length || list.some((f) => /src\/services\/simulator\/tree\/tree-(outcome|model|shape|hands)\.ts$/.test(f))) {
        let ran = false;
        try { ran = fs.readFileSync(String(input.transcript_path || ""), "utf8").includes("sim-watch/branch/vitest.config"); } catch { ran = false; }
        if (!ran) notes.push("エンジンの挙動か木の分け方を変えた: 枝の突き合わせを変えた手で回す (S-210、KEY=<変えた手> … scripts/sim-watch/branch/README.md)。回さないなら訳を報告に 1 行");
      }
      // 設計図の散らばり (G-46 ① 番号と状態の食い違い・② 経緯の書き足し、オーナー 11-11「散らばらないようにフックしっかり効かせてくれ」):
      //    設計図の入った commit は、その作業場の scripts/check-spec-tidy.mjs を回し、増えた分に落ちがあれば止める (台本の無い古い作業場は見ない)
      const tidy = path.join(root, "scripts", "check-spec-tidy.mjs");
      const maps = list.some((f) => /(^|\/)(CLAUDE\.md|docs\/ARCHITECTURE\.md|\.claude\/hooks\/[^/]+\.cjs)$/.test(f));
      if ((list.some((f) => /docs\/spec\//.test(f)) || maps) && fs.existsSync(tidy)) {
        // commit する中身 (index) を見る。commit -a / --all は作業中のファイルを見る。
        //    commit の文も渡す (案 A = 台本の N: 新しい番号の「置き換え: / 新規:」、直しで足すだけ)
        const wtSpec = pending.map((f) => f.replace(/\\/g, "/")).filter((f) => /(^|\/)(docs\/spec\/[^/]+\.md|CLAUDE\.md|docs\/ARCHITECTURE\.md|\.claude\/hooks\/[^/]+\.cjs)$/.test(f));
        // --amend は作り直す commit 全体を見る (比べ元を HEAD~1 に。案 B の fixGaps と同じ)
        const targs = [tidy, "--root", root, ...(amend ? ["--base", "HEAD~1"] : []), ...(all ? [] : ["--index", ...(wtSpec.length ? ["--worktree", wtSpec.join(",")] : [])])];
        const r = require("child_process").spawnSync(process.execPath, targs, { encoding: "utf8", windowsHide: true, timeout: 20000, env: { ...process.env, SPEC_TIDY_MSG: text || msg } });
        // 止める行と、止めない知らせ (G-46 ④ の後半) を分ける
        const all2 = `${r.stdout || ""}`.split(/\r?\n/).filter(Boolean);
        const lines = all2.filter((l) => !/^\[知らせ/.test(l));
        // 台本が落ちた・時間切れ・立ち上がらない (0 と 1 以外) は黙って通さず止める (11-22、再レビュー 2)
        //    (落ちた時の node も 1 を返すので、1 なのに理由の行が無い時も落ちと見る)
        if ((r.status !== 0 && r.status !== 1) || (r.status === 1 && !lines.length))
          block(`設計図の見張り (G-46) が回らなかった (${r.error ? String(r.error.message).slice(0, 60) : `終わりの値 ${r.status}`}${r.stderr ? `: ${String(r.stderr).split(/\r?\n/).filter(Boolean).slice(-1)[0]?.slice(0, 80)}` : ""})。台本を直すか、ブラックへ`);
        if (r.status === 1 && lines.length)
          block(`設計図の散らばり (G-29・G-46): ${lines.slice(0, 4).join(" / ")}`);
        // 写しの知らせ (G-46 ④ の後半、止めない) を届ける
        const tips = all2.filter((l) => /^\[知らせ/.test(l));
        if (tips.length) notes.push(`設計図の知らせ ${tips.length} 件 (G-46 ④、止めない): ${tips.slice(0, 2).join(" / ")}`);
      }
      // 札の表の見張り (段 1、12-03 夜オーナー「機械的に管理しようルールを全て」): 表・札のファイル・紙 box・スイッチの表の入った commit で scripts/check-sim-rows.mjs を回す
      //    (SR-8 紙 B 節 = 表から作った物・SR-9 札を直に作る所の増え・ask のマスのスイッチを本番に入れた、で止める。表の外の印の数・SR-12 は知らせ)
      const rowsJs = path.join(root, "scripts", "check-sim-rows.mjs");
      if (list.some((f) => /(src\/services\/simulator\/tree\/(tree-row-table|tree-box-table|tree-box-kind|tree-model|tree-done-rule|tree-judge-link)\.ts|src\/views\/simulator\/tree\/(tree-row-tags|tree-gone-tags|tree-gone-named|box-card|tree-whittle-marks|tree-way-mods|use-goal-shown|tree-names)\.ts|src\/views\/simulator\/tree\/TreeBox\.vue|docs\/spec\/sim-rules-(box|view|end|hand-table)\.md|src\/web\/release-flags\.ts|scripts\/sim-(row|box)-table\.mjs)$/.test(f)) && fs.existsSync(rowsJs)) {
        const r = require("child_process").spawnSync(process.execPath, [rowsJs, "--root", root], { encoding: "utf8", windowsHide: true, timeout: 20000 });
        const all3 = `${r.stdout || ""}`.split(/\r?\n/).filter(Boolean);
        const stops = all3.filter((l) => /^\[札の表\]/.test(l));
        if ((r.status !== 0 && r.status !== 1) || (r.status === 1 && !stops.length)) block(`札の表の見張り (check-sim-rows) が回らなかった (終わりの値 ${r.status}${r.stderr ? `: ${String(r.stderr).split(/\r?\n/).filter(Boolean).slice(-1)[0]?.slice(0, 80)}` : ""})`);
        if (r.status === 1 && stops.length) block(`札・箱の表 (sim-rules-box B / view H・tree-row-table / tree-box-table): ${stops.slice(0, 3).join(" / ")}`);
        const tips = all3.filter((l) => /^\[知らせ/.test(l));
        if (tips.length) notes.push(`札の表の知らせ (止めない): ${tips.join(" / ")}`);
      }
      // 紙の行 ⇄ コードの地図の見張り (段 2、12-03 夜オーナー「機械的に管理しようルールを全て」・「任せる」): コードか話の紙の入った commit で scripts/sim-rule-map.mjs --check を回す
      //    (SR-10 コメントに古い S-xx・紙に無い行の名前を足した = commit に入るファイルだけ、SR-11 紙に足した行にコードの印が無い、で止める。紙だけ・コードだけの数は知らせ)
      const mapJs = path.join(root, "scripts", "sim-rule-map.mjs");
      const mapFiles = list.filter((f) => /(^|\/)(src|tests|scripts|server)\/.+\.(ts|vue|mjs|cjs|js)$/.test(f) || /docs\/spec\/sim-rules-[^/]+\.md$/.test(f));
      if (mapFiles.length && fs.existsSync(mapJs)) {
        const r = require("child_process").spawnSync(process.execPath, [mapJs, "--root", root, "--check", "--files", mapFiles.join(",")], { encoding: "utf8", windowsHide: true, timeout: 20000 });
        const all4 = `${r.stdout || ""}`.split(/\r?\n/).filter(Boolean);
        const stops = all4.filter((l) => /^\[地図\]/.test(l));
        if ((r.status !== 0 && r.status !== 1) || (r.status === 1 && !stops.length)) block(`地図の見張り (sim-rule-map) が回らなかった (終わりの値 ${r.status}${r.stderr ? `: ${String(r.stderr).split(/\r?\n/).filter(Boolean).slice(-1)[0]?.slice(0, 80)}` : ""})`);
        if (r.status === 1 && stops.length) block(`紙の行 ⇄ コードの地図 (sim-map): ${stops.slice(0, 3).join(" / ")}`);
        const tips = all4.filter((l) => /^\[知らせ/.test(l));
        if (tips.length) notes.push(`地図の知らせ (止めない): ${tips.join(" / ")}`);
      }
      // 決まりの機械管理 (段 2〜4、12-04 オーナー「一気通貫で」): 6 紙の地図 (scripts/rule-map.mjs --check、コードか紙の入った commit) と
      //    表の台本 6 本 (表か紙の入った commit) を回す。止めの行の頭で拾い、回らなかった時も止める。中身は部品 commit-more.cjs の ruleGuards
      const rg = more.ruleGuards(root, list);
      if (rg.stops.length) block(`決まりの地図と表 (G-46): ${rg.stops.slice(0, 4).join(" / ")}`);
      notes.push(...rg.notes);
    }

    // 出しの見張り (G-38・44・42) は、heredoc の中身と -m の文を除いたコマンドで見る (commit の文に「deploy:web」と書いただけで止めない、11-07)
    const bare = ecmd.replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "").replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
    // 判定は releaseKinds (区切りごと。11-22 まではコマンド全体に deploy:web-dev の字があると本番の出しも通っていた)
    const rel = releaseKinds(bare);
    if (rel.prod && !releaseOk())
      block(`本番の出し (deploy:web・bump-version.mjs) は、オーナーの「出して」の後にブラックが置く印 (${MARK}) が要る (G-38・G-08・R-02・R-03)${marks.tip("release")}`);
    // サーバーの出しと直の出しも同じ印 (G-38、11-12 オーナー「問い1はア」): server/live・server/web の deploy の口を直に呼ぶ・wrangler deploy を直に打つ。
    // 手元で立てるだけ (wrangler dev)・--dry-run・d1 / kv / tail / deployments の読みは出しではないので見ない
    if (rel.direct && !releaseOk())
      block(`サーバーの出し・直の出し (server/live・server/web の deploy、wrangler deploy) も、オーナーの「出して」の後にブラックが置く印 (${MARK}) が要る (G-38・R-07)${marks.tip("release")}。手元で形だけ見るなら --dry-run`);
    // 出しの最中は push しない (R-08b): 出しの印がある間の main への push は知らせる (出す人の版上げの push もあるので止めない)
    if (releaseOk() && gitRe(String.raw`push\b`).test(bare) && !rel.prod)
      notes.push("本番の出しの印がある = 出しの最中 (R-08b)。出す人でなければ main へ push せず、ブラックの「push してよい」を待つ");
    // 更新内容の文が先 (G-44、オーナー 11-05「フックで」): v0.1.668 は notes を書く前の版上げで git の履歴 1418 件が本番に出た
    if (rel.web) {
      const why = changelogMissing(bare, input);
      if (why) block(`更新内容の文が先 (G-44、R-06): ${why}`);
    }
    // 出しの時も golden (G-42、11-07 オーナー OK = S6): 本番の出しは、出す作業場 (--dir / -C の先か cwd) で 1 回回す。
    // cherry-pick・merge で入ったエンジンの直しは commit の見張りを通らないので、ここで捕まえる
    if (rel.web) {
      const ddir = winPath((bare.match(/(?:--dir|-C)\s+("[^"]+"|'[^']+'|\S+)/) || [])[1] || "") || input.cwd || process.cwd();
      const golden = goldenBreaks("", path.resolve(ddir), ["src/services/craft-stage/"]);
      if (golden.length) block(`出す前の golden (G-42): ${golden.slice(0, 3).join(" / ")}`);
    }
  }

  if (tool === "Edit" || tool === "Write" || tool === "MultiEdit") {
    const fp = String(ti.file_path || "").replace(/\\/g, "/");
    if (new RegExp(`^${REPO}/`, "i").test(fp) && HOOK_FILE.test(fp) && !marks.ok("hooks")) block(hooksWhy());
    const foreign = new RegExp(`^${REPO}/`, "i").test(fp) ? foreignFiles(input, [fp]) : null;
    if (foreign) block(foreignWhy(foreign));
    if (/src\/web\/release-flags\.ts$/.test(fp)) {
      // RELEASED の名前の出入りで見る (11-23 から: 字「RELEASED」を含まない、中の行だけの Edit も見る。前は抜けていた)
      const q = (s) => new Set((String(s).replace(/\/\/.*$/gm, "").match(/"[A-Za-z0-9_]+"/g) || []).map((x) => x.slice(1, -1)));
      const blk = (s) => { const a = s.indexOf("const RELEASED"); return a < 0 ? "" : s.slice(a, s.indexOf("]);", a)); };
      const cur = (() => { try { return fs.readFileSync(fp, "utf8"); } catch { return ""; } })();
      const eds = Array.isArray(ti.edits) ? ti.edits : ti.old_string != null ? [ti] : [];
      const ins = eds.filter((x) => /RELEASED/.test(`${x.old_string || ""}${x.new_string || ""}`) || (x.old_string && blk(cur).includes(x.old_string)));
      const [before, after] = ti.content != null ? [q(blk(cur)), q(blk(String(ti.content)))] : [q(ins.map((x) => x.old_string).join("\n")), q(ins.map((x) => x.new_string).join("\n"))];
      const added = [...after].filter((n) => !before.has(n)), dropped = [...before].filter((n) => !after.has(n));
      // 名前だけ残ったスイッチの片付け (G-56 ②): 足す名前が無く、消す名前がどれも表 (release-flags-list.ts) から先に消えていれば印なしで通す (本番の動きは変わらない)
      const listNow = (() => { try { return fs.readFileSync(fp.replace(/release-flags\.ts$/, "release-flags-list.ts"), "utf8"); } catch { return null; } })();
      const safeDrop = !added.length && listNow !== null && dropped.every((n) => !new RegExp(`^\\s{2}${n}\\s*:`, "m").test(listNow));
      if ((added.length || dropped.length) && !releaseOk() && !safeDrop)
        block(`RELEASED への書き足し (本番で開ける) は、オーナーの「出して」の後にブラックが置く印 (${MARK}) が要る (G-38 ②・G-08・R-02)。名前だけ残ったスイッチを消すなら、先に release-flags-list.ts から名前を消す (G-56 ②)`);
    }
  }
  // オーナーへ送る物と問いの癖 (G-53 ③④・G-64、owner-send.cjs)
  { const s = ownerSend.sendChecks(tool, ti); if (s.block) block(s.block); notes.push(...s.notes); }
  // 送る絵は先に見る (G-53 ②、オーナー 11-17「てか開発版めちゃくちゃやんUI」): SendUserFile の絵のどれかを、このセッションで Read した跡 (同じファイル名) が無ければ止める
  if (tool === "SendUserFile") {
    const pics = (Array.isArray(ti.files) ? ti.files : []).map((f) => String(f).replace(/\\/g, "/").split("/").pop()).filter((b) => /\.(png|jpe?g|webp|gif)$/i.test(b));
    if (pics.length) {
      let log = "";
      try { log = fs.readFileSync(String(input.transcript_path || ""), "utf8").replace(/\\+/g, "/"); } catch { log = null; }
      const seen = (b) => log === null || new RegExp(`"file_path":"[^"]*/${b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(log);
      const unseen = pics.filter((b) => !seen(b));
      if (unseen.length) block(`送る前に絵を Read で開いて、画面全体に崩れ (重なり・切れ・送り棒・小さすぎる字) が無いかを見る (G-53): ${unseen.slice(0, 4).join("・")}`);
    }
  }
  if (notes.length)
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: `[ExileDesk の見張り] 知らせ (止めていない): ${notes.join(" / ")}` } }));
  process.exit(0);
});
