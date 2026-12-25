/**
 * admin/release.mjs — 出しの進み具合を読む (設計図 system.md Y-117、オーナー 12-06「そのファイル上げてる途中ってのも管理画面開いたら可視化したいけど」)。
 *   読むのは手元のファイルだけ (本番の取り物 0):
 *     最終チェック長の共有メモ <NOTES>/<ブラックの id>/progress/ の
 *       release-<版>.md (一番上の 今・詰まり・更新)・release-<版>-run.log (区切りごとに「HH:MM 中身」の 1 行)・release-<版>-deploy*.txt (deploy:web の出力、一番新しい物が今の回)
 *     出しの印 ~/.claude/exiledesk-release-ok の有無 (server.mjs が渡す)
 *     run.log・deploy の出力は repo の progress/ に置く出しもある (v0.1.881〜) ので、そこも同じ名前で読む (12-06 オーナー「どの箱にいるのか分からない」)
 *   どの版かは、置き場の下の release-<数>.md のうち一番新しく書かれた物。ブラックの代が替わって置き場の id が変わっても拾える。
 *   段は deploy:web の中の順 (recipe-guards → build:web → pre-deploy-guard → wrangler) に合わせる。
 *   12-15 の R-09 から、前に「先の見張り (裏の check-all)・画面の確かめ (1460/1461)・版上げ」、後に「後片付け」が付く (release-pre.mjs)。
 *   前の形 (check-all は deploy:web の中の ⓪) の記録は、先の見張りが無い段 (消し線) になって今までどおり読める。
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { stageItems } from "./release-steps.mjs";
import { releaseSummary, stopFixes } from "./release-summary.mjs";
import { releaseCopy } from "./release-copy.mjs";
import { releasePct } from "./release-pct.mjs";
import { BUMP_RE, SCREEN_RE, TIDY_OK, TIDY_RE, checkAllBlock, checkAllItems, preStates, stageLines, stageTimes } from "./release-pre.mjs";
import { DEPLOY_NAME_RE, DONE_RE, PUSH_DONE_RE, PUSH_RUN_RE, WEB_OK_RE, WEB_START_RE, splitRunLog } from "./release-format.mjs";

/** 置き場の根 (設定はここ 1 か所)。EXILEDESK_RELEASE_NOTES で替えられる (作り物・確かめ用) */
export const NOTES_ROOT = process.env.EXILEDESK_RELEASE_NOTES || join(homedir(), "AppData", "Roaming", "Claude", "side-session-notes");
/** repo の progress/ (出しの run.log・deploy の出力の置き場その 2)。EXILEDESK_RELEASE_REPO で替えられる */
export const REPO_PROGRESS = process.env.EXILEDESK_RELEASE_REPO || join(process.cwd(), "progress");
const MD_RE = /^release-(\d[\d.]*)\.md$/;
const RUN_RE = /^release-(\d[\d.]*)-run\.log$/;
const DEPLOY_RE = DEPLOY_NAME_RE; // 形は release-format.mjs 1 か所 (書く口 release-log.mjs と同じ)

export const STAGES = [
  { id: "checkall", ja: "先の見張り" },
  { id: "screen", ja: "画面の確かめ" },
  { id: "bump", ja: "版上げ" },
  { id: "d1", ja: "D1" },
  { id: "worker", ja: "Worker" },
  { id: "tsc", ja: "型" },
  { id: "guard", ja: "見張り" },
  { id: "build", ja: "作り" },
  { id: "preguard", ja: "出す前の見張り" },
  { id: "upload", ja: "上げ" },
  { id: "verify", ja: "版の確認" },
  { id: "push", ja: "push" },
  { id: "tidy", ja: "後片付け" },
];
/** 型・版の確認・push の行の形 (judge と段ごとの時刻 stageTimes が同じ物を使う) */
const TSC_RE = /型チェック|型の確かめ|tsc/;
const TSC_OK_RE = /(型チェック|型の確かめ|tsc).*(済み|rc=0|OK|終了\s*コード\s*0)|済み[:：]\s*(型チェック|型の確かめ|tsc)/;
const VERIFY_RE = /版確認|版の確認|R-10(?!\d)|本番\s*v?\d[\d.]*\s*を?確認/;
/** 段のうち、ほかの段と同時に回る物 (「後の段に入れば前の今は済み」に掛けない) */
const PARALLEL = new Set(["checkall"]);

