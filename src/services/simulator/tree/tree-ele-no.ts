/**
 * tree-ele-no.ts — 「いずれか」の番号の印 (S-10h2 ⑥、決め 4) の置き場。印は「品ごと」に持つ (品 → MOD → 番号)。
 * 前は MOD の物に直に書いていた。エンジンは消す手で残りの MOD の物をそのまま次の品へ渡すので、消去の後の品 (火が消えて冷気だけ) で冷気に ① を付けると、
 * 同じ冷気の物を持つ消去の前の品 (火 ① + 冷気 ②) の冷気も ① になり、② が冷気を取れずに外れに数えた = 2 つ目の当たりの箱の見本が「外れ 1」になり、
 * ② の付いた人が全員「行き先と中身が違います」で止まった (要望 c1fcd7c5、11-29)。品の間で印を渡すのは tree-miss の carryEleNos (中身の同じ MOD へ写す) だけ
 */
import { toRaw } from "vue";
import type { StageItem, StageMod } from "../../craft-stage/engine";

const NOS = new WeakMap<StageItem, WeakMap<StageMod, number>>();
const raw = <T extends object>(x: T): T => toRaw(x);

/** 品 item の中の MOD m の番号 (無ければ undefined) */
export const eleNoIn = (item: StageItem, m: StageMod): number | undefined => NOS.get(raw(item))?.get(raw(m));
/** 品 item の中の MOD m の番号を付ける (n = undefined で外す)。変わった時だけ true */
export function setEleNoIn(item: StageItem, m: StageMod, n: number | undefined): boolean {
  const it = raw(item), was = NOS.get(it)?.get(raw(m));
  if (was === n) return false;
  let w = NOS.get(it);
  if (!w) NOS.set(it, (w = new WeakMap()));
  if (n === undefined) w.delete(raw(m)); else w.set(raw(m), n);
  return true;
}
/** 品の鍵 (itemKeyOf) に足す印の並び (印の無い品は ""。前は MOD の物の印が JSON に入って鍵が分かれていたのと同じ分け方) */
export function eleNoSig(item: StageItem): string {
  const w = NOS.get(raw(item));
  if (!w) return "";
  const s = [...item.prefixes, ...item.suffixes].map((m) => w.get(raw(m)) ?? "").join(".");
  return /\d/.test(s) ? `|e:${s}` : "";
}
