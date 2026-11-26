<!--
  TreeGoalRunes.vue — 完成形の使用ルーン (S-31g。11-05 オーナー「ルーンは使用ルーンとして最大６つまで選べるように」)。
  使う順に最大 6 つ。ソケットより多ければ前から置き換えた形がカードに出る (嵌め方はエンジンの入口 socketGoalRunes)。
  効くのはカードの見た目と枠 (セールの凱旋のサフィ +1 など) だけで、完成の判定には入れない (オーナー 11-05「おｋ」)。
  完成の狙いに要るルーン (requiredRunes = ルーンの MOD・アストリッドの創造性) は「自動」で並べ、外せない。並べ替え・外すはこの欄の中だけ (木の手ではない)
  スイッチ fluxRune (S-31k): 欄の名前は「ルーン・フラックス」、完成形の耐性フラックス (TreeDoc.goalFlux、1 つだけ) もここで選ぶ・見る。選んだ瞬間に完成形の札が変えた後の形 (use-goal-shown)。
  オーナー 11-26「ルーンのとこに耐性フラックス置いてつけた瞬間変換してあげるか」「ア　ルーン・フラックス　って名前に変えよ」。ソケットの無い部位でも変わるフラックスがあれば欄を出す
-->
<script setup lang="ts">
import { computed } from "vue";
import { applyCurrency, freshItem, mulberry32, RUNES, runeEffectFor, socketCapOf } from "../../../services/craft-stage/engine";
import { GOAL_RUNE_MAX, requiredRunes } from "../../../services/simulator/sim-engine";
import { CRAFT_RUNE_KEYS } from "../../../state/for-share/craft-stage-shelf";
import { craftStage as s } from "../../../state/craft-stage";
import { nameOf, tr } from "../../../i18n/lang";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { flag, type Flag } from "../../../web/release-flags";
import { fluxed, goalFluxOf, GOAL_FLUX_KEYS } from "../../../services/simulator/tree/tree-goal-flux";
import { useTree } from "./use-tree";

const t = useTree();
const fresh = computed(() => (s.data.value ? freshItem(s.data.value, t.doc.value.base, t.doc.value.itemLevel, "rare") : null));
/** ソケットの付く部位か (付かない部位では欄を出さない) */
const cap = computed(() => (fresh.value ? socketCapOf(fresh.value.base, fresh.value.cls.category) : 0));
/**
 * 差せるルーン・ソウルコア・アイドル (今のゲームに有る物のうち、このベースのレアに差せる物。差せるかはエンジンの applyCurrency)。クラフトのルーンを先に、ソウルコア・アイドルは後ろの節。
 * 11-05 動画 G3pdLFAZxN0 の手袋の #17: 前はルーンだけで、シリウスのアイドルを入れられなかった (棚の手では差せる、S-31g)
 */
