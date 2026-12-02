/**
 * カオスの手の枝の調べ (シミュ部長の頼み、オーナー 12-02「全部カオスで選択可能にしたら…15段目枝が死ぬほどおかしい。冒涜も消えんし」)。
 * 木を開き直し、カオスの手の箱ごとに: 代表の品の MOD (冒涜・✦ の印)、手の残したい MOD (keep)、結果の箱 (種類・中身の行)、
 * エンジンの枝 (stepOutcomes) で消えうる MOD を並べる。
 * 回し方: CHAOS_TREES=<木の code の txt か要望の json を ; で> [CHAOS_DUMP=1] pnpm -s exec vitest run -c scripts/_tree-chaos-probe.config.ts
 */
import { readFileSync, appendFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { rebuildTree } from "../src/views/simulator/tree/tree-rebuild";
import { frameOfDoc } from "../src/services/simulator/tree/tree-frame";
import type { StageItem, StageMod } from "../src/services/craft-stage/engine";
import { modText } from "../src/i18n/lang";
import { stepOutcomes } from "../src/services/simulator/sim-engine/outcomes";
import { boxOutcomeOf } from "../src/services/simulator/tree/tree-outcome";
import { aimsOf } from "../src/services/simulator/tree/tree-sample";
import { tidy } from "../src/services/simulator/tree/tree-layout";
import { stepOf } from "../src/views/simulator/tree/tree-fail";
import { boxCardOf } from "../src/views/simulator/tree/box-card";

const data = loadPatch();
const LOG = process.env.CHAOS_LOG ?? "C:/Users/kyohei/ExileDesk/progress/sim-neko-1202-chaos.out";
const out = (s: string): void => appendFileSync(LOG, s + "\n");

function codeOf(path: string): string | null {
  const t = readFileSync(path, "utf8").trim();
  if (t.startsWith("{")) return (JSON.parse(t) as { context?: { treeDraft?: { code?: string } } }).context?.treeDraft?.code ?? null;
  const m = /#recipe=([A-Za-z0-9_-]+)/.exec(t);
  return m ? m[1]! : t;
}
const mods = (it: StageItem): StageMod[] => [...it.prefixes, ...it.suffixes];
const tag = (m: StageMod): string => `${m.fractured ? "✦" : ""}${m.desecrated ? "冒" : ""}${m.unrevealed ? "未" : ""}`;
const line = (m: StageMod): string => `${tag(m)}${(modText(m as never) || m.modId).replace(/\s+/g, " ").slice(0, 28)}`;

it("カオスの枝", async () => {
  for (const path of (process.env.CHAOS_TREES ?? "").split(";").filter(Boolean)) {
    const code = codeOf(path);
    if (!code) continue;
    const p = (await unpackJson(code)) as { t?: unknown } | null;
    const saved = p?.t ? migrateTreeDoc(p.t)?.doc : null;
    if (!saved) continue;
    const doc = rebuildTree(data, saved), fr = frameOfDoc(data, doc), B = doc.boxes;
    tidy(doc);
    out(`## ${path.replace(/^.*[\\/]/, "")} 箱 ${Object.keys(B).length}`);
    // 数え (全部の手): 「いずれか」を 2 本以上残したい MOD に ☑ した手 / その結果で誰も来ない ele の箱 / 配置で行き先の無い ele の枝
    const eleKeep = Object.values(B).filter((b) => (b.hand?.keep ?? []).filter((a) => a.anyEle).length >= 2);
    const ghost = Object.values(B).filter((c) => /(^|;)d:ele/.test(c.junkKey ?? "") && fr.frames.get(c.id)?.note === "nobranch").length;
    const lostMiss = fr.miss.filter((m) => /(^|;)d:ele/.test(m.oc.junkKey ?? "")).length;
    out(`  数え いずれか2本以上の残したい手 ${eleKeep.length} (${eleKeep.map((b) => b.hand!.currency).join(",")}) / 誰も来ないeleの箱 ${ghost} / 行き先無しのeleの枝 ${lostMiss} / 行き先無し全部 ${fr.miss.length}`);
    for (const m of fr.miss) if (m.box === process.env.CHAOS_BOX) out(`  行き先無し ${m.box} ${m.out} p=${m.p.toFixed(4)} from=${m.from ?? ""} key=${m.oc.junkKey ?? ""}`);
    for (const b of Object.values(B)) {
      if (!b.hand || !/chaos/.test(b.hand.currency)) continue;
      const f = fr.frames.get(b.id);
      if (!f) continue;
      out(`- ${b.id} ${stepOf(doc, b.id)} 段目 手 ${b.hand.currency}+${b.hand.omens.join("+")} keep=${b.hand.keep ? JSON.stringify(b.hand.keep.map((k) => k.modId)) : "無し"} free=${!!b.hand.free}`);
      out(`  代表: ${mods(f.item).map(line).join(" / ")}`);
      for (const o of b.outs) {
        if (b.id === process.env.CHAOS_BOX) { const g = fr.frames.get(o); out(`    枠 ${o} p=${g?.p} note=${g?.note} key=${g?.key} alts=${g?.alts?.length ?? 0} ${(g?.alts ?? []).slice(0, 3).map((x) => mods(x).map(line).join(" / ")).join(" || ")}`); }
        const c = B[o], g = fr.frames.get(o);
        out(`  → ${o} ${stepOf(doc, o)} 段目 ${c?.out} ${c?.junkKey ?? ""} back=${c?.back ?? ""} : ${g ? mods(g.item).map(line).join(" / ") : "(見本無し)"}`);
      }
      if (!process.env.CHAOS_DUMP) continue;
      for (const o of b.outs) {
        const cd = boxCardOf(data, doc, o);
        if (cd) out(`  カード ${o}: ${mods(cd.item).map(line).join(" / ")} | 札 ${[...cd.tags.entries()].map(([k, v]) => `${String(k).split("/").pop()}=${(v as { text?: string }).text ?? ""}:${(v as { tone?: string }).tone ?? ""}${(v as { after?: { text?: string } }).after?.text ? "+" + (v as { after: { text: string } }).after.text : ""}`).join(" , ")}`);
      }
      // エンジンの枝 (消えた MOD ごと) → 木の振り分け (boxOutcomeOf) の種類と鍵
      const st = stepOutcomes(data, f.item, b.hand.currency, b.hand.omens) ?? [];
      const agg = new Map<string, number>();
      for (const s of st) {
        if ((s as { void?: true }).void) { agg.set("不成立", (agg.get("不成立") ?? 0) + s.p); continue; }
        const oc = boxOutcomeOf(data, doc, b, f.item, s.item, aimsOf(data, doc), f.aimed);
        const k = `消えた ${s.removed.map(line).join("+") || "なし"} → ${oc.out} ${oc.junkKey ?? ""}`;
        agg.set(k, (agg.get(k) ?? 0) + s.p);
        if (process.env.CHAOS_DUMP === "2" && b.id === (process.env.CHAOS_BOX ?? "") && s.p > Number(process.env.CHAOS_MIN ?? 0.004)) out(`    枝 ${(s.p * 100).toFixed(2)}% 消 ${s.removed.map(line).join("+")} 付 ${s.added.map(line).join("+")} → ${oc.out} ${oc.junkKey ?? ""} 品 ${mods(s.item).map(line).join(" / ")}`);
      }
      for (const [k, p] of [...agg].sort((a, c) => c[1] - a[1])) out(`  エンジン ${(p * 100).toFixed(1)}% ${k}`);
    }
  }
});
