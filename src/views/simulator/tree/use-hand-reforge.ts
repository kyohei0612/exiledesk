/**
 * use-hand-reforge.ts — リフォージの手 (城塞の素材) のリフォージ先の ☑ (hand I2・hand I2a・hand I2b・hand I3、オーナー 12-17)。
 * 手の窓で素材を持った瞬間、カードの MOD の行に押せる札 (StageItemCard の rowToggles) を出す。既定は全部 ☑、人が外せる。カードを押すと手になる (I2a)。
 * 行はエンジンの markTargets のうち、フォージマーク・血の小瓶 = 完成形の狙いに当たらない MOD (I2)、アップグレード = 完成形の狙いだけ (I2b、既定は上げられる段のある狙い)。
 * ☑ は見本の行 (MOD の id → 素材) で持ち、手には外れは側・ネームドは MOD の印で渡す (I3、tree-reforge)。打てるか・行き先はエンジン (ジン部長 J1、I0)。
 * 素材を混ぜる (スイッチ fortressMix、progress/sim-fortress-next.md Q9 = ブラックの仮 12-18): 別の素材へ持ち替えると、新しい素材で印を付けられる行は新しい素材に替わり、
 * 付けられない行の印は前の素材のまま残る (手の印に `@mark:<英語名>`)。混ぜる時の手の素材 = 持っている素材で、乱数の素材 (フォージマーク・血の小瓶) を後に持つ
 */