const choices = computed(() => {
  const d = s.data.value, it = fresh.value;
  if (!d || !it || !cap.value) return [];
  return Object.entries(RUNES).filter(([en, r]) => r.available !== false && applyCurrency(d, { ...it, sockets: 1 }, `rune:${en}`, mulberry32(1)).applied)
    .map(([en, rune]) => { const e = runeEffectFor(rune, it.cls.category); return { en, kind: rune.kind, craft: CRAFT_RUNE_KEYS.includes(`rune:${en}`), name: nameOf({ en, ja: rune.ja }), effect: e ? tr(e.ja, e.en) : "" }; });
});
const craftChoices = computed(() => choices.value.filter((c) => c.craft));
const otherChoices = computed(() => choices.value.filter((c) => !c.craft && c.kind === "rune"));
const coreChoices = computed(() => choices.value.filter((c) => !c.craft && c.kind === "soulcore"));
const idolChoices = computed(() => choices.value.filter((c) => !c.craft && c.kind === "talisman"));
const nameFor = (en: string): string => choices.value.find((c) => c.en === en)?.name ?? (RUNES[en] ? nameOf({ en, ja: RUNES[en]!.ja }) : en);
const effectFor = (en: string): string => choices.value.find((c) => c.en === en)?.effect ?? "";
const list = computed(() => t.doc.value.goalRunes ?? []);
const required = computed(() => (s.data.value ? requiredRunes(s.data.value, t.doc.value.base, t.doc.value.itemLevel, t.goals.value.map((a) => ({ modId: a.modId, tier: a.tier }))) : []));
/** 欄に耐性フラックスも置くか (スイッチ goalFlux と fluxRune の両方) */
const fluxOn = computed(() => flag("goalFlux") && flag("fluxRune" as Flag));
const flux = computed(() => (fluxOn.value ? goalFluxOf(t.doc.value) : null));
/** 完成形 (レア) の耐性が変わるフラックスだけ (変え方はエンジン、tree-goal-flux の fluxed) */
const fluxChoices = computed(() => {
  const d = s.data.value, it = t.goalItem.value?.item;
  if (!fluxOn.value || !d || !it || t.goalRarity.value !== "rare") return [];
  return GOAL_FLUX_KEYS.filter((k) => !!fluxed(d, it, k)).map((k) => ({ k, name: nameOfKey(k, null) }));
});
const setFlux = (k: string | null): void => t.edit((d) => { if (k) d.goalFlux = k; else delete d.goalFlux; });
/** 足す欄の 1 つ: "flux:<key>" はフラックス (1 つだけ = 替える)、ほかはルーン */
const pick = (v: string): void => { if (v.startsWith("flux:")) setFlux(v.slice(5)); else add(v); };
const set = (next: string[]): void => t.edit((d) => { if (next.length) d.goalRunes = next.slice(0, GOAL_RUNE_MAX); else delete d.goalRunes; });
const add = (en: string): void => { if (en && list.value.length < GOAL_RUNE_MAX) set([...list.value, en]); };
const remove = (i: number): void => set(list.value.filter((_, j) => j !== i));
const move = (i: number, by: -1 | 1): void => { const n = [...list.value], j = i + by; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j]!, n[i]!]; set(n); };
</script>

