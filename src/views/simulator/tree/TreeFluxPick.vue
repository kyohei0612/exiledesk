<!--
  TreeFluxPick.vue — 完成形の MOD を決めるページの段の行の「フラックス」(S-31k ①、スイッチ fluxBtn)。
  オーナー 11-26「単純にフラックス効くMODにつけるボタンにフラックスってボタンも一緒に表示してポップアップでフラックス選ぶ形にしようか」。
  耐性フラックスで変わる MOD の段だけ「付ける」の隣に出す (変わるかはエンジンで打った形 = tree-goal-flux の fluxKeysOf)。
  押すと小窓でその MOD を変えるフラックスだけを出し、選ぶとその段を狙いに付けて (付いていれば付け方はそのまま) 完成形のフラックス (TreeDoc.goalFlux、1 つだけ) にする。
  小窓の置き方・閉じ方は TreeAttachPick と同じ
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { tr } from "../../../i18n/lang";
import type { Aim } from "../../../services/simulator/tree/tree-model";
import { craftStage as s } from "../../../state/craft-stage";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { flag, type Flag } from "../../../web/release-flags";
import { fluxKeysOf, goalFluxOf } from "../../../services/simulator/tree/tree-goal-flux";
import { toCss } from "../../../utils/zoom";
import { useDismiss } from "../../../utils/use-dismiss";
import Icon from "../../../components/ui/Icon.vue";
import { attachIn, wayOfAim } from "./tree-attach";
import { useTree } from "./use-tree";
import type { useEleFold } from "./use-ele-fold";
import { simOp } from "../../../web/track";

const props = defineProps<{ modId: string; tier: number; rank: string; /** 狙いの組に足せない訳 (tree-goal-cap) */ block: string | null; /** この MOD の今の狙い (段は別でもよい) */ aim?: Aim;
  /** 「いずれかの元素耐性」の行 (S-10h) の時: 狙いはその置いた 1 本目、付けるのは ef.setWay (modId は先頭の元素 = 完成形に置く MOD) */ ef?: ReturnType<typeof useEleFold> }>();
const t = useTree();
const aimNow = computed((): Aim | undefined => (props.ef ? props.ef.placed.value[0] : props.aim));
const blockIn = computed((): string | null => (props.ef ? (props.ef.room.value < 1 ? tr("サフィックスの空きが無い", "No free suffix slot") : null) : props.block));
/** この段を変えるフラックス (スイッチ goalFlux・fluxBtn、完成形がレアの時だけ) */
const keys = computed((): string[] => {
  const d = s.data.value, doc = t.doc.value;
  if (!flag("goalFlux") || !flag("fluxBtn" as Flag) || !d || t.goalRarity.value !== "rare") return [];
  return fluxKeysOf(d, doc.base, doc.itemLevel, props.modId, props.tier);
});
const chosen = computed(() => goalFluxOf(t.doc.value));
/** この段が狙いで、完成形のフラックスがこの MOD を変える (= ボタンに選んだフラックスを出す) */
/** この段が今の狙いの段 */
const aimed = computed(() => aimNow.value?.tier === props.tier);
const here = computed(() => aimed.value && !!chosen.value && keys.value.includes(chosen.value));
/** 選べない訳: フラクチャーした MOD は変わらない (E-22a)・狙いに足せない */
const blockNow = computed((): string | null => {
  if (aimed.value && aimNow.value?.fractured) return tr("フラクチャーした MOD はフラックスで変わらない", "Fractured mods aren't changed by a Flux");
  return aimed.value ? null : blockIn.value;
});
const why = ref<string | null>(null);
function choose(k: string): void {
  const b = blockNow.value;
  if (b) { simOp("goal-blocked", b); why.value = b; return; }
  simOp("pick-goal-flux", k);
  const way = wayOfAim(aimNow.value) ?? "normal";
  if (props.ef) {
    if (!aimed.value) props.ef.setWay(way, props.tier); // 「いずれか」は 1 本に置き直す (付けるの小窓と同じ)
    t.edit((d) => { d.goalFlux = k; });
  } else {
    t.edit((d) => {
      if (!aimed.value) attachIn(d, props.modId, props.tier, way);
      d.goalFlux = k;
    });
  }
  close();
}
function off(): void { simOp("remove-goal-flux"); t.edit((d) => { delete d.goalFlux; }); close(); }
/** 選んだ後は「◇ 虚無」(行の名前を詰めないよう「フラックス」は落とす。全部の名前は乗せた一言と小窓) */
const label = computed(() => (here.value ? `◇ ${nameOfKey(chosen.value!, null).replace(/\s*(フラックス|Flux)$/i, "")}` : tr("フラックス", "Flux")));

