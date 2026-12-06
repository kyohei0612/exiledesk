<script setup lang="ts">
/**
 * スイッチ・アナウンスのページ (Y-116・U-37b、下に全体アナウンス Y-118・U-37c = AnnounceBox.vue): ページ (デイリー・シミュ・エミュ) とカレンシー 1 つずつを止める・開ける。
 *   置き場は合図のサイトの maint.txt。押すと管理画面のサーバーが書いて置き直す (本番は 10〜30 秒)。待ち列には置けないので
 *   確かめの窓 (前 → 後) を通して直に送り、進みを出してボタンを止める。400 / 409 / 423 は文をそのまま出す。戻すのは記録のページから。
 *   手元で直した形 (draft) は「本番に出す」まで送らない。上に「サイトの今」(live)、手元と揃っていない・読めない時は黄色の帯。
 */
import { computed, reactive, ref, watch } from "vue";
import { useNow } from "@vueuse/core";
import { Loader2, Power, RefreshCw, Search, Send, Undo2, X } from "lucide-vue-next";
import { api } from "../../api/client";
import type { SwitchSetRes, SwPage, SwState } from "../../api/types";
import { canWrite, editing, res } from "../../stores/app";
import { ask, type DiffLine } from "../../stores/confirm";
import { useViewKeys } from "../../stores/keys";
import { say } from "../../stores/notice";
import AnnounceBox from "./AnnounceBox.vue";

const sw = computed(() => res.sw.data.value);
const names = computed(() => new Map((sw.value?.currencies ?? []).map((c) => [c.id, c.ja])));
const nameOf = (id: string) => names.value.get(id) ?? id;
const PAGE_JA: Record<SwPage, string> = { sim: "シミュ", emu: "エミュ" };

const draft = reactive<SwState>({ daily: false, pages: [], cards: [], until: null });
const copy = (s: SwState) => { draft.daily = s.daily; draft.pages = [...s.pages]; draft.cards = [...s.cards]; draft.until = s.until ?? null; };
const local = computed(() => sw.value?.local ?? null);
const key = (s: SwState) => JSON.stringify([s.daily, [...s.pages].sort(), [...s.cards].sort(), s.until || null]);
/** 再開の時刻 (input type=time は "" か "HH:MM") */
const untilText = computed({ get: () => draft.until ?? "", set: (v: string) => { draft.until = v ? v : null; } });
const untilWord = (u: string | null) => (u ? `再開は ${u} 頃の予定です` : "少しお待ちください");
const dirty = computed(() => !!local.value && key(local.value) !== key(draft));
// 最初の 1 回 (前が無い) と、下書きが前の手元のままの時だけ写す (直しの途中は替えない)
watch(local, (s, prev) => { if (s && (!prev || key(prev) === key(draft))) copy(s); }, { immediate: true });
watch(dirty, (d) => { editing.value = d ? "スイッチの変えた所 (まだ本番に出していません)" : editing.value?.startsWith("スイッチ") ? null : editing.value; });

const toggles = computed(() => [
  { id: "daily", label: "デイリー", sub: "クラフトチャレンジ", stop: draft.daily },
  { id: "sim", label: "シミュ", sub: "シミュレーターの木", stop: draft.pages.includes("sim") },
  { id: "emu", label: "エミュ", sub: "エミュの画面・スパムシミュ", stop: draft.pages.includes("emu") },
]);
function flip(id: string) {
  if (id === "daily") { draft.daily = !draft.daily; return; }
  const p = id as SwPage;
  draft.pages = draft.pages.includes(p) ? draft.pages.filter((x) => x !== p) : [...draft.pages, p];
}

/* ---- カレンシー ---- */
const q = ref("");
const hits = computed(() => {
  const s = q.value.trim().toLowerCase();
  if (!s) return [];
  return (sw.value?.currencies ?? []).filter((c) => !draft.cards.includes(c.id) && (c.ja.toLowerCase().includes(s) || c.id.includes(s))).slice(0, 24);
});
function addCard(id: string) { if (!draft.cards.includes(id)) draft.cards = [...draft.cards, id]; q.value = ""; }
const dropCard = (id: string) => { draft.cards = draft.cards.filter((x) => x !== id); };

