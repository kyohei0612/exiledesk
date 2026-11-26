<!--
  TreeStartPick.vue — スタートの箱の重ね窓 (TreeStartPage.vue) の中身: 始まりの形。
  10-23 オーナー「スタートは切り替えのボタンを置かず印で決まる」: 0 完成形の設定でフラクチャーの印がある = 印のどれか 1 つが ✦ のレア + 外れ (✦ 1 + 外れ 3、店売り・フラクチャー直後の再現)、
  印が無い = 白 (ノーマル) から。どちらも「＋」で狙いの MOD を足す (印ありは外れを差し替える = 外れが 1 つ減る)。ルーンは先に差す。
  作るのはエンジンの入口 (tree-sample の startItemOf → fractureStart / startWith)。作れない時は見本の理由を出す。前の始め方 4 つ・乱数の MOD の数はやめた
-->
<script setup lang="ts">
import { computed } from "vue";
import { applyCurrency, baseSocketsOf, freshItem, limitOf, mulberry32, runeIdByName, RUNES, runeEffectFor, sideOfMod, socketCapOf } from "../../../services/craft-stage/engine";
import { fractureMarks, migrateStart, multiFracWhite, START_JUNK, startOf, startRarity, type Aim, type TreeStart } from "../../../services/simulator/tree/tree-model";
import { startFitsMagic } from "../../../services/simulator/tree/tree-model-start";
import { flag } from "../../../web/release-flags";
import { startItemOf } from "../../../services/simulator/tree/tree-sample";
import { craftStage as s } from "../../../state/craft-stage";
import { nameOf, tr } from "../../../i18n/lang";
import { useTree } from "./use-tree";
import { sureFracText } from "./tree-names";

/** 始め方の窓から開いた (S-13d): 印を変える道と白の一言は出さない (✦ はその窓の ☑ で選ぶ) */
const props = defineProps<{ inAsk?: boolean }>();
const t = useTree();
const st = computed(() => startOf(t.doc.value));
const marks = computed(() => fractureMarks(t.doc.value));

