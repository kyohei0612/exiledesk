<script setup lang="ts">
/**
 * 真ん中の記録 (Y-112 ②③): 左に日付で区切った行、右に 1 行の全部 (どこへ・前 → 後)。済んだ行は「戻す」(確かめの窓)、
 * 止まった返事の行は「続きから」(止まった段から)。ほかの止まった行は元の 1 件を開いてやり直す。
 */
import { computed, ref, watch } from "vue";
import { Bot, Play, RotateCcw, SquareArrowOutUpRight, User } from "lucide-vue-next";
import Tag from "../Tag.vue";
import { api } from "../../api/client";
import type { LogEntry, ReplyResult } from "../../api/types";
import { canWrite, fmtDay, fmtTime, loadState, refreshAll, res } from "../../stores/app";
import { ask, lines } from "../../stores/confirm";
import { con, open, type Kind } from "../../stores/console";
import { useViewKeys } from "../../stores/keys";
import { say } from "../../stores/notice";
import { KIND_LOG_JA, logLabel, quietReply, SLOW_UNDO, targetId } from "../console/logfmt";

const kind = ref("all");
const all = computed(() => res.log.data.value ?? []);
const items = computed(() => all.value.filter((l) => kind.value === "all" || (kind.value === "stop" ? l.state !== "ok" : l.kind === kind.value)));
const kinds = computed(() => [...new Set(all.value.map((l) => l.kind))]);
const groups = computed(() => {
  const m = new Map<string, LogEntry[]>();
  for (const l of items.value) { const d = fmtDay(l.at); if (!m.has(d)) m.set(d, []); m.get(d)!.push(l); }
  return [...m.entries()];
});
const sel = computed(() => items.value.find((l) => l.id === con.logId) ?? null);
watch(items, (list) => { if (!list.some((l) => l.id === con.logId)) con.logId = list[0]?.id ?? null; }, { immediate: true });
const idx = computed(() => items.value.findIndex((l) => l.id === con.logId));
const move = (d: number) => { const l = items.value[idx.value + d]; if (l) con.logId = l.id; };
const full = (v: unknown) => (v === null || v === undefined ? "(無し)" : typeof v === "string" ? v : JSON.stringify(v, null, 2));
const busy = ref(false);

/** 記録の行の元の 1 件 (要望・箱・記事) */
const origin = computed<{ k: Kind; id: string } | null>(() => {
  const l = sel.value; if (!l) return null;
  const id = targetId(l); if (!id) return null;
  if (l.kind === "post") return { k: "post", id };
  if (l.kind === "box" || (res.box.data.value ?? []).some((b) => b.id === id)) return { k: "box", id };
  return { k: "req", id };
});

async function undo() {
  const l = sel.value;
  if (!l || !canWrite.value || busy.value) return;
  const r = await ask({
    title: "この記録を戻しますか (前の値を書き戻す)",
    where: [l.target, `記録 ${l.id} · ${logLabel(l)}`],
    diff: [...lines("-", "今: ", l.after), ...lines("+", "戻す: ", l.before)],
    okLabel: "戻す",
    note: SLOW_UNDO[l.kind] ? `${SLOW_UNDO[l.kind]}。戻したことも記録に 1 行残ります。` : "戻したことも記録に 1 行残ります。記事の「出す」を戻すのは「隠す」になります。",
  });
  if (!r.ok) return;
  busy.value = true;
  if (SLOW_UNDO[l.kind]) say(`${SLOW_UNDO[l.kind]}…`, "info", l.id);
  try { await api.post(`/api/log/${l.id}/undo`); say("記録の 1 行を戻しました", "ok", l.id); void refreshAll(false); }
  catch (e) { say((e as Error).message, "err"); }
  finally { busy.value = false; }
}
async function resume() {
  const o = origin.value;
  if (!o || !canWrite.value || busy.value) return;
  busy.value = true;
  try {
    const r = await api.post<ReplyResult>("/api/reply/resume", { id: o.id, kind: o.k === "box" ? "box" : "feedback" });
    if (r.ok) say(`続きから置きました · ${r.steps.join(" → ")}`, "ok", o.id); else say(r.error ?? "また止まりました", "err", o.id);
    void Promise.all([res.log.load(), res.feedback.load(), res.box.load(), loadState()]);
  } catch (e) { say((e as Error).message, "err", o.id); }
  finally { busy.value = false; }
}

