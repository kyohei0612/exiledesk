/**
 * tree-rune-miss.ts — 刺し忘れのルーン (S-201d、11-24 オーナー「まず最終チェック時に気づける所だと思う」)。
 * ↩ で箱に入る人の品 (入る元の箱の代表の品) に、行き先の箱の品に差さっているルーンが無く、そのルーンが無いと行き先から下の手のどれかが打てない所を探す
 * (例: アストリッドの創造性が無いと 2 つ目のエッセンスが打てない)。比べの決まり box D7 (ルーンの手の箱以外はルーンを見ない) は変えず、止まりを見つける側で受ける。
 * 人は回さない (代表の品で手が打てるかだけ、end A11 ②)
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { tr } from "../../../i18n/lang";
import { RUNE_PREFIX } from "../../craft-stage/stage-runes";
import { canPlay } from "./tree-judge-link";
import type { TreeDoc } from "./tree-model";
import { aimsOf, handAims, sampleOf } from "./tree-sample";
import { aimHeldOn, reachableAims } from "./tree-aim";
import { engineOmens } from "./tree-hands";
import { MATCH, RESTART } from "./tree-shape";

/** from = ↩ を持つ入る元の箱、to = 行き先、stopAt = 下で打てなくなる手の箱、runes = 足りないルーン (英名) */
export interface RuneMiss { from: string; to: string; stopAt: string; runes: string[]; /** aim = 手は打てるが ☑ の狙いがルーン無しでは 1 つも付かない (セールの凱旋のサフィ枠・特殊 MOD のルーン) */ aim?: true; /** 入る元の品・止まる箱の品 (名前を引く、エッセンス・ルーンは品が無いと鍵のまま) */ item: StageItem; stopItem: StageItem }

/** 段 (スタート = 1 段目、tree-run の boxWord と同じ数え) */
const stepOf = (doc: TreeDoc, id: string): number => { let n = 1; for (let b = doc.boxes[id]; b?.parent; b = doc.boxes[b.parent]) n++; return n; };
const runesOf = (it: StageItem): string[] => (it.augments ?? []).map((a) => a.en);
/** ルーンの名前 (データの名前、棚と同じ) */
export const runeName = (en: string, item: StageItem): string => nameOfKey(`${RUNE_PREFIX}${en}`, item);

export function runeMisses(data: PatchData, doc: TreeDoc): RuneMiss[] {
  const memo = new Map<string, StageItem | null>();
  const itemOf = (id: string): StageItem | null => {
    if (!memo.has(id)) {
      let it: StageItem | null = null;
      try { const s = sampleOf(data, doc, id, 1); it = s.note === "none" || s.note?.startsWith("cant:") ? null : s.item; } catch { it = null; }
      memo.set(id, it);
    }
    return memo.get(id)!;
  };
  const out: RuneMiss[] = [], all = aimsOf(data, doc);
  /** 手の ☑ の狙い (まだ付いていない物) がルーン有りの品では付きうるのに、無い品では 1 つも付かない */
  const aimLost = (id: string, h: NonNullable<TreeDoc["boxes"][string]["hand"]>, xi: StageItem, bare: StageItem): boolean => {
    const open = handAims(doc, id, all).filter((a) => !aimHeldOn(data, xi, a, { sameText: true }));
    if (!open.length) return false;
    const om = engineOmens(h), withR = reachableAims(data, [xi], h.currency, om, open, { sameText: true });
    if (!withR?.length) return false;
    const without = reachableAims(data, [bare], h.currency, om, open, { sameText: true });
    return without != null && !without.length;
  };
  for (const b of Object.values(doc.boxes)) {
    const to = b.back;
    if (!to || to === MATCH || to === RESTART || !doc.boxes[to]) continue;
    const fi = itemOf(b.id), ti = itemOf(to);
    if (!fi || !ti) continue;
    const have = new Set(runesOf(fi)), lack = [...new Set(runesOf(ti))].filter((en) => !have.has(en));
    if (!lack.length) continue;
    // 行き先から下 (結果の箱だけ。↩ は辿らない) の手を浅い順に。足りないルーンを差す手の下は、そこで差さるので見ない
    const seen = new Set<string>(), queue = [to];
    let stopAt: string | null = null, stopItem: StageItem | null = null, byAim = false;
    while (queue.length && !stopAt) {
      const id = queue.shift()!;
      if (seen.has(id)) continue;
      seen.add(id);
      const x = doc.boxes[id];
      if (!x || x.done) continue;
      const h = x.hand;
      if (h?.currency.startsWith(RUNE_PREFIX) && lack.some((en) => h.currency.slice(RUNE_PREFIX.length).replace(/@\d+$/, "") === en)) continue;
      const xi = h ? itemOf(id) : null;
      if (h && xi && canPlay(data, xi, h)) {
        const bare: StageItem = { ...xi, augments: (xi.augments ?? []).filter((a) => !lack.includes(a.en)) };
        if (!canPlay(data, bare, h)) { stopAt = id; stopItem = xi; break; }
        if (aimLost(id, h, xi, bare)) { stopAt = id; stopItem = xi; byAim = true; break; }
      }
      // 結果の箱と、↩ の先 (合流した後もルーンは無いまま。作り直しの ↩ は始まりから差し直すので辿らない)
      queue.push(...x.outs);
      if (x.back && x.back !== MATCH && x.back !== RESTART) queue.push(x.back);
      for (const r of x.split ?? []) if (r.to) queue.push(r.to);
    }
    if (stopAt && stopItem) out.push({ from: b.id, to, stopAt, runes: lack, item: fi, stopItem, ...(byAim ? { aim: true as const } : {}) });
  }
  return out;
}

/** 入る元の箱の印の文 (S-201d) */
export function runeMissText(doc: TreeDoc, m: RuneMiss): string {
  const names = m.runes.map((en) => runeName(en, m.item)).join(tr("・", ", ")), h = doc.boxes[m.stopAt]?.hand, hand = h ? nameOfKey(h.currency, m.stopItem) : "";
  if (m.aim) return tr(`${names}が差さっていないまま ${stepOf(doc, m.to)} 段目の箱へ合流し、${stepOf(doc, m.stopAt)} 段目の${hand}で狙いの MOD が出ない。直し方: ここで${names}を差す (最終チェックの窓の「入れる」)`,
    `Joins the step ${stepOf(doc, m.to)} box without ${names}, so ${hand} at step ${stepOf(doc, m.stopAt)} can't roll the target mod. Fix: socket ${names} here ("Add" in the final check window)`);
  return tr(`${names}が差さっていないまま ${stepOf(doc, m.to)} 段目の箱へ合流し、${stepOf(doc, m.stopAt)} 段目の${hand}で止まる。直し方: ここで${names}を差す (最終チェックの窓の「入れる」)`,
    `Joins the step ${stepOf(doc, m.to)} box without ${names} and stops at step ${stepOf(doc, m.stopAt)} (${hand}). Fix: socket ${names} here ("Add" in the final check window)`);
}
