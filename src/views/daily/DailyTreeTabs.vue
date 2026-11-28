<!--
  DailyTreeTabs.vue — 挑戦の木のタブ「ツリー①・②・③」(D-33b ①、スイッチ dailyTrees)。最初から 3 本。名前は番号のまま。消すボタンは無い。
  木の枠のすぐ上 (始め方の画面の時も出す = 始め方を選ぶ前の木から、ほかの木へ戻れる)。各タブに小さく 始め方の前 / 最終チェック済み の印。
  スイッチ dailyTopB の下 (D-40c ②⑤⑥): 道具の段の上の段へ移し、タブの右に ＋ (5 本まで増やす)、その右に「写す」(空いた木を選んで今の木を写す)。
  始め方の窓の間は木の画面が隠れるので、移さずにその場 (窓の上) に出す
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { tr } from "../../i18n/lang";
import type { TreeChoice } from "./daily-trees";
import { TREE_MAX } from "./daily-api";
import { flag, type Flag } from "../../web/release-flags";

const props = defineProps<{ choices: readonly TreeChoice[]; cur: number; over?: boolean; picking?: boolean }>();
const emit = defineEmits<{ go: [i: number]; add: []; copy: [i: number] }>();
const CIRCLED = "①②③④⑤";
const name = (i: number): string => tr(`ツリー${CIRCLED[i] ?? i + 1}`, `Tree ${i + 1}`);
const topB = flag("dailyTopB" as Flag);
/** ＋ を出すか (5 本まで、終わった挑戦には出さない) */
const canAdd = computed(() => topB && !props.over && props.choices.length < TREE_MAX);
/** 写す先 = 始め方の前の木。今の木が始め方の前なら写す物が無い */
const empties = computed(() => props.choices.filter((c) => !c.started && c.i !== props.cur).map((c) => c.i));
const curStarted = computed(() => !!props.choices.find((c) => c.i === props.cur)?.started);
const copyOpen = ref(false);
const copyBtn = ref<HTMLElement | null>(null), pop = ref<HTMLElement | null>(null);
/** 写す先の窓は道具の段の箱で切れないよう、挑戦の画面の箱へ移して「写す」の真下に置く */
const popAt = ref({ left: 0, top: 0 });
/** 置き場 = 挑戦の画面の箱 (倍率 zoom が掛かるので、画面の上の位置を箱の中の位置へ直す) */
const place = (): void => {
  const b = copyBtn.value, host = b?.closest<HTMLElement>("[data-daily-play]");
  if (!b || !host) return;
  const r = b.getBoundingClientRect(), h = host.getBoundingClientRect(), z = h.width / (host.offsetWidth || h.width) || 1;
  popAt.value = { left: Math.round((r.left - h.left) / z), top: Math.round((r.bottom - h.top) / z + 8) };
};
const shut = (e: Event): void => {
  if (e instanceof KeyboardEvent) { if (e.key === "Escape") copyOpen.value = false; return; }
  const t = e.target as Node;
  if (e.type === "pointerdown" && (copyBtn.value?.contains(t) || pop.value?.contains(t))) return;
  copyOpen.value = false; // 外を押した・送った・窓の幅が変わった
};
const EVS = ["pointerdown", "keydown", "scroll", "resize"] as const;
watch(copyOpen, (on) => { if (on) place(); for (const k of EVS) (on ? window.addEventListener : window.removeEventListener)(k, shut, true); });
onBeforeUnmount(() => { copyOpen.value = false; for (const k of EVS) window.removeEventListener(k, shut, true); });
watch(() => [props.cur, props.over, props.picking], () => { copyOpen.value = false; });
const copyTo = (i: number): void => { copyOpen.value = false; emit("copy", i); };
const addFromCopy = (): void => { copyOpen.value = false; emit("add"); };
</script>