const mtime = (p) => { try { return statSync(p).mtimeMs; } catch { return 0; } };
const read = (p) => { try { return readFileSync(p, "utf8"); } catch { return ""; } };
// eslint-disable-next-line no-control-regex
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, "").replace(/\r/g, "");

/** 一番新しい release-<版>.md の置き場と版 */
export function findRelease(root = NOTES_ROOT) {
  let best = null;
  let dirs = [];
  try { dirs = readdirSync(root); } catch { return null; }
  for (const d of dirs) {
    const pd = join(root, d, "progress");
    let names = [];
    try { names = readdirSync(pd); } catch { continue; }
    for (const n of names) {
      const m = MD_RE.exec(n);
      if (!m) continue;
      const t = Math.max(mtime(join(pd, n)), mtime(join(pd, `release-${m[1]}-run.log`)));
      if (!best || t > best.t) best = { dir: pd, ver: m[1], t };
    }
  }
  // repo の progress/ の run.log (メモより先に書かれる事がある)
  let rn = [];
  try { rn = readdirSync(REPO_PROGRESS); } catch { /* 無い */ }
  for (const n of rn) {
    const m = RUN_RE.exec(n);
    if (!m) continue;
    const t = mtime(join(REPO_PROGRESS, n));
    if (best?.ver === m[1]) best.t = Math.max(best.t, t);
    else if (!best || t > best.t) best = { dir: null, ver: m[1], t };
  }
  // 版が repo 側で決まった時のメモの置き場 (共有ノートの下に同じ版の .md があればそこ)
  if (best && !best.dir) {
    for (const d of dirs) { const pd = join(root, d, "progress"); if (existsSync(join(pd, `release-${best.ver}.md`))) { best.dir = pd; break; } }
    if (!best.dir) best.dir = REPO_PROGRESS;
  }
  return best;
}

/** 同じ名前のファイルのうち、共有ノートと repo の progress/ の新しい方 */
const newest = (dirs, name) => dirs.map((d) => join(d, name)).filter((p) => existsSync(p)).sort((a, b) => mtime(b) - mtime(a))[0] ?? join(dirs[0], name);

/** 「今: …」「詰まり: …」「更新: …」 */
function board(md) {
  // 「- 今: …」「* **今**: …」のような箇条の形も読む (v0.1.882 のメモは「- 今:」)
  const pick = (k) => (new RegExp(`^\\s*(?:[-*・]\\s*)?(?:\\*\\*)?${k}(?:\\*\\*)?[:：]\\s*(.*)$`, "m").exec(md)?.[1] ?? "").trim();
  return { now: pick("今"), stuck: pick("詰まり"), updated: pick("更新") };
}

/** 止まりの文 → 段 (上から先に当たった物) */
const STOP_MAP = [
  [/^\[出す前の見張り\]|pre-deploy-guard/, "preguard"], // deploy:web の中の ⓪ (main 全体) の止まりは出す前の見張り
  [/check-all|main 全体の見張り|先の見張り/, "checkall"],
  [/見た目の見張り|出す前の見張り|pre-deploy|入口の確かめ/, "preguard"],
  [/146[01]|画面の確かめ|preview:prod/, "screen"],
  [/レシピ|開き直し|recipe-guards/, "guard"],
  [/build:web|作り/, "build"],
  [/(?<!版)上げ|wrangler|upload/i, "upload"], // 「版上げ」は上げではない (v1.0.8 の中止の文で上げ ✕ になった)
  [/版上げ|版を上げ/, "bump"],
  [/版の?確認|R-10(?!\d)/, "verify"],
  [/push/i, "push"],
  [/後片付け|req-shipped/, "tidy"],
  [/型/, "tsc"],
  [/D1/, "d1"],
  [/server\/live|Worker/, "worker"],
];

