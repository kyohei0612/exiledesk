// ExileDesk の AI の癖の見張り (10-29 オーナー「全部フックでええんやないか」・「フックはAI専門みたいな使い方しないとね」)
// 決まりの正は設計図 docs/spec/README.md ⑥
// Stop (G-36・G-45 ③): 返事を終える時に、このセッションが残したスクリーンショット・確認の Chrome・自分で立てた dev サーバー・止め残りの子プロセス・
//   「済み」で終わらず伸びていない回しの記録を知らせる (1 回だけ止めて片付けさせる)
// UserPromptSubmit (G-30・G-48 は始まりと compact の後に 1 回、G-53 ① は画面を直した後に 1 回、【控え】【終わり】は並びが変わった時だけ = 11-18 の整理)
// (G-37): 作業の量 (始めの 1 手の分を引いた会話) が 6 万で進みの紙を書くよう差し込む (12-03 から交代しない = 10 万の交代と「たてて」の差し込みは切った)
// (G-68 先回り、12-16): ブラックの番で、オーナーの言葉に「たてて」が無ければ「この番は立てられない」を差し込む (start-guard.cjs の startNotice)
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");

// repo の中の物 (.claude/hooks/)。道はこのファイルの置き場から引く (セッションの置き場の名前 = 道の : / \ を - に替えた物)
const REPO = path.resolve(__dirname, "../..");
const PROJ = REPO.replace(/[:\\/]/g, "-");
// G-37 (11-18): 数えるのは件数でなく会話の量 (最後の返事の読み込みトークン)。1 手ごとに全部読み直すので、長い会話ほど枠を食う
// 11-29 オーナー「1と2でいこう」で 35 万 → 15 万、同日「２３」で始めの分を引いた作業の量で数える
// 始めの分 = その会話の記録の最初の 1 手の読み込み (11-29 オーナー「ったてて　採用で」。道具を切って始めが 4〜5 万になり、固定 9 万では交代が遅れた)
const LONG = 100000; // 作業の量 10 万 (全体で約 15 万) で限界
const SPARE = 60000; // 作業の量 6 万 (全体で約 11 万) で控えの紙
const man = (n) => `${Math.round(n / 10000)} 万`;

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let input;
  try { input = JSON.parse(raw); } catch { process.exit(0); }
  const ev = input.hook_event_name || "";
  const sid = String(input.session_id || "");
  const tp = String(input.transcript_path || "");

  if (ev === "UserPromptSubmit") {
    const n = ctxTokens(tp);
    // 差し込みは同じ中身を毎番出さない (11-18 フックの整理): 覚えは os.tmpdir()/exiledesk-notices/<sid>.json。
    // 会話が縮んだ (まとめ直し = compact で読み込みが前の 6 割より下) 時は覚えを消して、始まりの差し込みをもう一度出す
    const st = loadState(sid);
    if (st.n > 100000 && n > 0 && n < st.n * 0.6) for (const k of Object.keys(st)) delete st[k];
    st.n = n;
    // 始まりの差し込み (G-30・G-48): フックが入っている事と版 (この行が出ない PC はフックが入っていない) と、何度も破った 5 つの決まり
    if (!st.start) {
      st.start = 1;
      let ver = "";
      try { ver = execSync('git log -1 --format=%h_%cd --date=short -- .claude/hooks scripts/check-spec-tidy.mjs', { cwd: REPO, encoding: "utf8", windowsHide: true, timeout: 4000, stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch {}
      process.stdout.write(`【フック】ExileDesk の見張りが入っている (.claude/hooks/、版 ${ver || "不明"})。\n${RULES}\n`);
    }
    // 始めの分の見張り (G-54 ⑧、11-30 オーナー「1.2進めた方がええのでわ」): 最初の 1 手の読み込みが目安 (下の HEAD_MAX) を超えたら 1 セッション 1 回だけ出す
    if (!st.head) {
      const h = headTokens(tp);
      if (h) {
        st.head = h;
        if (h > HEAD_MAX) process.stdout.write(`【始め】このセッションの始めの分 (最初の 1 手の読み込み) は ${(h / 10000).toFixed(1)} 万 = 目安の ${(HEAD_MAX / 10000).toFixed(1)} 万を超えた (G-54 ⑧)。増えた物 (CLAUDE.md・メモの一覧・道具・技の一覧・手伝いの型) を見て、ブラックはオーナーに 1 行で知らせる。部長・係は仕事を続ける。\n`);
      }
    }
    // 控えはオーナーが話した番に立てる (ほかの番では立たずに許可のカードになる、G-37。数え方も G-37)
    // 部長は報告だけ、ブラックはオーナーの番に自分と部長の分をまとめて立てる。部長の数はブラックの番にこのフックが数えて出す
    // デスクトップのセッションの紙 (1,000 枚ほど) を全部読むのはブラックのオーナーの番だけ。ほかは自分の 1 枚だけ読む
    const ownInfo = ownSession(sid);
    const black = isBlack(tp, ownInfo);
    const prompt = String(input.prompt || "");
    // 部長の報告・自動チェックの番は、頭に system-reminder などが付くので文の中のどこかで見る (11-07 オーナーの番だけに出す)
    const ownerTurn = !/<cross-session-message|<side-sessions-event|<task-notification|【自動チェック|Another Claude session sent a message/.test(prompt);
    // G-68 先回り (オーナー 12-16「何回やるんソのミス　フックで修正しといて」): 呼んで止められる前に、この番が立てられないかを知らせる。
    // オーナーの番は今の言葉、ほかの番は記録の一番新しいオーナーの発言で見る (start-guard.cjs の startBlock と同じ)
    if (black) { const sn = require(path.join(__dirname, "start-guard.cjs")).startNotice(tp, ownerTurn ? prompt : null); if (sn) process.stdout.write(`${sn}\n`); }
    // 11-29 オーナー「限界きたら教えてくらいでええよな」: SPARE (6 万) は紙だけ (送らない・聞かない)。12-03 から交代しない
    // 12-03 オーナー「こっからなおしにかんしては　一気通貫でやるから途中で交代はない」→「切って」: 10 万 (LONG) での交代・「たてて」の差し込みは出さない。
    // 会話は自動の要約で続くので、工程の最後まで走る。6 万 (SPARE) の控えの紙 (要約で忘れた時の助け) だけ残す
    if (n >= SPARE && firstTime(sid, SPARE))
      process.stdout.write(`【長さ】このセッションの作業の量 (始めの分を引いた会話) は ${man(n)} (${man(SPARE)} を超えた)。交代はしない (1 工程一気通貫、12-03)。要約で忘れた時のために進みの紙 (今・済んだ物・残り) を書いて仕事は続ける。ブラックにもオーナーにも送らない・聞かない (G-26b (f))。紙の「読む物」は今の節・前の紙の一番上の「最新」だけに絞る (古い節・表の全文を読ませない)。${black ? "" : "1 つの頼みが済んでいれば、次の頼みを積まずに「済んだ」を送って閉じる (G-54 ⑤)。"}\n`);
    // 控えが入ったら題から「控え」を外す (G-37 ②、オーナー 11-16「控えのままじゃん名前」): 題に「控え」が残ったまま commit したら毎番出す
    const tail = readTail(tp, 3_000_000);
    if (ownInfo && /控え/.test(ownInfo.title) && /"command":"[^"]*\bgit\b[^"]*\bcommit\b/.test(tail))
      process.stdout.write(`【名前】題がまだ「${ownInfo.title}」(控え) のまま commit している = もう入っている。set_session_title "self" で役の名前 (例「シミュ部長」「ブラック」) に直す (G-37 ②)。\n`);
    // 画面の確かめは画面全体 (G-53 ①、オーナー 11-17「てか開発版めちゃくちゃやんUI」): 画面のファイル (src の .vue・CSS) を Edit / Write した後の番に 1 回
    // (11-18 から毎番でなく、前に出した後に新しく直した時だけ。読んだだけでは出さない)
    const ui = lastUiEdit(tail);
    if (ui && ui !== st.ui) {
      st.ui = ui;
      process.stdout.write(`【画面】画面の直しの確かめ・見せる絵は、直した所だけでなく画面全体を 1920・1440・1280x720 で撮り、1 枚ずつ Read で見て崩れ (重なり・切れ・送り棒・小さすぎる字) 0 を書いてから返す (G-53)。\n`);
    }
    if (black && ownerTurn) {
      const desk = desktopSessions();
      const longs = longSessions(tp, desk);
      if (n >= LONG && !handedOver(desk.get(sid), desk)) longs.unshift(`ブラック自身 (${man(n)})`);
      // 【控え】【終わり】は並びが前に出した時と変わった時だけ出す (11-18。同じ一覧を毎番出さない。数の万の違いでは出し直さない)
      const key = (a) => a.map((s) => s.replace(/\s*\(\d+ 万\)$/, "")).join("・");
      // 12-03 交代なし (上の LONG の所と同じ): 【控え】の「たてて」は出さない
      st.longs = key(longs);
      // 終わり (G-37 ①、オーナー 11-16「てか終わりにするんでしょ上限の奴」): 交代した前の物 (題に「(前」) はアーカイブする
      const ends = endedSessions(tp, desk);
      if (ends.length && key(ends) !== st.ends)
        process.stdout.write(`【終わり】交代した前のセッション (題に「(前」): ${ends.join("・")}。引き継ぎが済んでいればアーカイブする (係は独立が前提 = G-26b (h) なので一緒には消えない。サーバー係は 1440 が止まるので見てから)。まだ引き継いでいなければ引き継がせてから (G-37 ①)。\n`);
      st.ends = key(ends);
      // 片付け (G-26b (g)、オーナー 11-29「セッションルールせいりして　アーカイブされない」): 止まったままの係・前のブラックを毎番出す (0 になるまで)
      const idle = stoppedSessions(sid, desk);
      if (idle.length)
        process.stdout.write(`【片付け】止まったままでアーカイブしていない係・前のブラック: ${idle.join("・")}。「済んだ」を受けた係・交代した前のブラックはこの番でアーカイブする (先に set_remote_control でその係の遠隔を切る。係は独立が前提 = G-26b (h)、まだ下に付いていれば先に detach)。見た目の OK 待ち・質問の返事待ちだけ残す (G-26b (g))。\n`);
      // 重い (G-60、12-02 メモの整理 5 代目): 開発サーバー (vite) が 2GB を超えていたら出す。並びが変わった時だけ
      const heavy = heavyVite();
      if (heavy.join() !== (st.heavy || "")) {
        if (heavy.length) process.stdout.write(`【重い】開発サーバー (vite) が 2GB を超えた: ${heavy.join("・")}。使っている部長に一言入れてから立て直す (立て直すと約 0.5GB。G-60)。\n`);
        st.heavy = heavy.join();
      }
    }
    saveState(sid, st);
    process.exit(0);
  }

  if (ev !== "Stop" || input.stop_hook_active) process.exit(0);
  const todo = [];

  // 1. スクリーンショットの消し忘れ (このセッションの置き場だけ。G-36)
  // worktree のセッションは置き場の名前が PROJ--claude-worktrees-<名前> になる
  const projs = (() => { try { return fs.readdirSync(path.join(os.tmpdir(), "claude")).filter((d) => d.startsWith(PROJ)); } catch { return [PROJ]; } })();
  // 12 月から置き場は Temp/claude/s/<12 桁>/scratchpad (名前にセッション id が無い)。会話の記録の頭の "scratchpadDirectory" で引く (G-36)
  const sp = (() => { const m = String(readHead(tp, 200000) || "").match(/"scratchpadDirectory":"((?:[^"\\]|\\.)+)"/); try { return m ? JSON.parse(`"${m[1]}"`) : null; } catch { return null; } })();
  const dirs = [
    ...(sp ? [sp] : []),
    ...projs.flatMap((p) => [path.join(os.tmpdir(), "claude", p, sid, "scratchpad"), path.join(os.tmpdir(), "claude", p, sid, "images")]),
    path.join(os.homedir(), ".claude", "projects", PROJ, sid, "tool-results"),
  ];
  const shots = [];
  for (const d of dirs) for (const f of walk(d)) if (/\.(png|jpe?g|webp)$/i.test(f)) shots.push(f);
  if (shots.length) todo.push(`スクリーンショットが ${shots.length} 枚残っている (見終わったら・送った後はすぐ消す、ゴミ箱を通さない): ${shots.slice(0, 4).join(" , ")}${shots.length > 4 ? " ほか" : ""}`);

  // 2. 確認の Chrome と、このセッションが立てた dev サーバー (1440 はブラックの確かめ用なので数えない)
  const text = readTail(tp, 3_000_000);
  // 自分が打ったコマンド (tool_use の command) の中に番号がある時だけ数える (読んだ引き継ぎの文に出てくる番号は数えない)。
  // netstat は、そういう番号を打った跡がある時だけ回す (11-18、毎回の返事の終わりで回さない)
  const used = [1441, 1442, 1443, 1444, 1445, 1460, 1461, 9222, 9372, 9381, 9382].filter((p) => new RegExp(`"command":"[^"]*(port[ =]?|:)${p}\\b`).test(text));
  const listen = used.length ? listeningPorts() : new Set();
  const mine = used.filter((p) => listen.has(p));
  if (mine.length) todo.push(`このセッションが立てたらしいサーバー・確認の Chrome がまだ動いている (port ${mine.join("・")})。使い終わったなら止める (Chrome は chrome-devtools-mcp を含む chrome.exe だけ。G-36・CLAUDE.md「いつも」)。まだ使う・ほかのセッションの物なら、そのままでよい`);

  // 3. 止め残り (G-26、11-03): 裏の Bash を TaskStop で止めても、Windows では中の台本と子 (vitest など) が親なしで回り続ける。
  //    親の死んだ bash / node / python のうち、コマンドにこのセッションの置き場 (sid) か worktree が入る物を知らせる
  //    プロセス一覧 (Get-CimInstance、1 秒ほど) は、このセッションが裏で回した・止めた・見張った跡がある時か worktree の時だけ引く (11-18)
  const spawned = /"run_in_background":true|"name":"(TaskStop|Monitor|KillShell)"/.test(text) || /worktrees/i.test(String(input.cwd || ""));
  const orphans = spawned ? orphanProcs(sid, String(input.cwd || "")) : [];
  // 回し中 (このセッションの -run.log が 1 分以内に伸びて「済み」で終わっていない) なら、親の死んだ台本は今の回しの本体なので知らせない (G-45)
  if (orphans.length && !liveRunLog(text)) todo.push(`止め残りの子プロセスが回っている (G-26。TaskStop では子が残る): ${orphans.slice(0, 3).map((p) => `PID ${p.ProcessId} ${String(p.CommandLine).slice(0, 80)}`).join(" , ")}。台本の bash から taskkill /T /F /PID <PID> で木ごと止め、残り 0 を見る`);

  // 4. 回しの記録 (G-45): このセッションのコマンドに出てくる -run.log のうち、「済み」で終わらず 1 分以上伸びていない物
  const stale = staleRunLogs(text);
  if (stale.length) todo.push(`回しの記録が「済み」で終わらず 1 分以上伸びていない (G-45): ${stale.slice(0, 3).join(" , ")}。回っているなら Monitor で見て進んでいるか確かめ、止まっているなら止めて理由を板 (progress/<名前>.md の 詰まり) に書き、最後に「済み」か「中止: 理由」の 1 行を足す`);

  // 5. 長い #recipe= を返事に貼った (G-64 ④、owner-send.cjs)
  { const r = require(path.join(__dirname, "owner-send.cjs")).recipeInReply(text); if (r) todo.push(r); }

  if (todo.length) {
    process.stdout.write(JSON.stringify({ decision: "block", reason: `[ExileDesk の片付け] 返事を終える前に:\n- ${todo.join("\n- ")}` }));
  }
  process.exit(0);
});

// 会話の量 = 記録の一番新しい usage の読み込み (input + cache_read + cache_creation) から、同じ記録の最初の usage (始めの分) を引いた作業の量。読めなければ 0
const USAGE_RE = /"usage":\{"input_tokens":(\d+),"cache_creation_input_tokens":(\d+),"cache_read_input_tokens":(\d+)/g;
const usageSum = (m) => Number(m[1]) + Number(m[2]) + Number(m[3]);
// 始めの分 = 記録の最初の usage の読み込み。まだ無ければ 0 (G-54 ⑧ の目安は 3.8 万)
const HEAD_MAX = 50000;
function headTokens(p) {
  const first = readHead(p, 400000).matchAll(USAGE_RE).next().value;
  return first ? usageSum(first) : 0;
}
function ctxTokens(p) {
  const last = [...readTail(p, 400000).matchAll(USAGE_RE)].pop();
  if (!last) return 0;
  const first = readHead(p, 400000).matchAll(USAGE_RE).next().value;
  return Math.max(0, usageSum(last) - (first ? usageSum(first) : usageSum(last)));
}
// 何度も破った 5 つの決まり (G-30、10-17 オーナー「先に読ませる」)。11-18 まで ~/.claude/hooks/ja-reminder.js が毎番差し込んでいた物を、始まりと compact の後の 1 回にした
const RULES = [
  "【決まり】",
  "1. 書く文はすべて日本語: 最後の報告・ツールの合間の一言 (「〜を見ます」「〜を直します」)・進捗・説明・考えの説明まで。英語のままでよいのはコード・コマンド・ファイル名・エラーの引用だけ。",
  "2. 確認用の Chrome は 1 つで、新しいページを開かず今ある空のページを使い、終わったら片付ける (G-26d・G-36)。見せる物にアプリ内の画面 (browser pane) は使わない。計算の結果の確かめはコードで回す (画面の確かめ方は G-22b)。",
  "3. リリース: 本番の出しはオーナーの「出して」の後 (R-03・G-38)、UI は見た目の OK の後。更新内容は日本語 (changelog-notes.json) と英語 (changelog-notes-en.json) の両方。",
  "4. 決着済みを蒸し返さない。「裏付けが無い・確かめていない」と言う前に、決めた物のメモ・チェックリストを見る。",
  "5. 自分で作ったテストが通っただけで「確かめた」と言わない。確かめた物 (見張り / 外の正解 / 画面) を分けて書く (G-22)。",
].join("\n");
const stateFile = (sid) => path.join(os.tmpdir(), "exiledesk-notices", `${sid || "nosid"}.json`);
function loadState(sid) { try { return JSON.parse(fs.readFileSync(stateFile(sid), "utf8")) || {}; } catch { return {}; } }
// vite の node で私用のメモリが 2GB を超えた物 (「PID n.nGB」の並び)。Windows だけ、取れなければ空
function heavyVite() {
  if (process.platform !== "win32") return [];
  try {
    const ps = `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'vite' } | ForEach-Object { "$($_.ProcessId) $($_.PrivatePageCount)" }`;
    const out = execSync(`powershell -NoProfile -NonInteractive -Command "${ps.replace(/"/g, '\\"')}"`, { encoding: "utf8", timeout: 8000, windowsHide: true });
    return out.split(/\r?\n/).map((l) => l.trim().split(/\s+/)).filter((a) => a.length === 2 && Number(a[1]) > 2 * 1024 ** 3)
      .map(([pid, b]) => `PID ${pid} ${(Number(b) / 1024 ** 3).toFixed(1)}GB`);
  } catch { return []; }
}
function saveState(sid, st) { try { fs.mkdirSync(path.dirname(stateFile(sid)), { recursive: true }); fs.writeFileSync(stateFile(sid), JSON.stringify(st)); } catch {} }
// 一番新しい画面のファイル (src の .vue・CSS) の Edit / Write / MultiEdit の tool_use の id。無ければ ""
function lastUiEdit(text) {
  let id = "";
  const re = /"type":"tool_use","id":"([^"]+)","name":"(?:Edit|Write|MultiEdit)","input":\{"file_path":"[^"]*[\\/]src[\\/][^"]*\.(?:vue|css)"/g;
  for (const m of text.matchAll(re)) id = m[1];
  return id;
}
// 自分のセッションの紙 (題・アーカイブ済みか)。紙の場所は一度探したら覚える (題は変わるので中身は毎回読む)
function ownSession(sid) {
  if (!sid) return undefined;
  const cache = path.join(os.tmpdir(), "exiledesk-notices", "session-files.json");
  let seen = {};
  try { seen = JSON.parse(fs.readFileSync(cache, "utf8")); } catch {}
  const read = (p) => { try { const j = JSON.parse(fs.readFileSync(p, "utf8")); return j.cliSessionId === sid ? { title: String(j.title || ""), archived: !!j.isArchived } : undefined; } catch { return undefined; } };
  // 紙の無いセッション (デスクトップの外など) は 10 分探し直さない
  if (/^none:\d+$/.test(seen[sid] || "")) { if (Date.now() - Number(seen[sid].slice(5)) < 600_000) return undefined; }
  else if (seen[sid]) { const i = read(seen[sid]); if (i) return i; }
  let found;
  const walkJson = (d, depth) => {
    let ents = [];
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (found) return;
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 2) walkJson(p, depth + 1);
      else if (e.isFile() && e.name.startsWith("local_") && e.name.endsWith(".json")) {
        try { if (fs.readFileSync(p, "utf8").includes(sid) && read(p)) found = p; } catch {}
      }
    }
  };
  walkJson(path.join(process.env.APPDATA || "", "Claude", "claude-code-sessions"), 0);
  seen[sid] = found || `none:${Date.now()}`;
  try { fs.mkdirSync(path.dirname(cache), { recursive: true }); fs.writeFileSync(cache, JSON.stringify(seen)); } catch {}
  return found ? read(found) : undefined;
}
function readHead(p, max) {
  try { const fd = fs.openSync(p, "r"); const buf = Buffer.alloc(max); const len = fs.readSync(fd, buf, 0, max, 0); fs.closeSync(fd); return buf.toString("utf8", 0, len); } catch { return ""; }
}
// デスクトップのセッション (cliSessionId → 題・アーカイブ済みか)。読めなければ空
function desktopSessions() {
  const map = new Map();
  const walkJson = (d, depth) => {
    let ents = [];
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 2) walkJson(p, depth + 1);
      else if (e.isFile() && e.name.startsWith("local_") && e.name.endsWith(".json"))
        try {
          const j = JSON.parse(fs.readFileSync(p, "utf8"));
          if (j.cliSessionId) map.set(j.cliSessionId, {
            title: String(j.title || ""), archived: !!j.isArchived, id: String(j.sessionId || ""), cwd: String(j.cwd || ""),
            edge: Number(j.lastTurnEdgeAt || j.lastActivityAt || 0), status: String((j.postTurnSummary && j.postTurnSummary.status_category) || ""),
          });
        } catch {}
    }
  };
  walkJson(path.join(process.env.APPDATA || "", "Claude", "claude-code-sessions"), 0);
  return map;
}
// ブラックか = 題の頭が「ブラック」(題が引けなければ、最初の頼みの「あなたはブラック」。「あなたはブラックの係」は係なので数えない)
function isBlack(tp, info) {
  if (info && info.title) return /^ブラック/.test(info.title);
  return /あなたはブラック(?!の)/.test(readHead(tp, 60000));
}
// 控えが立った = ほかのセッションの題に「：<自分の名前> の控え」がある (例「ブラック 58 代目：57 代目の控え」「シミュ部長 sim-light25：sim-light24 の控え」)
function handedOver(info, desk) {
  if (!info || !info.title) return false;
  const own = info.title.split(/[：:]/)[0].trim();
  for (const o of desk.values()) {
    if (o === info) continue;
    const m = o.title.match(/[：:]\s*(.+?)\s*の控え/);
    if (m && new RegExp(`(^|\\s)${m[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`).test(own)) return true;
  }
  return false;
}
// 同じセッションに同じ知らせを 1 回だけ出す (出したら印を置く)
function firstTime(sid, key) {
  if (!sid) return true;
  const f = path.join(os.tmpdir(), "exiledesk-notices", `${sid}-${key}`);
  if (fs.existsSync(f)) return false;
  try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, ""); } catch {}
  return true;
}
// この 1 時間に動いた ExileDesk のセッション (worktree も) で SPARE 件を超えた物。アーカイブ済み・控えの立った物は数えない。名前はデスクトップの題 (無ければ最初の頼みの「あなたは○○」)
function longSessions(self, desk) {
  const root = path.join(os.homedir(), ".claude", "projects");
  const out = [];
  let projs = [];
  try { projs = fs.readdirSync(root).filter((d) => d.startsWith(PROJ)); } catch { return out; }
  for (const d of projs) {
    let files = [];
    try { files = fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith(".jsonl")); } catch { continue; }
    for (const f of files) {
      const p = path.join(root, d, f);
      if (path.resolve(p) === path.resolve(self)) continue;
      try { if (Date.now() - fs.statSync(p).mtimeMs > 3600_000) continue; } catch { continue; }
      const info = desk.get(f.replace(/\.jsonl$/, ""));
      // 交代した前の物 (題に「(前」) は控えでなく【終わり】の方に出す (G-37 ①)
      if (info && (info.archived || handedOver(info, desk) || /[(（]前/.test(info.title))) continue;
      const n = ctxTokens(p);
      if (n < LONG) continue;
      const m = readHead(p, 60000).match(/あなたは([^\s。、,(（\\"]{2,30})/);
      out.push(`${info && info.title ? info.title.split(/[：:]/)[0].trim() : m ? m[1] : f.slice(0, 8)} (${man(n)})`);
    }
  }
  return out;
}
// アーカイブしていない ExileDesk のセッション (worktree も) で、題に「(前」がある物だけ (G-37 ①、12-10 D)。時間では絞らない (止まった物ほど古い)
function endedSessions(self, desk) {
  const root = path.join(os.homedir(), ".claude", "projects");
  const out = [];
  let projs = [];
  try { projs = fs.readdirSync(root).filter((d) => d.startsWith(PROJ)); } catch { return out; }
  for (const d of projs) {
    for (const [cli, info] of desk) {
      if (info.archived) continue;
      const p = path.join(root, d, `${cli}.jsonl`);
      if (path.resolve(p) === path.resolve(self) || !fs.existsSync(p)) continue;
      const before = /[(（]前/.test(info.title);
      const n = ctxTokens(p);
      // 【終わり】は交代した前の物 (題に「(前」) だけ。限界を超えただけの物はどの一覧にも出さない (G-37 ①、12-10 D)
      if (before) out.push(`${info.title || cli.slice(0, 8)} (${man(n)})`);
    }
  }
  return out;
}
// アーカイブしていない ExileDesk のセッション (worktree も) で、最後の番の終わりから 10 分以上止まっている物 (自分と【毎週…】などの予定の物は除く)。
// 状態はアプリの番の終わりの一言 (completed = 済んだ・review_ready = 見せ待ち・blocked = 詰まり)
function stoppedSessions(sid, desk) {
  const word = { completed: "済んだ", review_ready: "見せ待ち", blocked: "詰まり" };
  const out = [];
  for (const [cli, info] of desk) {
    if (cli === sid || info.archived || !/ExileDesk/i.test(info.cwd) || /^【/.test(info.title)) continue;
    const min = Math.round((Date.now() - info.edge) / 60000);
    if (!info.edge || min < 10) continue;
    out.push(`${info.title || info.id.slice(0, 14)} (${info.id.slice(0, 14)}・${word[info.status] || "止まり"}・${min >= 120 ? `${Math.round(min / 60)} 時間` : `${min} 分`})`);
  }
  return out;
}
function readTail(p, max) {
  try { const st = fs.statSync(p); const fd = fs.openSync(p, "r"); const len = Math.min(max, st.size); const buf = Buffer.alloc(len); fs.readSync(fd, buf, 0, len, st.size - len); fs.closeSync(fd); return buf.toString("utf8"); } catch { return ""; }
}
function walk(d, depth = 0) {
  const out = [];
  if (depth > 3) return out;
  let ents = [];
  try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return out; }
  // git の写し (.git のある所、置き場の worktree など) と node_modules の中は repo の絵なので数えない
  for (const e of ents) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules" && e.name !== ".git" && !fs.existsSync(path.join(f, ".git"))) out.push(...walk(f, depth + 1)); }
    else out.push(f);
  }
  return out;
}
function orphanProcs(sid, cwd) {
  const keys = [sid, /worktrees/i.test(cwd) ? cwd : ""].filter(Boolean).map((k) => k.replace(/\\/g, "/").toLowerCase());
  if (!keys.length) return [];
  try {
    const ps = "Get-CimInstance Win32_Process | select ProcessId,ParentProcessId,Name,CommandLine | ConvertTo-Json -Compress";
    const all = JSON.parse(execSync(`powershell -NoProfile -Command "${ps}"`, { encoding: "utf8", windowsHide: true, timeout: 8000, maxBuffer: 64 << 20 }));
    const alive = new Set(all.map((p) => p.ProcessId));
    return all.filter((p) => /^(bash|sh|node|python)\.exe$/i.test(p.Name) && !alive.has(p.ParentProcessId)
      && keys.some((k) => String(p.CommandLine || "").replace(/\\/g, "/").toLowerCase().includes(k)));
  } catch { return []; }
}
// このセッションが書いた回しの記録: 裏で回したコマンドに出てくる -run.log と、> / >> / tee / Add-Content などで書き足した -run.log。
// 読んだだけ (cat・tail・Monitor など、ほかのセッションの記録を見た) の物は数えない。記録は 1 行ずつ JSON で読む (引用符の中のパスも拾う)
function runLogsOf(text) {
  const logs = new Set();
  for (const line of text.split("\n")) {
    if (!line.includes("-run.log")) continue;
    let j;
    try { j = JSON.parse(line); } catch { continue; }
    const items = Array.isArray(j?.message?.content) ? j.message.content : [];
    for (const it of items) {
      if (it?.type !== "tool_use" || typeof it.input?.command !== "string") continue;
      const cmd = it.input.command.replace(/\\/g, "/");
      for (const f of cmd.matchAll(/[A-Za-z]:\/[^\s'"<>|]*?-run\.log/g)) {
        const before = cmd.slice(0, f.index);
        if (it.input.run_in_background || /(>>?|\btee(\s+-a)?|Add-Content(\s+-Path)?|Out-File(\s+-FilePath)?|Set-Content(\s+-Path)?)\s*["']?$/i.test(before)) logs.add(f[0]);
      }
    }
  }
  return logs;
}
function liveRunLog(text) {
  for (const f of runLogsOf(text)) {
    try {
      const st = fs.statSync(f), last = readTail(f, 4000).trim().split(/\r?\n/).pop() || "";
      if (!/済み|中止/.test(last) && Date.now() - st.mtimeMs <= 60_000) return true;
    } catch {}
  }
  return false;
}
function staleRunLogs(text) {
  const logs = runLogsOf(text);
  const out = [];
  for (const f of logs) {
    try {
      const st = fs.statSync(f), last = readTail(f, 4000).trim().split(/\r?\n/).pop() || "";
      if (!/済み|中止/.test(last) && Date.now() - st.mtimeMs > 60_000) out.push(f);
    } catch {}
  }
  return out;
}
function listeningPorts() {
  const set = new Set();
  try {
    const out = execSync("netstat -ano -p TCP", { encoding: "utf8", windowsHide: true, timeout: 5000 });
    for (const line of out.split(/\r?\n/)) { const m = line.match(/^\s*TCP\s+\S+:(\d+)\s+\S+\s+LISTENING/i); if (m) set.add(Number(m[1])); }
  } catch {}
  return set;
}
