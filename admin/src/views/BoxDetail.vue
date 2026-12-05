<script setup lang="ts">
/**
 * クラフト箱の 1 件 (D-20d の手だけ): wait = メモ・狙いを直す・落とす / ok = メモを直す・落とす (狙いを直すと wait に戻る) /
 * no = 戻す (wait へ) / used = 見るだけ。消す = no + 訳の頭「消した」(赤の窓・訳が要る)。抽選の前後 (15:30〜16:10) は止める。
 * 直している欄は枠を金にして「直しています」、離れる時は確かめる。投稿への返事は要望と同じ窓。
 */
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { ArchiveX, RotateCcw, Save, Trash2 } from "lucide-vue-next";
import Pager from "../components/Pager.vue";
import Tag from "../components/Tag.vue";
import ReplyBox from "../components/ReplyBox.vue";
import { api } from "../api/client";
import type { BoxEntry } from "../api/types";
import { canWrite, editing, fmtTime, loadState, lotteryHold, res } from "../stores/app";
import { ask, lines } from "../stores/confirm";
import { enqueue, pendingLabel } from "../stores/queue";
import { useViewKeys } from "../stores/keys";

const props = defineProps<{ item: BoxEntry; index: number; total: number; filterLabel: string }>();
const emit = defineEmits<{ prev: []; next: [] }>();
const b = computed(() => props.item);
const replyBox = ref<InstanceType<typeof ReplyBox> | null>(null);

const note = ref("");
const aims = ref("");
const why = ref("");
watch(() => props.item.id, () => { note.value = b.value.note; aims.value = b.value.item.aims; why.value = ""; }, { immediate: true });
// 取り直しで中身が変わった時、直していなければ合わせる
watch(() => [props.item.note, props.item.item.aims], () => { if (!editing.value) { note.value = b.value.note; aims.value = b.value.item.aims; } });

const noteDirty = computed(() => note.value !== b.value.note);
const aimsDirty = computed(() => aims.value !== b.value.item.aims);
watch([noteDirty, aimsDirty], ([n, a]) => { editing.value = n || a ? `クラフト箱 ${b.value.id} の${n ? "メモ" : ""}${n && a ? "と" : ""}${a ? "狙い" : ""}` : null; });

const busy = computed(() => !!pendingLabel(`box:${b.value.id}`));
const writable = computed(() => canWrite.value && !lotteryHold.value && !busy.value);
const canNote = computed(() => b.value.status === "wait" || b.value.status === "ok");
const canAims = computed(() => b.value.status === "wait" || b.value.status === "ok");
const reload = () => { void res.box.load(); void loadState(); };
const target = computed(() => `本番の D1 daily_box の ${b.value.id}`);

async function post(body: Record<string, unknown>, okMsg: string) {
  try {
    await api.post(`/api/box/${b.value.id}`, body);
    toast.success(okMsg);
    editing.value = null;
    reload();
  } catch (e) {
    toast.error((e as Error).message);
  }
}

async function save() {
  if (!writable.value || (!noteDirty.value && !aimsDirty.value)) return;
  const toWait = aimsDirty.value && b.value.status === "ok";
  const r = await ask({
    title: "直した中身を置きますか",
    where: [target.value, ...(toWait ? ["狙いを直すので状態は ok → wait に戻り、次の 9:00 の確かめに通し直します"] : [])],
    diff: [
      ...(noteDirty.value ? [...lines("-", "メモ: ", b.value.note), ...lines("+", "メモ: ", note.value)] : []),
      ...(aimsDirty.value ? [...lines("-", "狙い: ", b.value.item.aims), ...lines("+", "狙い: ", aims.value)] : []),
      ...(toWait ? [{ sign: "-" as const, text: "状態: ok" }, { sign: "+" as const, text: "状態: wait" }] : []),
    ],
  });
  if (!r.ok) return;
  if (noteDirty.value) await post({ act: "note", note: note.value }, "メモを直しました");
  if (aimsDirty.value) await post({ act: "aims", aims: aims.value }, toWait ? "狙いを直しました (wait に戻りました)" : "狙いを直しました");
}
function resetEdit() { note.value = b.value.note; aims.value = b.value.item.aims; }

function drop() {
  if (!writable.value || !canNote.value) return;
  const w = why.value.trim() || "運営が落とした";
  void enqueue(`落とす (${w}): ${b.value.item.baseJa}`, `box:${b.value.id}`, { path: `/api/box/${b.value.id}`, body: { act: "drop", why: w } }, reload);
}
function restore() {
  if (!writable.value || b.value.status !== "no") return;
  void enqueue(`戻す (no → wait): ${b.value.item.baseJa}`, `box:${b.value.id}`, { path: `/api/box/${b.value.id}`, body: { act: "restore" } }, reload);
}
async function del() {
  if (!writable.value || b.value.status === "used") return;
  const r = await ask({
    title: "この投稿を消しますか",
    where: [target.value, "行は消さず、状態を no にして訳の頭に「消した」を付けます (記録から戻せます)"],
    diff: [{ sign: "-", text: `状態: ${b.value.status}${b.value.why ? ` (${b.value.why})` : ""}` }, { sign: "+", text: "状態: no (消した: <訳>)" }],
    okLabel: "消す",
    danger: true,
    reason: { label: "消す訳", placeholder: "例: 同じ人の重複の投稿" },
  });
  if (r.ok) await post({ act: "delete", why: r.reason }, "消しました (no)");
}

