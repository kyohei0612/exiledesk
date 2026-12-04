#!/usr/bin/env node
/**
 * visual-guard.mjs — 見た目のずれの見張り (shared-ui U-87。12-04 デザイン部長、オーナー「どれも機械的に管理するって目的だからねＡＩ判断じゃなくて」「ア」)。
 * 場面と決まりの正は src/web/visual-scene-table.ts。○/× はここが数字で決める (AI が絵を見て通す道は作らない。絵は人が見る控えだけ)。
 *   node scripts/visual-guard.mjs [http://localhost:1445] [--owner daily] [--only A,C] [--check] [--shape-write]
 *   --check        … 表の印 (at.has) がファイルから消えていないかだけ見る (Chrome を立てない)
 *   --owner <部>   … その部の場面を含む決まりだけ回す (相手の場面も一緒に開く)
 *   --shape-write  … 形の控え (scripts/visual-guard.shape.json) を書き直す。G-48 の印 (オーナーの OK) がある時だけ
 * 窓なし Chrome は scripts/sim-watch/cdp.mjs (外の道具なし)。揺れ止め: 動きを減らす設定・?rec=1・document.fonts.ready・Date を見本の時刻へずらす・
 * デイリーの通信 (/daily.json・/daily/*) と /boot.json は data-cache/visual-guard/ と data-cache/boot/ の見本で返す。
 * 区切りごとに progress/visual-guard-run.log へ 1 行、最後に「済み: × n / 決まり m」。× が 1 つでもあれば終わりの番号 1。
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { openChrome, sleep } from "./sim-watch/cdp.mjs";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const ORIGIN = (args.find((a) => /^https?:\/\//.test(a)) ?? "http://localhost:1445").replace(/\/$/, "");
const LOG = resolve(ROOT, "progress/visual-guard-run.log");
const SNAP = resolve(ROOT, "progress/owner-snaps/visual-guard");
const SHAPE = resolve(ROOT, "scripts/visual-guard.shape.json");
const OK_MARK = resolve(homedir(), ".claude/exiledesk-hooks-ok");
const t0 = Date.now();
const log = (s) => { const line = `${new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 19)} ${s} (${Math.round((Date.now() - t0) / 1000)} 秒)`; appendFileSync(LOG, `${line}\n`); console.log(line); };

const T = await bundleEntry(resolve(ROOT, "src/web/visual-scene-table.ts"));
const { VG_SCENES, VG_RULES, VG_WIDTHS } = T;

// --- --check: 表の印がファイルに残っているか ---
const lost = Object.entries(VG_SCENES).filter(([, s]) => !existsSync(resolve(ROOT, s.at.file)) || !readFileSync(resolve(ROOT, s.at.file), "utf8").includes(s.at.has));
if (lost.length) { log(`中止: 表の印がファイルから消えた ${lost.map(([id, s]) => `${id}=${s.at.file}:${s.at.has}`).join(" ")}`); process.exit(1); }
if (args.includes("--check")) { log(`済み: 表の印 ${Object.keys(VG_SCENES).length} 場面とも残っている`); process.exit(0); }

// --- 回す決まりと場面 ---
const owner = opt("--owner");
const only = opt("--only")?.split(",") ?? null;
const rules = Object.entries(VG_RULES).filter(([, r]) => (!owner || r.scenes.some((s) => VG_SCENES[s].owner === owner)) && (!only || r.scenes.some((s) => only.includes(s))));
const scenes = [...new Set(rules.flatMap(([, r]) => r.scenes))];
if (!rules.length) { log("中止: 回す決まりが無い (--owner / --only を見直す)"); process.exit(1); }

// --- 見本 ---
const DAILY = readFileSync(resolve(ROOT, "data-cache/visual-guard/daily.json"), "utf8");
const DJ = JSON.parse(DAILY);
const bootDir = resolve(ROOT, "data-cache/boot");
const bootFile = existsSync(bootDir) ? readdirSync(bootDir).filter((f) => f.endsWith(".json")).sort().pop() : null;
const BOOT = bootFile ? readFileSync(resolve(bootDir, bootFile), "utf8") : "{}";
const NOW = DJ.now; // Date をこの時刻からの経過へずらす (お題の日・昨日が止まる)
// 見本の木 = オーナーの 12-03 のデイリーの木 (r/s0hIXAlm、100 人で 100%)。data-cache/visual-guard/r-s0hIXAlm.html = 本番の /r/s0hIXAlm を 1 回読んだ写し。
// code = 共有の中身 (#recipe= の後ろ)、text = デイリーの控えの木の文字 (daily-trees の treeTextOf と同じ形、_visual-guard-tree-entry.ts で作る)
const TREE_HTML = readFileSync(resolve(ROOT, "data-cache/visual-guard/r-s0hIXAlm.html"), "utf8");
const TREE = { code: /location\.replace\("\/?#recipe=([A-Za-z0-9_-]+)"\)/.exec(TREE_HTML)?.[1] ?? "" };
TREE.text = TREE.code ? await (await bundleEntry(resolve(ROOT, "scripts/_visual-guard-tree-entry.ts"))).treeTextOf(TREE.code) : null;
if (!TREE.text) { console.error("見本の木が読めない (data-cache/visual-guard/r-s0hIXAlm.html)"); process.exit(1); }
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
/** 型 ②: rAF ごとに x を測り始める (止めるのは __vgStop) */
const startStill = (sel) => `(() => { ${VIS} const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(vis).map((e) => ({ e, x: e.getBoundingClientRect().left, t: (e.getAttribute("aria-label") || e.textContent.trim()).slice(0, 20) }));
  window.__vgStill = { max: 0, who: "", frames: 0, n: els.length }; window.__vgStop = false;
  const tick = () => { if (window.__vgStop) return; window.__vgStill.frames++; for (const o of els) { if (!vis(o.e)) continue; const d = Math.abs(o.e.getBoundingClientRect().left - o.x); if (d > window.__vgStill.max) { window.__vgStill.max = Math.round(d * 10) / 10; window.__vgStill.who = o.t; } } requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return els.length; })()`;

