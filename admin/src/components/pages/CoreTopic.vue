<script setup lang="ts">
/**
 * 箱のページの右 = 次のお題を変える (Y-113 ④・D-59 の直す口): ① 箱の投稿から選ぶ (ok / wait、今のお題の投稿を除く) ② 予定のベースにする
 * ③ 今の投稿を落として組み直す (訳は任意)。確かめの窓 (前 → 後) を通して POST /api/topic。台本を回すので進みを出し、ボタンを止める。
 * 戻すのは記録のページから (前の品で組み直す)。
 */
import { computed, ref, watch } from "vue";
import { ArrowLeft, Loader2, Shuffle } from "lucide-vue-next";
import Tag from "../Tag.vue";
import { fmtShort, res } from "../../stores/app";
import { ask } from "../../stores/confirm";
import { con } from "../../stores/console";
import { useViewKeys } from "../../stores/keys";
import { changeTopic, nextEmpty, nextTopic, topicFrom, topicLock, topicName, topicRun, topicSecs, topicWhen } from "../../stores/topic";
import { aimText } from "../../views/labels";
import type { TopicMode } from "../../api/types";

const mode = ref<TopicMode>("pick");
const boxId = ref<string | null>(null);
const why = ref("");
const n = computed(() => nextTopic.value);
const cands = computed(() => (res.box.data.value ?? [])
  .filter((b) => (b.status === "ok" || b.status === "wait") && b.id !== n.value?.boxId)
  .sort((a, b) => (a.status === b.status ? 0 : a.status === "ok" ? -1 : 1)));
const chosen = computed(() => cands.value.find((b) => b.id === boxId.value) ?? null);
watch(cands, (list) => { if (boxId.value && !list.some((b) => b.id === boxId.value)) boxId.value = null; });
const ready = computed(() => !topicLock.value && (mode.value !== "pick" || !!chosen.value) && (mode.value !== "reject" || !!n.value?.boxId));

const afterText = computed(() => {
  if (mode.value === "pick" && chosen.value) return `${chosen.value.item.baseJa || chosen.value.item.base} (${chosen.value.nick || "名前なし"} さんの投稿 ${chosen.value.id}) · 狙い ${aimText(chosen.value.item.aims)}`;
  if (mode.value === "plan") return "予定のベース (週の予定の表から台本が組む)";
  return "箱の ok から台本が選び直す (無ければ予定のベース)";
});

async function go() {
  const t = n.value;
  if (!t || !ready.value) return;
  const r = await ask({
    title: "次のお題を変えますか",
    where: [`本番の D1 daily_topics d${t.day} (台本 daily-roll --redo、Y-113 ④)`, `出る時刻 ${topicWhen(t)} · 挑戦 ${t.tries}`],
    diff: [
      { sign: "-", text: `次のお題: ${topicName(t)} (${topicFrom(t)}${t.boxId ? ` ${t.boxId}` : ""})` },
      { sign: "-", text: `   狙い: ${aimText(t.aims)}` },
      { sign: "+", text: `次のお題: ${afterText.value}` },
      ...(mode.value === "reject" && t.boxId ? [{ sign: "+" as const, text: `今の投稿 ${t.boxId}: no (訳: ${why.value.trim() || "運営が差し替えました"})` }] : []),
      ...(mode.value !== "reject" && t.boxId ? [{ sign: " " as const, text: `今の投稿 ${t.boxId} は ok に戻ります (箱の候補へ)` }] : []),
    ],
    okLabel: "変える",
    note: "台本を回すので数十秒〜数分かかります。記録に 1 行残り、記録のタブ (5) から戻せます (前の品で組み直す)。",
  });
  if (!r.ok) return;
  const ok = await changeTopic({ mode: mode.value, ...(mode.value === "pick" ? { boxId: boxId.value! } : {}), ...(mode.value === "reject" && why.value.trim() ? { why: why.value.trim() } : {}) });
  if (ok) { boxId.value = null; why.value = ""; }
}

useViewKeys({ submit: () => void go() }, [["Ctrl+Enter", "変える"], ["Esc", "箱へ戻る"]]);
</script>

