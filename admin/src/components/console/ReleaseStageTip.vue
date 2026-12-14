<script setup lang="ts">
/**
 * 出しの帯の段の箱の吹き出し (Y-117)。その段で通る物・確かめる物を 1 行ずつ: 様子の印 + 何を確かめるか (決まりの番号) + 数字。
 *   行は scripts/admin/release-steps.mjs が出しの台本から機械で作る (ここに一覧を持たない)。
 *   窓の外に出ない: 横は窓の内に寄せ、下に入らなければ上に出す。高さが足りない時は中で巻く。
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { RelItem, RelPct, RelStage } from "../../api/types";

const props = defineProps<{ stage: RelStage; items: RelItem[]; pct?: RelPct | null; anchor: HTMLElement; pinned: boolean }>();
const el = ref<HTMLElement | null>(null);
const pos = ref({ left: 0, top: 0, ready: false });

const MARK = { done: "✓", run: "↻", wait: "○", fail: "✕", skip: "−" } as const;
const STATE_JA = { done: "通った", run: "回している", wait: "まだ", fail: "止まり", skip: "飛ばした" } as const;
const hm = (t: number) => new Date(t).toTimeString().slice(0, 5);
/** 段の始めと終わりの時刻 (記録から、scripts/admin/release-pre.mjs)。回している段は「〜 今」 */
const span = () => { const s = props.stage; if (s.from == null || s.state === "wait" || s.state === "skip") return ""; return `${hm(s.from)}〜${s.to != null ? hm(s.to) : "今"}`; };
const STAGE_JA = { wait: "まだ", run: "今ここ", done: "済み", skip: "この出しでは無い段", fail: "止まった" } as const;

function place() {
  const t = el.value;
  if (!t) return;
  const a = props.anchor.getBoundingClientRect();
  const w = t.offsetWidth, h = t.offsetHeight, vw = window.innerWidth, vh = window.innerHeight, pad = 8;
  const left = Math.min(Math.max(pad, a.left), Math.max(pad, vw - w - pad));
  let top = a.bottom + 6;
  if (top + h > vh - pad) top = Math.max(pad, a.top - h - 6);
  pos.value = { left, top, ready: true };
}
onMounted(() => { nextTick(place); window.addEventListener("resize", place); });
onBeforeUnmount(() => window.removeEventListener("resize", place));
watch(() => [props.stage.id, props.items], () => nextTick(place), { deep: true });
</script>

<template>
  <Teleport to="body">
    <div :id="`relb-tip-${stage.id}`" ref="el" class="reltip" role="tooltip" :style="{ left: `${pos.left}px`, top: `${pos.top}px`, visibility: pos.ready ? 'visible' : 'hidden' }">
      <div class="th"><b>{{ stage.ja }}</b><span :class="`s-${stage.state}`">{{ STAGE_JA[stage.state] }}</span><span v-if="span()" class="n">{{ span() }}</span><span v-if="pct?.m && stage.state !== 'skip'" class="n">{{ pct.n }} / {{ pct.m }} {{ pct.by }}<b v-if="pct.pct != null" class="pc"> · {{ pct.pct }}%</b></span><span v-else class="n">{{ items.length }} 行{{ stage.state === "run" || stage.state === "fail" ? " · % は数えられない段" : "" }}</span></div>
      <ul v-if="items.length">
        <li v-for="(it, i) in items" :key="i" :class="`s-${it.state}`">
          <i class="mk" :title="STATE_JA[it.state]" :aria-label="STATE_JA[it.state]">{{ MARK[it.state] }}</i>
          <span class="tx"><span class="lb">{{ it.label }}</span><span v-if="it.rule" class="rule"> ({{ it.rule }})</span><span v-if="it.note" class="nt">{{ it.note }}</span><span v-for="(h, j) in it.history ?? []" :key="j" class="hs">{{ h }}</span></span>
        </li>
      </ul>
      <p v-else class="empty">この段の中身の記録がまだありません</p>
      <div class="tf">{{ pinned ? "固定中 · もう一度押すか Esc で閉じる" : "押すと固定" }} · ✓ 通った ↻ 回している ○ まだ ✕ 止まり − 飛ばした</div>
    </div>
  </Teleport>
</template>

<style scoped>
.reltip { position: fixed; z-index: 60; width: max-content; max-width: min(640px, calc(100vw - 16px)); max-height: calc(100vh - 16px); overflow: auto; padding: 8px 10px 6px; background: #14161b; border: 1px solid rgba(255, 179, 71, .55); box-shadow: 0 8px 28px rgba(0, 0, 0, .55); color: var(--ui-ink); font-size: 12px; line-height: 1.45; }
.th { display: flex; align-items: baseline; gap: 8px; padding-bottom: 5px; margin-bottom: 4px; border-bottom: 1px dashed var(--ui-line, rgba(255, 255, 255, .15)); }
.th b { color: var(--ui-ink-hi); font-size: 13px; }
.th .pc { color: var(--ui-ink-hi); }
.th .n { margin-left: auto; color: var(--ui-ink-2); font: 11px var(--ui-mono); }
ul { margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: 16px minmax(0, 1fr); gap: 4px; padding: 2px 0; }
.mk { font-style: normal; font-weight: 700; text-align: center; }
.tx { min-width: 0; overflow-wrap: anywhere; }
.lb { color: var(--ui-ink-hi); }
.rule { color: var(--ui-ink-2); font-size: 11.5px; }
.nt { display: block; color: var(--ui-ink-2); font-size: 11.5px; }
.nt::before { content: "└ "; opacity: .5; }
.hs { display: block; color: var(--ui-warn); font-size: 11.5px; opacity: .9; }
.hs::before { content: "経緯 "; font-size: 10px; opacity: .7; }
.s-done .mk, .th .s-done { color: var(--ui-ok); }
.s-run .mk, .th .s-run { color: var(--ui-warn); }
.s-fail .mk, .th .s-fail { color: var(--ui-err); }
.s-fail .nt { color: var(--ui-err); }
.s-wait .mk, .s-skip .mk, .th .s-wait, .th .s-skip { color: var(--ui-ink-2); }
.s-wait .lb, .s-skip .lb { color: var(--ui-ink-2); }
.s-skip .lb { text-decoration: line-through; }
.empty { margin: 0; color: var(--ui-ink-2); }
.tf { margin-top: 5px; padding-top: 4px; border-top: 1px dashed var(--ui-line, rgba(255, 255, 255, .15)); color: var(--ui-ink-2); font-size: 10.5px; }
</style>
