/**
 * unit-memory.ts — ヴァールの天秤 (Web) の「直す」で選んだ単位を、ページの中で覚える (U-49g、12-22 オーナーの確かめで見つかった)
 * 前は単位を部品の中 (MoneyCell の ref・StepPrices の ref) に置いていたので、収支を畳む・タブを替えると部品が作り直されて
 * 単位が消え、打った値が適正 (神) の形に戻って見えた。ここは行の鍵 (data-ui の頭) → 単位 と、畳む欄の開き具合だけで、ページを閉じると消える (ブラウザに残す物はジェム部長の vaal-memory だけ)
 */
import { computed, ref, type WritableComputedRef } from "vue";
import type { DisplayCurrency } from "../../state/display-currency";

const picked = ref<Record<string, DisplayCurrency>>({});
/** 畳む欄の開き具合 (鍵 → 開いているか)。素材の単価・前提の「直す」(12-22 総当たり J: タブから戻ると閉じていた) */
const opened = ref<Record<string, boolean>>({});

/** 開き具合を ref の形で (はじめは閉じる)。v-if・@click でそのまま使える */
export function openOf(key: string): WritableComputedRef<boolean> {
  return computed({
    get: () => opened.value[key] === true,
    set: (v: boolean) => {
      opened.value = { ...opened.value, [key]: v };
    },
  });
}

/** 覚えた単位 (無ければ null = 適正) */
export function unitOf(key: string): DisplayCurrency | null {
  return picked.value[key] ?? null;
}
/** 単位を覚える (null で消す = 適正に戻す) */
export function setUnitOf(key: string, c: DisplayCurrency | null): void {
  const next = { ...picked.value };
  if (c == null) delete next[key];
  else next[key] = c;
  picked.value = next;
}
