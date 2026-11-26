<!--
  StageAimPanel.vue — エミュレーターの「狙う」(2026-10-09)

  オーナー「狙うボタンを押すと、この状態で一番付く確率が高い物を順に、使えるカレンシーに確率を出す。並び順は付きやすい順。冒涜も含める。
  反響も使える (使わない選択肢は無い) からセットで。安いとかじゃなくて確率を出したい。高貴なら左側・完全高貴、場合によっては上級の方が付きやすいとか」。
  計算は aim-odds.ts (ステージで打つのと同じ処理を何百回も試す)。行を押すとそのカレンシーを持ってお告げを掛ける。打ったら今の状態で出し直す。
-->
<script setup lang="ts">
import { TIER } from "../../state/for-share/tier-word";
import { REVEAL } from "../../services/emulator/emu-engine";
import { OMEN_KEY, aimChainMode, omensAllowedFor, stepCost, aimChain, aimCombos, aimDone, type AimCombo, type AimOdd, aimLabel } from "../../services/craft-stage/engine";
import { recNext } from "../../utils/rec-mode";
import { flag } from "../../web/release-flags";
import type { PatchData } from "../../vendor/poe2htc/engine/types";
import { fmtPct } from "../../utils/format-pct";
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { AIM_MAX, craftStage as s, iconOf, nameOf, priceOf } from "../../state/craft-stage";
import { displayCurrency } from "../../state/display-currency";
import { bonesFor, essenceShelf, ORBS } from "../../state/for-share/craft-stage-shelf";
import Icon from "../../components/ui/Icon.vue";
import Disclosure from "../../components/ui/Disclosure.vue";
import HelpTip from "../../components/ui/HelpTip.vue";
import DataNote from "../../components/ui/DataNote.vue";
import { logRecord } from "../../utils/log-record";
import { keepPlace, keepTopOf, scrollToTop } from "../../utils/keep-place";
import { tr } from "../../i18n/lang";
import { isPhoneWidth } from "../../utils/use-phone";

/** 分析用の記録 (狙い・今のアイテムの MOD と一緒に) */
function logAim(kind: string, extra: Record<string, unknown>): void {
  const it = s.item.value, t = s.aims.value;
  if (!it || !t.length) return;
  logRecord(kind, { base: it.base, ilvl: it.itemLevel, rarity: it.rarity, mods: [...it.prefixes, ...it.suffixes].map((m) => `${m.modId}#${m.tierIndex}${m.fractured ? "f" : ""}`), aims: t.map((x) => `${x.modId}#${x.minTierIndex}`), ...extra });
}

/** 打ち方ごとに続けて打つ回数 (当たったら今の状態に戻って続ける。aim-odds.ts の aimChain) */
const TRIALS = 2000;
/** 確率の青の札の説明 (U-18、行ごとに: 出どころ・何が仮か・どう見るか) */
const oddsNote = (): string[] => [
  tr("ゲームは MOD の重みを公表していない", "The game doesn't publish mod weights"),
  tr(`確率はサイトの重み (poe2db・コミュニティの推定を含む) で、打ち方ごとに ${TRIALS.toLocaleString()} 回打って数えた`, `Chances use the site's weights (including poe2db and community estimates), counted from ${TRIALS.toLocaleString()} simulated uses per method`),
  tr("% は目安として見る", "Treat the % as an estimate"),
];
const rows = ref<AimOdd[]>([]);
const total = ref(0);
/** 既定で出すのは上位 5 件 (残りは畳む。2026-10-09 オーナー「上位 5 個でいい、あとは畳んどけばええよデフォルトで」) */
const TOP = 5;
const showAll = ref(false);
let gen = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * 当たり方はエンジンの aimHits の sameText (同じ系統・同じ文の別 MOD も当たり。スパムシミュ・木と同じ、11-07 ブラック 57 の決め)。
 * スイッチ aimEssence: 同じ系統・同じ文のエッセンスの MOD も当たり (essence の口、M-31b。11-26 オーナー「狙えるならエッセンスも対象にしてくれ」)
 */