useViewKeys(
  { j: () => emit("next"), k: () => emit("prev"), x: drop, r: () => replyBox.value?.focus(), submit: () => (noteDirty.value || aimsDirty.value ? void save() : replyBox.value?.submit()) },
  [["j", "/ k 次 / 前"], ["x", "落とす"], ["r", "返事の欄へ"], ["Ctrl+Enter", "置く"], ["Esc", "やめる"]],
);
</script>

<template>
  <div class="min-w-0 flex-1 overflow-auto px-6 py-[18px]">
    <Transition name="slide" mode="out-in">
      <div :key="b.id" class="max-w-[720px]">
        <Pager :index="index" :total="total" :label="filterLabel" @prev="emit('prev')" @next="emit('next')" />
        <h2 class="mb-1 text-base font-semibold">{{ b.item.baseJa }} · {{ b.item.aims }}</h2>
        <div class="mb-3.5 flex flex-wrap items-center gap-2 text-xs text-ink-2">
          <Tag :tone="b.status === 'wait' ? 'wait' : b.status === 'ok' ? 'ok' : b.status === 'no' ? 'drop' : 'used'" :text="b.status" />
          <Tag v-if="busy" tone="pend" text="置く待ち" />
          <span class="font-mono">{{ b.id }}</span> · {{ b.nick || "名前なし" }} · {{ fmtTime(b.created) }}
        </div>

        <div v-if="lotteryHold" class="mb-3 rounded-ui border border-warn/40 bg-warn/10 px-3 py-2 text-[13px] text-warn">抽選の前後 (15:30〜16:10) なので、書く手を止めています</div>
        <div v-if="b.status === 'used'" class="mb-3 rounded-ui border border-edge px-3 py-2 text-[13px] text-ink-2">
          お題は写し済みで ({{ b.topicDay }})、ここを直してもお題は変わりません。お題の差し替えは台本 (D-59 の --after)。
        </div>

        <dl class="panel-box mb-4 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 px-3.5 py-3 text-[13px]">
          <dt class="text-ink-2">ベース</dt><dd>{{ b.item.baseJa }} ({{ b.item.base }})</dd>
          <dt class="text-ink-2">アイテムレベル</dt><dd>{{ b.item.ilvl }}</dd>
          <dt class="text-ink-2">名前</dt><dd>{{ b.nick || "—" }}</dd>
          <dt class="text-ink-2">届いた日</dt><dd>{{ fmtTime(b.created) }}</dd>
          <dt class="text-ink-2">状態と訳</dt><dd>{{ b.status }}{{ b.why ? ` — ${b.why}` : "" }}</dd>
          <dt v-if="b.topicDay" class="text-ink-2">お題に出た日</dt><dd v-if="b.topicDay">{{ b.topicDay }}</dd>
        </dl>

        <div class="mb-4 flex flex-col gap-3">
          <label class="block">
            <span class="label mb-1 flex items-center gap-2">狙い <span v-if="b.status === 'ok'">(直すと wait に戻ります)</span><span v-if="aimsDirty" class="text-accent-hi">直しています</span></span>
            <input v-model="aims" class="field" :class="{ dirty: aimsDirty }" :disabled="!canAims || !writable" />
          </label>
          <label class="block">
            <span class="label mb-1 flex items-center gap-2">メモ<span v-if="noteDirty" class="text-accent-hi">直しています</span></span>
            <textarea v-model="note" class="field" :class="{ dirty: noteDirty }" :disabled="!canNote || !writable" />
          </label>
          <div v-if="noteDirty || aimsDirty" class="flex gap-2">
            <button class="btn btn-main" :disabled="!writable" @click="save"><Save :size="14" />直した物を置く…</button>
            <button class="btn" @click="resetEdit">直しをやめる</button>
          </div>
        </div>

        <div class="mb-5 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <template v-if="canNote">
            <input v-model="why" class="field !w-56 !py-1 text-[13px]" placeholder="落とす訳 (空なら「運営が落とした」)" :disabled="!writable" />
            <button class="btn" :disabled="!writable" @click="drop"><ArchiveX :size="14" />落とす <span class="kbd">x</span></button>
          </template>
          <button v-if="b.status === 'no'" class="btn" :disabled="!writable" @click="restore"><RotateCcw :size="14" />戻す (wait へ)</button>
          <button v-if="b.status !== 'used'" class="btn btn-danger ml-auto" :disabled="!writable" @click="del"><Trash2 :size="14" />消す…</button>
        </div>

        <ReplyBox ref="replyBox" kind="box" :id="b.id" :reply="b.reply" version="" :disabled="busy" @placed="reload" />
      </div>
    </Transition>
  </div>
</template>