// --- Chrome ---
const c = await openChrome(9372);
const fail = (m) => { log(`中止: ${m}`); c.close(); process.exit(1); };
process.on("uncaughtException", (e) => fail(String(e?.stack ?? e).slice(0, 300).replace(/\n/g, " ")));
c.on("Fetch.requestPaused", (p) => {
  const u = p.request.url;
  // 差し替えるのはデイリーの口 (開発 = :8797、本番の作り = exiledesk-live) と /boot.json だけ。画面の部品の道 (/src/views/daily/…) は触らない
  const api = /:8797\/|exiledesk-live\./.test(u);
  // 挑戦の始め (/daily/start) は見本の木入りの挑戦、名前の確かめ (/daily/nick) は同じ名前を返す。ほかの口 (送る物) は 404 = どこにも書かない
  const body = !api ? (/\/boot\.json(\?|$)/.test(u) ? BOOT : null) : /\/daily\.json/.test(u) ? DAILY : /\/daily\/start/.test(u) ? TRY : /\/daily\/nick/.test(u) ? JSON.stringify(NICK) : null;
  if (body !== null) return c.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: "*" }], body: b64(body) });
  if (api) return c.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 404, responseHeaders: [{ name: "access-control-allow-origin", value: "*" }], body: "" });
  return c.send("Fetch.continueRequest", { requestId: p.requestId });
});
await c.send("Fetch.enable", { patterns: [{ urlPattern: "*:8797/*" }, { urlPattern: "*exiledesk-live.*" }, { urlPattern: "*/boot.json*" }] });
await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { const R = Date, real = R.now.bind(R), off = ${NOW} - real();
  function D(...a) { if (!new.target) return R(real() + off); return a.length ? new R(...a) : new R(real() + off); }
  D.prototype = R.prototype; D.now = () => real() + off; D.parse = R.parse; D.UTC = R.UTC; window.Date = D;
  // デイリーの名前 (挑戦の始めに要る)。見張りの窓は毎回新しい profile なので、無い時だけ入れる
  try { if (!localStorage.getItem("exiledesk.daily.v4")) localStorage.setItem("exiledesk.daily.v4", JSON.stringify({ nick: ${JSON.stringify(NICK)}, tries: {}, box: [] })); } catch {} })();` });

const settle = async (max = 10000) => { const s = Date.now(); while (Date.now() - s < max) { if ((await c.ev(QUIET).catch(() => 0)) >= 300) return true; await sleep(80); } return false; };
const open = async (scene) => {
  const [path, hash] = scene.url.replace("{today}", TODAY).replace("{tree}", TREE.code).split("#");
  const url = `${ORIGIN}${path}${path.includes("?") ? "&" : "?"}rec=1${hash ? `#${hash}` : ""}`;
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
const prepSim = async (hint = false) => {
  if (!(await c.until(`!!document.querySelector("[data-tree-head]") && !!document.querySelector("[data-tree-run]")`, 30000))) return "シミュの木が開かない";
  await settle();
  if (hint) return null;
  return (await passCheck()) ? null : "100 人回すが押せない";
};
/** 下ごしらえ: デイリーは挑戦の始め (/daily/start) に見本の木が返るので、木が開くのを待ち、最終チェックを通す */
const prepDaily = async () => {
  if (!(await c.until(`!!document.querySelector("[data-daily-play] [data-tree-head]") && !!document.querySelector("[data-daily-play] [data-tree-run]")`, 30000))) return "デイリーの木が開かない";
  await settle();
  return (await passCheck()) ? null : "100 人回すが押せない";
};
/** 100 人回しの前・中・後の上の枠の高さ (と ② の測り)。still = ② の選び方 */
const runPhases = async (still) => {
  const h = { pre: await c.ev(posOf(VG_RULES.barSame.sel)) };
  if (still) await c.ev(startStill(still));
  if (!(await c.ev(`(() => { ${VIS} const b = [...document.querySelectorAll("[data-tree-run]")].find((x) => vis(x) && !x.disabled); if (!b) return false; b.click(); return true; })()`))) return { ...h, err: "100 人回すを押せない" };
  if (!(await c.until(RUNNING, 15000))) return { ...h, err: "回し始めない" };
  await sleep(400);
  h.mid = await c.ev(posOf(VG_RULES.barSame.sel));
  if (!(await c.until(`!(${RUNNING})`, 180000))) return { ...h, err: "回し終わらない" };
  await settle();
  h.post = await c.ev(posOf(VG_RULES.barSame.sel));
  if (still) { await c.ev(`window.__vgStop = true`); h.still = await c.ev(`window.__vgStill`); }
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
log(`始め: ${ORIGIN}・決まり ${rules.map(([id]) => id).join(",")}・場面 ${scenes.join(",")}・幅 ${VG_WIDTHS.map(([w]) => w).join("/")}`);
const res = []; const shape = {};
for (const [w, h] of VG_WIDTHS) {
  await c.size(w, h, false);
  const got = {};
  for (const id of scenes) {
    const s = VG_SCENES[id];
    await open(s);
    const why = s.prep === "dailyTree" ? await prepDaily() : await prepSim(s.prep === "simTreeHint");
    if (why) { got[id] = { err: why }; log(`${w} ${id} 止まり: ${why} / ${String(await c.ev(WHY).catch(() => "")).slice(0, 400)}`); await c.shot(`${SNAP}/${id}-${w}-stop.png`); continue; }
    await c.shot(`${SNAP}/${id}-${w}-pre.png`);
    if (s.prep === "simTreeHint") got[id] = await hoverTop("[data-tree-head] [data-site-note]", VG_RULES.hintTop.sel);
    else got[id] = await runPhases(id === "B" ? VG_RULES.runStill.sel : null);
    await c.shot(`${SNAP}/${id}-${w}-post.png`);
    shape[`${id}-${w}`] = await c.ev(rectOf("[data-tree-head]"));
    log(`${w} ${id} 測った: ${JSON.stringify(got[id]).slice(0, 220)}`);
  }
  for (const [rid, r] of rules) {
    let ok, val;
    if (r.type === 1) {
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
      if (!g || g.err || !g.still) { ok = false; val = `測れない (${g?.err ?? "still 無し"})`; }
      else { ok = g.still.max <= r.tol; val = `最大のずれ ${g.still.max} px (${g.still.who}・ボタン ${g.still.n}・${g.still.frames} コマ)`; }
    } else if (r.type === 3) {
      const g = got[r.scenes[0]];
      if (!g || g.err) { ok = false; val = `測れない (${g?.err ?? ""})`; }
      else { ok = g.shown && g.bad <= r.tol; val = g.shown ? `5 点のうち一番上でない ${g.bad} 点 (${(g.on ?? []).join(",")})` : "吹き出しが出ない"; }
    }
    res.push({ w, rid, ok, val });
    log(`${w} ${rid} ${ok ? "○" : "×"} ${val}`);
  }
}

// --- 形の控え ---
if (args.includes("--shape-write")) {
  if (!existsSync(OK_MARK)) log("形の控え: 書かない (G-48 の印が無い = オーナーの OK の後にブラックが置く)");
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
writeFileSync(resolve(ROOT, "progress/.visual-guard-out.json"), JSON.stringify({ origin: ORIGIN, at: new Date().toISOString(), res, shape, jsErrors: c.errors.slice(0, 20) }, null, 1));
log(`済み: × ${bad} / 決まり ${res.length} (JS エラー ${c.errors.length})`);
c.close();
process.exit(bad ? 1 : 0);
