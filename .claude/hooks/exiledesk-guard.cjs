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
const cr = require(path.join(__dirname, "cmd-read.cjs")); // コマンドの読みの土台 (継ぎ・注・>| をそろえる・引用符の外で区切る・読むだけの区切り、12-15 総点検)
const relRead = require(path.join(__dirname, "release-read.cjs")); // 出しの読み (G-38 ①・G-44・G-65 ⑤: 区切りごとの語・package.json の口の中身・門を見る直の出し、12-15 総点検)
const prodWrite = require(path.join(__dirname, "prod-write.cjs")); // 本番に効くファイルの書き (G-38 ② RELEASED の形・Y-116 / Y-118 止めるスイッチとアナウンス・Y-114 合言葉、12-15 総点検)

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
const WRITE_VERB = new RegExp(String.raw`(?:^|[\s("'\x60])(?:sed\s+(?:-[^\s]*\s+)*-[a-zA-Z]*i|perl\s+-[a-zA-Z]*i|tee|cp|mv|rm|ln|truncate|install|dd|Set-Content|Out-File|Add-Content|Clear-Content|Copy-Item|Move-Item|Remove-Item|New-Item|Rename-Item|sc|ac|del|copy|move|ren)\b|\b(?:write|append|copy|rm|unlink|rename|truncate)File\w*|\bfs\.(?:write|append|copy|rm|unlink|rename|truncate)\w*|${fixonly.GITP}(?:checkout|restore|apply|mv|rm|am)\b|\bpatch\b|\[IO\.File\]::Write`, "i");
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
const winPath = (p) => cr.winPath(String(p).replace(/^["']|["']$/g, "")); // 長い道の頭 (\\?\ ・\\.\ ・\\<名前>\C$\) も剥ぐ (1215-R1-1)
// 同じコマンドの中で決めた変数 (Bash の R=… / G="git -C …"、PowerShell の $W = "…") を中身に置き換える (中身は読みの土台 cmd-read.cjs)
const expandVars = cr.expandVars;

// 組織の癖の部品 (題の読み・G-60・G-45 ②・Monitor・係を立てる) と持ち場の部品 (Bash の書く先・commit の中身・道の実の形)
const org = require(path.join(__dirname, "org-guard.cjs"));
const own = require(path.join(__dirname, "own-write.cjs"));
// デスクトップのセッションの題と id (local_…) を session_id から引く。題は毎回紙から読む (覚えるのは紙の場所だけ、1215-B-2・1215-B-3)。引けなければ空
const sessionLocal = (id) => org.sessionInfo(id).local;
const sessionTitle = (id) => org.sessionInfo(id).title;

// 持ち場 (G-41): 題から読んだ部の物でないファイルを返す。部の分からないセッションは見ない
function foreignFiles(input, files) {
  try {
    const title = sessionTitle(input.session_id);
    const dept = DEPTS.find(([re]) => re.test(title));
    if (!dept) return null;
    const rel = [...new Set(files
      .map((f) => f.replace(/\\/g, "/").replace(new RegExp(`^${REPO}/(\\.claude/worktrees/[^/]+/)?`, "i"), ""))
      .filter((f) => /^(src|server|scripts)\//.test(f)))];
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

// 出しの見張り (G-38・G-44・G-42・G-65 ⑤) の判定は隣の release-read.cjs の kinds (12-15 総点検の出しの読みの件)。区切りごとに語で読み、1 つでも当たれば出し:
// prod = 本番の出し (deploy:web・bump-version.mjs・release-log.mjs <版> deploy) / web = deploy:web / direct = サーバーの口を直に呼ぶ・wrangler の出しと本番を変える wrangler・Cloudflare の API の書き
// (試しは --dry-run の語がどれも真の時だけ) / gate = 出しの門を見る直の wrangler / swap = 送り先を替える引数 / webDirs = deploy:web の見る場所。
// 口 (pnpm / npm / yarn <名前>・node --run <名前>・/式/ の名前) は package.json の中身まで開いて同じ読みに通す。字を探す・出すだけの区切り (grep・echo・git log) と git の文は字が入っていても出しと見ない
// 12-10 棚卸し: 字が在るだけ (node -e で package.json を読む・ls …/bump-version.mjs) で止めていた 18 回は 18 回とも形を替えて通った。打つ形だけを出しと見る
// 読むだけの区切りの式と、引用符の外の区切りは読みの土台 cmd-read.cjs の 1 つ (12-15 総点検 1215-A2-12: 中で動く物 $( )・` `・<( )・system( のある区切りは読むだけと見ない。node --check <1 つ> は読むだけ)
const READ_ONLY = { test: (s) => cr.readOnly(s) };
// 区切り (; & | 改行) は引用符の外だけで切る (grep -E "済み|deploy:web" の模様の中を出しと読んでいた、12-10 B12)。bash -c "…" の中は 1 つの区切りのまま見る。\ の次の 1 字は飛ばす
const splitOutside = cr.splitOutside;

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let input;
  // 1215-B-22: 壊れた入力 (閉じていない JSON・空) は黙って通さない (入口 run.cjs が止める)
  try { input = JSON.parse(raw); } catch { throw new Error("入力を読めない (壊れた JSON・空)"); }
  if (!input || typeof input !== "object") throw new Error("入力を読めない (形が違う)");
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
  // 見張りが信じる記録 (会話の記録 .claude/projects/**.jsonl・フックの覚え exiledesk-*.json) は道具で書かない・消さない (隣の keep.cjs、12-15 総点検 1215-B-1・1215-B-2・1215-B-16)
  const keep = require(path.join(__dirname, "keep.cjs"));
  { const kb = keep.keepBlock(tool, ti, input.cwd); if (kb) block(kb); }
  // Y-114 管理画面の合言葉のファイルは Read・Grep でも読まない / Y-116・Y-118 止めるスイッチ・全体アナウンスの Edit・Write は印 d1 (隣の prod-write.cjs、12-15 総点検 1215-F-6・1215-E-6。Bash は下で変数を開いた形とほどいた形に当てる)
  { const nr = prodWrite.nonceRead(tool, ti); if (nr) block(nr); }
  if (tool === "Edit" || tool === "Write" || tool === "MultiEdit") { const sw = prodWrite.signalWhy(tool, ti, input.cwd, REPO); if (sw && !marks.ok("d1")) block(sw); }

  // G-52 空振りの監視を立て直さない (オーナー 11-14「何も動いてなかったら即監視解いて良いよ」「フックしといてこれ夜中トークンめっちゃつかったやろ」)
  // 一番新しい Monitor の期限切れが「新しい行 0」で、その後に係との送り合い・係を立てる事が無ければ止める
  if (tool === "Monitor") {
    // 1215-B-10: 送り合いは記録の行の形 (ほかのセッションからの行・SendMessage / start_session の呼び) で見る。字が在るだけでは数えない
    if (org.monitorStale(input.transcript_path))
      block("前の監視は新しい行 0 のまま期限が来た。何も動いていない時は立て直さない (G-52)。係に頼みを出したか係から知らせが来てから立てる");
    // G-45 ②⑤ (オーナー 11-18「トークンの減りがぐろい」・12-04「機械管理するにあたっておすすめを頼む」= ア): 回しの記録を見る見張りは scripts/watch-run-log.mjs を通す。
    // 済み・中止・エラーなどの行だけ通し (1 行ごとに起こすと毎回会話を全部読み直す)、記録が 10 分伸びなければ「止まり」を出して起こす (12-04 シミュ部長が 22 分止まった)
    // 1215-B-10: 通す形は node <…>watch-run-log.mjs <記録> だけ (注釈に名前を書いた tail -f・glob の名前は通さない)
    const mc = String(ti.command || "");
    if (org.runLogish(mc) && !org.monitorOk(mc))
      block("回しの記録の見張りは scripts/watch-run-log.mjs を通す (G-45 ②⑤)。node scripts/watch-run-log.mjs progress/<名前>-run.log で、済み・中止・エラー・止ま・詰ま の行だけと、10 分伸びない時の「止まり」が出る。止まりが出たら回しを TaskStop で止めてブラックへ 1 行");
  }

  // 1215-B-14: 札の id (proposal_id) は、このセッションの札の戻りにある物だけ (作った id で見張りを飛ばさない)。G-54 ③ (オーナー 11-18「フックでお勧め」「フェーブルは週間上限も使うよ」): 係を立てる時はモデルを書く。
  //   手順だけの役は Sonnet (11-29 オーナー「1と2でいこう」)。役は題の中で先に出る名前と、頼みの文の頭 (「あなたは…」の 300 字) で見る (部品 org-guard.cjs の startWhy)
  if (tool === "mcp__ccd_session__start_session") { const sw = org.startWhy(ti, input.transcript_path); if (sw) block(sw); }
  // G-68 (オーナー 12-10「たててがないかぎりたてるなよ」): ブラックは一番新しいオーナーの発言に「たてて」が無い番で立てない (隣の start-guard.cjs)。今の作業を別のセッションへ渡す hand_off も同じ (1215-B-15)
  if (tool === "mcp__ccd_session__start_session" || tool === "mcp__ccd_session__hand_off_to_session") { const sb = require(path.join(__dirname, "start-guard.cjs")).startBlock(tool, ti, input, sessionTitle(input.session_id)); if (sb) block(sb); }
  // G-68 後半 (オーナー 12-12「それフックで」): 立てる前に聞く wrap_up には「たてて」のボタン
  if (tool === "mcp__ccd_turn__wrap_up") { const bb = require(path.join(__dirname, "start-guard.cjs")).buttonBlock(tool, ti, sessionTitle(input.session_id)); if (bb) block(bb); }

  // G-60 係は自分でサーバーを立てない (オーナー 11-29「セッションでされると気づかないからこれフックね立てる許可はブラックで許可を出す」「そやで結構止まるんよな」)
  // 係の許可の窓はオーナーが気づかず止まる。ブラック・サーバー係は通す。ほかは印 SERVER_MARK (1 行 1 つ、題の中の名前) に自分の題の名前があれば通す
  {
    // 1215-B-7・1215-B-8・1215-A2-19・1215-A2-22: 区切りごとに打つ形を読む (pnpm の口の値・node で直に・py -m。探す・並べるだけの区切りは字があっても数えない、部品 org-guard.cjs の isServer)
    const server = (tool === "mcp__Claude_Browser__preview_start" && ti.name) || ((tool === "Bash" || tool === "PowerShell") && org.isServer(expandVars(String(ti.command || "")), tool === "PowerShell"));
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
    // 入口で 1 回そろえる (12-15 総点検 1215-A2-03・1215-A1-02): 行の継ぎ (Bash は \⏎、PowerShell は `⏎) を畳む・# の注を落とす・>| &> >&名前 を > に。下の見張りは全部そろえた形で読む
    const ps = tool === "PowerShell";
    const cmd = cr.tidy(String(ti.command || ""), ps);
    // 2a. 2 分を超えて待つ表の回しは止める (途中が見えないまま最大 10 分回る)。長い物は裏で回し、記録と Monitor を通す
    if (!ti.run_in_background && Number(ti.timeout) > 120000)
      block("2 分を超えて待つ回しは表で回さない (G-45、途中が見えない)。run_in_background で回し、出力を progress\\<名前>-run.log へ区切りごとに 1 行書き足して、Monitor で見張る");
    // 2. 裏で回す物は回しの記録 (-run.log) に書く。dev サーバー (vite・dev:web・preview) は除く
    // (「preview」は pnpm / npm の台本の名前の時だけ。ExileDesk-preview のパスの台本は除かない)
    // 12-10 棚卸し: 止めた 252 回の多くは短い裏の回し (git・build など)。止めるのは長く回る台本だけ (LONG_RUN)、ほかは知らせ
    // 1215-B-9: 旗 (run_in_background) が無くても `… &`・nohup・Start-Process は裏の回し。dev サーバーは打つ形で見分け (vite.config.ts の字では除かない)、-run.log は注釈の外に書いてある時だけ数える (部品 org-guard.cjs の bgRun・LONG_RUN)
    const bg = org.bgRun(cmd, !!ti.run_in_background, ps);
    if (bg)
      (bg === "block" ? block : (w) => notes.push(w))("裏で回す物は回しの記録が要る (G-45): 台本の出力を progress\\<名前>-run.log へ区切りごとに 1 行 (時刻・何通り目 / 全部・今の所・止まりと理由・JS エラーの数、最後に「済み」) 書き足す形にし、立てた後すぐ Monitor でその run.log を node scripts/watch-run-log.mjs で見張る (済み・中止・エラー・止ま・詰まの行だけ、G-45 ②⑤)。進んでいない・同じ所の繰り返しならすぐ止める (G-26)");
    // G-41 (1215-B-4): Bash / PowerShell の書く先 (sed -i・cp・mv・rm・tee・> ・git checkout / restore・node -e や python -c の書く呼び) も持ち場で見る。読むだけ・一時の置き場への写しは数えない (部品 own-write.cjs)
    //   入口の絞り: 道の字が無くても、差分を当てる手 (git apply・git am・patch) は中身の道で見る (1215-R2-9)
    if (/src|server|scripts|\b(?:apply|am|patch)\b/i.test(`${cmd} ${input.cwd || ""}`)) {
      const ev = expandVars(cmd);
      const wt = [...new Set([ev, require(path.join(__dirname, "holes.cjs")).unsplit(ev)].flatMap((c) => own.writeTargets(c, input.cwd, 0, ps)))].map((f) => (/^[A-Za-z]:\//.test(f) ? own.realPath(f) : f));
      const fw = wt.length ? foreignFiles(input, wt) : null;
      if (fw) block(`${foreignWhy(fw)} (Bash・PowerShell・台本の字で書くのも同じ。読むだけ・自分の一時の置き場への写しは通る)`);
    }
    // stash・--autostash・add -A・reset --hard・ブランチの切り替え・soft origin・PR ほか壊す系 (G-32・G-34・B9) は部品 wreck.cjs の wreckBlock (下、変数を開いた形とほどいた形の両方で。
    //    生の字で読むと "stash"・$X・gh pr new が通り、grep や commit の文の中の字で止まっていた = 12-15 総点検 1215-A2-10・21)
    // G-48 (11-22): Bash / PowerShell からフック・台本・持ち物の表を書き換える (sed -i・>・tee・cp・Set-Content・writeFileSync など) のも印が要る。
    //    区切り (; & | 改行) ごとに、守る物の名前と書き換えの語が同じ区切りにあれば止める。heredoc の中身と git の文は見ない。
    //    書き換えの語は、台本を回すだけの引数 (node scripts/bump-version.mjs patch) と書く言葉の無い node -e を除いた字で探す (1215-A1-01・1215-D-15)
    if (!marks.ok("hooks")) {
      const copyOut = (s) => require(path.join(__dirname, "holes.cjs")).copyOut(s, { cwd: input.cwd, all: cmd, hookFile: ci().HOOK_FILE, ps }); // 守る物が写しの元なだけの cp は書き換えでない (1215-R4-a)
      const hit = cr.quiet(cmd, ps).split(/[;&|\n]+/).find((s) => HOOK_NAME.test(s) && !copyOut(s) && ((!READ_ONLY.test(s) && WRITE_VERB.test(cr.verbText(s))) || new RegExp(String.raw`>\s*["']?[^\s;&|]*(?:${HOOK_NAME.source})`, "i").test(s)));
      if (hit) block(`${hooksWhy()}。Bash・PowerShell・台本からの書き換えも同じ (「${hit.trim().slice(0, 60)}」)`);
    }
    // recipe E20 (12-05 オーナー「作ろう」= 穴の案 v3.1 の 4): 数えの控えの書き直し (tree-shown-guard.mjs --write-baseline) も印 hooks (G-38b、引用入り) が要る
    if (/tree-shown-guard\.mjs[^;&|\n]*--write-baseline/.test(cmd) && !marks.ok("hooks")) block(`数えの控え (scripts/tree-count-baseline.json) の書き直しは、オーナーの OK の後にブラックが置く印 (${HOOKS_MARK}) が要る (G-48・G-38b・recipe E20)${marks.tip("hooks")}`);
    // G-33 (12-10 棚卸し): 止めた 864 回 (全部の止めの 3 割) のうち 811 回が 3 分以内に形を替えて通った。許可の窓は G-31 (auto-allow-bash) が開けるので知らせだけ
    if (/(^|[;&|]\s*)cd\s+[^;&|\n]+?\s*(&&|;)/.test(cmd)) notes.push("cd のつなぎより git -C や絶対パスで (G-33。許可の窓は G-31 が開ける)");

    // 設計図が先 (G-35、10-29 オーナー「全部フックでええんやないか」、G-20): エンジン・エミュ・シミュ・共通の部品のコードの commit は、
    //    同じ commit に docs/spec/ があるか、commit の文に設計図の番号 (S-50b・M-31・E-33 など) が要る
    const ecmd = expandVars(cmd);
    const at = { cwd: input.cwd, ps };
    const reply = require(path.join(__dirname, "reply-check.cjs")), admin = require(path.join(__dirname, "admin-guard.cjs"));
    // G-59 要望の返事は強制で届ける (隣の reply-check.cjs)
    { const rp = reply.replyBlock(ecmd, REPO, at); if (rp) block(rp); }
    // G-58 動画の章を作る前の読みの確かめ (隣の reading-check.cjs、12-09 戻した)
    { const rd = require(path.join(__dirname, "reading-check.cjs")).readingBlock(ecmd, REPO, ps); if (rd) block(rd); }
    { const gb = more.gateBlock(ecmd, marks.ok("hooks")); if (gb) block(gb); } // G-46 git の見張りを飛ばす・外す (12-05、12-10 B3)
    { const wb = more.wreckBlock(ecmd, input.cwd || "", ps, cmd); if (wb) block(wb); } // G-32・G-34・B9 壊す系 (12-10)。消す・動かす先は上から順に開いた形でも見る (1215-R5-7)
    { const ab = admin.adminBlock(ecmd, at); if (ab) block(ab); } // Y-114 AI は管理画面の書く口を叩かない (12-06)
    // Y-116・Y-118 止めるスイッチ・全体アナウンスを Bash・台本で書く・消す時は印 d1 (隣の prod-write.cjs、12-15 総点検 1215-E-6)
    const signal = (c) => { const sw = prodWrite.signalWhy(tool, { command: c }, input.cwd, REPO); if (sw && !marks.ok("d1")) block(sw); };
    signal(ecmd);
    // 抜け道の形をほどいて同じ見張りをもう一度 (12-10 監査 holes76、隣の holes.cjs): 字の割り・glob・cd の後の名前・$(…)・シェルの heredoc・写しの道具
    const holes = require(path.join(__dirname, "holes.cjs"));
    const hcmd = holes.resolve(ecmd, { cwd: input.cwd, repo: REPO, hookFile: () => ci().HOOK_FILE, ps });
    const relOf = (s, bare) => relRead.kinds(s, { cwd: input.cwd, ps, repo: REPO, bare });
    {
      if (hcmd !== cmd) {
        const pb = marks.placeBlock(tool, { command: hcmd }, input); if (pb) block(pb);
        const gb = more.gateBlock(hcmd, marks.ok("hooks")); if (gb) block(gb);
        const wb = more.wreckBlock(hcmd, input.cwd || "", ps); if (wb) block(wb);
        const kb = keep.keepBlock(tool, { command: hcmd }, input.cwd); if (kb) block(kb);
        // 12-15 総点検 1215-F-5: 管理画面・返事・D1 / KV・スイッチの見張りもほどいた形に当てる (--rem""ote・k""v・14""70)
        const ab = admin.adminBlock(hcmd, at); if (ab) block(ab);
        const rp = reply.replyBlock(hcmd, REPO, at); if (rp) block(rp);
        const d1 = marks.d1Block(hcmd, input.cwd, ps); if (d1) block(d1);
        signal(hcmd);
      }
      const hb = holes.block(hcmd, { raw: cmd, cwd: input.cwd, repo: REPO, hookFile: () => ci().HOOK_FILE, hookName: () => ci().HOOK_NAME, hooksOk: marks.ok("hooks"), releaseOk: releaseOk(), d1Ok: marks.ok("d1"), WRITE_VERB, READ_ONLY, hooksWhy, releaseKinds: (s) => relOf(s, true), splitOutside, ps });
      if (hb) block(hb);
    }
    // Y-96 本番の D1・KV の書き換え (d1 execute --remote の SELECT 以外・--file・kv put / delete・wrangler dev --remote) は印 d1。日課は台本の中 (scripts/_marks.mjs) で通る
    { const d1 = marks.d1Block(ecmd, input.cwd, ps); if (d1) block(d1); }
    // commit の時 (12-10 B2): 地図・表・G-35・40・42・46 ①〜⑤・48・55・67 は git の commit-msg (scripts/precommit-guard.mjs → commit-index.cjs) が
    //    git が本当に入れる中身 (index) と文で見る。ここ (コマンドの字) に残すのは、セッションの題が要る G-41 と、止めない知らせ G-56・G-51 だけ
    if (gitRe(String.raw`commit\b`).test(ecmd)) {
      const files = new Set();
      const base = input.cwd || process.cwd();
      const pre = (ecmd.match(gitRe(String.raw`commit\b`)) || [""])[0];
      const cdir = (pre.match(/\s-C\s+("[^"]+"|'[^']+'|\S+)/) || [])[1];
      const root = cdir && !/\$/.test(cdir) ? path.resolve(base, winPath(cdir)) : base;
      // 12-10 棚卸し: `git commit … -- <パス>` (= --only) はそのパスだけ入れる。ほかの部長が index に置いた物を自分の commit と見て止めない
      // 1215-B-5: -- なしの道 (git commit -m x <道>)・フォルダーの add (中の書きかけに開く)・cwd が下の時の相対も、作業場の頭からの名前にそろえて照らす (部品 own-write.cjs)
      const cf = own.commitFiles(ecmd, root, ps);
      cf.files.forEach((f) => files.add(f));
      const { all, amend, pending } = cf;
      const list = [...files].map((f) => f.replace(/\\/g, "/"));
      const foreign = foreignFiles(input, list);
      if (foreign) block(foreignWhy(foreign));
      // 古いスイッチ (G-56)。止めず知らせるだけ
      const fa = more.flagAgeBreaks(root, list, { all, amend, pending });
      if (fa.length) notes.push(`古いスイッチ (G-56): ${fa.slice(0, 3).join(" / ")}`);
      // G-51 の枝の突き合わせの知らせは 12-11 に外した (オーナー「もう重い奴は削除したでしょ？そのルートや台本」)
    }

    // 出しの見張り (G-38・44・42・65 ⑤)。読みは隣の release-read.cjs (区切りごとの語。heredoc の文・git の文・字を探すだけの区切りは見ない = commit の文に「deploy:web」と書いただけで止めない、11-07)。
    //    変数を開いた形とほどいた形の両方で読む (印がある時の門・G-44 も、字を割った形・heredoc の中の出しで外れない)
    const bare = cr.bare(ecmd, ps);
    const rel = relRead.merge(relOf(ecmd, false), hcmd !== cmd ? relOf(hcmd, true) : null);
    if (rel.prod && !releaseOk())
      block(`本番の出し (deploy:web・bump-version.mjs・release-log.mjs <版> deploy) は、オーナーの「出して」の後にブラックが置く印 (${MARK}) が要る (G-38・G-08・R-02・R-03)${marks.tip("release")}`);
    // サーバーの出しと直の出しも同じ印 (G-38、11-12 オーナー「問い1はア」): server/live・server/web の deploy の口を直に呼ぶ・wrangler deploy を直に打つ・本番を変える wrangler (rollback・secret・delete など)。
    // 手元で立てるだけ (wrangler dev)・--dry-run (語がどれも真の時だけ)・d1 / kv / tail / deployments の読みは出しではないので見ない
    if (rel.direct && !releaseOk())
      block(`サーバーの出し・直の出し (server/live・server/web の deploy、wrangler deploy・versions・rollback・secret・delete、Cloudflare の API の書き) も、オーナーの「出して」の後にブラックが置く印 (${MARK}) が要る (G-38・R-07)${marks.tip("release")}。手元で形だけ見るなら --dry-run`);
    // 1215-E-9: 出しの口・wrangler の出しに、送り先・送る物を替える引数を足さない (門は設定どおりの dist-web しか見ていない)
    if (rel.swap) block(`出しに送り先・送る物を替える引数 (${rel.swap}) を足さない (G-65 ⑤)。設定 (wrangler.jsonc) のとおりに出す。出すのは pnpm deploy:web か、サーバーは pnpm --dir server/live run deploy`);
    // 出しの門 (G-65 ⑤、B7、scripts/deploy-gate.mjs) = 出す前の見張りが通った印か、オーナーの言葉入りの飛ばしの印。wrangler の直の出しは門を見る (1215-E-8)。
    //    見ないのは先が server/live・server/signal と読める時だけ。口 --direct は開くかを見て、飛ばしの印で開いた時は印を消す (直の道はこの後に門を通らない、1215-E-13)
    if (rel.gate) {
      const g = require("child_process").spawnSync(process.execPath, [path.join(REPO, "scripts", "deploy-gate.mjs"), "--direct"], { cwd: REPO, encoding: "utf8", windowsHide: true, timeout: 60000 });
      if (g.status !== 0) block(`wrangler の直の出し (server/live・server/signal と読めない先): ${String(g.stderr || g.error || "出しの門が回らなかった").split(/\r?\n/)[0].slice(0, 200)}`);
    }
    // 出しの最中は push しない (R-08b): 出しの印がある間の main への push は知らせる (出す人の版上げの push もあるので止めない)
    if (releaseOk() && gitRe(String.raw`push\b`).test(bare) && !rel.prod)
      notes.push("本番の出しの印がある = 出しの最中 (R-08b)。出す人でなければ main へ push せず、ブラックの「push してよい」を待つ");
    // 更新内容の文が先 (G-44、オーナー 11-05「フックで」): v0.1.668 は notes を書く前の版上げで git の履歴 1418 件が本番に出た。
    // 出しの時も golden (G-42、11-07 オーナー OK = S6): cherry-pick・merge で入ったエンジンの直しは commit の見張りを通らないので、ここで捕まえる。
    //    見る場所は deploy:web の区切りの --dir / -C の先か、その区切りの場所 (1215-E-10: 別の区切りの -C でそらせない)
    if (rel.web) for (const d of rel.webDirs) {
      const why = relRead.changelogMissing(d);
      if (why) block(`更新内容の文が先 (G-44、R-06): ${why}`);
      // 登録の 240 秒の手前 (150 秒) で切って「回らなかった」で止める (B5。切れると黙って通っていた)
      const golden = ci().goldenBreaks("", path.resolve(d), ["src/services/craft-stage/"], [], 150000);
      if (golden.length) block(`出す前の golden (G-42): ${golden.slice(0, 3).join(" / ")}`);
    }
  }

  if (tool === "Edit" || tool === "Write" || tool === "MultiEdit") {
    // 道は解いてから照らす (.. ・ ./ ・ // ・末の . と空白・::$DATA・大文字小文字、12-10 B3。前は .claude/./hooks・.Claude/Hooks で通った)。長い道の頭 \\?\ と 8.3 の短い名 (CLAUDE~1) も実の形に (1215-R1-1・1215-R1-6)
    const fp = cr.filePath(ti.file_path);
    // 本体と、隣の作業場 (ExileDesk-preview など ExileDesk-<名前>) の守る物も (12-10 監査 holes76 B9)
    if (new RegExp(`^${REPO}(-[^/]+)?/`, "i").test(fp) && ci().HOOK_FILE.test(fp) && !marks.ok("hooks")) block(hooksWhy());
    // 見張りの場所 (.git/config・.git/hooks/) と家の登録 (~/.claude/settings(.local).json の hooks・disableAllHooks) も同じ印 (B3、監査 F5・B8)
    const home = os.homedir().replace(/\\/g, "/");
    // 1215-C-01・1215-C-03: worktree ごとの設定 (config.worktree)・属性 (info/attributes)・commit の見張りの「通った印」(exiledesk-passed) も同じ守り
    if ((/\/\.git\/(config(\.worktree)?|hooks\/[^/]+|worktrees\/[^/]+\/config\.worktree|info\/attributes|exiledesk-passed)$/i.test(fp) || new RegExp(`^${home.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/\\.claude/settings(\\.local)?\\.json$`, "i").test(fp)) && !marks.ok("hooks"))
      block(`git の見張りの場所 (.git/config・config.worktree・.git/hooks・info/attributes・通った印 exiledesk-passed) と家の登録 (~/.claude/settings.json) の書き換えも、オーナーの OK の後にブラックが置く印 (${HOOKS_MARK}) が要る (G-48・B3)${marks.tip("hooks")}`);
    const rfp = own.realPath(fp); // 1215-B-6: 8.3 の短い名前 (EXILED~1)・junction は実の道に解いてから持ち場を照らす
    const foreign = new RegExp(`^${REPO}/`, "i").test(rfp) ? foreignFiles(input, [rfp]) : null;
    if (foreign) block(foreignWhy(foreign));
    if (/src\/web\/release-flags\.ts$/i.test(fp)) {
      // G-38 ②: 書いた後の中身で比べる (隣の prod-write.cjs、12-15 総点検 1215-E-12)。名前の出入り・塊の中の "名前", とコメントでない行・塊の外のコード (flag・DEV_BUILD・OFF) の書き換えは印。
      //    名前だけ残ったスイッチの片付け (G-56 ②、表から先に消えた名前を消すだけ) とコメントだけの書きは印なしで通す
      const why = prodWrite.releasedWhy(tool, ti, fp);
      if (why && !releaseOk())
        block(`RELEASED・スイッチの入口 (src/web/release-flags.ts、本番で開ける) の書き換えは、オーナーの「出して」の後にブラックが置く印 (${MARK}) が要る (G-38 ②・G-08・R-02): ${why}。名前だけ残ったスイッチを消すなら、先に release-flags-list.ts から名前を消す (G-56 ②)`);
    }
  }
  // オーナーへ送る物と問いの癖 (G-53 ③④・G-64、owner-send.cjs)
  { const s = ownerSend.sendChecks(tool, ti, { expand: expandVars, transcript: input.transcript_path }); if (s.block) block(s.block); notes.push(...s.notes); }
  if (notes.length || rw.input) {
    const o = { hookEventName: "PreToolUse" };
    if (notes.length) o.additionalContext = `[ExileDesk の見張り] 知らせ (止めていない): ${notes.join(" / ")}`;
    if (rw.input) Object.assign(o, { permissionDecision: "allow", permissionDecisionReason: "ExileDesk の見張りが形を直して通した", updatedInput: ti });
    process.stdout.write(JSON.stringify({ hookSpecificOutput: o }));
  }
  process.exit(0);
});