/** 段ごとの様子を決める。marked = 出しの印があるか (false = 外れた。省けば見ない)。返り = { stages, current, upload, stopped, done } */
export function judge({ runLines, deploy, deployAll = deploy, md, pre = {}, marked }) {
  const L = runLines.map((l) => l.text);
  const any = (re) => L.some((t) => re.test(t));
  const D = plain(deploy); // 今の回 (上げの数・止まり)
  const DA = plain(deployAll); // この版の全部の回 (作り・出す前の見張りは前の回で済んでいる事がある。v0.1.882 は 2 回目が上げだけ)
  const st = Object.fromEntries(STAGES.map((s) => [s.id, "wait"]));
  const lastIdx = (re) => { for (let i = L.length - 1; i >= 0; i--) if (re.test(L[i])) return i; return -1; };

  const b = board(md);
  // 済み: 板の「今: 全部済み / 済み (…)」か、run.log の「済み 全部」・最後の行の「済み: … push …」(v0.1.882 の書き方)
  const allDone = /^(全部)?済み|全部.*済み/.test(b.now) || any(/済み\s*全部|全部済み/) || L.some((t) => DONE_RE.test(t)); // 済みの行の後に後片付けの行が来る (12-15)
  const webStart = lastIdx(WEB_START_RE);
  const webOk = lastIdx(WEB_OK_RE);
  const webDone = webOk > webStart && webOk >= 0;

  if (any(/D1/)) st.d1 = any(/D1.*(済み|rc=0)/) ? "done" : "run";
  if (any(/server\/live|Worker/)) st.worker = any(/(server\/live|Worker).*(済み|Version|rc=0)/) ? "done" : "run";
  // 「済み: 型チェック 終了コード 0」(済みが前) の書き方も済み (v0.1.884)
  if (any(TSC_RE)) st.tsc = any(TSC_OK_RE) ? "done" : "run";
  if (st.tsc === "wait" && /型(チェック)?\s*(OK|済み)/.test(md)) st.tsc = "done";

  let upload = null;
  if (webStart >= 0 || DA) {
    const ups = [...D.matchAll(/Uploaded (\d+) of (\d+) assets/g)];
    if (ups.length) { const u = ups.at(-1); upload = { n: Number(u[1]), m: Number(u[2]) }; }
    const hasBuild = /^> \S+ build:web\b/m.test(DA);
    const hasPre = /^\d\d:\d\d:\d\d /m.test(DA);
    const preOk = /^\d\d:\d\d:\d\d 済み: 止め 0/m.test(DA);
    const hasUp = /^> wrangler deploy/m.test(DA) || /Starting asset upload/.test(DA);
    const upOk = /Current Version ID|Deployed \S+ triggers/.test(D);
    if (webDone) for (const k of ["guard", "build", "preguard", "upload"]) st[k] = "done";
    else {
      st.guard = hasBuild ? "done" : "run";
      if (hasBuild) st.build = hasPre || hasUp ? "done" : "run";
      if (hasPre) st.preguard = preOk || hasUp ? "done" : "run";
      if (hasUp) st.upload = upOk ? "done" : "run";
    }
  }
  if (any(/版確認|版の確認|R-10(?!\d)/)) st.verify = webDone && (any(PUSH_DONE_RE) || any(PUSH_RUN_RE)) ? "done" : "run"; // 「R-10 確認」の書き方も版の確認 (v0.1.891)
  else if (allDone && any(/本番\s*v?\d|本番 Version/)) st.verify = "done";
  // 「commit 済み。… push 待ち」は push に入っていない (0.1.902 で push が先に済みに見えた)
  if (any(PUSH_DONE_RE)) st.push = "done";
  else if (any(PUSH_RUN_RE)) st.push = allDone ? "done" : "run";
  // 「本番 v1.0.7 を確認 …・push 27ed2ad92」の書き方 (v1.0.7) も版の確認・push の済み
  if (webDone && st.verify === "wait" && any(/本番\s*v?\d[\d.]*\s*を?確認/)) st.verify = "done";
  if (st.push === "wait" && any(/push\s+[0-9a-f]{7,}/)) st.push = "done";
  // 12-15 の段 (先の見張り・画面の確かめ・版上げ・後片付け、release-pre.mjs)
  Object.assign(st, preStates({ L: runLines, block: pre.block, previewAt: pre.previewAt, webStarted: webStart >= 0 }));
  if (allDone) for (const s of STAGES) if (st[s.id] === "run" && s.id !== "tidy") st[s.id] = "done";
  // 済んで出しの印が外れた = 後片付けは済み (印を消すのが後片付けの締め、R-03 ②)。run.log に後片付けの行が無い・「後片付けへ」だけの出しも
  // 100% にそろえる (12-26 オーナー「管理画面も終わったのに87％だよ」。1.0.50・1.0.51 は印を消したが run.log に済みの行が無かった)
  if (allDone && marked === false && st.tidy !== "fail") st.tidy = "done";

  // 後の段に進んでいるのに印の無い前の段 = この出しでは無い段
  const order = STAGES.map((s) => s.id);
  const reached = Math.max(...order.map((id, i) => (st[id] !== "wait" ? i : -1)));
  for (let i = 0; i < reached; i++) if (st[order[i]] === "wait") st[order[i]] = "skip";
  // 段は順番に進む: 後の段に入っていれば、前の段で「今」のままの物は済み (「今ここ」は 1 つだけ。12-06 オーナー「順番じゃないんだ」)
  const lastRun = order.reduce((k, id, i) => (st[id] === "run" ? i : k), -1);
  for (let i = 0; i < lastRun; i++) if (st[order[i]] === "run" && !PARALLEL.has(order[i])) st[order[i]] = "done";
  // 今の段の印が無い間 (済んだ段の次へ移る間) は、済んだ段の次を「今」に
  if (!allDone && !order.some((id) => st[id] === "run" || st[id] === "fail") && reached >= 0 && reached + 1 < order.length) st[order[reached + 1]] = "run";

  // 止まり: run.log の最後が 詰まり・止まり・エラー・中止 か、今の回の deploy が ELIFECYCLE で終わって後の行が無い
  let stopped = null;
  const last = L.at(-1) ?? "";
  // 「JS エラー 0」は止まりではない (v1.0.7 の 01:41 の行で push ✕ に見えた。12-15)
  if (!allDone && /詰まり|止まり|エラー(?!\s*0)|中止(?!では)/.test(last)) stopped = last.replace(/^(詰まり|止まり)[:：]\s*/, "");
  else if (!allDone && !webDone && /ELIFECYCLE/.test(D)) {
    const why = [...D.matchAll(/^.*(止めました|止め$|落ちた).*$/gm)].at(-1)?.[0];
    stopped = why ? why.trim().slice(0, 240) : "deploy:web が止まった";
  }
  // check-all の赤で run.log にまだ止まりの行が無い時も止まり (版上げから後へ進んでいなければ)
  const later = order.slice(order.indexOf("bump")).some((id) => st[id] !== "wait" && st[id] !== "skip");
  if (!stopped && !allDone && st.checkall === "fail" && !later) stopped = pre.block?.end?.text ?? "check-all が赤";
  // 今の段: 同時に回る先の見張りより後の段を「今」に (先の見張りだけ回っている間は先の見張り)
  let current = [...order].reverse().find((id) => st[id] === "run" && !PARALLEL.has(id)) ?? order.find((id) => st[id] === "run") ?? null;
  if (stopped) {
    // 止まりの文に段の名前があればその段 (「見た目の見張り × 23」= 出す前の見張り)。無ければ今の段
    const k = STOP_MAP.find(([re]) => re.test(stopped))?.[1] ?? current;
    if (k) {
      st[k] = "fail";
      for (let i = order.indexOf(k) + 1; i < order.length; i++) if (st[order[i]] === "run") st[order[i]] = "wait";
      for (const p of PARALLEL) if (p !== k && st[p] === "run") st[p] = "wait";
      current = k;
    }
  }
  return { stages: STAGES.map((s) => ({ ...s, state: st[s.id] })), current, upload, stopped, done: allDone, board: b };
}

