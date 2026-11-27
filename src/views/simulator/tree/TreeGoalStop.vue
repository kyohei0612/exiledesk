<!--
  TreeGoalStop.vue — 結果のまとめの止まりの欄の「予期せぬ狙い MOD」(S-33g ②)。止まった人を「どの手の箱 → 原因」で並べる。
  オーナー 11-16「詳細ボタンだして〇段目の箱にこの手の札を刺して狙い無しの手で狙いMODが付きツリーが止まった」「詳細ボタンで止まりとして数える方で」
  「よーは箱が止まった時→原因→予期せぬかマジバグか　でいこうかなってるならいいけど」(ブラック 122 経由)。
  原因は 3 つ: 狙い無しの手で狙いが先に付いた (goalStop)・エッセンス / 合金と同じ系統が先に付いた (essStop、S-33e ⑧)・☑ した狙いが低いティアで付いた (lowStop、S-33g)。
  数えは tree-run (止まりの人数にも入っている)。行を押すとその手の箱へ寄る。もう 1 つの「木の不具合」は TreeRunReport が並べる
  (スイッチ stopWin、S-33e ⑧) 開いた中身を案イに: 止めた手ごとに左に大きく「n 回 止まり」、主役は打てなかったエッセンス / 合金の名前、
  邪魔した (先に付いた) MOD は ✕ と棒で多い順 3 つまで。手の長い一覧は出さない (オーナー 11-25「予期せぬはイ」「長い文章読まないからここも工夫して分かりやすくね」)
  → 11-25 決め直し: 「詳細」と長い見出しは出さず、沼った場所と同じカード (TreeRunCard、赤) をそのまま並べる。主役「n 段目 <エッセンス> が打てない」、
  補足「先に付いた: <MOD> ×n・…」、黄色「そのたび最初から作り直す (1 人 10 回まで)」(オーナー「予期せぬも詳細いらんしUI一緒にしてくれ沼と止まり」「沼は紫で止まりは赤」)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import { useTree } from "./use-tree";
import { handLabel, handName, modShort } from "./tree-names";
import type { StopWinRow } from "../../../services/simulator/tree/tree-run-retry";
import type { Aim } from "../../../services/simulator/tree/tree-model";
import { tr } from "../../../i18n/lang";
import { goalRetryMax } from "../../../services/simulator/tree/tree-run-retry";
import TreeRunCard from "./TreeRunCard.vue";
import { bugKey } from "./tree-bug-send";
import { useBugSend } from "./use-bug-send";
import { flag } from "../../../web/release-flags";

const props = defineProps<{ goalStop?: Record<string, number>; essStop?: Record<string, number>; lowStop?: Record<string, number>; /** 止まりの窓 (スイッチ stopWin。古い結果には無い) */ win?: Record<string, StopWinRow> }>();
const emit = defineEmits<{ go: [id: string] }>();
const t = useTree();
const open = ref(false);
/** 予測不可の呼び名・茶色 (S-33e ⑨、スイッチ unpredict。オーナー 11-25「止まりが0人だけど止まりって出るの違うね。これ予測不可の話でしょ」) */
type Kind = "goal" | "ess" | "low";
const rows = computed(() => ([["goal", props.goalStop], ["ess", props.essStop], ["low", props.lowStop]] as const)
  .flatMap(([kind, m]) => Object.entries(m ?? {}).map(([id, n]) => ({ id, n, kind: kind as Kind })))
  .filter((r) => t.doc.value.boxes[r.id]?.hand).sort((a, z) => z.n - a.n));