/* ---- 変えた所 ---- */
const changes = computed<DiffLine[]>(() => {
  const a = local.value;
  if (!a) return [];
  const out: DiffLine[] = [];
  const line = (stop: boolean, what: string): DiffLine => ({ sign: stop ? "+" : "-", text: `${stop ? "止める" : "開ける"}: ${what}` });
  if (a.daily !== draft.daily) out.push(line(draft.daily, "デイリー"));
  for (const p of ["sim", "emu"] as const) if (a.pages.includes(p) !== draft.pages.includes(p)) out.push(line(draft.pages.includes(p), PAGE_JA[p]));
  for (const c of draft.cards) if (!a.cards.includes(c)) out.push(line(true, `${nameOf(c)} (${c})`));
  for (const c of a.cards) if (!draft.cards.includes(c)) out.push(line(false, `${nameOf(c)} (${c})`));
  if ((a.until ?? null) !== (draft.until ?? null)) out.push({ sign: draft.until ? "+" : "-", text: `再開の時刻: ${a.until ?? "なし"} → ${draft.until ?? "なし"} (画面の文「${untilWord(draft.until)}」)` });
  return out;
});
const summary = (s: SwState) => [s.daily ? "デイリー 止め" : "デイリー 開", ...(["sim", "emu"] as const).map((p) => `${PAGE_JA[p]} ${s.pages.includes(p) ? "止め" : "開"}`), `札 ${s.cards.length}`, `再開 ${s.until ?? "—"}`].join(" · ");

const run = reactive({ busy: false, at: 0, error: "" });
const now = useNow({ interval: 1000 });
const secs = computed(() => (run.busy ? Math.round((now.value.getTime() - run.at) / 1000) : 0));

async function send() {
  if (!dirty.value || run.busy || !canWrite.value || !local.value) return;
  const r = await ask({
    title: "止めるスイッチを本番に出しますか",
    where: ["合図のサイトの maint.txt (server/signal/public/maint.txt を commit して置き直す、Y-116)", "使っている人には、次に押した時から 1 分以内に効きます"],
    diff: changes.value,
    okLabel: "本番に出す",
    note: "置き直しに 10〜30 秒かかります。記録に 1 行残り、記録のタブ (5) から戻せます。",
  });
  if (!r.ok) return;
  Object.assign(run, { busy: true, at: Date.now(), error: "" });
  try {
    const out = await api.post<SwitchSetRes>("/api/switch", { daily: draft.daily, pages: draft.pages, cards: draft.cards, until: draft.until });
    say(out.live ? "スイッチを出しました · サイトで効いたのを読めました" : "スイッチを置きました · サイトからはまだ読めません (少し待って取り直す)", out.live ? "ok" : "info", out.logId);
    editing.value = null;
  } catch (e) {
    run.error = (e as Error).message;
    say(run.error, "err");
  } finally {
    run.busy = false;
    await Promise.all([res.sw.load(), res.log.load()]);
    if (local.value && !run.error) copy(local.value);
  }
}
function reset() { if (local.value) copy(local.value); editing.value = null; }

useViewKeys({ submit: () => void send() }, [["Ctrl+Enter", "本番に出す"]]);
</script>

