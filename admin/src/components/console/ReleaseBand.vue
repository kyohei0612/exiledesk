<script setup lang="ts">
/**
 * 出しの進みの帯 (Y-117)。出しの印がある間 = 書く手は待ち (Y-112 ④) のまま、どの段か・上げのファイル数・経った時間・止まりの訳を出す。
 *   材料は GET /api/release (最終チェック長の共有メモ release-<版>.md・-run.log・-deploy*.txt、手元のファイルだけ)。見張りで 10 秒おきに読み直す。
 *   出しが済んで印が外れた後も 15 分は緑の帯で「済み」を出す (× で閉じる)。進みのメモが見つからない時は前の黄の帯の文だけ。
 */
import { computed, ref } from "vue";
import { useEventListener, useNow } from "@vueuse/core";
import { Check, ChevronDown, ChevronUp, Copy, Loader2, Minus, X } from "lucide-vue-next";
import { app, res } from "../../stores/app";
import type { RelStage } from "../../api/types";
import ReleaseStageTip from "./ReleaseStageTip.vue";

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
/** 出しは済んだが、出しの印がまだ外れていない間 (後片付けの前) */
const doneMarked = computed(() => marked.value && !!rel.value?.done);
const show = computed(() => marked.value || justDone.value);

const mmss = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`; };
const elapsed = computed(() => { const r = rel.value; if (!r?.startedAt) return null; return mmss((r.endedAt ?? now.value.getTime()) - r.startedAt); });
/** 今の段の名前。先の見張り (裏の check-all) は画面の確かめと同時に回るので、回っている段をみな「・」でつなぐ (12-15 R-09) */
const curJa = computed(() => {
  const r = rel.value;
  if (!r?.stages) return null;
  if (r.stopped) return r.stages.find((s) => s.id === r.current)?.ja ?? null;
  const runs = r.stages.filter((s) => s.state === "run").map((s) => s.ja);
  return runs.length ? runs.join("・") : r.stages.find((s) => s.id === r.current)?.ja ?? null;
});
/** 段ごとにかかった分 (手元の記録の時刻だけ、scripts/admin/release-pre.mjs の stageTimes。回している段は今の時刻まで。オーナー 12-15 出しを縮める) */
const stMin = (s: RelStage) => {
  if (s.from == null || s.state === "wait" || s.state === "skip") return null;
  const ms = (s.to ?? (s.state === "run" ? now.value.getTime() : null) ?? NaN) - s.from;
  if (!(ms >= 0)) return null;
  return s.state === "run" ? mmss(ms) : ms < 60e3 ? "<1 分" : `${Math.round(ms / 60e3)} 分`;
};
const pct = computed(() => { const u = rel.value?.upload; return u && u.m ? Math.round((u.n / u.m) * 100) : null; });
/** 段ごと・全体の完了の % (実際の数だけ、scripts/admin/release-pct.mjs。オーナー 12-11「項目ごとに％で完了までの表示も欲しい」) */
const prog = computed(() => rel.value?.progress ?? null);
const stPct = (id: string) => prog.value?.stages[id]?.pct ?? null;
const STATE_JA = { wait: "まだ", run: "今ここ", done: "済み", skip: "この出しでは無い段", fail: "止まった" } as const;
const lastLine =computed(() => rel.value?.lines?.at(-1) ?? null);

/** 段の箱の吹き出し (ホバー・フォーカスで出し、押すと固定。Esc・外を押すと閉じる) */
const tip = ref<{ id: string; anchor: HTMLElement; pinned: boolean } | null>(null);
const tipStage = computed(() => rel.value?.stages?.find((s) => s.id === tip.value?.id) ?? null);
const tipOpen = (id: string, ev: Event) => { if (!tip.value?.pinned) tip.value = { id, anchor: ev.currentTarget as HTMLElement, pinned: false }; };
const tipClose = (id: string) => { if (tip.value && !tip.value.pinned && tip.value.id === id) tip.value = null; };
const tipPin = (id: string, ev: Event) => { tip.value = tip.value?.pinned && tip.value.id === id ? null : { id, anchor: ev.currentTarget as HTMLElement, pinned: true }; };
useEventListener(window, "keydown", (e: KeyboardEvent) => { if (e.key === "Escape") tip.value = null; });
useEventListener(window, "pointerdown", (e: PointerEvent) => { const t = e.target as HTMLElement | null; if (tip.value?.pinned && !t?.closest(".steps li, .reltip")) tip.value = null; });
/** 止まった時の「コピー」(Claude に貼れば原因を直して出しを完了まで進められる文、release-copy.mjs。オーナー 12-08) */
const copied = ref<"ok" | "ng" | null>(null);
let copiedT: ReturnType<typeof setTimeout> | undefined;
async function copyStop() {
  const t = rel.value?.copy;
  if (!t) return;
  let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch {
    // 窓が前に無い等で clipboard の口が断った時の予備 (選んで写す)
    const ta = document.createElement("textarea");
    ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
  }
  copied.value = ok ? "ok" : "ng";
  clearTimeout(copiedT); copiedT = setTimeout(() => { copied.value = null; }, 2500);
}
const quiet = computed(() => { const r = rel.value; return r?.lastAt && !r.done ? Math.round((now.value.getTime() - r.lastAt) / 60e3) : 0; });
</script>

<template>
  <div v-if="show" class="relb" :class="{ done: justDone || doneMarked, stop: !!rel?.stopped, warn: marked && !rel?.stopped && !doneMarked }" role="status" aria-live="polite">
    <template v-if="fits && rel">
      <div class="relrow">
        <b class="tag">{{ justDone || doneMarked ? "DEPLOYED" : rel.stopped ? "DEPLOY STOP" : "DEPLOY" }}</b>
        <span class="ver">v{{ rel.ver }}</span>
        <span v-if="justDone">出し済み · 書くボタンは戻りました</span>
        <span v-else-if="doneMarked">出し済み・印が残っている (最終チェック長が消す) · 印が消えると書くボタンが戻ります</span>
        <span v-else-if="rel.stopped" class="text-err">止まっています ({{ curJa ?? "—" }}) · 書くボタンは止めたまま</span>
        <span v-else>今: <b class="now">{{ curJa ?? "—" }}</b> · 書くボタンは止めています (読むのはそのまま)</span>
        <span v-if="prog && prog.all.pct != null" class="up all" :title="'全体 = この出しにある段のうち済み 1・今と止まりはその段の %・まだ 0 として足した割合 (時間の当て推量ではない)'">
          全体 <b>{{ prog.all.pct }}%</b><i class="bar"><i :style="{ width: `${prog.all.pct}%` }" /></i><small>段 {{ prog.all.done }} / {{ prog.all.total }}</small>
        </span>
        <span v-if="rel.upload && !justDone && (rel.current === 'upload' || pct !== 100)" class="up" :title="`Uploaded ${rel.upload.n} of ${rel.upload.m} assets`">
          上げ <b>{{ rel.upload.n }}</b> / {{ rel.upload.m }}<i class="bar"><i :style="{ width: `${pct}%` }" /></i>
        </span>
        <span class="flex-1" />
        <span v-if="quiet >= 10 && !rel.stopped" class="text-warn text-xs">記録が {{ quiet }} 分のびていません</span>
        <span v-if="elapsed" class="meta">{{ rel.done ? "かかった" : "経った" }} <b class="font-mono">{{ elapsed }}</b></span>
        <span v-if="(rel.tries ?? 0) > 1" class="meta">deploy:web {{ rel.tries }} 回目</span>
        <button v-if="rel.stopped && rel.copy" class="btn sm copy" :title="'Claude に貼ると、原因を直して出しを完了まで進める頼みになります (版・止まった段・WHY・run.log・deploy の止まった所・置き場)'" @click="copyStop">
          <component :is="copied === 'ok' ? Check : Copy" :size="12" />{{ copied === "ok" ? "コピーしました" : copied === "ng" ? "コピーできません" : "コピー" }}
        </button>
        <button class="btn sm" :aria-expanded="open" @click="open = !open"><component :is="open ? ChevronUp : ChevronDown" :size="12" />記録<b v-if="rel.errs" class="cnt err">エラー {{ rel.errs }}</b><b v-else-if="rel.fixed" class="cnt passed" :title="'止まったが直して通った回 (エラーには数えない)'">止まり → 通過 {{ rel.fixed }}</b></button>
        <button v-if="justDone" class="btn sm" aria-label="閉じる" @click="hidden = rel.ver ?? null"><X :size="12" /></button>
      </div>
      <div class="stepsrow">
        <ol class="steps">
          <li v-for="s in rel.stages" :key="s.id" :class="[s.state, { tipped: tip?.id === s.id }]" tabindex="0" :aria-label="`${s.ja}: ${STATE_JA[s.state]}${stPct(s.id) != null && s.state !== 'skip' ? ` ${stPct(s.id)}%` : ''}${stMin(s) ? ` ${stMin(s)}` : ''}`" :aria-describedby="tip?.id === s.id ? `relb-tip-${s.id}` : undefined" :aria-current="s.state === 'run' ? 'step' : undefined"
            @mouseenter="tipOpen(s.id, $event)" @mouseleave="tipClose(s.id)" @focus="tipOpen(s.id, $event)" @blur="tipClose(s.id)" @click="tipPin(s.id, $event)" @keydown.enter.prevent="tipPin(s.id, $event)">
            <Check v-if="s.state === 'done'" :size="12" :stroke-width="3" /><Loader2 v-else-if="s.state === 'run'" :size="12" class="spin" /><X v-else-if="s.state === 'fail'" :size="12" :stroke-width="3" /><Minus v-else-if="s.state === 'skip'" :size="11" /><i v-else class="dot" />
            {{ s.ja }}<b v-if="(s.state === 'run' || s.state === 'fail') && stPct(s.id) != null" class="pc">{{ stPct(s.id) }}%</b><em v-if="s.state === 'run'" class="here">今ここ</em><em v-else-if="s.state === 'fail'" class="here">止まり</em><small v-if="stMin(s)" class="min" :title="'この段にかかった時間 (記録の時刻から。run.log は分まで)'">{{ stMin(s) }}</small>
          </li>
        </ol>
        <ReleaseStageTip v-if="tip && tipStage" :stage="tipStage" :items="rel.items?.[tip.id] ?? []" :pct="prog?.stages[tip.id] ?? null" :anchor="tip.anchor" :pinned="tip.pinned" />
        <span class="legend" aria-hidden="true"><i class="lg done"><Check :size="10" :stroke-width="3" />済み</i><i class="lg run">● 今</i><i class="lg wait"><i class="dot" />まだ</i><i class="lg fail"><X :size="10" :stroke-width="3" />止まり</i><i class="lg skip">無い段</i></span>
      </div>
      <div v-if="rel.stopped" class="why"><b>WHY</b>{{ rel.stopped }}</div>
      <div v-else-if="rel.board?.stuck && !/^なし/.test(rel.board.stuck) && !justDone" class="why soft"><b>詰まり</b>{{ rel.board.stuck }}</div>
      <dl v-if="(justDone || doneMarked) && rel.summary?.length" class="sum">
        <template v-for="(x, i) in rel.summary" :key="i"><dt>{{ x.k }}</dt><dd>{{ x.text }}</dd></template>
        <dd class="hint">段の箱にホバーすると、その段で確かめた物が 1 行ずつ出ます</dd>
      </dl>
      <div v-if="!open && lastLine && !justDone && !(doneMarked && rel.summary?.length)" class="last"><span class="font-mono">{{ lastLine.hm }}</span> {{ lastLine.text }}</div>
      <ol v-if="open" class="lines">
        <li v-for="(l, i) in rel.lines" :key="i" :class="l.mark ? `mk-${l.mark}` : undefined">
          <span class="font-mono">{{ l.hm }}</span>
          <template v-if="l.mark === 'fixed'"> <em class="mk">止まり → {{ l.fix }} 直して通過</em> {{ l.text }}</template>
          <template v-else-if="l.mark === 'stop'"> <em class="mk">止まり</em> {{ l.text }}</template>
          <template v-else> {{ l.text }}</template>
        </li>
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
.up.all small { color: var(--ui-ink-2); font-size: 11px; }
.pc { font: 700 11px var(--ui-mono); }
.min { font: 500 10px var(--ui-mono); opacity: .75; margin-left: 2px; }
.bar { display: inline-block; width: 140px; height: 6px; background: rgba(255, 255, 255, .08); position: relative; overflow: hidden; }
.bar i { position: absolute; inset: 0 auto 0 0; background: var(--ui-accent); box-shadow: 0 0 8px var(--ui-accent); transition: width .6s var(--ui-ease); }
/* 段の箱: 済み = 緑で塗る ✓、今 = 橙で塗って太く「今ここ」、まだ = 点線の薄い箱、止まり = 赤で塗る ✕、無い段 = 消し線 (12-06 オーナー「完了は色変えるとかしないとどの状態かわからん」) */
.stepsrow { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; min-width: 0; }
.steps { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; padding: 0; list-style: none; }
.steps li { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; line-height: 22px; padding: 0 8px; border: 1px dashed rgba(255, 255, 255, .18); color: var(--ui-ink-2); opacity: .7; position: relative; margin-left: 10px; }
.steps li + li::before { content: "→"; position: absolute; left: -12px; font-size: 10px; color: var(--ui-ink-2); opacity: .6; }
.steps li:first-child { margin-left: 0; }
.steps li { cursor: help; }
.steps li:focus-visible, .steps li.tipped { outline: 2px solid var(--ui-ink-hi); outline-offset: 1px; }
.steps li.done { opacity: 1; color: #0c1a10; font-weight: 600; border: 1px solid var(--ui-ok); background: var(--ui-ok); }
.steps li.done + li::before, .steps li.done + li.done::before { color: var(--ui-ok); opacity: 1; }
.steps li.run { opacity: 1; color: #1a1206; font-weight: 700; border: 1px solid var(--ui-warn); background: var(--ui-warn); box-shadow: 0 0 0 2px rgba(255, 179, 71, .25), 0 0 14px rgba(255, 179, 71, .45); animation: here 1.6s ease-in-out infinite; }
.steps li.fail { opacity: 1; color: #1d0808; font-weight: 700; border: 1px solid var(--ui-err); background: var(--ui-err); box-shadow: 0 0 12px rgba(255, 123, 123, .45); }
.steps li.skip { opacity: .35; text-decoration: line-through; border-style: solid; border-color: transparent; }
.here { font-style: normal; font: 600 10px var(--ui-mono); padding: 0 4px; margin-left: 2px; background: rgba(0, 0, 0, .25); color: inherit; line-height: 15px; }
.dot { width: 6px; height: 6px; border: 1px solid currentColor; border-radius: 50%; display: inline-block; }
.legend { display: inline-flex; gap: 8px; font-size: 11px; color: var(--ui-ink-2); }
.lg { font-style: normal; display: inline-flex; align-items: center; gap: 3px; }
.lg.done { color: var(--ui-ok); }
.lg.run { color: var(--ui-warn); }
.lg.fail { color: var(--ui-err); }
.lg.skip { text-decoration: line-through; opacity: .6; }
@keyframes here { 50% { box-shadow: 0 0 0 2px rgba(255, 179, 71, .1), 0 0 4px rgba(255, 179, 71, .2); } }
.why { font-size: 12px; color: var(--ui-err); display: flex; gap: 8px; min-width: 0; }
.why.soft { color: var(--ui-warn); }
.why b { font: 500 11px var(--ui-mono); letter-spacing: .14em; flex: none; }
.last { font-size: 12px; color: var(--ui-ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sum { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 1px 10px; margin: 0; font-size: 12px; }
.sum dt { color: var(--ui-ok); font-size: 11px; white-space: nowrap; }
.sum dd { margin: 0; min-width: 0; overflow-wrap: anywhere; }
.sum .hint { grid-column: 2; color: var(--ui-ink-2); font-size: 11px; }
.lines { margin: 0; padding: 4px 0 0; list-style: none; font-size: 12px; color: var(--ui-ink); max-height: 180px; overflow: auto; border-top: 1px dashed var(--ui-line); }
.lines li { padding: 1px 0; }
/* 記録の行: 止まり (まだ直っていない) は赤、止まり → 直して通過 は薄く (エラーに数えない、オーナー 12-08)。class は Tailwind の fixed と被らない名前 */
.lines li > .font-mono { margin-right: 6px; }
.lines li.mk-stop { color: var(--ui-err); }
.lines li.mk-fixed { color: var(--ui-ink-2); }
.mk { font: normal 600 10px var(--ui-mono); padding: 0 4px; margin-right: 2px; border: 1px solid currentColor; }
.lines li.mk-fixed .mk { color: var(--ui-ok); }
.cnt { font: 600 10px var(--ui-mono); padding: 0 4px; margin-left: 4px; }
.cnt.err { color: #1d0808; background: var(--ui-err); }
.cnt.passed { color: var(--ui-ok); border: 1px solid rgba(124, 242, 154, .5); font-weight: 500; }
.btn.copy { border-color: var(--ui-err); color: var(--ui-err); }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-height: 800px) { .sum dd { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .sum .hint { display: none; } .last { display: none; } .relb { padding-top: 4px; padding-bottom: 5px; } }
@media (max-width: 1400px) { .legend { display: none; } }
@media (prefers-reduced-motion: reduce) { .spin, .steps li.run { animation: none; } .bar i { transition: none; } }
</style>