const total = computed(() => rows.value.reduce((a, r) => a + r.n, 0));
const hand = (id: string): string => { const h = t.doc.value.boxes[id]?.hand; return h ? handLabel(h) : ""; };
/** 案イの組 (止めた手 × 原因 × 打てなかった手)。多い順に 3 組まで、残りは「ほか n 回」 */
const WIN_MAX = 3, MOD_MAX = 3;
const cards = computed(() => (props.win ? Object.values(props.win) : []).filter((r) => t.doc.value.boxes[r.at]?.hand).sort((a, z) => z.n - a.n));
const restN = computed(() => cards.value.slice(WIN_MAX).reduce((a, r) => a + r.n, 0));
/** 邪魔した MOD の短い名前 (木の札と同じ modShort) */
const modName = (id: string): string => modShort(t.aimShort({ modId: id, tier: 1 } as Aim));
const modsOf = (r: StopWinRow): Array<[string, number]> => Object.entries(r.mods).sort((a, z) => z[1] - a[1]).slice(0, MOD_MAX);
/** 主役の 1 行 = 「n 段目」・手の名前 (青)・原因。ess は打てなかったエッセンス / 合金の箱の段、ほかは止めた手の箱の段 */
function headOf(r: StopWinRow): { step: number; name: string; text: string } {
  const h = t.doc.value.boxes[r.at]?.hand, own = h ? handName(h.currency) : "";
  if (r.kind === "ess") return { step: stepOf(t.doc.value, r.box && t.doc.value.boxes[r.box] ? r.box : r.at), name: r.hand ? handName(r.hand) : tr("エッセンス / 合金", "The essence / alloy"), text: tr("が打てない", " couldn't be used") };
  if (r.kind === "low") return { step: stepOf(t.doc.value, r.at), name: own, text: tr(" で狙いの MOD が低いティアで付いた", " added a target mod at a low tier") };
  return { step: stepOf(t.doc.value, r.at), name: own, text: tr(" で狙いの MOD が先に付いた", " added a target mod too early") };
}
/** 下の小さい 1 行 = 先に付いた MOD と回数 (多い順 3 つ)・ess はどの段の何の手で付いたか */
function subOf(r: StopWinRow): string {
  const h = t.doc.value.boxes[r.at]?.hand, nm = h ? handName(h.currency) : "", step = stepOf(t.doc.value, r.at);
  const ms = modsOf(r).map(([id, n]) => `${modName(id)} ×${n}`).join(tr("・", ", "));
  const by = r.kind === "ess" ? tr(` (${step} 段目の${nm}で)`, ` (by the ${nm} at step ${step})`) : "";
  if (!ms) return r.kind === "ess" ? tr(`${step} 段目の${nm}で先に付いた MOD のせい`, `Blocked by a mod added earlier by the ${nm} at step ${step}`) : "";
  return (r.kind === "ess" ? tr("先に付いた: ", "Added first: ") : tr("付いた: ", "Added: ")) + ms + by;
}
/** 1 行 = どの手の箱 → 原因 */
function line(id: string, n: number, kind: Kind): string {
  const at = tr(`${stepOf(t.doc.value, id)} 段目「${hand(id)}」`, `Step ${stepOf(t.doc.value, id)} "${hand(id)}"`), cnt = tr(`${n} ${"回"}`, `${n} run${n === 1 ? "" : "s"}`);
  if (kind === "ess") return tr(`${at} → 後のエッセンス / 合金と同じ系統の MOD が先に付き、打てずに止まった (${cnt})`, `${at} → added a mod of the same group as a later essence / alloy, which then couldn't be used (${cnt})`);
  if (kind === "low") return tr(`${at} → ☑ した狙いの MOD が低いティアで付き、以後この狙いが付かないので止まった (${cnt})`, `${at} → the checked target mod was added at a low tier and can no longer hit (${cnt})`);
  // スイッチ oddStop (S-21b): 偶然付いた狙いで後の手の結果に合う箱が無く止まった人もこの行 (☑ の手を通らない人もいるので文を広げる)
  return tr(`${at} → 狙い無しの手で狙いの MOD が偶然付き、後の手で止まった (${cnt})`, `${at} → an untargeted craft added the target mod by chance, and a later craft stopped (${cnt})`);
}
/**
 * (S-33e ⑨、スイッチ oddSend) 予測不可のカードの下にも止まりと同じ「不具合を送る」(押した時だけ送る。数え・待ち・同じ物は 1 回は止まりと同じ tree-bug-send)。
 * オーナー 11-28「Bやな、止まりも不具合報告100人で出るやつと同じ」。予測不可のデータを集めて、100 人回しで予測不可が出ない木に直す手がかりにする
 */
