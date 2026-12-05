/** 一覧と詳細の選び: id で保つ (取り直しても同じ行)・前へ次へ・命令窓からの「この 1 件」・直している時は離れる前に確かめ */
import { computed, ref, watch, type Ref } from "vue";
import { app, type Section } from "./app";
import { leaveOk } from "./nav";

export function useSelection<T>(section: Section, items: Ref<T[]>, idOf: (x: T) => string, onMissing?: () => void) {
  const selectedId = ref<string | null>(null);
  const index = computed(() => items.value.findIndex((x) => idOf(x) === selectedId.value));
  const selected = computed<T | null>(() => (index.value >= 0 ? items.value[index.value] : null));

  // 選んだ物が絞り込みから消えたら、同じ位置の物か頭へ (取り直しでは id のまま保つ)
  let lastIndex = 0;
  watch(index, (i) => { if (i >= 0) lastIndex = i; });
  watch(items, (list) => {
    if (selectedId.value && list.some((x) => idOf(x) === selectedId.value)) return;
    const x = list[Math.min(lastIndex, list.length - 1)];
    selectedId.value = x ? idOf(x) : null;
  }, { immediate: true });

  async function select(id: string) {
    if (id === selectedId.value) return;
    if (!(await leaveOk())) return;
    selectedId.value = id;
  }
  const step = (d: number) => {
    const x = items.value[index.value + d];
    if (x) void select(idOf(x));
  };

  watch(() => app.jump, (j) => {
    if (!j || j.section !== section) return;
    if (!items.value.some((x) => idOf(x) === j.id)) onMissing?.();
    selectedId.value = j.id;
    app.jump = null;
  }, { immediate: true });

  return { selectedId, selected, index, select, next: () => step(1), prev: () => step(-1) };
}
