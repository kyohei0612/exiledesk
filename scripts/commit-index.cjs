// commit の見張りの本体 (12-10 監査の直し B2、フック係 fix-hooks、オーナー 12-10「おけ順番通り進めて」)。
// git の commit-msg (.githooks/commit-msg → scripts/precommit-guard.mjs) が、git が本当に入れる中身 (index) を一時の置き場に写し、
// その置き場 (root) と入るファイル (list、消したファイルも入る) と commit の文 (msg) でここを回す。
// 前は PreToolUse (exiledesk-guard.cjs) がコマンドの字と作業ツリーを読んでいたので、ほかのセッションの書きかけ・GIT_INDEX_FILE・台本の中の commit・
// 最後の ` -- ` の読み違え・同じコマンドの中の前の書き換えで素通りした (監査 audit-bypass-1210 ① の W・I1〜I4)。
// 見る物: G-48 守るファイル・G-46 の頭 (フックを変えたら README ⑥)・G-40 エンジンの見張り・G-42 golden・G-35 設計図が先・G-55 B 足すのでなく直す・
//   G-46 ①〜④ と G-55 A (check-spec-tidy --index)・札の表 (check-sim-rows)・sim-map (sim-rule-map)・地図と表 (commit-more の ruleGuards)・G-67 全写し。
// 台本が落ちた・時間切れ・立ち上がらない時は黙って通さず止める (B5 のねらい)。
// 部品 (印・案 B・地図と表) は main の作業場の .claude/hooks/ から読む (フックの入口 run.cjs と同じ = 古い枝でも今の見張り)
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync, execFileSync } = require("child_process");

const HERE = path.resolve(__dirname, "..").replace(/\\/g, "/");
// main の作業場 (git worktree list の頭)。引けなければこの置き場
const REPO = (() => {
  try {
    const out = execFileSync("git", ["-C", HERE, "worktree", "list", "--porcelain"], { encoding: "utf8", windowsHide: true, timeout: 8000, stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, GIT_DIR: "", GIT_WORK_TREE: "", GIT_INDEX_FILE: "" } });
    const m = (out.match(/^worktree (.+)$/m) || [])[1];
    if (m && fs.existsSync(path.join(m.trim(), ".claude", "hooks", "marks.cjs"))) return m.trim().replace(/\\/g, "/");
  } catch {}
  return HERE;
})();
const part = (n) => require(path.join(fs.existsSync(path.join(REPO, ".claude/hooks", n)) ? REPO : HERE, ".claude/hooks", n));
const marks = part("marks.cjs");
const fixonly = part("fixonly.cjs");
const more = part("commit-more.cjs");

