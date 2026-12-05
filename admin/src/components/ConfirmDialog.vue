<script setup lang="ts">
/**
 * 確かめの窓 (6c): 幕は画面全体・幅 520px・上辺に 2px の金の線 (消すは赤)。
 * どこへ・前 → 後 (全文を折り返して全部)・「記録に 1 行残り、記録から戻せます」。
 * [やめる (Esc)] が最初の焦点、[置く (Ctrl+Enter)] は塗りの金 (画面でここだけ)。Enter だけでは置かない。
 * 開いて 0.5 秒は Ctrl+Enter を効かせない (癖の 2 回押しで読まずに置かない)。
 */
import { computed, nextTick, ref, watch } from "vue";
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from "reka-ui";
import { confirmState, settle } from "../stores/confirm";
import { decor } from "../theme/decor";

const GUARD_MS = 500;
const cancelBtn = ref<HTMLButtonElement | null>(null);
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
  if (!canOk.value) return;
  settle({ ok: true, reason: needReason.value ? reason.value.trim() : undefined });
}
function onKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    if (performance.now() - confirmState.openedAt < GUARD_MS) return;
    ok();
  }
}
</script>

<template>
  <DialogRoot :open="confirmState.open" @update:open="(o) => { if (!o) settle({ ok: false }); }">
    <DialogPortal>
      <Transition name="fade">
        <DialogOverlay v-if="confirmState.open" class="fixed inset-0 z-40" style="background: var(--ui-scrim)" />
      </Transition>
      <Transition name="pop">
        <DialogContent
          v-if="confirmState.open && req"
          class="fixed left-1/2 top-1/2 z-50 w-[520px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 rounded-ui-lg border border-frame bg-raised px-5 py-[18px]"
          :style="{ borderTop: `2px solid var(${req.danger ? '--ui-err' : '--ui-accent'})`, boxShadow: decor.edgeGlow ? 'var(--ui-glow), var(--ui-shadow)' : 'var(--ui-shadow)' }"
          @open-auto-focus="onOpen"
          @keydown="onKey"
        >
          <DialogTitle class="mb-2.5 text-[15px] font-semibold">{{ req.title }}</DialogTitle>
          <DialogDescription as="div" class="mb-2.5 max-h-[52vh] overflow-auto whitespace-pre-wrap break-words rounded-ui border border-edge bg-bg px-2.5 py-2 font-mono text-[13px] leading-relaxed">
            <div v-for="(w, i) in req.where" :key="'w' + i" class="text-ink-2"><span class="inline-block w-10">{{ i === 0 ? "どこへ" : "" }}</span>{{ w }}</div>
            <div
              v-for="(d, i) in req.diff"
              :key="'d' + i"
              :class="d.sign === '-' ? 'text-err' : d.sign === '+' ? 'text-ok' : 'text-ink-2'"
            >{{ d.sign }} {{ d.text }}</div>
          </DialogDescription>
          <label v-if="req.reason" class="mb-2.5 block">
            <span class="label mb-1 block">{{ req.reason.label }} (要る)</span>
            <input v-model="reason" class="field" :placeholder="req.reason.placeholder" />
          </label>
          <p class="mb-3 text-xs text-ink-2">{{ req.note ?? "記録に 1 行残ります。間違えた時は「記録」から戻せます (戻すのも確かめの窓を通ります)。" }}</p>
          <div class="flex justify-end gap-2">
            <button ref="cancelBtn" class="btn" @click="settle({ ok: false })">やめる (Esc)</button>
            <button :class="req.danger ? 'btn btn-danger-fill' : 'btn btn-fill'" :disabled="!canOk" @click="ok">
              {{ req.okLabel ?? "置く" }} (Ctrl+Enter)
            </button>
          </div>
        </DialogContent>
      </Transition>
    </DialogPortal>
  </DialogRoot>
</template>
