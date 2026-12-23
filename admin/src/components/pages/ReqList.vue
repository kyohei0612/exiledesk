<script setup lang="ts">
/**
 * 要望・バグのページの左: メールのような一覧 (オーナー 12-06「メールみたいな感じで全選択、完了できるように。要は返信済みと同じ扱い」)。
 *   行のチェック・shift で範囲・全選択 (Ctrl+A)・x で今の行を選ぶ・Esc で選びを外す。選んだ物を「済み」(返事なしで済み = done) にすると
 *   「返事なし」の数から外れる。送るのは 8 秒の待ち列 (POST /api/feedback/done) で、z / 元に戻す が効く。
 *   区切り = 返事なし / 返事済み・まだ / 保留 / 済み (畳み・最初は閉じる)。返事は「置く (残す)」なら返事済み・まだ、「置いて済みに」か済みにすると済みへ (Y-120)。裏の確かめが止まった行は済みの上に赤く出て、その行から「続きから」(R-20)。押すとその 1 件を右に出す。j / k で行を動く。
 */
import { computed, reactive, ref } from "vue";
import { CheckCheck, ListChecks, X } from "lucide-vue-next";
import RowList, { type Group, type Row } from "../shell/RowList.vue";
import type { Feedback } from "../../api/types";
import { canLocal, canWrite, fmtShort, loadState, res } from "../../stores/app";
import { act8Many, away, con, followTodo, open, qReq, reqDone, stepIn } from "../../stores/console";
import { arriving, isFresh } from "../../stores/live";
import { useViewKeys } from "../../stores/keys";
import { say } from "../../stores/notice";
import { bgErrs, bgMark, bgOf, resumeBg } from "../../stores/replyBg";

const all = computed(() => res.feedback.data.value ?? []);
const row = (f: Feedback): Row => ({
  // 会話 (Y-120b) は 1 要望 1 行。返信のある物は頭に「↩ 返信の数」
  id: f.id, title: (f.thread?.length ?? 0) > 1 ? `↩${f.thread!.length - 1} ${f.title}` : f.title, m: fmtShort(f.at), tone: f.kind === "bug" ? "bug" : f.source === "discord" ? "wait" : "info", tag: f.kind === "bug" ? "バグ" : f.source === "discord" ? "Discord" : "要望", // Discord に直に書かれた物 (Y-46b)
  quiet: f.reply?.pop === false, pend: away(`fb:${f.id}`), fresh: isFresh(`fb:${f.id}`), arrive: arriving(`fb:${f.id}`), canCheck: true,
  run: bgMark(f.id) === "run", ...(bgMark(f.id) === "err" ? { bad: bgOf(f.id)?.error ?? "止まった" } : {}),
});
/** 済みの中は裏の確かめが止まった物を上に */
const errFirst = (a: Feedback[]) => [...a.filter((f) => bgMark(f.id) === "err"), ...a.filter((f) => bgMark(f.id) !== "err")];
const groups = computed<Group[]>(() => [
  { key: "open", name: "返事なし", rows: all.value.filter((f) => !f.reply && !f.done && !f.hold).map(row) },
  { key: "replied", name: "返事済み・まだ (済みにしていない)", rows: all.value.filter((f) => f.reply && !reqDone(f)).map(row) },
  { key: "hold", name: "保留", rows: all.value.filter((f) => f.hold && !f.reply && !f.done).map(row) },
  { key: "done", name: "済み (返事済み・返事なしで済み)", rows: errFirst(all.value.filter((f) => reqDone(f))).map(row), fold: true, open: con.fold.req, bad: bgErrs("feedback") },
]);
/** 見えている行の並び (畳んだ区切りは入れない) */
const visible = computed(() => groups.value.flatMap((g) => (g.fold && !g.open ? [] : g.rows)));
const ids = computed(() => visible.value.map((r) => r.id));
followTodo("req", computed(() => qReq.value.map((f) => f.id)), computed(() => all.value.map((f) => f.id)));

