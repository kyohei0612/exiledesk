<!--
  TreeAimRows.vue — 手の窓の「狙う MOD」の ☑ の並び (TreeHandShelf の PC・スマホの 2 段目)。
  スイッチ aimGroups (S-22e): 完成形に ✦ がある時、3 段に分けて見出しを付ける = フラクチャーの候補 (完成形で ✦ の付いた MOD) / 狙い MOD (✦ の候補も混ぜる) / 狙い無し (slot の free)。箱の品にもうフラクチャーが付いた後 (fracIds) はフラクチャーの候補の段を出さず、固定された MOD は狙い MOD の段からも外す。
  各段の中は完成形のカードの順 (✦ が無い時も順はカード)。閉じている間は前のまま (見出し無し・候補の順)。mid の slot = 今は付けられない狙い・骨の置き石 (その他の後、狙い無しの前)
  seconds (S-10h ②、スイッチ eleAny): 2 つ付く手で同じ段の「いずれか」の 2 本目は行にせず、1 本目の下に字下げの「☐ 2 個目の MOD も狙う」(1 本目が ☑ の時だけ押せる)
  singles (S-10h ⑩): 「いずれか」の行の下に火・冷気・雷の単体の ☑ (字下げ)。「いずれか」が ☑ の間は単体の行を出さない (S-10h2 ②、11-22)、外すと単体で選べ元素ごとに箱が分かれる (use-ele-aims)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../../i18n/lang";
import { aimKey, fractureMarks, type Aim } from "../../../services/simulator/tree/tree-model";
import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core";
import { allMods, sideOfMod } from "../../../services/craft-stage/engine";
import { craftStage as s } from "../../../state/craft-stage";
import { useTree } from "./use-tree";
import type { EleSingle } from "./use-ele-aims";

const props = defineProps<{ aims: readonly Aim[]; checked: readonly string[]; noMod: boolean; noModTitle: string; big?: boolean; free?: boolean; fracIds?: readonly string[]; seconds?: Readonly<Record<string, Aim>>; singles?: Readonly<Record<string, EleSingle[]>>; shownOf?: (a: Aim, fam: string) => boolean }>();
const emit = defineEmits<{ toggle: [a: Aim]; single: [a: Aim, fam: string] }>();
const t = useTree();
/** 同じ MOD か (木の狙いの比べ sameAimMod。段は見ない) */
const same = (x: Aim, a: Aim): boolean => { const d = s.data.value; return !!d && sameAimMod(d, x, a); };
/**
 * 完成形のカードの順 (プレ → サフィ、カードの行の順)。先に MOD の側 (エンジンの sideOfMod) で分け、側の中をカードの順、カードに無い狙いはその側の後ろ (完成形の設定の順)。
 * カードに載らない狙い (✦ が 2 つ以上で載らなかったほかの ✦ など) も側は守る (11-28 オーナー r8DVNr8K「狙いMODのプレサフィがぐちゃる」。前はカードに無い狙いを側によらず全部後ろへ回し、サフィ → プレ → サフィになった)。
 * 「いずれか」はカードでは元素を決めた MOD (狙いの modId と同じ) で載るので、いずれかの印を外して比べる (印のままだとどの行とも同じになる)
 */