useViewKeys({ j: () => move(1), k: () => move(-1), submit: () => (sel.value?.state === "ok" ? void undo() : sel.value?.kind === "reply" ? void resume() : undefined) }, [["j", "/ k 行"], ["Ctrl+Enter", "戻す・続きから"]]);
</script>

<template>
  <div class="mb-3 flex flex-wrap items-center gap-1.5" style="--i: 1">
    <button class="chip" :class="{ on: kind === 'all' }" @click="kind = 'all'">すべて {{ all.length }}</button>
    <button class="chip" :class="{ on: kind === 'stop' }" @click="kind = 'stop'">止まった {{ all.filter((l) => l.state !== "ok").length }}</button>
    <button v-for="k in kinds" :key="k" class="chip" :class="{ on: kind === k }" @click="kind = k">{{ KIND_LOG_JA[k] ?? k }}</button>
    <span class="ml-auto text-xs text-ink-2">30 日を過ぎた行は消えます</span>
  </div>
  <div class="grid min-h-0 flex-1 grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-4" style="--i: 2">
    <div class="min-h-0 overflow-auto border-t border-line">
      <template v-for="[day, rows] in groups" :key="day">
        <div class="sticky top-0 z-[1] bg-[var(--ui-raised)] px-2 py-0.5 font-mono text-xs text-ink-2">{{ day }}</div>
        <div v-for="l in rows" :key="l.id" class="logl px-1" :class="{ 'bg-[rgba(92,242,224,.08)] shadow-[inset_2px_0_0_var(--ui-accent)]': l.id === con.logId }" @click="con.logId = l.id">
          <span class="m">{{ fmtTime(l.at).slice(-5) }}</span>
          <span :class="l.state === 'ok' ? 'text-ok' : 'text-err'">{{ l.state === "ok" ? "✓" : "×" }}</span>
          <span class="t">{{ logLabel(l) }}</span>
          <Tag v-if="l.state !== 'ok'" tone="err" :text="l.state === 'fail' ? '止まった' : '途中'" />
          <Tag v-else-if="quietReply(l)" tone="hold" text="静か" />
          <span v-else />
        </div>
      </template>
      <p v-if="!items.length" class="p-3 text-[13px] text-ink-2">{{ all.length ? "この絞り込みに合う行はありません" : "記録はまだありません" }}</p>
    </div>
    <div v-if="sel" class="min-h-0 overflow-auto">
      <h2>{{ logLabel(sel) }}</h2>
      <div class="sub">
        <Tag :tone="sel.state === 'ok' ? 'ok' : 'err'" :text="sel.state === 'ok' ? '済み' : sel.state === 'fail' ? '止まった' : '途中'" />
        <component :is="sel.by === 'script' ? Bot : User" :size="13" />{{ sel.by === "script" ? "AI の台本" : "画面のオーナー" }}
        <span>· {{ fmtTime(sel.at) }}</span><span class="id">{{ sel.id }}</span>
      </div>
      <dl class="kv">
        <b>どこへ</b><dd class="font-mono text-[13px]">{{ sel.target }}</dd>
        <b>種類</b><dd>{{ KIND_LOG_JA[sel.kind] ?? sel.kind }}</dd>
        <template v-if="sel.bookmark"><b>Time Travel</b><dd class="font-mono">{{ sel.bookmark }}</dd></template>
        <template v-if="sel.note"><b>結果の訳</b><dd :class="sel.state !== 'ok' ? 'text-err' : ''">{{ sel.note }}</dd></template>
      </dl>
      <div class="lab mb-1">BEFORE → AFTER</div>
      <pre class="mb-3 whitespace-pre-wrap break-words border border-line bg-[var(--ui-well)] px-3 py-2 font-mono text-[13px]"><span class="text-err">- {{ full(sel.before) }}</span>
<span class="text-ok">+ {{ full(sel.after) }}</span></pre>
      <div class="acts">
        <button v-if="sel.state === 'ok'" class="btn btn-main" :disabled="!canWrite || busy" @click="undo"><RotateCcw :size="14" :class="{ spin: busy }" />{{ busy ? "戻しています…" : "戻す…" }}</button>
        <button v-else-if="sel.kind === 'reply' && origin" class="btn btn-main" :disabled="!canWrite || busy" @click="resume"><Play :size="14" />続きから</button>
        <button v-if="origin" class="btn" @click="open(origin)"><SquareArrowOutUpRight :size="14" />元の 1 件を開く</button>
        <span v-if="sel.state !== 'ok' && sel.kind !== 'reply'" class="text-xs text-ink-2">止まった行は元の 1 件からやり直します</span>
      </div>
    </div>
  </div>
</template>
