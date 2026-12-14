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
// commit の見張りの本体 (12-10 B2): git の commit-msg が index で回す scripts/commit-index.cjs。ここは守るファイルの式 (G-48)・golden (出しの時)・エンジンの範囲 (G-51) を借りる
//   (読むのは使う時だけ = 毎回の起動を重くしない)
const ci = () => require(path.join(REPO, "scripts", "commit-index.cjs"));
// Bash / PowerShell のコマンドの中の守る物の名前 (区切りの中に書き換えの語があれば止める)
// 一覧は scripts/commit-index.cjs の 1 つ (HOOK_FILE = commit の時・HOOK_NAME = コマンドの字、12-10 B3。前はここに別の一覧があり食い違っていた)
const HOOK_NAME = { test: (s) => ci().HOOK_NAME.test(s), get source() { return ci().HOOK_NAME.source; } };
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
  [/^監査/, ["監査"]], // 監査部長 (12-10 ブラック 268、オーナー「ホワイトを消してかわりにかんさ部長にしようか」)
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
    let out = "";
    // 表を引けない (時間切れ・台本が落ちた) 時は黙って通さず止める (12-10 B5)
    try { out = require("child_process").execFileSync("node", ["scripts/owner-of.mjs", ...rel], { cwd: REPO, encoding: "utf8", windowsHide: true, timeout: 15000 }); }
    catch (e) { return { title, bad: [["持ち物の表を引けなかった", `${rel[0]} (${String(e.message).split(/\r?\n/)[0].slice(0, 60)}。もう一度か、ブラックへ)`]] }; }
    const bad = out.split(/\r?\n/).filter(Boolean).map((l) => l.split("\t")).filter(([o]) => !OPEN.has(o) && !dept[1].includes(o));
    return bad.length ? { title, bad } : null;
  } catch { return null; }
}
const foreignWhy = (r) => `持ち場 (G-41、Y-04): 「${r.title}」は ${r.bad.slice(0, 3).map(([o, f]) => `${f} (${o})`).join("・")} を触らない。持ち主の部へ頼むか、ブラックへ`;

