<script setup lang="ts">
/**
 * 返事の欄 (4b・6b): 要望とクラフト箱の投稿に同じ欄から返す。型文 3 つ・日英・版・強制ポップ (最初は入り、外せる。オーナー 12-06)・
 * 確かめの窓 (前 → 後、全文)。置いた後は段 (置いた → 印 → 読めた) を順に灯す。印まで済んだら返事済み (済みのリストへ、次へ進む)、
 * 読めた (合図の出し・確かめ) はサーバーが裏で回す (R-20)。止まった段は赤で「続きから」。止まった返事を開いた時も裏の様子から同じに出す。
 * 返事済みは中身を読むだけで出し、置き直せる。済み・保留などの手は slot の acts で同じ行に並べる。
 */
import { computed, ref, watch } from "vue";
import { Check, CircleDashed, Loader2, Minus, X } from "lucide-vue-next";
import { api } from "../api/client";
import type { Reply, ReplyResult, ReplyStep } from "../api/types";
import { canWrite, fmtTime, res } from "../stores/app";
import { ask, lines } from "../stores/confirm";
import { say } from "../stores/notice";
import { bgOf, watchBg } from "../stores/replyBg";
import Tag from "./Tag.vue";

const props = defineProps<{ kind: "feedback" | "box"; id: string; reply: Reply | null; version: string; disabled?: boolean }>();
const emit = defineEmits<{ placed: [] }>();

const ja = ref("");
const en = ref("");
const ver = ref(props.version);
const pop = ref(true);
const redo = ref(false);
const jaEl = ref<HTMLTextAreaElement | null>(null);
const SNIPS = [
  { label: "直しました", ja: () => `${ver.value || "次の版"} で直しました。ありがとうございます！`, en: () => `Fixed in ${ver.value || "the next version"}. Thank you!` },
  { label: "ゲームどおりです", ja: () => "ゲームでも同じ動きなので、今の動きのままにします。", en: () => "This matches the game, so we'll keep it as is." },
  { label: "調べています", ja: () => "ありがとうございます。いま調べています。", en: () => "Thanks! We're looking into it." },
];

/** 段: 置いた (put) → 印 (txt) → 読めた (合図の出し signal・確かめ verify、裏で)。強制ポップを外すと印の段は無い */
const STAGES: { label: string; steps: ReplyStep[] }[] = [
  { label: "置いた", steps: ["put"] },
  { label: "印を付けた", steps: ["txt"] },
  { label: "読めた", steps: ["signal", "verify"] },
];
type St = "idle" | "run" | "ok" | "stop" | "skip";
const stage = ref<St[]>(["idle", "idle", "idle"]);
const running = ref(false);
const stopMsg = ref("");
const flash = ref(false);

watch(() => props.id, () => {
  ja.value = ""; en.value = ""; ver.value = props.version; redo.value = false; pop.value = true;
  stage.value = ["idle", "idle", "idle"]; stopMsg.value = ""; running.value = false;
});

const showEditor = computed(() => !props.reply || redo.value);
const ready = computed(() => ja.value.trim().length > 0 && canWrite.value && !props.disabled && !running.value);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const who = computed(() => (props.kind === "box" ? "クラフト箱の投稿" : "要望"));

/** 返りの段を順に灯す (返りは一度に来るので、読める速さで 1 つずつ) */
async function play(r: ReplyResult, quiet: boolean) {
  for (let i = 0; i < STAGES.length; i++) {
    if (quiet && i === 1) { stage.value[i] = "skip"; continue; }
    const done = need(i, quiet).every((s) => r.steps.includes(s));
    const stopped = r.stoppedAt && STAGES[i].steps.includes(r.stoppedAt);
    stage.value[i] = "run";
    await wait(170);
    if (done) { stage.value[i] = "ok"; continue; }
    stage.value[i] = r.ok && r.bg ? "run" : stopped || !r.ok ? "stop" : "idle"; // 裏で回している段は回ったまま
    break;
  }
}
const need = (i: number, quiet: boolean) => STAGES[i].steps.filter((s) => !(quiet && s === "signal"));

