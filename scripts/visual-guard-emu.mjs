/**
 * visual-guard-emu.mjs — 見た目の見張り (scripts/visual-guard.mjs、U-87) のエミュの下ごしらえ (12-04 2 段目、デザイン部長。式はエミュ部長の試し vg-emu-probe.mjs から)。
 * 押すのは本物のマウス (Input.dispatchMouseEvent) で見える物の真ん中 (合成の click ではカードも「MOD 一覧」も効かなかった、エミュ部長)。棚の鍵は短い名前 (錬金 = alchemy)。
 *   emuUse      … クラフト台で金の指輪に錬金を打つ。打つ間 (持つ → カードを押す → 落ち着く) の型 ② (x と y) をここで測る。カードの字が変わらなければ「打てていない」
 *   emuModList  … emuUse の後に「MOD 一覧」で窓を開く
 *   emuPhoneHold… (スマホの幅で) クラフト台で暗黙を ▼ で一番下まで下げ、錬金を持ち、下の帯が出るまで
 *   emuPhonePin … emuPhoneHold の後、棚の 200px 上まで下へ送る (上に止まるカード)
 * 返り = { why: 止まりの訳 | null, still: { [rid]: { max, who, n, frames } } }
 */
const VIS = `const vis = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };`;
const seen = (sel) => `(() => { ${VIS} return [...document.querySelectorAll(${JSON.stringify(sel)})].some(vis); })()`;
const cardText = `([...document.querySelectorAll("[data-stage-card]")].find((e) => e.offsetParent)?.innerText ?? "").replace(/\\s+/g, " ").slice(0, 60)`;
/** 型 ② (打つ前後): rAF ごとに印の x・y (頁の上からの y) を測る */
const startStill = (sels) => `(() => { ${VIS} const els = ${JSON.stringify(sels)}.map((s) => ({ s, e: [...document.querySelectorAll(s)].find(vis) })).filter((o) => o.e).map((o) => { const r = o.e.getBoundingClientRect(); return { ...o, x: r.left, y: r.top + scrollY }; });
  const S = window.__vgS = { max: 0, who: "", frames: 0, n: els.length }; window.__vgStop = false;
  const tick = () => { if (window.__vgStop) return; S.frames++; for (const o of els) { if (!o.e.isConnected) continue; const r = o.e.getBoundingClientRect(); const d = Math.max(Math.abs(r.left - o.x), Math.abs(r.top + scrollY - o.y)); if (d > S.max) { S.max = Math.round(d * 10) / 10; S.who = o.s; } } requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return els.length; })()`;

export const EMU_PREPS = ["emuUse", "emuModList", "emuPhoneHold", "emuPhonePin"];
/** シミュの窓 (12-04 シミュ部長の紙 vg-scenes-sim.md): 見本の木を開いて最終チェックを通した後、本物のマウスで押して窓が見えるまで。100 人回しはしない */
export const SIM_WIN_PREPS = { simHand: ["[data-tree-hand]", "[data-rec=tree-hand]"], simGoalMods: ["[data-tree-flow-step='2']", "[data-rec=tree-goal]"], simTier: ["[data-tree-goal-tier]", "[data-tree-tier-bulk]"] };