<template>
  <div v-if="cap || fluxChoices.length || flux" data-tree-goal-use-runes class="flex flex-col gap-1 px-1 text-[12px]">
    <div class="flex items-center gap-2">
      <span v-if="fluxOn" class="flex-1 opacity-80">{{ cap ? tr(`ルーン・フラックス (ルーン ${list.length} / ${GOAL_RUNE_MAX})`, `Runes & Flux (runes ${list.length} / ${GOAL_RUNE_MAX})`) : tr("ルーン・フラックス", "Runes & Flux") }}</span>
      <span v-else class="flex-1 opacity-80">{{ tr(`使用ルーン (${list.length} / ${GOAL_RUNE_MAX})`, `Runes used (${list.length} / ${GOAL_RUNE_MAX})`) }}</span>
      <select v-if="(cap && list.length < GOAL_RUNE_MAX) || fluxChoices.length" data-tree-goal-rune-add :aria-label="fluxOn ? tr('ルーン・フラックスを足す', 'Add a rune or Flux') : tr('使用ルーンを足す', 'Add a rune')" class="h-7 max-w-[60%] rounded-md border border-white/15 bg-black/40 px-1 text-[12px]" :value="''" @change="pick(($event.target as HTMLSelectElement).value); ($event.target as HTMLSelectElement).value = ''">
        <option value="">{{ fluxOn ? tr("＋ 足す", "+ Add") : tr("＋ ルーンを足す", "+ Add a rune") }}</option>
        <!-- 耐性フラックスは 1 つだけ (選び直すと替わる)。完成形の耐性が変わる物だけ -->
        <optgroup v-if="fluxChoices.length" data-tree-goal-flux-group :label="tr('耐性フラックス (1 つ・最後に打つ)', 'Resistance Flux (one, used last)')"><option v-for="c in fluxChoices" :key="c.k" :value="`flux:${c.k}`">{{ c.name }}{{ c.k === flux ? tr(" (選んでいる)", " (chosen)") : "" }}</option></optgroup>
        <template v-if="cap && list.length < GOAL_RUNE_MAX">
        <optgroup :label="tr('クラフトのルーン', 'Crafting runes')"><option v-for="r in craftChoices" :key="r.en" :value="r.en">{{ r.name }}{{ r.effect ? ` — ${r.effect}` : "" }}</option></optgroup>
        <optgroup :label="tr('その他のルーン', 'Other runes')"><option v-for="r in otherChoices" :key="r.en" :value="r.en">{{ r.name }}{{ r.effect ? ` — ${r.effect}` : "" }}</option></optgroup>
        <optgroup v-if="coreChoices.length" :label="tr('ソウルコア', 'Soul Cores')"><option v-for="r in coreChoices" :key="r.en" :value="r.en">{{ r.name }}{{ r.effect ? ` — ${r.effect}` : "" }}</option></optgroup>
        <optgroup v-if="idolChoices.length" :label="tr('アイドル', 'Idols')"><option v-for="r in idolChoices" :key="r.en" :value="r.en">{{ r.name }}{{ r.effect ? ` — ${r.effect}` : "" }}</option></optgroup>
        </template>
      </select>
    </div>
    <!-- 完成の狙いに要るルーン (自動、外せない) -->
    <p v-for="r in required" :key="`auto-${r.en}`" data-tree-goal-rune-auto class="flex min-w-0 items-center gap-1.5 rounded-md bg-white/[0.04] px-2 py-1 text-[#9fd3ff]/80" :title="tr('完成の狙いに要るので自動で嵌めた扱い (外せない)', 'Socketed automatically because a target needs it (cannot be removed)')">
      <span class="min-w-0 flex-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-words">{{ nameFor(r.en) }}</span><span class="shrink-0 opacity-70">{{ tr("自動", "Auto") }}</span>
    </p>
    <!-- 選んだ耐性フラックス (完成形の札はもう変えた形。完成は木の最後に打った後) -->
    <p v-if="flux" data-tree-goal-flux class="flex min-w-0 items-center gap-1.5 rounded-md border border-violet-400/40 bg-violet-500/10 px-2 py-1" :title="tr('完成形の耐性をこのフラックスで変えた形にする。狙い (MOD 一覧・手の窓) は変える前の耐性のまま、木の最後にフラックスを打って完成', 'Shows the final item after this Flux. Targets stay the resistances before it; use the Flux last in the tree to finish')">
      <span class="min-w-0 flex-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-words text-violet-100">{{ nameOfKey(flux, null) }}</span>
      <span class="shrink-0 opacity-70">{{ tr("最後に打つ", "Used last") }}</span>
      <button type="button" data-tree-goal-flux-remove class="shrink-0 px-1 opacity-60 hover:opacity-100" :aria-label="tr(`${nameOfKey(flux, null)} を外す`, `Remove ${nameOfKey(flux, null)}`)" :title="tr('外す', 'Remove')" @click="setFlux(null)">×</button>
    </p>
    <ol v-if="list.length" class="flex flex-col gap-1">
      <li v-for="(en, i) in list" :key="`${en}-${i}`" data-tree-goal-rune class="flex min-w-0 items-center gap-1.5 rounded-md bg-white/[0.04] px-2 py-1">
        <span class="shrink-0 opacity-60">{{ i + 1 }}.</span>
        <span class="min-w-0 flex-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-words text-violet-200" :title="effectFor(en) || en">{{ nameFor(en) }}</span>
        <button type="button" data-tree-goal-rune-up class="shrink-0 px-1 opacity-60 hover:opacity-100 disabled:opacity-20" :disabled="i === 0" :aria-label="tr(`${nameFor(en)} を前へ`, `Move ${nameFor(en)} up`)" :title="tr('前へ', 'Move up')" @click="move(i, -1)">↑</button>
        <button type="button" data-tree-goal-rune-down class="shrink-0 px-1 opacity-60 hover:opacity-100 disabled:opacity-20" :disabled="i === list.length - 1" :aria-label="tr(`${nameFor(en)} を後へ`, `Move ${nameFor(en)} down`)" :title="tr('後へ', 'Move down')" @click="move(i, 1)">↓</button>
        <button type="button" data-tree-goal-rune-remove class="shrink-0 px-1 opacity-60 hover:opacity-100" :aria-label="tr(`${nameFor(en)} を外す`, `Remove ${nameFor(en)}`)" :title="tr('外す', 'Remove')" @click="remove(i)">×</button>
      </li>
    </ol>
    <p v-else-if="cap" class="opacity-60">{{ tr("クラフトで使うルーンを使う順に選ぶ。ソケットより多ければ前から置き換えた形がカードに出る (完成の判定には入れない)", "Pick the runes your craft uses, in order. If there are more than sockets, the card shows them replacing from the first (not part of the finish check)") }}</p>
  </div>
</template>