const hitOf = (d: PatchData) => ({ data: d, sameText: true, essence: flag("aimEssence") });
const done = computed(() => (s.item.value && s.data.value ? aimDone(s.item.value, s.aims.value, hitOf(s.data.value)) : false));

/** 今のアイテムと狙いで出し直す (少しずつ。画面を止めない) */
function recompute(): void {
  const my = ++gen;
  clearTimeout(timer);
  rows.value = [];
  total.value = 0;
  showAll.value = false;
  const d = s.data.value, it = s.item.value, t = s.aims.value;
  if (!d || !it || !t.length || done.value) return;
  const keys = [...ORBS.flatMap((g) => g.keys), ...bonesFor(it), ...essenceShelf(d, it).flatMap((g) => g.keys)];
  const combos: AimCombo[] = aimCombos(d, it, keys);
  total.value = combos.length;
  let i = 0;
  const step = (): void => {
    if (my !== gen) return;
    const t0 = performance.now();
    const out: AimOdd[] = [];
    while (i < combos.length && performance.now() - t0 < 30) {
      const c = combos[i++]!;
      out.push({ ...c, p: aimChain(d, it, t, c, TRIALS, 17, hitOf(d)), n: TRIALS });
    }
    rows.value = [...rows.value, ...out].sort(byValue);
    if (i < combos.length) timer = setTimeout(step, 0);
    else logAim("aim_odds", { top: rows.value.slice(0, 12).map((x) => ({ c: keyOf(x), p: Math.round(x.p * 1000) / 1000, cost: Math.round(costOf(x) * 100) / 100 })) });
  };
  timer = setTimeout(step, 0);
}
// カオススパムで回している間は出し直さない (1 手ごとに数千回試すと重い)。止まった時に 1 回出し直す
watch([() => s.aims.value, () => s.item.value], () => recompute(), { immediate: true });
/**
 * スマホ: 打った時に上 (工程・アイテムのカード) が伸びても、この一覧を画面の同じ高さに残す (打つたびに一覧が下へ流れて探し直していた)。
 * 画面に見えている時だけ。PC は棚の横なので動かない
 */
const panel = ref<HTMLElement | null>(null);
let keepTop: number | null = null;
watch(() => s.item.value, () => {
  const el = panel.value;
  if (!el || !isPhoneWidth()) { keepTop = null; return; }
  const r = el.getBoundingClientRect();
  keepTop = r.bottom > 0 && r.top < window.innerHeight ? r.top : null;
}, { flush: "pre" });
watch(() => s.item.value, () => {
  const el = panel.value, before = keepTop;
  keepTop = null;
  if (!el || before == null) return;
  keepTopOf(el, before);
}, { flush: "post" });
onBeforeUnmount(() => { gen++; clearTimeout(timer); });

const busy = computed(() => rows.value.length < total.value);
/**
 * 費用 (2026-10-09 オーナー「かかる費用を適正価値で。確率出したらそのままトータルで分かる、どれがコスパ良いか。付きやすさと費用対効果は違うから
 * 費用対効果順でいいや表示のランキング」)。1 回 = カレンシー + お告げ (ステージの累計と同じ相場、高貴建て)。値段が分からない物は後ろへ。
 * 確率は「当たるまで同じ打ち方を続けた時の、打った回数あたりの当たり」(aimChain。今の MOD が消えたら外れで今の状態からやり直し、やり直しの費用は足さない。
 * 2026-10-09 オーナー「消えたら外れで、やり直しは回数で」)。付くまでの平均 = 1 回 ÷ 確率。
 * 前は 1 回だけの確率で、何も消さない高貴がいつも上・ヴァールが 1 位など当てにならなかった
 */
