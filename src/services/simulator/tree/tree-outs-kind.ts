/**
 * tree-outs-kind.ts — 手を置いた時の結果の箱の数え (tree-outcome の possibleOutsIn) で、出うる結果を「箱の種類を決める物」でまとめ、まとまりごとに 1 本だけ仕分ける
 * (sim-rules-hand A9b、スイッチ outsByKind。オーナー 12-06 夜「箱作るだけやん下にゆーて何通りも何千通りも通る意味が分からない」)。
 * 偉大なる高貴なお告げは 2 つ付く組み合わせで 6,954 通り (ふつうの高貴は 107 通り) になり、1 通りずつ仕分けて 1.5 秒ほど固まっていた。
 *
 * まとめの鍵 (打った後の品の MOD の並び。打つ前からある MOD はその場所の番号、新しく付いた・変わった MOD は下の札):
 *   側・印 (クラフト・冒涜・フラクチャー)・狙いへの当たり方 (札ごとに当たる / 当たらない)・系統 (狙い・元素耐性・打つ前の品にある系統だけ。ほかの系統は「その他」) と modId。
 *   段 (ティア) と数値は鍵に入れない = 当たり方が同じなら段の違いで箱は変わらない。消えた MOD は打つ前の場所の番号。
 * まとめない (今までどおり 1 通りずつ): 結果が少ない・未発現が付く手 (骨)・削減の手や削減の枠のある木 (外れの MOD レベルで枠が分かれる)・
 *   塞ぐ MOD (hand G8) や低ティアの箱 (box A2) の下 (その MOD の残り方を見る)。確率はここでは数えない (箱の一覧だけ。割合は回す時に人を数える)
 */
