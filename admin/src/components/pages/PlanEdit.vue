<script setup lang="ts">
/**
 * お題の予定の 1 日を直す欄 (D-80g): 品 (base の文字と ilvl)・狙い (段を上下・外す・聖別の印 1 つまで。新しく足すのは今は無し)・品質 (tag と value)。
 * 確かめの窓 (前 → 後) を通して POST /api/plan/:day (待ちの列には置けない)。サーバーが 9:00 の組みと同じ検査を通し、段を上げた狙いを書く。
 * 409 の文 (「通らない: <訳>」など) はそのまま出す。15:50〜16:10 とお題になった日は押せない。戻すのは記録のタブから。
 */
import { computed, reactive, ref, watch } from "vue";
import { ChevronDown, ChevronUp, Save, ShieldCheck, Undo2, X } from "lucide-vue-next";
import Tag from "../Tag.vue";
import { api } from "../../api/client";
import type { PlanAim, PlanRow, Quality } from "../../api/types";
import { canWrite, editing, lotteryHold, res } from "../../stores/app";
import { ask, type DiffLine } from "../../stores/confirm";
import { useViewKeys } from "../../stores/keys";
import { say } from "../../stores/notice";
import { aimName } from "../../views/labels";

const props = defineProps<{ row: PlanRow; cols: boolean | null; checker: boolean }>();
const f = reactive({ base: "", ilvl: 0, aims: [] as PlanAim[], qTag: "", qVal: "" });
/** 直し始めた時の行 (読み直しで行が替わっても、直しの途中かはこの行と比べる) */
const snap = ref<PlanRow>(props.row);
function reset() {
  const r = props.row;
  snap.value = r;
  Object.assign(f, { base: r.base, ilvl: r.ilvl ?? 0, aims: (r.aims ?? []).map((a) => ({ ...a, noFrac: a.noFrac ? 1 : undefined })), qTag: r.quality?.tag ?? "", qVal: r.quality ? String(r.quality.value) : "" });
}
reset();

const quality = computed<Quality | null>(() => (f.qTag.trim() && f.qVal.trim() && Number.isFinite(Number(f.qVal)) ? { tag: f.qTag.trim(), value: Number(f.qVal) } : null));
const aimsKey = (a: PlanAim[] | null) => JSON.stringify((a ?? []).map((x) => [x.modId, x.tier ?? null, !!x.noFrac]));
const dirty = computed(() => { const r = snap.value; return f.base !== r.base || f.ilvl !== (r.ilvl ?? 0) || aimsKey(f.aims) !== aimsKey(r.aims) || JSON.stringify(quality.value) !== JSON.stringify(r.quality ?? null); });
// 読み直しで行が替わっても、直している途中の欄は替えない
watch(() => props.row, () => { if (!dirty.value) reset(); });
watch(dirty, (d) => { editing.value = d ? `お題の予定 ${props.row.day} の直し` : editing.value?.startsWith("お題の予定") ? null : editing.value; });

const lock = computed(() => {
  if (!props.row.editable) return props.row.topic ? "この日はもうお題になっています (変えるのはクラフト箱の「お題を変える」)" : "この日はもう直せません";
  if (props.cols === false) return "品質・手で直した印の列は次の出し (migration 0026) の後に使えます";
  if (!props.checker) return "書く前の検査 (planCheck) がまだありません";
  if (!canWrite.value) return "出しの最中です — 書く手は出しの後に";
  if (lotteryHold.value) return "15:50〜16:10 は切り替えの前後なので止めています";
  return "";
});
const busy = ref(false);
const err = ref("");
const holyN = computed(() => f.aims.filter((a) => a.noFrac).length);

function tier(i: number, d: 1 | -1) { const a = f.aims[i]; const t = (a.tier ?? 1) + d; if (t >= 1 && t <= 15) a.tier = t; }
function drop(i: number) { if (f.aims.length > 1) f.aims.splice(i, 1); }
function holy(i: number) { const on = !f.aims[i].noFrac; f.aims.forEach((a, j) => { a.noFrac = on && j === i ? 1 : undefined; }); }