const ODD_SEND = flag("oddSend" as Parameters<typeof flag>[0]);
const bs = useBugSend(), sentKeys = bs.sentKeys;
const keyOf = (r: StopWinRow): string => bugKey(t.doc.value, r.at, `odd|${r.kind}|${r.hand ?? ""}|${r.box ?? ""}`);
/** 送る文 = カードの見出し + 付いた MOD + 回数 (画面の状態・木は送りの口が自動で付ける) */
function oddReport(r: StopWinRow): string {
  const h = headOf(r), sub = subOf(r);
  return tr(`予測不可 ${r.n} 回: ${h.step} 段目「${h.name}」${h.text.trimStart()}。${sub ? `${sub}。` : ""}原因の種類: ${r.kind}`, `Unpredictable ×${r.n}: step ${h.step} "${h.name}"${h.text}. ${sub ? `${sub}. ` : ""}Kind: ${r.kind}`);
}
const sendOdd = (r: StopWinRow): Promise<void> => bs.send(keyOf(r), r.at, () => oddReport(r), r.kind);
</script>

<template>
  <div v-if="total" data-tree-goal-stop class="mt-1">
    <template v-if="cards.length">
      <div v-for="r in cards.slice(0, WIN_MAX)" :key="`${r.kind}|${r.at}|${r.hand ?? ''}`">
        <TreeRunCard data-tree-stop-win :data-kind="r.kind" tone="odd" :n="r.n" :unit="tr('回', '')" :label="tr('予測不可', 'unpredictable')" @go="emit('go', r.box && r.kind === 'ess' && t.doc.value.boxes[r.box] ? r.box : r.at)">
          {{ tr(`${headOf(r).step} 段目 `, `Step ${headOf(r).step} `) }}<span class="text-sky-300">{{ headOf(r).name }}</span><span class="whitespace-nowrap">{{ headOf(r).text }}</span>
          <template v-if="subOf(r)" #sub>{{ subOf(r) }}</template>
          <template #more>↻ {{ tr(`そのたび最初から作り直す (1 人 ${goalRetryMax()} 回まで)`, `Each time the run restarts from the start (up to ${goalRetryMax()} per run)`) }}</template>
        </TreeRunCard>
        <div v-if="ODD_SEND" class="mt-0.5 flex justify-end">
          <button type="button" data-tree-odd-send :data-sent="sentKeys.has(keyOf(r)) || undefined" class="g-btn sm" :disabled="bs.disabled(keyOf(r))" :title="bs.title(keyOf(r))" @click="sendOdd(r)">{{ bs.label(keyOf(r)) }}</button>
        </div>
      </div>
      <p v-if="restN" class="mt-0.5 text-[10px] text-[#d8bf9c]/75">{{ tr(`ほか ${restN} 回`, `${restN} more`) }}</p>
    </template>
    <div v-else class="border-t border-rose-400/25 pt-1">
      <div class="flex items-center gap-2 text-[12px] text-rose-100">
        <span class="min-w-0 flex-1 break-words"><span class="text-amber-200">{{ tr("予期せぬ狙い MOD", "Unexpected target mod") }}</span> {{ tr(`${total} 回 (その回は最初から作り直す、${goalRetryMax()} 回まで)`, `${total} time${total === 1 ? "" : "s"} (that run restarts from the start, up to ${goalRetryMax()} times)`) }}</span>
        <button type="button" data-tree-goal-stop-more class="g-btn sm shrink-0" :aria-expanded="open" @click="open = !open">{{ open ? tr("閉じる", "Close") : tr("詳細", "Details") }}</button>
      </div>
      <template v-if="open">
        <button v-for="{ id, n, kind } in rows" :key="`${kind}${id}`" type="button" data-tree-goal-stop-row :data-kind="kind" class="block w-full break-words py-0.5 text-left text-[11px] leading-snug text-rose-200/90 underline-offset-2 hover:underline" @click="emit('go', id)">{{ line(id, n, kind) }}</button>
      </template>
    </div>
  </div>
</template>
