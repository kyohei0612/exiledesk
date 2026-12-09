/**
 * use-forge-rows.ts — アイテムのカードの MOD の行に出す、1.0 の印 (フォージマーク・ブラッドマーク) の札 (M-18b、開発版 flag mark100)。
 * カードは for-share の StageItemCard の rowTags・rowToggles をそのまま使う (カードは触らない)。
 * 印の付いた MOD (品の StageMod.mark) = 赤〜橙の「FORGEMARKED」の札 (ゲームの品の下の帯の色)。固定になった後も同じ札。
 * 素材を持っている間は、選べる MOD = 押せる「印」、選べない MOD = 薄い札。
 */
import { computed } from "vue";
import { craftStage as s } from "../../state/craft-stage";
import { allMods, type StageMod } from "../../services/craft-stage/engine";
import { forgeCanPick, forgeKey, forgeToggle, isPendingMark } from "../../state/emulator/forge-pick";
import type { RowTag, RowToggle } from "../../components/for-share/item/stage-item-row-tag";
import { tr } from "../../i18n/lang";

/** ゲームの印の帯の橙 (r,g,b) */
const FORGE_RGB = "240,110,40";

export function useForgeRows(onMiss: (reason: string) => void) {
  const mods = computed((): StageMod[] => (s.item.value ? allMods(s.item.value) : []));
  /** カードが知らせる鍵 (modId) から品の MOD へ */
  const byId = computed(() => new Map(mods.value.map((m): [string, StageMod] => [m.modId, m])));
  const rowTags = computed((): ReadonlyMap<string, RowTag> | null => {
    const out = new Map<string, RowTag>();
    for (const x of mods.value) {
      if (!x.mark) continue;
      const word = x.mark === "bloodmark" ? tr("ブラッドマーク", "BLOODMARKED") : tr("フォージマーク", "FORGEMARKED");
      const title = isPendingMark(x) ? tr("リフォージで固定になる (素材を持ってもう一度押すと外す)", "Fixed on Reforge (hold the currency and click again to unmark)") : tr("印で固定になった MOD", "Fixed by a mark");
      out.set(x.modId, { text: word, tone: "warn", rgb: FORGE_RGB, title, after: { text: `◆ ${word}`, rgb: FORGE_RGB, title } });
    }
    return out.size ? out : null;
  });
  const rowToggles = computed((): ReadonlyMap<string, RowToggle> | null => {
    if (!forgeKey.value) return null;
    const out = new Map<string, RowToggle>();
    for (const x of mods.value) {
      if (x.unrevealed) continue;
      const can = forgeCanPick(x), on = isPendingMark(x);
      out.set(x.modId, { text: on ? tr("印 ✓", "Marked ✓") : tr("印", "Mark"), on, disabled: !can, title: can ? (on ? tr("押すと印を外す", "Click to unmark") : tr("押すと印を付ける", "Click to mark")) : tr("この MOD には印を付けられない", "This modifier can't be marked") });
    }
    return out;
  });
  /** カードの MOD の行・札を押した (素材を使える時だけ受ける。true = 印の手で受けた) */
  function pick(modId: string): boolean {
    if (!forgeKey.value) return false;
    const x = byId.value.get(modId);
    const why = x ? forgeToggle(x) : null;
    if (why) onMiss(why);
    return true;
  }
  return { rowTags, rowToggles, pick };
}
