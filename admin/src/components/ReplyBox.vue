<script setup lang="ts">
/**
 * 返事の窓 (4b・6b): 要望とクラフト箱の投稿に同じ窓から返す。型文 3 つ・日英・確かめの窓 (前 → 後、全文)・
 * 置いた後は段 (置いた → 印 → 読めた) の進みを順に灯す。止まった段は赤で「続きから」。返事済みは中身を読むだけで出し、置き直せる。
 */
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Check, CircleDashed, Loader2, X } from "lucide-vue-next";
import { api } from "../api/client";
import type { Reply, ReplyResult, ReplyStep } from "../api/types";
import { canWrite, fmtTime } from "../stores/app";
import { ask, lines } from "../stores/confirm";

const props = defineProps<{ kind: "feedback" | "box"; id: string; reply: Reply | null; version: string; disabled?: boolean }>();
const emit = defineEmits<{ placed: [] }>();

const ja = ref("");
const en = ref("");
const ver = ref(props.version);
const redo = ref(false);
const jaEl = ref<HTMLTextAreaElement | null>(null);
const SNIPS = [
  { label: "直しました", ja: () => `${ver.value} で直しました。ありがとうございます！`, en: () => `Fixed in ${ver.value}. Thank you!` },
  { label: "ゲームどおりです", ja: () => "ゲームでも同じ動きなので、今の動きのままにします。", en: () => "This matches the game, so we'll keep it as is." },
  { label: "調べています", ja: () => "ありがとうございます。いま調べています。", en: () => "Thanks! We're looking into it." },
];

/** 段: 置いた (put) → 印 (txt・signal) → 読めた (verify) */
const STAGES: { label: string; steps: ReplyStep[] }[] = [
  { label: "置いた", steps: ["put"] },
  { label: "印を付けた", steps: ["txt", "signal"] },
  { label: "読めた", steps: ["verify"] },
];
type St = "idle" | "run" | "ok" | "stop";
const stage = ref<St[]>(["idle", "idle", "idle"]);
const running = ref(false);
const stopMsg = ref("");
const flash = ref(false);

watch(() => props.id, () => {
  ja.value = ""; en.value = ""; ver.value = props.version; redo.value = false;
  stage.value = ["idle", "idle", "idle"]; stopMsg.value = ""; running.value = false;
});

const showEditor = computed(() => !props.reply || redo.value);
const ready = computed(() => ja.value.trim().length > 0 && canWrite.value && !props.disabled && !running.value);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 返りの段を順に灯す (返りは一度に来るので、読める速さで 1 つずつ) */
async function play(r: ReplyResult) {
  for (let i = 0; i < STAGES.length; i++) {
    const done = STAGES[i].steps.every((s) => r.steps.includes(s));
    const stopped = r.stoppedAt && STAGES[i].steps.includes(r.stoppedAt);
    stage.value[i] = "run";
    await wait(180);
    if (done) { stage.value[i] = "ok"; continue; }
    stage.value[i] = stopped || !r.ok ? "stop" : "idle";
    break;
  }
}

async function send(path: string, body: unknown) {
  running.value = true;
  stopMsg.value = "";
  stage.value = ["run", "idle", "idle"];
  try {
    const r = await api.post<ReplyResult>(path, body);
    await play(r);
    if (r.ok) {
      flash.value = true; setTimeout(() => (flash.value = false), 600);
      toast.success(`返事を置きました ${props.id} · 置いた → 印を付けた → 読めた`);
      redo.value = false;
      emit("placed");
    } else {
      stopMsg.value = r.error ?? "途中で止まりました";
      toast.error(`${stopMsg.value} — 「続きから」で止まった段からやり直せます`);
    }
  } catch (e) {
    stage.value = ["stop", "idle", "idle"];
    stopMsg.value = (e as Error).message;
    toast.error(stopMsg.value);
  } finally {
    running.value = false;
  }
}

async function submit() {
  if (!ready.value) { jaEl.value?.focus(); return; }
  const before = props.reply;
  const res = await ask({
    title: before ? "この返事で置き直しますか" : "この返事を置きますか",
    where: [
      `${props.kind === "box" ? "クラフト箱の投稿" : "要望"} ${props.id} への返事 (本番の KV fbr:${props.id})`,
      "この人が次に開いた時に 1 回出す印を付ける",
    ],
    diff: [
      ...(before ? [...lines("-", "日: ", before.text), ...(before.en ? lines("-", "英: ", before.en) : [])] : [{ sign: "-" as const, text: "(返事なし)" }]),
      ...lines("+", "日: ", ja.value.trim()),
      ...(en.value.trim() ? lines("+", "英: ", en.value.trim()) : [{ sign: "+" as const, text: "英: (無し = 日本語だけ)" }]),
      { sign: "+", text: `版: ${ver.value}` },
    ],
  });
  if (!res.ok) return;
  await send("/api/reply", { kind: props.kind, id: props.id, ja: ja.value.trim(), en: en.value.trim() || undefined, version: ver.value || undefined });
}