const rank = (a: Aim): number => {
  const d = s.data.value, side = d && sideOfMod(d, a.modId) === "suffix" ? 1000 : 0;
  const key: Aim = a.anyEle ? { modId: a.modId, tier: a.tier } : a;
  const it = t.goalItem.value?.item, card = it ? allMods(it).findIndex((m) => same({ modId: m.modId, tier: a.tier }, key)) : -1;
  if (card >= 0) return side + card;
  const g = t.goals.value.findIndex((x) => same(x, a));
  return side + (g >= 0 ? 100 + g : 999);
};
const marks = computed(() => fractureMarks(t.doc.value));
/** 箱の品にもうフラクチャーが付いているか (フラクチャーの手の後の箱) */
const fractured = computed(() => !!props.fracIds?.length);
/** 品で固定された MOD か (フラクチャー後は狙いとしては数えないので、狙い MOD の段にも出さない。完成の判定は今のまま、S-22e) */
const isFixed = (a: Aim): boolean => !!props.fracIds?.some((id) => same({ modId: id, tier: a.tier }, a));
const isFrac = (a: Aim): boolean => marks.value.some((g) => same(g, a));
const groups = computed((): Array<{ key: string; title: string | null; list: Aim[] }> => {
  // 狙い MOD の段にはフラクチャーの候補も混ぜる (11-16 オーナー「プレ候補は狙いMODにも混ぜる約束やろ　両対応させるはず」、S-22e)。☑ は段ごとに別 (下の rowOn)
  const all = [...props.aims].sort((a, b) => rank(a) - rank(b)), fr = all.filter(isFrac);
  if (!marks.value.length) return [{ key: "rest", title: null, list: all }];
  // 箱の品にもうフラクチャーが付いた後は「フラクチャーの候補」の段を出さず、固定された MOD は「狙い MOD」の段からも外す
  // (11-16 オーナー「フラクチャー後は上のフラクチャー予定MODは非表示やね」「フラクチャー後はそもそも狙いMODとしては機能しないでしょ」、S-22e)
  const sorted = fractured.value ? all.filter((a) => !isFixed(a)) : all;
  return [
    ...(fr.length && !fractured.value ? [{ key: "frac", title: tr("フラクチャーの候補 (✦ のティアのまま)", "Fracture candidates (✦ tier stays)"), list: fr }] : []),
    ...(sorted.length ? [{ key: "rest", title: tr("狙い MOD (ティアは完成形の設定で変えられる)", "Target mods (tier set in the final item)"), list: sorted }] : []),
  ];
});
const on = (a: Aim): boolean => props.checked.includes(aimKey(a));
/**
 * (S-22e) 両方の段に出る行 (✦ の候補) は段ごとに別の ☑ = 「フラクチャーの候補」はフラクチャーで固定する方、「狙い MOD」はフラクチャーの後に普通の MOD として付けたい方。
 * 片方に ☑ しても、もう片方の段の同じ行は ☑ にしない (11-16 オーナー「両チェックはしないね別々のMODだね、フラクチャー後に使うからねもし狙うなら」。前は連動して両方付いた)。
 * どちらかに ☑ があれば手の当たりの狙い (付けば当たり) は同じ。どの段で付けたかは窓の中だけで覚え、開き直した手はフラクチャーの候補の段に出す
 */
const ticks = ref(new Set<string>());
const dual = (a: Aim): boolean => marks.value.length > 0 && !fractured.value && isFrac(a);
const rowOn = (a: Aim, g: string): boolean => {
  if (!dual(a) || !on(a)) return on(a);
  const k = aimKey(a), any = ticks.value.has(`frac|${k}`) || ticks.value.has(`rest|${k}`);
  return any ? ticks.value.has(`${g}|${k}`) : g === "frac";
};
function rowToggle(a: Aim, g: string): void {
  if (!dual(a)) { emit("toggle", a); return; }
  const k = aimKey(a), want = !rowOn(a, g), next = new Set(ticks.value);
  if (!on(a)) { next.delete(`frac|${k}`); next.delete(`rest|${k}`); }
  else if (!next.has(`frac|${k}`) && !next.has(`rest|${k}`)) next.add(`frac|${k}`); // 開き直した ☑ はフラクチャーの候補の段
  if (want) next.add(`${g}|${k}`); else next.delete(`${g}|${k}`);
  ticks.value = next;
  if ((next.has(`frac|${k}`) || next.has(`rest|${k}`)) !== on(a)) emit("toggle", a);
}
const head = "mt-1.5 text-[11px] font-bold text-amber-200/80 first:mt-0";
</script>