import { ANY_ELE_FAMILIES, unrevealedOf, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import type { StepOutcome } from "../sim-engine/outcomes";
import { flag, type Flag } from "../../../web/release-flags";
import { modHits } from "./tree-hit";
import { missAims } from "./tree-miss";
import { boxAims, type Aim, type Hand, type TreeDoc } from "./tree-model";
import { isWhittleHand, lvPart } from "./tree-whittle";
import { clashStayKey } from "./tree-ess-clash";
import { lowTierStayKey } from "./tree-low-tier";
import { keptAimsOf } from "./tree-keep";

/** これより少ない結果はまとめない (1 通りずつでも軽い) */
const KIND_MIN = 64;
/** 前と後の突き合わせ (scripts の見張り) だけが止める */
let forcedOff = false;
export const setOutsByKindOff = (off: boolean): void => { forcedOff = off; };

/** まとめてよい木か (削減の手・削減の枠が無い) */
const noWhittle = (doc: TreeDoc): boolean => Object.values(doc.boxes).every((b) => !isWhittleHand(b.hand) && !lvPart(b.junkKey));
/**
 * (スイッチ splitByKind、A9d) まとめてよい箱か: 外れの MOD レベルを見るのは、削減の枠 (鍵 l:) の箱そのものと、子に枠のある箱 (結果を枠へ分ける tree-outcome の lvKeyed) だけ。
 * 木に削減があっても、ほかの箱はまとめる (前は木に削減が 1 つでもあると全部の箱を 1 本ずつ仕分けた)
 */
const noLvBox = (doc: TreeDoc, boxId: string): boolean => { const b = doc.boxes[boxId]; return !!b && !lvPart(b.junkKey) && b.outs.every((id) => !lvPart(doc.boxes[id]?.junkKey)); };

/**
 * 出うる結果 outs のうち、箱の種類を決める物が違う代表だけ (並びは元のまま)。まとめない時は null = 呼ぶ側が全部を仕分ける。
 * aims・extra = 呼ぶ側が当たりに数える札 (木の狙い・手の ☑)
 */
export function kindReps(data: PatchData, doc: TreeDoc, boxId: string, h: Hand, it: StageItem, outs: readonly StepOutcome[], aims: readonly Aim[], extra: readonly Aim[]): StepOutcome[] | null {
  if (forcedOff || !flag("outsByKind")) return null;
  const key = kindKeyFn(data, doc, boxId, h, it, outs.map((o) => o.item), aims, extra);
  if (!key) return null;
  const seen = new Set<string>(), reps: StepOutcome[] = [];
  for (const o of outs) {
    const k = key(o.item);
    if (seen.has(k)) continue;
    seen.add(k);
    reps.push(o);
  }
  return reps;
}
/**
 * (スイッチ splitByKind、sim-rules-hand A9d・後でやる 22) 配置の枝分け (tree-frame の splitRaw) の行き先を、kindReps と同じ札でまとめる:
 * 同じ札の行き先は割合を足して 1 本にし、代表は一番重い (同じなら先の) 品。前は偉大なる高貴の 5,808 本を 1 本ずつ箱へ仕分けていた。
 * 札は箱の種類を決める物なので、行き先の箱と箱ごとの割合は変わらない (変わるのは代表の品 = 箱の見本、オーナー OK)。まとめない時は渡した物のまま
 */
export function kindMerged<T extends { p: number; item: StageItem }>(data: PatchData, doc: TreeDoc, boxId: string, h: Hand, it: StageItem, rs: readonly T[], aims: readonly Aim[]): readonly T[] {
  if (forcedOff || !flag("splitByKind" as Flag)) return rs;
  // 当たりに数える札 = 木の狙い + 子の当たりの箱の札 (結果の分け boxOutcomeOf の当たりの札と同じ所から。多めに入れるほど細かく分かれるだけ)
  const extra = (doc.boxes[boxId]?.outs ?? []).flatMap((id) => { const c = doc.boxes[id]; return c?.out === "hit" ? boxAims(c) : []; });
  const key = kindKeyFn(data, doc, boxId, h, it, rs.map((r) => r.item), aims, extra);
  if (!key) return rs;
  const by = new Map<string, { rep: T; top: number; p: number }>();
  for (const r of rs) {
    const k = key(r.item), g = by.get(k);
    if (!g) by.set(k, { rep: r, top: r.p, p: r.p });
    else { g.p += r.p; if (r.p > g.top) { g.rep = r; g.top = r.p; } }
  }
  return [...by.values()].map((g) => ({ ...g.rep, p: g.p }));
}
/** 打った後の品の札の鍵 (打つ前からある MOD は場所の番号、新しい MOD は側・印・系統・当たり方)。まとめない時 (少ない・未発現・削減・塞ぐ MOD・低ティアの箱) は null */
function kindKeyFn(data: PatchData, doc: TreeDoc, boxId: string, h: Hand, it: StageItem, items: readonly StageItem[], aims: readonly Aim[], extra: readonly Aim[]): ((after: StageItem) => string) | null {
  if (items.length < KIND_MIN) return null;
  if (items.some((o) => unrevealedOf(o))) return null;
  const t = tagger(data, doc, boxId, h, it, aims, extra, false);
  // 消えた MOD は打つ前の番号の抜けで分かる (打つ前からある MOD は番号の札なので、並びに無い番号 = 消えた)
  return t ? (after) => [...after.prefixes, ...after.suffixes].map(t.tagOf).join(",") : null;
}
/**
 * (スイッチ outsByCard + splitByKind、hand A9e・後でやる 22 の仕上げ) エンジンの札まとめの数え上げ stepOutcomesByCard へ渡す札 = kindKeyFn と同じ札を MOD 1 つずつ。
 * 付いた MOD は札、消えた MOD は打つ前の場所の番号 (=i)。印だけ替わった MOD (フラクチャー) は元の場所の番号も札に入れる (付いた・消えたの並びでは、どの MOD に印が付いたかが残らない)。
 * sig = 札を決める狙いの一覧 (呼ぶ側の覚えの鍵)。まとめない箱 (削減・塞ぐ MOD・低ティア) は null = 今の 1 本ずつの道。行き先に未発現が出たら呼ぶ側が 1 本ずつの道へ戻す
 */
export function kindCards(data: PatchData, doc: TreeDoc, boxId: string, h: Hand, it: StageItem, aims: readonly Aim[], extra: readonly Aim[]): { card: (m: StageMod) => string; sig: string } | null {
  if (forcedOff || !flag("splitByKind" as Flag) || !flag("outsByCard" as Flag)) return null;
  const t = tagger(data, doc, boxId, h, it, aims, extra, true);
  return t ? { card: t.tagOf, sig: t.sig } : null;
}
/** 札の作り (品の数に依らない前提: 削減・塞ぐ MOD・低ティアの箱はまとめない)。loose = 印だけ替わった MOD に元の場所の番号を付ける (札まとめの数え上げ用) */
function tagger(data: PatchData, doc: TreeDoc, boxId: string, h: Hand, it: StageItem, aims: readonly Aim[], extra: readonly Aim[], loose: boolean): { tagOf: (m: StageMod) => string; sig: string } | null {
  const b = doc.boxes[boxId];
  if (!b || isWhittleHand(h) || !(flag("splitByKind" as Flag) ? noLvBox(doc, boxId) : noWhittle(doc))) return null;
  if (clashStayKey(data, doc, b, it, it) !== undefined || lowTierStayKey(data, doc, b, it, it) !== undefined) return null;
  const x = missAims(data, [...aims, ...extra, ...(doc.memoAims ?? []), ...(keptAimsOf(data, doc, h) ?? [])]);
  const before = [...it.prefixes, ...it.suffixes];
  const fams = new Set<string>([...ANY_ELE_FAMILIES, ...before.map((m) => m.family), ...x.targets.map((t) => data.mods.get(t.modId)?.family ?? "")]);
  // 打つ前からある MOD = 中身 (modId・段・側・印・数値) が同じ MOD (数え上げの控えは同じ中身の別の品から作った結果なので、物の同じかでは見ない)
  const marks = (m: StageMod): string => `${m.crafted ? 1 : 0}${m.desecrated ? 1 : 0}${m.fractured ? 1 : 0}${m.abyssMark ? 1 : 0}${m.rune ?? ""}${m.convertedBy ?? ""}${m.convertedFrom ? 1 : 0}${m.sanctify ? 1 : 0}`;
  const sigOf = (m: StageMod): string => `${m.modId}|${m.tierIndex}|${m.side}|${marks(m)}|${m.values.join("/")}`;
  const at = new Map<string, number>(before.map((m, i) => [sigOf(m), i]));
  const bare = (m: StageMod): string => `${m.modId}|${m.tierIndex}|${m.side}|${m.values.join("/")}`;
  const atBare = loose ? new Map<string, number>(before.map((m, i) => [bare(m), i])) : null;
  const memo = new Map<StageMod, string>();
  const tagOf = (m: StageMod): string => {
    let s = memo.get(m);
    if (s !== undefined) return s;
    const i = at.get(sigOf(m));
    if (i !== undefined) s = `=${i}`;
    else {
      const hits = x.targets.map((t) => (modHits(m, t, x.opts) ? "1" : "0")).join("");
      const was = atBare?.get(bare(m));
      s = `${m.side}|${marks(m)}|${fams.has(m.family) ? `${m.family}/${m.modId}` : "*"}|${hits}${was !== undefined ? `|~${was}` : ""}`;
    }
    memo.set(m, s);
    return s;
  };
  return { tagOf, sig: JSON.stringify(x.targets) };
}
/**
 * (スイッチ splitByKind、hand A9d ①) 配置で代表の品から枝の来ない箱は、代表のほかにこの箱の親へ着く品 (alts、重い順) から分けて着く品を代表にする。
 * 札でまとめると代表が重い品に替わり、見本 (alts) からだけ出る結果の箱が「誰も来ない」になった (12-07 オーナー、fb-4fb9b543 の「混沌ダメージが消えた」)
 */
export function altReach<T>(alts: readonly StageItem[] | undefined, to: (item: StageItem) => readonly T[] | undefined): { item: StageItem; brs: T[] } | null {
  if (forcedOff || !alts?.length || !flag("splitByKind" as Flag)) return null;
  for (const item of alts) { const brs = to(item); if (brs?.length) return { item, brs: [...brs] }; }
  return null;
}
