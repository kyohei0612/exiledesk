#!/usr/bin/env node
/**
 * visual-guard.mjs — 見た目のずれの見張り (shared-ui U-87。12-04 デザイン部長、オーナー「どれも機械的に管理するって目的だからねＡＩ判断じゃなくて」「ア」)。
 * 場面と決まりの正は src/web/visual-scene-table.ts。○/× はここが数字で決める (AI が絵を見て通す道は作らない。絵は人が見る控えだけ)。
 *   node scripts/visual-guard.mjs [http://localhost:1445] [--owner daily] [--only A,C] [--check] [--shape-write] [--prod]
 *   --check        … 表の印 (at.has) がファイルから消えていないかだけ見る (Chrome を立てない)
 *   --owner <部>   … その部の場面を含む決まりだけ回す (相手の場面も一緒に開く)
 *   --prod         … 本番の作り (dist-web。入口は web.html でなく index.html = /) を見る。出す前の見張り scripts/pre-deploy-guard.mjs が使う
 *   --shape-write  … 形の控え (scripts/visual-guard.shape.json) を書き直す。G-48 の印 (オーナーの OK) がある時だけ
 *   --units A@1920,B@1280 … その場面 × 幅の組だけ開く (並べて回す台本 scripts/visual-guard-split.mjs が組ごとに渡す。--port・--out・--tag と一緒に)
 * 窓なし Chrome は scripts/sim-watch/cdp.mjs (外の道具なし)。揺れ止め: 動きを減らす設定・?rec=1・document.fonts.ready・Date を見本の時刻へずらす・
 * デイリーの通信 (/daily.json・/daily/*) と /boot.json は scripts/visual-guard-samples/ の見本で返す (人の名前は抜いてある)。
 * 区切りごとに progress/visual-guard-run.log へ 1 行、最後に「済み: × n / 決まり m」。× が 1 つでもあれば終わりの番号 1。
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openChrome, sleep } from "./sim-watch/cdp.mjs";
import { bundleEntry } from "./_bundle-ts.mjs";
import { markWhy } from "./_marks.mjs";
import { atPrep, judge, measureExpr } from "./visual-guard-measure.mjs";
import { EMU_PREPS, SIM_WIN_PREPS, prepEmu2, prepSimWin } from "./visual-guard-emu.mjs";
import { maintSkip } from "./visual-guard-maint.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const ORIGIN = (args.find((a) => /^https?:\/\//.test(a)) ?? "http://localhost:1445").replace(/\/$/, "");
const LOG = resolve(ROOT, "progress/visual-guard-run.log");
const SNAP = resolve(ROOT, "progress/owner-snaps/visual-guard");
const SHAPE = resolve(ROOT, "scripts/visual-guard.shape.json");
const t0 = Date.now();
const TAG = opt("--tag") ? `[${opt("--tag")}] ` : "";
const log = (s) => { const line = `${new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 19)} ${TAG}${s} (${Math.round((Date.now() - t0) / 1000)} 秒)`; appendFileSync(LOG, `${line}\n`); console.log(line); };

const T = await bundleEntry(resolve(ROOT, "src/web/visual-scene-table.ts"));
const { VG_SCENES, VG_RULES, VG_WIDTHS } = T;

// --- --check: 表の印がファイルに残っているか ---
const lost = Object.entries(VG_SCENES).filter(([, s]) => !existsSync(resolve(ROOT, s.at.file)) || !readFileSync(resolve(ROOT, s.at.file), "utf8").includes(s.at.has));
if (lost.length) { log(`中止: 表の印がファイルから消えた ${lost.map(([id, s]) => `${id}=${s.at.file}:${s.at.has}`).join(" ")}`); process.exit(1); }
if (args.includes("--check")) { log(`済み: 表の印 ${Object.keys(VG_SCENES).length} 場面とも残っている`); process.exit(0); }

// --- 回す決まりと場面 ---
const owner = opt("--owner");
// --units = 場面 × 幅の組 (並べて回す時)。開く場面は --only と同じに数える
const units = opt("--units")?.split(",") ?? null;
const only = units ? [...new Set(units.map((u) => u.split("@")[0]))] : opt("--only")?.split(",") ?? null;
const rules = Object.entries(VG_RULES).filter(([, r]) => (!owner || r.scenes.some((s) => VG_SCENES[s].owner === owner)) && (!only || r.scenes.some((s) => only.includes(s))));
// --only は書いた場面だけ開く (2 場面を比べる型 ① は相手も書く。開かない場面の決まりは数えない)
// --since <ref>: 見るファイル (watch) を持つ場面は、ref から HEAD までに watch のどれかで始まるファイルが変わった時だけ開く。
// 出す前の入口が前の版の release の commit を渡す (人も AI も選ばない、ブラック 263 の 12-04 の決め)。変わっていなければ「飛ばした: 変わりなし」と記録
const since = opt("--since");
const changed = since ? execFileSync("git", ["-C", ROOT, "diff", "--name-only", since, "HEAD"], { encoding: "utf8", windowsHide: true }).split(/\r?\n/).filter(Boolean) : null;
const quiet = (id) => !!changed && !!VG_SCENES[id].watch && !changed.some((f) => VG_SCENES[id].watch.some((w) => f.startsWith(w)));
const scenes0 = [...new Set(rules.flatMap(([, r]) => r.scenes))].filter((s) => !only || only.includes(s));
// 止めるスイッチ (Y-116) で止めているページの場面は開かない (○ でも × でもなく数えない。本番の作りだけ、読めない時は全部測る。visual-guard-maint.mjs、オーナー 12-09「それスキップのはず」)
const { skip: maintOff, note: maintNote } = await maintSkip(VG_SCENES, { prod: args.includes("--prod") });
if (!units) log(maintNote);
const scenes = scenes0.filter((s) => !quiet(s) && !maintOff.has(s));
for (const s of scenes0.filter(quiet)) log(`飛ばした: 変わりなし (${s}、${since} から ${VG_SCENES[s].watch.join("・")} に変更なし)`);
for (const s of scenes0.filter((x) => maintOff.has(x) && !quiet(x))) log(`飛ばした: メンテ (${s}、${maintOff.get(s)}を止めている)`);
if (!rules.length) { log("中止: 回す決まりが無い (--owner / --only を見直す)"); process.exit(1); }

// --- 見本 ---
// 見本は repo の scripts/visual-guard-samples/ (どの PC・出す前の流れでも同じ物)。
// daily.json = 本番の daily.json (12-04 昼) の写しで、人の名前は「見本 n」に置き換え・コメントは外した (昨日の順位の 1・3 行目だけ作った一言を戻した = 決まり rankRowSame が一言の行の高さを見るため、12-04 2 段目)。boot.json = 10-22 の /boot.json (相場入り、字の幅の揺れ止め)
const SAMPLES = resolve(ROOT, "scripts/visual-guard-samples");
const DAILY = readFileSync(resolve(SAMPLES, "daily.json"), "utf8");
const DJ = JSON.parse(DAILY);
const BOOT = readFileSync(resolve(SAMPLES, "boot.json"), "utf8");
const NOW = DJ.now; // Date をこの時刻からの経過へずらす (お題の日・昨日が止まる)
// 見本の木 = オーナーの 12-03 のデイリーの木 (r/s0hIXAlm、100 人で 100%)。tree-s0hIXAlm.txt = 共有の中身 (#recipe= の後ろ)。
// text = デイリーの控えの木の文字 (daily-trees の treeTextOf と同じ形、_visual-guard-tree-entry.ts で作る)
const TREE = { code: readFileSync(resolve(SAMPLES, "tree-s0hIXAlm.txt"), "utf8").trim() };
TREE.text = await (await bundleEntry(resolve(ROOT, "scripts/_visual-guard-tree-entry.ts"))).treeTextOf(TREE.code);
if (!TREE.text) { console.error("見本の木が読めない (scripts/visual-guard-samples/tree-s0hIXAlm.txt)"); process.exit(1); }
const TT = JSON.parse(TREE.text);
const TODAY = DJ.today;
if (DJ.week.find((w) => w.id === TODAY)?.t?.base !== TT.base) { console.error(`見本の木 (${TT.base}) と今日のお題の品が違う`); process.exit(1); }
// デイリーの挑戦の始め (POST /daily/start) に返す挑戦 = 始めて 5 分・見本の木入り (サーバーにも本番にも書かない)
const TRY = JSON.stringify({ topicId: TODAY, startedAt: NOW - 5 * 60_000, aims: TT.memoAims, fractured: TT.memoAims.find((a) => a.fractured)?.modId, from: TT.start.from, tree: TREE.text, seed: 1 });
const NICK = { id: "vg-guard", name: "見張り", code: "vg-guard" };
const b64 = (s) => Buffer.from(s, "utf8").toString("base64");

// --- ページの中で使う式 ---
const QUIET = `(() => {
  if (document.readyState !== "complete") return 0;
  if (!window.__vgMut) { let t = performance.now(); new MutationObserver(() => { t = performance.now(); }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); window.__vgMut = () => performance.now() - t; return 0; }
  const moving = document.getAnimations().some((a) => a.playState === "running" && Number.isFinite(a.effect?.getComputedTiming?.().endTime ?? Infinity));
  return moving ? 0 : window.__vgMut();
})()`;
const VIS = `const vis = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };`;
const RUNNING = `/回している/.test(document.body.innerText)`;
const RUN_READY = `(() => { ${VIS} return [...document.querySelectorAll("[data-tree-run]")].some((b) => vis(b) && !b.disabled); })()`;
/** 止まった時の様子 (押せない訳を run.log へ。○/× には使わない) */
const WHY = `(() => { ${VIS} const r = [...document.querySelectorAll("[data-tree-run]")].map((b) => (vis(b) ? "見える" : "隠れ") + (b.disabled ? "・押せない" : "") + (b.hasAttribute("data-run-locked") ? "・locked" : "")); const w = document.querySelector("[data-tree-run-why]")?.textContent ?? ""; const bs = [...document.querySelectorAll("button")].filter(vis).map((b) => (b.getAttribute("aria-label") || b.textContent.trim()).slice(0, 14)).filter(Boolean).slice(0, 30); return "run=" + (r.join("/") || "無し") + " 訳=" + w + " ボタン=" + bs.join("|"); })()`;
/** 型 ①: 印の付いたボタンごとに、上の枠 (data-tree-head) の左端からの x と幅。名前 = 最初の data-* の名前 */
const posOf = (sel) => `(() => { ${VIS} const h = [...document.querySelectorAll("[data-tree-head]")].find(vis); if (!h) return null; const L = h.getBoundingClientRect().left, o = {};
  for (const e of document.querySelectorAll(${JSON.stringify(sel)})) { if (!vis(e)) continue; const k = [...e.attributes].map((a) => a.name).find((n) => n.startsWith("data-")) ?? e.tagName; const r = e.getBoundingClientRect(); o[k] ??= { x: Math.round((r.left - L) * 10) / 10, w: Math.round(r.width * 10) / 10 }; }
  return o; })()`;