const costOf = (r: AimCombo): number => stepCost(r, priceOf);
const perHit = (r: AimOdd): number => { const c = costOf(r); return r.p > 0 && c > 0 ? c / r.p : Infinity; };
/**
 * 並びは付きやすい順 (2026-10-09 オーナー「やっぱり付きやすさランキングじゃないとダメ、費用で並べると高貴が絶対上に来る。付きやすさで下に通貨書いてればおｋ」)。
 * 同じ確率なら付くまでの平均が安い方を上に
 */
function byValue(a: AimOdd, b: AimOdd): number { return b.p - a.p || perHit(a) - perHit(b); }
const hitRows = computed(() => rows.value.filter((r) => r.p > 0));
const shown = computed(() => (showAll.value ? hitRows.value : hitRows.value.slice(0, TOP)));
/** 棒 = 一番付きやすい行に対する割合 */
const best = computed(() => hitRows.value[0]?.p ?? 0);

const nameRow = (r: AimOdd): string => (r.currency === REVEAL ? tr("発現 (未発現の MOD)", "Reveal (unrevealed mod)") : nameOf(r.currency));
const omenNames = (r: AimOdd): string[] => r.omens.map((o) => nameOf(o));
/** 確率の % (2026-10-10 動きの揃え 5: 書き方は utils/format-pct.ts の 1 つ) */
const pct = (p: number): string => fmtPct(p);

/** その打ち方を持つ: カレンシーを持ち、お告げはその手の種類の物をこの組み合わせに揃える (ほかの種類のお告げは残す) */
function pick(r: AimOdd): void {
  if (r.currency === REVEAL) {
    if (!s.omens.value.includes(OMEN_KEY.echoes)) s.toggleOmen(OMEN_KEY.echoes);
    scrollToTop(document.querySelector("[data-reveal-panel]"), "smooth", "center");
    return;
  }
  const mine = new Set(omensAllowedFor(r.currency));
  // 先に持ってからお告げを揃える (持ち替えでお告げを入れ替える omen-memory.ts が後から上書きしないように)
  s.hold(r.currency);
  s.omens.value = [...s.omens.value.filter((o) => !mine.has(o)), ...r.omens];
}
/**
 * 回す (2026-10-09 オーナー「ここでも回したいよね、何回やったら何回付くのか」): その打ち方を今の状態から N 回 (毎回今の状態から) 打って、付いた回数。
 * 試すたびに乱数は変わる (確率の目安とは別の、実際の 1 回 1 回)
 */
const ROLLS = [10, 100, 1000] as const;
const rollN = ref<number>(100);
const rolled = ref<{ key: string; n: number; hit: number } | null>(null);
const keyOf = (r: AimOdd): string => r.currency + "|" + r.omens.join("+");
function roll(r: AimOdd): void {
  const d = s.data.value, it = s.item.value, t = s.aims.value;
  if (!d || !it || !t.length) return;
  const p = aimChain(d, it, t, r, rollN.value, (recNext() ?? Math.floor(Math.random() * 1e9)), hitOf(d));
  const hit = Math.round(p * rollN.value);
  rolled.value = { key: keyOf(r), n: rollN.value, hit };
  logAim("aim_roll", { combo: keyOf(r), n: rollN.value, hit, odds: r.p });
}
watch([() => s.aims.value, () => s.item.value], () => { rolled.value = null; });
/** 平均で何回に 1 回付くか */
const every = (p: number): string => (p <= 0 ? "" : p >= 0.995 ? tr("毎回", "Every time") : tr(`${Math.round(1 / p).toLocaleString()} 回に 1 回`, `1 in ${Math.round(1 / p).toLocaleString()}`));
/**
 * 数えた回し方を 1 行で (2026-10-16 要望 007801cc「何をどう回した数字か」)。文の分けはエンジンの aimChainMode (aimChain と同じ分かれ方)。開いた時だけ出す (文字は最低限)
 */
