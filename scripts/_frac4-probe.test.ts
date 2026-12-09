/**
 * _frac4-probe — 1.0 (patch100a) のフラクチャー 1/4 の前後の数 (hand H10a)。PATCH100=0 / 1 を切り替えて同じ物を数える。
 * 回し方: pnpm -s exec vitest run -c scripts/_frac4-probe.config.ts   (記録 progress/frac4-run.log)
 */
import { appendFileSync, readFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { fractureMarks, startOf, type TreeDoc } from "../src/services/simulator/tree/tree-model";
import { sureFracOn, sureFracRedo, useSureFrac } from "../src/services/simulator/tree/tree-sure-frac";
import { runTree } from "../src/services/simulator/tree/tree-run";
import { treeBaseCost } from "../src/services/simulator/tree/tree-base-cost";
import { fractureOdds, fracturePathPool, fractureWallFor, fracturePoolText, fracturePoolOf, blankWith } from "../src/services/simulator/sim-odds";
import { sureFracNote, sureFracOdds, sureFracText } from "../src/views/simulator/tree/tree-names";
import { allMods, applyCurrency, freshItem, mulberry32, tierIndexOf, type StageItem } from "../src/services/craft-stage/engine";
import { DEV_RECIPES } from "../src/views/simulator/dev-recipes";

(globalThis as { requestAnimationFrame?: (f: () => void) => unknown }).requestAnimationFrame ??= (f) => setTimeout(f, 0);
const LOG = "progress/frac4-run.log";
const log = (s: string): void => appendFileSync(LOG, `${new Date().toISOString().slice(11, 19)} ${s}\n`);
const set = (on: boolean): void => { process.env.PATCH100 = on ? "1" : "0"; };

async function docOf(code: string): Promise<TreeDoc | null> {
  return migrateTreeDoc(((await unpackJson(code)) as { t: unknown }).t)?.doc ?? null;
}
const PRICE: Record<string, number> = { divine: 1, fracture: 1.5, exalt: 0.004, regal: 0.002, annul: 0.05, desecrate: 0.02, chaos: 0.03, transmute: 0.0005, augment: 0.0005 };
const price = (k: string): number => PRICE[k] ?? 0.01;
const name = (k: string): string => k;

it("frac4", async () => {
  log("1/3 確かめ 開始");
  const data = loadPatch();
  const codes: Array<[string, string]> = [["dev", DEV_RECIPES[0]!.code]];
  for (const f of ["fb-00c7aef2.txt", "fb-676505f0.txt"]) codes.push([f, readFileSync(`C:/Users/kyohei/ExileDesk/data-cache/tree-reopen-guard/${f}`, "utf8").trim()]);
  const docs: Array<[string, TreeDoc]> = [];
  for (const [n, c] of codes) { const d = await docOf(c).catch(() => null); if (d) docs.push([n, d]); }
  for (const [n, d] of docs) log(`木 ${n}: base=${d.base} ✦=${fractureMarks(d).length} from=${startOf(d).from ?? "-"} 箱=${Object.keys(d.boxes).length}`);

  // 1. 文と数
  for (const on of [false, true]) { set(on); log(`2/3 patch100a=${on ? "開" : "閉"} pool=${fracturePoolText()} 札=${sureFracText()} デイリー=${sureFracOdds()[0]}`); }

  // 2. 始め方の費用 (✦ 1 つの木 = treeBaseCost)。✦ の無い木は 1 つ目の始まりの MOD を ✦ にして数える
  for (const [n, d0] of docs) {
    const d: TreeDoc = JSON.parse(JSON.stringify(d0));
    const st = startOf(d);
    if (!fractureMarks(d).length) {
      const m = st.mods[0] ?? (d.memoAims ?? [])[0];
      if (!m) continue;
      d.memoAims = [...(d.memoAims ?? []).filter((a) => a.modId !== m.modId), { ...(m as { modId: string; tier: number }), fractured: true } as never];
    }
    d.start = { ...st, prices: { white: 0.05, four: 0.3, fractured: 3 } };
    for (const on of [false, true]) {
      set(on);
      const r = treeBaseCost(data, d, d.start.prices!, price, name);
      const fr = fractureMarks(d)[0];
      const blank = fr ? blankWith(data, freshItem(data, d.base, d.itemLevel, "normal"), d.itemLevel, "magic", []) : null;
      const p = fr && blank ? fractureOdds(data, blank, [{ modId: fr.modId, minTierIndex: tierIndexOf(data, fr.modId, fr.tier) }]) : NaN;
      const t0 = fr && { modId: fr.modId, minTierIndex: tierIndexOf(data, fr.modId, fr.tier) };
      log(`始め方 ${n} ${on ? "開" : "閉"}: 壁=${t0 && blank ? fractureWallFor(data, blank, t0) : "-"} 道の n=${t0 && blank ? fracturePathPool(data, blank, t0) : "-"} 当たり=${p.toFixed(4)} ${r.kinds.map((k) => `${k.label}=${k.cost == null ? "-" : k.cost.toFixed(4)}${k.why ? `(${k.why})` : ""}`).join(" / ")} 一番=${r.best?.short ?? r.note}`);
    }
  }

  // 4. 確定フラクチャーの 1 手の費用 (tree-run と同じ fracturePoolOf・useSureFrac・sureFracRedo): 白 0.05 神から、カオス 10・高貴 3 を使った品にフラクチャー。
  //    品は 本物 4 / 本物 4 + 冒涜 (未発現) 2 / 本物 5 (エンジンで打って作る)
  const rng = mulberry32(20261209);
  const hit = (it: StageItem, k: string): StageItem => { const r = applyCurrency(data, it, k, rng); return r.applied ? r.item : it; };
  let four = freshItem(data, "Sekhema Sandals", 82, "normal");
  for (const k of ["transmute", "augment", "regal", "exalt"]) four = hit(four, k);
  let wall = four; for (let i = 0; i < 2; i++) wall = hit(wall, "desecrate");
  const five = hit(four, "exalt");
  for (const [nm, it] of [["本物 4", four], ["本物 4 + 骨 2 回 (冒涜は付いた分だけ)", wall], ["本物 5", five]] as Array<[string, StageItem]>) {
    for (const on of [false, true]) {
      set(on);
      const pool = fracturePoolOf(data, it);
      let add = 0;
      useSureFrac({ currency: "fracture", omens: [] } as never, pool, (k, x) => { add += price(k) * x; }, { chaos: 10, exalt: 3 }, {}, (k, x) => { add += price(k) * x; });
      add += sureFracRedo(pool) * 0.05;
      const before = 0.05 + 10 * price("chaos") + 3 * price("exalt");
      const ms = allMods(it);
      log(`確定フラクチャーの 1 手 [${nm}: MOD ${ms.length} 個、冒涜/未発現 ${ms.filter((m) => m.desecrated || m.unrevealed).length}] ${on ? "開" : "閉"}: n=${pool} 打つ前 ${before.toFixed(4)} 神 → 打った後 ${(before + add).toFixed(4)} 神 / 一言: ${sureFracNote(data, it)}`);
    }
  }
  if (process.env.FRAC4_ONLY) { log("済み"); return; }

  // 3. 確定フラクチャーの木 (✦ の木を「ベースから」(four) にして組み直し、100 人)
  for (const [n, d0] of docs) {
    if (!fractureMarks(d0).length) continue;
    for (const on of [false, true]) {
      set(on);
      const d: TreeDoc = JSON.parse(JSON.stringify(d0));
      d.start = { ...startOf(d), from: "four" };
      const doc = openTree(data, d, { copies: "none" });
      const fb = Object.values(doc.boxes).filter((b) => sureFracOn(doc, b.hand)).length;
      const fbs = new Set(Object.values(doc.boxes).filter((b) => sureFracOn(doc, b.hand)).map((b) => b.id));
      let cost = 0, pre = 0, jump = 0, hit = 0, why = "", atFrac = 0, fracWhy = "";
      const r = runTree(data, doc, { n: 100, seed: 20261209, price: (k) => price(k), startCost: 0.05, onPerson: (p) => {
        cost += p.cost; if (!why && p.why) why = p.why.reason;
        if (fbs.has(p.at) && p.why) { atFrac++; if (!fracWhy) fracWhy = `${p.why.reason} / 品: ${[...p.why.item.prefixes, ...p.why.item.suffixes].map((m) => `${m.modId}${m.desecrated ? "(冒涜)" : ""}${m.unrevealed ? "(未発現)" : ""}`).join(", ")}`; }
        p.visits.forEach((v, i) => { if (!fbs.has(v.box)) return; const nx = p.visits[i + 1]?.cost ?? p.cost; if (nx <= v.cost) return; hit++; pre += v.cost; jump += nx - v.cost; });
      } });
      log(`木 ${n} ${on ? "開" : "閉"}: 確定フラクチャーの箱=${fbs.size} 完成=${r.finished}/100 止まり=${r.stuck} 1 人の費用の平均=${(cost / 100).toFixed(4)} 神 フラクチャーを打った人=${hit} 打つ前の費用の平均=${hit ? (pre / hit).toFixed(4) : "-"} フラクチャーの手での上がりの平均=${hit ? (jump / hit).toFixed(4) : "-"} (止まりの訳の 1 つ目: ${why.slice(0, 60)}) フラクチャーの箱で止まった人=${atFrac} 訳=${fracWhy.slice(0, 300)}`);
    }
  }
  log("済み");
}, 3_600_000);
