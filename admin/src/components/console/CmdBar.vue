<script setup lang="ts">
/**
 * 下の命令の行: Ctrl+K か / で焦点。打つと手 (返事を置く・済み・落とす…) と、要望・箱・記事の id や題を探した物が上に出る。↑↓ で選び Enter。
 * 右の端 = 8 秒の「元に戻す」(z とボタン。マウスが乗ると時計が止まる)。待ちが無い時は済んだ・失敗の知らせを 1 行。
 */
import { computed, onMounted, ref, watch } from "vue";
import { Check, CircleAlert, Info, Pause, Undo2 } from "lucide-vue-next";
import Dec from "../Dec.vue";
import { app, refreshAll, res } from "../../stores/app";
import { con, goDaily, goPage, goTopic, open, PAGE_JA, PAGES, type QItem } from "../../stores/console";
import { hasKey, keyHelp, runKey, ui, type KeyName } from "../../stores/keys";
import { notice } from "../../stores/notice";
import { cancel, DELAY, pause, pending, undoLast } from "../../stores/queue";
import { aimText } from "../../views/labels";

interface Cmd { id: string; label: string; hint: string; run: () => void; group: "手" | "移る" | "探した物" }
const query = ref("");
const at = ref(0);
const focused = ref(false);
const input = ref<HTMLInputElement | null>(null);
onMounted(() => { ui.cmdEl = input.value; });

const page = computed(() => con.page);
const key = (k: KeyName) => () => void runKey(k);
const actions = computed<Cmd[]>(() => {
  const a: Cmd[] = [];
  void ui.layers.length; // 手の層が替わったら作り直す
  if (page.value === "req") a.push({ id: "put", label: "返事を置く", hint: "Ctrl+Enter", run: key("submit"), group: "手" }, { id: "done", label: "済みにする (選んだ物があればまとめて)", hint: "e", run: key("e"), group: "手" }, { id: "sel", label: "全部を選ぶ", hint: "Ctrl+A", run: key("selAll"), group: "手" }, { id: "hold", label: "保留", hint: "h", run: key("h"), group: "手" }, { id: "reply", label: "返事の欄へ", hint: "r", run: key("r"), group: "手" });
  if (page.value === "box" && hasKey("x")) a.push({ id: "bput", label: "投稿者へ返事を置く", hint: "Ctrl+Enter", run: key("submit"), group: "手" }, { id: "drop", label: "箱を落とす (訳は任意)", hint: "x", run: key("x"), group: "手" });
  if (page.value === "box" || page.value === "home") a.push({ id: "topic", label: "次のお題を変える", hint: "箱", run: () => void goTopic(), group: "手" });
  if (page.value === "post") a.push({ id: "pub", label: "記事を出す", hint: "e", run: key("e"), group: "手" }, { id: "hide", label: "記事を隠す", hint: "x", run: key("x"), group: "手" });
  if (pending.length) a.push({ id: "undo", label: "8 秒の待ちを元に戻す", hint: "z", run: () => void undoLast(), group: "手" });
  a.push({ id: "refresh", label: "取り直し (全部)", hint: "読む", run: () => void refreshAll(), group: "手" });
  a.push(
    { id: "g0", label: "入口へ", hint: "0", run: () => void goPage("home"), group: "移る" },
    ...PAGES.map((p, i) => ({ id: `g${i + 1}`, label: `${PAGE_JA[p]}へ`, hint: String(i + 1), run: () => void goPage(p), group: "移る" as const })),
    { id: "gd", label: "デイリーの比べへ", hint: "読むだけ", run: () => void goDaily(), group: "移る" },
    { id: "d1", label: "D1 のダッシュボードを開く", hint: "別の窓", run: () => window.open(app.state?.links.d1Dashboard ?? "https://dash.cloudflare.com/", "_blank", "noopener"), group: "移る" },
  );
  return a;
});
const items = computed<Cmd[]>(() => {
  const q = query.value.trim().toLowerCase();
  const hit = (...s: unknown[]) => s.some((x) => x != null && String(x).toLowerCase().includes(q)); // 中身の欄は null のこともある
  const out = actions.value.filter((c) => !q || hit(c.label));
  if (q.length >= 2) {
    const go = (x: QItem) => () => void open(x);
    for (const f of res.feedback.data.value ?? []) if (hit(f.id, f.title, f.text, f.base)) out.push({ id: `f-${f.id}`, label: f.title, hint: `要望 ${f.id}`, run: go({ k: "req", id: f.id }), group: "探した物" });
    for (const b of res.box.data.value ?? []) if (hit(b.id, b.item.baseJa, b.item.base, aimText(b.item.aims), b.nick)) out.push({ id: `b-${b.id}`, label: `${b.item.baseJa} · ${aimText(b.item.aims)}`, hint: `箱 ${b.id}`, run: go({ k: "box", id: b.id }), group: "探した物" });
    for (const p of res.posts.data.value ?? []) if (hit(p.id, p.title, p.nick)) out.push({ id: `p-${p.id}`, label: p.title, hint: `記事 ${p.id}`, run: go({ k: "post", id: p.id }), group: "探した物" });
  }
  return out.slice(0, 30);
});
watch(query, () => { at.value = 0; });