const howOpen = ref<string | null>(null);
function howOf(r: AimOdd): string {
  const n = nameRow(r);
  const om = r.omens.some((o) => o !== OMEN_KEY.echoes) ? tr("お告げは毎回掛け直し。", "Omens are reapplied every time. ") : "";
  const mode = aimChainMode(r);
  if (mode === "reveal") return tr("発現 (アビスの反響で 1 回引き直し) を、今の状態から繰り返す。候補に出れば当たり。", "Reveal (one reroll with Omen of Abyssal Echoes), repeated from the current state. A hit if the target is offered.");
  switch (mode) {
    case "bone":
      return tr(`${n} → 発現 (アビスの反響で 1 回引き直し)。候補に出れば当たり。毎回今の状態に戻して打ち直す。${om}`, `${n} → reveal (one reroll with Omen of Abyssal Echoes). A hit if the target is offered. Restarts from the current state every time. ${om}`);
    case "spam":
      return tr(`${n} を続けて打つ (カオススパム)。今の MOD が消えても狙いが揃えば当たり。外れたらその結果に続けて打つ。${om}`, `${n} is used repeatedly (Chaos spam). A hit when all targets are on, even if current mods were removed. A miss keeps going from the result. ${om}`);
    default:
      return tr(`${n} を続けて打つ (外れても今の MOD が残っていればそのまま)。狙いが揃えば当たり。今の MOD が消えたら今の状態に戻す。${om}`, `${n} is used repeatedly (a miss keeps going while the current mods stay). A hit when all targets are on. Restarts from the current state when a current mod is removed. ${om}`);
  }
}
const isHeld = (r: AimOdd): boolean => s.held.value === r.currency && r.omens.every((o) => s.omens.value.includes(o));
</script>

