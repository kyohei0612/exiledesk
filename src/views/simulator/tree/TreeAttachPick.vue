<!--
  TreeAttachPick.vue — 完成形の設定の段の行の「付ける」(S-10b、10-31 オーナー決め 15「付けるボタンに統一させようか…できない奴は灰色で」)。
  押すとエミュの「付ける」(M-19、views/craft-stage/ModAddPicker.vue) と同じプルダウンで付け方 3 つ (ふつう・フラクチャー・冒涜) を出す
  (10-31 オーナー「エミュみたいにつけるって押したら候補出るみたいな挙動を想像してた」。前は行の中に横に並べていた)。
  出ない付け方も灰色で残し、乗せると理由 (押してもメニューの下に一言)。付けた段は「外す」も。ModAddPicker はエミュの状態に結び付いているので形だけ写す
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { tr } from "../../../i18n/lang";
import type { Aim } from "../../../services/simulator/tree/tree-model";
import { toCss } from "../../../utils/zoom";
import { useDismiss } from "../../../utils/use-dismiss";
import Icon from "../../../components/ui/Icon.vue";
import { attachIn, detachIn, wayBlock, wayName, wayOfAim, waysOf, wayTag, type AttachWay } from "./tree-attach";
import { craftStage as s } from "../../../state/craft-stage";
import { freshItem } from "../../../services/craft-stage/engine";
import { GENESIS_MAX, genesisBase, isGenesisMod } from "../../../services/simulator/tree/tree-genesis";
import { useTree } from "./use-tree";
import { simOp } from "../../../web/track";
import { fluxShort, useFluxPick } from "./use-flux-pick";

const props = defineProps<{ modId: string; tier: number; rank: string; /** 一覧の行の群れ (normal・desecrated・essence など) */ group?: string; /** 狙いの組に足せない訳 (どの付け方でも同じ。tree-goal-cap) */ block: string | null; /** この MOD の今の狙い (段は別でもよい) */ aim?: Aim }>();
const t = useTree();
/** この段が今の狙いの段なら付け方 */
const here = computed((): AttachWay | null => (props.aim?.tier === props.tier ? wayOfAim(props.aim, props.group) : null));
/** 付け方の並び (創生の樹など = 始まりに付ける・✦、S-08j2) */
const ways = computed(() => waysOf(props.group));
/** (S-08j2) 創生の樹の MOD か・木のベースが創生の樹から出るか */
const gen = computed(() => {
  const d = s.data.value;
  if (!d || props.group !== "special") return undefined;
  const it = freshItem(d, t.doc.value.base, t.doc.value.itemLevel, "rare");
  // 創生の樹の MOD は 5 つまで (S-08j2 ③): この MOD を除いた創生の樹の狙いの数
  const others = new Set(t.goals.value.filter((a) => isGenesisMod(d, a.modId)).map((a) => a.modId));
  others.delete(props.modId);
  return { genesis: isGenesisMod(d, props.modId), baseOk: genesisBase(t.doc.value.base, it.cls.category), full: others.size >= GENESIS_MAX };
});
/** 付け方の訳 (足せない訳が先) */
const blockOf = (w: AttachWay): string | null => (here.value ? null : props.block) ?? wayBlock(props.group, w, gen.value);
const why = ref<string | null>(null);
function choose(w: AttachWay): void {
  const b = blockOf(w);
  if (b) { simOp("goal-blocked", b); why.value = b; return; }
  simOp("pick-goal-mod", w);
  t.edit((d) => attachIn(d, props.modId, props.tier, w, s.data.value));
  close();
}
function detach(): void { simOp("remove-goal-mod"); t.edit((d) => detachIn(d, props.modId, s.data.value)); close(); }
/** 耐性フラックス (S-31k ①、スイッチ fluxBtn): 付け方の下に「◇ フラックス」1 つ、選ぶと小窓がフラックスを選ぶ形に替わる (オーナー 11-26「フラックス選択時さらにポップでフラックスどれか決める感じ」) */
const fx = useFluxPick({ modId: () => props.modId, tier: () => props.tier, aim: () => props.aim, block: () => props.block });
const fluxMode = ref(false);
function pickFlux(k: string): void { const b = fx.choose(k); if (b) { why.value = b; return; } close(); }
const label = computed(() => {
  const w = here.value;
  if (!w) return tr("付ける", "Add");
  const name = `${w === "fracture" ? "✦" : "✓"} ${wayTag(w)}${fx.here.value ? ` ${fluxShort(fx.nameOf(fx.here.value))}` : ""}`;
  return props.tier === 1 ? name : tr(`${name} (${props.rank} 以上)`, `${name} (${props.rank}+)`);
});