const HOOKS_MARK = path.join(os.homedir(), ".claude", "exiledesk-hooks-ok");
// フックと登録・フックが呼ぶ台本と控え・持ち物の表 (G-48)。大文字小文字は見ない (Windows は同じファイル、監査 C)
// 一覧はここ 1 つ (12-10 B3: Claude のフックの Bash の名前の見張り HOOK_NAME もここから作る。前は 2 か所に別々に書いて食い違っていた)。
// 足した物 (B3、監査 audit-bypass-1210 ⑥): 出しの見張り (pre-deploy-*・visual-guard*・recipe-guards・deploy-gate)・版上げ・合図の出し・記録の見張り・
//   エンジンの数の入口・監査の台本・commit の当て直し (push-guard・replay-commit・index-mirror)・scripts の控え *.baseline.json 全部・CI・手伝いの型
const PROTECTED = [
  String.raw`\.claude\/(hooks\/[^/]+|settings(\.local)?\.json|agents\/[^/]+)`,
  String.raw`scripts\/(check-spec-tidy|check-sim-rules|sim-dict-count|check-golden|check-engine-entry|check-release-tidy|owner-of|check-flag-age|sim-row-table|sim-box-table|check-sim-rows|sim-rule-map|rule-map|daily-rules-table|daily-rows-table|shared-ui-table|emu-rule-table|emu-case-table|tut-rule-table|engine-num-table|_marks|_d1-shim|post-ai-review|tree-shown-guard|post-num-table|precommit-guard|commit-index|index-mirror|check-all|bypass-cases|tree-checks|full-copy-guard|pre-deploy-guard|pre-deploy-table|pre-deploy-scope|visual-guard[\w-]*|recipe-guards|bump-version|deploy-signal|deploy-gate|watch-run-log|audit-run|rule-paper-touch|push-guard|replay-commit|check-data-fixes|count-growth|lint-hex-ratchet|check-g05-names|check-ui-names)\.(mjs|cjs)`,
  String.raw`scripts\/(_daily-rows-entry|_emu-case-entry|_engine-num-entry)\.ts`,
  String.raw`scripts\/([^/]+\.baseline\.json|rule-map\/[^/]+\.baseline\.json|check-golden\.drift\.json|tree-count-baseline\.json|bypass-cases\.json)`,
  String.raw`data-cache\/tree-checks-ok\.json`, String.raw`server\/live\/scripts\/gates-table\.mjs`, String.raw`docs\/org\/owners\.txt`, String.raw`docs\/org\/audit\/known-red\.json`,
  String.raw`\.githooks\/[^/]+`, String.raw`\.github\/workflows\/[^/]+`,
  // 12-15 総点検 1215-D-2・1215-F-10: check-all・出す前の見張り・レシピ回しが回す台本と部品 (設定・probe・入口・Chrome の口)。足し忘れは scripts/check-guard-list.mjs (check-all の 1 行) が赤にする
  String.raw`scripts\/(check-guard-list|lint-hex|check-base-shelves|recipe-pick|audit-poe2db-(tags|mods)|_bundle-ts|_poe2db-common|_htc-base-tags|_htc-client-tables|tree-(open-speed|reopen-guard|drift-guard|step-same)|sim-watch\/cdp|_deploy-stamp|_pre-deploy-reuse)\.mjs`,
  // 1215-D-7: check-all に並べた見張り (前は呼び手が無かった物)。check-poe2db-daily は毎日直す台本なので守りの外 (check-guard-list の待ち、1215-R4-4)
  String.raw`scripts\/check-(og-card|forge-motion|emu-frame|tree-forge-b|post-plus)\.mjs`,
  // 12-21 監査 machine-gaps ④ (オーナー「進めて」): check-all に並べたジェム・アプリ・デザインの見張りと、アプリの出しの台本・タブとスイッチの見張り・Rust のテストの包み (check-cargo-test、案 5)
  String.raw`scripts\/(check-(gem-math|gem-math-reset|gem-fav|flow|app-release|vaal-look|web-tabs|cargo-test|home-app-trade)|asset-packs|app-latest-json)\.mjs`,
  String.raw`scripts\/(_pre-deploy-(design|daily)|_htc-bridge-entry|_audit-poe2db(-tags)?-entry|_data-fixes-entry|_base-shelves-entry|_visual-guard-tree-entry|_tree-field-probe\.setup|tree-(open-speed|reopen-guard|drift-guard|step-same|shown-guard)\.(config|probe))\.ts`, String.raw`vitest\.config\.ts`,
  // 1215-D-1・1215-E-4・1215-E-7: 見張りの結果の控え (出しの門の通った印・check-all の前の結果と日に 1 回の印・回ごとの控え)。書くのは台本だけ
  String.raw`data-cache\/(check-all-(last|runs)\.json|check-all-day\.txt|check-all-history\.jsonl|pre-deploy-pass\.json)`,
  // 1215-F-9: 管理画面の本番に書く口の台本。管理画面のサーバー (server.mjs) は分析の持ち物で毎日直すので守りの外 (check-guard-list の待ち、1215-R4-4)
  String.raw`scripts\/admin\/(write|source|wr|switch|announce)\.mjs`,
  // 1215-D-14: check-all に並べた見張り (1 ファイル 500 行・強い上書き = 締めるだけの控え、robots.txt)
  String.raw`scripts\/check-(file-lines|css-force|robots)\.mjs`,
  // 12-15 オーナー「2人で話し合っておすすめで」: 待ちの 8 本のうち、直しが少ない 1.0 の門 4 本と、守りの中の write.mjs の守りを担う admin/log.mjs を守りに (check-guard-list の待ちから外した)
  String.raw`scripts\/check-(client-100|poe2db-100|client-vs-db-100|currency-db-100)\.mjs`, String.raw`scripts\/admin\/log\.mjs`,
  // 12-24 オーナー「置いて」: check-client-100 の 10 番が回すホバーの表の照らしと入口
  String.raw`scripts\/(_base-info-sync\.mjs|_base-info-sync-entry\.ts)`,
  // 12-24 オーナー「おいてだしてたてて」: カレンシー相場のタブ「ユニーク」の見張り (A-19b)
  String.raw`scripts\/check-app-unique\.mjs`,
  // 12-26 オーナー「たてて」(1.0.53 の赤 G-48): check-all に並べたウェイストーンの見張りと入口
  String.raw`scripts\/(check-waystone\.mjs|_waystone-check-entry\.ts)`,
  // 1215-C-04・1215-C-05: 見張りの中身 (probe・poe2db の照らしの台本・見本の json)。golden のテスト本体と控えはここでなく commit の文で縛る (下の goldenBreaks、1215-R2-3)。
  //   手で回す試しの probe (_<名前>-probe.config / .test) は見張りの入口から回らないので守りの外 (回るようになれば check-guard-list が赤にする)
  String.raw`scripts\/[\w.-]+\.probe\.ts`, String.raw`scripts\/audit-poe2db[\w-]*\.mjs`,
  String.raw`scripts\/(visual-guard-samples\/boot|pre-deploy-samples\/daily-samples)\.json`,
  // 1215-E-9: 本番の出しの送る置き場の設定 (assets の先を替えると、門が見た dist-web と違う物が出る)
  String.raw`server\/web\/wrangler\.jsonc`,
];
const HOOK_FILE = new RegExp(String.raw`(^|\/)(${PROTECTED.join("|")})$`, "i");
// Bash・PowerShell のコマンドの字で探す形 (道の区切りは / か \)。フック exiledesk-guard.cjs の G-48 の Bash の見張りが使う
//   scripts の物は置き場の頭が無くても (cwd を scripts にした相対の名前)。前に - や字が付く名前 (sim-rule-map の中の rule-map) は別の名前
//   置き場の頭の無い名前だけでも当たる物 (owners.txt・gates-table・known-red・tree-checks-ok)。.claude/hooks の中の書き換えは SessionStart と毎回の照らし (integrity.cjs) が見る
const HOOK_NAME = new RegExp([...PROTECTED.map((s) => s.replace(/^scripts\\\//, String.raw`(?<![\w-])(?:scripts\/)?`).replace(/\\\//g, String.raw`[\\/]+`)),
  String.raw`(?<![\w-])(owners\.txt|gates-table\.mjs|known-red\.json|tree-checks-ok\.json|check-all-(last|runs)\.json|check-all-day\.txt|check-all-history\.jsonl|pre-deploy-pass\.json)`,
  // 監査 12-26 AU-21 H9: 置き場ごとの名前 (git mv .claude/hooks …・git rm -r --cached .githooks)。上の形はファイル名 (hooks/<名前>) だけを見ていた。
  //   字だけの .claude は入れない (一時の置き場・偽の家の .claude を消す手を止めすぎる = テスト集 A2-23-02・R5-1-16g)
  String.raw`(?<![\w.-])\.(claude[\\/]+hooks|githooks)[\\/]*(?![\w.\\/-])`,
  // 1215-C-01・1215-C-03: .git の中の、見張りを外せる紙 (通った印・worktree ごとの設定・属性)。Edit / Write の道は exiledesk-guard.cjs が同じ名前を見る
  String.raw`(?<![\w-])(exiledesk-passed|config\.worktree|info[\\/]+attributes)(?![\w.-])`].join("|"), "i");
// 締める向きなら印なしで通す控え (B12): 数が減る・行が減るだけの書き直し (台本が「減った時だけ書き直す」控え = rule-map・sim-rule-map・lint-hex・check-file-lines・check-css-force)
const TIGHT_ONLY = /(^|\/)scripts\/(rule-map\/[^/]+\.baseline\.json|sim-rule-map\.baseline\.json|lint-hex\.baseline\.json|check-g05-names\.baseline\.json|check-ui-names\.baseline\.json|check-file-lines\.baseline\.json|check-css-force\.baseline\.json)$/i;
/** 控えの JSON が HEAD より緩んでいないか: 数は同じか減る・並びは HEAD の部分・ほかの値は同じ。新しい控え (HEAD に無い) は緩む扱い */
function tightOnly(before, after) {
  if (typeof after === "number" && typeof before === "number") return after <= before;
  if (Array.isArray(after) && Array.isArray(before)) { const b = new Set(before.map((x) => JSON.stringify(x))); return after.every((x) => b.has(JSON.stringify(x))); }
  if (after && before && typeof after === "object" && typeof before === "object") return Object.keys(after).every((k) => k in before && tightOnly(before[k], after[k]));
  return JSON.stringify(before) === JSON.stringify(after);
}
// HEAD の中身 (GIT_DIR・GIT_INDEX_FILE は env のまま。無い・読めない時は null)
const headText = (root, f) => { try { return execFileSync("git", ["-C", root, "show", `HEAD:${f}`], { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; } };
const idxText = (root, f) => { try { return fs.readFileSync(path.join(root, f), "utf8"); } catch { return null; } };
/** G-48 の印が要る物 (list のうち)。締めるだけの控えと、scripts の変わらない package.json は除く */
function needsHooksMark(root, list) {
  const out = list.filter((f) => HOOK_FILE.test(f)).filter((f) => {
    if (!TIGHT_ONLY.test(f)) return true;
    try { return !tightOnly(JSON.parse(headText(root, f)), JSON.parse(idxText(root, f))); } catch { return true; }
  });
  // package.json の scripts (deploy:web の並び = recipe-guards → build → pre-deploy-guard → deploy) を変える時も (B3)
  for (const f of list.filter((x) => /(^|\/)package\.json$/.test(x) && !/node_modules/.test(x))) {
    let a = null, b = null;
    try { a = JSON.stringify(JSON.parse(headText(root, f) || "{}").scripts || {}); b = JSON.stringify(JSON.parse(idxText(root, f) || "{}").scripts || {}); } catch { a = "?"; b = "!"; }
    if (a !== b) out.push(`${f} の scripts`);
  }
  return out;
}
/** B8 RELEASED の出入り (src/web/release-flags.ts の const RELEASED の名前): HEAD と index で比べ、{ added, dropped, safeDrop, why }。
 *  why = 印が要る書きの訳 (無ければ null)。読みは道具の書きと同じ部品 .claude/hooks/prod-write.cjs の releasedChange
 *  (二重引用符の名前の出入りのほか、塊の中の "名前", でない行 = 単引用符の名前・...別の一覧、塊の外の flag・DEV_BUILD・OFF のコードの書き換え) */
function releasedDiff(root, list) {
  const F = "src/web/release-flags.ts";
  if (!list.some((f) => f.replace(/\\/g, "/").endsWith(F))) return null;
  const blk = (s) => { s = String(s || ""); const a = s.indexOf("const RELEASED"); return a < 0 ? "" : s.slice(a, s.indexOf("]);", a)); };
  const q = (s) => new Set((blk(s).replace(/\/\/.*$/gm, "").match(/"[A-Za-z0-9_]+"/g) || []).map((x) => x.slice(1, -1)));
  const [headSrc, idxSrc] = [headText(root, F), idxText(root, F)];
  const before = q(headSrc), after = q(idxSrc);
  const added = [...after].filter((n) => !before.has(n)), dropped = [...before].filter((n) => !after.has(n));
  // 名前だけ残ったスイッチの片付け (G-56 ②): 足す名前が無く、消す名前がどれも index の表 (release-flags-list.ts) に無ければ印なし
  const listNow = idxText(root, "src/web/release-flags-list.ts");
  const safeDrop = !added.length && listNow !== null && dropped.every((n) => !new RegExp(`^\\s{2}${n}\\s*:`, "m").test(listNow));
  const lf = (s) => String(s || "").replace(/\r\n/g, "\n");
  return { added, dropped, safeDrop, why: part("prod-write.cjs").releasedChange(lf(headSrc), lf(idxSrc), listNow) };
}
const hooksWhy = () => `フック・登録・フックが呼ぶ台本と控え・持ち物の表 (.claude/hooks/・.claude/settings(.local).json・.githooks/・scripts の見張りの台本と控え・docs/org/owners.txt、一覧は G-48) の書き換えは、オーナーの OK の後にブラックが置く印 (${HOOKS_MARK}) が要る (G-48)${marks.tip("hooks")}`;

// エンジンのコード (G-35・G-42・G-51 の範囲): 持ち物の表 docs/org/owners.txt で「ジン」の src と src/services/craft-stage/ の全部。
// 表は root の scripts/owner-of.mjs で引き、引けない時は止める (ownersWhy)。srcOwners = [[部, ファイル]…]、引けない時は null
const srcRel = (files, root) => {
  const pre = String(root).replace(/\\/g, "/").replace(/[.*+?^${}()|[\]]/g, "\\$&");
  return [...new Set(files.map((f) => f.replace(/\\/g, "/").replace(new RegExp(`^${pre}/`, "i"), "").replace(new RegExp(`^${REPO}/(\\.claude/worktrees/[^/]+/)?`, "i"), "")))].filter((f) => /^(src|src-tauri)\//.test(f)); // src-tauri = アプリの Rust (12-21、G-35 の範囲)
};
const run = (root, args, timeout, env) => spawnSync(process.execPath, args, { cwd: root, encoding: "utf8", windowsHide: true, timeout, maxBuffer: 1 << 26, ...(env ? { env: { ...process.env, ...env } } : {}) });
const ownerCache = new Map();
function srcOwners(files, root = REPO) {
  const rel = srcRel(files, root);
  if (!rel.length) return [];
  const key = root + "\n" + rel.join("\n");
  if (ownerCache.has(key)) return ownerCache.get(key);
  const dir = fs.existsSync(path.join(root, "scripts/owner-of.mjs")) ? root : REPO;
  const r = run(dir, ["scripts/owner-of.mjs", ...rel], 30000);
  const res = r.status === 0 ? String(r.stdout).split(/\r?\n/).map((l) => l.split("\t")).filter(([o, f]) => o && f) : null;
  ownerCache.set(key, res);
  return res;
}
const ownersWhy = "持ち物の表 (docs/org/owners.txt) を scripts/owner-of.mjs で引けなかった (時間切れ・台本が落ちた)。エンジンの範囲 (G-42) と設計図が先 (G-35) を見られないので止めた。もう一度か、ブラックへ";
function engineFiles(files, root = REPO) {
  const rel = srcRel(files, root);
  const stage = rel.filter((f) => /^src\/services\/craft-stage\//.test(f));
  if (!rel.length) return [];
  const own = srcOwners(files, root);
  if (!own) return null;
  return [...new Set([...stage, ...own.filter(([o]) => o === "ジン").map(([, f]) => f)])];
}
// 設計図が先 (G-35) の範囲: 設計図の紙のある部の src
const SPEC_DEPTS = new Set(["ジン", "エミュ", "シミュ", "チュートリアル", "デイリー", "デザイン", "アプリ", "ジェム"]); // アプリは 12-21 (G-07 の言い直し、app.md)・ジェムは 12-21 (app.md の D 節)

// 文で縛る物 (G-48): package.json の version の外 (版上げの version の行だけは数えない。scripts は印 hooks = needsHooksMark)・見た目の見張りの表
function wordedBreaks(msg, root, list) {
  const hit = list.filter((f) => /(^|\/)src\/web\/visual-scene-table\.ts$/.test(f)).map(() => "見た目の見張りの表 (src/web/visual-scene-table.ts)");
  const strip = (s) => { if (s === null) return "(無い)"; try { const j = JSON.parse(s); delete j.version; return JSON.stringify(j); } catch { return `読めない ${s}`; } };
  for (const f of list.filter((x) => /(^|\/)package\.json$/.test(x) && !/node_modules/.test(x)))
    if (strip(headText(root, f)) !== strip(idxText(root, f))) hit.push(`${f} (version の行の外)`);
  if (!hit.length) return [];
  const nums = fixonly.knownNums ? fixonly.knownNums(root, msg) : msg.match(fixonly.numRe("g")) || [];
  return /設計図どおり/.test(msg) && nums.length ? [] : [...new Set(hit)];
}

// 台本を回した時の「回らなかった」の文 (時間切れ・落ちた・立ち上がらない)
const failWhy = (name, r) => `${name}が回らなかった (${r.error ? String(r.error.message).slice(0, 60) : `終わりの値 ${r.status}`}${r.stderr ? `: ${String(r.stderr).split(/\r?\n/).filter(Boolean).slice(-1)[0]?.slice(0, 80)}` : ""})。台本を直すか、ブラックへ`;

// G-40: commit に入るファイルに check-engine-entry の控えからの増えがあれば返す。回らなければ止める (前は 15 秒で切れて黙って通した、c766b4376 の見立て)
function engineGrowth(files, root) {
  const js = path.join(root, "scripts/check-engine-entry.mjs");
  if (!fs.existsSync(js)) return { stop: null, lines: [] };
  const r = run(root, [js], 90000);
  if (r.error || (r.status !== 0 && r.status !== 1)) return { stop: failWhy("エンジンの見張り (check-engine-entry) ", r), lines: [] };
  const rel = files.map((f) => f.replace(/\\/g, "/"));
  return { stop: null, lines: String(r.stdout || "").split(/\r?\n/).filter((l) => /^増えた:/.test(l) && rel.some((f) => l.includes(f))) };
}

// G-42: エンジンを含む commit の時だけ golden を回し、新しく増えた落ちを返す。控えを取り直す commit とテスト本体・その手伝いの台本 (tests/helpers/spec-parity.ts = 打つ前の状態と比べ方。1215-R3-7) を変える commit は文に「設計図どおり」と番号 (E-xx の形) が要る (1215-R2-3)
// timeout: Claude のフック (出しの時) は登録の 240 秒の手前で切って「回らなかった」で止める (B5。切れると黙って通っていた)
function goldenBreaks(msg, dir, files, engine = [], timeout = 240000) {
  if (!engine.length && !files.some((f) => /(^|\/)(src\/services\/craft-stage\/|docs\/spec\/engine\.md$|tests\/golden\/|tests\/currency-spec-golden|tests\/helpers\/spec-parity\.ts$)/.test(f))) return [];
  if (files.some((f) => /(^|\/)tests\/(golden\/currency-golden\.json|currency-spec-golden\.test\.ts|helpers\/spec-parity\.ts)$/.test(f)) && !(/設計図どおり/.test(msg) && /(?<![A-Za-z])[A-Z]{1,2}-\d+/.test(msg)))
    return ["控えを取り直す commit・テスト本体 (tests/currency-spec-golden.test.ts) とその手伝いの台本 (tests/helpers/spec-parity.ts) を変える commit は、文に「設計図どおり」と、どの番号 (E-xx) のとおりに結果が変わったかを書く"];
  if (!fs.existsSync(path.join(dir, "scripts/check-golden.mjs"))) return [`golden が回らなかった (${dir} に scripts/check-golden.mjs が無い)`];
  const r = run(dir, ["scripts/check-golden.mjs"], timeout);
  if (r.status === 0) return [];
  const out = String(r.stdout || "").split(/\r?\n/).filter(Boolean);
  return out.length ? [...out, "結果を変えたのがわざとなら設計図を直して GOLDEN_WRITE=1 で取り直す (scripts/check-golden.mjs の頭)"] : [`golden が回らなかった (${r.error ? String(r.error.message).slice(0, 80) : `終わりの値 ${r.status}`})`];
}

// 止めの行の頭で拾う台本の共通: { stop: 止めの行の並び | 回らなかった文 | null, tips }
function lined(root, args, head, name, timeout, env) {
  const r = run(root, args, timeout, env);
  const all = `${r.stdout || ""}`.split(/\r?\n/).filter(Boolean);
  const stops = head ? all.filter((l) => head.test(l)) : all.filter((l) => !/^\[知らせ/.test(l));
  const tips = all.filter((l) => /^\[知らせ/.test(l));
  if ((r.status !== 0 && r.status !== 1) || (r.status === 1 && !stops.length)) return { stop: failWhy(name, r), tips };
  return { stop: r.status === 1 ? stops : null, tips };
}

/**
 * root = index を写した置き場 (git -C root は GIT_DIR・GIT_WORK_TREE・GIT_INDEX_FILE で index を読む)、
 * list = commit に入るファイル (repo からの相対、消したファイルも)、msg = commit の文 (# の行は除いた物)。
 * hooksOk = G-48 の印があるか。{ stops: 止める文, notes: 知らせ }
 */
function checkIndex(root, list, msg, { hooksOk = marks.ok("hooks") } = {}) {
  const stops = [], notes = [];
  // G-48 守るファイル (消すのも同じ)。締めるだけの控えは除く・package.json は scripts を変えた時 (B3・B12)
  const guarded = needsHooksMark(root, list);
  if (guarded.length && !hooksOk) stops.push(`${hooksWhy()} (${guarded.slice(0, 3).join("・")})`);
  // B8 RELEASED (本番で開ける) は git が入れる中身で見る (前は Claude の Edit の字だけ = sed・台本・別の作業場で通った)
  const rel = releasedDiff(root, list);
  if (rel && rel.why && !marks.ok("release"))
    stops.push(`RELEASED の出入り (${rel.why}) は、オーナーの「出して」の後にブラックが置く印 (exiledesk-release-ok) が要る (G-38 ②・R-02)。名前だけ残ったスイッチを消すなら、先に release-flags-list.ts から名前を消す (G-56 ②)`);
  // ⑥ の頭: フックを変える時は README ⑥ の表を同じ commit で直す。決まりの変わらない直しは文にその G 番号
  if (list.some((f) => /(^|\/)\.claude\/hooks\/[^/]+\.cjs$/i.test(f)) && !list.some((f) => /(^|\/)docs\/spec\/README\.md$/.test(f)) && !/\bG-\d{2}[a-z]?\b/.test(msg))
    stops.push("フック (.claude/hooks/) を変える commit は、同じ commit で設計図 README ⑥ の表を直す (⑥ の頭)。決まりの変わらない直しなら commit の文にその番号 (G-38 など) を書く");
  // G-40
  const growth = engineGrowth(list, root);
  if (growth.stop) stops.push(growth.stop);
  if (growth.lines.length) stops.push(`エンジンの見張り (G-40): ${growth.lines.slice(0, 3).join(" / ")}。エミュ⇄シミュは直に繋がず、エンジンの中身は関数を呼ぶ`);
  // G-42
  const engine = engineFiles(list, root);
  if (engine === null) stops.push(ownersWhy);
  const golden = goldenBreaks(msg, root, list, engine || []);
  if (golden.length) stops.push(`エンジンの控え golden (G-42): ${golden.slice(0, 3).join(" / ")}`);
  // G-48 の印でなく文で縛る物 (12-16 オーナー「他おすすめで」、監査の既知の穴 B11・B12m): golden の控えと同じ形 = 文に「設計図どおり」と紙に在る番号
  const worded = wordedBreaks(msg, root, list);
  if (worded.length) stops.push(`${worded.join("・")} を変える commit は、文に「設計図どおり」と、どの番号 (紙に在る物) のとおりかを書く (G-48、golden の控えと同じ形)`);
  // G-35 設計図が先 (経緯の紙だけでは設計図を直した事にしない)
  const owned = (srcOwners(list, root) || []).filter(([o]) => SPEC_DEPTS.has(o)).map(([, f]) => f);
  const code = [...new Set([...(engine || []), ...owned])];
  // 1215-C-07: 文の番号は、紙 (index の docs/spec/*.md) に項目として在る物だけ数える (字面だけの、どの紙にも無い番号では通さない)
  const cited = msg.match(fixonly.numRe("g")) || [];
  if (code.length && !list.some((f) => /docs\/spec\/(?!history\/)/.test(f)) && !(fixonly.knownNums ? fixonly.knownNums(root, msg).length : cited.length))
    stops.push(`設計図が先 (G-20・G-35): ${code.slice(0, 3).join("・")} などの commit には、同じ commit の docs/spec/ か、commit の文に設計図の番号 (S-50b・M-31 など) が要る${cited.length ? ` (文の ${[...new Set(cited)].slice(0, 3).join("・")} はどの紙にも項目が無い)` : ""}。設計図に無い事なら先に設計図に書く`);
  // G-55 B 足すのでなく直す (fix の commit で足すだけ)
  if (fixonly.isFix(msg) && !fixonly.FIX_WORD.test(msg)) {
    const added = fixonly.fixGaps(root, {});
    if (added.length) stops.push(fixonly.fixWhy(added));
  }
  // G-46 ①〜④・G-55 A: 設計図か地図の紙の入った commit は check-spec-tidy --index (commit の文も渡す)
  const tidy = path.join(root, "scripts", "check-spec-tidy.mjs");
  if (list.some((f) => /(^|\/)(docs\/spec\/|CLAUDE\.md$|docs\/ARCHITECTURE\.md$|\.claude\/hooks\/[^/]+\.cjs$)/.test(f)) && fs.existsSync(tidy)) {
    const r = lined(root, [tidy, "--root", root, "--index"], null, "設計図の見張り (G-46、check-spec-tidy) ", 60000, { SPEC_TIDY_MSG: msg });
    if (r.stop) stops.push(Array.isArray(r.stop) ? `設計図の散らばり (G-29・G-46): ${r.stop.slice(0, 4).join(" / ")}` : r.stop);
    if (r.tips.length) notes.push(`設計図の知らせ ${r.tips.length} 件 (G-46 ④、止めない): ${r.tips.slice(0, 2).join(" / ")}`);
  }
  // 札の表 (SR-8・SR-9)
  const rowsJs = path.join(root, "scripts", "check-sim-rows.mjs");
  if (list.some((f) => /(src\/services\/simulator\/tree\/(tree-row-table|tree-box-table|tree-box-kind|tree-model|tree-done-rule|tree-judge-link)\.ts|src\/views\/simulator\/tree\/(tree-row-tags|tree-gone-tags|tree-gone-named|box-card|tree-whittle-marks|tree-way-mods|use-goal-shown|tree-names)\.ts|src\/views\/simulator\/tree\/TreeBox\.vue|docs\/spec\/sim-rules-(box|view|end|hand-table)\.md|src\/web\/release-flags\.ts|scripts\/sim-(row|box)-table\.mjs)$/.test(f)) && fs.existsSync(rowsJs)) {
    const r = lined(root, [rowsJs, "--root", root], /^\[札の表\]/, "札の表の見張り (check-sim-rows) ", 60000);
    if (r.stop) stops.push(Array.isArray(r.stop) ? `札・箱の表 (sim-rules-box B / view H): ${r.stop.slice(0, 3).join(" / ")}` : r.stop);
    if (r.tips.length) notes.push(`札の表の知らせ (止めない): ${r.tips.slice(0, 2).join(" / ")}`);
  }
  // 紙の行 ⇄ コードの地図 (SR-10・SR-11)
  const mapJs = path.join(root, "scripts", "sim-rule-map.mjs");
  const mapFiles = list.filter((f) => /(^|\/)(src|tests|scripts|server)\/.+\.(ts|vue|mjs|cjs|js)$/.test(f) || /docs\/spec\/sim-rules-[^/]+\.md$/.test(f));
  if (mapFiles.length && fs.existsSync(mapJs)) {
    // --fresh = 作り直すと変わる地図の紙も止める (12-10 監査 B14。index の写しなので、ほかのセッションの書きかけは混じらない)
    const r = lined(root, [mapJs, "--root", root, "--check", "--fresh", "--files", (more.filesArg ? more.filesArg(mapFiles) : mapFiles.join(","))], /^\[地図\]/, "地図の見張り (sim-rule-map) ", 60000);
    if (r.stop) stops.push(Array.isArray(r.stop) ? `紙の行 ⇄ コードの地図 (sim-map): ${r.stop.slice(0, 3).join(" / ")}` : r.stop);
  }
  // 決まりの地図と表 (G-46 ⑤・G-65 ②)。fresh は B14 と同じ
  const rg = more.ruleGuards(root, list, { fresh: true });
  if (rg.stops.length) stops.push(`決まりの地図と表 (G-46): ${rg.stops.slice(0, 4).join(" / ")}`);
  notes.push(...rg.notes);
  // 印のあるコードを変えたら紙の行も一緒に (12-10 監査 B15。文に「決まりは変えない」で通す。git は env の GIT_DIR・GIT_INDEX_FILE で index を読む)
  const touchJs = path.join(root, "scripts", "rule-paper-touch.mjs");
  if (fs.existsSync(touchJs) && list.some((f) => /(^|\/)(src|tests|scripts|server)\/.+\.(ts|tsx|js|mjs|cjs|vue|css)$/.test(f))) {
    const r = lined(root, [touchJs, "--root", root], /^\[紙と一緒に\]/, "紙と一緒にの見張り (rule-paper-touch) ", 60000, { RULE_TOUCH_MSG: msg });
    if (r.stop) stops.push(Array.isArray(r.stop) ? r.stop.slice(0, 3).join(" / ") : r.stop);
  }
  // G-67 木の全写し (文に「全写しの訳: …」で通す)
  const fc = path.join(root, "scripts", "full-copy-guard.mjs");
  if (list.some((f) => /^src\/(services|views)\/simulator\//.test(f)) && fs.existsSync(fc)) {
    const r = run(root, [fc, msg], 30000);
    if (r.status === 1) stops.push(`${String(r.stdout || "").split(/\r?\n/)[0]} (G-67)`);
    else if (r.status !== 0) stops.push(failWhy("全写しの見張り (G-67、full-copy-guard) ", r));
  }
  return { stops, notes };
}

module.exports = { REPO, HOOK_FILE, HOOK_NAME, HOOKS_MARK, tightOnly, needsHooksMark, releasedDiff, hooksWhy, srcOwners, engineFiles, ownersWhy, SPEC_DEPTS, goldenBreaks, checkIndex };