const rectOf = (sel) => `(() => { ${VIS} const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(vis); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })()`;
/** 型 ②: rAF ごとに x を測り始める (決まりごとに window.__vgStill[rid]。止めるのは __vgStop) */
const startStill = (rid, sel) => `(() => { ${VIS} const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(vis).map((e) => ({ e, x: e.getBoundingClientRect().left, t: (e.getAttribute("aria-label") || e.textContent.trim()).slice(0, 20) }));
  window.__vgStill ??= {}; const S = window.__vgStill[${JSON.stringify(rid)}] = { max: 0, who: "", frames: 0, n: els.length }; window.__vgStop = false;
  const tick = () => { if (window.__vgStop) return; S.frames++; for (const o of els) { if (!vis(o.e)) continue; const d = Math.abs(o.e.getBoundingClientRect().left - o.x); if (d > S.max) { S.max = Math.round(d * 10) / 10; S.who = o.t; } } requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return els.length; })()`;

// --- Chrome ---
const c = await openChrome(Number(opt("--port") ?? 9372));
const fail = (m) => { log(`中止: ${m}`); c.close(); process.exit(1); };
process.on("uncaughtException", (e) => fail(String(e?.stack ?? e).slice(0, 300).replace(/\n/g, " ")));
c.on("Fetch.requestPaused", (p) => {
  const u = p.request.url;
  // 差し替えるのはデイリーの口 (開発 = :8797、本番の作り = exiledesk-live) と /boot.json だけ。画面の部品の道 (/src/views/daily/…) は触らない
  const api = /:8797\/|exiledesk-live\./.test(u);
  // 挑戦の始め (/daily/start) は見本の木入りの挑戦、名前の確かめ (/daily/nick) は同じ名前を返す。ほかの口 (送る物) は 404 = どこにも書かない
  // /boot.json (配信の情報 + 相場) は開発 = 今の origin、本番の作り = exiledesk-live の上。どちらも見本で返す (相場が無いと「相場が取れていません」の帯が出て全体が下がる)
  // 全体アナウンス (signal の announce.json、Y-118) は空で返す: 本番に出ているお知らせがポップアップで画面を塞ぎ、カレンシーが打てず × 25 で止まった (12-08 v0.1.889 の出し)
  const body = /\/announce\.json(\?|$)/.test(u) ? "{}" : /\/boot\.json(\?|$)/.test(u) ? BOOT : !api ? null : /\/daily\.json/.test(u) ? DAILY : /\/daily\/start/.test(u) ? TRY : /\/daily\/nick/.test(u) ? JSON.stringify(NICK) : null;
  if (body !== null) return c.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: "*" }], body: b64(body) });
  if (api) return c.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 404, responseHeaders: [{ name: "access-control-allow-origin", value: "*" }], body: "" });
  return c.send("Fetch.continueRequest", { requestId: p.requestId });
});
await c.send("Fetch.enable", { patterns: [{ urlPattern: "*:8797/*" }, { urlPattern: "*exiledesk-live.*" }, { urlPattern: "*/boot.json*" }, { urlPattern: "*/announce.json*" }] });
await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { const R = Date, real = R.now.bind(R), off = ${NOW} - real();
  function D(...a) { if (!new.target) return R(real() + off); return a.length ? new R(...a) : new R(real() + off); }
  D.prototype = R.prototype; D.now = () => real() + off; D.parse = R.parse; D.UTC = R.UTC; window.Date = D;
  // デイリーの名前 (挑戦の始めに要る)。見張りの窓は毎回新しい profile なので、無い時だけ入れる
  try { if (!localStorage.getItem("exiledesk.daily.v4")) localStorage.setItem("exiledesk.daily.v4", JSON.stringify({ nick: ${JSON.stringify(NICK)}, tries: {}, box: [] })); } catch {} })();` });

const settle = async (max = 10000) => { const s = Date.now(); while (Date.now() - s < max) { if ((await c.ev(QUIET).catch(() => 0)) >= 300) return true; await sleep(80); } return false; };
const open = async (scene) => {
  const [path, hash] = scene.url.replace(/^\/web\.html/, args.includes("--prod") ? "/" : "/web.html").replace("{today}", TODAY).replace("{yesterday}", DJ.yesterday).replace("{tree}", TREE.code).split("#");
  const url = `${ORIGIN}${path}${path.includes("?") ? "&" : "?"}rec=1${hash ? `#${hash}` : ""}`;
  // 場面どうしを混ぜない: 前の場面の控え (デイリーの挑戦・シミュの作りかけ) を消してから開く (名前は開く時の台本が入れ直す)
  // 先に空のページへ移って前の場面を閉じる: 閉じる時 (pagehide) にクラフト台が控えを書くので、消した後に閉じると前の場面の控えが残った
  // (12-06 v0.1.878 の出し、最終チェック長: エミュの L の後の Q だけ手の窓が出ない × 8。L → Q で毎回 ×、間に空のページで ○)
  await c.go("about:blank");
  await c.send("Storage.clearDataForOrigin", { origin: ORIGIN, storageTypes: "local_storage,session_storage,indexeddb,cache_storage" }).catch(() => null);
  await c.go(url);
  await c.until(`document.readyState === "complete"`, 20000);
  // 開発サーバーは最初の 1 回の組み立てが遅い。起動の幕 (読み込み中…) が消えるまで
  if (!(await c.until(`!/読み込み中/.test(document.body.innerText) && !!document.querySelector("[data-key], [data-tree-head], [data-daily-play], button")`, 90000))) log(`起動の幕が消えない: ${url} (JS エラー ${c.errors.slice(-2).join(" / ").slice(0, 160)})`);
  await c.ev(`document.fonts.ready.then(() => true)`);
  await settle();
};
/** 最終チェックに合格するまで回すは押せない (run A1)。押せない間は最終チェック ([data-tree-test]) を押して合格を待つ */
const passCheck = async () => {
  if (await c.ev(RUN_READY)) return true;
  await c.until(`(() => { ${VIS} const b = [...document.querySelectorAll("[data-tree-test], [data-tree-tidy]")].find((x) => vis(x) && !x.disabled); if (!b) return false; b.click(); return true; })()`, 10000);
  return c.until(RUN_READY, 60000);
};
/** 下ごしらえ: シミュは見本の木 (#recipe=) が開くのを待ち、最終チェックを通す (C は乗せるだけなので通さない) */
const prepSim = async (hint = false, scene = null) => {
  const treeUp = `!!document.querySelector("[data-tree-head]") && !!document.querySelector("[data-tree-run]")`;
  if (!(await c.until(treeUp, 30000))) {
    // 12-04 の回し 12: 1920 の C だけ 1 回ベースの段のまま (訳 = 回しの最中に表を書き換え、開発サーバーが画面を読み直させた)。1 回だけ開き直す (記録に残す)
    if (!scene) return "シミュの木が開かない";
    log(`シミュの木が開かないので開き直す: ${String(await c.ev(WHY).catch(() => "")).slice(0, 160)}`);
    await open(scene);
    if (!(await c.until(treeUp, 30000))) return "シミュの木が開かない (開き直しても)";
  }
  await settle();
  if (hint) return null;
  return (await passCheck()) ? null : "100 人回すが押せない";
};
/** 下ごしらえ: デイリーは挑戦の始め (/daily/start) に見本の木が返るので、木が開くのを待ち、最終チェックを通す */
const prepDaily = async (scene) => {
  const up = `!!document.querySelector("[data-daily-play] [data-tree-head]") && !!document.querySelector("[data-daily-play] [data-tree-run]")`;
  if (!(await c.until(up, 60000))) {
    // 12-04 回し 13・14: 1920 の最初のデイリーだけ、木は出ているのに画面が固まって式が返らない (残り時間が止まった絵、「始まりの値段を計算中」)。1 回だけ開き直す (記録に残す)
    log(`デイリーの木が返らないので開き直す: ${String(await c.ev(WHY).catch(() => "式が返らない")).slice(0, 160)}`);
    await open(scene);
    if (!(await c.until(up, 60000))) return "デイリーの木が開かない (開き直しても)";
  }
  await settle();
  return (await passCheck()) ? null : "100 人回すが押せない";
};
/** 本物のマウスで見える物の真ん中を押す (count 2 = ダブルクリック) */
const realPress = async (sel, count = 1) => {
  const r = await c.ev(`(() => { ${VIS} const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => vis(x) && !x.disabled); if (!e) return null; e.scrollIntoView({ block: "center", inline: "nearest" }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
  if (!r) return false;
  await sleep(150);
  await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x, y: r.y });
  for (let i = 1; i <= count; i++) for (const type of ["mousePressed", "mouseReleased"]) await c.send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: i });
  return true;
};
const seenSel = (sel) => `(() => { ${VIS} return [...document.querySelectorAll(${JSON.stringify(sel)})].some(vis); })()`;
/** 下ごしらえ (U-87 の 12-11 の場面): simOpen = シミュの木を開くだけ (W) / simReport = 最終チェックを通して 100 人回し、結果のまとめが出るまで (X) /
 *  操作の後 (キ): simTabs = 木の「写す」でタブを足し、1 つ目へ切り替えてダブルクリックで名前の欄を開く / simSide = 右の列を閉じて開き直す (狭い窓は木の上の引き出し) */