/** 本物のマウスで、見える物の真ん中を押す (画面の中へ送ってから) */
const makePress = (c, sleep) => async (sel) => {
  const r = await c.ev(`(() => { ${VIS} const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(vis); if (!e) return null; e.scrollIntoView({ block: "center", inline: "nearest" }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
  if (!r) return false;
  await sleep(150);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await c.send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 });
  return true;
};

/** h = { c, sleep, settle, prepSim }。返り = 止まりの訳 | null */
export async function prepSimWin(s, h) {
  const why = await h.prepSim();
  if (why) return why;
  const [btn, win] = SIM_WIN_PREPS[s.prep];
  if (!(await makePress(h.c, h.sleep)(btn))) return `${btn} が無い`;
  // 待ち 45 秒: 本番の作りでは見本の木の写しが前の組み方の版の物 (木の仕組みを変えた版) だと古いレシピ (recipe C5・C7) になり、
  // 窓を開く前に今の決まりで組み直してから開く (12-04 v0.1.871 の Q、1 回目の押しから約 16 秒。開発版は写しを使わないので速い)
  if (!(await h.c.until(seen(win), 45000))) return `${win} が出ない`;
  await h.settle();
  return null;
}

/** h = { c, sleep, settle, toCraft }。stillRules = この場面の型 ② の決まり [[rid, r], …] (r.sel は , で分けた印) */
export async function prepEmu2(s, stillRules, h) {
  const { c, sleep, settle, toCraft } = h;
  const press = makePress(c, sleep);
  const hold = async (key) => (await c.until(seen(`[data-shelf-root] [data-key=${key}]`), 15000)) && press(`[data-shelf-root] [data-key=${key}]`);
  const why0 = await toCraft();
  if (why0) return { why: why0 };
  const still = {};
  if (s.prep === "emuUse" || s.prep === "emuModList") {
    const sels = [...new Set(stillRules.flatMap(([, r]) => r.sel.split(",").map((x) => x.trim())))];
    if (sels.length) await c.ev(startStill(sels));
    if (!(await hold("alchemy"))) return { why: "錬金が棚に無い" };
    await settle(3000);
    const t1 = await c.ev(cardText);
    await press("[data-stage-card]");
    await settle();
    const t2 = await c.ev(cardText);
    if (sels.length) { await c.ev(`window.__vgStop = true`); const S = await c.ev(`window.__vgS`); for (const [rid] of stillRules) still[rid] = S; }
    if (t1 === t2) return { why: `打てていない (カードの字が変わらない「${t1.slice(0, 30)}」)`, still };
    if (s.prep === "emuModList") {
      await c.ev(`scrollTo(0, 0)`);
      await press("[data-rec=mod-list-open]");
      if (!(await c.until(seen("[role=dialog][data-rec=mod-list] [data-mod-list]"), 15000))) return { why: "MOD 一覧の窓が開かない", still };
      await settle();
    }
    return { why: null, still };
  }
  // スマホ: 暗黙を ▼ で一番下まで下げてから (cardFit を運に任せない: 字の長さが毎回同じ。12-04 ブラック 263、× が出たのは 6〜8% の時)、
  // 錬金を持って下の帯が出るまで (Pin はその後に棚の 200px 上まで下へ送る)
  // 押した直後は ▼ が一瞬見えない事がある → 見えない時は待ち直す。押せる ▼ が残らなくなったら済み
  const downLeft = `(() => { ${VIS} return [...document.querySelectorAll("[data-stage-card] button")].some((b) => b.textContent.trim() === "▼" && !b.disabled && vis(b)); })()`;
  for (let i = 0; i < 20 && (await c.ev(downLeft)); i++) {
    const r = await c.ev(`(() => { ${VIS} const e = [...document.querySelectorAll("[data-stage-card] button")].find((b) => b.textContent.trim() === "▼" && !b.disabled && vis(b)); if (!e) return null; e.scrollIntoView({ block: "center" }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
    if (r) for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await c.send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 });
    await sleep(500);
  }
  if (await c.ev(downLeft)) return { why: `暗黙の ▼ が一番下まで下がらない (${await c.ev(`(() => { ${VIS} return [...document.querySelectorAll("[data-stage-card] button")].filter((b) => b.textContent.trim() === "▼").map((b) => { const q = b.getBoundingClientRect(); return (b.disabled ? "止" : "可") + (vis(b) ? "見" : "隠") + Math.round(q.top) + (document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) === b ? "当" : "外") + " " + (b.parentElement?.parentElement?.textContent ?? "").trim().slice(0, 24); }).join(" / "); })()`)})` };
  await c.ev(`scrollTo(0, 0)`);
  if (!(await hold("alchemy"))) return { why: "錬金が棚に無い" };
  await settle(3000);
  if (!(await c.until(seen("[data-bottom-bar]"), 10000))) return { why: "下の帯が出ない" };
  if (s.prep === "emuPhonePin") {
    await c.ev(`(() => { const e = document.querySelector("[data-shelf-root]"); scrollTo(0, e.getBoundingClientRect().top + scrollY - 200); return true; })()`);
    await settle(3000);
  }
  return { why: null, still };
}