/** 裏の様子 (R-20): 自分で置いていない時 (開き直した・止まった行を開いた) は裏の様子から段と訳を出す */
const bg = computed(() => bgOf(props.id));
const view = computed<St[]>(() => {
  if (stage.value.some((s) => s !== "idle") || !bg.value || bg.value.state === "ok") return stage.value;
  const quiet = props.reply?.pop === false;
  const b = bg.value;
  return STAGES.map((g, i): St => {
    if (quiet && i === 1) return "skip";
    if (!need(i, quiet).some((s) => b.rest.includes(s))) return "ok";
    if (b.state === "run") return "run";
    return b.stoppedAt && g.steps.includes(b.stoppedAt) ? "stop" : "idle";
  });
});
// 裏の分が済んだ・止まったら、手元の段を捨てて裏の様子から出し直す
watch(() => bg.value?.state, (s, was) => { if (was === "run" && s !== "run" && !running.value) { stage.value = ["idle", "idle", "idle"]; stopMsg.value = ""; } });
const viewMsg = computed(() => stopMsg.value || (!stage.value.some((s) => s !== "idle") && bg.value?.state === "err" ? bg.value.error ?? "止まりました" : ""));

async function send(path: string, body: Record<string, unknown>, quiet: boolean) {
  running.value = true;
  stopMsg.value = "";
  stage.value = ["run", "idle", "idle"];
  try {
    const r = await api.post<ReplyResult>(path, body);
    const q = quiet || r.pop === false;
    await play(r, q);
    if (r.ok) {
      flash.value = true; setTimeout(() => (flash.value = false), 600);
      if (r.bg) { await res.rbg.load(); watchBg(); } // 残りの合図・確かめは裏で。止まったら済みのリストの行が赤くなる
      say(r.bg ? `返事を置きました${q ? " (静か)" : ""} · 済みへ。${q ? "" : "合図と"}確かめは裏で回しています` : `返事を置きました${q ? " (静か)" : ""} · 置いた → ${q ? "" : "印 → "}読めた`, "ok", props.id);
      redo.value = false;
      emit("placed");
    } else {
      stopMsg.value = r.error ?? "途中で止まりました";
      say(`${stopMsg.value} — 「続きから」で止まった段からやり直せます`, "err", props.id);
      void res.rbg.load(); // KV に置けた後で止まった物は済みのリストで赤く
    }
  } catch (e) {
    stage.value = ["stop", "idle", "idle"];
    stopMsg.value = (e as Error).message;
    say(stopMsg.value, "err", props.id);
  } finally {
    running.value = false;
  }
}

async function submit(done = false) {
  if (!showEditor.value) { startRedo(); return; }
  if (!ready.value) { jaEl.value?.focus(); return; }
  const before = props.reply;
  const res = await ask({
    title: before ? "この返事で置き直しますか" : "この返事を置きますか",
    where: [
      `${who.value} ${props.id} への返事 (本番の KV fbr:${props.id})`,
      pop.value ? "この人が次に開いた時に 1 回飛び出す印を付ける" : "印は付けない (次に版が上がった時の「更新しました」の窓に出る)",
    ],
    diff: [
      ...(before ? [...lines("-", "日: ", before.text), ...(before.en ? lines("-", "英: ", before.en) : [])] : [{ sign: "-" as const, text: "(返事なし)" }]),
      ...lines("+", "日: ", ja.value.trim()),
      ...(en.value.trim() ? lines("+", "英: ", en.value.trim()) : [{ sign: "+" as const, text: "英: (無し = 日本語だけ)" }]),
      ...(props.kind === "feedback" ? [{ sign: "+" as const, text: `版: ${ver.value || "(無し)"}` }] : []),
      { sign: "+", text: `強制ポップ: ${pop.value ? "あり" : "なし"}` },
      ...(props.kind === "feedback" ? [{ sign: "+" as const, text: done ? "済みにする (受け箱の「済み」へ)" : "済みにしない (「返事済み・まだ」に残す)" }] : []),
    ],
    okLabel: done ? "置いて済みに" : "置く",
  });
  if (!res.ok) return;
  await send("/api/reply", {
    kind: props.kind, id: props.id, ja: ja.value.trim(), en: en.value.trim() || undefined, version: ver.value || undefined,
    ...(pop.value ? {} : { pop: false }), ...(done ? { done: true } : {}),
  }, !pop.value);
}

function resume() { void send("/api/reply/resume", { id: props.id, kind: props.kind }, false); }
function startRedo() {
  if (!props.reply) return;
  ja.value = props.reply.text; en.value = props.reply.en ?? ""; ver.value = props.reply.version ?? props.version; pop.value = true; redo.value = true;
  setTimeout(() => jaEl.value?.focus(), 0);
}
function snip(i: number) { ja.value = SNIPS[i].ja(); en.value = SNIPS[i].en(); jaEl.value?.focus(); }

defineExpose({ submit, focus: () => (showEditor.value ? jaEl.value?.focus() : startRedo()) });
</script>

