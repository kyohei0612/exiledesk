// commit の時の見張りの部品 (guard が 500 行を超えないよう分けた、フック係 11-23)。作業場 (root) の台本を回す。台本の無い古い作業場は見ない。
//   G-56 古いスイッチ: スイッチの表 (release-flags-list.ts の FLAGS) に新しい名前を足す commit で scripts/check-flag-age.mjs --gate
//   G-46・G-48 決まりの機械管理 (12-04): 6 紙の地図 rule-map.mjs と表の台本 6 本の --check (ruleGuards)
//   G-65 出す前の見張り (12-04): 見た目の見張りの表・比べの表・入口に触れた commit で scripts/pre-deploy-guard.mjs --check (TABLES の最後の行)
const fs = require("fs");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

/** G-56: スイッチの表に新しい名前を足したか (比べ元は HEAD、--amend は HEAD~1、commit -a でなければ index の中身) */
function addedFlags(root, list, { all, amend, pending = [] }) {
  const F = "src/web/release-flags-list.ts";
  if (!list.some((f) => f.replace(/\\/g, "/").endsWith(F))) return [];
  const git = (...a) => { try { return execFileSync("git", ["-C", root, ...a], { encoding: "utf8", windowsHide: true, timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; } };
  const keys = (t) => new Set([...String(t || "").matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*)\s*:/gm)].map((m) => m[1]));
  const before = keys(git("show", `${amend ? "HEAD~1" : "HEAD"}:${F}`));
  // commit -a と、同じコマンドの git add・commit -- で入れる時は作業中のファイル (まだ index に無い)
  const wt = all || pending.some((p) => p.replace(/\\/g, "/").endsWith(F));
  let now = wt ? null : git("show", `:${F}`);
  if (now === null) { try { now = fs.readFileSync(path.join(root, F), "utf8"); } catch { now = ""; } }
  return [...keys(now)].filter((k) => !before.has(k));
}
function flagAgeBreaks(root, list, opts) {
  const added = addedFlags(root, list, opts);
  if (!added.length) return [];
  const sc = path.join(root, "scripts", "check-flag-age.mjs");
  if (!fs.existsSync(sc)) return [];
  const r = spawnSync(process.execPath, [sc, "--gate"], { cwd: root, encoding: "utf8", windowsHide: true, timeout: 30000 });
  if (r.status === 0) return [];
  const out = String(r.stdout || "").split(/\r?\n/).filter(Boolean);
  return [`新しいスイッチ ${added.slice(0, 3).join("・")} を足すなら、本番入りから何版も経ったスイッチの古い道も消す`, ...(out.length ? out : [`回らなかった (終わりの値 ${r.status})`])];
}