<template>
  <section v-if="s.aims.value.length" ref="panel" data-aim-panel data-rec="aim-panel" class="g-panel scroll-mt-2 p-2 text-[12px]">
    <header class="g-sec-head">
      <b class="g-sec-title">{{ tr("次の手で狙う", "Target next move") }}</b>
      <span class="flex min-w-0 flex-wrap gap-1 max-md:order-last max-md:w-full">
        <span v-for="a in s.aims.value" :key="a.modId" class="inline-flex items-center gap-1 rounded bg-[rgba(136,136,255,0.14)] py-0.5 pl-1.5 text-[12px] text-[var(--color-rarity-magic)]">{{ aimLabel(s.data.value, a) }}<button type="button" class="g-plain grid size-7 place-items-center opacity-60 hover:opacity-100" :title="tr('この MOD を外す', 'Remove this mod')" @click="s.aims.value = s.aims.value.filter((x) => x.modId !== a.modId)">×</button></span>
        <!-- 足す・変える: 選ぶ窓をもう一度 (MOD 一覧まで戻らなくていい) -->
        <button type="button" class="g-plain inline-flex min-h-7 items-center gap-1 rounded border border-dashed border-white/25 px-2 text-[12px] text-[var(--exile-color-text-secondary)] hover:bg-white/5" @click="s.aimPicker.value = { seed: null }"><Icon name="plus" class="size-3.5" />{{ s.aims.value.length < AIM_MAX ? tr("足す・変える", "Add / change") : tr("変える", "Change") }}</button>
      </span>
      <span class="flex items-center gap-1 text-[11px] text-[var(--exile-color-text-tertiary)]">{{ tr("回す回数", "Runs") }}
        <button v-for="n in ROLLS" :key="n" type="button" :data-rec="`aim-n:${n}`" class="g-tab !min-h-[26px] !px-2 !text-[11px]" :class="rollN === n ? 'on' : ''" @click="rollN = n">{{ n.toLocaleString() }}</button>
      </span>
      <HelpTip :title="tr('次の手で狙う', 'Target next move')" :width="320">
        <p><DataNote mark :hint="oddsNote()" class="mr-1" />{{ tr(`今の状態から同じ打ち方 (カレンシーとお告げの組み合わせ) を当たるまで続けた時に、狙いの MOD (その${TIER}以上。最大 6 つで、全部揃って当たり) が付く確率。打ち方ごとに ${TRIALS.toLocaleString()} 回打った目安です。`, `The chance that the target mods (that tier or better; up to 6, a hit when all are on) roll when you repeat the same method (currency + omen combo) from the current state until it hits. An estimate from ${TRIALS.toLocaleString()} uses per method.`) }}</p>
        <p class="mt-1">{{ tr("今付いている MOD が消えたら外れで、今の状態からやり直します。外れても続けられる時 (空きがまだある など) はそのまま続けます。", "If a mod currently on the item is removed, it counts as a miss and restarts from the current state. If a miss still allows continuing (e.g. there is still an open slot), it keeps going.") }}</p>
        <p class="mt-1">{{ tr("冒涜は骨の後の発現の候補 (アビスの反響の引き直しを含む) に出れば当たり。", "Desecrated mods count as a hit if they appear among the reveal options after an Abyssal Bone (including Omen of Abyssal Echoes rerolls).") }}</p>
        <p class="mt-1">{{ tr("並びは付きやすい順。行の下に 1 回の費用と付くまでの平均 (1 回の費用 ÷ 確率、カレンシーとお告げの相場) を出します。", "Sorted by chance. Each row shows the cost per use and the average cost to hit (cost per use ÷ chance, at currency and omen market prices).") }}</p>
        <p class="mt-1 text-[var(--exile-color-text-secondary)]">{{ tr("行を押すと、そのカレンシーを持ってお告げを掛けます。打つと今の状態で出し直します。", "Click a row to hold that currency and apply its omens. After each use the list is recalculated from the new state.") }}</p>
      </HelpTip>
      <button type="button" class="ml-auto grid size-8 place-items-center rounded text-[var(--exile-color-text-tertiary)] hover:bg-white/10 hover:text-[var(--exile-color-text-primary)]" :title="tr('狙うのをやめる', 'Stop targeting')" @click="s.aims.value = []"><Icon name="x" class="size-4" /></button>
    </header>
    <p v-if="done" class="text-emerald-300">{{ tr("もう全部付いています", "All targets are already on the item") }}</p>
    <template v-if="!done">
      <p class="mb-0.5 flex items-center justify-end gap-2 pr-[108px] text-[10px] text-[var(--exile-color-text-tertiary)]"><DataNote small :text="tr('確率は目安', 'Estimated odds')" :hint="oddsNote()" />{{ tr("付きやすい順", "By chance") }}</p>
      <ol class="flex flex-col gap-1">
        <!-- 「回す」は行のボタンの中に入れられない (ボタンの入れ子) ので、行の右端に重ねる (2026-10-10 動きの揃え 6: span role=button をやめた) -->
        <li v-for="(r, i) in shown" :key="r.currency + r.omens.join('+')" class="group">
          <div class="relative"><button type="button" :data-rec="`aim-row:${r.currency}${r.omens.length ? '+' + r.omens.join('+') : ''}`" class="g-plain flex w-full items-center gap-2 rounded py-1.5 pl-2 pr-[108px] text-left transition" :class="isHeld(r) ? 'bg-[rgba(163,52,42,0.35)] ring-1 ring-[var(--exile-color-border-brass)]' : 'group-hover:bg-white/[0.05]'" @click="keepPlace($event.currentTarget as Element, () => pick(r))">
            <span class="w-5 shrink-0 text-right tabular-nums text-[var(--exile-color-text-tertiary)] max-md:hidden">{{ i + 1 }}</span>
            <span class="flex shrink-0 items-center -space-x-1.5">
              <img v-if="r.currency !== REVEAL && iconOf(r.currency)" :src="iconOf(r.currency)" alt="" class="size-7 object-contain" />
              <img v-for="o in r.omens" :key="o" :src="iconOf(o)" alt="" class="size-6 object-contain" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block leading-snug text-[var(--exile-color-text-primary)] md:truncate">{{ nameRow(r) }}</span>
              <span v-if="r.omens.length" class="block text-[11px] leading-snug text-violet-200/80 md:truncate">+ {{ omenNames(r).join(tr("・", ", ")) }}</span>
              <span class="block text-[11px] text-[var(--exile-color-text-tertiary)]">{{ every(r.p) }}<template v-if="costOf(r) > 0"> · {{ tr("1 回", "Per use") }} {{ displayCurrency.money(costOf(r)) }} · {{ tr("付くまで平均", "Avg to hit") }} {{ displayCurrency.money(perHit(r)) }}</template><template v-if="rolled?.key === keyOf(r)"> · <b class="text-emerald-300">{{ tr(`${rolled.n.toLocaleString()} 回中 ${rolled.hit.toLocaleString()} 回付いた`, `Hit ${rolled.hit.toLocaleString()} of ${rolled.n.toLocaleString()}`) }}</b></template></span>
            </span>
            <span class="w-24 shrink-0 max-md:hidden">
              <span class="block h-1.5 overflow-hidden rounded-full bg-white/10"><span class="block h-full rounded-full bg-[var(--exile-color-accent-focus)]" :style="{ width: `${best ? (r.p / best) * 100 : 0}%` }"></span></span>
            </span>
            <!-- 確率 (並びの元)。費用は名前の下 -->
            <b class="w-14 shrink-0 whitespace-nowrap text-right tabular-nums text-[14px]" :class="i === 0 ? 'text-[var(--exile-color-text-title)]' : 'text-[var(--exile-color-text-primary)]'">{{ pct(r.p) }}</b>
          </button>
          <span class="absolute inset-y-0 right-2 flex items-center gap-1"><button type="button" class="g-plain grid size-7 place-items-center rounded text-[var(--exile-color-text-tertiary)] hover:bg-white/10 hover:text-[var(--exile-color-text-primary)]" :title="tr('数えた回し方', 'How this was counted')" :aria-expanded="howOpen === keyOf(r)" @click="howOpen = howOpen === keyOf(r) ? null : keyOf(r)"><Icon :name="howOpen === keyOf(r) ? 'chevron-up' : 'chevron-down'" class="size-4" /></button><button type="button" :data-rec="`aim-roll:${r.currency}${r.omens.length ? '+' + r.omens.join('+') : ''}`" class="g-btn sm" :title="tr(`今の状態から ${rollN.toLocaleString()} 回続けて打って何回付くか (当たったら・今の MOD が消えたら今の状態から)`, `Use it ${rollN.toLocaleString()} times from the current state and count the hits (restarting from the current state after a hit or when a current mod is removed)`)" @click="roll(r)">{{ tr("回す", "Run") }}</button></span></div>
          <p v-if="howOpen === keyOf(r)" class="px-2 pb-1 text-[11px] leading-snug text-[var(--exile-color-text-secondary)] md:pl-9">{{ howOf(r) }}</p>
        </li>
      </ol>
      <p v-if="busy" class="mt-1 text-[11px] text-[var(--exile-color-text-tertiary)]">{{ tr("計算中…", "Calculating…") }} {{ rows.length }} / {{ total }}</p>
      <p v-else-if="!hitRows.length" class="text-[var(--exile-color-text-secondary)]">{{ tr("今の状態ではどの打ち方でも付きません (空きが無い・同じ系統が付いている・アイテムレベルが足りない など)", "No method can roll this from the current state (no open slot, same group already on the item, item level too low, etc.)") }}</p>
      <Disclosure v-if="hitRows.length > TOP" v-model:open="showAll" :rest="hitRows.length - TOP" class="mt-1 min-h-8" />
    </template>
  </section>
</template>
