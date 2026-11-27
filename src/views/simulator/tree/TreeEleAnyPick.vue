<!--
  TreeEleAnyPick.vue — 完成形の MOD 一覧の「いずれかの元素耐性」の行の右: 段の選び 1 つと「付ける ▾」(S-10h ①、11-16 オーナー「付けるボタンとティアボタンのみでおk」)。
  付ける ▾ の小窓はふつうの行と同じ付け方 3 つ (ふつう / ✦ フラクチャー / 冒涜、tree-attach) と「外す」(11-15 夜オーナー「付けるボタンはこの3パターンだけでいいでしょいずれかも」)。
  置くのは 1 本 (2 本目からは手の窓で使い回す、S-10h ⑧)。前に 2・3 本で保存した木は「✓ ふつう ×n」。小窓の置き方・閉じ方は TreeAttachPick と同じ
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { tr } from "../../../i18n/lang";
import { toCss } from "../../../utils/zoom";
import { useDismiss } from "../../../utils/use-dismiss";
import Icon from "../../../components/ui/Icon.vue";
import { ATTACH_WAYS, wayBlock, wayName, wayOfAim, type AttachWay } from "./tree-attach";
import type { useEleFold } from "./use-ele-fold";
import { fluxShort, useFluxPick } from "./use-flux-pick";
import { flag, type Flag } from "../../../web/release-flags";
/** (スイッチ fluxBtn) 狭い幅で段の選びの下に付けるを積むのはフラックスの札が付く時だけ (本番の作りは前どおり横に並べる) */
const stackNarrow = flag("fluxBtn");
/** (S-10h ⑪、スイッチ eleSample) 見本の数のプルダウン */
const sampleOn = flag("eleSample" as Flag);
/** (S-10h ⑪b、スイッチ eleSampleFit) 「ふつう」を折らず、プルダウンは狭い決まった幅 */
const sampleFit = flag("eleSampleFit" as Flag);

const props = defineProps<{ ef: ReturnType<typeof useEleFold> }>();
const n = computed(() => props.ef.placed.value.length);
/** 段の選び: 置いていればその段、無ければ次に付ける段 (既定 = 一番上の段) */
const pending = ref<number>(props.ef.steps.value[0]?.tier ?? 1);
const tier = computed(() => props.ef.placed.value[0]?.tier ?? pending.value);
watch(() => props.ef.steps.value[0]?.tier, (x) => { if (x && !props.ef.steps.value.some((y) => y.tier === pending.value)) pending.value = x; });
function onTier(v: number): void { if (n.value) props.ef.setTierAll(v); else pending.value = v; }
/** 置いている本の付け方 (1 本目の。置いていなければ null) */
const here = computed((): AttachWay | null => wayOfAim(props.ef.placed.value[0]));
/** 耐性フラックス (S-31k ①、スイッチ fluxBtn): 付け方の下に「◇ フラックス」、選ぶと小窓がフラックスを選ぶ形に (火・冷気・雷のどれかを変える物 = 4 つ) */
const fx = useFluxPick({ modId: () => props.ef.lead.value, tier: () => tier.value, aim: () => props.ef.placed.value[0], block: () => (props.ef.room.value < 1 ? tr("サフィックスの空きが無い", "No free suffix slot") : null), ef: props.ef });
const fluxMode = ref(false);
function pickFlux(k: string): void { const b = fx.choose(k); if (b) { why.value = b; return; } close(); }
const label = computed(() => { const w = here.value; return w ? `${w === "fracture" ? "✦" : "✓"} ${wayName(w)}${n.value > 1 ? ` ×${n.value}` : ""}${props.ef.shown.value > 1 ? tr(` (見本 ${props.ef.shown.value})`, ` (sample ${props.ef.shown.value})`) : ""}${fx.here.value ? ` ${fluxShort(fx.nameOf(fx.here.value))}` : ""}` : tr("付ける", "Add"); });
const blockOf = (w: AttachWay): string | null => (props.ef.room.value < 1 ? tr("サフィックスの空きが無い", "No free suffix slot") : wayBlock("normal", w));
const why = ref<string | null>(null);
function choose(w: AttachWay): void {
  const b = blockOf(w);
  if (b) { why.value = b; return; }
  props.ef.setWay(w, tier.value);
  close();
}
/** 見本の数 (S-10h ⑪): 「ふつう」の横の 1〜3 のプルダウン。k = 完成形のカードに同じ行を k 行 (見せるだけ)。k はサフィの空きが k つある時だけ */
const showBlock = (k: number): string | null => blockOf("normal") ?? (k > 1 && props.ef.room.value < k ? tr(`サフィックスの空きが ${props.ef.room.value} つだけ`, `Only ${props.ef.room.value} free suffix slot(s)`) : null);
function chooseShow(k: number): void {
  const b = showBlock(k);
  if (b) { why.value = b; return; }
  props.ef.setWay("normal", tier.value, k === 2 || k === 3 ? k : undefined);
  close();
}
function off(): void { props.ef.setCount(0, tier.value); close(); }

