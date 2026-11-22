/**
 * tree-ele-slot.ts — 「いずれかの元素耐性」の保存の名札 = 「いずれか ①」「いずれか ②」(S-10h2 ⑪、11-23 オーナー「シンプルに①②でわけたらいいやん」)。
 * 木の中 (開いた木) では今までどおり「いずれか」の札に火・冷気・雷の modId を 1 つずつ借りる (tree-ele-any。当たりは 3 元素のどれでも)。
 * 保存の形 (レシピ・共有 URL・デイリーの提出の写し) にする時だけ、借りた modId を `<部位>/@anyEle<n>` に替え、開く時に借りる元素へ戻す。
 * 戻す元素は決まった順 = 火・冷気・雷から完成形の元素を決めた狙いの元素を除いた n 番目 (tidyGoals が新しい札に借りる順と同じ)。
 * 古いレシピ (名を借りた形) は名札が無いのでそのまま読む。データを使わない (どの部位も一般の耐性の modId は `<部位>/<系統>` = mods.json で 32 部位とも)
 */
import { ANY_ELE_FAMILIES } from "../../craft-stage/any-ele";
import { eachAim } from "./tree-ele-any"; // 木の中の狙いの形の物 (例のアイテム・組み上がった木の写しは入らない)
import type { TreeDoc } from "./tree-model";

const SLOT = "@anyEle";
/** 保存の名札 `<部位>/@anyEle<n>` */
export const eleSlotId = (head: string, n: number): string => `${head}${SLOT}${n}`;
const SLOT_RE = /([A-Za-z0-9_]+\/)@anyEle(\d+)/g;
const headOf = (modId: string): string => modId.slice(0, modId.indexOf("/") + 1);
const famOf = (modId: string): string => modId.slice(modId.indexOf("/") + 1);
const isEleId = (modId: string): boolean => ANY_ELE_FAMILIES.includes(famOf(modId));

type AimLike = { modId: string; anyEle?: number; eleOne?: boolean; via?: string };
/** 道の札・例のアイテムの札・↩ の行き先の札を書き換える */
function eachKey(rec: TreeDoc, f: (k: string) => string): void {
  for (const p of rec.picks ?? []) { p.at = f(p.at); if (p.back && p.back !== "match" && p.back !== "restart") p.back = f(p.back); }
  if (rec.examples) rec.examples = Object.fromEntries(Object.entries(rec.examples).map(([k, v]) => [f(k), v]));
}
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const isGoalAny = (a: AimLike): boolean => !!a.anyEle && !a.eleOne;

/** 保存の形 (toRecipeV1 の後) → 名札の形。「いずれか」の無い木はそのまま (同じ物を返す) */
export function toEleSlots(rec: TreeDoc): TreeDoc {
  if (!JSON.stringify({ ...rec, built: undefined, examples: undefined }).includes("\"anyEle\"")) return rec;
  const out = clone(rec), byId = new Map<string, number>();
  // 借りた modId → 番号 (完成形の札が先、無い番号 = 使い回しの札は手の ☑ から)
  const tags: Array<[string, number]> = [];
  for (const a of out.memoAims ?? []) if (isGoalAny(a) && isEleId(a.modId)) tags.push([a.modId, a.anyEle!]);
  const { memoAims: _m, ...rest } = out;
  eachAim(rest, (a: AimLike) => { if (isGoalAny(a) && isEleId(a.modId)) tags.push([a.modId, a.anyEle!]); });
  for (const [id, n] of tags) if (!byId.has(id) && ![...byId.values()].includes(n)) byId.set(id, n);
  if (!byId.size) return rec;
  eachAim(out, (a: AimLike) => { if (isGoalAny(a) && isEleId(a.modId)) a.modId = eleSlotId(headOf(a.modId), a.anyEle!); });
  const re = new RegExp(`(?<![A-Za-z0-9_/])(${[...byId.keys()].map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![A-Za-z0-9_])`, "g");
  eachKey(out, (k) => k.replace(re, (id) => eleSlotId(headOf(id), byId.get(id)!)));
  return out;
}

/** 名札の形 → 開いた木の形 (借りる元素へ戻す)。名札が無ければそのまま (同じ物を返す)。渡した物は書き換えない */
export function fromEleSlots<D extends TreeDoc>(rec: D): D {
  if (!JSON.stringify({ ...rec, built: undefined, builtZ: undefined }).includes(SLOT)) return rec;
  const out = clone(rec);
  // 完成形の元素を決めた狙いの元素 (冒涜で付ける物は除く = tidyGoals の数えない系統と同じ) を除いた火・冷気・雷の n 番目
  const plain = new Set((out.memoAims ?? []).filter((a) => !a.anyEle && a.via !== "desecrated" && isEleId(a.modId)).map((a) => famOf(a.modId)));
  const free = ANY_ELE_FAMILIES.filter((f) => !plain.has(f));
  const idOf = (head: string, n: number): string => `${head}${free[Math.min(n, free.length) - 1] ?? ANY_ELE_FAMILIES[0]}`;
  const back = (s: string): string => s.replace(SLOT_RE, (_x, head: string, n: string) => idOf(head, Number(n)));
  eachAim(out, (a: AimLike) => { if (a.modId.includes(SLOT)) a.modId = back(a.modId); });
  eachKey(out, back);
  return out;
}