// ── プルダウン (body に出す固定の小窓。ModAddPicker と同じ置き方・閉じ方) ─────
const open = ref(false);
const btn = ref<HTMLButtonElement | null>(null), menu = ref<HTMLElement | null>(null);
const pos = ref({ left: 0, top: 0, above: false });
const W = 200;
function place(): void {
  const r = btn.value?.getBoundingClientRect();
  if (!r) return;
  const vw = toCss(window.innerWidth), vh = toCss(window.innerHeight);
  const L = toCss(r.left), R = toCss(r.right), T = toCss(r.top), B = toCss(r.bottom);
  const above = B + 170 > vh;
  pos.value = { left: Math.max(8, Math.min(R - W, vw - W - 8, L)), top: above ? T - 4 : B + 4, above };
}
function close(): void {
  open.value = false;
  fluxMode.value = false;
  why.value = null;
  window.removeEventListener("scroll", close, true);
}
// 枠 (ボタンと小窓) の外を押す・Esc で閉じる = 共通の useDismiss (U-21: Esc は一番後に開いた 1 つだけ。前は自前の Esc で、下の段の表と一緒に 2 つ閉じていた)
useDismiss(() => open.value, [btn, menu], close, { keep: "[data-mod-attach-ways]" });
function toggle(): void {
  if (open.value) { close(); return; }
  simOp("attach-open");
  place();
  open.value = true;
  void nextTick(() => { window.addEventListener("scroll", close, true); });
}
onBeforeUnmount(close);
const style = computed(() => ({ left: `${pos.value.left}px`, top: `${pos.value.top}px`, width: `${W}px`, transform: pos.value.above ? "translateY(-100%)" : undefined }));
</script>

