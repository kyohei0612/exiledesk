<script setup lang="ts">
/**
 * 真ん中の記録 (Y-112 ②③): 左に日付で区切った行、右に 1 行の全部 (どこへ・前 → 後)。済んだ行は「戻す」(確かめの窓)、
 * 止まった返事の行は「続きから」(止まった段から)。ほかの止まった行は元の 1 件を開いてやり直す。
 * 止まった行 (Y-119): 「コピー」(ブラックに貼る 1 まとまり)、後で同じ種類・同じ先が通れば「直して通過」、手で「解決済み」(誰・いつを残す)。
 *   片付いた止まりは上の「止まった n」・入口の札に数えない。
 */
import { computed, ref, watch } from "vue";
import { Bot, Check, CheckCheck, Copy, Play, RotateCcw, SquareArrowOutUpRight, Undo2, User } from "lucide-vue-next";
import Tag from "../Tag.vue";
import { api } from "../../api/client";
import type { LogEntry } from "../../api/types";
import { canWrite, fmtDay, fmtTime, refreshAll, res } from "../../stores/app";
import { ask, lines } from "../../stores/confirm";
import { con, open, type Kind } from "../../stores/console";
import { useViewKeys } from "../../stores/keys";
import { say } from "../../stores/notice";
import { copyText, fixedMap, isOpenStop, KIND_LOG_JA, logLabel, quietReply, SLOW_UNDO, stopCopy, targetId } from "../console/logfmt";
import { resumeBg } from "../../stores/replyBg";

const kind = ref("all");
const all = computed(() => res.log.data.value ?? []);
const fixed = computed(() => fixedMap(all.value));
const isOpen = (l: LogEntry) => isOpenStop(l, fixed.value);
const tidied = (l: LogEntry) => l.state !== "ok" && !isOpen(l);
const items = computed(() => all.value.filter((l) => kind.value === "all" || (kind.value === "stop" ? isOpen(l) : kind.value === "tidied" ? tidied(l) : l.kind === kind.value)));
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
/** 通った行へ飛ぶ (絞り込みを外す) */
function goto(id: string) { kind.value = "all"; con.logId = id; }
const copied = ref<"" | "ok" | "ng">("");
async function copyStop() {
  const l = sel.value; if (!l) return;
  const ok = await copyText(stopCopy(l, fmtTime));
  copied.value = ok ? "ok" : "ng"; say(ok ? "止まった行をコピーしました (ブラックに貼る)" : "コピーできませんでした", ok ? "ok" : "err", l.id);
  setTimeout(() => (copied.value = ""), 2500);
}
watch(() => con.logId, () => (copied.value = ""));
/** 手で解決済みにする・外す (手元の記録だけ。本番へは書かない) */
async function resolve(on: boolean) {
  const l = sel.value; if (!l || busy.value) return;
  busy.value = true;
  try { await api.post(`/api/log/${l.id}/resolve`, { on }); say(on ? "解決済みにしました" : "解決済みを外しました", "ok", l.id); void res.log.load(true); }
  catch (e) { say((e as Error).message, "err"); }
  finally { busy.value = false; }
}
async function resume() {
  const o = origin.value;
  if (!o || !canWrite.value || busy.value) return;
  busy.value = true;
  try { await resumeBg(o.id, o.k === "box" ? "box" : "feedback"); } // 印まで済めば返り、残りは裏で (R-20)
  finally { busy.value = false; }
}

useViewKeys({ j: () => move(1), k: () => move(-1), submit: () => (sel.value?.state === "ok" ? void undo() : sel.value?.kind === "reply" ? void resume() : undefined) }, [["j", "/ k 行"], ["Ctrl+Enter", "戻す・続きから"]]);
</script>