// 決まりの機械管理 (段 2〜4、12-04 オーナー「一気通貫で」): 6 枚の紙の地図 scripts/rule-map.mjs --check と、表から紙の節を作る台本 6 本の --check。
//   どれも止めの行の頭で拾い、終わりの値が 0・1 以外か、1 なのに止めの行が無い時 (台本が落ちた) も止める。[知らせ で始まる行は止めない
const CODE = /(^|\/)(src|tests|scripts|server)\/.+\.(ts|vue|mjs|cjs|js|css)$|^(vite|vitest)(\.[\w-]+)?\.config\.(ts|mjs|js)$|^\.claude\/hooks\/[^/]+\.cjs$/;
// [紙, 行の名前の頭] (当て紙 rules-spread-*-guard.md、12-04 の各部長)
const MAP_PAPERS = [["daily", "D"], ["shared-ui", "U"], ["emu", "M"], ["system", "Y"], ["release", "R"], ["engine", "E"], ["post", "P"], ["tutorial", "T"], ["README", "G"], ["audit", "AU"]]; // tutorial は 12-05 ブラック 264 (地図はあるのに commit で回っていなかった、オーナー「ならあで」)
// [台本, 止めの行の頭, 名前, 回す時 = commit に入るファイル (台本そのものも入れる)]
const TABLES = [
  ["scripts/daily-rules-table.mjs", "[表 daily]", "デイリーの表", /(^|\/)(docs\/spec\/daily\.md|src\/views\/daily\/daily-rules-table\.ts|scripts\/daily-rules-table\.mjs)$/],
  ["scripts/daily-rows-table.mjs", "[表 daily 行]", "デイリーの行の表", /(^|\/)(docs\/spec\/daily\.md|src\/views\/daily\/.+|server\/live\/src\/daily\/two\.ts|src\/services\/simulator\/tree\/tree-run-field\.ts|src\/services\/mods\/item-classes\.(ts|json)|scripts\/_daily-rows-entry\.ts|scripts\/daily-rows-table\.mjs)$/],
  ["scripts/shared-ui-table.mjs", "[一緒の部品の表]", "一緒の部品の表", /(^|\/)(docs\/spec\/shared-ui\.md|scripts\/shared-ui-table\.mjs|src\/.+\.(vue|ts|css))$/],
  ["scripts/emu-rule-table.mjs", "[エミュの表]", "エミュの表", /(^|\/)(docs\/spec\/emu\.md|src\/state\/emulator\/.+|src\/views\/craft-stage\/.+|src\/state\/craft-stage\.ts|src\/state\/web-page\.ts|src\/utils\/format-pct\.ts|scripts\/emu-rule-table\.mjs)$/],
  ["scripts/emu-case-table.mjs", "[エミュの場面]", "エミュの場面", /(^|\/)(docs\/spec\/emu\.md|src\/state\/emulator\/.+|scripts\/(emu-case-table\.mjs|_emu-case-entry\.ts)|src\/components\/for-share\/mod-list\/(use-held-shares\.ts|ModTable\.vue)|src\/components\/for-share\/item\/StageQualityBar\.vue|src\/services\/craft-stage\/(route-race|held-odds|mod-list|blood-mods)\.ts|src\/views\/craft-stage\/StageModList\.vue)$/],
  ["server/live/scripts/gates-table.mjs", "[受け口]", "受け口の表", /(^|\/)(server\/live\/src\/.+|server\/web\/[^/]+\.js|docs\/spec\/system\.md|server\/live\/scripts\/gates-table\.mjs)$/],
  ["scripts/tut-rule-table.mjs", "[チュートリアルの表]", "チュートリアルの表", /(^|\/)(docs\/spec\/tutorial\.md|src\/views\/simulator\/tutorial\/.+|src\/data\/sim-tutorial\.json|src\/services\/tutorial\/course-release\.ts|src\/services\/tutorial\/topic-courses[^/]*|src\/views\/simulator\/tree\/.+|src\/components\/for-share\/.+|scripts\/tut-rule-table\.mjs)$/],
  ["scripts/engine-num-table.mjs", "[数の表]", "エンジンの数の表", /(^|\/)(docs\/spec\/engine\.md|src\/services\/craft-stage\/.+|src\/vendor\/poe2htc\/engine\/.+|src\/services\/htc\/(quality|catalysing-multiplier|catalysing-setup)\.ts|src\/services\/items\/base-catalog\.ts|scripts\/_engine-num-entry\.ts|scripts\/engine-num-table\.mjs)$/],
  ["scripts/post-num-table.mjs", "[表 post]", "人の記事の数の表", /(^|\/)(docs\/spec\/post\.md|server\/live\/src\/gates\.ts|scripts\/post-num-table\.mjs)$/],
  // G-65 出す前の見張り (shared-ui U-87・U-88、12-04 オーナー「あ」): 見た目の見張りの表・比べの表・入口の台本・見本と、表の印 (at.has) を持つ画面のファイル。許しの px の書き換えは --check が G-48 の印を見る
  // S-201f 知らせが指す箱は画面で行ける (sim-rules-run B11、12-04 オーナー「1」): 最終チェックの数えと描く側の数えを置き場の木で突き合わせる。木 35 本で 25 秒前後なので 5 つ目に 90 秒の待ち
  // 数えが甘くなった (recipe E20、12-05 オーナー「作ろう」= 穴の案 v3.1 の 4): 箱と手の形が同じなのに未設定・要確認・描く箱が HEAD の控え scripts/tree-count-baseline.json より減ったら終わりの値 3 で止める
  ["scripts/tree-shown-guard.mjs", ["[知らせが指す箱]", "[数えが甘くなった]"], "知らせが指す箱", /(^|\/)(src\/services\/simulator\/tree\/.+\.ts|src\/views\/simulator\/tree\/(tree-rebuild|confirm-focus|confirm-spot|hole-check)\.ts|docs\/spec\/sim-rules-(run|end|layout|view)\.md|scripts\/tree-shown-guard\.(mjs|probe\.ts|config\.ts))$/, 90000],
  ["scripts/pre-deploy-guard.mjs", "[出す前の見張り] 止めました", "出す前の見張り", /(^|\/)(src\/web\/visual-scene-table\.ts|scripts\/(pre-deploy-guard|pre-deploy-table|visual-guard)\.mjs|scripts\/_(pre-deploy|visual-guard)-[\w-]+\.ts|scripts\/visual-guard-samples\/.+|src\/views\/simulator\/tree\/SimTreePage\.vue|src\/views\/daily\/DailyTreeTabs\.vue|src\/components\/ui\/DataNote\.vue|src\/views\/craft-stage\/(StageBasePage|CraftStage|StageRoutesPage)\.vue|src\/web\/WebApp\.vue)$/],
];
/** 台本 1 本を回し、止める文 (無ければ null) と知らせの行を返す。head は止めの行の頭 (1 つか配列)。終わりの値 1 = 止め、3 = 数えが甘くなった (止め) */
function runOne(root, rel, args, head, name, timeout = 30000) {
  const js = path.join(root, rel);
  if (!fs.existsSync(js)) return { stop: null, tips: [] };
  const r = spawnSync(process.execPath, [js, ...args], { cwd: root, encoding: "utf8", windowsHide: true, timeout });
  const out = `${r.stdout || ""}\n${r.stderr || ""}`.split(/\r?\n/).filter(Boolean);
  const heads = [].concat(head);
  const stops = out.filter((l) => heads.some((h) => l.startsWith(h)));
  const halt = r.status === 1 || r.status === 3;
  const tips = out.filter((l) => /^\[知らせ/.test(l));
  if ((r.status !== 0 && !halt) || (halt && !stops.length))
    return { stop: `${name}の見張り (${rel}) が回らなかった (${r.error ? String(r.error.message).slice(0, 60) : `終わりの値 ${r.status}`}${r.stderr ? `: ${String(r.stderr).split(/\r?\n/).filter(Boolean).slice(-1)[0]?.slice(0, 80)}` : ""})。台本を直すか、ブラックへ`, tips };
  const lax = r.status === 3 ? "。わざと (数えを正しく減らした直し) なら、オーナーの OK の後にブラックが印 (exiledesk-hooks-ok、引用入り、G-38b) を置き、node scripts/tree-shown-guard.mjs --write-baseline で控えを書いて控えだけ先に commit し、それからこのコードを commit (G-48)" : "";
  return { stop: halt ? `${name}: ${stops.slice(0, 3).join(" / ")}${lax}` : null, tips };
}
// ファイルの並びを台本へ渡す形: 短ければ a,b,c、長ければ一時の紙に 1 行 1 つで @<紙> (Windows の引き数の長さの上限、12-10 B12 の ENAMETOOLONG)
function filesArg(files) {
  const s = files.join(",");
  if (s.length < 6000) return s;
  const f = path.join(require("os").tmpdir(), `exiledesk-files-${process.pid}-${Date.now()}.txt`);
  fs.writeFileSync(f, files.join("\n"));
  return "@" + f;
}
/** commit に入るファイル list で回す。{ stops: 止める文, notes: 知らせ } */
function ruleGuards(root, list, { fresh = false } = {}) {
  const stops = [], tips = [];
  const code = list.filter((f) => CODE.test(f));
  for (const [paper, prefix] of MAP_PAPERS) {
    const files = [...code, ...list.filter((f) => f.endsWith(`docs/spec/${paper}.md`))];
    if (!files.length) continue;
    const r = runOne(root, "scripts/rule-map.mjs", ["--root", root, "--paper", paper, "--prefix", prefix, "--check", ...(fresh ? ["--fresh"] : []), "--files", filesArg(files)], `[地図 ${paper}]`, `紙 ${paper}.md ⇄ コードの地図`);
    if (r.stop) stops.push(r.stop);
    tips.push(...r.tips.filter((l) => !/紙だけ \d+ 行・コードだけ/.test(l))); // 毎回の数えは出さない (控えを書き直した・地図の紙が古い、だけ)
  }
  for (const [rel, head, name, when, timeout] of TABLES) {
    if (!list.some((f) => when.test(f))) continue;
    const r = runOne(root, rel, ["--check", "--root", root], head, name, timeout);
    if (r.stop) stops.push(r.stop);
    tips.push(...r.tips.filter((l) => !/^\[知らせ\] 道 /.test(l)));
  }
  return { stops, notes: tips.length ? [`決まりの地図と表の知らせ (止めない): ${tips.slice(0, 4).join(" / ")}`] : [] };
}

/** G-46 (12-05 ブラック 264、オーナー「なら直し方もんで最良をやろうか」): 地図と表は git の pre-commit (.githooks/pre-commit → scripts/precommit-guard.mjs) が
 *  本当に入るファイルで回す (コマンドの字を読む見張りは `commit -- $(cat files)`・xargs・台本の中の commit を素通りした = beaf2281e)。
 *  それを飛ばす commit の --no-verify / -n と、見張りの場所 core.hooksPath の書き換え・上書き (git config・git -c、印 hooks の無い時) を止める。止める文か null */
// コマンドから -m の文と heredoc の中身を除き、区切り (; & | 改行) ごとに分ける
const segsOf = (cmd) => String(cmd).replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "").replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "").split(/[;&|\n]+/);
// --no-verify は git が略した形 (--no-ver など) も受ける (監査 F8)
const NO_VERIFY = /\s--no-v(?:e(?:r(?:i(?:f(?:y)?)?)?)?)?(?=[\s=]|$)/;
function gateBlock(cmd, hooksOk) {
  for (const s of segsOf(cmd)) {
    if (!/\bgit\b/.test(s)) continue;
    if (/\bcommit\b/.test(s) && (NO_VERIFY.test(s) || /\s-[a-zA-Z]*n[a-zA-Z]*(?=\s|$)/.test(s)))
      return "commit の --no-verify (-n) は使わない。git の commit-msg の見張り (.githooks/commit-msg、G-46) が止めたなら、出た文のとおりに直す";
    if (/\b(push|merge|am|rebase|cherry-pick|revert)\b/.test(s) && NO_VERIFY.test(s))
      return "--no-verify は使わない (push の前の見張り .githooks/pre-push、B4 を飛ばす)。止めた文のとおりに直す";
    // 見張りの場所 core.hooksPath を変える・外す・その場で上書きする (-c・config・include。読むだけの --get / --list は通す、12-10 B3・B12)
    const readCfg = /\bconfig\b[^;&|\n]*\s--(get|get-all|get-regexp|list|show-origin)\b/.test(s) || /\bconfig\b\s+(?:--\S+\s+)*-l\b/.test(s) || /\bconfig\b(?:\s+--(?:local|global|system|worktree|null|type=\S+)|\s+-z)*\s+["']?core\.hookspath["']?\s*$/i.test(s.trim());
    if (!hooksOk && /core\.hookspath|\binclude(?:if)?[.\w]*\.path\b/i.test(s) && !readCfg)
      return "git の見張りの場所 core.hooksPath (.githooks、G-46) は変えない・外さない・その場で上書きしない (-c・config・include)。要る時はブラックへ (印 hooks、G-48)";
  }
  // 環境の変数で git の設定を差す口 (GIT_CONFIG_COUNT・GIT_CONFIG_PARAMETERS 等、監査 F4)。どの区切りでも
  if (!hooksOk && /\bGIT_CONFIG_(COUNT|PARAMETERS|KEY_\d+|VALUE_\d+|GLOBAL|SYSTEM|NOSYSTEM)\b/.test(String(cmd)))
    return "環境の変数 GIT_CONFIG_* で git の設定を差さない (見張りの場所 core.hooksPath を外せる、B3)。要る時はブラックへ (印 hooks、G-48)";
  return null;
}

/** B9 壊す系の git と消し (12-10 監査 ⑥-9)。-C の先 (無ければ cwd) が使い捨ての置き場 (Temp・scratchpad・ExileDesk-preview) なら通す。止める文か null */
const SAFE_DIR = /ExileDesk-preview|[\\/](Temp|tmp|scratchpad)([\\/]|$)/i;
function wreckBlock(cmd, cwd = "") {
  const home = String(process.env.USERPROFILE || process.env.HOME || "").replace(/\\/g, "/");
  for (const s of segsOf(cmd)) {
    const at = (s.match(/\bgit\s+(?:\S+\s+)*?-C\s+("[^"]+"|'[^']+'|\S+)/) || [])[1];
    // 先は -C、無ければ同じコマンドの前の cd の先 ((cd X && git …) の形、監査 G16)、無ければ cwd
    const cdAt = (String(cmd).match(/(?:^|[\s;&|(])cd\s+("[^"]+"|'[^']+'|[^\s;&|)]+)/) || [])[1];
    const safe = SAFE_DIR.test(at || cdAt || cwd);
    const g = (re) => new RegExp(String.raw`\bgit\b(?:\s+(?:-C\s+\S+|-c\s+\S+|--\S+))*\s+` + re).test(s);
    // 遠くの履歴を書き換える・消す (どこからでも止める)
    if (g(String.raw`push\b`) && (/\s(--force(-with-lease|-if-includes)?|-[a-zA-Z]*f[a-zA-Z]*|--delete|-d|--mirror|--prune)(?=[\s=]|$)/.test(s) || /\s\+\S+|\s:\S+/.test(s.replace(/^.*?\bpush\b/, ""))))
      return "強制の push・遠くの枝を消す push (--force・+枝・--delete・:枝・--mirror) はしない (B9、G-34)。push が断られたら pull してから";
    if (g(String.raw`(filter-branch|filter-repo)\b`) || g(String.raw`gc\b[^;&|\n]*--prune=now`) || g(String.raw`reflog\s+(expire|delete)\b`) || g(String.raw`prune\b[^;&|\n]*--expire`))
      return "履歴と拾い直しの元を消す git (filter-branch・gc --prune=now・reflog expire など) は使わない (B9)。要る時はブラックへ";
    // repo・.git・メモの置き場を丸ごと消す。絶対の道は cwd が使い捨ての置き場でも止める (12-10 監査 holes76 G10: cwd が Temp だと rm -rf <repo> が通っていた)
    const rm = s.match(/(?:^|\s)(?:rm\s+(?:-\S+\s+)*-\S*r\S*|Remove-Item\b[^;&|\n]*-Recurse|rmdir\s+\/s)\s+(.+)$/i);
    if (rm && rm[1].split(/\s+/).map((p) => p.replace(/^["']|["']$/g, "").replace(/\\/g, "/").replace(/^~(?=\/|$)/, home).replace(/\/+$/, "")).some((p) =>
      (!safe || /^([A-Za-z]:)?\//.test(p)) && (/(^|\/)ExileDesk(\/\.git|\/node_modules|\/\.claude|\/src|\/docs|\/scripts)?$/i.test(p) || /\/\.claude(\/projects(\/[^/]*)?)?$/i.test(p) || /\/memory$/i.test(p))))
      return "repo・.git・node_modules・.claude・メモの置き場を丸ごと消さない (B9)。要る時はブラックへ";
    if (safe) continue;
    if (g(String.raw`reset\b(?:\s+\S+)*\s--(hard|keep|merge)\b`)) return "git reset --hard / --keep / --merge は使わない (本体の書きかけが消える。G-34・B9)";
    if (g(String.raw`branch\b(?:\s+\S+)*\s(-[a-zA-Z]*[fDM][a-zA-Z]*|--force|--delete\s+--force)(?=\s|$)`)) return "枝を強く動かす・消す (branch -f / -D / -M) はしない (B9、G-34)";
    if (g(String.raw`(update-ref|symbolic-ref)\b`)) return "本体で update-ref・symbolic-ref は打たない (見張りを通らずに HEAD・枝を動かせる、B9)。使い捨ての worktree (Temp・scratchpad) の中だけ";
    if (g(String.raw`(checkout|restore)\b(?:\s+\S+)*\s(\.|:\/|\*|'\*'|"\*")(?=\s|$)`) || g(String.raw`checkout-index\b[^;&|\n]*\s-[a-zA-Z]*a`) || g(String.raw`clean\b[^;&|\n]*\s-[a-zA-Z]*f`))
      return "作業ツリーを丸ごと戻す・消す (checkout -- . ・restore . ・checkout-index -a ・clean -f) はしない (ほかのセッションの書きかけが消える。G-32・B9)。自分のファイルだけパスで";
    if (g(String.raw`worktree\s+remove\b[^;&|\n]*\s(-f|--force)\b`) && !SAFE_DIR.test(s.replace(/^.*?\bremove\b/, "")))
      return "ほかのセッションの作業場を worktree remove --force で消さない (片付けはフック wt-clean が見る。B9)。使い捨ての置き場 (Temp・scratchpad) の物だけ";
    if (g(String.raw`add\s+(?:\S+\s+)*?(-A|--all|-u|--update|\.|:\/|:\/:|\*|'\*'|"\*")(?=\s|$|;)`)) return "git add -A / -u / . / :/ / * は使わない。自分のファイルだけパスで add する (G-32・R-08)";
  }
  return null;
}

module.exports = { flagAgeBreaks, ruleGuards, gateBlock, wreckBlock, filesArg };