<template>
  <!-- data-attach-mod = その段 (MOD|段)。チュートリアルが光らせる目印 (T-13) -->
  <span class="inline-flex items-center" data-mod-attach-wrap :data-attach-mod="`${modId}|${tier}`">
    <button ref="btn" type="button" data-mod-attach class="tbtn" :class="here ? (here === 'fracture' ? 'on !text-mod-fractured' : 'on') : ''" :aria-expanded="open"
      :title="here ? tr('押すと付け方を替える・外す', 'Click to change how it is added, or remove it') : (block ?? tr(`${rank} 以上を完成の狙いにする (付け方を選ぶ)`, `Make ${rank}+ a final target (choose how)`))"
      @click.stop="toggle">{{ label }}<Icon name="chevron-down" class="ml-0.5 size-3" /></button>
    <Teleport to="body">
      <div v-if="open" ref="menu" data-mod-attach-ways role="menu" class="fixed z-[360] overflow-hidden rounded-md border bg-[var(--exile-color-bg-elevated)] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.6)]" :class="fluxMode ? 'border-violet-400/60' : 'border-[var(--exile-color-border-brass)]'" :style="style">
        <!-- フラックスを選ぶポップ (付け方の「◇ フラックス」から。効くフラックスだけ) -->
        <template v-if="fluxMode">
          <p class="px-3 pb-1 pt-0.5 text-[10px] text-[var(--exile-color-text-tertiary)]">{{ tr(`${rank} 以上に打つフラックス (1 つ)`, `Flux for ${rank}+ (one)`) }}</p>
          <button v-for="k in fx.keys.value" :key="k" type="button" role="menuitem" :data-flux-key="k" class="flex w-full items-center px-3 py-1.5 text-left text-[13px] vo:py-2.5"
            :class="fx.blockNow.value ? 'cursor-not-allowed text-white/30' : fx.chosen.value === k ? 'text-violet-200' : 'text-[var(--exile-color-text-primary)] hover:bg-violet-500/15 hover:text-violet-100'"
            :aria-disabled="!!fx.blockNow.value" :title="fx.blockNow.value ?? undefined" @click.stop="pickFlux(k)">{{ fx.chosen.value === k ? "✓ " : "" }}{{ fx.nameOf(k) }}</button>
          <button v-if="fx.chosen.value" type="button" role="menuitem" data-flux-off class="flex w-full items-center border-t border-white/10 px-3 py-1.5 text-left text-[13px] text-rose-200 hover:bg-rose-500/15 vo:py-2.5" @click.stop="fx.off(); close()">{{ tr("フラックスを外す", "Remove the Flux") }}</button>
          <p class="mx-3 mb-0.5 mt-1 break-words text-[10px] leading-snug text-[var(--exile-color-text-tertiary)]">{{ tr("完成形はフラックスを打った後の形 (変わるのはこの耐性 1 つだけ)。狙う MOD は変える前のまま", "The final item is shown after the Flux (only this resistance changes). Targets stay as before it") }}</p>
          <p v-if="why" data-attach-why class="mx-2 mb-1 mt-1 break-words rounded bg-rose-500/10 px-2 py-1 text-[11px] text-rose-100">{{ why }}</p>
        </template>
        <template v-else>
        <p class="px-3 pb-1 pt-0.5 text-[10px] text-[var(--exile-color-text-tertiary)]">{{ tr(`${rank} 以上の付け方`, `How to add ${rank}+`) }}</p>
        <!-- 付けられない物も残して灰色。disabled にすると乗せても理由が出ないので aria-disabled (エミュと同じ) -->
        <button v-for="w in ways" :key="w" type="button" role="menuitem" class="flex w-full items-center px-3 py-1.5 text-left text-[13px] vo:py-2.5"
          :class="blockOf(w) ? 'cursor-not-allowed text-white/30' : here === w ? (w === 'fracture' ? 'text-mod-fractured' : 'text-amber-200') : 'text-[var(--exile-color-text-primary)] hover:bg-amber-500/15 hover:text-[#f3e2b8]'"
          :data-attach-way="w" :aria-disabled="!!blockOf(w)" :title="blockOf(w) ?? undefined" @click.stop="choose(w)">{{ here === w ? "✓ " : w === "fracture" ? "✦ " : "" }}{{ wayName(w) }}</button>
        <!-- 耐性フラックスで変わる段だけ「◇ フラックス」(選ぶと次のポップでどのフラックスか決める) -->
        <button v-if="fx.keys.value.length" type="button" role="menuitem" data-attach-flux class="flex w-full items-center px-3 py-1.5 text-left text-[13px] vo:py-2.5" :class="fx.here.value ? 'text-violet-200' : 'text-[var(--exile-color-text-primary)] hover:bg-violet-500/15 hover:text-violet-100'" @click.stop="fluxMode = true; why = null">{{ fx.here.value ? "✓ " : "◇ " }}{{ fx.here.value ? fx.nameOf(fx.here.value) : tr("フラックス", "Flux") }}<span class="ml-auto opacity-60">›</span></button>
        <button v-if="aim" type="button" role="menuitem" data-attach-off class="flex w-full items-center border-t border-white/10 px-3 py-1.5 text-left text-[13px] text-rose-200 hover:bg-rose-500/15 vo:py-2.5" @click.stop="detach">{{ tr("外す", "Remove") }}</button>
        <p v-if="why" data-attach-why class="mx-2 mb-1 mt-1 break-words rounded bg-rose-500/10 px-2 py-1 text-[11px] text-rose-100">{{ why }}</p>
        </template>
      </div>
    </Teleport>
  </span>
</template>
