/**
 * 行の札の前後の比べ (シミュ部長 sim-rulesmachine 段 1、12-03 夜。札を表 1 枚に寄せる片付けで見た目が変わらないことを見る)。
 * 手元の木 (progress/ の要望の json の treeDraft.code と、txt・md の #recipe=) を全部開き、全部の箱のカード (木の箱・スマホの道) の行の札を書き出す。
 * 回し方: ROWTAGS_OUT=<出す json> pnpm -s exec vitest run -c scripts/_tree-rowtags-probe.config.ts
 *   ROWTAGS_SRC=<木を探す所 (; で)> 既定は progress/・開発版の短い URL の預かり (~/.exiledesk/dev-short)・共有の紙。出す json は { 木: { "箱 id|pc / route": { modId: 札 } } }
 *   ROWTAGS_HITS=1 で表の行の種類 × 場面の通った数も出す (tree-row-verdict の countRowHits)
 */
import { readFileSync, readdirSync, statSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { boxCardOf } from "../src/views/simulator/tree/box-card";
import { heldTags, type HeldKeep } from "../src/views/simulator/tree/tree-gone-tags";
import * as verdict from "../src/services/simulator/tree/tree-row-verdict";
import * as names from "../src/views/simulator/tree/tree-names";
import { useTree } from "../src/views/simulator/tree/use-tree";
import { DONE_OUTS, doneOfferedBy, doneShownOf, parentCantOf } from "../src/services/simulator/tree/tree-done-rule";
import { foreseenAt, holdsAt } from "../src/services/simulator/tree/tree-foresee";
import { headBands } from "../src/services/simulator/tree/tree-band";
import type { TreeBox, TreeDoc } from "../src/services/simulator/tree/tree-model";

/**
 * (段 3) 箱の見せ方の書き出し (ROWTAGS_BOXLOOK=1): 題・枠の色・手の窓の名前・外れの側か・完成にできるか。
 * 表 (tree-box-table) の後は tree-names の boxHeadOf・tree-box-kind の boxRgbOf・表の OUT_MISS を使い、無い前の版は TreeBox.vue の式をそのまま写す
 */
function boxLook(doc: TreeDoc, b: TreeBox): Record<string, string> {
  const n = names as unknown as Record<string, unknown> & typeof names;
  const ph = b.parent ? doc.boxes[b.parent]?.hand : null;
  const bands = headBands(doc, b.id).length > 1, st = { done: doneShownOf(b, parentCantOf(data, doc, b.id)), foresee: holdsAt(doc, b.id) || foreseenAt(doc, b.id) };
  // 表 (tree-box-table) の後は boxHeadOf・boxRgbOf、前の版は TreeBox.vue の式をそのまま写す
  const boxHeadOf = n.boxHeadOf as ((b: TreeBox, bands: boolean, s: (a: NonNullable<TreeBox["aim"]>) => string, d?: TreeDoc) => string) | undefined;
  const kind = names.halfHitBox(b, doc) ? names.OUT_LOOK.junk : names.OUT_LOOK[b.out];
  const head = boxHeadOf ? boxHeadOf(b, bands, useTree().aimShort, doc) : b.seen ? "外れ (打たない)" : bands ? "MOD レベルごとの設定" : names.headOf(b, useTree().aimShort, doc);
  const rgb = kindMod ? kindMod.boxRgbOf(doc, b, st) : b.done === "fail" ? "224,112,122" : st.done ? "242,210,122" : st.foresee ? "190,160,255" : kind.c;
  return {
    head, rgb, outName: names.outNameOf(ph, b.out, b.aim), outs: names.outsName(b),
    miss: String(outMiss ? outMiss[b.out] : ["junk", "lost", "junkGone", "any"].includes(b.out)), done: String(DONE_OUTS.has(b.out)),
    ...(kindMod ? { kind: kindMod.boxKindOf(doc, b, bands) } : {}),
  };
}
/** 表の後の版だけある (前の版は無い) */
let outMiss: Record<string, boolean> | null = null;
let kindMod: { boxRgbOf: (d: TreeDoc, b: TreeBox, st: { done: boolean; foresee: boolean }) => string; boxKindOf: (d: TreeDoc, b: TreeBox, bands: boolean) => string } | null = null;

const data = loadPatch();
const ROOT = "C:/Users/kyohei/ExileDesk";
const OUT = process.env.ROWTAGS_OUT ?? `${ROOT}/progress/.rowtags-out.json`;
const LOG = process.env.ROWTAGS_LOG ?? `${ROOT}/progress/sim-rulesmachine-run.log`;
const log = (s: string): void => appendFileSync(LOG, `${new Date().toISOString().slice(11, 19)} rowtags ${s}\n`);

/** 木の code を集める (同じ code は 1 本) */
function codes(): Map<string, string> {
  const out = new Map<string, string>();
  const srcs = (process.env.ROWTAGS_SRC ?? `${ROOT}/progress;${homedir().split("\\").join("/")}/.exiledesk/dev-short;C:/Users/kyohei/AppData/Roaming/Claude/side-session-notes`).split(";");
  const walk = (p: string, depth: number): void => {
    let st; try { st = statSync(p); } catch { return; }
    if (st.isDirectory()) { if (depth > 3 || /node_modules|old-worktrees|\.git/.test(p)) return; for (const f of readdirSync(p)) walk(join(p, f), depth + 1); return; }
    if (!/\.(json|txt|md)$/.test(p) || st.size > 3_000_000) return;
    const t = readFileSync(p, "utf8");
    for (const m of t.matchAll(/"code"\s*:\s*"([A-Za-z0-9_-]{40,})"/g)) if (!out.has(m[1]!)) out.set(m[1]!, p);
    for (const m of t.matchAll(/#recipe=([A-Za-z0-9_-]{40,})/g)) if (!out.has(m[1]!)) out.set(m[1]!, p);
    // 開発版の短い URL の預かり (scripts/vite-recipe-short.mjs) は中身がそのまま code
    if (/dev-short/.test(p) && /^[A-Za-z0-9_-]{40,}$/.test(t.trim()) && !out.has(t.trim())) out.set(t.trim(), p);
  };
  for (const s of srcs) walk(s, 0);
  return out;
}

it("行の札の書き出し", async () => {
  try { kindMod = (await import("../src/services/simulator/tree/tree-box-kind")) as unknown as typeof kindMod; } catch { kindMod = null; }
  try { outMiss = ((await import("../src/services/simulator/tree/tree-box-table")) as unknown as { OUT_MISS: Record<string, boolean> }).OUT_MISS; } catch { outMiss = null; }
  const all = codes();
  log(`木の候補 ${all.size}`);
  const res: Record<string, Record<string, Record<string, string>>> = {};
  let ok = 0, bad = 0, boxes = 0;
  const hits = process.env.ROWTAGS_HITS && typeof (verdict as { countRowHits?: unknown }).countRowHits === "function" ? (verdict as unknown as { countRowHits: (on: boolean) => Map<string, number> }).countRowHits(true) : null;
  for (const [code, from] of all) {
    let doc;
    try {
      const p = (await unpackJson(code)) as { t?: unknown };
      if (!p?.t) { bad++; continue; }
      doc = openTree(data, migrateTreeDoc(p.t)!.doc, { copies: "none" });
    } catch { bad++; continue; }
    const key = `${from.replace(ROOT + "/", "").replace(/\\/g, "/")}#${code.slice(0, 10)}`;
    const t: Record<string, Record<string, string>> = {};
    if (process.env.ROWTAGS_BOXLOOK) useTree().doc.value = doc;
    for (const id of Object.keys(doc.boxes).sort()) {
      // 箱の段の深さと完成形の狙い (ROWTAGS_META=1、1 本の木を調べる時)
      if (process.env.ROWTAGS_META) { let dep = 0, p = doc.boxes[id]?.parent; while (p) { dep++; p = doc.boxes[p]?.parent; } t[`${id}|meta`] = { depth: String(dep), out: doc.boxes[id]!.out, aims: (doc.memoAims ?? []).map((g) => `${g.modId}:${g.tier}`).join(","), boxAim: doc.boxes[id]!.aim?.modId ?? "", hand: doc.boxes[id]!.hand?.currency ?? "", parentHand: doc.boxes[id]!.parent ? (doc.boxes[doc.boxes[id]!.parent!]?.hand?.currency ?? "") + "+" + (doc.boxes[doc.boxes[id]!.parent!]?.hand?.omens ?? []).join("+") : "" }; }
      // (段 4) 箱の行き先の書き出し (ROWTAGS_SHAPE=1): 結果の種類・下の箱の種類・戻り先・自動の印・種類だけで完成にできるか
      if (process.env.ROWTAGS_SHAPE) { const b = doc.boxes[id]!; t[`${id}|shape`] = { out: b.out, outs: b.outs.map((o) => doc.boxes[o]?.out ?? "?").join(","), back: b.back ?? "", auto: String(!!b.autoBack), done: String(doneOfferedBy(doc, id, () => false)) }; }
      if (process.env.ROWTAGS_BOXLOOK) { try { t[`${id}|look`] = boxLook(doc, doc.boxes[id]!); } catch (e) { t[`${id}|look`] = { error: String(e).slice(0, 120) }; } }
      for (const route of [false, true]) {
        let c;
        try { c = boxCardOf(data, doc, id, { routeNames: route }); } catch (e) { t[`${id}|${route ? "route" : "pc"}`] = { error: String(e).slice(0, 120) }; continue; }
        if (!c) continue;
        const dump = (m: Map<string, unknown>): Record<string, string> => { const rows: Record<string, string> = {}; for (const [k, v] of [...m].sort((a, b) => a[0].localeCompare(b[0]))) rows[k] = JSON.stringify(v); return rows; };
        t[`${id}|${route ? "route" : "pc"}`] = dump(c.tags);
        if (route) continue;
        // 手の窓の場面 (tree-gone-tags の heldTags): 全部 ☑・半分 ☑ (並びの偶数番目)・窓の出ない手・光のお告げ
        const mods = [...c.item.prefixes, ...c.item.suffixes], half = new Set(mods.filter((_, i) => i % 2 === 0));
        const ks: Record<string, HeldKeep> = {
          heldAll: { ask: true, n: 2, kept: () => true, cand: () => true },
          heldHalf: { ask: true, n: 2, kept: (m) => half.has(m), cand: () => true },
          lone: { ask: false, n: 1, kept: () => true, cand: () => true },
          light: { ask: false, n: 2, light: true, kept: () => false, cand: () => true },
        };
        for (const [name, k] of Object.entries(ks)) {
          try { t[`${id}|${name}`] = dump(heldTags(data, doc, c.item, c.tags, k, id)); } catch (e) { t[`${id}|${name}`] = { error: String(e).slice(0, 120) }; }
        }
      }
      boxes++;
    }
    res[key] = t; ok++;
  }
  writeFileSync(OUT, JSON.stringify(res, null, 0));
  log(`済み 木 ${ok} 本・開けない ${bad}・箱 ${boxes} → ${OUT}`);
  if (hits) {
    const lines = [...hits].sort((a, b) => a[0].localeCompare(b[0])).map(([k, n]) => `${k} ${n}`);
    writeFileSync(OUT.replace(/\.json$/, "-hits.txt"), lines.join("\n"));
    log(`通った数 ${lines.length} マス`);
  }
}, 3_600_000);
