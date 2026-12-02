/**
 * 「打てない」の道 (S-33e2 ⑧ の受け継ぎ、要望 c3f65d08) の数え。木を開き直し (組み直し)、次を件数で出す:
 *  A 「打てない」の箱の下で、代表の品がまだそのエッセンス / 合金を打てない (同じ系統の MOD が残る) 箱
 *  B A のうち ↩ の先が「打てない」の道でない箱 (外れの道へまとまった = 直したい物。直した後は 0 のはず)
 *  C A のうち、中身の鍵だけなら同じに見える「打てない」の道でない箱がある物 (前の作りなら自動の ↩ でまとまりえた)
 *  D 「打てない」の道の外で、代表に同じ系統の名前の MOD (S-33e3) があり、↩ の先の代表にはその MOD が無い箱 (S-33e3 ③ の枠の決め待ち)
 *  手 = A の箱に置いた手の種類ごとの数
 * 回し方: CLASH_TREES=<要望の json か木の code の txt を ; で> pnpm -s exec vitest run -c scripts/_tree-clash-probe.config.ts
 */
import { readFileSync, appendFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { rebuildTree } from "../src/views/simulator/tree/tree-rebuild";
import { frameOfDoc } from "../src/services/simulator/tree/tree-frame";
import { judgeMemo } from "../src/services/simulator/tree/tree-judge";
import { clashEssOf, clashOn, isClashBox } from "../src/services/simulator/tree/tree-ess-clash";
import { isFamilyMiss } from "../src/services/simulator/tree/tree-family-mark";
import { aimedMiss } from "../src/services/simulator/tree/tree-miss";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

const data = loadPatch();
const LOG = process.env.CLASH_LOG ?? "C:/Users/kyohei/ExileDesk/progress/sim-neko-1202-run.log";
const log = (s: string): void => appendFileSync(LOG, `${new Date().toTimeString().slice(0, 5)} clash-probe ${s}\n`);

function codeOf(path: string): string | null {
  const t = readFileSync(path, "utf8").trim();
  if (t.startsWith("{")) return (JSON.parse(t) as { context?: { treeDraft?: { code?: string } } }).context?.treeDraft?.code ?? null;
  const m = /#recipe=([A-Za-z0-9_-]+)/.exec(t);
  return m ? m[1]! : t;
}

it("打てないの道の数え", async () => {
  const paths = (process.env.CLASH_TREES ?? "").split(";").filter(Boolean);
  const sum = { trees: 0, clash: 0, A: 0, B: 0, C: 0, D: 0 }, hands = new Map<string, number>();
  for (const path of paths) {
    const name = path.replace(/^.*[\\/]/, "");
    const code = codeOf(path);
    if (!code) continue;
    const p = (await unpackJson(code)) as { t?: unknown } | null;
    const saved = p?.t ? migrateTreeDoc(p.t)?.doc : null;
    if (!saved) continue;
    const t0 = Date.now();
    let doc: TreeDoc;
    try { doc = rebuildTree(data, saved); } catch (e) { log(`${name} 組み直しで落ちた ${String(e).slice(0, 80)}`); continue; }
    const ms = Date.now() - t0;
    const fr = frameOfDoc(data, doc), j = judgeMemo(data, doc), B = doc.boxes;
    const item = (id: string) => { const f = fr.frames.get(id); return f && !f.note ? f : null; };
    const ec = (id: string): string | null => {
      for (let b = B[id], n = 0; b && n < 200; b = B[b.parent ?? ""], n++) {
        if (!isClashBox(b)) continue;
        const e = clashEssOf(b.junkKey), f = item(id);
        return b.id === id || (e && f && clashOn(data, f.item, e)) ? b.junkKey ?? null : null;
      }
      return null;
    };
    const ids = Object.keys(B);
    let clash = 0, a = 0, bb = 0, c = 0, d = 0;
    const sameKey = (x: string, y: string): boolean => { const s = j.contents(x), t = j.contents(y); return !!s && !!t && s.size === t.size && [...s].every((k) => t.has(k)); };
    for (const id of ids) {
      const box = B[id]!;
      if (isClashBox(box)) { clash++; const ph = B[box.parent ?? ""]?.hand?.currency ?? "", ess = clashEssOf(box.junkKey) ?? ""; const k = `打てない箱の親の手 ${ph === ess ? "そのエッセンス/合金" : ph}`; hands.set(k, (hands.get(k) ?? 0) + 1); continue; }
      const e = ec(id);
      if (e) {
        a++;
        if (box.hand) hands.set(box.hand.currency, (hands.get(box.hand.currency) ?? 0) + 1);
        if (box.back && B[box.back] && ec(box.back) !== e) bb++;
        if (ids.some((o) => o !== id && ec(o) !== e && (!!B[o]!.hand || !!B[o]!.done) && sameKey(id, o))) c++;
        continue;
      }
      const f = item(id);
      if (!f || !box.back || !B[box.back]) continue;
      const miss = aimedMiss(data, doc, f.aimed);
      const fam = [...f.item.prefixes, ...f.item.suffixes].filter((m) => isFamilyMiss(data, doc, m, miss, f.item));
      const g = item(box.back);
      if (fam.length && g && !fam.every((m) => [...g.item.prefixes, ...g.item.suffixes].some((y) => y.modId === m.modId))) d++;
    }
    sum.trees++; sum.clash += clash; sum.A += a; sum.B += bb; sum.C += c; sum.D += d;
    log(`${name} 箱 ${ids.length} 組み直し ${ms} ms / 打てない ${clash} A ${a} B ${bb} C ${c} D ${d}`);
  }
  log(`合計 木 ${sum.trees} 打てない ${sum.clash} A ${sum.A} B ${sum.B} C ${sum.C} D ${sum.D} / A の手 ${[...hands].map(([k, n]) => `${k} ${n}`).join(", ")}`);
});
