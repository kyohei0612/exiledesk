/**
 * use-forge-rows.ts — アイテムのカードの MOD の行の、1.0 の印 (フォージマーク・ブラッドマーク) の見せ方 (M-18b、開発版 flag mark100)。
 * カードは for-share の StageItemCard の rowTags をそのまま使う (カードは触らない)。ゲームと同じ形 (オーナー 12-09「選んだMODが…フォージマークドの表示もそっくりまねて」):
 * 印の付いた MOD の行は、その行そのものが赤い帯の「FORGEMARKED」(ブラッドは BLOODMARKED、日本語でも英語のまま) に替わり、元の文は品から消える
 * (帯の色と字は CraftStage.vue の CSS。行の札の title が Forgemarked / Bloodmarked で始まるのを目印にする)。固定になった後は普通の固定の行。
 * 素材をアイテムに付けて選んでいる間 (forgeKey)、選べる行 (置き換える候補) の文をオレンジ、選べない行の文を灰色に (オーナー 12-09「置き換えるMODオレンジで表示してあげようか」)。
 * 品に付いたブラッド MOD (血の小瓶の専用 MOD、modId が BloodVial/ 始まり = isBloodMod) は、文の後ろに赤い札「ブラッド」(英語 Blood) を置く (選んでいる間の灰色の行では文の後ろの赤い字)
 * (ゲームの色は未公開なので色を替えず札にする。固定の行の色はそのまま残し、帯の行とも重ならない。ブラックの頼み 12-09)。
 */
import { computed } from "vue";
import { craftStage as s } from "../../state/craft-stage";
import { allMods, type StageMod } from "../../services/craft-stage/engine";
import { forgeCanPick, forgeKey, forgeToggle, isPendingMark } from "../../state/emulator/forge-pick";
import type { RowTag } from "../../components/for-share/item/stage-item-row-tag";
import { modText, tr } from "../../i18n/lang";
import { isBloodMod } from "../../services/craft-stage/blood-mods";

/** 選べない行の文の灰色 (r,g,b) */
const OFF_RGB = "120,118,112";
/** 選べる行 (置き換える候補) の文のオレンジ (r,g,b) */
const PICK_RGB = "255,150,60";
/** ブラッド MOD の札の色 (r,g,b、帯の赤より明るい血の赤) */
const BLOOD_RGB = "226,72,72";
/** 帯の字 (ゲームの英語のまま、日本語でも替えない。小さな大文字で出す = ゲームの FORGEMARKED の字の形) */
export const markWord = (m: StageMod): string => (m.mark === "bloodmark" ? "Bloodmarked" : "Forgemarked");

export function useForgeRows(onMiss: (reason: string) => void) {
  const mods = computed((): StageMod[] => (s.item.value ? allMods(s.item.value) : []));
  /** カードが知らせる鍵 (modId) から品の MOD へ */
  const byId = computed(() => new Map(mods.value.map((m): [string, StageMod] => [m.modId, m])));
  const rowTags = computed((): ReadonlyMap<string, RowTag> | null => {
    const out = new Map<string, RowTag>();
    for (const x of mods.value) {
      if (x.unrevealed) continue;
      if (isPendingMark(x)) {
        const tail = forgeKey.value ? tr("押すと外す", "click to unmark") : tr("リフォージで固定になる", "fixed on Reforge");
        out.set(x.modId, { text: markWord(x), replace: true, noTier: true, keepColor: true, tone: "warn", title: `${markWord(x)} — ${modText(x)} (${tail})` });
        continue;
      }
      const blood = isBloodMod(x.modId) ? { text: tr("ブラッド", "Blood"), rgb: BLOOD_RGB, title: tr("ブラッド MOD (血の小瓶の専用 MOD、重みは仮)", "Blood modifier (Bloodvial only, weight is provisional)") } : undefined;
      if (forgeKey.value && !forgeCanPick(x)) {
        out.set(x.modId, { text: modText(x), replace: true, tone: "info", rgb: OFF_RGB, title: tr("この MOD には印を付けられない", "This modifier can't be marked"), after: blood });
      } else if (forgeKey.value) {
        out.set(x.modId, { text: modText(x), replace: true, tone: "warn", rgb: PICK_RGB, title: tr("押すと印を付ける", "Click to mark"), after: blood });
      } else if (blood) {
        out.set(x.modId, { text: blood.text, tone: "bad", title: blood.title });
      }
    }
    return out.size ? out : null;
  });
  /** カードの MOD の行を押した (素材を付けた状態の時だけ受ける。true = 印の手で受けた) */
  function pick(modId: string): boolean {
    if (!forgeKey.value) return false;
    const x = byId.value.get(modId);
    const why = x ? forgeToggle(x) : null;
    if (why) onMiss(why);
    return true;
  }
  return { rowTags, pick };
}
