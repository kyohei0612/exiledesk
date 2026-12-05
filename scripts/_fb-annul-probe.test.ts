/**
 * 要望の木を今の版で組み直し、箱ごとに 手・残したい MOD・結果・見本の MOD を並べる (シミュ部長 sim-attach9、11-28 要望 48de5172 の消去)。
 * 回し方: FB_JSON=<要望の json> pnpm -s exec vitest run -c scripts/_fb-annul-probe.config.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { frameTree } from "../src/services/simulator/tree/tree-frame";
import { checkTree } from "../src/services/simulator/tree/tree-check";
import { possibleOutsOf } from "../src/services/simulator/tree/tree-outcome";

const data = loadPatch();
it("要望の木の消去", async () => {
  const j = JSON.parse(readFileSync(process.env.FB_JSON!, "utf8").replace(/^\uFEFF/, "")) as { context: { treeDraft: { code: string } } };
  const p = (await unpackJson(j.context.treeDraft.code)) as { t: unknown };
  const saved = migrateTreeDoc(p.t)!.doc;
  const out: string[] = [];
  out.push(`picks ${JSON.stringify(saved.picks, null, 0)}`);
  out.push(`start ${JSON.stringify(saved.start)} goalFlux ${JSON.stringify((saved as { goalFlux?: unknown }).goalFlux)}`);
  const doc = openTree(data, saved, { copies: "none" });
  const fr = frameTree(data, doc);
  const ms = (it: { prefixes: { id?: string; modId?: string; tier?: number; fractured?: boolean; textJa?: string }[]; suffixes: typeof it.prefixes }): string =>
    [...it.prefixes.map((m) => `P:${(m as Record<string, unknown>).textJa ?? m.id}${m.fractured ? "✦" : ""}${(m as Record<string, unknown>).fluxed ? "(flux)" : ""}`), ...it.suffixes.map((m) => `S:${(m as Record<string, unknown>).textJa ?? m.id}${m.fractured ? "✦" : ""}${(m as Record<string, unknown>).fluxed ? "(flux)" : ""}`)].join(" / ");
  for (const b of Object.values(doc.boxes)) {
    const f = fr.frames.get(b.id);
    out.push(`[${b.id}] out=${b.out}${b.mergedOuts ? "+" + b.mergedOuts.join(",") : ""} aim=${b.aim ? `${b.aim.modId}#${b.aim.tier}` : "-"} jk=${b.junkKey ?? ""} parent=${b.parent} done=${b.done ?? ""} back=${b.back ?? ""}${b.autoBack ? "(auto)" : ""}${b.autoAnnul ? " autoAnnul" : ""}`);
    if (b.hand) out.push(`    hand=${b.hand.currency} omens=${b.hand.omens.join(",")} keep=${JSON.stringify(b.hand.keep)} outs=${b.outs.join(",")}`);
    if (f) out.push(`    item: ${ms(f.item as never)}${f.note ? " note=" + f.note : ""}`);
  }
  // FB_TRY=<箱>:<カレンシー> = その箱に手を置いたら出る結果の箱 (置かずに数え上げだけ)
  for (const t of (process.env.FB_TRY ?? "").split(";").filter(Boolean)) {
    const [box, cur] = t.split(":");
    const h = { currency: cur!, omens: [], catalyst: null, quality: 0 };
    out.push(`try ${t} → ${JSON.stringify(possibleOutsOf(data, doc, box!, h))}`);
  }
  out.push(`miss ${JSON.stringify(fr.miss)}`);
  out.push(`cant ${JSON.stringify(fr.cant)}`);
  try { out.push(`check ${JSON.stringify(checkTree(data, doc)).slice(0, 3000)}`); } catch (e) { out.push(`check error ${String(e)}`); }
  writeFileSync(process.env.FB_OUT ?? "C:/Users/kyohei/ExileDesk/progress/sim-attach9-fb.txt", out.join("\n") + "\n");
});
