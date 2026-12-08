<script setup lang="ts">
/**
 * 次に出るお題の細かい設定 (オーナー 12-06「次に出るお題の修正をすんねんここでは　クラフト箱でもしお題をかえるならそっちでかえてティアとか細かい設定はここでやる予定」)。
 * 直せる = 狙いの段・聖別 (フラクチャー禁止の印 noFrac、1 つまで)・品質。品と狙いの MOD そのものは替えない (品替えはクラフト箱の「お題を変える」)。
 * 確かめの窓 (前 → 後) を通して POST /api/topic/tune。サーバーが組み直しの台本を知らせを止めて回す (30 秒ほど)。出る 10 分前 (15:50) を過ぎたら押せない。
 */
import { computed, reactive, ref, watch } from "vue";
import { ChevronDown, ChevronUp, Save, ShieldCheck, Undo2 } from "lucide-vue-next";
import type { Aim, Topic } from "../../api/types";
import { editing } from "../../stores/app";
import { ask, type DiffLine } from "../../stores/confirm";
import { useViewKeys } from "../../stores/keys";
import { topicRun, topicSecs, topicTune, tuneLock } from "../../stores/topic";
import { aimName } from "../../views/labels";

const props = defineProps<{ t: Topic }>();
const f = reactive({ aims: [] as Aim[], qTag: "", qVal: "" });
const snap = ref<Topic>(props.t);
function reset() {
  const t = props.t;
  snap.value = t;
  Object.assign(f, { aims: t.aims.map((a) => ({ ...a, noFrac: a.noFrac ? 1 : undefined })), qTag: t.quality?.tag ?? "", qVal: t.quality ? String(t.quality.value) : "" });
}
reset();

const quality = computed(() => (f.qTag.trim() && f.qVal.trim() && Number.isFinite(Number(f.qVal)) ? { tag: f.qTag.trim(), value: Number(f.qVal) } : null));
const aimsKey = (a: Aim[]) => JSON.stringify(a.map((x) => [x.modId, x.tier ?? null, !!x.noFrac]));
const dirty = computed(() => aimsKey(f.aims) !== aimsKey(snap.value.aims) || JSON.stringify(quality.value) !== JSON.stringify(snap.value.quality ?? null));
watch(() => props.t, (t) => { if (t.id !== snap.value.id || !dirty.value) reset(); });
watch(dirty, (d) => { editing.value = d ? "次のお題の細かい設定" : editing.value === "次のお題の細かい設定" ? null : editing.value; });

const lock = tuneLock;
const holyN = computed(() => f.aims.filter((a) => a.noFrac).length);
/** 段の次 (▲ = 強く -1・▼ = 緩く +1)。サーバーが引いた選べる段の中だけ (12-08 14:23 に段が 1 つの MOD を T3 にして台本が止めた)。無ければ 1〜15 */
function stepTo(a: Aim, d: 1 | -1): number | null {
  const cur = a.tier ?? 1, o = a.tiers?.length ? a.tiers : null;
  if (!o) { const t = cur + d; return t >= 1 && t <= 15 ? t : null; }
  return (d > 0 ? o.find((t) => t > cur) : [...o].reverse().find((t) => t < cur)) ?? null;
}
const oneTier = (a: Aim) => a.tiers?.length === 1;
const tierHint = (a: Aim, d: 1 | -1) => (oneTier(a) ? (a.anyEle ? "「いずれかの元素耐性」は段を替えられない" : "この MOD は段が 1 つ (動かせない)") : stepTo(a, d) == null ? (d > 0 ? "これより緩い段はこの品に無い" : "これより強い段はこの品に無い") : d > 0 ? "段を下げる (緩く)" : "段を上げる (強く)");
function tier(i: number, d: 1 | -1) { const a = f.aims[i]; const t = stepTo(a, d); if (t != null) a.tier = t; }
function holy(i: number) { const on = !f.aims[i].noFrac; f.aims.forEach((a, j) => { a.noFrac = on && j === i ? 1 : undefined; }); }
const aimLine = (a: Aim) => `${aimName(a)}${a.noFrac ? " [聖別]" : ""}`;
const qText = (q: { tag: string; value: number } | null | undefined) => (q ? `${q.tag} ${q.value}%` : "(無し)");

