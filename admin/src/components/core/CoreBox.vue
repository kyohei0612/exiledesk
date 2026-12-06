<script setup lang="ts">
/**
 * 真ん中のクラフト箱の 1 件 (D-20d の手だけ): wait = メモ・狙いを直す・落とす / ok = メモ・落とす (狙いを直すと wait に戻る) /
 * no = 戻す (wait へ) / used = 見るだけ。消す = no + 訳の頭「消した」(赤の窓・訳が要る)。落とすは訳が要り、8 秒の「元に戻す」を通る。
 * 狙いを直す = 付いている狙いから外す物を選ぶ (足すのはエミュの画面から。1 つは残す)。抽選の前後 (15:30〜16:10) は書く手を止める。直している欄は黄の枠、離れる時は確かめる。投稿者への返事は要望と同じ欄。
 */
import { computed, ref, watch } from "vue";
import { ArchiveX, NotebookPen, RotateCcw, Save, Target, Trash2 } from "lucide-vue-next";
import Tag from "../Tag.vue";
import ReplyBox from "../ReplyBox.vue";
import { api } from "../../api/client";
import type { BoxEntry } from "../../api/types";
import { aimName, aimText } from "../../views/labels";
import { canWrite, editing, fmtTime, jstMin, loadState, LOT_FROM, LOT_TO, lotteryHold, res } from "../../stores/app";
import { ask, lines } from "../../stores/confirm";
import { act8 } from "../../stores/console";
import { pendingLabel } from "../../stores/queue";
import { useViewKeys } from "../../stores/keys";
import { say } from "../../stores/notice";

const props = defineProps<{ item: BoxEntry }>();
const b = computed(() => props.item);
const replyBox = ref<InstanceType<typeof ReplyBox> | null>(null);
const whyEl = ref<HTMLInputElement | null>(null);

const note = ref("");
const keep = ref<boolean[]>([]);
const why = ref("");
const edit = ref<"" | "note" | "aims">("");
const need = ref(false);
const resetAims = () => { keep.value = b.value.item.aims.map(() => true); };
watch(() => props.item.id, () => { note.value = b.value.note; resetAims(); why.value = ""; edit.value = ""; }, { immediate: true });
watch(() => [props.item.note, props.item.item.aims], () => { if (!editing.value) { note.value = b.value.note; resetAims(); } });

const noteDirty = computed(() => note.value !== b.value.note);
const kept = computed(() => b.value.item.aims.filter((_, i) => keep.value[i]));
const aimsDirty = computed(() => kept.value.length !== b.value.item.aims.length);
watch([noteDirty, aimsDirty], ([n, a]) => { editing.value = n || a ? `クラフト箱 ${b.value.id} の${n ? "メモ" : ""}${n && a ? "と" : ""}${a ? "狙い" : ""}` : null; });

const busy = computed(() => !!pendingLabel(`box:${b.value.id}`));
const writable = computed(() => canWrite.value && !lotteryHold.value && !busy.value);
const live = computed(() => b.value.status === "wait" || b.value.status === "ok");
const reload = () => Promise.all([res.box.load(), loadState(), res.log.load()]);
const target = computed(() => `本番の D1 daily_box の ${b.value.id}`);
const STATUS_TONE = { wait: "wait", ok: "ok", no: "drop", used: "used" } as const;
const lotLeft = computed(() => { const m = Math.max(0, LOT_TO - jstMin.value); return `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, "0")}`; });
const untilHold = computed(() => { const m = (LOT_FROM - jstMin.value + 1440) % 1440; return `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, "0")}`; });

async function post(body: Record<string, unknown>, okMsg: string) {
  try {
    await api.post(`/api/box/${b.value.id}`, body);
    say(okMsg, "ok", b.value.id);
    editing.value = null;
    await reload();
  } catch (e) {
    say((e as Error).message, "err", b.value.id);
  }
}

async function save() {
  if (!writable.value || (!noteDirty.value && !aimsDirty.value)) return;
  if (aimsDirty.value && !kept.value.length) { say("狙いは 1 つ残してください", "err"); return; }
  const toWait = aimsDirty.value && b.value.status === "ok";
  const r = await ask({
    title: "直した中身を置きますか",
    where: [target.value, ...(toWait ? ["狙いを直すので状態は ok → wait に戻り、次の 9:00 の確かめに通し直します"] : [])],
    diff: [
      ...(noteDirty.value ? [...lines("-", "メモ: ", b.value.note), ...lines("+", "メモ: ", note.value)] : []),
      ...(aimsDirty.value ? [...lines("-", "狙い: ", aimText(b.value.item.aims)), ...lines("+", "狙い: ", aimText(kept.value))] : []),
      ...(toWait ? [{ sign: "-" as const, text: "状態: ok" }, { sign: "+" as const, text: "状態: wait" }] : []),
    ],
  });
  if (!r.ok) return;
  if (noteDirty.value) await post({ act: "note", note: note.value }, "メモを直しました");
  if (aimsDirty.value) await post({ act: "aims", aims: kept.value }, toWait ? "狙いを直しました (wait に戻りました)" : "狙いを直しました");
  edit.value = "";
}
function resetEdit() { note.value = b.value.note; resetAims(); edit.value = ""; }

