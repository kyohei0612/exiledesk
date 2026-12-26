/**
 * game-names.ts — カレンシー・骨・エッセンス・お告げのゲーム内の日本語名 (エンジンの側。2026-10-20 手 2 で labels.ts から分けた)
 *
 * **訳さない。**名前はクライアントの日本語テーブルから取った物 (`price-keys.json` / `essence-keys.json` の `ja`) をそのまま出す
 * (訳して「黒血のお告げ」と書いた事故がある。ゲームの表記は「ブラックブラッドのお告げ」、オーナー指摘 2026-09-22)。
 * 値段の計算機の手の 1 行は labels.ts (開発部の境目)。
 */
import { desecrationBoneFor } from "../../vendor/poe2htc/engine/probability";
import type { ItemBase } from "../../vendor/poe2htc/engine/types";
import keys from "./price-keys.json";
import { ESSENCE_KEYS as ESSENCE_TABLE } from "./essence-key-table";
import type { GameName } from "./prices";
import { parseKey } from "../craft-stage/key";
import { inGroup } from "../mods/item-classes";

interface PriceKeys {
  currency: Record<string, GameName>;
  bones: Record<string, GameName>;
  omens: Record<string, GameName>;
}
const KEYS = keys as PriceKeys;
const ESSENCE_KEYS: Readonly<Record<string, GameName>> = ESSENCE_TABLE;

/**
 * 値段のキー → ゲーム内の日本語名。引けなければ null (キーのまま出さない)。
 *
 * 冒涜 (`desecrate` / `desecrate_ancient`) は**どの骨を食うかが装備の種別で決まる**ので
 * (武器 = 顎の骨 / 防具 = 肋骨 / 装飾品 = 鎖骨)、クラスが分かる時だけ骨の名前に解決する。
 * 上流の `pricesForBase` が値段に対してやっているのと同じ対応。
 */
/**
 * 部位 (category) → 骨の名前の表 (price-keys.json の bones) の鍵の頭。日本語・英語の名前と相場はみなここから引く (E-63)。
 * ウェイストーン (1.0) は上流の desecrationBoneFor に無い部位なので保存された背骨 (vertebrae) (12-26 ジン)
 */
export const boneKindOf = (category: string): string => (inGroup(category, "waystone") ? "vertebrae" : desecrationBoneFor(category));
/** 骨の手の鍵 (desecrate・desecrate_ancient ほか) の英語名。部位の骨に付ける (棚の相場の行を引く鍵と同じ) */
export function enOfBoneKey(key: string, category: string): string | null {
  const suffix = /^desecrate_(ancient|altered|gnawed)$/.exec(key)?.[1];
  const kind = boneKindOf(category);
  return KEYS.bones[suffix ? `${kind}_${suffix}` : kind]?.en ?? null;
}
export function jaOfPriceKey(key: string, cls?: ItemBase): string | null { // E-90・E-93 名前はデータの表から
  // ブリーチのエッセンスは essence-keys に無く、カレンシーの表にだけある (要望 ㉝ の 8: 手順の名前が "essence:breach" のままだった)
  // 鍵の読みは craft-stage/key.ts の parseKey 1 か所 (E-20a)
  const k = parseKey(key);
  if (k.type === "essence") return ESSENCE_KEYS[key]?.ja ?? KEYS.currency[key]?.ja ?? null;
  // 骨: 鍵の desecrate の後ろ (_ancient・_altered・_gnawed) を部位の骨の名前に付ける。部位 → 骨は上流の desecrationBoneFor のまま
  // (エンジンの骨の選び = resolveSpec の groupsFit は StageItem が要り、ここには部位 ItemBase しか無い。骨の名前の表を別に作らない)
  if (cls && k.type === "bone") return KEYS.bones[boneKindOf(cls.category) + key.slice("desecrate".length)]?.ja ?? null;
  return KEYS.currency[key]?.ja ?? KEYS.bones[key]?.ja ?? null;
}

/** お告げの id → ゲーム内の日本語名 */
export function jaOfOmen(omenId: string): string | null {
  return KEYS.omens[omenId]?.ja ?? null;
}
