/**
 * use-hand-reforge.ts — リフォージの手 (城塞の素材) のリフォージ先の ☑ (hand I2・hand I2a・hand I2b・hand I3、オーナー 12-17)。
 * 手の窓で素材を持った瞬間、カードの MOD の行に押せる札 (StageItemCard の rowToggles) を出す。既定は全部 ☑、人が外せる。カードを押すと手になる (I2a)。
 * 行はエンジンの markTargets のうち、フォージマーク・血の小瓶 = 完成形の狙いに当たらない MOD (I2)、アップグレード = 完成形の狙いだけ (I2b、既定は上げられる段のある狙い)。
 * ☑ は見本の行 (MOD の id) で持ち、手には外れは側・ネームドは MOD の印で渡す (I3、tree-reforge)。打てるか・行き先はエンジン (ジン部長 J1、I0)
 */
import { computed, ref, watch, type Ref } from "vue";
import { modIdSet, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import { markReforgeBlock, markReforgeOutcomes } from "../../../services/simulator/sim-engine";
import { isFortressHand, isUpgradeHand } from "../../../services/simulator/tree/tree-hands";
import { reforgeMarksOf, reforgeRows, reforgeTargets } from "../../../services/simulator/tree/tree-reforge";
import type { Aim, Hand } from "../../../services/simulator/tree/tree-model";
import type { RowToggle } from "../../../components/for-share/item/stage-item-row-tag";
import { tr } from "../../../i18n/lang";

export function useHandReforge(data: () => PatchData | null, goals: () => readonly Aim[], aims: () => readonly Aim[], held: Ref<string | null>, item: Ref<StageItem | null>, current: () => Hand | null | undefined) {
  /** ☑ を出す行 */
  const choices = computed((): StageMod[] => {
    const d = data(), key = held.value, it = item.value;
    return d && key && it && isFortressHand(key) ? reforgeRows(d, goals(), it, key) : [];
  });
  const choiceIds = computed(() => modIdSet(choices.value.map((m) => m.modId)));
  /** 打てる = エンジンの行き先に打てた枝がある (上の段が無い・付く MOD が無いと void だけ、E-43) */
  const playable = (ids: readonly string[]): boolean => {
    const d = data(), it = item.value, key = held.value;
    const r = d && it && key ? markReforgeOutcomes(d, it, key, ids) : null;
    return r === "tooMany" || (Array.isArray(r) && r.some((o) => !o.void));
  };
  /** 既定の ☑: アップグレード = 上げられる段のある狙い (I2b)、ほか = 全部 (I2) */
  const defaults = (): string[] => choices.value.map((m) => m.modId).filter((id) => !isUpgradeHand(held.value) || playable([id]));
  const picked = ref<string[]>([]);
  // 持ち替え・見本が替わったら既定に戻す。開いた手と同じ素材なら、その手のリフォージ先をこの見本の行に当てた物
  watch([held, item], () => {
    const c = current(), d = data(), it = item.value;
    const back = c && d && it && c.currency === held.value && c.marks?.length ? reforgeTargets(d, aims(), it, c.marks) : null;
    picked.value = back ? back.filter((id) => choiceIds.value.holds(id)) : defaults();
  }, { immediate: true });
  const on = computed(() => choices.value.length > 0);
  /** 手に渡すリフォージ先 (外れは側、ネームドは MOD) */
  const marks = computed((): string[] => { const d = data(), it = item.value; return d && it ? reforgeMarksOf(d, aims(), it, picked.value) : []; });
  function toggle(id: string): void {
    if (!choiceIds.value.holds(id)) return;
    const s = new Set(picked.value);
    if (s.has(id)) s.delete(id); else s.add(id);
    picked.value = [...s];
  }
  /** カードの押せる札 (MOD → 札) */
  const toggles = computed((): Map<string, RowToggle> | null => {
    if (!on.value) return null;
    const sel = modIdSet(picked.value), title = isUpgradeHand(held.value) ? tr("リフォージで段を 1 つ上げて固定にする MOD", "Modifier to upgrade one tier and fracture at the Reforging Bench") : tr("リフォージで振り直して固定にする MOD (外れ MOD)", "Modifier to reroll and fracture at the Reforging Bench (miss mod)");
    return new Map(choices.value.map((m) => [m.modId, { text: tr("リフォージ", "Reforge"), on: sel.holds(m.modId), title }]));
  });
  /** 打てない訳 (☑ が 0 = I2、エンジンの断り = I0、上げられる段・付く MOD が無い = エンジンの行き先が無い) */
  const why = computed((): string | null => {
    if (!on.value) return null;
    if (!picked.value.length) return tr("リフォージする MOD を 1 つ以上選ぶ", "Pick at least one modifier to reforge");
    const d = data(), it = item.value, key = held.value, block = d && it && key ? markReforgeBlock(d, it, key, picked.value) : null;
    if (block) return block;
    if (!playable(picked.value)) return isUpgradeHand(key) ? tr("選んだ MOD にこの品で上げられる段が無い", "A chosen modifier has no higher tier on this item") : tr("選んだ MOD の後に付く MOD がこの品に無い", "No modifier can roll for the chosen ones on this item");
    return null;
  });
  return { on, picked, marks, toggle, toggles, why };
}