function drop() {
  if (!writable.value || !live.value) return;
  const w = why.value.trim();
  if (!w) { need.value = false; requestAnimationFrame(() => (need.value = true)); whyEl.value?.focus(); say("落とす訳を書いてください (投稿者の画面に出ます)", "err"); return; }
  void act8(`箱を落とした (${w}): ${b.value.item.baseJa}`, { k: "box", id: b.value.id }, { path: `/api/box/${b.value.id}`, body: { act: "drop", why: w } }, reload);
}
function restore() {
  if (!writable.value || b.value.status !== "no") return;
  void act8(`箱を戻した (no → wait): ${b.value.item.baseJa}`, { k: "box", id: b.value.id }, { path: `/api/box/${b.value.id}`, body: { act: "restore" } }, reload);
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
  { x: drop, r: () => replyBox.value?.focus(), submit: () => (noteDirty.value || aimsDirty.value ? void save() : replyBox.value?.submit()) },
  [["r", "返事"], ["Ctrl+Enter", "置く"], ["x", "落とす"]],
);
</script>

<template>
  <h2 style="--i: 1">{{ b.item.baseJa }} <span class="text-ink-2">({{ b.item.base }})</span> · ilvl {{ b.item.ilvl }}</h2>
  <div class="sub" style="--i: 2">
    <Tag :tone="STATUS_TONE[b.status]" :text="b.status" />
    <Tag v-if="busy" tone="pend" text="置く待ち" />
    <Tag v-if="b.reply?.pop === false" tone="hold" text="返事: 静か" />
    <span class="id">{{ b.id }}</span><span>· 投稿 {{ fmtTime(b.created) }}</span><span>· 投稿者 {{ b.nick || "名前なし" }}</span>
  </div>
  <dl class="kv" style="--i: 3">
    <b>狙い</b><dd>{{ aimText(b.item.aims) }}</dd>
    <b>投稿者のメモ</b><dd class="whitespace-pre-wrap">{{ b.note || "なし" }}</dd>
    <template v-if="b.why"><b>訳</b><dd>{{ b.why }}</dd></template>
    <template v-if="b.topicDay"><b>お題に出た日</b><dd>{{ b.topicDay }} (直してもお題は変わりません。差し替えは台本 D-59 の --after)</dd></template>
  </dl>
  <div class="lot" :class="{ on: lotteryHold }" style="--i: 4">
    <template v-if="lotteryHold"><b>15:30〜16:10</b> 抽選の前後なので、書く手を止めています (あと {{ lotLeft }})</template>
    <template v-else><b>15:30〜16:10</b> は抽選の前後で止まります — 今は書けます (止めまで {{ untilHold }})</template>
  </div>

  <div v-if="edit || noteDirty || aimsDirty" class="mb-3 flex flex-col gap-2" style="--i: 5">
    <div v-if="edit === 'aims' || aimsDirty"><span class="lab mb-1 block">AIM 狙い — 外す物を押す (1 つは残す)<span v-if="b.status === 'ok'"> · 直すと wait に戻ります</span></span>
      <div class="flex flex-wrap gap-1.5">
        <button v-for="(a, i) in b.item.aims" :key="a.modId + i" class="chip" :class="keep[i] ? 'on' : 'line-through opacity-60'" :disabled="!writable" @click="keep[i] = !keep[i]">{{ keep[i] ? "✓" : "×" }} {{ aimName(a) }}</button>
      </div></div>
    <label v-if="edit === 'note' || noteDirty" class="block"><span class="lab mb-0.5 block">NOTE メモ</span>
      <textarea v-model="note" class="field" rows="2" :class="{ dirty: noteDirty }" :disabled="!writable" /></label>
    <div class="acts">
      <button class="btn btn-main" :disabled="!writable || (!noteDirty && !aimsDirty)" @click="save"><Save :size="14" />直した物を置く…</button>
      <button class="btn" @click="resetEdit">直しをやめる</button>
    </div>
  </div>

  <div class="acts mb-1" style="--i: 6">
    <template v-if="live">
      <button class="btn" :disabled="!writable" @click="edit = 'note'"><NotebookPen :size="14" />メモ</button>
      <button class="btn" :disabled="!writable" @click="edit = 'aims'"><Target :size="14" />狙いを直す</button>
      <input ref="whyEl" v-model="why" class="field sm !w-60" :class="{ need }" placeholder="落とす訳 (投稿者に出ます)" :disabled="!writable" @keydown.enter="drop" />
      <button class="btn" :disabled="!writable || !why.trim()" :title="why.trim() ? '8 秒の間は元に戻せます' : '訳を書くと押せます'" @click="drop"><ArchiveX :size="14" />落とす <span class="kbd">x</span></button>
    </template>
    <button v-if="b.status === 'no'" class="btn" :disabled="!writable" @click="restore"><RotateCcw :size="14" />戻す (wait へ)</button>
    <button v-if="b.status !== 'used'" class="btn btn-danger ml-auto" :disabled="!writable" @click="del"><Trash2 :size="14" />消す…</button>
  </div>

  <ReplyBox ref="replyBox" kind="box" :id="b.id" :reply="b.reply" version="" :disabled="busy" style="--i: 7" @placed="reload" />
</template>