// 出しの見張り (G-38・G-44・G-42) の判定。コマンドを区切り (; & | 改行) ごとに見て、1 つでも当たれば出し:
// prod = 本番の出し (deploy:web・bump-version.mjs) / web = deploy:web /
// direct = サーバーの口を直に呼ぶ・wrangler deploy (--dry-run の区切りは除く)。bare は heredoc と -m の文を除いた物
// 読むだけの区切り (git show / log / grep / diff、grep・rg・cat・head・tail・sed -n・Select-String・Get-Content など) は字が入っていても出しと見ない
// 12-10 棚卸し: 字が在るだけ (node -e で package.json を読む・ls …/bump-version.mjs) で止めていた 18 回は 18 回とも形を替えて通った。打つ形 (pnpm / npm / yarn の deploy:web、node で bump-version.mjs を回す) だけを出しと見る
const PROD_WEB = /\b(?:pnpm|npm|yarn)(?:\.cmd)?\b[^\n]*?\s(?:run(?:-script)?\s+)?["']?deploy:web(?![\w:-])/;
const BUMP = /\bnode(?:\.exe)?\b[^\n]*?(?:\s["']?[^\s"'-][^\s"']*bump-version\.mjs|(?:require|import)\s*\(?\s*["'`][^"'`]*bump-version\.mjs)/;
const READ_ONLY = /^\s*(?:git\s+(?:-C\s+\S+\s+|--no-pager\s+)*(?:show|log|grep|diff|blame|status)\b|(?:grep|rg|cat|head|tail|less|wc|awk|echo|Select-String|Get-Content|type|findstr)\b|sed\s+-n\b)/i;
// 区切り (; & | 改行) は引用符の外だけで切る (grep -E "済み|deploy:web" の模様の中を出しと読んでいた、12-10 B12)。bash -c "…" の中は 1 つの区切りのまま見る
const splitOutside = (s) => { const out = []; let cur = "", q = ""; for (const ch of String(s)) { if (q) { if (ch === q) q = ""; cur += ch; } else if (ch === '"' || ch === "'") { q = ch; cur += ch; } else if (/[;&|\n]/.test(ch)) { if (cur.trim()) out.push(cur); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur); return out; };
function releaseKinds(bare) {
  const segs = splitOutside(bare).filter((s) => !READ_ONLY.test(s));
  const any = (re) => segs.some((s) => re.test(s));
  return {
    web: any(PROD_WEB),
    prod: any(PROD_WEB) || any(BUMP),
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
  global.__exiledeskTool = tool; // 入口 run.cjs が、落ちた時に読むだけの道具なら通す (B5)
  const ti = input.tool_input || {};

  const block = (why) => {
    process.stderr.write(`[ExileDesk の見張り] 止めました: ${why}\n`);
    process.exit(2);
  };
  const releaseOk = () => marks.ok("release"); // G-38b: ある・2 時間以内・引用の行
  // 止めずに直して通す (12-10 止めすぎの棚卸し、rewrite.cjs): 形だけの止めは直して通し、直した後の形で下の見張りを全部通す
  const rw = require(path.join(__dirname, "rewrite.cjs")).fix(tool, ti, { repo: REPO, longWhy: tool === "Read" ? longOut.why(tool, ti, input.cwd) : "" });
  // 12-10 当てて試した: Claude Code が updatedInput を使わず元の形のまま通した (Read に limit が付かなかった) ので、直して通すのはやめて、直した形を教えて止める (ブラック 268)
  if (rw.input) block(`形を直して打ち直す: ${rw.notes.join(" / ")}。直した形 = ${JSON.stringify(rw.input).slice(0, 300)}`);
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

  // G-68 (オーナー 12-10「たててがないかぎりたてるなよ」): ブラックは一番新しいオーナーの発言に「たてて」が無い番で立てない (隣の start-guard.cjs)
  if (tool === "mcp__ccd_session__start_session") { const sb = require(path.join(__dirname, "start-guard.cjs")).startBlock(tool, ti, input, sessionTitle(input.session_id)); if (sb) block(sb); }
  // G-68 後半 (オーナー 12-12「それフックで」): 立てる前に聞く wrap_up には「たてて」のボタン
  if (tool === "mcp__ccd_turn__wrap_up") { const bb = require(path.join(__dirname, "start-guard.cjs")).buttonBlock(tool, ti, sessionTitle(input.session_id)); if (bb) block(bb); }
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
      block("立てる頼みの文に進み具合の決まりが要る (G-45): 「進み具合は <共有メモ>\\progress\\<名前>.md の一番上の 今・詰まり・更新 を段ごとに書き換え、回す時は progress\\<名前>-run.log に区切りごとに 1 行足し、Monitor で node scripts/watch-run-log.mjs progress\\<名前>-run.log を通して見る」を足してもう一度");
    // G-26b (f)(h) (12-14 オーナー「フックおかしいんやないな 修正した方がええやな」): 立てた係はすぐ detach するので終わりの自動の知らせが来ない。
    //    頼みの文に「済んだら SendMessage で <ブラックの local_ の id> へ」が無いと、係の報告がどこにも届かない (jin-bloodmark1214 で起きた)
    if (tool === "mcp__ccd_session__start_session" && (!/SendMessage/.test(p) || !/local_[0-9a-f]{8}/.test(p)))
      block("立てる頼みの文に報告の送り先が要る (G-26b (f)(h)、立てたらすぐ detach するので終わりの知らせは来ない): 「済んだ時と質問の時だけ SendMessage (to: <ブラックの local_… の id>) で 2〜5 行送る。最後の返事に書くだけでは届かない」を足してもう一度");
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
    // 12-10 棚卸し: 止めた 252 回の多くは短い裏の回し (git・build など)。止めるのは長く回る台本だけ (LONG_RUN)、ほかは知らせ
    const LONG_RUN = /\b(vitest|playwright)\b|\b(pnpm|npm)(\s+-\S+)*\s+(run\s+)?test\b|tree-checks|check-all|audit-run|pre-deploy-guard|visual-guard|recipe-guards|tree-open-speed|tree-drift-guard|sweep|crawl|bisect|sim-watch/;
    if (ti.run_in_background && !/-run\.log/.test(cmd) && !/\b(vite|dev:web|preview:prod|serve)\b|\b(pnpm|npm)(\s+-\S+)*\s+(run\s+)?preview\b/.test(cmd))
      (LONG_RUN.test(cmd) ? block : (w) => notes.push(w))("裏で回す物は回しの記録が要る (G-45): 台本の出力を progress\\<名前>-run.log へ区切りごとに 1 行 (時刻・何通り目 / 全部・今の所・止まりと理由・JS エラーの数、最後に「済み」) 書き足す形にし、立てた後すぐ Monitor でその run.log を node scripts/watch-run-log.mjs で見張る (済み・中止・エラー・止ま・詰まの行だけ、G-45 ②⑤)。進んでいない・同じ所の繰り返しならすぐ止める (G-26)");
    // 作業場 ExileDesk-preview* での checkout / reset は出す・見張りの段取りなので通す
    const inPreview = /git\s+-C\s+["']?[^"'\s]*ExileDesk-preview/i.test(cmd);

    if (gitRe(String.raw`stash\b`).test(cmd)) block("git stash は使わない (ほかの部長の書きかけが消える。G-32・R-08)");
    if (/--autostash\b/.test(cmd)) block("--autostash は使わない (G-32・R-08)");
    // add -A・reset --hard ほか壊す系 (B9) は部品 commit-more.cjs の wreckBlock (下、変数を開いた後)
    // 12-02 (メモの整理 5 代目、オーナー「おｋすすめて」): origin への soft reset と PR を止める (R-08)
    if (gitRe(String.raw`reset\s+(\S+\s+)*--soft\s+(\S+\s+)*["']?(refs/remotes/)?origin/`).test(cmd)) block("git reset --soft origin/… は使わない (ほかのセッションの fetch で進んだ分を打ち消す。まとめ直しは自分の数だけ HEAD~N。G-34・R-08)");
    if (/\bgh\s+pr\s+create\b/.test(cmd)) block("PR は作らない (main に直接 commit・push。G-34・R-08)");
    // 12-10 (テスト集 G0b): preview の字がコマンドのどこかに在るだけで本体の切り替えも通っていた。区切りごとに、その区切りが preview を指す時だけ通す
    if (splitOutside(cmd).some((seg) => !/git\s+-C\s+["']?[^"'\s]*ExileDesk-preview/i.test(seg) && gitRe(String.raw`(switch|checkout)\s+(?!--\s)`).test(seg))) block("本体でブランチを切り替えない (main に直接。作業場 ExileDesk-preview は git -C で。G-34)");
    // G-48 (11-22): Bash / PowerShell からフック・台本・持ち物の表を書き換える (sed -i・>・tee・cp・Set-Content・writeFileSync など) のも印が要る。
    //    区切り (; & | 改行) ごとに、守る物の名前と書き換えの語が同じ区切りにあれば止める。heredoc の中身は見ない
    if (!marks.ok("hooks")) {
      const noDoc = cmd.replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "");
      const hit = noDoc.split(/[;&|\n]+/).find((s) => HOOK_NAME.test(s) && ((!READ_ONLY.test(s) && WRITE_VERB.test(s)) || new RegExp(String.raw`>\s*["']?[^\s;&|]*(?:${HOOK_NAME.source})`, "i").test(s)));
      if (hit) block(`${hooksWhy()}。Bash・PowerShell・台本からの書き換えも同じ (「${hit.trim().slice(0, 60)}」)`);
    }
    // recipe E20 (12-05 オーナー「作ろう」= 穴の案 v3.1 の 4): 数えの控えの書き直し (tree-shown-guard.mjs --write-baseline) も印 hooks (G-38b、引用入り) が要る
    if (/tree-shown-guard\.mjs[^;&|\n]*--write-baseline/.test(cmd) && !marks.ok("hooks")) block(`数えの控え (scripts/tree-count-baseline.json) の書き直しは、オーナーの OK の後にブラックが置く印 (${HOOKS_MARK}) が要る (G-48・G-38b・recipe E20)${marks.tip("hooks")}`);
    // G-33 (12-10 棚卸し): 止めた 864 回 (全部の止めの 3 割) のうち 811 回が 3 分以内に形を替えて通った。許可の窓は G-31 (auto-allow-bash) が開けるので知らせだけ
    if (/(^|[;&|]\s*)cd\s+[^;&|\n]+?\s*(&&|;)/.test(cmd)) notes.push("cd のつなぎより git -C や絶対パスで (G-33。許可の窓は G-31 が開ける)");

    // 設計図が先 (G-35、10-29 オーナー「全部フックでええんやないか」、G-20): エンジン・エミュ・シミュ・共通の部品のコードの commit は、
    //    同じ commit に docs/spec/ があるか、commit の文に設計図の番号 (S-50b・M-31・E-33 など) が要る
    const ecmd = expandVars(cmd);
    // G-59 要望の返事は強制で届ける (隣の reply-check.cjs)
    const rp = require(path.join(__dirname, "reply-check.cjs")).replyBlock(ecmd, REPO);
    if (rp) block(rp);
    // G-58 動画の章を作る前の読みの確かめ (隣の reading-check.cjs、12-09 戻した)
    { const rd = require(path.join(__dirname, "reading-check.cjs")).readingBlock(ecmd, REPO); if (rd) block(rd); }
    { const gb = more.gateBlock(ecmd, marks.ok("hooks")); if (gb) block(gb); } // G-46 git の見張りを飛ばす・外す (12-05、12-10 B3)
    { const wb = more.wreckBlock(ecmd, input.cwd || ""); if (wb) block(wb); } // G-32・G-34・B9 壊す系 (12-10)
    { const ab = require(path.join(__dirname, "admin-guard.cjs")).adminBlock(ecmd); if (ab) block(ab); } // Y-114 AI は管理画面の書く口を叩かない (12-06)
    // 抜け道の形をほどいて同じ見張りをもう一度 (12-10 監査 holes76、隣の holes.cjs): 字の割り・glob・cd の後の名前・$(…)・シェルの heredoc・写しの道具
    {
      const holes = require(path.join(__dirname, "holes.cjs"));
      const hcmd = holes.resolve(ecmd, { cwd: input.cwd, repo: REPO, hookFile: () => ci().HOOK_FILE });
      if (hcmd !== cmd) {
        const pb = marks.placeBlock(tool, { command: hcmd }, input); if (pb) block(pb);
        const gb = more.gateBlock(hcmd, marks.ok("hooks")); if (gb) block(gb);
        const wb = more.wreckBlock(hcmd, input.cwd || ""); if (wb) block(wb);
      }
      const hb = holes.block(hcmd, { cwd: input.cwd, repo: REPO, hookFile: () => ci().HOOK_FILE, hookName: () => ci().HOOK_NAME, hooksOk: marks.ok("hooks"), releaseOk: releaseOk(), WRITE_VERB, READ_ONLY, hooksWhy, releaseKinds, splitOutside });
      if (hb) block(hb);
    }
    // Y-96 本番の D1・KV の書き換え (d1 execute --remote の SELECT 以外・--file・kv put / delete) は印 d1。日課は台本の中 (scripts/_marks.mjs) で通る
    { const d1 = marks.d1Block(ecmd, input.cwd); if (d1) block(d1); }
    // commit の時 (12-10 B2): 地図・表・G-35・40・42・46 ①〜⑤・48・55・67 は git の commit-msg (scripts/precommit-guard.mjs → commit-index.cjs) が
    //    git が本当に入れる中身 (index) と文で見る。ここ (コマンドの字) に残すのは、セッションの題が要る G-41 と、止めない知らせ G-56・G-51 だけ
    if (gitRe(String.raw`commit\b`).test(ecmd)) {
      const files = new Set();
      const base = input.cwd || process.cwd();
      const pre = (ecmd.match(gitRe(String.raw`commit\b`)) || [""])[0];
      const cdir = (pre.match(/\s-C\s+("[^"]+"|'[^']+'|\S+)/) || [])[1];
      const root = cdir && !/\$/.test(cdir) ? path.resolve(base, winPath(cdir)) : base;
      const git = (args) => { try { return require("child_process").execSync(`git ${args}`, { cwd: root, encoding: "utf8", windowsHide: true, timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
      // 12-10 棚卸し: `git commit … -- <パス>` (= --only) はそのパスだけ入れる。ほかの部長が index に置いた物を自分の commit と見て止めない
      const seg = ecmd.slice(ecmd.search(gitRe(String.raw`commit\b`))).split(/[;&|\n]/)[0].replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
      const only = /\s--\s+(.+)$/.test(seg) ? seg.replace(/^[\s\S]*?\s--\s+/, "").split(/\s+/).filter(Boolean).map((f) => winPath(f.replace(/^["']|["']$/g, ""))) : [];
      if (only.length) only.forEach((f) => files.add(f));
      else git("diff --cached --name-only").split(/\r?\n/).filter(Boolean).forEach((f) => files.add(f));
      const all = /\bcommit\b[^;&|\n]*\s(?:-[b-zA-Z]*a[a-zA-Z]*|--all)\b/.test(ecmd.replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, ""));
      if (all) git("diff HEAD --name-only").split(/\r?\n/).filter(Boolean).forEach((f) => files.add(f));
      const amend = /--amend\b/.test(ecmd);
      const pending = [];
      for (const m of ecmd.matchAll(gitRe(String.raw`add\s+([^;&|\n]+)`, "g")))
        m[1].split(/\s+/).filter((a) => a && !a.startsWith("-")).forEach((f) => { files.add(winPath(f)); pending.push(winPath(f)); });
      const list = [...files].map((f) => f.replace(/\\/g, "/"));
      const foreign = foreignFiles(input, list);
      if (foreign) block(foreignWhy(foreign));
      // 古いスイッチ (G-56)。止めず知らせるだけ
      const fa = more.flagAgeBreaks(root, list, { all, amend, pending });
      if (fa.length) notes.push(`古いスイッチ (G-56): ${fa.slice(0, 3).join(" / ")}`);
      // G-51 の枝の突き合わせの知らせは 12-11 に外した (オーナー「もう重い奴は削除したでしょ？そのルートや台本」)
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
    // 本番の web (server/web) を wrangler で直に出す時も、出しの門 (B7、scripts/deploy-gate.mjs) = 出す前の見張りが通った印か、オーナーの言葉入りの飛ばしの印
    if (rel.direct && /\bwrangler\b/.test(bare) && (/server[\\/]+web\b/.test(bare) || /server[\\/]+web[\\/]*$/i.test(String(input.cwd || "").replace(/\\/g, "/")))) {
      const g = require("child_process").spawnSync(process.execPath, [path.join(REPO, "scripts", "deploy-gate.mjs"), "--dry"], { cwd: REPO, encoding: "utf8", windowsHide: true, timeout: 60000 });
      if (g.status !== 0) block(`本番の web の直の出し: ${String(g.stderr || g.error || "出しの門が回らなかった").split(/\r?\n/)[0].slice(0, 200)}`);
    }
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
      // 登録の 240 秒の手前 (150 秒) で切って「回らなかった」で止める (B5。切れると黙って通っていた)
      const golden = ci().goldenBreaks("", path.resolve(ddir), ["src/services/craft-stage/"], [], 150000);
      if (golden.length) block(`出す前の golden (G-42): ${golden.slice(0, 3).join(" / ")}`);
    }
  }

  if (tool === "Edit" || tool === "Write" || tool === "MultiEdit") {
    // 道は解いてから照らす (.. ・ ./ ・ // ・末の . と空白・::$DATA・大文字小文字、12-10 B3。前は .claude/./hooks・.Claude/Hooks で通った)
    const fp = path.resolve(winPath(String(ti.file_path || ""))).replace(/\\/g, "/").split("/").map((x) => x.replace(/::\$data$/i, "").replace(/[. ]+$/, "")).join("/");
    // 本体と、隣の作業場 (ExileDesk-preview など ExileDesk-<名前>) の守る物も (12-10 監査 holes76 B9)
    if (new RegExp(`^${REPO}(-[^/]+)?/`, "i").test(fp) && ci().HOOK_FILE.test(fp) && !marks.ok("hooks")) block(hooksWhy());
    // 見張りの場所 (.git/config・.git/hooks/) と家の登録 (~/.claude/settings(.local).json の hooks・disableAllHooks) も同じ印 (B3、監査 F5・B8)
    const home = os.homedir().replace(/\\/g, "/");
    if ((/\/\.git\/(config|hooks\/[^/]+)$/i.test(fp) || new RegExp(`^${home.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/\\.claude/settings(\\.local)?\\.json$`, "i").test(fp)) && !marks.ok("hooks"))
      block(`git の見張りの場所 (.git/config・.git/hooks) と家の登録 (~/.claude/settings.json) の書き換えも、オーナーの OK の後にブラックが置く印 (${HOOKS_MARK}) が要る (G-48・B3)${marks.tip("hooks")}`);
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
  if (notes.length || rw.input) {
    const o = { hookEventName: "PreToolUse" };
    if (notes.length) o.additionalContext = `[ExileDesk の見張り] 知らせ (止めていない): ${notes.join(" / ")}`;
    if (rw.input) Object.assign(o, { permissionDecision: "allow", permissionDecisionReason: "ExileDesk の見張りが形を直して通した", updatedInput: ti });
    process.stdout.write(JSON.stringify({ hookSpecificOutput: o }));
  }
  process.exit(0);
});
