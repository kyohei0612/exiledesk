/**
 * 木の箱を全部書き出す (シミュ部長、12-08 オーナー「手の札で理想手変えたら箱バグるかも同じ枠」の調べ)。
 * 回し方: IDEAL_TREE=<code の txt> IDEAL_LOG=<出し先> pnpm -s exec vitest run -c scripts/_tree-ideal-probe.config.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { frameOfDoc } from "../src/services/simulator/tree/tree-frame";
import type { StageItem, StageMod } from "../src/services/craft-stage/engine";
import { modText } from "../src/i18n/lang";
import { stepOf } from "../src/views/simulator/tree/tree-fail";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

const data = loadPatch();
const mods = (it: StageItem): StageMod[] => [...it.prefixes, ...it.suffixes];
const tag = (m: StageMod): string => `${m.fractured ? "✦" : ""}${m.desecrated ? "冒" : ""}${m.unrevealed ? "未" : ""}`;
const line = (m: StageMod): string => `${tag(m)}${(modText(m as never) || m.modId).replace(/\s+/g, " ").slice(0, 26)}`;

export function dump(doc: TreeDoc): string[] {
  const fr = frameOfDoc(data, doc), B = doc.boxes, o: string[] = [];
  const walk = (id: string, ind: string): void => {
    const b = B[id]; if (!b) return;
    const f = fr.frames.get(id);
    const h = b.hand ? `手 ${b.hand.currency}${b.hand.omens.length ? "+" + b.hand.omens.join("+") : ""}${b.hand.keep ? " keep=" + b.hand.keep.map((k) => k.modId).join(",") : ""}${b.hand.repeat ? " 当たるまで" : ""}${b.hand.free ? " 狙い無し" : ""}` : "";
    o.push(`${ind}${id} [${stepOf(doc, id)}段] ${b.out}${b.aim ? " aim=" + b.aim.modId + "/T" + b.aim.tier : ""}${b.junkKey ? " key=" + b.junkKey : ""}${b.back ? " ↩" + b.back + (b.autoBack ? "(自動)" : "") : ""}${b.done ? " 終=" + b.done : ""}${b.merged ? " merged" : ""}${b.copied ? " copied" : ""}${b.split ? " 分かれ目" : ""} ${h} p=${f?.p?.toFixed?.(4) ?? "-"} 品: ${f ? mods(f.item).map(line).join(" / ") : "(無し)"}`);
    for (const c of b.outs) walk(c, ind + "  ");
    for (const r of b.split ?? []) if (r.to) o.push(`${ind}  分かれ目→${r.to}`);
  };
  walk("start", "");
  return o;
}

it("木を書き出す", async () => {
  const code = readFileSync(process.env.IDEAL_TREE!, "utf8").trim();
  const p = (await unpackJson(code)) as { n?: string; t?: unknown };
  const saved = migrateTreeDoc(p.t)!.doc;
  const doc = openTree(data, saved, { copies: "none" });
  const head = [`名前 ${p.n} 箱 ${Object.keys(doc.boxes).length} base ${doc.base} ilvl ${doc.itemLevel}`, `完成形 ${JSON.stringify(doc.memoAims?.map((a) => `${a.modId}/T${a.tier}${a.fractured ? "✦" : ""}`))}`, `picks ${JSON.stringify(saved.picks)}`];
  writeFileSync(process.env.IDEAL_LOG!, [...head, ...dump(doc)].join("\n") + "\n");
});

it("写しを書き出す", async () => {
  const code = readFileSync(process.env.IDEAL_TREE!, "utf8").trim();
  const p = (await unpackJson(code)) as { t?: TreeDoc };
  const b = p.t?.built;
  writeFileSync(process.env.IDEAL_LOG! + ".built", b ? [`写し v=${b.v} 箱 ${Object.keys(b.doc.boxes).length}`, ...dump(b.doc)].join("\n") + "\n" : "写し無し\n");
});

it("写しの誰も来ない古い結果の箱 (消去以外の手も)", async () => {
  const { possibleOutsOf } = await import("../src/services/simulator/tree/tree-outcome");
  const { holdDocSig } = await import("../src/services/simulator/tree/tree-sample");
  const { staleGoneOuts: staleAnnulOuts } = await import("../src/views/simulator/tree/tree-stale-outs");
  const code = readFileSync(process.env.IDEAL_TREE!, "utf8").trim();
  const p = (await unpackJson(code)) as { t?: TreeDoc };
  const d = JSON.parse(JSON.stringify(p.t!.built!.doc)) as TreeDoc;
  const o: string[] = [`今の見張り: ${JSON.stringify(staleAnnulOuts(data, d))}`];
  const frames = frameOfDoc(data, d).frames;
  for (const b of Object.values(d.boxes)) {
    if (!b.hand || !b.outs.some((x) => ["lost", "junkGone"].includes(d.boxes[x]?.out ?? ""))) continue;
    const own = frames.get(b.id);
    const now = holdDocSig(d, () => possibleOutsOf(data, d, b.id, b.hand!), true);
    const have = new Set((now ?? []).map((e) => `${e.out}|${e.junkKey ?? ""}`));
    for (const x of b.outs) { const c = d.boxes[x]!; if (!["lost", "junkGone"].includes(c.out)) continue; const nb = frames.get(x)?.note; o.push(`${b.id} ${b.hand.currency} own=${own?.note ?? "ok"} → ${x} ${c.out} ${c.junkKey} note=${nb ?? "-"} 今の数えに有り=${now ? have.has(`${c.out}|${c.junkKey ?? ""}`) : "null"}`); }
  }
  writeFileSync(process.env.IDEAL_LOG! + ".stale", o.join("\n") + "\n");
});

it("置き場の木で広げた見張りの数", async () => {
  if (!process.env.IDEAL_MANY) return;
  const { staleGoneOuts } = await import("../src/views/simulator/tree/tree-stale-outs");
  const o: string[] = [];
  for (const path of process.env.IDEAL_MANY.split(";").filter(Boolean)) {
    try {
      const t = readFileSync(path, "utf8").trim();
      const m = /#recipe=([A-Za-z0-9_-]+)/.exec(t);
      const p = (await unpackJson(m ? m[1]! : t)) as { t?: unknown } | null;
      const saved = p?.t ? migrateTreeDoc(p.t)?.doc : null;
      if (!saved) { o.push(`${path} 読めない`); continue; }
      const t0 = Date.now();
      const doc = openTree(data, saved, { copies: "none" });
      const a = staleGoneOuts(data, doc);
      const b = saved.built ? staleGoneOuts(data, JSON.parse(JSON.stringify(saved.built.doc)) as TreeDoc) : null;
      o.push(`${path.replace(/^.*[\/]/, "")} 箱 ${Object.keys(doc.boxes).length} 組み直し ${JSON.stringify(a)} 写し ${b ? JSON.stringify(b) : "無し"} ${Date.now() - t0}ms`);
    } catch (e) { o.push(`${path} エラー ${String(e).slice(0, 120)}`); }
  }
  writeFileSync(process.env.IDEAL_LOG! + ".many", o.join("\n") + "\n");
});

it("写しの木で理想手の手の札を決め直す", async () => {
  if (!process.env.IDEAL_REDO) return;
  const { routeSet } = await import("../src/services/simulator/tree/tree-ideal-first");
  const { redoMatesOf, putRedo, frameMates } = await import("../src/views/simulator/tree/tree-junk-same");
  const { applyPick, onlyOf, holdLinks, kindOf, tidyJunk } = await import("../src/views/simulator/tree/tree-hand-plan");
  const { prepTreeData } = await import("../src/views/simulator/tree/tree-open-core");
  prepTreeData(data);
  const code = readFileSync(process.env.IDEAL_TREE!, "utf8").trim();
  const p = (await unpackJson(code)) as { t?: TreeDoc };
  const d = JSON.parse(JSON.stringify(p.t!.built!.doc)) as TreeDoc;
  const route = routeSet(d)!;
  const o: string[] = [`理想手の道: ${[...route].join(",")}`];
  for (const id of ["b7", "b8", "b9"]) o.push(`${id} 道=${route.has(id)} 兄弟=${frameMates(d, id).map((x) => x.id).join(",")} 決め直しの兄弟=${redoMatesOf(d, id).join(",")}`);
  const R = process.env.IDEAL_REDO;
  for (const aimId of (process.env.IDEAL_AIM ?? "").split(",")) {
    const b = d.boxes[R]!;
    const aims = (d.memoAims ?? []).filter((a) => a.modId.endsWith(aimId)).map((a) => ({ ...a }));
    const h = { ...b.hand!, keep: [], ...(process.env.IDEAL_SPAM ? { repeat: { until: "hit" as const, max: null } } : {}) };
    const redo = redoMatesOf(d, R);
    holdLinks(() => applyPick(d, R, h, kindOf(h), aims, null, onlyOf(data, d, R, h, null, aims)));
    putRedo(data, d, R, redo, h, kindOf(h), aims, null);
    tidyJunk(d, true, data);
    o.push(`${R} の手を ☑ ${aimId} で決め直した (兄弟 ${redo.join(",")})`);
    o.push(...dump(d).filter((l) => /\[[2-6]段\]/.test(l)));
  }
  writeFileSync(process.env.IDEAL_LOG! + ".redo", o.join("\n") + "\n");
});

it("決め直しの「はい」でそろわない兄弟は人の手ごと手なしに戻る (run E9、スイッチ mateAsk)", async () => {
  if (!process.env.IDEAL_MISMATCH) return;
  const { copyToMates } = await import("../src/views/simulator/tree/tree-junk-same");
  const { kindOf } = await import("../src/views/simulator/tree/tree-hand-plan");
  const { prepTreeData } = await import("../src/views/simulator/tree/tree-open-core");
  prepTreeData(data);
  const code = readFileSync(process.env.IDEAL_TREE!, "utf8").trim();
  const p = (await unpackJson(code)) as { t?: TreeDoc };
  const d = JSON.parse(JSON.stringify(p.t!.built!.doc)) as TreeDoc;
  // b123 (古い「狙いが消えた」の箱、人の手あり) を b7 の兄弟として渡す。次の箱はそろわないので、前は手と下の木が残った
  const before = { hand: !!d.boxes.b123!.hand, below: subtreeCount(d, "b123") };
  const h = d.boxes.b7!.hand!, aims = (d.memoAims ?? []).filter((a) => a.modId.endsWith("IncreaseSocketedGemLevel__projectile_skill_gem_level"));
  const put = copyToMates(data, d, "b7", ["b123"], h, kindOf(h), aims, null, "reborn");
  writeFileSync(process.env.IDEAL_LOG! + ".mismatch", `前 手=${before.hand} 下=${before.below} / 写した=${JSON.stringify(put)} / 後 手=${!!d.boxes.b123?.hand} 下=${subtreeCount(d, "b123")}\n`);
});
const subtreeCount = (d: TreeDoc, id: string): number => { let n = 0; const w = (x: string): void => { n++; for (const c of d.boxes[x]?.outs ?? []) w(c); }; w(id); return n - 1; };
