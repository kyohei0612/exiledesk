/**
 * アビスのエッセンスのフルチェック ① (11-27 sim-abyss-full)。tests/ の自動テストには入れない。
 * 品の形 (側ごとに ☑ の狙い K・☑ していない狙い U・外れ J・空き) × お告げ (無し・左・右) で、画面と同じ口 (_tree-patterns-ui の Ui = planPick → applyPick) で木を組み、
 * アビスのエッセンスの後の各箱に次の手 (保存された鎖骨 / 高貴 狙い無し / カオス) を置いて、最終チェック (checkTree) と木のチェック (frameOfDoc) を見る。
 * 箱ごとに: 種類・鍵・中身の違う形が着くか (frameMix)・下の手がどれかの形で打てない / 行き先が無いか (cant / miss)。
 * 回し方: SWEEP_OUT=<出す所> pnpm -s exec vitest run -c scripts/_abyss-full-probe.config.ts scripts/_abyss-full-sweep.test.ts
 */
import { writeFileSync, appendFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { Ui } from "./_tree-patterns-ui";
import { checkTree, blocksRun } from "../src/services/simulator/tree/tree-check";
import { frameOfDoc } from "../src/services/simulator/tree/tree-frame";
import { sampleOf } from "../src/services/simulator/tree/tree-sample";
import { freshItem, modListFor } from "../src/services/craft-stage/engine";
import type { Aim } from "../src/services/simulator/tree/tree-model";

const data = loadPatch();
const OUT = process.env.SWEEP_OUT ?? "progress/abyss-sweep.json";
const LOG = process.env.SWEEP_LOG ?? "";
const BASE = process.env.SWEEP_BASE ?? "Dusk Ring"; // 黄昏の指輪 (やふやふさんの木と同じ)
const ABYSS = "essence:perfect:Rings/PerfectEssence_EssenceAbyss";
const AIM_P = ["Rings/ColdDamage", "Rings/PhysicalDamage", "Rings/LightningDamage"];
const AIM_S = ["Rings/FireResistance", "Rings/ColdResistance", "Rings/LightningResistance"];
const OMENS: Record<string, string[]> = { 無し: [], 左: ["OmenofSinistralCrystallisation"], 右: ["OmenofDextralCrystallisation"] };
const NEXT: Record<string, [string, { free?: boolean; echo?: boolean }]> = { 鎖骨: ["desecrate", { echo: false }], 高貴: ["exalt", { free: true }], カオス: ["chaos", {}] };

/** 形 = "KKJ|UJ" (左 = プレ、右 = サフィ。K = ☑ の狙い、U = ☑ していない狙い、J = 外れ) */
const MID = process.env.SWEEP_MID ?? "";
const SHAPES = (process.env.SWEEP_SHAPES ?? "").split(",").filter(Boolean).length ? (process.env.SWEEP_SHAPES as string).split(",") : ["KKK|UJ", "KKJ|UJ", "KKK|KJ", "KKU|JJ", "KJJ|KUJ", "KK|U", "KKK|UUJ", "UJ|UJ", "KKK|KKK", "KKK|KUJ", "J|KU", "KKK|J"];

const log = (s: string): void => { if (LOG) appendFileSync(LOG, s + "\n"); };

it("アビスのエッセンスの形を全部", () => {
  const rows = modListFor(data, freshItem(data, BASE, 82, "rare"));
  const junkRows = (side: string): string[] => rows.filter((r) => r.group === "normal" && r.side === side && !/Resist|Damage|Life|Mana/.test(r.id)).map((r) => (r.tiers.at(-1)?.modId ?? r.id));
  const tierOfLow = (modId: string): number => { const r = rows.find((x) => x.tiers.some((t) => (t.modId ?? x.id) === modId))!; return Number(r.tiers.find((t) => (t.modId ?? r.id) === modId)!.rank.slice(1)); };
  const res: unknown[] = [];
  for (const shape of SHAPES) for (const [om, omens] of Object.entries(OMENS)) for (const [nx, [nk, no]] of Object.entries(NEXT)) {
    const ui = new Ui(data, `${shape}/${om}/${nx}`, BASE, 82);
    const [ps, ss] = shape.split("|") as [string, string];
    const keep: Aim[] = [];
    const put = (letters: string, aimsOfSide: string[], side: string): void => {
      let ai = 0, ji = 0;
      const junk = junkRows(side);
      for (const ch of letters) {
        if (ch === "J") { const id = junk[ji++]!; ui.startMod(id, tierOfLow(id)); continue; }
        const a: Aim = { modId: aimsOfSide[ai++]!, tier: 1 };
        ui.memo(a); ui.startMod(a.modId, 1);
        if (ch === "K") keep.push(a);
      }
    };
    put(ps, AIM_P, "prefix"); put(ss, AIM_S, "suffix");
    const start = sampleOf(data, ui.d, "start", 1).item;
    const startTxt = `${start.prefixes.map((m) => m.modId.split("/")[1]).join("+")} | ${start.suffixes.map((m) => m.modId.split("/")[1]).join("+")}`;
    // アビスのエッセンス (残したい MOD = K)。☑ が無ければ全部消えてよい ([])
    let from = "start";
    if (MID) { const m = ui.hand("start", MID, [], {}); const kid = m ? ui.d.boxes[m]!.outs.find((x) => ui.d.boxes[x]!.out !== "lost") : undefined; if (!kid) { res.push({ shape, omen: om, next: nx, start: startTxt, mid: MID, find: ui.finds.map((f) => `${f.where}: ${f.what}`), log: ui.log }); log(`${shape}/${om}/${nx} 途中の手が打てず`); continue; } from = kid; }
    const fromItem = sampleOf(data, ui.d, from, 1).item;
    const at = ui.hand(from, ABYSS, omens, { keep } as never);
    const row: Record<string, unknown> = { mid: MID, from: `${fromItem.prefixes.map((m) => m.modId.split("/")[1]).join("+")} | ${fromItem.suffixes.map((m) => m.modId.split("/")[1]).join("+")}`, shape, omen: om, next: nx, start: startTxt, keep: keep.map((a) => a.modId.split("/")[1]), at, find: ui.finds.map((f) => `${f.where}: ${f.what}`) };
    if (!at) { res.push(row); log(`${shape}/${om}/${nx} 打てず`); continue; }
    const kids = [...ui.d.boxes[at]!.outs];
    for (const k of kids) if (!ui.d.boxes[k]!.back) ui.hand(k, nk, [], no as never);
    const issues = checkTree(data, ui.d), fr = frameOfDoc(data, ui.d);
    const trouble = (o: string): string[] => [...fr.miss.filter((m) => m.box === o || m.from === o).map((m) => `miss:${m.out}`), ...fr.cant.filter((c) => c.box === o || c.from === o).map((c) => `cant:${c.why}`)];
    row.boxes = kids.map((k) => {
      const b = ui.d.boxes[k]!, iss = issues.filter((x) => x.boxId === k);
      const f = fr.frames.get(k);
      return { id: k, out: b.out, key: b.junkKey ?? "", back: b.back ?? null, hand: b.hand?.currency ?? null, mix: fr.mixed.includes(k), trouble: trouble(k), issues: iss.map((x) => `${x.kind}${blocksRun(x.kind) ? "(止め)" : ""}`), rep: f ? `${f.item.prefixes.map((m) => m.modId.split("/")[1]).join("+")} | ${f.item.suffixes.map((m) => m.modId.split("/")[1]).join("+")}` : "" };
    });
    row.log = ui.log;
    res.push(row);
    const bx = row.boxes as { mix: boolean; trouble: string[] }[];
    log(`${shape}/${om}/${nx} 箱 ${kids.length} 混ざり ${bx.filter((x) => x.mix).length} 打てない ${bx.filter((x) => x.mix && x.trouble.length).length}`);
  }
  writeFileSync(OUT, JSON.stringify(res, null, 1));
  log("フルチェックの台本 書き出し済み");
});