/** 始まりの形を書き換える (前の版の形は先に今の形へ。レアリティは印と＋から決まる。1 つ戻すで戻せる) */
function change(fn: (x: TreeStart) => void): void { t.edit((d) => { migrateStart(d); fn(d.start!); d.start!.rarity = startRarity(d, s.data.value); }); }
/** (S-12c・S-12d、スイッチ startShape) フラクチャー済みから始めない木は ＋MOD の数と側で格、マジックに入る形はマジック / レアを選べる */
const shape = flag("startShape");
const fromWhite = computed(() => shape && !(marks.value.length && st.value.from !== "four"));
const fitsMagic = computed(() => startFitsMagic(t.doc.value, s.data.value));
/** このベースにマジックがあるか (E-18c の白・マジックの無いベースはエンジンの新品がレアから。選びを出さない) */
const magicBase = computed(() => !!s.data.value && freshItem(s.data.value, t.doc.value.base, t.doc.value.itemLevel, "magic").rarity === "magic");
const setAsRare = (on: boolean): void => change((x) => { if (on) x.asRare = true; else delete x.asRare; });
/** ＋で足せる数: このベースのレアの枠 (エンジンの limitOf)、印ありなら ✦ の 1 つを引く (10-25 外れは付けず ✦ だけから) */
const plusMax = computed(() => {
  const d = s.data.value;
  if (!d) return 0;
  const it = freshItem(d, t.doc.value.base, t.doc.value.itemLevel, "rare");
  return limitOf(it, "prefix") + limitOf(it, "suffix") - (marks.value.length && !fromWhite.value ? 1 : 0);
});
/** ＋で足せる狙い (完成の狙いのうち、印でも＋済みでもない物) */
const addable = computed(() => t.goals.value.filter((a) => !a.fractured && !st.value.mods.some((m) => m.modId === a.modId)));
/** ルーンの池の MOD (コルの狩りのマークスマン MOD など) が連れてくるルーンの英語名 (無ければ null) */
const runeEnOfMod = (modId: string): string | null => { const id = s.data.value?.mods.get(modId)?.rune; return id ? Object.keys(RUNES).find((en) => runeIdByName(en) === id) ?? null : null; };
// ＋ で足すと連れてきたルーンもルーンの欄の行に入れる。MOD を × で外してもルーンは残り、ルーンの行の × で抜ける
// (11-08 オーナー「Aで」。前は MOD の裏で黙って差して MOD と一緒に抜け、高貴などで狙いのマークスマン MOD が付かなくなった、AR0Mgff7)
const add = (a: Aim): void => change((x) => { x.mods.push({ modId: a.modId, tier: a.tier }); const en = runeEnOfMod(a.modId); if (en && !(x.runes ?? []).includes(en)) x.runes = [...(x.runes ?? []), en]; });
const remove = (i: number): void => change((x) => { x.mods.splice(i, 1); });
const junkLeft = computed(() => Math.max(0, START_JUNK - st.value.mods.length));
/** (S-12e、スイッチ startShape) 始まりの外れ MOD: 側ごとの数だけ (何の MOD かは見ない)。側の空き (エンジンの limitOf) まで足せる */
const SIDES = ["prefix", "suffix"] as const;
const junkN = (side: (typeof SIDES)[number]): number => (fromWhite.value ? st.value.junk?.[side] ?? 0 : 0);
const used = computed(() => st.value.mods.length + junkN("prefix") + junkN("suffix"));
const sideRoom = (side: (typeof SIDES)[number]): boolean => {
  const d = s.data.value, it = fresh.value;
  return !!d && !!it && st.value.mods.filter((m) => sideOfMod(d, m.modId) === side).length + junkN(side) < limitOf(it, side);
};
const junkTag = (side: (typeof SIDES)[number]): string => (side === "prefix" ? tr("P 外れ MOD", "P Miss mod") : tr("S 外れ MOD", "S Miss mod"));
const addJunkMod = (side: (typeof SIDES)[number]): void => change((x) => { x.junk = { ...x.junk, [side]: (x.junk?.[side] ?? 0) + 1 }; });
const removeJunkMod = (side: (typeof SIDES)[number]): void => change((x) => { const n = (x.junk?.[side] ?? 0) - 1; const j = { ...x.junk }; if (n > 0) j[side] = n; else delete j[side]; if (Object.keys(j).length) x.junk = j; else delete x.junk; });

/** 差せるルーン (今のゲームに有るルーンのうち、このベースのレアに差せる物。ソウルコアなどは出さない) とソケットの上限 */
const fresh = computed(() => (s.data.value ? freshItem(s.data.value, t.doc.value.base, t.doc.value.itemLevel, "rare") : null));
// 上限 = 規格外のソケットの数 − 始まりの MOD が差すルーン (コルの狩りなど)。超えて開けない (11-07 オーナー「入れ替え可能」、もっと差すのは木のルーンの手でソケットを押して入れ替え)
const cap = computed(() => {
  const d = s.data.value, it = fresh.value;
  if (!d || !it || !socketCapOf(it.base, it.cls.category)) return 0;
  const byMod = new Set([...st.value.mods, ...marks.value].flatMap((m) => { const r = d.mods.get(m.modId)?.rune; return r ? [r] : []; }));
  return Math.max(0, baseSocketsOf(it.base, it.cls.category) - [...byMod].filter((id) => !runes.value.some((en) => runeIdByName(en) === id)).length);
});
const runeChoices = computed(() => {
  const d = s.data.value, it = fresh.value;
  if (!d || !it || !socketCapOf(it.base, it.cls.category)) return [];
  // 差せるかはエンジンの applyCurrency (ソケット 1 つの形で聞く)、効果は runeEffectFor
  return Object.entries(RUNES).filter(([en, r]) => r.kind === "rune" && r.available !== false && applyCurrency(d, { ...it, sockets: 1 }, `rune:${en}`, mulberry32(1)).applied)
    .map(([en, rune]) => { const e = runeEffectFor(rune, it.cls.category); return { en, name: nameOf({ en, ja: rune.ja }), effect: e ? tr(e.ja, e.en) : "" }; });
});
const runeName = (en: string): string => runeChoices.value.find((r) => r.en === en)?.name ?? en;
const runes = computed(() => st.value.runes ?? []);
const addRune = (en: string): void => { if (en) change((x) => { x.runes = [...(x.runes ?? []), en]; }); };
const removeRune = (i: number): void => change((x) => { x.runes = (x.runes ?? []).filter((_, j) => j !== i); if (!x.runes.length) delete x.runes; });

