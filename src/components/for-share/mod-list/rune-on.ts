/**
 * rune-on.ts — MOD 一覧の窓 (ModListWin) の「特殊 MOD (ルーン) オン / オフ」(U-12n、スイッチ runeMix)。
 * 窓の見る品にルーンを 1 つ差した形を作るだけ。差すのはエンジンの applyRune (E-75。差せない時はエンジンの訳)、窓の外の品・木は変えない。
 * オーナー 11-28「MOD一覧にカトラルーンとかの特殊モッドを見たい時に表示されないから、特殊MODONができるようにして要はルーンONOFFだね特殊もっど」
 */
import { applyRune, runeKeyForId } from "../../../services/craft-stage/stage-runes";
import { runeEnOf, runeJaOf } from "../../../services/craft-stage/mod-list";
import { stageRuneIds, type PatchData, type StageItem } from "../../../services/craft-stage/engine";
import { tr } from "../../../i18n/lang";

export interface RuneChip { id: string; label: string; item: StageItem | null; why: string | null }

/** その品で特殊 MOD を足すルーン (まだ差していない物) と、差した形の品 (差せなければ訳) */
export function runeChipsOf(data: PatchData | null, item: StageItem | null): RuneChip[] {
  if (!data || !item) return [];
  const on = stageRuneIds(item);
  return Object.keys(item.cls.pools.rune ?? {}).filter((id) => !on.includes(id)).map((id): RuneChip => {
    const ja = runeJaOf(id);
    const key = runeKeyForId(id);
    const r = key ? applyRune(item, key, data) : null;
    return { id, label: tr(ja, runeEnOf(ja)), item: r?.applied ? r.item : null, why: r?.applied ? null : (r?.reason ?? tr("ルーンが見つからない", "Rune not found")) };
  });
}
