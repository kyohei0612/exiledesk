/**
 * tree-attach.ts — 完成形の設定の「付ける」の付け方 3 択 (S-10b、10-31 オーナー決め 15)。
 * ふつう・フラクチャー・冒涜から選ぶ。フラクチャーは ✦ の印 (start F1)、冒涜は付け方の覚え (Aim.via) だけで木の判定には使わない。
 * エッセンスは付け方に出さない (エッセンスで付く MOD は「ふつう」で付ける。オーナー「エッセンスは関係ないね…付け方に表示はしなくていい」)。
 * 出ない付け方の訳は MOD の出どころ (一覧の行の群れ) から: 冒涜専用は骨だけ、クラフト MOD は骨・フラクチャーの外 (E-41・E-62・E-95)
 */
import { tr } from "../../../i18n/lang";
import { migrateStart, startRarity, type Aim, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { PatchData } from "../../../services/craft-stage/engine";
import { dropStartMod, genesisOn, isGenesisMod, putStartMod } from "../../../services/simulator/tree/tree-genesis";
import { dropFluxIfNone } from "../../../services/simulator/tree/tree-goal-flux";
import { sameModId } from "../../../services/craft-stage/engine";

/** start = 創生の樹の MOD の「ふつう」(S-08j2、スイッチ genesisStart): 狙い (ふつうと同じ) にしてスタートの ＋MOD にも入れる */
export type AttachWay = "normal" | "fracture" | "desecrated" | "start";
export const ATTACH_WAYS: readonly AttachWay[] = ["normal", "fracture", "desecrated"];
const GENESIS_WAYS: readonly AttachWay[] = ["start", "fracture", "desecrated"];
/** その行の付け方の並び (創生の樹など = special の行は「始まりに付ける」と ✦、S-08j2) */
export const waysOf = (group: string | undefined): readonly AttachWay[] => (genesisOn() && group === "special" ? GENESIS_WAYS : ATTACH_WAYS);
/** 付けた後のボタンの名前 (始まりに付けた物は「始まり」) */
export const wayTag = (w: AttachWay): string => wayName(w);

/** 付け方の名前 */
export const wayName = (w: AttachWay): string =>
  w === "start" || w === "normal" ? tr("ふつう", "Normal") : w === "fracture" ? tr("フラクチャー", "Fracture") : tr("冒涜", "Desecrate");

/** その狙いの付け方 (狙いでなければ null) */
export const wayOfAim = (a: Aim | undefined, group?: string): AttachWay | null => (!a ? null : a.fractured ? "fracture" : a.via === "desecrated" ? "desecrated" : genesisOn() && group === "special" ? "start" : "normal");

const isDesecratedGroup = (g: string | undefined): boolean => g === "desecrated" || g === "otherworldly";
const isEssenceGroup = (g: string | undefined): boolean => g === "essence" || g === "perfect_essence";

/** その行の MOD がその付け方で出ない訳 (出るなら null)。group は MOD 一覧の行の群れ */
export function wayBlock(group: string | undefined, w: AttachWay, g?: { genesis: boolean; baseOk: boolean; full?: boolean }): string | null {
  // (S-08j2) 始まりに付けるのは創生の樹の MOD を、創生の樹から出る部位に (指輪・アミュレット・帯・Grasping Mail、割れた湖の 8 ベースは外す)
  if (w === "start") return !g?.genesis ? tr("カレンシーでは付かない MOD (✦ フラクチャーだけ)", "Not from currency (Fracture only)") : !g.baseOk ? tr("創生の樹から出ない部位", "This base doesn't come from the Genesis Tree") : g.full ? tr("創生の樹の MOD は 5 つまで", "Up to 5 Genesis Tree mods") : null;
  // 創生の樹など (ベースの special の置き場) はカレンシーでは付かない。フラクチャーの印だけは前の「フラクチャー」ボタンと同じく付けられる
  if (group === "special" && w === "desecrated") return tr("創生の樹などの MOD は冒涜では付かない", "Genesis Tree mods don't come from Desecration");
  if (group === "special" && w !== "fracture") return tr("カレンシーでは付かない MOD (創生の樹など)", "Not from currency (Genesis Tree etc.)");
  // ブラッド MOD は血の小瓶のリフォージだけで付く (hand I8)。付けるのは「ふつう」= 木の血の小瓶の手で狙う
  if (group === "blood" && w !== "normal") return tr("ブラッド MOD は血の小瓶のリフォージでしか付かない", "Blood mods only come from a Bloodvial reforge");
  if (w === "normal") {
    if (isDesecratedGroup(group)) return tr("冒涜専用 MOD は骨でしか付かない", "Desecrated-only mods only roll from a Bone");
    return null;
  }
  if (w === "fracture") return isDesecratedGroup(group) ? tr("冒涜の MOD はフラクチャーできない", "Desecrated mods can't be Fractured") : null;
  return isEssenceGroup(group) ? tr("クラフト MOD は骨では付かない (骨は冒涜専用と一般 MOD)", "Crafted mods don't roll from a Bone (Bones give desecrated-only and normal mods)") : null;
}

/** その段以上をその付け方の狙いにする (段が違えば替える。✦ はフラクチャーの時だけ、via は冒涜の時だけ) */
export function attachIn(d: TreeDoc, modId: string, tier: number, w: AttachWay, data?: PatchData | null): void {
  const list = d.memoAims ?? [];
  let g = list.find((a) => sameModId(a.modId, modId) && !a.anyEle); // 「いずれかの元素耐性」(S-10h) は元素を決めた狙いと別
  if (!g) { g = { modId, tier }; list.push(g); }
  else if (g.tier !== tier) { g.tier = tier; delete g.values; }
  if (w === "fracture") g.fractured = true; else delete g.fractured;
  if (w === "desecrated") g.via = w; else delete g.via;
  d.memoAims = list;
  migrateStart(d);
  // ✦ の MOD はスタートの＋の MOD から外す (use-tree の toggleFracture と同じ)
  d.start!.mods = d.start!.mods.filter((m) => !list.some((a) => a.fractured && sameModId(a.modId, m.modId)));
  // (S-08j2) 始まりに付ける = スタートの ＋MOD にも同じ段で (品はレアから = startRarity の startHasGenesis)
  if (w === "start") d.start!.mods = putStartMod(d.start!.mods, modId, tier);
  d.start!.rarity = startRarity(d, data);
}

/** 狙いから外す */
export function detachIn(d: TreeDoc, modId: string, data?: PatchData | null): void {
  const all = d.memoAims ?? [], hit = all.find((a) => sameModId(a.modId, modId) && !a.anyEle) ?? all.find((a) => sameModId(a.modId, modId)), next = all.filter((a) => a !== hit); // 元素を決めた狙いを先に (S-10h)
  if (next.length) d.memoAims = next; else delete d.memoAims;
  dropFluxIfNone(d, !!hit?.flux); // (S-31k ⑥) フラックスを掛けた狙いを外したらフラックスも
  migrateStart(d);
  // (S-08j2) 創生の樹の MOD を外すとスタートの ＋ からも抜ける
  if (data && genesisOn() && isGenesisMod(data, modId)) d.start!.mods = dropStartMod(d.start!.mods, modId);
  d.start!.rarity = startRarity(d, data);
}