const prepSimStep = async (s) => {
  const why = await prepSim(s.prep !== "simReport", s);
  if (why || s.prep === "simOpen") return why;
  if (s.prep === "simTabs") {
    if (!(await realPress("[data-tree-tab-copy]"))) return "タブの写すが押せない";
    if (!(await c.until(`[...document.querySelectorAll("[data-tree-tab]")].filter((e) => e.getBoundingClientRect().width > 0).length >= 2`, 15000))) return "タブが 2 つにならない";
    await settle();
    if (!(await realPress('[data-tree-tab][data-tab-i="0"]'))) return "1 つ目のタブが押せない";
    await settle();
    await realPress('[data-tree-tab][data-tab-i="0"]', 2);
    return (await c.until(seenSel("[data-tree-tab-name-input]"), 10000)) ? (await settle(), null) : "名前の欄が出ない";
  }
  if (s.prep === "simSide") {
    if (await c.ev(seenSel('[data-tree-side-toggle][aria-expanded="true"]'))) { await realPress('[data-tree-side-toggle][aria-expanded="true"]'); await settle(); }
    if (!(await realPress('[data-tree-side-toggle][aria-expanded="false"]'))) return "右の列を出すボタンが無い";
    return (await c.until(seenSel("[data-tree-side]"), 10000)) ? (await settle(), null) : "右の列が出ない";
  }
  const h = await runPhases([]);
  if (h.err) return h.err;
  return (await c.until(`(() => { ${VIS} return [...document.querySelectorAll("[data-tree-run-report]")].some(vis); })()`, 15000)) ? null : "結果のまとめが出ない";
};
/** 下ごしらえ: 操作の画面 (D〜G)。plain = 開いた面の印を待つだけ、emuCraft = ベース選びの「金の指輪ですぐ試す」でクラフト台へ、emuRoutes = その後に棚の「スパムシミュレーター」 */
const prepEmu = async (s) => {
  const mark = `(() => { ${VIS} return [...document.querySelectorAll("[${s.at.has}]")].some(vis); })()`;
  if (s.prep !== "plain") {
    // 「すぐ試す」はまだ選んでいない時だけ出る。選んだ扱い (クラフトへ戻る が出る) の時はそちらでクラフト台へ
    if (!(await c.until(`(() => { const b = document.querySelector("[data-base-quick]") ?? document.querySelector("[data-base-page-back]"); if (!b) return false; b.click(); return true; })()`, 30000))) return "ベース選びが開かない";
    if (!(await c.until(`(() => { ${VIS} return [...document.querySelectorAll("[data-stage-root]")].some(vis); })()`, 30000))) return "クラフト台が開かない";
    await settle();
    // スパムシミュは道 (?page=routes) を変えて popstate を送る (web/page.ts の戻る・進むと同じ道。ボタンの字で探すと別の物を押した、12-04 回し 14)
    // modeSwitch (12-11 キ): クラフト台からエミュ ⇄ シミュの切り替え (ModeTabs) でシミュへ。本物のマウス
    if (s.prep === "modeSwitch" && !(await realPress("[data-mode-tab=sim]"))) return "シミュのタブが押せない";
    if (s.prep === "emuRoutes") await c.ev(`(() => { history.pushState(null, "", location.pathname + "?page=routes&rec=1"); dispatchEvent(new PopStateEvent("popstate")); return true; })()`);
  }
  if (!(await c.until(mark, 30000))) return `${s.at.has} が出ない`;
  // wait = 中身 (通信の後に出る物) の印。表の場面が持つ時だけ待つ
  if (s.wait && !(await c.until(`(() => { ${VIS} return [...document.querySelectorAll(${JSON.stringify(s.wait)})].some(vis); })()`, 30000))) return `${s.wait} が出ない`;
  await settle();
  return null;
};
/** 型 ⑪: 出てはいけない物の数 (場面ごとに数える) */
const countOf = (sel) => `document.querySelectorAll(${JSON.stringify(sel)}).length`;
/** 100 人回しの前・中・後の上の枠の高さ (と ② の測り)。still = ② の選び方 */
/** still = その場面に掛かる型 ② の決まり [[rid, sel], …] */
const runPhases = async (still) => {
  const h = { pre: await c.ev(posOf(VG_RULES.barSame.sel)) };
  for (const [rid, sel] of still) await c.ev(startStill(rid, sel));
  const press = `(() => { ${VIS} const b = [...document.querySelectorAll("[data-tree-run]")].find((x) => vis(x) && !x.disabled); if (!b) return false; b.click(); return true; })()`;
  if (!(await c.ev(press))) return { ...h, err: "100 人回すを押せない" };
  // 本番の作りでは古い版の木は「新しい版で組み直してから回します」= 押すと組み直し → 最終チェック → 合格なら回す (run A1・recipe C6)。
  // 組み直しの後に回し始めない時は、最終チェックを通してもう 1 回押す (その時の様子は記録に残す。○/× には使わない)
  if (!(await c.until(RUNNING, 30000))) {
    log(`回し始めないので押し直す: ${String(await c.ev(WHY).catch(() => "")).slice(0, 200)}`);
    if (!(await passCheck()) || !(await c.ev(press)) || !(await c.until(RUNNING, 60000))) {
      log(`押し直しても回らない: 最終チェック=${await c.ev(`[...document.querySelectorAll("[data-tree-test]")].map((b) => b.textContent.trim() + (b.disabled ? "×" : "")).join("/")`).catch(() => "?")} ${String(await c.ev(WHY).catch(() => "")).slice(0, 160)}`);
      return { ...h, err: "回し始めない" };
    }
  }
  await sleep(400);
  h.mid = await c.ev(posOf(VG_RULES.barSame.sel));
  if (!(await c.until(`!(${RUNNING})`, 180000))) return { ...h, err: "回し終わらない" };
  await settle();
  h.post = await c.ev(posOf(VG_RULES.barSame.sel));
  if (still.length) { await c.ev(`window.__vgStop = true`); h.still = await c.ev(`window.__vgStill`); }
  return h;
};
/** 型 ③: 本物のマウスを乗せて、5 点の一番上が吹き出しか */
const hoverTop = async (hoverSel, tipSel) => {
  const r = await c.ev(rectOf(hoverSel));
  if (!r) return { err: "乗せる物が無い" };
  for (const [dx, dy] of [[-8, -8], [0, 0], [1, 0]]) { await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x + r.w / 2 + dx, y: r.y + r.h / 2 + dy }); await sleep(60); }
  await settle(3000);
  return c.ev(`(() => { ${VIS} const t = [...document.querySelectorAll(${JSON.stringify(tipSel)})].find(vis); if (!t) return { shown: false, bad: 5 };
    const old = t.style.pointerEvents; t.style.pointerEvents = "auto"; const r = t.getBoundingClientRect(); const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 4, r.top + 4], [r.right - 4, r.top + 4], [r.left + 4, r.bottom - 4], [r.right - 4, r.bottom - 4]];
    const hits = pts.map(([x, y]) => { const e = document.elementFromPoint(x, y); return { ok: !!e && t.contains(e), on: e ? (e.tagName.toLowerCase() + (e.getAttribute("data-id") ? "#" + e.getAttribute("data-id") : "") + "." + String(e.className).split(" ")[0]).slice(0, 40) : "なし" }; });
    t.style.pointerEvents = old; return { shown: true, bad: hits.filter((h) => !h.ok).length, on: hits.filter((h) => !h.ok).map((h) => h.on) }; })()`);
};