<template>
  <div class="mb-3 flex flex-wrap items-center gap-1.5" style="--i: 1">
    <button class="chip" :class="{ on: kind === 'all' }" @click="kind = 'all'">すべて {{ all.length }}</button>
    <button class="chip" :class="{ on: kind === 'stop' }" @click="kind = 'stop'">止まった {{ all.filter(isOpen).length }}</button>
    <button v-if="all.some(tidied)" class="chip" :class="{ on: kind === 'tidied' }" title="直して通過・解決済みにした止まり (止まったに数えない)" @click="kind = 'tidied'">片付いた {{ all.filter(tidied).length }}</button>
    <button v-for="k in kinds" :key="k" class="chip" :class="{ on: kind === k }" @click="kind = k">{{ KIND_LOG_JA[k] ?? k }}</button>
    <span class="ml-auto text-xs text-ink-2">30 日を過ぎた行は消えます</span>
  </div>
  <div class="grid min-h-0 flex-1 grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-4" style="--i: 2">
    <div class="min-h-0 overflow-auto border-t border-line">
      <template v-for="[day, rows] in groups" :key="day">
        <div class="sticky top-0 z-[1] bg-[var(--ui-raised)] px-2 py-0.5 font-mono text-xs text-ink-2">{{ day }}</div>
        <div v-for="l in rows" :key="l.id" class="logl px-1" :class="{ 'bg-[rgba(92,242,224,.08)] shadow-[inset_2px_0_0_var(--ui-accent)]': l.id === con.logId }" @click="con.logId = l.id">
          <span class="m">{{ fmtTime(l.at).slice(-5) }}</span>
          <span :class="l.state === 'ok' ? 'text-ok' : isOpen(l) ? 'text-err' : 'text-ink-2'">{{ l.state === "ok" ? "✓" : "×" }}</span>
          <span class="t">{{ logLabel(l) }}</span>
          <Tag v-if="fixed.has(l.id)" tone="ok" text="直した" />
          <Tag v-else-if="l.resolved" tone="used" text="解決済み" />
          <Tag v-else-if="l.state !== 'ok'" tone="err" :text="l.state === 'fail' ? '止まった' : '途中'" />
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
        <Tag v-if="fixed.has(sel.id)" tone="ok" text="直して通過" /><Tag v-else-if="sel.resolved" tone="used" text="解決済み" />
        <component :is="sel.by === 'script' ? Bot : User" :size="13" />{{ sel.by === "script" ? "AI の台本" : "画面のオーナー" }}
        <span>· {{ fmtTime(sel.at) }}</span><span class="id">{{ sel.id }}</span>
      </div>
      <dl class="kv">
        <b>どこへ</b><dd class="font-mono text-[13px]">{{ sel.target }}</dd>
        <b>種類</b><dd>{{ KIND_LOG_JA[sel.kind] ?? sel.kind }}</dd>
        <template v-if="sel.bookmark"><b>Time Travel</b><dd class="font-mono">{{ sel.bookmark }}</dd></template>
        <template v-if="sel.note"><b>結果の訳</b><dd :class="sel.state !== 'ok' ? 'text-err' : ''">{{ sel.note }}</dd></template>
        <template v-if="fixed.get(sel.id)"><b>直して通過</b><dd><button class="lnk" @click="goto(fixed.get(sel.id)!.id)">{{ fmtTime(fixed.get(sel.id)!.at) }} {{ logLabel(fixed.get(sel.id)!) }} ✓</button> <span class="text-xs text-ink-2">(同じ種類・同じ先が後で通った)</span></dd></template>
        <template v-if="sel.resolved"><b>解決済み</b><dd>{{ sel.resolved.by === "script" ? "AI の台本" : sel.resolved.by === "fake" ? "作り物" : "画面のオーナー" }} · {{ fmtTime(sel.resolved.at) }}<span v-if="sel.resolved.why"> · {{ sel.resolved.why }}</span></dd></template>
      </dl>
      <div v-if="sel.state !== 'ok'" class="acts mb-3">
        <button class="btn" :class="{ 'btn-main': isOpen(sel) }" title="何を書こうとして・どこで・止まった訳・記録の場所を 1 まとめに写す (ブラックに貼って直させる)" @click="copyStop"><component :is="copied === 'ok' ? Check : Copy" :size="14" />{{ copied === "ok" ? "コピーしました" : copied === "ng" ? "コピーできません" : "コピー" }}</button>
        <button v-if="!sel.resolved && !fixed.has(sel.id)" class="btn" :disabled="busy" title="手元の記録に「解決済み」と誰・いつを残す (本番へは書かない)" @click="resolve(true)"><CheckCheck :size="14" />解決済みにする</button>
        <button v-else-if="sel.resolved" class="btn" :disabled="busy" @click="resolve(false)"><Undo2 :size="14" />解決済みを外す</button>
      </div>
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

<style scoped>
.lnk { color: var(--ui-accent); text-decoration: underline; text-underline-offset: 2px; }
.lnk:hover { color: var(--ui-ink); }
</style>