<template>
  <div class="pgcol swp">
    <div class="swlive">
      <span class="lab">LIVE サイトの今</span>
      <span v-if="sw?.live">{{ summary(sw.live) }}</span>
      <span v-else-if="sw?.liveError" class="text-warn">読めません</span>
      <span v-else class="text-ink-2">—</span>
      <span class="ml-auto text-xs text-ink-2">使っている人には、次に押した時から 1 分以内に効きます</span>
      <button class="btn sm" :disabled="res.sw.loading.value" @click="res.sw.load()"><RefreshCw :size="12" :class="{ spin: res.sw.loading.value }" />読み直す</button>
    </div>
    <div v-if="sw?.liveError" class="band warn mb-3" role="status"><b>LIVE</b>サイトの maint.txt が読めません: {{ sw.liveError }} — 手元の形を出しています</div>
    <div v-else-if="sw?.inSync === false" class="band warn mb-3" role="status"><b>SYNC</b>サイトの今と手元の形が揃っていません (置き直しの途中か、手元で書き換えた) — 出すと手元の形がサイトに置かれます</div>
    <div v-if="!sw" class="flex flex-col gap-3"><div class="skel h-24 w-full" /><div class="skel h-40 w-full" /></div>
    <template v-else>
      <div class="swgrid">
        <button v-for="t in toggles" :key="t.id" class="swt" :class="{ stop: t.stop }" role="switch" :aria-checked="!t.stop" :disabled="run.busy" @click="flip(t.id)">
          <Power :size="22" />
          <span class="nm">{{ t.label }}<small>{{ t.sub }}</small></span>
          <span class="st">{{ t.stop ? "メンテ中" : "開いている" }}</span>
          <i class="knob" aria-hidden="true"><b /></i>
        </button>
      </div>

      <div class="swcur">
        <div class="lab mb-1">UNTIL 再開の時刻 <span class="text-ink-2">· 日本時間の目安。空なら書かない</span></div>
        <div class="flex items-center gap-2 flex-wrap">
          <input v-model="untilText" type="time" step="600" class="field sm" style="width: 8.5rem" aria-label="再開の時刻" :disabled="run.busy" />
          <button v-for="t in ['18:00', '21:00']" :key="t" class="chip" :disabled="run.busy" @click="untilText = t">{{ t }}</button>
          <button class="chip" :disabled="run.busy || !draft.until" @click="untilText = ''">空にする</button>
          <span class="text-xs text-ink-2">メンテの画面の文: 「{{ untilWord(draft.until) }}」</span>
        </div>
      </div>

      <div class="swcur">
        <div class="lab mb-1">CURRENCY カレンシーを止める <span class="text-ink-2">· 止めた物は画面で灰色になり押せません</span></div>
        <label class="swq"><Search :size="14" /><input v-model="q" class="field sm" placeholder="日本語の名前で探す (例: 削減)" :disabled="run.busy" @keydown.enter="hits[0] && addCard(hits[0].id)" /></label>
        <div v-if="hits.length" class="swhits">
          <button v-for="c in hits" :key="c.id" class="chip" @click="addCard(c.id)">+ {{ c.ja }} <small class="font-mono">{{ c.id }}</small></button>
        </div>
        <p v-else-if="q.trim()" class="text-xs text-ink-2">合う物がありません</p>
        <div class="swcards">
          <span v-for="c in draft.cards" :key="c" class="swcard" :class="{ add: !local?.cards.includes(c) }">
            {{ nameOf(c) }}<small class="font-mono">{{ c }}</small>
            <button :aria-label="`${nameOf(c)} を開ける`" :disabled="run.busy" @click="dropCard(c)"><X :size="12" /></button>
          </span>
          <span v-if="!draft.cards.length" class="text-xs text-ink-2">止めているカレンシーはありません</span>
        </div>
      </div>

      <div v-if="run.busy" class="tprog mt-3" role="status"><Loader2 :size="16" class="spin" /><span>maint.txt を置き直しています — {{ secs }} 秒 (本番は 10〜30 秒)</span><i class="bar" /></div>
      <div v-if="run.error && !run.busy" class="band err mt-3" role="alert">出せませんでした: {{ run.error }}</div>
      <div v-if="dirty" class="swdiff mt-3">
        <div class="lab">CHANGES 変えた所 (まだ本番に出していません)</div>
        <div v-for="(c, i) in changes" :key="i" :class="c.sign === '+' ? 'text-err' : 'text-ok'">{{ c.sign === "+" ? "■" : "□" }} {{ c.text }}</div>
        <div class="acts mt-2">
          <button class="btn btn-main" :disabled="run.busy || !canWrite" @click="send"><Send :size="14" />本番に出す… <span class="kbd">Ctrl+Enter</span></button>
          <button class="btn" :disabled="run.busy" @click="reset"><Undo2 :size="14" />やめる (手元の形へ)</button>
        </div>
      </div>
    </template>
    <AnnounceBox />
  </div>
</template>