// --- 回す ---
mkdirSync(SNAP, { recursive: true });
// 幅は場面ごと (widths、3 つ目 = スマホ)。持たない場面は VG_WIDTHS
const widthsOf = (id) => VG_SCENES[id].widths ?? VG_WIDTHS;
const unitOn = (id, w) => !units || units.includes(`${id}@${w}`);
// 窓は幅 × 高さで分ける (12-11: 背の低い窓 1280×592・1280×460 は 1280×720 と別に開く。組の名前は場面 @ 幅のまま = 背の低い窓は別の場面にする)
const ALL_W = [...new Map(scenes.flatMap((id) => widthsOf(id).filter((x) => unitOn(id, x[0]))).map((x) => [`${x[0]}x${x[1]}`, x])).values()];
log(`始め: ${ORIGIN}・決まり ${rules.map(([id]) => id).join(",")}・場面 ${scenes.join(",")}・幅 ${ALL_W.map(([w]) => w).join("/")}`);
const res = []; const shape = {}; const took = {};
/** 型 ⑦ の窓: open を押せるまで待って押し、sel が出たら測る */
const openAndMeasure = async (r) => {
  if (r.open && !(await c.until(`(() => { const b = document.querySelector(${JSON.stringify(r.open)}); if (!b || b.disabled) return false; b.click(); return true; })()`, 20000))) return { err: `${r.open} が押せない` };
  if (!(await c.until(`!!document.querySelector(${JSON.stringify(r.sel)})`, 10000))) return { err: `${r.sel} が出ない` };
  await settle();
  return c.ev(measureExpr(r));
};
for (const [w, h, mobile] of ALL_W) {
  await c.size(w, h, !!mobile);
  const got = {};
  const here = scenes.filter((id) => widthsOf(id).some((x) => x[0] === w && x[1] === h) && unitOn(id, w));
  for (const id of here) {
    const s = VG_SCENES[id];
    const tS = Date.now();
    const done = () => { took[`${id}@${w}`] = Math.round((Date.now() - tS) / 100) / 10; };
    const e0 = c.errors.length;
    await open(s);
    const simWin = s.prep in SIM_WIN_PREPS; // シミュの窓 = 木を開いて押して窓を出すだけ (回さない)
    const simStep = ["simOpen", "simReport", "simTabs", "simSide"].includes(s.prep); // シミュの木を開く・回して結果・タブ・右の列 (12-11 の場面、測りはエミュと同じ下ごしらえの直後)
    const emu = ["plain", "emuCraft", "emuRoutes", "modeSwitch", ...EMU_PREPS].includes(s.prep) || simWin || simStep;
    // 2 段目のエミュの下ごしらえ (本物のマウス・打つ間の型 ②) は visual-guard-emu.mjs
    let still2 = null;
    const why = EMU_PREPS.includes(s.prep) ? await prepEmu2(s, rules.filter(([, r]) => r.type === 2 && r.scenes.includes(id)), { c, sleep, settle, toCraft: () => prepEmu({ ...s, prep: "emuCraft", wait: undefined, at: { file: s.at.file, has: "data-stage-root" } }) }).then((x) => { still2 = x.still ?? null; return x.why; }) : simWin ? await prepSimWin(s, { c, sleep, settle, prepSim: () => prepSim(false, s) }) : simStep ? await prepSimStep(s) : emu ? await prepEmu(s) : s.prep === "dailyTree" ? await prepDaily(s) : await prepSim(s.prep === "simTreeHint", s);
    if (why) { got[id] = { err: why, still: still2 ?? undefined }; log(`${w} ${id} 止まり: ${why} / ${String(await c.ev(WHY).catch(() => "")).slice(0, 400)}`); await c.shot(`${SNAP}/${id}-${w}-stop.png`); done(); continue; }
    await c.shot(`${SNAP}/${id}-${w}-pre.png`);
    // 型 ⑪ は下ごしらえが済んだ所 (木は回す前) で数える
    const count = {};
    for (const [rid, r] of Object.entries(VG_RULES)) if (r.type === 11 && r.scenes.includes(id)) count[rid] = await c.ev(countOf(r.sel));
    // ④⑤⑧⑨ と ① (場面 1 つ) は下ごしらえの直後 (木は回す前) に測る。⑦ の窓は最後 (木は回した後)
    const m = {};
    for (const [rid, r] of rules) if (r.scenes.includes(id) && r.type !== 10 && atPrep(r, r.scenes.length)) m[rid] = await c.ev(measureExpr(r)).catch((e) => ({ err: String(e).slice(0, 80) }));
    const dialogs = rules.filter(([, r]) => r.type === 7 && r.scenes.includes(id));
    if (emu) {
      for (const [rid, r] of dialogs) { m[rid] = await openAndMeasure(r); await c.shot(`${SNAP}/${id}-${w}-${rid}.png`); }
      for (const [rid, r] of rules) if (r.type === 10 && r.scenes.includes(id)) m[rid] = { errs: c.errors.length - e0, ex: c.errors.slice(e0, e0 + 1).join("").slice(0, 100) };
      got[id] = { count, m, still: still2 ?? undefined }; log(`${w} ${id} 測った: ${JSON.stringify({ count, m }).slice(0, 220)}`); done(); continue;
    }
    if (s.prep === "simTreeHint") got[id] = await hoverTop("[data-tree-head] [data-site-note]", VG_RULES.hintTop.sel);
    else got[id] = await runPhases(Object.entries(VG_RULES).filter(([, r]) => r.type === 2 && r.scenes.includes(id)).map(([rid, r]) => [rid, r.sel]));
    if (got[id]) { got[id].count = count; got[id].m = m; }
    await c.shot(`${SNAP}/${id}-${w}-post.png`);
    shape[`${id}-${w}`] = await c.ev(rectOf("[data-tree-head]"));
    for (const [rid, r] of dialogs) { m[rid] = got[id]?.err ? { err: got[id].err } : await openAndMeasure(r); await c.shot(`${SNAP}/${id}-${w}-${rid}.png`); }
    for (const [rid, r] of rules) if (r.type === 10 && r.scenes.includes(id)) m[rid] = { errs: c.errors.length - e0, ex: c.errors.slice(e0, e0 + 1).join("").slice(0, 100) };
    log(`${w} ${id} 測った: ${JSON.stringify(got[id]).slice(0, 220)}`);
    done();
  }
  for (const [rid, r] of rules) {
    let ok, val;
    const on = r.scenes.filter((x) => here.includes(x));
    if (!on.length) continue; // この幅で開かない場面だけの決まり (例: スマホの場面の ⑧ は PC の幅で見ない)
    if (r.type === 1 && r.scenes.some((x) => maintOff.has(x))) { log(`${w} ${rid} 飛ばした: 比べる相手がメンテ (${r.scenes.filter((x) => maintOff.has(x)).join(",")})`); continue; } // 2 場面を比べる型 ① は片方が止めていれば比べない
    if (r.type === 7 || atPrep(r, r.scenes.length)) {
      // 新しい型 (2 段目): 場面ごとに judge、全部 ○ で ○
      const per = on.map((x) => [x, judge(r, got[x]?.err && !got[x]?.m?.[rid] ? { err: got[x].err } : got[x]?.m?.[rid])]);
      ok = per.every(([, j]) => j.ok);
      val = per.map(([x, j]) => `${x} ${j.val}`).join(" / ");
    } else if (r.type === 1) {
      const [a, b] = r.scenes.map((x) => got[x]);
      if (!a || !b || a.err || b.err) { ok = false; val = `測れない (${a?.err ?? ""} ${b?.err ?? ""})`; }
      else {
        // 印ごと (data-tree-run など) に、上の枠の左端からの x と幅の差の最大。片方にしか無い印は ∞
        const worst = (p) => { const A = a[p] ?? {}, B = b[p] ?? {}; let m = 0, who = ""; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const d = A[k] && B[k] ? Math.max(Math.abs(A[k].x - B[k].x), Math.abs(A[k].w - B[k].w)) : Infinity; if (d > m) { m = d; who = k; } } return { m: Math.round(m * 10) / 10, who }; };
        const d = ["pre", "mid", "post"].map(worst); ok = d.every((x) => x.m <= r.tol);
        const show = (o) => Object.entries(o ?? {}).map(([k, v]) => `${k.replace("data-tree-", "")} ${v.x}+${v.w}`).join(" ");
        val = `差 前 ${d[0].m} (${d[0].who})・中 ${d[1].m} (${d[1].who})・後 ${d[2].m} (${d[2].who}) px / A 前 ${show(a.pre)} / B 前 ${show(b.pre)}`;
      }
    } else if (r.type === 2) {
      const g = got[r.scenes[0]];
      const S = g?.still?.[rid];
      if (!g || g.err || !S) { ok = false; val = `測れない (${g?.err ?? "still 無し"})`; }
      else { ok = S.max <= r.tol && S.n > 0; val = `最大のずれ ${S.max} px (${S.who}・ボタン ${S.n}・${S.frames} コマ)`; }
    } else if (r.type === 3) {
      const g = got[r.scenes[0]];
      if (!g || g.err) { ok = false; val = `測れない (${g?.err ?? ""})`; }
      else { ok = g.shown && g.bad <= r.tol; val = g.shown ? `5 点のうち一番上でない ${g.bad} 点 (${(g.on ?? []).join(",")})` : "吹き出しが出ない"; }
    } else if (r.type === 11) {
      // 場面ごとの数。開けなかった場面は × (測れない)。数は回す前に数えたので、木の場面の回しの失敗は関わらない
      const per = on.map((x) => [x, got[x]?.count?.[rid]]);
      ok = per.every(([, n]) => typeof n === "number" && n <= r.tol);
      val = per.map(([x, n]) => `${x} ${typeof n === "number" ? n : `測れない (${got[x]?.err ?? ""})`}`).join("・") + " 個";
    } else { ok = false; val = `台本に型 ${r.type} の測り方が無い`; }
    res.push({ w, rid, ok, val });
    log(`${w} ${rid} ${ok ? "○" : "×"} ${val}`);
  }
}