const aimLine = (a: PlanAim) => `${aimName(a)}${a.noFrac ? " [聖別]" : ""}`;
async function save() {
  if (!dirty.value || lock.value || busy.value) return;
  if (!f.base.trim() || !Number.isInteger(f.ilvl) || f.ilvl < 1) { err.value = "品の名前と ilvl (1 以上の整数) が要ります"; return; }
  const r = props.row;
  const diff: DiffLine[] = [];
  if (f.base !== r.base || f.ilvl !== (r.ilvl ?? 0)) diff.push({ sign: "-", text: `品: ${r.base} · ilvl ${r.ilvl ?? "—"}` }, { sign: "+", text: `品: ${f.base.trim()} · ilvl ${f.ilvl}` });
  if (aimsKey(f.aims) !== aimsKey(r.aims)) { (r.aims ?? []).forEach((a) => diff.push({ sign: "-", text: `狙い: ${aimLine(a)}` })); f.aims.forEach((a) => diff.push({ sign: "+", text: `狙い: ${aimLine(a)}` })); }
  if (JSON.stringify(quality.value) !== JSON.stringify(r.quality ?? null)) diff.push({ sign: "-", text: `品質: ${r.quality ? `${r.quality.tag} ${r.quality.value}` : "(無し)"}` }, { sign: "+", text: `品質: ${quality.value ? `${quality.value.tag} ${quality.value.value}` : "(無し)"}` });
  diff.push({ sign: "+", text: "手で直した印: 付ける (9:00 の組みで上書きしない)" });
  const ok = await ask({
    title: `お題の予定 ${r.day} を直しますか`,
    where: [`本番の D1 daily_plan の ${r.day} の行 (D-80g)`, "書く前に 9:00 の組みと同じ検査を通し、通った狙い (段を上げた物) を書きます"],
    diff, okLabel: "直す",
    note: "記録に 1 行残り、記録のタブ (5) から戻せます。",
  });
  if (!ok.ok) return;
  busy.value = true; err.value = "";
  try {
    const out = await api.post<{ ok: boolean; logId: string }>(`/api/plan/${r.day}`, { base: f.base.trim(), ilvl: f.ilvl, aims: f.aims.map(({ noFrac, ...a }) => ({ ...a, ...(noFrac ? { noFrac: 1 } : {}) })), quality: quality.value });
    say(`お題の予定 ${r.day} を直しました`, "ok", out.logId);
    editing.value = null;
    await Promise.all([res.plan.load(), res.log.load()]);
    reset();
  } catch (e) { err.value = (e as Error).message; say(err.value, "err"); }
  finally { busy.value = false; }
}
function undo() { reset(); editing.value = null; err.value = ""; }

useViewKeys({ submit: () => void save() }, [["Ctrl+Enter", "直す"]]);
</script>

<template>
  <h2 style="--i: 1">{{ row.day }} の予定 <span class="text-ink-2">· {{ row.baseJa || row.base }}</span></h2>
  <div class="sub" style="--i: 2">
    <Tag v-if="row.topic" tone="used" text="お題になった" /><Tag v-else-if="row.editable" tone="ok" text="直せる" />
    <Tag v-if="row.pinned" tone="hold" text="手で直した" />
    <span>週 {{ row.week }}</span><span>· 枠 {{ row.slot }}</span><span v-if="row.itemClass">· {{ row.itemClass }}</span>
  </div>
  <div v-if="lock" class="lot on" style="--i: 3">{{ lock }}</div>
  <div v-if="err" class="band err mb-3" role="alert">{{ err }}</div>

  <div class="pform" style="--i: 4">
    <label><span class="lab">BASE 品 (英語の名前)</span><input v-model="f.base" class="field sm" :class="{ dirty: f.base !== row.base }" :disabled="!!lock" /></label>
    <label class="w-28"><span class="lab">ILVL</span><input v-model.number="f.ilvl" type="number" min="1" max="100" class="field sm" :class="{ dirty: f.ilvl !== (row.ilvl ?? 0) }" :disabled="!!lock" /></label>
  </div>
  <div class="lab mb-1" style="--i: 5">AIMS 狙い <span class="text-ink-2">· 段は小さいほど強い · 聖別 (フラクチャーできない) は 1 つまで {{ holyN }}/1</span></div>
  <div class="paims" style="--i: 5">
    <div v-for="(a, i) in f.aims" :key="a.modId + i" class="paim">
      <span class="t" :title="a.en || a.modId">{{ a.ja || a.en || a.modId }}</span>
      <span class="tier">T{{ a.tier ?? "—" }}</span>
      <button class="btn sm" title="段を上げる (強く)" :disabled="!!lock || (a.tier ?? 1) <= 1" @click="tier(i, -1)"><ChevronUp :size="12" /></button>
      <button class="btn sm" title="段を下げる (緩く)" :disabled="!!lock" @click="tier(i, 1)"><ChevronDown :size="12" /></button>
      <button class="chip" :class="{ on: !!a.noFrac }" :disabled="!!lock" @click="holy(i)"><ShieldCheck :size="12" class="inline" /> 聖別</button>
      <button class="btn sm btn-danger" title="外す (1 つは残す)" :disabled="!!lock || f.aims.length <= 1" @click="drop(i)"><X :size="12" /></button>
    </div>
    <p v-if="!f.aims.length" class="text-xs text-ink-2">狙いがありません</p>
  </div>
  <div class="pform" style="--i: 6">
    <label><span class="lab">QUALITY 品質の種類 (tag)</span><input v-model="f.qTag" class="field sm" placeholder="空なら品質なし" :disabled="!!lock" /></label>
    <label class="w-28"><span class="lab">値</span><input v-model="f.qVal" class="field sm" inputmode="numeric" :disabled="!!lock" /></label>
  </div>
  <div class="acts mt-auto pt-3" style="--i: 7">
    <button class="btn btn-main" :disabled="!dirty || !!lock || busy" @click="save"><Save :size="14" />{{ busy ? "検査して書いています…" : "直す…" }} <span class="kbd">Ctrl+Enter</span></button>
    <button class="btn" :disabled="!dirty || busy" @click="undo"><Undo2 :size="14" />直しをやめる</button>
    <span class="hint">直した日は「手で直した」印が付き、9:00 の組みで上書きしません</span>
  </div>
</template>