async function save() {
  if (!dirty.value || lock.value || topicRun.busy) return;
  const t = snap.value;
  const diff: DiffLine[] = [];
  t.aims.forEach((a, i) => { const b = f.aims[i]; if (aimLine(a) !== aimLine(b)) diff.push({ sign: "-", text: `狙い: ${aimLine(a)}` }, { sign: "+", text: `狙い: ${aimLine(b)}` }); });
  if (JSON.stringify(quality.value) !== JSON.stringify(t.quality ?? null)) diff.push({ sign: "-", text: `品質: ${qText(t.quality)}` }, { sign: "+", text: `品質: ${qText(quality.value)}` });
  const ok = await ask({
    title: `${t.day} 16:00 に出るお題 (${t.baseJa || t.base}) の設定を直しますか`,
    where: [`本番の D1 の次のお題 ${t.id} を、直した狙いと品質で組み直します (30 秒ほど)`, t.boxId ? `出元の投稿 ${t.boxId} の狙い・品質も同じに直します (投稿者はそのまま)` : "出元の週の予定の行も同じに直し、手で直した印を付けます", "Discord の #日報 には流しません"],
    diff, okLabel: "直す",
    note: "記録に 1 行残り、記録のタブ (5) から戻せます。",
  });
  if (!ok.ok) return;
  if (await topicTune({ topicId: t.id, aims: f.aims.map((a) => ({ modId: a.modId, ...(a.tier ? { tier: a.tier } : {}), ...(a.noFrac ? { noFrac: 1 } : {}) })), quality: quality.value })) { editing.value = null; reset(); }
}
function undo() { reset(); editing.value = null; }
useViewKeys({ submit: () => void save() }, [["Ctrl+Enter", "直す"]]);
</script>

<template>
  <h2 style="--i: 1">細かい設定 <span class="text-ink-2">· 品を替えるのはクラフト箱の「お題を変える」</span></h2>
  <div v-if="lock" class="lot on" style="--i: 2">{{ lock }}</div>
  <div v-if="topicRun.busy" class="band warn mb-3" role="status"><b>RUN</b>組み直しています… {{ topicSecs }} 秒 (30 秒ほど)</div>
  <div v-else-if="topicRun.error" class="band err mb-3" role="alert">{{ topicRun.error }}</div>

  <div class="lab mb-1" style="--i: 3">AIMS 狙い <span class="text-ink-2">· 段は小さいほど強い · 聖別 (フラクチャーできない) は 1 つまで {{ holyN }}/1</span></div>
  <div class="paims" style="--i: 3">
    <div v-for="(a, i) in f.aims" :key="a.modId" class="paim">
      <span class="t" :class="{ dirty: aimLine(a) !== aimLine(snap.aims[i]) }" :title="a.en || a.modId">{{ a.ja || a.en || a.modId }}</span>
      <span class="tier" :class="{ 'text-ink-2': oneTier(a) }" :title="a.tiers?.length ? `この品で選べる段: ${a.tiers.map((t) => `T${t}`).join(' ')}` : undefined">T{{ a.tier ?? "—" }}</span>
      <button class="btn sm" :title="tierHint(a, -1)" :disabled="!!lock || stepTo(a, -1) == null" @click="tier(i, -1)"><ChevronUp :size="12" /></button>
      <button class="btn sm" :title="tierHint(a, 1)" :disabled="!!lock || stepTo(a, 1) == null" @click="tier(i, 1)"><ChevronDown :size="12" /></button>
      <button class="chip" :class="{ on: !!a.noFrac }" :disabled="!!lock" @click="holy(i)"><ShieldCheck :size="12" class="inline" /> 聖別</button>
    </div>
  </div>
  <div class="pform" style="--i: 4">
    <label><span class="lab">QUALITY 品質の種類 (tag)</span><input v-model="f.qTag" class="field sm" placeholder="空なら品質なし" :disabled="!!lock" /></label>
    <label class="w-28"><span class="lab">値 (40 まで)</span><input v-model="f.qVal" class="field sm" inputmode="numeric" :disabled="!!lock" /></label>
  </div>
  <div class="acts mt-auto pt-3" style="--i: 5">
    <button class="btn btn-main" :disabled="!dirty || !!lock" @click="save"><Save :size="14" />{{ topicRun.busy ? "組み直しています…" : "直す…" }} <span class="kbd">Ctrl+Enter</span></button>
    <button class="btn" :disabled="!dirty || topicRun.busy" @click="undo"><Undo2 :size="14" />直しをやめる</button>
    <span class="hint">直せるのは出る 10 分前 (15:50) まで</span>
  </div>
</template>