/* ---- 選び ---- */
const sel = reactive(new Set<string>());
const anchor = ref<string | null>(null);
const byId = computed(() => new Map(all.value.map((f) => [f.id, f])));
const canPick = (id: string) => !!byId.value.get(id); // 返事済みの物も選んで済みにできる (Y-120)
function check(id: string, shift = false) {
  if (!canPick(id)) return;
  if (shift && anchor.value && ids.value.includes(anchor.value)) {
    const [a, b] = [ids.value.indexOf(anchor.value), ids.value.indexOf(id)].sort((x, y) => x - y);
    const on = !sel.has(id);
    for (const x of ids.value.slice(a, b + 1)) if (canPick(x)) { if (on) sel.add(x); else sel.delete(x); }
  } else if (sel.has(id)) sel.delete(id);
  else sel.add(id);
  anchor.value = id;
}
const pickable = computed(() => ids.value.filter(canPick));
const allOn = computed(() => pickable.value.length > 0 && pickable.value.every((id) => sel.has(id)));
function selAll() {
  if (allOn.value) sel.clear(); else pickable.value.forEach((id) => sel.add(id));
}
/** 選んでいる物のうち、済みにできる物・済みから外せる物 */
const toDone = computed(() => [...sel].filter((id) => { const f = byId.value.get(id); return f && !reqDone(f); }));
const toUndone = computed(() => [...sel].filter((id) => { const f = byId.value.get(id); return f && reqDone(f); }));
const busy = computed(() => [...sel].some((id) => away(`fb:${id}`)));
const reload = () => Promise.all([res.feedback.load(), loadState(), res.log.load()]);

async function mark(on: boolean) {
  const list = on ? toDone.value : toUndone.value;
  if (!canLocal.value || busy.value) return; // 手元だけなので出しの最中も押せる (Y-120)
  if (!list.length) { say(on ? "済みにできる物を選んでいません" : "済みから外せる物を選んでいません", "err"); return; }
  const ok = await act8Many(`${on ? "済みにした (返事なし)" : "済みから外した"} ${list.length} 件`, list.map((id) => ({ k: "req" as const, id })), { path: "/api/feedback/done", body: { ids: list, on } }, reload);
  if (ok) { sel.clear(); anchor.value = null; }
}

useViewKeys({
  j: () => void stepIn("req", ids.value, 1),
  k: () => void stepIn("req", ids.value, -1),
  x: () => { if (con.sel.req) check(con.sel.req); },
  selAll,
  e: () => (sel.size ? void mark(!toDone.value.length && !!toUndone.value.length ? false : true) : false),
  esc: () => { if (!sel.size) return false; sel.clear(); anchor.value = null; },
}, [["j", "/ k 行"], ["x", "選ぶ"], ["Ctrl+A", "全部"], ["e", "済み"]], 1);
</script>

<template>
  <div class="lbar">
    <label class="ckall" :title="allOn ? '選びを外す (Ctrl+A)' : '見えている物を全部選ぶ (Ctrl+A)'">
      <input type="checkbox" :checked="allOn" :indeterminate.prop="sel.size > 0 && !allOn" :disabled="!pickable.length" @change="selAll" />
      全選択
    </label>
    <template v-if="sel.size">
      <span class="lsel">{{ sel.size }} 件を選んでいます</span>
      <button class="btn sm btn-main" :disabled="!canLocal || busy || !toDone.length" @click="mark(true)"><CheckCheck :size="12" />済みにする{{ toDone.length ? ` (${toDone.length})` : "" }} <span class="kbd">e</span></button>
      <button v-if="toUndone.length" class="btn sm" :disabled="!canLocal || busy" @click="mark(false)">済みから外す ({{ toUndone.length }})</button>
      <button class="btn sm ml-auto" @click="sel.clear()"><X :size="12" />選びを外す <span class="kbd">Esc</span></button>
    </template>
    <span v-else class="lhint"><ListChecks :size="13" />x で選ぶ · shift+押す で範囲 · 返事なしで済みにすると「返事なし」から外れます</span>
  </div>
  <div class="lscroll">
    <div v-if="!res.feedback.data.value" class="flex flex-col gap-2 p-2"><div class="skel h-5 w-full" /><div class="skel h-5 w-full" /><div class="skel h-5 w-2/3" /></div>
    <RowList v-else :groups="groups" :cur="con.sel.req" checkable :checked="sel"
      @pick="(id) => open({ k: 'req', id })" @check="check" @fold="con.fold.req = !con.fold.req" @resume="(id) => canWrite && void resumeBg(id, 'feedback')" />
  </div>
</template>
