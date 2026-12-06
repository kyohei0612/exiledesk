<script setup lang="ts">
/**
 * 出しの進みの帯 (Y-117)。出しの印がある間 = 書く手は待ち (Y-112 ④) のまま、どの段か・上げのファイル数・経った時間・止まりの訳を出す。
 *   材料は GET /api/release (最終チェック長の共有メモ release-<版>.md・-run.log・-deploy*.txt、手元のファイルだけ)。見張りで 10 秒おきに読み直す。
 *   出しが済んで印が外れた後も 15 分は緑の帯で「済み」を出す (× で閉じる)。進みのメモが見つからない時は前の黄の帯の文だけ。
 */
import { computed, ref } from "vue";
import { useNow } from "@vueuse/core";
import { Check, ChevronDown, ChevronUp, Loader2, Minus, X } from "lucide-vue-next";
import { app, res } from "../../stores/app";

const rel = computed(() => res.release.data.value);
const now = useNow({ interval: 1000 });
const open = ref(false);
const hidden = ref<string | null>(null);

/** 出しの印がある (= 書く手は待ち) */
const marked = computed(() => !!app.state?.releasing || !!rel.value?.marked);
/** 進みのメモがこの出しの物か (印を置いた時より 10 分以上前に止まっているメモは前の出しの物) */
const fits = computed(() => {
  const r = rel.value;
  if (!r?.found || !r.stages) return false;
  if (!r.markAt || !r.lastAt) return true;
  return r.lastAt >= r.markAt - 10 * 60e3;
});
const justDone = computed(() => {
  const r = rel.value;
  return !marked.value && !!r?.done && !!r.endedAt && now.value.getTime() - r.endedAt < 15 * 60e3 && hidden.value !== r.ver;
});
const show = computed(() => marked.value || justDone.value);