// ── 小窓 (body に出す固定の小窓。TreeAttachPick と同じ) ─────
const open = ref(false);
const btn = ref<HTMLButtonElement | null>(null), menu = ref<HTMLElement | null>(null);
const pos = ref({ left: 0, top: 0, above: false });
const W = 240;
function place(): void {
  const r = btn.value?.getBoundingClientRect();
  if (!r) return;
  const vw = toCss(window.innerWidth), vh = toCss(window.innerHeight);
  const L = toCss(r.left), R = toCss(r.right), T = toCss(r.top), B = toCss(r.bottom);
  const above = B + 200 > vh;
  pos.value = { left: Math.max(8, Math.min(R - W, vw - W - 8, L)), top: above ? T - 4 : B + 4, above };
}
function close(): void {
  open.value = false;
  why.value = null;
  window.removeEventListener("scroll", close, true);
}
useDismiss(() => open.value, [btn, menu], close, { keep: "[data-mod-flux-ways]" });
function toggle(): void {
  if (open.value) { close(); return; }
  simOp("flux-open");
  place();
  open.value = true;
  void nextTick(() => { window.addEventListener("scroll", close, true); });
}
onBeforeUnmount(close);
const style = computed(() => ({ left: `${pos.value.left}px`, top: `${pos.value.top}px`, width: `${W}px`, transform: pos.value.above ? "translateY(-100%)" : undefined }));
</script>

<template>
  <span v-if="keys.length" class="ml-1 inline-flex items-center" data-mod-flux-wrap :data-flux-mod="`${modId}|${tier}`">
    <button ref="btn" type="button" data-mod-flux class="tbtn" :class="here ? 'on !text-violet-200' : ''" :aria-expanded="open"
      :title="here ? tr('押すとフラックスを替える・外す', 'Click to change or remove the Flux') : tr(`${rank} 以上を狙いにして、完成形はフラックスで変えた形にする`, `Make ${rank}+ a target and show the final item after a Flux`)"
      @click.stop="toggle">{{ label }}<Icon name="chevron-down" class="ml-0.5 size-3" /></button>
    <Teleport to="body">
      <div v-if="open" ref="menu" data-mod-flux-ways role="menu" class="fixed z-[360] overflow-hidden rounded-md border border-[var(--exile-color-border-brass)] bg-[var(--exile-color-bg-elevated)] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.6)]" :style="style">
        <p class="px-3 pb-1 pt-0.5 text-[10px] text-[var(--exile-color-text-tertiary)]">{{ tr("耐性フラックス (1 つ・木の最後に打つ)", "Resistance Flux (one, used last in the tree)") }}</p>
        <button v-for="k in keys" :key="k" type="button" role="menuitem" class="flex w-full items-center px-3 py-1.5 text-left text-[13px] vo:py-2.5"
          :class="blockNow ? 'cursor-not-allowed text-white/30' : chosen === k ? 'text-violet-200' : 'text-[var(--exile-color-text-primary)] hover:bg-violet-500/15 hover:text-violet-100'"
          :data-flux-key="k" :aria-disabled="!!blockNow" :title="blockNow ?? undefined" @click.stop="choose(k)">{{ chosen === k ? "✓ " : "" }}{{ nameOfKey(k, null) }}</button>
        <button v-if="chosen" type="button" role="menuitem" data-flux-off class="flex w-full items-center border-t border-white/10 px-3 py-1.5 text-left text-[13px] text-rose-200 hover:bg-rose-500/15 vo:py-2.5" @click.stop="off">{{ tr("フラックスを外す", "Remove the Flux") }}</button>
        <p class="mx-3 mb-0.5 mt-1 break-words text-[10px] leading-snug text-[var(--exile-color-text-tertiary)]">{{ tr("完成形のカードはフラックスを打った後の形 (ほかの耐性も変わる)。狙う MOD は変える前のまま", "The final card shows the item after the Flux (other resistances change too). Targets stay as before it") }}</p>
        <p v-if="why" data-flux-why class="mx-2 mb-1 mt-1 break-words rounded bg-rose-500/10 px-2 py-1 text-[11px] text-rose-100">{{ why }}</p>
      </div>
    </Teleport>
  </span>
</template>
