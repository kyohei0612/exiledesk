/**
 * tree-ess-clash-carry.ts — 後で打つエッセンス / 合金と同じ系統のハズレ MOD が付く手の箱 (S-33e2 ⑦、12-01)。
 * オーナー 12-01「1段前のハズレMODからさかのぼっていく感じよね」「外れMODのみね？ネームドや未発現は含めないからね冒涜とかの」
 * 「同じ枠になるからここは13段目の枝として1枠作るべきよね」「カオスより前についたハズレは無視でしょ」。
 * エッセンス / 合金の箱の 2 段前の手から理想の道 (その箱へ着く道) を上へ 1 段ずつ: その手を代表に当てたエンジンの枝のうち道の次の箱 (かその手の「付いた」の箱) へ行き、
 * 新しく付いた MOD に名前の付いた物 (冒涜・未発現・クラフト・✦・木の手のエッセンスの MOD) が無く「ハズレ MOD」があって、そのエッセンスが打てなくなる枝を、
 * 道の手を 1 つずつエンジンで当てて (その MOD が消えずに残る枝) エッセンスの箱まで運び、着いても打てなければ、その手の箱に枝を出す。
 * 消して付け直す手 (カオスなど) の箱より上へは遡らない (その手で当たりが付いた次から)。すぐ前の手 (1 段前) は tree-ess-clash-arrive (エッセンスの箱の下の枝) のまま
 * (スイッチ clashAtCause の下は 1 段前の手もここで見て、その手の箱の横に出す。12-02)。
 * 打てないかは tree-ess-clash の clashOn (E-56) だけ。品は全部エンジンの枝 (自前で MOD を足さない)
 */