// --- 形の控え ---
if (args.includes("--shape-write")) {
  if (units) log("形の控え: 書かない (--units は一部の場面だけなので、全部を 1 本で回す時に書く)");
  else if (markWhy("hooks")) log(`形の控え: 書かない (G-48 の印が使えない = オーナーの OK の後にブラックが引用を入れて置く G-38b: ${markWhy("hooks")})`);
  else { writeFileSync(SHAPE, `${JSON.stringify(shape, null, 1)}\n`); log("形の控え: 書き直した"); }
} else if (existsSync(SHAPE)) {
  const base = JSON.parse(readFileSync(SHAPE, "utf8"));
  for (const [k, r] of Object.entries(shape)) {
    const b = base[k]; if (!b || !r) continue;
    const d = Math.max(Math.abs(r.x - b.x), Math.abs(r.y - b.y), Math.abs(r.w - b.w), Math.abs(r.h - b.h));
    const ok = d <= 2; res.push({ w: k, rid: "shape", ok, val: `控えから ${d} px` }); log(`${k} 形の控え ${ok ? "○" : "×"} 控えから ${d} px`);
  }
} else log("形の控え: まだ無い (--shape-write は G-48 の印の下)");

const bad = res.filter((x) => !x.ok).length;
writeFileSync(resolve(ROOT, opt("--out") ?? "progress/.visual-guard-out.json"), JSON.stringify({ origin: ORIGIN, at: new Date().toISOString(), res, shape, took, jsErrors: c.errors.slice(0, 20) }, null, 1));
log(`済み: × ${bad} / 決まり ${res.length} (JS エラー ${c.errors.length})`);
c.close();
process.exit(bad ? 1 : 0);