let cache = { key: "", val: null };

/** 今の出しの様子。mark = 出しの印のパス */
export function releaseState({ mark, root = NOTES_ROOT, now = Date.now() } = {}) {
  const marked = !!mark && existsSync(mark);
  const markAt = marked ? mtime(mark) : null;
  const f = findRelease(root);
  if (!f) return { marked, markAt, found: false, root, sig: createHash("sha1").update(`${marked}|none`).digest("hex").slice(0, 12) };
  const dirs = [...new Set([f.dir, REPO_PROGRESS])];
  const runP = newest(dirs, `release-${f.ver}-run.log`);
  const mdP = newest(dirs, `release-${f.ver}.md`);
  const dre = DEPLOY_RE(f.ver);
  const deploys = dirs.flatMap((d) => { try { return readdirSync(d).filter((n) => dre.test(n)).map((n) => ({ n, p: join(d, n), t: mtime(join(d, n)) })); } catch { return []; } }).sort((a, b) => b.t - a.t);
  const depP = deploys[0]?.p ?? null;
  // 12-15 の先の見張り = repo の progress/check-all-run.log、画面の確かめ = release-<版>-preview-run.log (出来た時)
  const caP = join(REPO_PROGRESS, "check-all-run.log");
  const pvP = newest(dirs, `release-${f.ver}-preview-run.log`);
  const key = [marked, markAt, mtime(runP), mtime(mdP), depP, depP && mtime(depP), depP && statSync(depP).size, mtime(caP), mtime(pvP)].join("|");
  if (cache.key === key) return { ...cache.val, now };
  const day = new Date(mtime(runP) || mtime(mdP) || now);
  // 行の形は release-format.mjs (秒つき・前の出しの頭の日付も読む・混ざった deploy の出力を分ける)。書く口は release-log.mjs
  const split = splitRunLog(read(runP));
  const runLines = split.lines.map((m) => {
    const d = new Date(day); d.setHours(Number(m[1]), Number(m[2]), 0, 0);
    return { at: d.getTime(), hm: `${m[1].padStart(2, "0")}:${m[2]}`, text: m[3] };
  });
  const md = read(mdP);
  // deploy の出力のファイルが無く run.log に混ぜてある時 (0.1.902) は、run.log の時刻の無い行を deploy の出力として読む
  const mixed = deploys.length ? "" : split.mixed;
  const deploy = depP ? read(depP) : mixed;
  const runs = deploys.length ? deploys.slice().reverse().map((d) => read(d.p)) : mixed ? [mixed] : [];
  const deployAll = runs.join("\n");
  const startAt0 = runLines[0]?.at ?? null;
  const webAt = runLines.findLast((l) => WEB_START_RE.test(l.text))?.at ?? null;
  // run.log に deploy:web の開始より前の check-all の行がある出しだけ (前の形の出しの ⓪ は出す前の見張りの中)
  const caSaid = runLines.some((l) => /check-all/.test(l.text) && (webAt == null || l.at < webAt));
  const block = caSaid ? checkAllBlock({ text: read(caP), day, fromAt: startAt0, untilAt: webAt }) : null;
  const previewAt = existsSync(pvP) ? (() => { try { const s = statSync(pvP); return Math.min(s.birthtimeMs || Infinity, s.mtimeMs); } catch { return null; } })() : null;
  const j = judge({ runLines, deploy, deployAll, md, pre: { block, previewAt }, marked });
  // 段ごとの時刻 (from・to、ms。帯が分にして箱に出す。手元の記録の時刻だけ、release-pre.mjs)
  const times = stageTimes({ stages: j.stages, L: runLines, block, previewAt, deploy: plain(deploy), deployEndAt: depP ? mtime(depP) : null, day, re: { tsc: TSC_RE, tscOk: TSC_OK_RE, verify: VERIFY_RE, webStart: WEB_START_RE, webOk: WEB_OK_RE, pushDone: PUSH_DONE_RE } });
  // 後片付けを印が外れた事で済みと読んだ時 (済みの行が無い) は終わりの時刻が無いので時刻を出さない (「〜今」と伸び続けて見えない様に)
  if (j.done && !marked && !stageLines(runLines, TIDY_OK).length) delete times.tidy;
  j.stages = j.stages.map((s) => (times[s.id] ? { ...s, from: times[s.id].from, to: times[s.id].to } : s));
  // 段の箱のホバーの中身 (段ごとに通る物・確かめる物を 1 行ずつ、出しの台本から機械で、release-steps.mjs)
  // 記録の行の印: 止まり (まだ直っていない = エラーに数える) と、止まり → 直して通過 (経緯として残し、エラーに数えない。オーナー 12-08)
  const sf = stopFixes(runLines);
  const markOf = new Map(sf.map(({ i, fix }) => [i, fix != null ? { mark: "fixed", fix: runLines[fix].hm } : { mark: "stop" }]));
  const marked10 = runLines.map(({ hm, text }, i) => ({ hm, text, ...(markOf.get(i) ?? {}) })).slice(-10);
  const errs = sf.filter((x) => x.fix == null).length;
  const fixed = sf.length - errs;
  const items = stageItems({ runs, runLines, stages: j.stages, stopped: j.stopped });
  items.checkall = checkAllItems(block, j.stages.find((s) => s.id === "checkall")?.state ?? "wait");
  // 画面の確かめ・版上げ・後片付け = run.log のその段の行 (R-09・R-06・R-03 ②)
  for (const [id, re, rule, none] of [["screen", SCREEN_RE, "R-09", "1460/1461 の確かめ (run.log にこの段の行が無い)"], ["bump", BUMP_RE, "R-06", "版上げの commit (run.log にこの段の行が無い)"], ["tidy", TIDY_RE, "R-03", "後片付け (出しの印を外す・req-shipped --apply、run.log にこの段の行が無い)"]]) {
    const st = j.stages.find((s) => s.id === id)?.state ?? "wait";
    const ls = stageLines(runLines, re);
    items[id] = ls.length ? ls.map((l) => ({ label: l.text.length > 120 ? `${l.text.slice(0, 119)}…` : l.text, rule, state: st, note: l.hm })) : [{ label: none, rule, state: st, note: "" }];
    // 後片付けを印が外れた事で済みと読んだ時 (run.log に済みの行が無い) は、その訳の 1 行を出す
    if (id === "tidy" && st === "done" && !marked && !stageLines(runLines, TIDY_OK).length) {
      items.tidy = [...(ls.length ? items.tidy : []), { label: "出しの印が外れた (印を消すのが後片付けの締め。run.log に済みの行が無いので印で読んだ)", rule, state: "done", note: "" }];
    }
  }
  const startedAt = runLines[0]?.at ?? null;
  const endedAt = j.done ? runLines.at(-1)?.at ?? mtime(mdP) : null;
  const pkg = (() => { try { return JSON.parse(read(join(process.cwd(), "package.json"))).version; } catch { return null; } })();
  const ver = f.ver.includes(".") ? f.ver : pkg && /^\d+\.\d+\./.test(pkg) ? `${pkg.split(".").slice(0, 2).join(".")}.${f.ver}` : f.ver;
  const val = {
    marked, markAt, found: true, ver, dir: f.dir,
    ...j, items, startedAt, endedAt,
    // 段ごと・全体の完了の % (実際の数だけ、release-pct.mjs。オーナー 12-11)
    progress: releasePct({ stages: j.stages, items, upload: j.upload, counts: block?.total ? { checkall: { n: Math.min(block.rows.length, block.total), m: block.total, by: "本" } } : {} }),
    // 済みの短いまとめ (出した中身・スイッチ・止まって回し直した所・飛ばした所、release-summary.mjs)
    summary: j.done ? releaseSummary({ ver, runLines, stages: j.stages, items }) : null, lastAt: runLines.at(-1)?.at ?? null,
    lines: marked10, errs, fixed,
    // 止まった時の「コピー」の文 (release-copy.mjs、オーナー 12-08)
    copy: releaseCopy({ ver, stopped: j.stopped, stageJa: j.stages.find((s) => s.id === j.current)?.ja, runLines, runPath: existsSync(runP) ? runP : null, mdPath: existsSync(mdP) ? mdP : null, deployPath: depP, deployText: deploy, board: j.board, tries: deploys.length, dir: f.dir, repoRoot: dirname(REPO_PROGRESS) }),
    deployFile: deploys[0]?.n ?? null, tries: deploys.length,
    sig: createHash("sha1").update(key).digest("hex").slice(0, 12),
  };
  cache = { key, val };
  return { ...val, now };
}