/** 作れない時の理由 (エンジンの force・ルーンの理由。枠が足りない・同じ系統・ソケットが足りないなど) */
/** ✦ が 2 つ以上 = 白ベースからだけ (始め方の切り替えを出さない、S-13) */
const multiWhite = computed(() => multiFracWhite(t.doc.value));
const problem = computed(() => (s.data.value ? startItemOf(s.data.value, t.doc.value, mulberry32(1)).note : null));
</script>

<template>
  <div data-tree-start-pick class="flex min-h-0 flex-1 flex-col gap-3">
    <!-- 形は印で決まる (10-23 オーナー)。印を変えるのは 0 完成形の設定 -->
    <div v-if="marks.length" data-tree-start-shape="fractured" class="flex flex-col gap-1 rounded-md border border-amber-400/40 bg-amber-500/10 px-2 py-1.5 text-[13px]">
      <!-- ✦ が 2 つ以上は白ベースからだけ (S-13) -->
      <p v-if="multiWhite" data-tree-start-multi-white>{{ tr(`✦ が ${marks.length} つなので白 (ノーマル) のベースから。ツリーの中でフラクチャー (✦ のどれか 1 つが必ず固定、素材 ${sureFracText()})。フラクチャー済みから始めるなら ✦ を 1 つに`, `${marks.length} ✦ marks, so start from a white (normal) base. Fracture in the tree (one ✦ is always fixed, materials ${sureFracText()}). To start from a fractured item, keep just one ✦`) }}</p>
      <p v-else-if="st.from === 'four'">{{ tr(`白 (ノーマル) のベースから。ツリーの中でフラクチャー (必ず成功、素材 ${sureFracText()})`, `From a white (normal) base. Fracture in the tree (sure success, materials ${sureFracText()})`) }}</p>
      <p v-else>{{ junkLeft ? tr(`✦ フラクチャーの候補 ${marks.length} つのどれか 1 つが固定されたレア + 外れ ${junkLeft}`, `A rare with one of ${marks.length} ✦ candidates fractured + ${junkLeft} miss mod(s)`) : tr(`✦ フラクチャーの候補 ${marks.length} つのどれか 1 つだけが付いたレア (外れはツリーの中で付ける)`, `A rare with only one of ${marks.length} ✦ candidates (fractured); add other mods in the tree`) }}</p>
      <ul class="flex flex-col gap-0.5">
        <li v-for="a in marks" :key="a.modId" data-tree-start-mark class="min-w-0 truncate vo:overflow-visible vo:whitespace-normal vo:break-words text-mod-fractured" :title="t.startModLabel(a, true)">✦ {{ t.startModLabel(a, true) }} <span v-if="marks.length > 1" class="text-[11px] opacity-60">{{ tr(`(1/${marks.length})`, `(1/${marks.length})`) }}</span></li>
      </ul>
      <!-- フラクチャーの始め方 (前は印を付けた時の 2 択 TreeFractureAsk と同じ、10-26 夜にツリーへ行く時の窓 TreeStartAsk へまとめた。10-24 夜オーナー) -->
      <div v-if="!multiWhite" data-tree-start-from class="flex flex-wrap items-center gap-1">
        <button type="button" data-tree-start-from-k="fractured" class="g-tab !min-h-[26px] !px-2 !text-[12px]" :class="st.from === 'fractured' ? 'on' : ''" :title="tr('✦ が付いたレアを買って始める', 'Buy a rare that already has the ✦ mod')" @click="t.setStartFrom('fractured')">{{ tr("フラクチャー済みから", "From fractured") }}</button>
        <button type="button" data-tree-start-from-k="four" class="g-tab !min-h-[26px] !px-2 !text-[12px]" :class="st.from === 'four' ? 'on' : ''" :title="tr(`4 MOD のレアにフラクチャー。必ず成功として、素材とオーブは ${sureFracText()}`, `Fracture a 4-mod rare. Counted as a sure success, with materials and orbs ${sureFracText()}`)" @click="t.setStartFrom('four')">{{ tr(`フラクチャー前から ${sureFracText().split(" ")[0]}`, `Pre-fracture ${sureFracText().split(" ")[0]}`) }}</button>
      </div>
    </div>
    <p v-else-if="!props.inAsk" data-tree-start-shape="white" class="rounded-md bg-white/[0.04] px-2 py-1.5 text-[13px]">{{ tr("白 (ノーマル) から始める。✦ から始めるなら 0 完成形の設定で MOD にフラクチャーの印を付ける", "Start from a white (normal) base. To start from ✦, mark mods as fractured in 0 Final item") }}</p>
    <button v-if="!props.inAsk" type="button" data-tree-start-to-goal class="g-btn sm self-start" @click="t.startPage.value = false; t.goalPage.value = 2">{{ tr("0 完成形の設定で印を変える →", "Change the marks in 0 Final item →") }}</button>

    <!-- ＋ = 狙いの MOD を付けて始める (印ありは外れを差し替える) -->
    <!-- フラクチャー前からは白から始まるので＋の MOD は無し -->
    <div v-if="fromWhite || !(marks.length && st.from === 'four')" data-tree-start-plus class="flex flex-col gap-1 text-[13px]">
      <p>{{ marks.length && !fromWhite ? tr(`＋ 外れを狙いの MOD に差し替える (${st.mods.length} / ${plusMax})`, `+ Replace miss mods with targets (${st.mods.length} / ${plusMax})`) : tr(`＋ 始まりに付いている MOD (${used} / ${plusMax})`, `+ Mods already on the start (${used} / ${plusMax})`) }}</p>
      <div v-for="(m, i) in st.mods" :key="m.modId" data-tree-start-row class="flex min-w-0 items-center gap-1.5 rounded-md bg-sky-500/15 px-2 py-1">
        <span class="min-w-0 flex-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-words text-sim-crafted" :title="t.startModLabel(m)">{{ t.startModLabel(m) }}</span>
        <button type="button" data-tree-start-remove class="shrink-0 px-1 opacity-60 hover:opacity-100" :title="tr('外す', 'Remove')" @click="remove(i)">×</button>
      </div>
      <!-- (S-12e) 始まりの外れ MOD の行 (側ごとの数だけ、何の MOD かは 1 例) -->
      <template v-for="side in SIDES" :key="side">
        <div v-for="k in junkN(side)" :key="`${side}-${k}`" data-tree-start-junk :data-side="side" class="flex min-w-0 items-center gap-1.5 rounded-md bg-white/[0.06] px-2 py-1">
          <span class="min-w-0 flex-1 truncate opacity-80">{{ junkTag(side) }}</span>
          <button type="button" data-tree-start-junk-remove class="shrink-0 px-1 opacity-60 hover:opacity-100" :title="tr('外す', 'Remove')" @click="removeJunkMod(side)">×</button>
        </div>
      </template>
      <div v-if="used < plusMax" class="flex flex-wrap gap-1">
        <template v-if="fromWhite"><button v-for="side in SIDES.filter(sideRoom)" :key="side" type="button" data-tree-start-junk-add :data-side="side" class="g-tab !min-h-[26px] !px-2 !text-[12px]" :title="tr('狙いでない MOD を 1 つ付けて始める (どの MOD かは見ない)', 'Start with one non-target mod (which mod does not matter)')" @click="addJunkMod(side)">{{ side === "prefix" ? tr("＋ 外れ MOD (プレ)", "+ Miss mod (prefix)") : tr("＋ 外れ MOD (サフィ)", "+ Miss mod (suffix)") }}</button></template>
        <button v-for="a in addable" :key="a.modId" type="button" data-tree-start-add class="g-tab !min-h-[26px] max-w-full !px-2 !text-[12px] vo:whitespace-normal vo:text-left vo:!px-3 vo:!py-1.5" :title="t.startModLabel(a)" @click="add(a)"><span class="truncate vo:overflow-visible vo:whitespace-normal vo:break-words">＋ {{ t.startModLabel(a) }}</span></button>
        <span v-if="!addable.length" class="text-[12px] opacity-60">{{ t.goals.value.length ? tr("足せる狙いが無い (印・＋済み)", "No more targets to add") : tr("完成の狙いがまだ無い (0 完成形の設定で決める)", "No final targets yet (set them in 0 Final item)") }}</span>
      </div>
      <!-- (S-12c・S-12d) 始まりの格: マジックの枠 (プレ 1・サフィ 1) に入る形だけマジック / レアを選べる -->
      <label v-if="fromWhite && used && fitsMagic && magicBase" data-tree-start-rarity class="flex items-center gap-2">
        <span class="flex-1">{{ tr("始まりの格", "Start rarity") }}</span>
        <select class="h-7 rounded-md border border-white/15 bg-black/40 px-1 text-[12px]" :value="st.asRare ? 'rare' : 'magic'" @change="setAsRare(($event.target as HTMLSelectElement).value === 'rare')">
          <option value="magic">{{ tr("マジックで始める", "Start as Magic") }}</option>
          <option value="rare">{{ tr("レアで始める", "Start as Rare") }}</option>
        </select>
      </label>
      <p v-else-if="fromWhite && used && magicBase" data-tree-start-rarity-fixed class="text-[12px] opacity-70">{{ tr("レアで始める (同じ側に 2 つ以上あるのでマジックにならない)", "Starts as Rare (2+ mods on one side can't be Magic)") }}</p>
    </div>
    <!-- ルーン (ソケットの上限まで。セールの凱旋のサフィックス +1・コルの狩りのマークスマン MOD など) -->
    <div v-if="cap || runes.length" data-tree-start-runes class="flex flex-col gap-1 text-[13px]">
      <div class="flex items-center gap-2">
        <span class="flex-1">{{ tr(`ルーン (${runes.length} / ${cap})`, `Runes (${runes.length} / ${cap})`) }}</span>
        <select v-if="runes.length < cap" data-tree-start-rune-add class="h-7 max-w-[60%] rounded-md border border-white/15 bg-black/40 px-1 text-[12px]" :value="''" @change="addRune(($event.target as HTMLSelectElement).value); ($event.target as HTMLSelectElement).value = ''">
          <option value="">{{ tr("＋ ルーンを差す", "+ Socket a rune") }}</option>
          <option v-for="r in runeChoices" :key="r.en" :value="r.en">{{ r.name }}{{ r.effect ? ` — ${r.effect}` : "" }}</option>
        </select>
      </div>
      <div v-for="(en, i) in runes" :key="`${en}-${i}`" data-tree-start-rune class="flex min-w-0 items-center gap-1.5 rounded-md bg-white/[0.04] px-2 py-1">
        <span class="min-w-0 flex-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-words text-violet-200" :title="en">{{ runeName(en) }}</span>
        <button type="button" class="shrink-0 px-1 opacity-60 hover:opacity-100" :title="tr('外す', 'Remove')" @click="removeRune(i)">×</button>
      </div>
    </div>
    <p v-if="problem" data-tree-start-problem class="rounded-md border border-rose-400/50 bg-[#2a1416] px-2 py-1 text-[12px] text-rose-100">{{ tr(`この形は作れない: ${problem}`, `Can't make this: ${problem}`) }}</p>
  </div>
</template>