import { mulberry32, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import type { TreeBox, TreeDoc } from "./tree-model";
import { boxOutcomeOf } from "./tree-outcome";
import { outBoxOf } from "./tree-shape";
import { stepOutsShared } from "./tree-step-memo";
import { effectOf, engineOmens } from "./tree-hands";
import { aimsOf } from "./tree-sample";
import { clashAtCauseOn, clashKey, clashOn, isClashBox, missOnlyAdded } from "./tree-ess-clash";
import { carryEleNos, isMissMod, missAims } from "./tree-miss";
import { aimHeldOn } from "./tree-aim";
import { isRevealHand } from "./tree-veil";
import { essenceHold } from "./tree-hit";
import { runeSkip } from "./tree-rune-held";
import { applyHand } from "./tree-hand-core";

/** 箱の代表 (品と ☑ の印。決まりで出せない箱は undefined) */
export type FrameOf = (id: string) => { item: StageItem; aimed: ReadonlySet<string> } | undefined;
type Out = { item: StageItem; p: number; void?: boolean };

/** 品 it に MOD m (段は問わない) がまだ付いているか (当たりの判定 aimHeldOn = エンジンの aimHeldIn) */
const has = (data: PatchData, it: StageItem, m: StageMod): boolean => aimHeldOn(data, it, { modId: m.modId, tier: ANY_TIER });
/** 段を問わない札の段 (一番下の段より下 = どの段も「その段以上」) */
const ANY_TIER = 99;

/**
 * 箱 b の手を item に当てたエンジンの枝 (配置 tree-frame の outsOf と同じ: 刺さったルーン・発現・打たないエッセンスは品のまま、
 * 結果が 1 つに決まる手 (ルーンなど) は決まった種で 1 回) のうち、pre に合い、回す・配置と同じ行き先が to のどれかの物 (重い順)。枝が多すぎる手は null
 */
export function toward(data: PatchData, doc: TreeDoc, b: TreeBox, item: StageItem, aimed: ReadonlySet<string> | undefined, to: ReadonlySet<string>, pre: (o: Out) => boolean): Out[] | null {
  const h = b.hand!, key = h.currency;
  let r: Out[];
  if (isRevealHand(key) || runeSkip(data, item, key) || essenceHold(data, item, key)) r = [{ p: 1, item }];
  else {
    const s = stepOutsShared(data, item, key, engineOmens(h));
    if (s === "tooMany") return null;
    if (s) r = s;
    else { const a = applyHand(data, item, key, mulberry32(1), { omens: h.omens }); r = a.applied ? [{ p: 1, item: a.item }] : []; }
  }
  const aims = aimsOf(data, doc);
  // 「いずれか」の番号の印を写してから分ける (配置・回すと同じ、S-10h2 ⑥)
  return r.filter((o) => !o.void && pre(o)).sort((x, y) => y.p - x.p).filter((o) => { carryEleNos(data, doc, item, o.item); return to.has(outBoxOf(data, doc, b, boxOutcomeOf(data, doc, b, item, o.item, aims, aimed), o.item) ?? ""); });
}

/** エッセンス / 合金の箱 id へ着く道で、2 段以上前の手で付いたハズレ MOD が消えずに残り打てなくなる、その手の箱 (付いた段ごと、上から) */
export function clashAttachOf(data: PatchData, doc: TreeDoc, id: string, frameOf: FrameOf): string[] {
  const ess = doc.boxes[id]?.hand?.currency;
  if (!ess) return [];
  // 道 = 箱から上へ [id, 親, 親の親, …]
  const path: string[] = [];
  for (let b: TreeBox | undefined = doc.boxes[id]; b; b = b.parent ? doc.boxes[b.parent] : undefined) path.push(b.id);
  const x = missAims(data, aimsOf(data, doc)), key = clashKey(ess), out: string[] = [];
  // (S-33e2 ⑦、スイッチ clashAtCause) すぐ前の手 (1 段前) も同じ見方で、その手の箱の横に出す (オーナー 12-02「高貴が打った枝から伸びないとその打てない箱」)。切ると 2 段前から
  for (let k = clashAtCauseOn() ? 1 : 2; k < path.length; k++) {
    const a = doc.boxes[path[k]!]!, fa = frameOf(a.id);
    if (!a.hand) continue;
    // 消して付け直す手 (カオスなど) より上は見ない (オーナー 12-01「カオスより前についたハズレは無視でしょ」)
    if (effectOf(a.hand.currency) === "swap") break;
    if (!fa || clashOn(data, fa.item, ess)) continue;
    const news = (o: Out): StageMod[] => [...o.item.prefixes, ...o.item.suffixes].filter((m) => !has(data, fa.item, m));
    const own = a.outs.find((o) => isClashBox(doc.boxes[o]) && doc.boxes[o]!.junkKey === key);
    const to = new Set([path[k - 1]!, ...(own ? [own] : [])]);
    // 新しく付いたのがハズレ MOD だけの枝 (回す・配置の振り分け tree-ess-clash の clashOutcomeOf と同じ見方 missOnlyAdded)
    const outs = toward(data, doc, a, fa.item, fa.aimed, to, (o) => clashOn(data, o.item, ess) && missOnlyAdded(data, doc, fa.item, o.item));
    const hit = (outs ?? []).some((o) => news(o).some((m) => isMissMod(m, x, o.item) && reaches(data, doc, path, k - 1, o.item, m, frameOf, ess)));
    if (hit) out.unshift(a.id);
  }
  return out;
}
/** path[j] の箱から道を下り id (path[0]) まで、ハズレ MOD m を残したまま運び、着いても ess が打てないか */
function reaches(data: PatchData, doc: TreeDoc, path: readonly string[], j: number, item: StageItem, m: StageMod, frameOf: FrameOf, ess: string): boolean {
  let it = item;
  for (let i = j; i >= 1; i--) {
    const b = doc.boxes[path[i]!]!;
    if (!b.hand) return false;
    const next = toward(data, doc, b, it, frameOf(b.id)?.aimed, new Set([path[i - 1]!]), (o) => has(data, o.item, m))?.[0];
    if (!next) return false;
    it = next.item;
  }
  return clashOn(data, it, ess);
}
