/**
 * 「打てない」の道 (S-33e2 ⑧ の受け継ぎ、要望 c3f65d08・オーナー 12-02「ネームドが残る間はずっと印」) の数え。木を開き直し (組み直し)、次を件数で出す:
 *  A 「打てない」の箱の下で、代表の品がまだそのエッセンス / 合金を打てない (同じ系統の MOD が残る) 箱 = 印あり
 *  O 「打てない」の箱の下で、代表の品から同じ系統の MOD が消えた箱 = 印なし
 *  M A・O のうち、同じ箱へ着くほかの枝の品 (frame の alts) に、代表と印の違う品 (MOD が残る / 消えた) がある箱 = 印が見本しだいになる心配
 *  B A のうち ↩ の先が「打てない」の道でない箱 (外れの道へまとまった。0 のはず)
 *  手 = A・O の箱の親の手ごとの数 (印あり / なし)
 * 回し方: CLASH_TREES=<要望の json か木の code の txt を ; で> pnpm -s exec vitest run -c scripts/_tree-clash-probe.config.ts
 */
import { readFileSync, appendFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { frameOfDoc } from "../src/services/simulator/tree/tree-frame";
import { clashEssOf, clashOn, isClashBox } from "../src/services/simulator/tree/tree-ess-clash";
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
  const sum = { trees: 0, clash: 0, A: 0, O: 0, M: 0, B: 0 }, hands = new Map<string, number>();
  for (const path of paths) {
    const name = path.replace(/^.*[\/]/, "");
    const code = codeOf(path);
    if (!code) continue;
    const p = (await unpackJson(code).catch(() => null)) as { t?: unknown } | null;
    const saved = p?.t ? migrateTreeDoc(p.t)?.doc : null;
    if (!saved) continue;
    let doc: TreeDoc;
    try { doc = openTree(data, saved, { copies: "none" }); } catch (e) { log(`${name} 組み直しで落ちた ${String(e).slice(0, 80)}`); continue; }
    const fr = frameOfDoc(data, doc), B = doc.boxes;
    const frame = (id: string) => { const f = fr.frames.get(id); return f && !f.note ? f : null; };
    /** 上にある「打てない」の箱のエッセンス (無ければ null) */
    const essAbove = (id: string): string | null => { for (let b = B[B[id]?.parent ?? ""], n = 0; b && n < 200; b = B[b.parent ?? ""], n++) if (isClashBox(b)) return clashEssOf(b.junkKey); return null; };
    /** tree-judge の ecOf と同じ (代表の品に同じ系統の MOD が残るか) */
    const ec = (id: string): boolean => { const e = isClashBox(B[id]) ? null : essAbove(id), f = frame(id); return isClashBox(B[id]) || (!!e && !!f && clashOn(data, f.item, e)); };
    const ids = Object.keys(B);
    let clash = 0, a = 0, o = 0, m = 0, bb = 0;
    const notes: string[] = [];
    for (const id of ids) {
      const box = B[id]!;
      if (isClashBox(box)) { clash++; continue; }
      const e = essAbove(id), f = frame(id);
      if (!e || !f) continue;
      const on = clashOn(data, f.item, e), alts = (f.alts ?? []).map((x) => clashOn(data, x, e));
      const ph = B[box.parent ?? ""]?.hand?.currency ?? "-", k = `${ph} ${on ? "印あり" : "印なし"}`;
      hands.set(k, (hands.get(k) ?? 0) + 1);
      if (on) { a++; if (box.back && B[box.back] && !ec(box.back)) bb++; } else o++;
      if (alts.some((x) => x !== on)) { m++; notes.push(`${id}(親の手 ${ph}・代表 ${on ? "残る" : "消えた"}・ほかの枝 残る ${alts.filter(Boolean).length}/消えた ${alts.filter((x) => !x).length})`); }
    }
    sum.trees++; sum.clash += clash; sum.A += a; sum.O += o; sum.M += m; sum.B += bb;
    log(`${name} 箱 ${ids.length} / 打てない ${clash} A ${a} O ${o} M ${m} B ${bb}${notes.length ? ` / M: ${notes.slice(0, 6).join(", ")}` : ""}`);
  }
  log(`合計 木 ${sum.trees} 打てない ${sum.clash} A ${sum.A} O ${sum.O} M ${sum.M} B ${sum.B} / 親の手 ${[...hands].map(([k, n]) => `${k} ${n}`).join(", ")}`);
});

/**
 * (12-02) 「打てない」の箱 / その下の印ありの箱に消去・カオスを既定の ☑ (同じ系統の MOD は入らない、S-33e3 ⑧) で置き、結果の箱ごとに
 * 代表の品に同じ系統の MOD が残るか (印) と、同じ箱へ着くほかの枝の品 (alts) が残る / 消えたかを出す。(a) 消えた人の箱 = 印なし、(b) 残った人の箱 = 印あり、
 * (a)(b) が同じ箱にまとまると印が代表しだいになる。回し方: CLASH_ANNUL=<木> CLASH_TREES= で同じ設定
 */
