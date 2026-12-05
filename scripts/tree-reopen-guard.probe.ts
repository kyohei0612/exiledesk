/**
 * tree-reopen-guard.probe.ts — 出しの見張り「保存→開き直し」(R-06c、11-30 オーナー「1.2 やろうか」) の中身。自動テストではない (tests/ に入れない)。
 * 呼ぶのは scripts/tree-reopen-guard.mjs だけ (vitest は TS とデータを読む道具として使う)。
 * 木ごとに: 保存の打ち方を画面と同じ道 (use-tree の edit = 手を 1 つ置く → いずれかの元素をそろえる → 整理 tidyJunk) で 1 手ずつ置いて「手を置いた直後の木」L を作り、
 * L を保存の 4 つの道で開き直した木と比べる:
 *   ① レシピ (recipeOf の写しつき → fromBuilt) ② 組み直し (写し無しの打ち方 → openTree)
 *   ③ 共有 URL (packJson → unpackJson → migrateTreeDoc → openTree) ④ デイリーの提出 (builtZ → fromDailyPast) と控え (提出の打ち方 → openTree)。開くのは木を開く口 tree-open-core の openTree (copies "none")
 * 比べる物: 未設定の箱の数 (unsetBoxes)・箱 (道の札ごとの結果・手・行き先 ↩・完成 / 失敗)・箱の題と数 (frameTree の配置)・30 人回しの数 (完成・止まり・失敗)。
 * 結果は RG_OUT の JSON へ。止めるかどうかは呼ぶ側が決める
 */
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { packJson, unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { savedPickOf } from "../src/views/simulator/tree/tree-rebuild";
import { openTree, prepTreeData } from "../src/views/simulator/tree/tree-open-core";
import { autoDone, clearAutoDone } from "../src/views/simulator/tree/tree-hand-done";
import { frameTree, recipeOf } from "../src/services/simulator/tree/tree-frame";
import { runTree } from "../src/services/simulator/tree/tree-run";
import { builtOf, fromBuilt, fromDailyPast } from "../src/services/simulator/tree/tree-built";
import { applyPick, kindOf, onlyOf, tidyJunk } from "../src/views/simulator/tree/tree-hand-plan";
import { unsetBoxes } from "../src/services/simulator/tree/tree-unset";
import { clearHand, migrateStart, setBack, TREE_SCHEMA_N, type TreeDoc } from "../src/services/simulator/tree/tree-model";
import { setDone } from "../src/services/simulator/tree/tree-done-rule";
import { pathKeysOf, premiseOf, toRecipeV1 } from "../src/services/simulator/tree/tree-recipe-v1";
import { readEleAny, tidyEleAny } from "../src/services/simulator/tree/tree-ele-any";
import { fromEleSlots } from "../src/services/simulator/tree/tree-ele-slot";
import type { PatchData } from "../src/services/craft-stage/engine";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
// 手を置く道が読む画面の小物 (use-tree-cost の allowCost) が Node に無い requestAnimationFrame を呼ぶので仮に置く
(globalThis as { requestAnimationFrame?: (f: () => void) => unknown }).requestAnimationFrame ??= (f) => setTimeout(f, 0);

/** 置き場のファイル 1 つから保存の形 (要望の控え code・#recipe= の URL・デイリーの { recipe }・要望の JSON の context.treeDraft.code) */
async function savedOf(path: string): Promise<TreeDoc | null> {
  const t = readFileSync(path, "utf8").trim();
  let code: string | null = null;
  if (t.startsWith("{")) {
    const j = JSON.parse(t) as { recipe?: unknown; context?: { treeDraft?: { code?: unknown } } };
    if (typeof j.recipe === "string") return migrateTreeDoc(JSON.parse(j.recipe))?.doc ?? null;
    if (typeof j.context?.treeDraft?.code === "string") code = j.context.treeDraft.code;
  } else code = /#recipe=([A-Za-z0-9_-]+)/.exec(t)?.[1] ?? t;
  if (!code) return null;
  return migrateTreeDoc(((await unpackJson(code)) as { t: unknown }).t)?.doc ?? null;
}

/** 画面の 1 手 (use-tree の edit と同じ順: いずれかの元素の印 → 変える → 印をそろえる → 整理) */
function edit(data: PatchData, L: TreeDoc, fn: (d: TreeDoc) => void): TreeDoc {
  const d = clone(L);
  tidyEleAny(data, d); clearAutoDone(d); fn(d); tidyEleAny(data, d);
  if (d.boxes.start) { tidyJunk(d, true, data); autoDone(data, d); } // 人の完成の後の自動の完成も画面の edit と同じ (S-54 ③)
  return d;
}

/** 保存の打ち方を画面と同じ道で 1 手ずつ置いた木 (手を置いた直後の木)。札が今の木に出た決めだけ置く (置けた数 / 全部を返す) */
function liveOf(data: PatchData, saved: TreeDoc): { doc: TreeDoc; applied: number; total: number } {
  const rec = toRecipeV1(readEleAny(data, fromEleSlots(saved)));
  let L = premiseOf(rec, `exiledesk-tree/${TREE_SCHEMA_N}`);
  migrateStart(L);
  const picks = new Map((rec.picks ?? []).map((p) => [p.at, p])), used = new Set<string>(), backs: Array<[string, string]> = [];
  for (let n = 0; n < 4000; n++) {
    const keys = pathKeysOf(L);
    const next = [...keys].find(([, k]) => !used.has(k) && picks.has(k));
    if (!next) break;
    const [id, at] = next, p = picks.get(at)!;
    used.add(at);
    L = edit(data, L, (d) => {
      const b = d.boxes[id];
      if (!b) return;
      if (b.autoAnnul && (p.hand || p.done || p.back || p.noAutoBack)) clearHand(d, id);
      if (p.ownBack) b.ownBack = true;
      // 保存の手は画面が開く時と同じく今の決まりで読んでから置く (前の版の ☑ なしの骨は未発現 = oldVeil、S-32。読まずに置くと 12-02 の 2 択で開き直しとずれた)
      if (p.hand && !d.boxes[id]!.hand) { const pre = p.pre ?? null, { hand: h, aims } = savedPickOf(data, d, p.hand, p.aims ?? []); applyPick(d, id, h, kindOf(h), aims, pre, onlyOf(data, d, id, h, pre, aims)); }
      const c = d.boxes[id];
      if (!c) return;
      if ((p.done || p.noAutoBack) && c.autoBack) { c.back = null; delete c.autoBack; delete c.merged; delete c.handBack; }
      if (p.done && !c.hand && !c.back) setDone(d, id, p.done);
      if (p.note) c.note = p.note;
      if (p.unwanted) c.unwanted = [...p.unwanted];
      if (p.noAutoBack) c.noAutoBack = true;
    });
    if (p.back) backs.push([at, p.back]);
  }
  // 人が選んだ ↩ は手を置き終えた木で (行き先の札が木に出てから選ぶのと同じ)
  for (const [at, back] of backs) {
    const keys = new Map([...pathKeysOf(L)].map(([id, k]) => [k, id])), id = keys.get(at), to = back === "match" || back === "restart" ? back : keys.get(back);
    if (!id || !to || to === id || L.boxes[id]?.hand) continue;
    L = edit(data, L, (d) => setBack(d, id, to));
  }
  return { doc: L, applied: used.size, total: picks.size };
}

/** 比べる形: 道の札ごとの箱 (結果・手・行き先・完成 / 失敗) と題と数 (配置) */
function shapeOf(data: PatchData, d: TreeDoc): Map<string, string> {
  const keys = pathKeysOf(d), fr = frameTree(data, d).frames, m = new Map<string, string>();
  for (const [id, k] of keys) {
    const b = d.boxes[id]!, f = fr.get(id);
    // 自動の ↩ は行き先の品 (配置の key) で見る: 同じ品の箱が 2 つある時、どちらを指すかは置いた順で入れ替わる (行き先の品も回した数も同じ)。人が選んだ ↩ は札で見る。
    // ルーンを刺す手の箱でない行き先は刺さったルーンを見ない (合流の比べと同じ、S-60g3。ルーン付きの人がルーン無しの同じ品の箱へ戻るのは決まりどおり)
    const toKey = (to: string): string => { const k = fr.get(to)?.key ?? keys.get(to) ?? "?"; return d.boxes[to]?.hand?.currency.startsWith("rune:") ? k : k.replace(/~r([^~#]*)\.(\d+)(?=~|#|$)/, "~r.$2"); };
    const back = b.back === "match" || b.back === "restart" ? b.back : !b.back ? null : b.autoBack ? `自動→${toKey(b.back)}` : (keys.get(b.back) ?? "?");
    const hand = b.hand ? (({ touched: _t, ...h }) => h)(b.hand as typeof b.hand & { touched?: unknown }) : null;
    m.set(k, JSON.stringify([b.out, b.aim, b.junkKey ?? null, hand, back, b.done ?? null, !!b.split, f ? [f.key, f.p, f.note, [...f.aimed].sort()] : null]));
  }
  return m;
}
const runOf = (data: PatchData, d: TreeDoc): string => { const r = runTree(data, d, { n: 30, seed: 1, price: () => 1, startCost: 0 }); return `完成 ${r.finished}・打ち止め ${r.capped}・止まり ${r.stuck}・失敗 ${r.failed}`; };

/** L と開き直した木 o の違い (無ければ空) */
function diffOf(data: PatchData, L: TreeDoc, sL: Map<string, string>, runL: string, o: TreeDoc | null): string[] {
  if (!o) return ["開けない"];
  const out: string[] = [], uL = unsetBoxes(L).length, uO = unsetBoxes(o).length;
  if (uO > uL) out.push(`未設定 ${uL} → ${uO}`);
  const nL = Object.keys(L.boxes).length, nO = Object.keys(o.boxes).length;
  if (nL !== nO) out.push(`箱 ${nL} → ${nO}`);
  const sO = shapeOf(data, o), bad = [...new Set([...sL.keys(), ...sO.keys()])].filter((k) => sL.get(k) !== sO.get(k));
  if (bad.length && process.env.RG_DUMP) appendFileSync(process.env.RG_DUMP, JSON.stringify(bad.map((k) => ({ k, L: sL.get(k), O: sO.get(k) }))) + "\n");
  // 違う所から見せる (頭が同じ長い札で切れて読めないので)
  const at = (a: string, b: string): number => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return Math.max(0, i - 20); };
  const cut = (a: string | undefined, i: number): string => (a == null ? "無し" : a.slice(i, i + 160));
  if (bad.length) out.push(`違う箱 ${bad.length} (${bad.slice(0, 3).map((k) => { const a = sL.get(k), b = sO.get(k), i = a && b ? at(a, b) : 0; return `${k.slice(-60)}: …${cut(a, i)} → …${cut(b, i)}`; }).join(" / ")})`);
  const rO = runOf(data, o);
  if (rO !== runL) out.push(`30 人回し ${runL} → ${rO}`);
  return out;
}

it("tree-reopen-guard", async () => {
  const data = loadPatch();
  prepTreeData(data); // 手を置く (applyPick・整理) と重ねの鍵を画面と同じデータに (木を開く口 tree-open-core。開き直しの前の「手を置いた直後の木」も同じデータで置く)
  const rows: unknown[] = [];
  for (const path of (process.env.RG_TREES ?? "").split(";").filter(Boolean)) {
    const name = path.replace(/^.*[\\/]/, ""), t0 = performance.now();
    try {
      const saved = await savedOf(path);
      if (!saved) { rows.push({ name, skip: "読めない" }); continue; }
      const lap: Record<string, number> = {}; let tl = performance.now();
      const tick = (k: string): void => { const n = performance.now(); lap[k] = Math.round(n - tl); tl = n; };
      const { doc: L, applied, total } = liveOf(data, saved); tick("置く");
      const sL = shapeOf(data, L); tick("L の形");
      const runL = runOf(data, L); tick("L の回し");
      const rec = recipeOf(data, L), bare = (({ built: _b, ...r }) => r)(clone(rec)) as TreeDoc;
      const ways: Record<string, TreeDoc | null> = {};
      ways["レシピ (写し)"] = fromBuilt(clone(rec));
      ways["組み直し"] = openTree(data, clone(bare), { copies: "none" });
      const code = await packJson({ v: 2, n: "", t: rec });
      const shared = migrateTreeDoc(((await unpackJson(code)) as { t: unknown }).t)?.doc ?? null;
      ways["共有 URL"] = shared ? openTree(data, (({ built: _b, ...r }) => r)(shared) as TreeDoc, { copies: "none" }) : null;
      const b = builtOf(L);
      ways["デイリーの提出の写し"] = b ? await fromDailyPast({ ...clone(bare), dailyPast: { cost: 1, rate: 1 }, builtZ: await packJson(b.doc) }) : null;
      ways["デイリーの控え (組み直しの 2 回目)"] = ways["組み直し"] ? openTree(data, (({ built: _b, ...r }) => r)(recipeOf(data, ways["組み直し"]!)) as TreeDoc, { copies: "none" }) : null;
      tick("開き直し 5 つ");
      // 同じ中身に開き直した道は比べを 1 回で済ませる (組み直し・共有 URL・控えはたいてい同じ木)
      const seen = new Map<string, string[]>(), jL = JSON.stringify(L.boxes);
      const diffs = Object.fromEntries(Object.entries(ways).map(([k, o]) => {
        const j = o ? JSON.stringify(o.boxes) : "";
        if (!seen.has(j)) seen.set(j, j === jL ? [] : diffOf(data, L, sL, runL, o));
        return [k, seen.get(j)!];
      }).filter(([, v]) => v.length));
      tick("比べ");
      rows.push({ name, lap, boxes: Object.keys(L.boxes).length, unset: unsetBoxes(L).length, applied, total, run: runL, ms: Math.round(performance.now() - t0), diffs });
    } catch (e) { rows.push({ name, error: String((e as Error)?.stack ?? e).slice(0, 400) }); }
  }
  writeFileSync(process.env.RG_OUT!, JSON.stringify(rows));
});
