/**
 * _tree-keep-probe — 残したい MOD の既定の ☑ の全手点検 (12-02 オーナー「デフォで残したいＭＯＤは全部チェックはついてるよね…お告げ関係削減やらなんやらが怪しい」)。
 * 木の置き場 (data-cache/tree-reopen-guard) の木を開き、箱ごとの見本 × 棚の全手 × 掛けられるお告げ (無し・1 つ・2 つ) で、
 * 手の窓 (use-hand-keep) と同じ式で候補・選べる物・既定の ☑ を作り、「品に付いている人が選んだ狙い」(☑ の印の狙いに当たる MOD) が既定に入っているかを数える。
 * 同じ系統の MOD (S-33e3 ⑧)・未発現の置き石・完成形で要る数を超える ② 以降 (S-27g) は既定に入れないので数えない。
 * 回し方: KP_OUT=<出す JSON> pnpm -s exec vitest run -c scripts/_tree-keep-probe.config.ts
 */
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { craftStage } from "../src/state/craft-stage";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { rebuildTree } from "../src/views/simulator/tree/tree-rebuild";
import { omenBlock, omensAllowedFor, useReason, type PatchData, type StageItem, type StageMod } from "../src/services/craft-stage/engine";
import { effectOf } from "../src/services/simulator/tree/tree-hands";
import { aimedOfCard, sampleAimed } from "../src/services/simulator/tree/tree-judge";
import { stoneAims } from "../src/services/simulator/tree/tree-veil";
import { aimKey, type Aim, type TreeDoc } from "../src/services/simulator/tree/tree-model";
import { sameAimMod } from "../src/services/simulator/tree/tree-hand-core";
import { keepChoicesOf, keepDefaultOf, shelfKeysOf } from "../src/views/simulator/tree/tree-hand-plan";
import { aimOpts, targetsOf } from "../src/services/simulator/tree/tree-sample";
import { isAimMod } from "../src/services/simulator/tree/tree-aim";
import { keepablesOf, keepExtrasOf } from "../src/views/simulator/tree/tree-row-tags";
import { aimedList, eleClaimOf, missAims } from "../src/services/simulator/tree/tree-miss";
import { goalCut, whittleSafeOf } from "../src/services/simulator/tree/tree-whittle";
import { markOf } from "../src/services/simulator/tree/tree-ele-mark";
import { shapeSampleWithNote } from "../src/services/simulator/tree/tree-sample-shape";
import { modText } from "../src/i18n/lang";

(globalThis as { requestAnimationFrame?: (f: () => void) => unknown }).requestAnimationFrame ??= (f) => setTimeout(f, 0);
const DIR = "data-cache/tree-reopen-guard";
const OUT = process.env.KP_OUT ?? "progress/sim-keep-1202-probe.json";
const LOG = process.env.KP_LOG ?? "progress/sim-keep-1202-run.log";
const log = (s: string): void => appendFileSync(LOG, `${new Date().toISOString().slice(11, 19)} ${s}\n`);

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

type C = { aim: Aim; mod: StageMod };
/** use-hand-keep の eleAimOf と同じ */
function eleAimOf(d: PatchData, doc: TreeDoc, it: StageItem, aimed: ReadonlySet<string>, m: StageMod): Aim | null {
  const list = aimedList(d, doc, aimed);
  if (!list.some((a) => a.anyEle)) return null;
  const miss = missAims(d, list), t = eleClaimOf(it, miss).get(m), g = t ? list[miss.targets.indexOf(t)] : undefined;
  return g?.anyEle ? { modId: g.modId, tier: g.tier, anyEle: g.anyEle, ...(g.eleTiers?.length ? { eleTiers: g.eleTiers } : {}), ...(g.eleSkip?.length ? { eleSkip: g.eleSkip } : {}) } : null;
}

/** 手の窓 (use-hand-keep) と同じ式の写し: 候補・選べる物・欄を出すか・既定 */
function windowOf(d: PatchData, doc: TreeDoc, boxId: string, it: StageItem, held: string, omens: string[]) {
  const aimed = aimedOfCard(d, doc, boxId, it) || sampleAimed(d, doc, boxId, 1);
  const wanted = aimedList(d, doc, aimed);
  const safe = whittleSafeOf(it, { omens }, doc.boxes[boxId]?.junkKey);
  const choices: C[] = keepChoicesOf(d, it, held, omens, wanted, goalCut(d, doc)).map((c) => { const a = eleAimOf(d, doc, it, aimed, c.mod); return a ? { aim: a, mod: c.mod } : c; }).filter((c) => !safe(c.mod));
  const am = new Set([...aimed, ...keepablesOf(d, doc, boxId, it)]);
  const picks = choices.filter((c) => !!c.aim.anyEle || am.has(c.mod.modId));
  const ask = choices.length > 1;
  const show = ask && picks.length > 0;
  const isRemove = effectOf(held) === "remove";
  const need = (a: Aim): number => Math.max(1, (doc.memoAims ?? []).filter((g) => sameAimMod(d, g, a)).length);
  const famIds = [...keepExtrasOf(d, doc, boxId, it)];
  const isFam = (c: C): boolean => famIds.some((id) => sameAimMod(d, { modId: id, tier: 99 }, { modId: c.mod.modId, tier: 99 }));
  const base = picks.filter((c) => !isFam(c));
  const defaults = isRemove
    ? (base.length < choices.length ? base.filter((c) => (c.aim.nth ?? 1) <= need(c.aim)).map((c) => aimKey(c.aim)) : [])
    : keepDefaultOf(choices, aimed, stoneAims(d, doc), need).map(aimKey);
  // 期待 = 候補のうち、☑ の印の狙い (wanted) に当たる MOD (同じ文の別 modId もエンジンの当て方で当たり)。同じ系統・未発現の置き石・要る数を超える ② 以降は除く
  const o = aimOpts(d), stones = stoneAims(d, doc);
  const expect = choices.filter((c) => !c.mod.fractured && !isFam(c) && (c.aim.nth ?? 1) <= need(c.aim)
    && !(stones.some((a) => a.modId === c.aim.modId) && !!c.mod.unrevealed)
    && (!!c.aim.anyEle || wanted.some((g) => isAimMod(c.mod, targetsOf(d, [g]), o))));
  const allKept = isRemove && base.length >= choices.length; // 消去で候補に外れが無い = 決まり (S-27) で ☑ 無し
  return { choices, picks, show, ask, defaults, expect, allKept, aimed };
}