import { computed, ref, watch, type Ref } from "vue";
import { allMods, modIdSet, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import { markNameOf } from "../../../services/craft-stage/apply-mark";
import { isFortressHand, isUpgradeHand, splitMark } from "../../../services/simulator/tree/tree-hands";
import { reforgeMarksOf, reforgeRows, reforgeTargets } from "../../../services/simulator/tree/tree-reforge";
import { reforgeBlockOf, reforgeOutcomesOf } from "../../../services/simulator/tree/tree-hand-core";
import type { Aim, Hand } from "../../../services/simulator/tree/tree-model";
import type { RowToggle } from "../../../components/for-share/item/stage-item-row-tag";
import { flag } from "../../../web/release-flags";
import { tr } from "../../../i18n/lang";

export function useHandReforge(data: () => PatchData | null, goals: () => readonly Aim[], aims: () => readonly Aim[], held: Ref<string | null>, item: Ref<StageItem | null>, current: () => Hand | null | undefined) {
  /** ☑ を出す行 (今持っている素材) */
  const choices = computed((): StageMod[] => {
    const d = data(), key = held.value, it = item.value;
    return d && key && it && isFortressHand(key) ? reforgeRows(d, goals(), it, key) : [];
  });
  const choiceIds = computed(() => modIdSet(choices.value.map((m) => m.modId)));
  /** ☑ した行 (MOD の id → 素材の鍵)。今の素材でない物は混ぜた手の前の素材 (fortressMix) */
  const picks = ref(new Map<string, string>());
  /** エンジンに渡すリフォージ先 (品の MOD の並びの順。手の素材と違う素材は @mark:) */
  const targetsOf = (m: ReadonlyMap<string, string>): string[] => { const it = item.value, key = held.value; return it ? allMods(it).flatMap((x) => { const by = m.get(x.modId); return !by ? [] : [by === key ? x.modId : `${x.modId}@${by}`]; }) : []; };
  /** 打てる = エンジンの行き先に打てた枝がある (上の段が無い・付く MOD が無いと void だけ、E-43) */
  const playable = (ts: readonly string[]): boolean => {
    const d = data(), it = item.value, key = held.value;
    const r = d && it && key ? reforgeOutcomesOf(d, it, key, ts) : null;
    return r === "tooMany" || (Array.isArray(r) && r.some((o) => !o.void));
  };
  /** 既定の ☑: アップグレード = 上げられる段のある狙い (I2b)、ほか = 全部 (I2) */
  const defaults = (): string[] => choices.value.map((m) => m.modId).filter((id) => !isUpgradeHand(held.value) || playable([id]));
  // 持ち替え・見本が替わったら既定に戻す。開いた手と同じ素材なら、その手のリフォージ先をこの見本の行に当てた物。
  // fortressMix: 同じ見本で素材だけ持ち替えた時は、新しい素材で付けられない行の前の印を残す
  watch([held, item], ([key, it], [wasKey, wasIt]) => {
    const c = current(), d = data();
    const back = c && d && it && c.currency === key && c.marks?.length ? reforgeTargets(d, aims(), it, c.marks) : null;
    const m = new Map<string, string>();
    if (back) { for (const t of back) { const [id, by] = splitMark(t); if (by || choiceIds.value.holds(id)) m.set(id, by ?? key!); } picks.value = m; return; }
    if (flag("fortressMix") && it === wasIt && wasKey && isFortressHand(wasKey) && isFortressHand(key)) for (const [id, by] of picks.value) if (!choiceIds.value.holds(id)) m.set(id, by);
    for (const id of defaults()) m.set(id, key!);
    picks.value = m;
  }, { immediate: true });
  /** 今の素材で ☑ した行 */
  const picked = computed(() => [...picks.value].filter(([, k]) => k === held.value).map(([id]) => id));
  /** 混ぜた手のほかの素材 (狙いの候補 hand I5 に足す) */
  const mix = computed(() => [...new Set([...picks.value.values()].filter((k) => k !== held.value))]);
  const on = computed(() => choices.value.length > 0 || (isFortressHand(held.value) && mix.value.length > 0));
  /** 手に渡すリフォージ先 (外れは側、ネームドは MOD。前の素材は @mark:) */
  const marks = computed((): string[] => { const d = data(), it = item.value, key = held.value; return d && it ? reforgeMarksOf(d, aims(), it, [...picks.value.keys()], (id) => { const by = picks.value.get(id); return by && by !== key ? by : null; }) : []; });
  function toggle(id: string): void {
    const m = new Map(picks.value), key = held.value;
    if (!key) return;
    if (m.get(id) === key || (m.has(id) && !choiceIds.value.holds(id))) m.delete(id); // 今の素材の印・今の素材で付けられない前の印は外す
    else if (choiceIds.value.holds(id)) m.set(id, key); // 付いていない・前の素材の印は今の素材に
    else return;
    picks.value = m;
  }
  /** カードの押せる札 (MOD → 札)。前の素材の印は札の説明に素材の名前 */
  const toggles = computed((): Map<string, RowToggle> | null => {
    if (!on.value) return null;
    // 札は押すと ☑ / ☐ が替わる選び (hand I2c。押してもその場では打たない = カードを押すと手になる、hand I2a)。前は「リフォージ」の字だけで、押すと打つボタンに見えた (猫ごたつさん 12-17 e5b548ab)
    const how = tr("押すと選ぶ / 外す。選んだらカードを押すとリフォージの手になる", "Click to select / deselect. Then click the card to make the reforge craft");
    const key = held.value, title = (isUpgradeHand(key) ? tr("リフォージで段を 1 つ上げて固定にする MOD", "Modifier to upgrade one tier and fracture at the Reforging Bench") : tr("リフォージで振り直して固定にする MOD (外れ MOD)", "Modifier to reroll and fracture at the Reforging Bench (miss mod)")) + tr(`。${how}`, `. ${how}`);
    const box = (on: boolean): string => (on ? "☑ " : "☐ ");
    const out = new Map<string, RowToggle>(choices.value.map((m) => { const by = picks.value.get(m.modId); return [m.modId, { text: box(by === key) + tr("リフォージ", "Reforge"), on: by === key, title: by && by !== key ? tr(`${markNameOf(by)} で印 (押すと ${markNameOf(key!)} に替える)`, `Marked with ${markNameOf(by)} (click to switch to ${markNameOf(key!)})`) : title }]; }));
    for (const [id, by] of picks.value) if (!out.has(id)) out.set(id, { text: box(true) + markNameOf(by), on: true, title: tr(`${markNameOf(by)} で印 (一緒にリフォージ。押すと外す)`, `Marked with ${markNameOf(by)} (reforged together; click to remove)`) });
    return out;
  });
  /** 打てない訳 (☑ が 0 = I2、エンジンの断り = I0、上げられる段・付く MOD が無い = エンジンの行き先が無い) */
  const why = computed((): string | null => {
    if (!on.value) return null;
    if (!picks.value.size) return tr("リフォージする MOD を 1 つ以上選ぶ", "Pick at least one modifier to reforge");
    const key = held.value;
    if (isUpgradeHand(key) && mix.value.some((k) => !isUpgradeHand(k))) return tr("混ぜる時はフォージマーク・血の小瓶を後に持つ (狙う MOD はその素材で選ぶ)", "When mixing, hold the Forgemark or Bloodvial last (targets are picked with it)");
    const d = data(), it = item.value, ts = targetsOf(picks.value), block = d && it && key ? reforgeBlockOf(d, it, key, ts) : null;
    if (block) return block;
    if (!playable(ts)) return isUpgradeHand(key) ? tr("選んだ MOD にこの品で上げられる段が無い", "A chosen modifier has no higher tier on this item") : tr("選んだ MOD の後に付く MOD がこの品に無い", "No modifier can roll for the chosen ones on this item");
    return null;
  });
  return { on, picked, marks, mix, toggle, toggles, why };
}