// ── 小窓 (body に出す固定の小窓。TreeAttachPick と同じ) ─────
const open = ref(false);
const btn = ref<HTMLButtonElement | null>(null), menu = ref<HTMLElement | null>(null);
const pos = ref({ left: 0, top: 0, above: false });
const W = 180;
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
useDismiss(() => open.value, [btn, menu], close, { keep: "[data-ele-any-ways]" });
function toggle(): void {
  if (open.value) { close(); return; }
  place();
  open.value = true;
  void nextTick(() => { window.addEventListener("scroll", close, true); });
}
onBeforeUnmount(close);
const style = computed(() => ({ left: `${pos.value.left}px`, top: `${pos.value.top}px`, width: `${W}px`, transform: pos.value.above ? "translateY(-100%)" : undefined }));
/** 段の選びの字は「T2」だけ (狭く、11-16 オーナー「ティアのボタン狭くていいよ」。以上の意味は乗せた一言とカードの「S2 以上」) */
const short = (s: string): string => s.replace(/\s*(以上|\+)$/, "");
</script>

<template>
  <!-- スマホ・狭い幅 (max-md) は段の選びの下に付けるを積む (「✓ ふつう ◇ 虚無」で横に並べると行の名前が 1 字ずつに潰れた、sim-fluxbtn 390) -->
  <span class="inline-flex items-center gap-1" :class="stackNarrow ? 'max-md:flex-col max-md:items-end' : ''" @click.stop>
    <select data-tree-ele-any-tier :title="tr('この段以上で当たり', 'This tier or better')" class="w-[3.25rem] rounded border border-amber-300/40 bg-black/40 px-0.5 py-0 text-[11px] text-amber-100" :value="tier" @change="onTier(Number(($event.target as HTMLSelectElement).value))">
      <option v-for="x in ef.steps.value" :key="x.tier" :value="x.tier">{{ short(x.label) }}</option>
    </select>
    <button ref="btn" type="button" data-tree-ele-any-attach class="tbtn whitespace-nowrap" :class="here ? (here === 'fracture' ? 'on !text-mod-fractured' : 'on') : ''" :aria-expanded="open" :title="n ? tr('押すと付け方を替える・外す', 'Click to change how it is added, or remove it') : tr('この段以上を完成の狙いにする (付け方を選ぶ)', 'Make this tier or better a final target (choose how)')" @click.stop="toggle">{{ label }}<Icon name="chevron-down" class="ml-0.5 size-3" /></button>
    <Teleport to="body">
      <div v-if="open" ref="menu" data-ele-any-ways role="menu" class="fixed z-[360] overflow-hidden rounded-md border bg-[var(--exile-color-bg-elevated)] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.6)]" :class="fluxMode ? 'border-violet-400/60' : 'border-[var(--exile-color-border-brass)]'" :style="style">
        <!-- フラックスを選ぶポップ (付け方の「◇ フラックス」から。TreeAttachPick と同じ) -->
        <template v-if="fluxMode">
          <p class="px-3 pb-1 pt-0.5 text-[10px] text-[var(--exile-color-text-tertiary)]">{{ tr("打つフラックス (1 つ)", "Flux to use (one)") }}</p>
          <button v-for="k in fx.keys.value" :key="k" type="button" role="menuitem" :data-flux-key="k" class="flex w-full items-center px-3 py-1.5 text-left text-[13px] vo:py-2.5"
            :class="fx.blockNow.value ? 'cursor-not-allowed text-white/30' : fx.chosen.value === k ? 'text-violet-200' : 'text-[var(--exile-color-text-primary)] hover:bg-violet-500/15 hover:text-violet-100'"
            :aria-disabled="!!fx.blockNow.value" :title="fx.blockNow.value ?? undefined" @click.stop="pickFlux(k)">{{ fx.chosen.value === k ? "✓ " : "" }}{{ fx.nameOf(k) }}</button>
          <button v-if="fx.chosen.value" type="button" role="menuitem" data-flux-off class="flex w-full items-center border-t border-white/10 px-3 py-1.5 text-left text-[13px] text-rose-200 hover:bg-rose-500/15 vo:py-2.5" @click.stop="fx.off(); close()">{{ tr("フラックスを外す", "Remove the Flux") }}</button>
          <p class="mx-3 mb-0.5 mt-1 break-words text-[10px] leading-snug text-[var(--exile-color-text-tertiary)]">{{ tr("完成形はフラックスを打った後の形。狙う MOD は変える前のまま", "The final item is shown after the Flux. Targets stay as before it") }}</p>
          <p v-if="why" class="mx-2 mb-1 mt-1 break-words rounded bg-rose-500/10 px-2 py-1 text-[11px] text-rose-100">{{ why }}</p>
        </template>
        <template v-else>
        <p class="px-3 pb-1 pt-0.5 text-[10px] text-[var(--exile-color-text-tertiary)]">{{ tr("付け方", "How to add") }}</p>
        <div v-for="w in ATTACH_WAYS" :key="w" class="flex items-center">
          <button type="button" role="menuitem" :data-ele-any-way="w" class="flex min-w-0 flex-1 items-center px-3 py-1.5 text-left text-[13px] vo:py-2.5"
            :class="[sampleFit ? 'shrink-0 whitespace-nowrap' : '', blockOf(w) ? 'cursor-not-allowed text-white/30' : here === w ? (w === 'fracture' ? 'text-mod-fractured' : 'text-amber-200') : 'text-[var(--exile-color-text-primary)] hover:bg-amber-500/15 hover:text-[#f3e2b8]']"
            :aria-disabled="!!blockOf(w)" :title="blockOf(w) ?? undefined" @click.stop="w === 'normal' ? chooseShow(here === 'normal' ? ef.shown.value : 1) : choose(w)">{{ here === w ? "✓ " : w === "fracture" ? "✦ " : "" }}{{ wayName(w) }}</button>
          <!-- 見本の数 (S-10h ⑪): ふつうの横に 1〜3 のプルダウン (オーナー 11-28「追加数　１－３プルダウンでいんじゃね？分かりやすいし」) -->
          <label v-if="w === 'normal' && sampleOn" class="mr-2 inline-flex shrink-0 items-center gap-1 text-[10px] text-[var(--exile-color-text-tertiary)]" :title="tr('見本の数 (完成形のカードに並べる行の数。木の判定は変わらない)', 'Sample count (rows shown on the final item card; the tree logic does not change)')" @click.stop>
            {{ tr("見本", "Show") }}
            <select data-ele-any-show :class="sampleFit ? 'w-11' : ''" :value="here === 'normal' ? ef.shown.value : 1" class="h-6 rounded border border-white/20 bg-[#16120d] px-1 text-[12px] text-[var(--exile-color-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300/70" @change="chooseShow(Number(($event.target as HTMLSelectElement).value))">
              <option v-for="k in [1, 2, 3]" :key="k" :value="k" :disabled="!!showBlock(k)">{{ k }}{{ showBlock(k) && k > 1 ? tr(" (空き不足)", " (no room)") : "" }}</option>
            </select>
          </label>
        </div>
        <button v-if="fx.keys.value.length" type="button" role="menuitem" data-attach-flux class="flex w-full items-center px-3 py-1.5 text-left text-[13px] vo:py-2.5" :class="fx.here.value ? 'text-violet-200' : 'text-[var(--exile-color-text-primary)] hover:bg-violet-500/15 hover:text-violet-100'" @click.stop="fluxMode = true; why = null">{{ fx.here.value ? "✓ " : "◇ " }}{{ fx.here.value ? fx.nameOf(fx.here.value) : tr("フラックス", "Flux") }}<span class="ml-auto opacity-60">›</span></button>
        <button v-if="n" type="button" role="menuitem" data-ele-any-off class="flex w-full items-center border-t border-white/10 px-3 py-1.5 text-left text-[13px] text-rose-200 hover:bg-rose-500/15 vo:py-2.5" @click.stop="off">{{ tr("外す", "Remove") }}</button>
        <p v-if="why" class="mx-2 mb-1 mt-1 break-words rounded bg-rose-500/10 px-2 py-1 text-[11px] text-rose-100">{{ why }}</p>
        </template>
      </div>
    </Teleport>
  </span>
</template>
