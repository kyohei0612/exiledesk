<script setup lang="ts">
/**
 * TreeRowBook.vue — 札の表の見本帳 (開発版だけ、?page=sim-tree&rowbook=1。段 1、12-03 夜。オーナー「機械的に管理しようルールを全て」)。
 * 表 tree-row-table の ROW_RULES の全部のマス (種類 × 場面) を、本物の箱のカード (StageItemCard) と本物の札の作り (tree-row-tags の cellTag) で 1 マス 1 枚描く。
 * 品の MOD は今開いている木の箱の見本から 1 つ借りる (無ければ「木を開いて」)。決まっていないマス (ask) は灰色で「決めて」。本番の入口には出さない (DEV_BUILD)
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import StageItemCard from "../../../components/for-share/item/StageItemCard.vue";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { applyCurrency, forceKey, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import { craftStage as s } from "../../../state/craft-stage";
import { DEV_BUILD } from "../../../web/release-flags";
import { CLASS_LABEL, ROW_CLASSES, ROW_NOTES, ROW_RULES, SCENE_LABEL, SCENES, cellLabel, type RowClass, type Scene } from "../../../services/simulator/tree/tree-row-table";
import { boxCardOf } from "./box-card";
import { cellTag, clashTag } from "./tree-row-tags";
import { useTree } from "./use-tree";

const on = ref(DEV_BUILD && typeof location !== "undefined" && new URLSearchParams(location.search).has("rowbook"));
const t = useTree();
/** 今の木の箱の見本から、✦・未発現でない MOD を 1 つ持つ品を借りる */
const base = computed((): { it: StageItem; m: StageMod; at: string } | null => {
  const d = s.data.value, doc = t.doc.value;
  if (!d || !doc) return null;
  for (const id of Object.keys(doc.boxes)) {
    const c = boxCardOf(d, doc, id);
    const m = c && [...c.item.prefixes, ...c.item.suffixes].find((x) => !x.fractured && !x.unrevealed);
    if (c && m) return { it: c.item, m, at: id };
  }
  return null;
});
/** マス 1 つの品 (MOD 1 つだけ) と札 */
function sampleOf(cls: RowClass, scene: Scene): { item: StageItem; tags: Map<string, RowTag> } | null {
  const b = base.value, d = s.data.value;
  if (!b || !d) return null;
  const m0: StageMod = { ...b.m, ...(cls === "veiled" ? { unrevealed: { floor: 1, altered: false, faction: null } } : {}) };
  const one: StageItem = { ...b.it, prefixes: m0.side === "suffix" ? [] : [m0], suffixes: m0.side === "suffix" ? [m0] : [] };
  // ✦ の場面 (fixed) はエンジンのフラクチャー (指名で付ける手の "f" = 付いている MOD を固定) で本物の ✦ にする (品の印を画面で立てない、G-40 H1)。未発現は固定できない (エンジンの答えのまま)
  const fx = scene === "fixed" ? applyCurrency(d, one, forceKey(m0.modId, null, "f"), () => 0) : null;
  const item: StageItem = fx?.applied ? fx.item : one, m = [...item.prefixes, ...item.suffixes][0] ?? m0;
  const tag = cellTag(d, t.doc.value, m, cls, scene, ROW_RULES[cls][scene], "見本帳", {
    it: item, at: b.at, text: cls === "anyOf" ? "火耐性 か 冷気耐性" : "いずれかの元素耐性 (例)", title: "見本帳", clash: () => clashTag("essence", item, false),
  });
  return { item, tags: new Map(tag ? [[m.modId, tag]] : []) };
}
const notesOf = (cls: RowClass, scene: Scene): string => ROW_NOTES.filter((n) => n.covers?.some(([cs, ss]) => cs.includes(cls) && ss.includes(scene))).map((n) => n.id).join("・");
const askN = computed(() => ROW_CLASSES.reduce((n, c) => n + SCENES.filter((sc) => ROW_RULES[c][sc].look === "ask").length, 0));
/** 表を窓の幅に合わせて縮める (横の送り棒を出さない。縦は送る) */
const wrap = ref<HTMLElement | null>(null), tbl = ref<HTMLElement | null>(null), fit = ref(1);
let natural = 0; // 縮める前の表の幅 (縮めた後に測ると縮んだ幅になるので、最初の 1 回だけ測る)
const refit = (): void => { natural ||= fit.value === 1 ? tbl.value?.scrollWidth ?? 0 : 0; const w = wrap.value?.clientWidth ?? 0; fit.value = w && natural ? Math.min(1, (w - 32) / natural) : 1; };
onMounted(() => { addEventListener("resize", refit); setTimeout(refit, 0); });
onBeforeUnmount(() => removeEventListener("resize", refit));
watch(base, () => nextTick(refit));
</script>

<template>
  <div v-if="on" ref="wrap" data-tree-row-book class="fixed inset-0 z-[90] overflow-y-auto overflow-x-hidden bg-[#0c0a08] p-4 text-[12px] text-stone-200">
    <div class="mb-3 flex items-center gap-3">
      <h2 class="text-[16px] font-bold">札の表の見本帳 (種類 {{ ROW_CLASSES.length }} × 場面 {{ SCENES.length }}、決めていないマス {{ askN }})</h2>
      <span class="text-stone-400">正は src/services/simulator/tree/tree-row-table.ts。紙は sim-rules-box.md の B 節 (台本で作る)</span>
      <button data-ui="tree-rowbook-close" type="button" class="ml-auto rounded border border-white/20 px-2 py-0.5" @click="on = false">閉じる</button>
    </div>
    <p v-if="!base" class="text-amber-300">木を開いてから見てください (品の MOD を箱の見本から借ります)</p>
    <table v-else ref="tbl" class="border-collapse" :style="{ zoom: fit }">
      <thead>
        <tr><th class="sticky left-0 bg-[#0c0a08] p-1 text-left">種類 \ 場面</th><th v-for="sc in SCENES" :key="sc" class="w-[196px] min-w-[196px] p-1 text-left align-bottom">{{ SCENE_LABEL[sc] }}<br><span class="text-stone-500">{{ sc }}</span></th></tr>
      </thead>
      <tbody>
        <tr v-for="c in ROW_CLASSES" :key="c" class="border-t border-white/10">
          <th class="sticky left-0 bg-[#0c0a08] p-1 text-left align-top">{{ CLASS_LABEL[c] }}<br><span class="text-stone-500">{{ c }}</span></th>
          <td v-for="sc in SCENES" :key="sc" :data-row-book-cell="`${c}×${sc}`" class="p-1 align-top" :class="ROW_RULES[c][sc].look === 'ask' ? 'bg-stone-700/60' : ''">
            <div class="mb-0.5 flex gap-1"><span :class="ROW_RULES[c][sc].look === 'ask' ? 'font-bold text-amber-300' : 'text-stone-300'">{{ cellLabel(ROW_RULES[c][sc]) }}</span><span class="ml-auto text-stone-500">{{ notesOf(c, sc) }}</span></div>
            <template v-if="!['base', 'keep', 'craftName', 'whittle', 'ask'].includes(ROW_RULES[c][sc].look)">
              <StageItemCard v-if="sampleOf(c, sc)" :row-group="null" :item="sampleOf(c, sc)!.item" :added="[]" :removed="[]" :holding="false" :flash-key="0" :width="186" compact mods-only :row-tags="sampleOf(c, sc)!.tags" />
            </template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
