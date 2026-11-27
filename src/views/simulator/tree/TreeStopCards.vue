<!--
  TreeStopCards.vue — 100 人回しの結果の「止まり」(ツリーの不具合 = 止まりで終わった人のうち予測不可を除いた人) を、沼った場所・予測不可と同じ形のカードで (S-72h、スイッチ stopCard)。
  オーナー 11-25「止まりに関してはさっきの沼るや予測不可のようにUI直してないからこっちを止まるのUIに変えてくれ。分かりやすく原因もクレ。
  てかツリー不具合ならそこから要望にまんま不具合入れるように改造してくれ」。
  止まった箱ごとに 1 枚・多い順に 3 枚まで (残りは「ほか n 人」)。左に大きく「n 人 / 止まり」、主役「<段> 段目 <手> の後…」、小さく何が起きたか、黄色でどうすれば先へ進むか。
  押すとその箱へ寄る。サイトの不具合 (印 bug) はカードの下の「不具合を送る」: 押した瞬間に窓を開かず送り「送りました」で押せなくなる。
  同じ木・同じ箱・同じ止まり方は 1 回だけ、3 回続けて送った後は 1 分あける (残りの秒を出す)。作りは tree-bug-send (オーナー 11-25)
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { useTree } from "./use-tree";
import { tr } from "../../../i18n/lang";
import { stopReport, stopWords } from "./tree-stop-words";
import { bugKey, sendTreeBug, sentKeys, waitSec } from "./tree-bug-send";
import TreeRunCard from "./TreeRunCard.vue";
import { flag } from "../../../web/release-flags";

/** (S-72h、スイッチ stopShort) カードは見出しと「→ 直し方」の 2 つだけ (間の何が起きたかの文は出さない。不具合を送る中身には残す)。オーナー 11-28「止まる理由も長いし…上のタイトルと→から最後までの2項目でおｋ」 */
const SHORT = flag("stopShort");

const props = defineProps<{ result: TreeRunResult; rows: ReadonlyArray<readonly [string, number]> }>();
const emit = defineEmits<{ go: [id: string] }>();
const t = useTree();
const MAX = 3;
const cards = computed(() => props.rows.slice(0, MAX).map(([id, n]) => {
  const w = props.result.stuckWhy[id];
  return { id, n, w, s: stopWords(t.doc.value, id, w), key: bugKey(t.doc.value, id, `${w?.reason ?? ""}|${(w?.diff ?? []).join(",")}`) };
}));
const restN = computed(() => props.rows.slice(MAX).reduce((a, [, n]) => a + n, 0));
/** 送っている・送れなかったカード (鍵ごと) */
const busy = ref<Record<string, "sending" | "error">>({});
/** 待つ秒の数え下げ (待つ間だけ 1 秒ごとに数え直す) */
const wait = ref(waitSec());
let tick: ReturnType<typeof setInterval> | null = null;
function startTick(): void {
  wait.value = waitSec();
  if (tick || wait.value <= 0) return;
  tick = setInterval(() => { wait.value = waitSec(); if (wait.value <= 0 && tick) { clearInterval(tick); tick = null; } }, 1000);
}
startTick();
onBeforeUnmount(() => { if (tick) clearInterval(tick); });
async function send(c: (typeof cards.value)[number]): Promise<void> {
  if (busy.value[c.key] === "sending" || sentKeys.value.has(c.key)) return;
  if (waitSec() > 0) { startTick(); return; } // 別のタブで送った等で待ちに入っていた時も数え下げを出す
  busy.value = { ...busy.value, [c.key]: "sending" };
  const r = await sendTreeBug(c.key, c.id, stopReport(t.doc.value, c.id, c.w, c.n, props.result.n));
  const rest = { ...busy.value };
  delete rest[c.key];
  busy.value = r.ok || "wait" in r ? rest : { ...rest, [c.key]: "error" };
  startTick();
}
const label = (key: string): string => sentKeys.value.has(key) ? tr("送りました", "Sent")
  : busy.value[key] === "sending" ? tr("送っています…", "Sending…")
  : wait.value > 120 ? tr(`あと ${Math.ceil(wait.value / 60)} 分`, `Wait ${Math.ceil(wait.value / 60)} min`) // 1 時間の上限の断り (Y-43b) は長い
  : wait.value > 0 ? tr(`あと ${wait.value} 秒`, `Wait ${wait.value}s`)
  : busy.value[key] === "error" ? tr("送れなかった・もう一度送る", "Not sent. Send again")
  : tr("不具合を送る", "Send bug");
</script>

<template>
  <div v-if="cards.length" data-tree-stop-cards class="mt-1">
    <div v-for="c in cards" :key="c.id" data-tree-stop-card>
      <TreeRunCard tone="stop" :n="c.n" :unit="tr('人', '')" :label="tr('止まり', 'stuck')" @go="emit('go', c.id)">
        {{ tr(`${c.s.step} 段目 `, `Step ${c.s.step} `) }}<span class="text-sky-300">{{ c.s.hand }}</span>{{ c.s.head }}
        <template v-if="c.s.cause && !SHORT" #sub>{{ c.s.cause }}</template>
        <template #more>→ {{ c.s.fix }}</template>
      </TreeRunCard>
      <div v-if="c.s.bug" class="mt-0.5 flex justify-end">
        <button type="button" data-tree-stop-send :data-sent="sentKeys.has(c.key) || undefined" class="g-btn sm" :disabled="sentKeys.has(c.key) || busy[c.key] === 'sending' || wait > 0"
          :title="wait > 0 && !sentKeys.has(c.key) ? tr('続けて送れるのは 3 回まで。前に送ってから 1 分あけると送れる', 'You can send 3 in a row. Wait a minute after the last one') : undefined"
          @click="send(c)">{{ label(c.key) }}</button>
      </div>
    </div>
    <p v-if="restN" class="mt-0.5 text-[10px] text-red-200/75">{{ tr(`ほか ${restN} 人`, `${restN} more`) }}</p>
  </div>
</template>
