/**
 * use-hand-reforge.ts — リフォージの手 (城塞の素材) のリフォージ先の ☑ (hand I2・hand I2a・hand I2b、オーナー 12-17)。
 * 手の窓で素材を持った瞬間、カードの MOD の行に押せる札 (StageItemCard の rowToggles) を出す。既定は全部 ☑、人が外せる。カードを押すと手になる (I2a)。
 * 候補はエンジンの markTargets、打てるか・行き先はエンジンの markReforgeOutcomes (ジン部長 J1、I0)。今はアップグレードの 3 品だけ
 * (I2b: 完成形の狙いだけ・既定の ☑ は上げられる段のある狙い)。フォージマーク・血の小瓶 (I2 = 完成形に無い MOD だけ) は次の段
 */
import { computed, ref, watch, type Ref } from "vue";
import { aimHits, modIdSet, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import { markTargets } from "../../../services/craft-stage/apply-mark";
import { markReforgeOutcomes } from "../../../services/simulator/sim-engine";
import { isUpgradeHand } from "../../../services/simulator/tree/tree-hands";
import type { Aim, Hand } from "../../../services/simulator/tree/tree-model";
import type { RowToggle } from "../../../components/for-share/item/stage-item-row-tag";
import { tr } from "../../../i18n/lang";

export function useHandReforge(data: () => PatchData | null, goals: () => readonly Aim[], held: Ref<string | null>, item: Ref<StageItem | null>, current: () => Hand | null | undefined) {
  /** 完成形の狙いに当たる MOD か (エンジンの aimHits。ティアは問わない = 低いティアの狙いを上げるのがアップグレード) */
  const isGoal = (m: StageMod): boolean => goals().some((a) => !a.anyEle && aimHits(m, { modId: a.modId, minTierIndex: 0 }));
  /** ☑ を出す行 (I2b: アップグレードは完成形の狙いだけ) */
  const choices = computed((): StageMod[] => {
    const key = held.value, it = item.value;
    if (!key || !it || !isUpgradeHand(key)) return [];
    return markTargets(it, key).filter(isGoal);
  });
  const choiceIds = computed(() => modIdSet(choices.value.map((m) => m.modId)));
  /** 打てる = エンジンの行き先に打てた枝がある (上の段が無いと不成立 = void だけ、E-43) */
  const playable = (ids: readonly string[]): boolean => {
    const d = data(), it = item.value, key = held.value;
    const r = d && it && key ? markReforgeOutcomes(d, it, key, ids) : null;
    return Array.isArray(r) && r.some((o) => !o.void);
  };
  /** 既定の ☑ = 上げられる段のある狙い */
  const defaults = (): string[] => choices.value.map((m) => m.modId).filter((id) => playable([id]));
  const picked = ref<string[]>([]);
  // 持ち替え・見本が替わったら既定に戻す。開いた手と同じ素材なら、その手のリフォージ先
  watch([held, item], () => { const c = current(); picked.value = c && c.currency === held.value && c.marks?.length ? c.marks.filter((id) => choiceIds.value.holds(id)) : defaults(); }, { immediate: true });
  const on = computed(() => choices.value.length > 0);
  function toggle(id: string): void {
    if (!choiceIds.value.holds(id)) return;
    const s = new Set(picked.value);
    if (s.has(id)) s.delete(id); else s.add(id);
    picked.value = [...s];
  }
  /** カードの押せる札 (MOD → 札) */
  const toggles = computed((): Map<string, RowToggle> | null => {
    if (!on.value) return null;
    const sel = modIdSet(picked.value), title = tr("リフォージで段を 1 つ上げて固定にする MOD", "Modifier to upgrade one tier and fracture at the Reforging Bench");
    return new Map(choices.value.map((m) => [m.modId, { text: tr("リフォージ", "Reforge"), on: sel.holds(m.modId), title }]));
  });
  /** 打てない訳 (☑ が 0 = I2、上げられる段が無い = エンジンの行き先が無い) */
  const why = computed((): string | null => (!on.value ? null : !picked.value.length ? tr("リフォージする MOD を 1 つ以上選ぶ", "Pick at least one modifier to reforge") : !playable(picked.value) ? tr("選んだ MOD にこの品で上げられる段が無い", "A chosen modifier has no higher tier on this item") : null));
  return { on, picked, toggle, toggles, why };
}