<template>
  <div class="sect">
    <h3>{{ kind === "box" ? "投稿者への返事" : "返事" }} <span class="text-xs font-normal">次にこの人が開いた時に出ます</span></h3>

    <div v-if="reply && !redo" class="panel-box mb-3 px-4 py-3" :class="{ 'flash-done': flash }">
      <div class="mb-1 flex flex-wrap items-center gap-2 text-xs text-ink-2">
        <span class="text-ok">✓ 返事済み</span> · {{ fmtTime(reply.at) }} · {{ reply.version ?? "版なし" }}
        <Tag v-if="reply.pop === false" tone="hold" text="静か" />
        · 見たかは分かりません
      </div>
      <p class="whitespace-pre-wrap text-[14px]">{{ reply.text }}</p>
      <p v-if="reply.en" class="mt-1 whitespace-pre-wrap text-[14px] text-ink-2">{{ reply.en }}</p>
      <div class="acts mt-2.5">
        <button class="btn" :disabled="!canWrite || disabled" @click="startRedo">直して置き直す</button>
        <slot name="acts" />
      </div>
    </div>

    <template v-if="showEditor">
      <div class="mb-2 flex flex-wrap gap-1.5">
        <button v-for="(s, i) in SNIPS" :key="s.label" class="chip" @click="snip(i)">型文: {{ s.label }}</button>
      </div>
      <div class="grid gap-x-3" :class="kind === 'feedback' ? 'grid-cols-2' : 'grid-cols-1'">
        <label class="block min-w-0"><span class="lab mb-0.5 block">JA 日本語</span>
          <textarea ref="jaEl" v-model="ja" class="field mb-2" rows="2" placeholder="日本語の返事 (この人が次に開いた時に出ます)" /></label>
        <label class="block min-w-0"><span class="lab mb-0.5 block">EN 英語</span>
          <textarea v-model="en" class="field mb-2" rows="2" placeholder="英語 (無ければ日本語だけ)" /></label>
      </div>
      <div class="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
        <label class="flex cursor-pointer items-center gap-1.5">
          <input v-model="pop" type="checkbox" class="size-3.5 accent-[var(--ui-accent)]" />強制ポップ
        </label>
        <span class="text-xs text-ink-2">{{ pop ? "次に開いた時に飛び出します。" : "飛び出さず、次に版が上がった時の「更新しました」の窓に出ます。" }}次のサイトの出しまでは、外しても飛び出します</span>
      </div>
      <div class="acts">
        <button class="btn btn-main" :disabled="!ready" :title="kind === 'feedback' ? '置いても済みにしない (「返事済み・まだ」に残る、Y-120)' : undefined" @click="submit(false)">{{ kind === "feedback" ? "返事を置く (残す)…" : "返事を置く…" }}</button>
        <button v-if="kind === 'feedback'" class="btn" :disabled="!ready" title="置いて済みにする (受け箱の「済み」へ)" @click="submit(true)">返事を置いて済みに…</button>
        <slot name="acts" />
        <template v-if="kind === 'feedback'"><span class="lab">版</span><input v-model="ver" class="field sm !w-28" aria-label="版" /></template>
        <button v-if="redo" class="btn" @click="redo = false">やめる</button>
        <span class="hint"><span class="kbd">Ctrl+Enter</span> 置く · <span class="kbd">r</span> ここへ · 置いたら次へ</span>
      </div>
    </template>

    <ol v-if="view.some((s) => s !== 'idle')" class="mt-3 flex items-center gap-2 text-xs" aria-label="置いた段">
      <template v-for="(s, i) in STAGES" :key="s.label">
        <li
          class="flex items-center gap-1.5 border px-2 py-0.5 transition-colors"
          :class="{
            'border-line text-ink-2': view[i] === 'idle' || view[i] === 'skip',
            'border-accent text-accent': view[i] === 'run',
            'border-ok/60 text-ok': view[i] === 'ok',
            'border-err/60 text-err': view[i] === 'stop',
          }"
        >
          <Check v-if="view[i] === 'ok'" :size="12" />
          <X v-else-if="view[i] === 'stop'" :size="12" />
          <Loader2 v-else-if="view[i] === 'run'" :size="12" class="animate-spin" />
          <Minus v-else-if="view[i] === 'skip'" :size="12" />
          <CircleDashed v-else :size="12" />
          {{ view[i] === "skip" ? "印なし (静か)" : i === 2 && view[i] === "run" ? "読めた (裏で確かめ中)" : s.label }}
        </li>
        <span v-if="i < STAGES.length - 1" class="text-ink-2" aria-hidden="true">→</span>
      </template>
      <button v-if="view.includes('stop')" class="btn sm btn-danger ml-2" :disabled="running || !canWrite" @click="resume">続きから</button>
    </ol>
    <p v-if="viewMsg" class="mt-1.5 text-xs text-err">{{ viewMsg }}</p>
  </div>
</template>
