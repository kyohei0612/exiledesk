/**
 * tree-start-choice.ts — ツリーへ行く時の始め方 (TreeStartAsk の中身、PC とスマホで共用。10-26 夜オーナー「OK それで作って」の最終形):
 * フラクチャーから = 1 つの MOD に ✦ (ほかの印は外す) + (a) フラクチャー済みから (fractured) / (b) 白から確定フラクチャーのコース + 費用 (four、木の始まりと費用は前の作り)。
 * 白ベースから = 印を全部外す (フラクチャー無し)。1 回の編集 (1 つ戻すで戻せる)
 */
import { aimKey, migrateStart, multiFracFixed, startRarity, type Aim, type StartFrom, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { sameModId } from "../../../services/craft-stage/engine";


/** 決める: key = ✦ にする狙い (aimKey。複数可 = null・空 = 白ベースから)、from = (a) / (b) */
export function applyStartChoice(d: TreeDoc, key: string | readonly string[] | null, from: StartFrom): void {
  const list: Aim[] = d.memoAims ?? [], keys = key == null ? [] : typeof key === "string" ? [key] : key;
  for (const a of list) { if (keys.includes(aimKey(a))) a.fractured = true; else delete a.fractured; }
  d.memoAims = list;
  migrateStart(d);
  // ✦ が 2 つ以上はフラクチャー済みからだけ (start F6、オーナー 12-18。migrateStart がそろえる)
  if (keys.length) { d.start!.from = multiFracFixed(d) ? "fractured" : from; delete d.start!.autoWhite; }
  d.start!.mods = d.start!.mods.filter((m) => !list.some((a) => a.fractured && sameModId(a.modId, m.modId)));
  d.start!.rarity = startRarity(d);
}
/** (S-13d) 「ノーマルから (MOD 無し)」: スタートの ＋MOD・外れ MOD・格の選びを空にする (ルーンは残す) */
export function clearStartMods(d: TreeDoc): void {
  migrateStart(d);
  d.start!.mods = [];
  delete d.start!.junk;
  delete d.start!.asRare;
  d.start!.rarity = startRarity(d);
}
/** スタートに付けた物があるか (＋MOD か外れ MOD) */
export const hasStartMods = (d: TreeDoc): boolean => !!d.start && (d.start.mods.length > 0 || !!d.start.junk?.prefix || !!d.start.junk?.suffix);