<template>
  <template v-for="g in groups" :key="g.key">
    <span v-if="g.title" data-tree-hand-aim-group :data-group="g.key" :class="head">{{ g.title }}</span>
    <template v-for="a in g.list" :key="aimKey(a)">
    <label data-tree-hand-aim :data-aim="aimKey(a)" :data-group="g.key"
      :class="[big ? 'flex min-h-11 min-w-0 items-center gap-3 rounded-lg border border-white/10 bg-black/20 px-3' : 'tap-row flex min-h-7 min-w-0 items-center gap-2', noMod ? 'cursor-not-allowed opacity-40' : 'cursor-pointer']"
      :title="noMod ? noModTitle : undefined">
      <input data-ui="tree-aim-row" type="checkbox" :class="big ? 'size-5 shrink-0' : ''" :disabled="noMod" :checked="rowOn(a, g.key)" @change="($event.target as HTMLInputElement).checked = rowOn(a, g.key); rowToggle(a, g.key)" />
      <span v-if="big" class="min-w-0 break-words">{{ t.aimLabel(a) }}</span>
      <span v-else class="min-w-0 truncate vo:overflow-visible vo:whitespace-normal vo:break-words" :title="t.aimLabel(a)">{{ t.aimLabel(a) }}</span>
    </label>
    <label v-for="x in on(a) ? [] : singles?.[aimKey(a)] ?? []" :key="x.fam" data-tree-hand-aim-single :data-fam="x.fam"
      :class="[big ? 'ml-6 flex min-h-11 min-w-0 items-center gap-3 px-3' : 'tap-row ml-[26px] flex min-h-6 min-w-0 items-center gap-2 text-[12px]', noMod ? 'cursor-not-allowed opacity-40' : on(a) || x.locked ? 'cursor-default opacity-60' : 'cursor-pointer']" :title="x.locked ? tr('2 つ目からは「いずれか」で狙う (単体では選べない)', 'From the 2nd one, aim with any (single elements are locked)') : on(a) ? tr('「いずれか」に含まれる (単体で狙う時は「いずれか」を外す)', 'Included in any (untick any to aim for this one alone)') : undefined">
      <input data-ui="tree-aim-single" type="checkbox" :class="big ? 'size-5 shrink-0' : ''" :disabled="noMod || on(a) || x.locked" :checked="!!shownOf?.(a, x.fam)" @change="($event.target as HTMLInputElement).checked = !!shownOf?.(a, x.fam); emit('single', a, x.fam)" />
      <span class="min-w-0 truncate vo:overflow-visible vo:whitespace-normal vo:break-words" :title="t.aimLabel(x.aim)">{{ t.aimLabel(x.aim) }}</span>
    </label>
    <label v-if="seconds?.[aimKey(a)]" data-tree-hand-aim-second :data-aim="aimKey(seconds[aimKey(a)]!)"
      :class="[big ? 'ml-6 flex min-h-11 min-w-0 items-center gap-3 rounded-lg border-l-2 border-amber-400/60 bg-amber-400/[.08] px-3' : 'tap-row ml-[26px] flex min-h-7 min-w-0 items-center gap-2 rounded border-l-2 border-amber-400/60 bg-amber-400/[.08] px-2 py-0.5', noMod || !on(a) ? 'cursor-not-allowed opacity-50' : 'cursor-pointer']">
      <input data-ui="tree-aim-second" type="checkbox" :class="big ? 'size-5 shrink-0' : ''" :disabled="noMod || !on(a)" :checked="on(a) && on(seconds[aimKey(a)]!)" @change="emit('toggle', seconds[aimKey(a)]!)" />
      <span class="flex min-w-0 flex-col"><span class="break-words">{{ tr("2 個目の MOD も狙う", "Also aim for a 2nd mod") }}</span><span class="break-words text-[11px] opacity-70">{{ tr("いずれかの元素耐性がもう 1 つ付いたら「2 つとも付いた」の箱", "If one more any Elemental Resistance lands: the \"Both landed\" box") }}</span></span>
    </label>
    </template>
  </template>
  <slot name="mid" />
  <span v-if="free && marks.length" data-tree-hand-aim-group data-group="free" :class="head">{{ tr("狙い無し", "No target") }}</span>
  <slot />
</template>