const mmss = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`; };
const elapsed = computed(() => { const r = rel.value; if (!r?.startedAt) return null; return mmss((r.endedAt ?? now.value.getTime()) - r.startedAt); });
const curJa = computed(() => rel.value?.stages?.find((s) => s.id === rel.value?.current)?.ja ?? null);
const pct = computed(() => { const u = rel.value?.upload; return u && u.m ? Math.round((u.n / u.m) * 100) : null; });
const lastLine = computed(() => rel.value?.lines?.at(-1) ?? null);
const quiet = computed(() => { const r = rel.value; return r?.lastAt && !r.done ? Math.round((now.value.getTime() - r.lastAt) / 60e3) : 0; });
</script>

<template>
  <div v-if="show" class="relb" :class="{ done: justDone, stop: !!rel?.stopped, warn: marked && !rel?.stopped }" role="status" aria-live="polite">
    <template v-if="fits && rel">
      <div class="relrow">
        <b class="tag">{{ justDone ? "DEPLOYED" : rel.stopped ? "DEPLOY STOP" : "DEPLOY" }}</b>
        <span class="ver">v{{ rel.ver }}</span>
        <span v-if="justDone">出し済み · 書くボタンは戻りました</span>
        <span v-else-if="rel.stopped" class="text-err">止まっています ({{ curJa ?? "—" }}) · 書くボタンは止めたまま</span>
        <span v-else>今: <b class="now">{{ curJa ?? "—" }}</b> · 書くボタンは止めています (読むのはそのまま)</span>
        <span v-if="rel.upload && !justDone && (rel.current === 'upload' || pct !== 100)" class="up" :title="`Uploaded ${rel.upload.n} of ${rel.upload.m} assets`">
          上げ <b>{{ rel.upload.n }}</b> / {{ rel.upload.m }}<i class="bar"><i :style="{ width: `${pct}%` }" /></i>
        </span>
        <span class="flex-1" />
        <span v-if="quiet >= 10 && !rel.stopped" class="text-warn text-xs">記録が {{ quiet }} 分のびていません</span>
        <span v-if="elapsed" class="meta">{{ justDone ? "かかった" : "経った" }} <b class="font-mono">{{ elapsed }}</b></span>
        <span v-if="(rel.tries ?? 0) > 1" class="meta">deploy:web {{ rel.tries }} 回目</span>
        <button class="btn sm" :aria-expanded="open" @click="open = !open"><component :is="open ? ChevronUp : ChevronDown" :size="12" />記録</button>
        <button v-if="justDone" class="btn sm" aria-label="閉じる" @click="hidden = rel.ver ?? null"><X :size="12" /></button>
      </div>
      <ol class="steps">
        <li v-for="s in rel.stages" :key="s.id" :class="s.state" :title="{ wait: 'まだ', run: '今ここ', done: '済み', skip: 'この出しでは無い', fail: '止まった' }[s.state]">
          <Check v-if="s.state === 'done'" :size="11" /><Loader2 v-else-if="s.state === 'run'" :size="11" class="spin" /><X v-else-if="s.state === 'fail'" :size="11" /><Minus v-else-if="s.state === 'skip'" :size="11" /><i v-else class="dot" />
          {{ s.ja }}
        </li>
      </ol>
      <div v-if="rel.stopped" class="why"><b>WHY</b>{{ rel.stopped }}</div>
      <div v-else-if="rel.board?.stuck && rel.board.stuck !== 'なし' && !justDone" class="why soft"><b>詰まり</b>{{ rel.board.stuck }}</div>
      <div v-if="!open && lastLine && !justDone" class="last"><span class="font-mono">{{ lastLine.hm }}</span> {{ lastLine.text }}</div>
      <ol v-if="open" class="lines">
        <li v-for="(l, i) in rel.lines" :key="i"><span class="font-mono">{{ l.hm }}</span> {{ l.text }}</li>
        <li v-if="rel.board" class="text-ink-2">板: 今「{{ rel.board.now || "—" }}」· 詰まり「{{ rel.board.stuck || "—" }}」· 更新 {{ rel.board.updated || "—" }}</li>
      </ol>
    </template>
    <div v-else class="relrow">
      <b class="tag">DEPLOY</b>出しの最中です — 書くボタンは止めています。読むのはそのまま。出しが済むと戻ります
      <span class="text-xs text-ink-2">(進みのメモ release-&lt;版&gt;.md がまだ見つかりません)</span>
    </div>
  </div>
</template>

<style scoped>
.relb { flex: none; display: flex; flex-direction: column; gap: 5px; padding: 6px 14px 7px; font-size: 13px; border: 1px solid rgba(255, 179, 71, .5); color: var(--ui-ink); }
.relb.warn { background: repeating-linear-gradient(-45deg, rgba(255,179,71,.07) 0 10px, rgba(255,179,71,.02) 10px 20px); }
.relb.stop { border-color: rgba(255, 123, 123, .6); background: rgba(255, 123, 123, .07); }
.relb.done { border-color: rgba(124, 242, 154, .5); background: rgba(124, 242, 154, .06); }
.relrow { display: flex; align-items: center; gap: 12px; min-width: 0; flex-wrap: wrap; }
.tag { font: 500 12px var(--ui-mono); letter-spacing: .14em; color: var(--ui-warn); }
.stop .tag { color: var(--ui-err); }
.done .tag { color: var(--ui-ok); }
.ver { font: 600 13px var(--ui-mono); color: var(--ui-ink-hi); }
.now { color: var(--ui-warn); }
.up { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; }
.up b { font-family: var(--ui-mono); color: var(--ui-ink-hi); }
.bar { display: inline-block; width: 140px; height: 6px; background: rgba(255, 255, 255, .08); position: relative; overflow: hidden; }
.bar i { position: absolute; inset: 0 auto 0 0; background: var(--ui-accent); box-shadow: 0 0 8px var(--ui-accent); transition: width .6s var(--ui-ease); }
.steps { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; padding: 0; list-style: none; }
.steps li { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; line-height: 20px; padding: 0 8px; border: 1px solid var(--ui-line); color: var(--ui-ink-2); position: relative; }
.steps li + li::before { content: "→"; position: absolute; left: -9px; font-size: 10px; color: var(--ui-ink-2); opacity: .6; }
.steps li { margin-left: 6px; }
.steps li:first-child { margin-left: 0; }
.steps li.done { color: var(--ui-ok); border-color: rgba(124, 242, 154, .4); }
.steps li.run { color: var(--ui-warn); border-color: var(--ui-warn); background: rgba(255, 179, 71, .1); box-shadow: 0 0 10px rgba(255, 179, 71, .25); }
.steps li.fail { color: var(--ui-err); border-color: var(--ui-err); background: rgba(255, 123, 123, .1); }
.steps li.skip { opacity: .45; text-decoration: line-through; }
.dot { width: 5px; height: 5px; border: 1px solid currentColor; display: inline-block; }
.why { font-size: 12px; color: var(--ui-err); display: flex; gap: 8px; min-width: 0; }
.why.soft { color: var(--ui-warn); }
.why b { font: 500 11px var(--ui-mono); letter-spacing: .14em; flex: none; }
.last { font-size: 12px; color: var(--ui-ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lines { margin: 0; padding: 4px 0 0; list-style: none; font-size: 12px; color: var(--ui-ink); max-height: 180px; overflow: auto; border-top: 1px dashed var(--ui-line); }
.lines li { padding: 1px 0; }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-height: 800px) { .last { display: none; } .relb { padding-top: 4px; padding-bottom: 5px; } }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } .bar i { transition: none; } }
</style>