function resume() { void send("/api/reply/resume", { id: props.id }); }
function startRedo() {
  if (!props.reply) return;
  ja.value = props.reply.text; en.value = props.reply.en ?? ""; ver.value = props.reply.version ?? props.version; redo.value = true;
}
function snip(i: number) { ja.value = SNIPS[i].ja(); en.value = SNIPS[i].en(); jaEl.value?.focus(); }

defineExpose({ submit, focus: () => (showEditor.value ? jaEl.value?.focus() : startRedo()) });
</script>

<template>
  <div class="mt-2">
    <h3 class="mb-1.5 text-[13px] font-semibold text-ink-2">返事 (次にこの人が開いた時に 1 回出ます)</h3>

    <div v-if="reply && !redo" class="panel-box mb-3 px-3.5 py-3" :class="{ 'flash-done': flash }">
      <div class="mb-1 flex items-center gap-2 text-xs text-ink-2">
        <span class="text-ok">✓ 返事済み</span> · {{ fmtTime(reply.at) }} · {{ reply.version ?? "版なし" }} · 見たかは分かりません
      </div>
      <p class="whitespace-pre-wrap text-[14px]">{{ reply.text }}</p>
      <p v-if="reply.en" class="mt-1 whitespace-pre-wrap text-[14px] text-ink-2">{{ reply.en }}</p>
      <button class="btn mt-2.5" :disabled="!canWrite || disabled" @click="startRedo">直して置き直す</button>
    </div>

    <template v-if="showEditor">
      <div class="mb-1.5 flex flex-wrap gap-1.5">
        <button v-for="(s, i) in SNIPS" :key="s.label" class="chip" @click="snip(i)">型文: {{ s.label }}</button>
      </div>
      <textarea ref="jaEl" v-model="ja" class="field mb-2" placeholder="日本語の返事" aria-label="日本語の返事" />
      <textarea v-model="en" class="field mb-2" placeholder="英語 (無ければ日本語だけ)" aria-label="英語の返事" />
      <div class="flex flex-wrap items-center gap-2">
        <button class="btn btn-main" :disabled="!ready" @click="submit">返事を置く…</button>
        <label class="flex items-center gap-1.5 text-xs text-ink-2">版 <input v-model="ver" class="field w-24 !py-1 text-xs" /></label>
        <button v-if="redo" class="btn" @click="redo = false">やめる</button>
        <span class="ml-auto text-xs text-ink-2"><span class="kbd">Ctrl</span>+<span class="kbd">Enter</span> 置く · <span class="kbd">r</span> ここへ</span>
      </div>
    </template>

    <ol v-if="stage.some((s) => s !== 'idle')" class="mt-3 flex items-center gap-2 text-xs" aria-label="置いた段">
      <template v-for="(s, i) in STAGES" :key="s.label">
        <li
          class="flex items-center gap-1.5 rounded border px-2 py-0.5 transition-colors"
          :style="{ transitionDuration: 'var(--ui-dur)' }"
          :class="{
            'border-edge text-ink-2': stage[i] === 'idle',
            'border-accent text-accent-hi': stage[i] === 'run',
            'border-ok/60 text-ok': stage[i] === 'ok',
            'border-err/60 text-err': stage[i] === 'stop',
          }"
        >
          <Check v-if="stage[i] === 'ok'" :size="12" />
          <X v-else-if="stage[i] === 'stop'" :size="12" />
          <Loader2 v-else-if="stage[i] === 'run'" :size="12" class="animate-spin" />
          <CircleDashed v-else :size="12" />
          {{ s.label }}
        </li>
        <span v-if="i < STAGES.length - 1" class="text-ink-2" aria-hidden="true">→</span>
      </template>
      <button v-if="stage.includes('stop')" class="btn btn-danger ml-2" :disabled="running || !canWrite" @click="resume">続きから</button>
    </ol>
    <p v-if="stopMsg" class="mt-1.5 text-xs text-err">{{ stopMsg }}</p>
  </div>
</template>
