/**
 * tree-ele-start.ts — 始まりの品の「いずれか」の MOD の元素を、木のエッセンスの手とぶつからない元素へ借り直す (sim-rules-start H9b、スイッチ eleStartFree)。
 * 要望 5e473b5c (猫ごたつさん 12-05)「いずれか耐性が付いた状態だと、火耐性のグレーターエッセンスが打てない」:
 * 「いずれか」の札は借りた元素 (空いた火 → 冷気 → 雷) の modId で始まりの品に実物として付くので、同じ系統のエッセンス (火耐性) をエンジンが正しく弾いていた (E-11a)。
 * ここは元素の候補ごとに始まりの品を作り、木のエッセンスの手が打てるか (エンジンの canUse) を数えて、打てない手が一番少ない元素を選ぶだけ (同じ数なら今の元素)。
 * 呼ぶのは tree-sample の startItemOf (見本・最終チェック・100 人回しで同じ品)
 */
import { mulberry32, type PatchData, type StageItem } from "../../craft-stage/engine";
import { flag } from "../../../web/release-flags";
import { fullExample, type RecipeExample } from "./tree-recipe-v1";
import { eleIdsOf, isEleMod, startEleClaim } from "./tree-ele-any";
import { canUse, startWith } from "./tree-hand-core";
import type { TreeDoc, TreeStart } from "./tree-model";

type StartMod = TreeStart["mods"][number];

/**
 * 保存の例のアイテム (URL・レシピから開いた木の examples) が、借り直した始まりの品と MOD が違う = 借り直す前の元素で古い (スイッチ eleStartFree の間だけ見る)。
 * 配置の見本 (tree-frame) は例を代表にするので、見ないと始まりが借りた火耐性のまま残り、火耐性のエッセンスが棚で灰色だった (要望 5e473b5c)
 */
export function eleExampleStale(start: StageItem, examples: Record<string, RecipeExample>, keys: ReadonlyMap<string, string>): boolean {
  if (!flag("eleStartFree")) return false;
  const e0 = examples[keys.get("start") ?? ""];
  if (!e0) return false;
  const ids = (it: StageItem): string => [...it.prefixes, ...it.suffixes].map((m) => m.modId).sort().join();
  return ids(fullExample(start, e0)) !== ids(start);
}
const memo = new Map<string, StartMod[]>();
const MEMO_MAX = 32;

/** 手の窓で持っているエッセンス (まだ木に置いていない手)。手の窓の見本・棚の灰色だけが木の写しに付けて渡す (withEleHeld)。保存しない */
type EleHeld = { eleHeld?: readonly { key: string; omens: string[] }[] };
/** 持っているエッセンスを数えた木の写し (エッセンスでない・「いずれか」の始まりが無い時は d のまま) */
export function withEleHeld(data: PatchData | null | undefined, d: TreeDoc, key: string | null | undefined, omens: readonly string[] = []): TreeDoc {
  if (!data || !key?.startsWith("essence") || !startEleClaim(data, d.memoAims ?? [], d.start?.mods ?? []).size) return d;
  return { ...d, eleHeld: [{ key, omens: [...omens] }] } as TreeDoc & EleHeld;
}
/** 木のエッセンスの手 (カレンシーの鍵とお告げ、重なりなし。手の窓で持っている物も) */
function essenceHands(d: TreeDoc): { key: string; omens: string[] }[] {
  const seen = new Map<string, { key: string; omens: string[] }>();
  for (const h of (d as TreeDoc & EleHeld).eleHeld ?? []) seen.set(`${h.key}|${[...h.omens].sort().join()}`, h);
  for (const b of Object.values(d.boxes)) { const h = b.hand; if (h?.currency.startsWith("essence")) seen.set(`${h.currency}|${[...h.omens].sort().join()}`, { key: h.currency, omens: [...h.omens] }); }
  return [...seen.values()];
}

/** 始まりの MOD (「いずれか」に取られた物の元素を借り直した物)。借り直しが要らなければ mods のまま */
export function eleStartMods(data: PatchData, d: TreeDoc, rarity: Parameters<typeof startWith>[3]["rarity"], mods: readonly StartMod[], runes?: readonly string[]): readonly StartMod[] {
  const hands = essenceHands(d);
  if (!hands.length) return mods;
  const claim = startEleClaim(data, d.memoAims ?? [], mods);
  if (!claim.size) return mods;
  const key = JSON.stringify([d.base, d.itemLevel, rarity, mods, runes ?? [], hands, [...claim.values()].map((g) => [g.modId, g.tier, g.eleSkip ?? []])]);
  const hit = memo.get(key);
  if (hit) return hit;
  let out = [...mods];
  for (const [m, g] of claim) {
    const i = out.indexOf(m);
    // 候補 = 今の元素を先に、ほかの始まりの MOD の元素と数えない系統 (元素を決めた狙い) を除いた火・冷気・雷
    const taken = new Set(out.filter((x, j) => j !== i && isEleMod(data, x.modId)).map((x) => data.mods.get(x.modId)?.family ?? ""));
    const cands = [m.modId, ...eleIdsOf(data, m.modId).filter((id) => id !== m.modId)].filter((id) => { const f = data.mods.get(id)?.family ?? ""; return !taken.has(f) && !(g.eleSkip ?? []).includes(f); });
    let best = m.modId, bestN = Infinity;
    for (const id of cands) {
      const tryMods = out.map((x, j) => (j === i ? { ...x, modId: id } : x));
      const s = startWith(data, d.base, d.itemLevel, { rarity, mods: tryMods, runes }, mulberry32(1));
      if (s.note) continue;
      const n = hands.filter((h) => canUse(data, s.item, h.key, h.omens)).length; // 打てない手の数 (canUse = 打てない訳、打てるなら null)
      if (n < bestN) { best = id; bestN = n; }
    }
    if (best !== m.modId) out = out.map((x, j) => (j === i ? { ...x, modId: best } : x));
  }
  memo.set(key, out);
  while (memo.size > MEMO_MAX) memo.delete(memo.keys().next().value as string);
  return out;
}
