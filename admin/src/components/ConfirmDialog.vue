<script setup lang="ts">
/**
 * 確かめの窓 (6c): 幕は画面全体・角の括弧の枠・札 CONFIRM // WRITE (消すは赤の DELETE)。0.12 秒で出る (0.3 秒以内の決まり)。
 * どこへ・前 → 後 (全文を折り返して全部)・「記録に 1 行残り、記録から戻せます」。
 * [やめる (Esc)] が最初の焦点、[置く (Ctrl+Enter)] は塗り (画面でここだけ。消すは赤の塗り)。Enter だけでは置かない。
 * 開いて 0.5 秒は Ctrl+Enter を効かせない (癖の 2 回押しで読まずに置かない)。
 */
import { computed, nextTick, ref, watch } from "vue";
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from "reka-ui";
import { confirmState, settle } from "../stores/confirm";

const GUARD_MS = 500;
const cancelBtn = ref<HTMLButtonElement | null>(null);
const reasonEl = ref<HTMLInputElement | null>(null);
const reason = ref("");
const req = computed(() => confirmState.req);
const needReason = computed(() => !!req.value?.reason);
const canOk = computed(() => !needReason.value || reason.value.trim().length > 0);

watch(() => confirmState.open, (o) => { if (o) reason.value = ""; });

function onOpen(e: Event) {
  e.preventDefault();
  void nextTick(() => cancelBtn.value?.focus());
}
function ok() {
  if (!canOk.value) { reasonEl.value?.focus(); return; }
  settle({ ok: true, reason: needReason.value ? reason.value.trim() : undefined });
}
function onKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    e.stopPropagation();
    if (performance.now() - confirmState.openedAt < GUARD_MS) return;
    ok();
  }
}
</script>

<template>
  <DialogRoot :open="confirmState.open" @update:open="(o) => { if (!o) settle({ ok: false }); }">
    <DialogPortal>
      <Transition name="pop">
        <DialogOverlay v-if="confirmState.open" class="fixed inset-0 z-40" style="background: var(--ui-scrim)" />
      </Transition>
      <Transition name="pop">
        <DialogContent
          v-if="confirmState.open && req"
          class="cfm fixed left-1/2 top-1/2 z-50 w-[620px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2"
          :class="{ danger: req.danger }"
          @open-auto-focus="onOpen"
          @keydown="onKey"
        >
          <div class="brk frame" aria-hidden="true" />
          <div class="frame modal">
            <span class="tagline">{{ req.danger ? "CONFIRM // DELETE" : "CONFIRM // WRITE" }}</span>
            <DialogTitle class="mb-3 text-[17px] font-bold">{{ req.title }}</DialogTitle>
            <DialogDescription as="div" class="diff">
              <div v-for="(w, i) in req.where" :key="'w' + i" class="text-ink-2"><span class="inline-block w-12">{{ i === 0 ? "どこへ" : "" }}</span>{{ w }}</div>
              <div v-for="(d, i) in req.diff" :key="'d' + i" :class="d.sign === '-' ? 'text-err' : d.sign === '+' ? 'text-ok' : 'text-ink-2'">{{ d.sign }} {{ d.text }}</div>
            </DialogDescription>
            <label v-if="req.reason" class="mb-3 block">
              <span class="lab mb-1 block">{{ req.reason.label }} (要る)</span>
              <input ref="reasonEl" v-model="reason" class="field" :placeholder="req.reason.placeholder" />
            </label>
            <p class="mb-4 text-xs text-ink-2">{{ req.note ?? "記録に 1 行残ります。間違えた時は右下の記録 (4) から戻せます (戻すのも確かめの窓を通ります)。" }}</p>
            <div class="flex items-center justify-end gap-2">
              <span v-if="req.reason && !canOk" class="mr-auto text-xs text-warn">訳を書くと押せます</span>
              <button ref="cancelBtn" class="btn" @click="settle({ ok: false })">やめる (Esc)</button>
              <button :class="req.danger ? 'btn btn-danger-fill' : 'btn btn-fill'" :disabled="!canOk" @click="ok">{{ req.okLabel ?? "置く" }} (Ctrl+Enter)</button>
            </div>
          </div>
        </DialogContent>
      </Transition>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.brk { position: absolute; inset: -9px; pointer-events: none; background: none; border: 0; }
.brk::before { --s: 20px; animation: brk .16s ease-out both; }
.danger .brk::before { --k: var(--ui-err); }
@keyframes brk { from { opacity: 0; transform: scale(1.04); } }
.modal { background: #0B171B; border-color: var(--ui-edge); padding: 22px 22px 18px; box-shadow: var(--ui-shadow); animation: open .2s var(--ui-ease) both; }
.danger .modal { border-color: rgba(255, 123, 123, .55); }
.danger .modal .tagline { color: var(--ui-err); }
@keyframes open { from { clip-path: inset(50% 0 50% 0); } to { clip-path: inset(-20px); } }
.diff { font: 14px/1.7 var(--ui-mono), var(--ui-font); background: #060D10; border: 1px solid var(--ui-line); padding: 10px 12px; margin-bottom: 12px;
  white-space: pre-wrap; overflow-wrap: anywhere; max-height: 52vh; overflow: auto; }
@media (prefers-reduced-motion: reduce) { .modal, .brk::before { animation: none; } }
</style>