import { openTree, prepTreeData } from "../src/views/simulator/tree/tree-open-core";
import { applyPick, planPick } from "../src/views/simulator/tree/tree-hand-plan";
import { sampleOf } from "../src/services/simulator/tree/tree-sample";
import { judgeMemo } from "../src/services/simulator/tree/tree-judge";

it("打てないの下に消去を置く", async () => {
  const path = process.env.CLASH_ANNUL;
  if (!path) return;
  prepTreeData(data); // 木を開く口 tree-open-core でデータをそろえる (手を置くデータ・重ねの鍵)
  const name = path.replace(/^.*[\/]/, ""), code = codeOf(path);
  const p = code ? ((await unpackJson(code).catch(() => null)) as { t?: unknown } | null) : null;
  const saved = p?.t ? migrateTreeDoc(p.t)?.doc : null;
  if (!saved) { log(`${name} 開けない`); return; }
  const base = openTree(data, saved, { copies: "none" });
  const fr0 = frameOfDoc(data, base);
  const essAbove = (doc: TreeDoc, id: string): string | null => { for (let b = doc.boxes[id], n = 0; b && n < 200; b = doc.boxes[b.parent ?? ""], n++) if (isClashBox(b)) return clashEssOf(b.junkKey); return null; };
  const spots = Object.keys(base.boxes).filter((id) => { const e = essAbove(base, id), f = fr0.frames.get(id); return !!e && !!f && !f.note && clashOn(data, f.item, e); });
  const tally = { boxes: 0, mixed: 0, wrongBack: 0 };
  // 2 段目: 1 段目の手の外れの箱 (外れが 2 つ以上になりうる) にもう 1 回消去を置く
  const place = (doc: TreeDoc, at: string, cur: string, depth: number): void => {
    const b = doc.boxes[at]!;
    if (b.back) { b.back = undefined; b.autoBack = undefined; }
    if (b.hand) return;
    const e = essAbove(doc, at)!, item = sampleOf(data, doc, at, 1).item;
    const plan = planPick(data, doc, at, item, cur, [], {}, doc.memoAims ?? []);
    if (plan.problem) { log(`${name} ${at} ${cur} 置けない ${plan.problem}`); return; }
    const h = applyPick(doc, at, plan.hand, plan.kind, plan.aims, plan.preCat, plan.only);
    const fr = frameOfDoc(data, doc), j = judgeMemo(data, doc);
    const keep = (doc.boxes[h]?.hand?.keep ?? []).map((a) => a.modId.split("/").pop()).join("・") || "なし";
    const kids = (doc.boxes[h]?.outs ?? []).map((o) => {
      const c = doc.boxes[o]!, f = fr.frames.get(o);
      if (!f || f.note) return `${o}:${c.out}[${c.junkKey ?? ""}](見本なし ${f?.note ?? "枠なし"})`;
      const on = clashOn(data, f.item, e), alts = (f.alts ?? []).map((x) => clashOn(data, x, e));
      const mates = Object.keys(doc.boxes).filter((x) => x !== o && j.fitsBox(o, x)).slice(0, 3);
      if (alts.some((x) => x !== on)) tally.mixed++;
      const bf = c.back ? fr.frames.get(c.back) : null, bOn = !!bf && !bf.note && essAbove(doc, c.back!) === e && (isClashBox(doc.boxes[c.back!]) || clashOn(data, bf.item, e));
      if (c.back && bOn !== on) tally.wrongBack++;
      tally.boxes++;
      return `${o}:${c.out}[${c.junkKey ?? ""}] 代表${on ? "残る" : "消えた"} 枝 残る${alts.filter(Boolean).length}/消えた${alts.filter((x) => !x).length}${c.back ? ` ↩${c.back}` : ""}${mates.length ? ` 同じ枠 ${mates.join(",")}` : ""}`;
    });
    log(`${name} ${depth > 1 ? "2 段目 " : ""}${at}${h !== at ? `→${h}` : ""} ${cur} ☑ ${keep} 品 ${[...item.prefixes, ...item.suffixes].length} MOD → ${kids.join(" | ")}`);
    if (depth > 1) return;
    for (const o of [...(doc.boxes[h]?.outs ?? [])]) { const c = doc.boxes[o]; if (c && (c.out === "junk" || c.out === "junkGone") && !c.hand) place(structuredClone(doc) as TreeDoc, o, "annul", 2); }
  };
  for (const at of spots) for (const cur of ["annul", "chaos"]) place(structuredClone(base) as TreeDoc, at, cur, 1);
  log(`${name} 消去の置き 済み (置き場 ${spots.length}) 結果の箱 ${tally.boxes} 印の違う品がまとまる ${tally.mixed} 印の違う箱へ ↩ ${tally.wrongBack}`);
});