it("残したい MOD の既定の ☑ の全手点検", async () => {
  const data = loadPatch();
  craftStage.data.value = data;
  writeFileSync(LOG, "");
  log("始め");
  const files = readdirSync(DIR).filter((f) => /\.(json|txt)$/.test(f));
  const rows: Record<string, { n: number; ok: number; specEmpty: number; ng: number; notPick: number; ex: string[]; hidden?: number; hex?: string[] }> = {};
  for (const f of files) {
    let doc: TreeDoc | null = null;
    try { const s = await savedOf(`${DIR}/${f}`); doc = s ? rebuildTree(data, (({ built: _b, ...r }) => r)(s) as TreeDoc) : null; } catch (e) { log(`${f} 開けない ${(e as Error).message.slice(0, 80)}`); continue; }
    if (!doc) { log(`${f} 開けない`); continue; }
    const seen = new Set<string>();
    let boxes = 0;
    for (const id of Object.keys(doc.boxes)) {
      let it: StageItem | null = null;
      try { it = shapeSampleWithNote(data, doc, id).item; } catch { continue; }
      if (!it) continue;
      const sig = JSON.stringify([...it.prefixes, ...it.suffixes].map((m) => [m.modId, m.tierIndex, m.unrevealed ?? 0, m.desecrated ?? 0, m.fractured ?? 0]).sort()) + it.rarity;
      if (seen.has(sig)) continue;
      seen.add(sig); boxes++;
      for (const key of shelfKeysOf(data, it)) {
        if (useReason(data, it, key)) continue;
        const allowed = omensAllowedFor(key);
        const sets: string[][] = [[]];
        for (const a of allowed) if (!omenBlock(data, it, key, [], a)) sets.push([a]);
        for (let i = 0; i < allowed.length; i++) for (let j = i + 1; j < allowed.length; j++) { const a = allowed[i]!, b = allowed[j]!; if (!omenBlock(data, it, key, [], a) && !omenBlock(data, it, key, [a], b)) sets.push([a, b]); }
        for (const om of sets) {
          if (om.length && useReason(data, it, key, om)) continue;
          let w;
          try { w = windowOf(data, doc, id, it, key, om); } catch (e) { log(`${f} ${id} ${key} ${om.join("+")} エラー ${(e as Error).message.slice(0, 80)}`); continue; }
          const rk = `${key} ${om.join("+")}`.trim();
          // (12-02b) 聞く手で狙いが消えうるのに選べる候補が 0 = 欄ごと出ない (前の版は数えずに飛ばした)
          if (w.ask && !w.show && w.expect.length) { const r = (rows[rk] ??= { n: 0, ok: 0, specEmpty: 0, ng: 0, notPick: 0, ex: [] }); r.hidden = (r.hidden ?? 0) + 1; if ((r.hex ??= []).length < 4) r.hex.push(`${f} ${id}: ${w.expect.map((c) => `${modText(c.mod)} [${c.mod.modId}]`).join(" / ")} | 印 ${[...w.aimed].join(",")}`); }
          if (!w.show || !w.expect.length) continue;
          const r = (rows[rk] ??= { n: 0, ok: 0, specEmpty: 0, ng: 0, notPick: 0, ex: [] });
          r.n++;
          if (w.allKept) { r.specEmpty++; continue; }
          const pickKeys = new Set(w.picks.map((c) => aimKey(c.aim)));
          const miss = w.expect.filter((c) => !w.defaults.includes(aimKey(c.aim)));
          const notPick = w.expect.filter((c) => !pickKeys.has(aimKey(c.aim)));
          if (notPick.length) r.notPick++;
          if (miss.length) { r.ng++; if (r.ex.length < 4) r.ex.push(`${f} ${id}: ${miss.map((c) => `${modText(c.mod)} [${c.mod.modId}${notPick.includes(c) ? " 候補外" : ""}]`).join(" / ")} | 印 ${[...w.aimed].join(",")}`); } else r.ok++;
        }
      }
    }
    log(`${f} 箱 ${boxes} 済み`);
  }
  writeFileSync(OUT, JSON.stringify(rows, null, 1));
  const ng = Object.entries(rows).filter(([, r]) => r.ng);
  log(`全部済み 手 ${Object.keys(rows).length} 種 / 漏れのある手 ${ng.length} 種 / 欄の出ない手 ${Object.values(rows).filter((r) => r.hidden).length} 種`);
}, 3_600_000);