function run(c: Cmd | undefined) {
  if (!c) return;
  query.value = "";
  input.value?.blur();
  c.run();
}
function onKey(e: KeyboardEvent) {
  if (e.key === "ArrowDown") { e.preventDefault(); at.value = Math.min(items.value.length - 1, at.value + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); at.value = Math.max(0, at.value - 1); }
  else if (e.key === "Enter") { e.preventDefault(); run(items.value[at.value]); }
  else if (e.key === "Escape") query.value = ""; // 抜ける時は打ちかけを捨てる (焦点は App の Esc が外す)
}

const top = computed(() => pending[pending.length - 1] ?? null);
const hints = computed<[string, string][]>(() => [["0", "入口"], ["1〜6", "タブ"], ...keyHelp.value, ...(keyHelp.value.some(([k]) => k === "Esc") ? [] : [["Esc", "やめる"] as [string, string]])]);
</script>

<template>
  <footer class="cmd frame unf" style="--d: 320">
    <span class="tagline"><Dec text="CMD" :at="900" /></span>
    <label class="in">
      <span class="kbd">Ctrl+K</span><span class="pr">›</span>
      <input
        ref="input"
        v-model="query"
        placeholder="命令・探す — 返事を置く / 箱を落とす / お題を変える / id や題"
        aria-label="命令の行"
        @focus="focused = true"
        @blur="focused = false"
        @keydown="onKey"
      />
      <div v-if="focused" class="sugg" role="listbox" @mousedown.prevent>
        <template v-for="(c, i) in items" :key="c.id">
          <div v-if="i === 0 || items[i - 1].group !== c.group" class="hd">{{ c.group }}</div>
          <div class="row" :class="{ at: i === at }" role="option" :aria-selected="i === at" @mouseenter="at = i" @click="run(c)">
            <span class="t">{{ c.label }}</span><small>{{ c.hint }}</small>
          </div>
        </template>
        <div v-if="!items.length" class="row"><span class="t text-ink-2">合う物がありません</span></div>
      </div>
    </label>
    <span class="keys"><span v-for="[k, v] in hints" :key="k + v"><span class="kbd">{{ k }}</span> {{ v }}</span></span>
    <Transition name="slot" mode="out-in">
      <div v-if="top" :key="top.qid" class="slot" :class="{ paused: top.paused }" role="status" @mouseenter="pause(top.qid, true)" @mouseleave="pause(top.qid, false)">
        <Pause v-if="top.paused" :size="14" class="text-warn" /><span v-else class="text-accent">◷</span>
        <span class="msg">{{ top.label }}</span>
        <span v-if="pending.length > 1" class="text-xs text-ink-2">+{{ pending.length - 1 }}</span>
        <span class="sec">{{ top.paused ? "止め中" : `${Math.ceil(top.left / 1000)} 秒` }}</span>
        <button class="btn sm" @click="cancel(top.qid)"><Undo2 :size="12" />元に戻す <span class="kbd">z</span></button>
        <i class="drain" :style="{ width: `${Math.max(0, (top.left / DELAY) * 100)}%` }" />
      </div>
      <div v-else-if="notice.text" :key="notice.seq" class="slot" :class="{ err: notice.tone === 'err' }" :role="notice.tone === 'err' ? 'alert' : 'status'">
        <CircleAlert v-if="notice.tone === 'err'" :size="14" />
        <Info v-else-if="notice.tone === 'info'" :size="14" class="text-info" />
        <Check v-else :size="14" class="text-ok" />
        <span class="msg" :title="notice.text">{{ notice.text }}</span><span v-if="notice.id" class="id">{{ notice.id }}</span>
      </div>
    </Transition>
  </footer>
</template>
