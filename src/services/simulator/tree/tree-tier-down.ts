/**
 * tree-tier-down.ts — 完成形の段を下げる (S-10f、スイッチ tierDown、11-13 オーナー「ティア下げなあかんな」「一旦作って見せて」)。
 * 完成形のカードの段の札から下限を選ぶと、完成形の狙い・木の当たりの箱の段・残す MOD の段を一緒に下げる。
 * オーブ (高貴の上級・完全など) は自動で替えない (11-13 オーナー「今のオーブで出なかったら注意書きでオーブのおすすめ」「変更加えたオーブだけいじったらええ」):
 * 今のオーブの段の下限 (E-11d、エンジンの orbFloor) では狙いの下限の段が出ない手だけを orbMisfits で拾い、画面が「オーブをどうしますか」とおすすめを出す。
 * ✦ (フラクチャーの印) の MOD は木 (3) では下げない。2 完成の MOD の画面のティア調整 (frac) では ✦ も下げ、そこで決めた段がフラクチャーの候補の下限になる
 * (11-13 オーナー「フラクチャーMODが複数ついた場合もう最初のベース決めの次MOD選びの段階でティア調整ボタンは配置しておくべき」)。
 * 上げ直しはスイッチ tierUp の間だけ (S-10f2、引数 up)。
 */
import { orbFloor, parseKey, type OrbStrength, type PatchData } from "../../craft-stage/engine";
import { sameAimMod } from "./tree-hand-core";
import type { Aim, TreeDoc } from "./tree-model";
import { sampleOf } from "./tree-sample";

/** 強い順 (下限の高い順) */
const STRONG_FIRST: readonly OrbStrength[] = ["perfect", "greater", "base"];

/** 鍵 → 種類と強さ (エンジンの parseKey。exalt_perfect → exalt / perfect)。オーブでない鍵は null */
function splitOrb(key: string): { kind: string; s: OrbStrength } | null {
  const k = parseKey(key);
  return k.type === "currency" ? { kind: k.kind, s: k.strength } : null;
}
/** オーブの段の下限 (MOD レベル、エンジンの orbFloor)。下限の無い物は 0 */
const floorOf = (key: string): number => { const o = splitOrb(key); return o ? orbFloor(o.kind, o.s) : 0; };

/** 段 (T 何以上) の MOD レベル。tiers は下の段から並ぶ (T1 = 最後) */
export const tierLevel = (data: PatchData, a: Aim): number => { const ts = data.mods.get(a.modId)?.tiers ?? []; return ts[ts.length - a.tier]?.ilvl ?? 0; };

/** 下限の段 (MOD レベル level) が出るオーブのうち一番強い物 (おすすめ)。今の物で出るなら今の物 */
export function fitOrb(key: string, level: number): string {
  const o = splitOrb(key);
  if (!o || orbFloor(o.kind, o.s) <= level) return key;
  const to = STRONG_FIRST.find((s) => orbFloor(o.kind, s) <= level) ?? "base";
  return to === "base" ? o.kind : `${o.kind}_${to}`;
}

/** 札の MOD (modId) が狙い a と同じ MOD か (sameAimMod を通す。画面が MOD を直に比べない)*/
export const isAimMod = (data: PatchData, a: Aim, modId: string): boolean => sameAimMod(data, { modId, tier: a.tier }, a);

/** 段を下げられるか (完成形の狙いで ✦ の印が無い。同じ MOD の ✦ 側があっても下げない = 2 つ持ちは後) */
export const canLowerGoal = (data: PatchData, doc: TreeDoc, goal: Aim): boolean =>
  !goal.fractured && !(doc.memoAims ?? []).some((a) => a.fractured && sameAimMod(data, a, goal));

/**
 * 完成形の狙い from を to (同じ MOD の下の段。to.tier > from.tier) に下げる。
 * 書き換える物: 完成形の狙い (貼り付けの値は外す)・当たりの箱の段 (aim と anyOf)・残す MOD (keep)。オーブは触らない (orbMisfits)。
 * 段を上げる・✦ の MOD は何もしない (false)。frac = 2 完成の MOD の画面から (✦ の MOD も下げる、✦ の印は残す)
 */
/** 貼り付けの値を外した狙い (✦ の印などほかはそのまま) */
const noValues = (a: Aim): Aim => { const { values: _v, ...rest } = a; return rest; };
export function lowerGoalTier(data: PatchData, d: TreeDoc, from: Aim, to: Aim, frac = false, boxOk?: (boxId: string) => boolean, up = false): boolean {
  // up = 上げ直しも受ける (S-10f2、スイッチ tierUp。同じ段は何もしない)
  if ((up ? to.tier === from.tier : to.tier <= from.tier) || (!frac && !canLowerGoal(data, d, from))) return false;
  const same = (a: Aim): boolean => sameAimMod(data, a, from);
  const down = (a: Aim): Aim => (same(a) && (frac || !a.fractured) ? { ...a, modId: to.modId, tier: to.tier } : a);
  d.memoAims = (d.memoAims ?? []).map((a) => (same(a) && (frac || !a.fractured) ? { ...noValues(a), modId: to.modId, tier: to.tier } : a));
  for (const b of Object.values(d.boxes)) {
    if (boxOk && !boxOk(b.id)) continue;
    if (b.aim) b.aim = down(b.aim);
    if (b.anyOf) b.anyOf = b.anyOf.map(down);
    if (b.hand?.keep) b.hand.keep = b.hand.keep.map(down);
  }
  return true;
}

