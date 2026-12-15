// rewrite.cjs — 止めずに直して通す (12-10 止めすぎの棚卸し、監査部長 3 代目。オーナー「できるだけ少数精鋭」)。
// 12-01〜12-10 の記録で、形だけの止め (2 分の表の回し・Monitor の形・紙の丸読み・絵の render・係の model と進み具合の文) は
// 止めた後 8〜9 割が 3 分以内に形を替えて通っていた = 止めは AI の 1 往復を食うだけ。決まりの中身は変えず、
// 決まりどおりの形に直して通し (PreToolUse の updatedInput)、直した事を知らせに出す。直せない物はこれまでどおり止める。
// 返り: { input: 直した tool_input (直さなければ null), notes: 知らせ[] }
const org = require(require("path").join(__dirname, "org-guard.cjs")); // Monitor の通す形・役の読み (guard と同じ 1 つ)
const cr = require(require("path").join(__dirname, "cmd-read.cjs")); // コマンドの読みの土台 (行の継ぎ・引用符)
const READ_HEAD = 200; // 紙の丸読み・長いファイルは頭のこの行数だけ渡す
const PROGRESS_RULE = "進み具合は <共有メモ>\\progress\\<名前>.md の一番上の 今・詰まり・更新 を段ごとに書き換え、回す時は progress\\<名前>-run.log に区切りごとに 1 行足し、Monitor で `node scripts/watch-run-log.mjs <run.log の絶対パス>` を見る (G-45)。";

function fix(tool, ti, ctx) {
  const notes = [];
  const out = { ...ti };
  let changed = false;
  const set = (k, v, note) => { out[k] = v; changed = true; notes.push(note); };

  // G-45 ③: 2 分を超えて待つ表の回し → 2 分で切る形に (長い物は裏で回す)
  // 直した物は permissionDecision allow で通るので、G-31 が窓で聞く危ない形 (push・reset・stash・rm など) は直さず今までどおり止める
  const RISKY = /\b(push|reset|stash|checkout|switch|rebase|rm|Remove-Item|format|del|rmdir)\b/i;
  // 危ない語は生の字と、読みの土台でそろえた形 (行の継ぎを畳む)・ほどいた形 (語の引用符と \ を外す) の全部で探す (pu\⏎sh・pu""sh を直して通さない)
  const risky = (c) => [c, cr.tidy(c, tool === "PowerShell"), cr.plain(c, tool === "PowerShell")].some((s) => RISKY.test(s));
  if ((tool === "Bash" || tool === "PowerShell") && !ti.run_in_background && Number(ti.timeout) > 120000 && !risky(String(ti.command || "")))
    set("timeout", 120000, "表の回しは 2 分で切る形に直した (G-45)。2 分を超える物は run_in_background で回し、run.log と Monitor で見る");

  // G-45 ⑤: run.log を見る Monitor → watch-run-log.mjs を通す形に (記録のパスはそのまま、相対なら repo から)
  if (tool === "Monitor") {
    const mc = cr.tidy(String(ti.command || ""));
    const m = mc.match(/(["']?)([^\s"'|;&<>]*-run\.log)\1/);
    if (m && !org.monitorOk(mc)) // 1215-B-10: 注釈に台本の名前を書いた tail -f も直す
      set("command", `node "${ctx.repo}/scripts/watch-run-log.mjs" "${m[2]}"`, `Monitor を scripts/watch-run-log.mjs を通す形に直した (G-45 ⑤、記録 ${m[2]})`);
  }

  // G-54 ⑥⑦ (b): limit の無い Read が止まる時 (紙の丸読み・長いファイル) → 頭の READ_HEAD 行だけ渡す
  if (tool === "Read" && ti.limit == null && ctx.longWhy) {
    set("limit", READ_HEAD, `Read に limit ${READ_HEAD} を付けて頭だけ渡した (G-54 ⑥⑦)。続きは Grep で行を探して offset で`);
  }

  // G-53 ④: 絵を送る時は render
  if (tool === "SendUserFile" && ti.display !== "render" && (Array.isArray(ti.files) ? ti.files : []).some((f) => /\.(png|jpe?g|webp|gif|bmp)$/i.test(String(f))))
    set("display", "render", "絵なので SendUserFile を display: \"render\" に直した (G-53 ④)");

  // G-54 ③・G-45 ①: 係を立てる時の model と進み具合の決まり (1215-B-14: 飛ばすのは札から始める・オーナーに聞く札・fork・クラウドだけ。役は題の中で先に出る名前)
  if (tool === "mcp__ccd_session__start_session" && !ti.proposal_id && ti.initiation !== "offer" && ti.context !== "fork" && ti.target !== "cloud") {
    const title = String(ti.title || ""), head = String(ti.prompt || "").slice(0, 300), m = String(ti.model || "");
    const { thinking, role } = org.roleOf(title, head);
    const want = !thinking && role ? "claude-sonnet-5-5" : "claude-opus-5-5";
    if (!m) set("model", want, `model が無いので ${want} にした (G-54 ③${role ? `、「${role}」は手順だけの役` : ""})`);
    else if (!thinking && role && !/sonnet/i.test(m)) set("model", "claude-sonnet-5-5", `「${role}」は手順だけの役なので model を claude-sonnet-5-5 に直した (G-54 ③)`);
  }
  if (tool === "mcp__ccd_session__start_session" && !ti.proposal_id && ti.prompt) {
    const p = String(ti.prompt);
    if (!/progress[\\/]/.test(p) || !/-run\.log/.test(p)) set("prompt", `${p}\n\n${PROGRESS_RULE}`, "頼みの文の末に進み具合の決まり (G-45 ①) を足した");
  }
  if (tool === "mcp__ccd_session__hand_off_to_session" && ti.remaining_plan) {
    const p = String(ti.remaining_plan);
    if (!/progress[\\/]/.test(p) || !/-run\.log/.test(p)) set("remaining_plan", `${p}\n\n${PROGRESS_RULE}`, "渡す計画の末に進み具合の決まり (G-45 ①) を足した");
  }
  return { input: changed ? out : null, notes };
}

module.exports = { fix };
