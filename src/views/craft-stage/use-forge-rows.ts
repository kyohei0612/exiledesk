/**
 * use-forge-rows.ts — アイテムのカードの MOD の行に出す、1.0 の印 (フォージマーク・ブラッドマーク) の札 (M-18b、開発版 flag mark100)。
 * カードは for-share の StageItemCard の rowTags・rowToggles をそのまま使う (カードは触らない)。
 * 選べる MOD の行は橙の文、印が付くと行は濃い橙 + ◆ で、カードの下に赤〜橙の帯「FORGEMARKED」(bands、CraftStage.vue が出す)。
 * 素材を持っている間は、選べる MOD = 押せる「印」、選べない MOD = 薄い札。
 */
import { computed } from "vue";
import { craftStage as s } from "../../state/craft-stage";
import { allMods, type StageMod } from "../../services/craft-stage/engine";
import { forgeCanPick, forgeKey, forgeToggle, isPendingMark } from "../../state/emulator/forge-pick";
import type { RowTag, RowToggle } from "../../components/for-share/item/stage-item-row-tag";
import { modText, tr } from "../../i18n/lang";

/** ゲームの印の帯の橙 (r,g,b) */
const FORGE_RGB = "240,110,40";
/** 選べる行の文の橙 (印より明るい) */
const PICK_RGB = "255,160,80";

export function useForgeRows(onMiss: (reason: string) => void) {
  const mods = computed((): StageMod[] => (s.item.value ? allMods(s.item.value) : []));
  /** カードが知らせる鍵 (modId) から品の MOD へ */
  const byId = computed(() => new Map(mods.value.map((m): [string, StageMod] => [m.modId, m])));
  /**
   * 行の色 (オーナー 12-09「指定のMODをオレンジにして指定したらフォージマークドに代わる」):
   * 素材を持って選んでいる間 = 選べる行の文を橙。印が付いた行 = 橙の文 + 橙の ◆ (帯 = カードの下の FORGEMARKED がどの MOD の印かを示す)。
   * 固定になった後 = 文はフラクチャーの色のまま + 橙の ◆。選べない行は札「印」が薄いだけ (色は変えない)
   */
  const rowTags = computed((): ReadonlyMap<string, RowTag> | null => {
    const out = new Map<string, RowTag>();
    for (const x of mods.value) {
      if (x.unrevealed) continue;
      const can = !!forgeKey.value && forgeCanPick(x);
      if (!x.mark && !can) continue;
      const fixed = !!x.mark && !!x.fractured;
      const word = x.mark === "bloodmark" ? tr("ブラッドマーク", "BLOODMARKED") : tr("フォージマーク", "FORGEMARKED");
      const title = !x.mark ? tr("押すと印を付ける", "Click to mark") : fixed ? tr(`${word} で固定になった MOD`, `Fixed by ${word}`) : tr(`${word} (リフォージで固定になる。素材を持ってもう一度押すと外す)`, `${word} (fixed on Reforge; click again with the currency to unmark)`);
      out.set(x.modId, { text: modText(x), replace: true, tone: "warn", title, ...(fixed ? { keepColor: true } : { rgb: x.mark ? FORGE_RGB : PICK_RGB }), ...(x.mark ? { after: { text: "◆", rgb: FORGE_RGB, title } } : {}) });
    }
    return out.size ? out : null;
  });
  /** カードの下の帯 (ゲームの品の下の赤〜橙の「FORGEMARKED」)。品に印がある時だけ、印の種類ごとに 1 つ */
  const bands = computed((): string[] => {
    const kinds = new Set(mods.value.flatMap((m) => (m.mark ? [m.mark] : [])));
    return [...kinds].map((k) => (k === "bloodmark" ? tr("ブラッドマーク", "BLOODMARKED") : tr("フォージマーク", "FORGEMARKED")));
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
  return { rowTags, rowToggles, bands, pick };
}