<template>
  <!-- (D-40c、スイッチ dailyTopB) 道具の帯の枠の中の上の段へ移す (枠を上へ伸ばしてタブを入れる)。並びは daily-top-b.css の order。始め方の窓の間は移さない -->
  <Teleport defer to="[data-daily-play] [data-tree-head]" :disabled="!topB || !!picking">
  <div data-daily-tree-tabs class="daily-tree-tabs" :class="topB && picking ? 'daily-tree-tabs-solo' : ''" role="tablist" :aria-label="tr('挑戦のツリー', 'Challenge trees')">
    <button v-for="c in choices" :key="c.i" type="button" role="tab" class="g-tab daily-tree-tab" :class="c.i === cur ? 'on' : ''" :aria-selected="c.i === cur" :aria-label="topB ? name(c.i) : undefined" :data-daily-tree-tab="c.i" @click="emit('go', c.i)">
      <!-- (D-40c ②「鍛冶場の火」) 大きな刻印の数字 + 小さく「ツリー」。読み上げは aria-label の「ツリー①」 -->
      <template v-if="topB"><b class="dn" aria-hidden="true">{{ c.i + 1 }}</b><span class="dl" aria-hidden="true">{{ tr("ツリー", "Tree") }}</span></template>
      <span v-else>{{ name(c.i) }}</span>
      <small v-if="!c.started" class="daily-tree-tab-sub">{{ tr("始め方の前", "Not started") }}</small>
      <small v-else-if="c.ok" class="daily-tree-tab-sub daily-tree-tab-ok" data-daily-tree-tab-ok>{{ tr("✓ 最終チェック済み", "✓ Checked") }}</small>
    </button>
    <!-- (D-40c ⑤) ＋ でツリーを増やす。刻印の数字と同じ大きさ -->
    <button v-if="canAdd" type="button" class="daily-tree-add" data-daily-tree-add :aria-label="tr('ツリーを増やす', 'Add a tree')" :title="tr(`ツリーを増やす (${TREE_MAX} 本まで)`, `Add a tree (up to ${TREE_MAX})`)" @click="emit('add')"><b aria-hidden="true">＋</b></button>
    <!-- (D-40c ⑥) 写す = ＋ の右の帳面の札。押すと空いた木の数字を並べた小さな鉄の板 -->
    <div v-if="topB && !over" class="daily-tree-copy-wrap" data-daily-tree-copy-wrap>
      <button ref="copyBtn" type="button" class="daily-tree-copy" data-daily-tree-copy :disabled="!curStarted" :aria-expanded="copyOpen" aria-haspopup="true" :title="curStarted ? undefined : tr('始め方を選んだツリーだけ写せる', 'Only a started tree can be copied')" @click="copyOpen = !copyOpen">{{ tr("写す", "Copy") }}</button>
      <Teleport to="[data-daily-play]">
      <div v-if="copyOpen" ref="pop" class="daily-tree-copy-pop" data-daily-tree-copy-pop role="menu" :style="{ left: `${popAt.left}px`, top: `${popAt.top}px` }" :aria-label="tr(`${name(cur)} を写す先`, `Copy Tree ${cur + 1} to`)">
        <p class="cp-h">{{ tr(`${name(cur)} を写す先`, `Copy Tree ${cur + 1} to`) }}</p>
        <div v-if="empties.length" class="cp-row">
          <button v-for="i in empties" :key="i" type="button" role="menuitem" class="cp-to" :data-daily-tree-copy-to="i" :aria-label="name(i)" @click="copyTo(i)"><b aria-hidden="true">{{ i + 1 }}</b><span aria-hidden="true">{{ tr("ツリー", "Tree") }}</span></button>
        </div>
        <template v-else>
          <p class="cp-none" data-daily-tree-copy-none>{{ canAdd ? tr("空いたツリーが無い。＋ で増やすと写せる", "No empty tree. Add one with ＋ to copy.") : tr(`空いたツリーが無い (${TREE_MAX} 本まで)`, `No empty tree (up to ${TREE_MAX})`) }}</p>
          <button v-if="canAdd" type="button" role="menuitem" class="cp-add" data-daily-tree-copy-add @click="addFromCopy">{{ tr("＋ ツリーを増やす", "＋ Add a tree") }}</button>
        </template>
      </div>
      </Teleport>
    </div>
  </div>
  </Teleport>
</template>

<style scoped>
.daily-tree-tabs { display: flex; gap: 6px; margin: 0 0 6px; }
.daily-tree-tab { display: inline-flex; align-items: baseline; gap: 6px; min-height: 30px !important; padding: 0 12px !important; font-size: 13px !important; }
.daily-tree-tab-sub { font-size: 11px; opacity: 0.65; }
.daily-tree-tab-ok { color: var(--skin-title); opacity: 0.9; }
.daily-tree-tab.on .daily-tree-tab-sub { color: inherit; opacity: 0.8; } /* 今のタブは金の地なので字は地の色に合わせる */
</style>