/**
 * 当たりの箱 (と残す MOD を持つ手の箱) が固定の後か = その手を打つ前の品 (見本) に ✦ が付いているか (start E14 の当たりの札の段の分け方と同じ)。
 * 2 つ持ちで段を下げる時、✦ 側は固定の前の箱だけ・普通側は固定の後の箱だけを下げるのに使う。書き換える前に全部の箱で 1 回ずつ取る (prime)
 */
export function fixedAfter(data: PatchData, d: TreeDoc): (boxId: string) => boolean {
  const memo = new Map<string, boolean>();
  const of = (id: string): boolean => {
    let v = memo.get(id);
    if (v === undefined) {
      const b = d.boxes[id], at = b?.hand ? id : b?.parent; // 手の箱 (残す MOD) はその箱の品、結果の箱は親の品
      const it = at ? sampleOf(data, d, at, 1).item : null;
      v = !!it && [...it.prefixes, ...it.suffixes].some((m) => m.fractured);
      memo.set(id, v);
    }
    return v;
  };
  for (const id of Object.keys(d.boxes)) of(id);
  return of;
}
/**
 * ✦ の印の狙いの普通側の段 (固定されなかった時に要る段) を to に下げる (start E14、スイッチ fracDual)。
 * 完成形の狙いの plainTier と、固定の後の当たりの箱・残す MOD の段も一緒に下げる (11-13 オーナー「一括やから変えるで」)。after = 書き換える前に作った fixedAfter
 */
export function lowerPlainTier(data: PatchData, d: TreeDoc, goal: Aim, to: number, after: (boxId: string) => boolean = fixedAfter(data, d), up = false): boolean {
  const now = goal.plainTier ?? goal.tier;
  if (!goal.fractured || (up ? to === now : to <= now)) return false;
  d.memoAims = (d.memoAims ?? []).map((a) => (a.fractured && sameAimMod(data, a, goal) ? { ...a, plainTier: to } : a));
  // 下げ = to より上の段の札を to へ。上げ (S-10f2) = 今の段から to より下の札を to へ (今の段より緩く置いた札は触らない)
  const move = (t: number): boolean => (to > now ? t < to : t > to && t <= now);
  const down = (a: Aim): Aim => (sameAimMod(data, a, goal) && move(a.tier) ? { ...a, tier: to } : a);
  for (const b of Object.values(d.boxes)) {
    if (!after(b.id)) continue;
    if (b.aim) b.aim = down(b.aim);
    if (b.anyOf) b.anyOf = b.anyOf.map(down);
    if (b.hand?.keep) b.hand.keep = b.hand.keep.map(down);
  }
  return true;
}
/** 2 つ持ちで ✦ 側だけ下げる時、普通側を今の段に留める (plainTier が無いと ✦ 側に付いて下がるため) */
export function pinPlainTier(data: PatchData, d: TreeDoc, goal: Aim): void {
  d.memoAims = (d.memoAims ?? []).map((a) => (a.fractured && a.plainTier == null && sameAimMod(data, a, goal) ? { ...a, plainTier: a.tier } : a));
}

/** 今のオーブでは狙いの下限の段が出ない手 (box = 手の箱、aim = 出ない狙い、level = その段の MOD レベル、to = おすすめのオーブ) */
export interface OrbMisfit { box: string; currency: string; aim: Aim; level: number; to: string }
/** その MOD (goal と同じ MOD) を当たりの箱に持つ手のうち、オーブの段の下限が狙いの段の MOD レベルを超える物 */
export function orbMisfits(data: PatchData, d: TreeDoc, goal: Aim): OrbMisfit[] {
  const out: OrbMisfit[] = [];
  for (const b of Object.values(d.boxes)) {
    if (!b.hand || !floorOf(b.hand.currency)) continue;
    const aims = b.outs.flatMap((id) => { const c = d.boxes[id]; return c ? [...(c.aim ? [c.aim] : []), ...(c.anyOf ?? [])] : []; }).filter((a) => sameAimMod(data, a, goal));
    // 一番下の段 (一番低い MOD レベル) で見る
    const low = aims.map((a) => ({ a, level: tierLevel(data, a) })).sort((x, z) => x.level - z.level)[0];
    if (low && floorOf(b.hand.currency) > low.level) out.push({ box: b.id, currency: b.hand.currency, aim: low.a, level: low.level, to: fitOrb(b.hand.currency, low.level) });
  }
  return out;
}