<template>
  <div class="mb-2 flex items-center gap-2" style="--i: 1">
    <button class="btn sm" @click="con.boxView = 'item'"><ArrowLeft :size="12" />箱の 1 件へ <span class="kbd">Esc</span></button>
  </div>
  <h2 style="--i: 1">次のお題を変える</h2>
  <div class="sub" style="--i: 2">
    <template v-if="n"><Tag tone="info" :text="n.day" /><span>{{ topicWhen(n) }} に出る</span><span>· 今は {{ topicName(n) }} ({{ topicFrom(n) }})</span><span>· 挑戦 {{ n.tries }}</span></template>
    <span v-else>次のお題はまだありません — {{ nextEmpty }}</span>
  </div>
  <div v-if="topicLock && !topicRun.busy" class="lot on" style="--i: 3">{{ topicLock }}</div>
  <div v-if="topicRun.busy" class="tprog" role="status" style="--i: 3">
    <Loader2 :size="16" class="spin" />
    <span>台本 daily-roll でお題を組み直しています — {{ topicSecs }} 秒 (本番は数十秒〜数分)。画面のほかの所はそのまま使えます</span>
    <i class="bar" />
  </div>
  <div v-if="topicRun.error && !topicRun.busy" class="band err mb-3" role="alert">変えられませんでした: {{ topicRun.error }}</div>
  <div v-if="topicRun.last && !topicRun.busy && !topicRun.error" class="tdone mb-3" style="--i: 3">
    ✓ 変えました → {{ topicRun.last.next ? `${topicName(topicRun.last.next)} (${topicFrom(topicRun.last.next)})` : "—" }}
    <details v-if="topicRun.last.out" class="mt-1"><summary class="cursor-pointer text-xs text-ink-2">台本の出力 (終わりの方)</summary><pre class="tout">{{ topicRun.last.out }}</pre></details>
  </div>

  <div class="mb-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="変え方" style="--i: 4">
    <button class="chip" role="radio" :aria-checked="mode === 'pick'" :class="{ on: mode === 'pick' }" @click="mode = 'pick'">① 箱の投稿から選ぶ</button>
    <button class="chip" role="radio" :aria-checked="mode === 'plan'" :class="{ on: mode === 'plan' }" @click="mode = 'plan'">② 予定のベースにする</button>
    <button class="chip" role="radio" :aria-checked="mode === 'reject'" :class="{ on: mode === 'reject' }" :disabled="!n?.boxId" :title="n?.boxId ? '' : '今のお題は箱の投稿ではありません'" @click="mode = 'reject'">③ 今の投稿を落として組み直す</button>
  </div>

  <div v-if="mode === 'pick'" class="tpick" style="--i: 5">
    <div v-for="b in cands" :key="b.id" class="rrow" :class="{ cur: b.id === boxId }" role="radio" :aria-checked="b.id === boxId" @click="boxId = b.id">
      <Tag :tone="b.status === 'ok' ? 'ok' : 'wait'" :text="b.status" />
      <span class="t" :title="aimText(b.item.aims)">{{ b.item.baseJa || b.item.base }} · {{ aimText(b.item.aims) }}</span>
      <span class="m">{{ b.nick || "名前なし" }} · {{ fmtShort(b.created) }}</span>
    </div>
    <p v-if="!cands.length" class="p-2 text-[13px] text-ink-2">選べる投稿 (ok / wait) がありません</p>
  </div>
  <p v-else-if="mode === 'plan'" class="mb-3 text-[13px] text-ink-2" style="--i: 5">週の予定の表のベースでお題を組み直します。今の投稿{{ n?.boxId ? ` (${n.boxId})` : "" }} は ok に戻り、また抽選の候補になります。</p>
  <label v-else class="mb-3 block" style="--i: 5">
    <span class="lab mb-1 block">落とす訳 (任意・投稿者に出ます。空なら「運営が差し替えました」)</span>
    <input v-model="why" class="field" placeholder="例: 同じ品が続いた" />
  </label>

  <div class="acts mt-auto pt-3" style="--i: 6">
    <button class="btn btn-main" :disabled="!ready" @click="go"><Shuffle :size="14" />{{ topicRun.busy ? "組み直し中…" : "変える…" }} <span class="kbd">Ctrl+Enter</span></button>
    <span class="hint">{{ mode === "pick" && !chosen ? "上から投稿を 1 つ選んでください" : `後: ${afterText}` }}</span>
  </div>
</template>
