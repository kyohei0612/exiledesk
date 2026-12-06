<script setup lang="ts">
/**
 * 全体アナウンスの欄 (Y-118・U-37c、オーナー 12-06「スイッチのとこに全体アナウンス付けて欲しい。基本日本語で言うから英語に勝手に自動変換してもらったらおk」)。
 *   日本語を書く → 「英語を作る」(管理画面のサーバーが手元の claude の CLI に用語集と一緒に渡す) → 英語を見て直せる → 「本番に出す」。
 *   出すと合図のサイトの announce.json が替わり、サイトを開いている人・次に開いた人みんなに 1 回だけ強制ポップで出る。
 *   「下げる」で {} に戻す (もう出ない)。どちらも確かめの窓を通して直に送る (待ち列には置かない)。戻すのは記録のページから。
 */
import { computed, reactive, watch } from "vue";
import { useNow } from "@vueuse/core";
import { Languages, Loader2, Megaphone, RefreshCw, Send, Trash2, Undo2 } from "lucide-vue-next";
import { api } from "../../api/client";
import type { Ann, AnnSetRes } from "../../api/types";
import { canWrite, editing, fmtShort, res } from "../../stores/app";
import { ask, type DiffLine } from "../../stores/confirm";
import { say } from "../../stores/notice";

const st = computed(() => res.ann.data.value);
const cur = computed(() => st.value?.local ?? null);
const jaMax = computed(() => st.value?.jaMax ?? 400);
const enMax = computed(() => st.value?.enMax ?? 1000);

const d = reactive({ ja: "", en: "", enFrom: "" }); // enFrom = 英語を作った時の日本語 (後で日本語を変えたら知らせる)
const enStale = computed(() => !!d.en.trim() && !!d.enFrom && d.enFrom !== d.ja.trim());
const dirty = computed(() => !!d.ja.trim() || !!d.en.trim());
watch(dirty, (x) => { editing.value = x ? "全体アナウンスの書きかけ (まだ本番に出していません)" : editing.value?.startsWith("全体アナウンス") ? null : editing.value; });

const run = reactive({ busy: "" as "" | "tr" | "send" | "off", at: 0, error: "" });
const now = useNow({ interval: 1000 });
const secs = computed(() => (run.busy ? Math.round((now.value.getTime() - run.at) / 1000) : 0));
const start = (b: typeof run.busy) => Object.assign(run, { busy: b, at: Date.now(), error: "" });

async function translate() {
  if (!d.ja.trim() || run.busy) return;
  start("tr");
  try {
    const out = await api.post<{ en: string }>("/api/announce/translate", { ja: d.ja });
    d.en = out.en;
    d.enFrom = d.ja.trim();
  } catch (e) {
    run.error = (e as Error).message;
    say(run.error, "err");
  } finally { run.busy = ""; }
}

const clip = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n)}…` : s).replace(/\n/g, " ⏎ ");
const annLines = (a: Ann | null, sign: "-" | "+"): DiffLine[] => (a ? [{ sign, text: `日本語: ${clip(a.ja)}` }, { sign, text: `英語: ${clip(a.en)}` }] : [{ sign, text: "(出していない)" }]);

async function send() {
  if (!d.ja.trim() || !d.en.trim() || run.busy || !canWrite.value) return;
  const r = await ask({
    title: cur.value ? "全体アナウンスを差し替えて本番に出しますか" : "全体アナウンスを本番に出しますか",
    where: ["合図のサイトの announce.json (server/signal/public/announce.json を commit して置き直す、Y-118)", "サイトを使っている人みんなに、次に押した時から 1 分以内に 1 回だけポップで出ます (日本語の画面は日本語、英語の画面は英語)"],
    diff: [...(cur.value ? annLines(cur.value, "-") : []), { sign: "+", text: `日本語: ${clip(d.ja.trim(), 200)}` }, { sign: "+", text: `英語: ${clip(d.en.trim(), 200)}` }],
    okLabel: "本番に出す",
    note: `${enStale.value ? "※ 英語は日本語を変える前に作った物です。" : ""}置き直しに 10〜30 秒かかります。記録に 1 行残り、記録のタブ (5) から戻せます。`,
  });
  if (!r.ok) return;
  await post("send", { ja: d.ja, en: d.en }, true);
}
async function takeDown() {
  if (!cur.value || run.busy || !canWrite.value) return;
  const r = await ask({ title: "全体アナウンスを下げますか", where: ["合図のサイトの announce.json を {} に (Y-118)", "まだ見ていない人にも出なくなります"], diff: annLines(cur.value, "-"), okLabel: "下げる", danger: true });
  if (!r.ok) return;
  await post("off", { off: true }, false);
}
async function post(kind: "send" | "off", body: object, clear: boolean) {
  start(kind);
  try {
    const out = await api.post<AnnSetRes>("/api/announce", body);
    const w = kind === "send" ? "お知らせを出しました" : "お知らせを下げました";
    say(out.live ? `${w} · サイトで効いたのを読めました` : `${w} · サイトからはまだ読めません (少し待って取り直す)`, out.live ? "ok" : "info", out.logId);
    if (clear) reset();
  } catch (e) {
    run.error = (e as Error).message;
    say(run.error, "err");
  } finally {
    run.busy = "";
    await Promise.all([res.ann.load(), res.log.load()]);
  }
}
function reset() { Object.assign(d, { ja: "", en: "", enFrom: "" }); editing.value = editing.value?.startsWith("全体アナウンス") ? null : editing.value; }
const BUSY_JA = { tr: "英語を作っています (10〜30 秒)", send: "announce.json を置き直しています (本番は 10〜30 秒)", off: "announce.json を下げています (本番は 10〜30 秒)" } as const;
</script>

<template>
  <div class="swcur ann">
    <div class="lab mb-1 flex items-center gap-2"><Megaphone :size="14" />ANNOUNCE 全体アナウンス
      <span class="text-ink-2">· サイトを開いている人・次に開いた人みんなに 1 回だけポップで出ます</span>
      <button class="btn sm ml-auto" :disabled="res.ann.loading.value" @click="res.ann.load()"><RefreshCw :size="12" :class="{ spin: res.ann.loading.value }" />読み直す</button>
    </div>
    <div v-if="st?.liveError" class="band warn mb-2" role="status"><b>LIVE</b>サイトの announce.json が読めません: {{ st.liveError }} — 手元の形を出しています</div>
    <div v-else-if="st?.inSync === false" class="band warn mb-2" role="status"><b>SYNC</b>サイトの今と手元の形が揃っていません (置き直しの途中か、手元で書き換えた)</div>

    <div v-if="cur" class="annnow">
      <div class="lab">NOW 出している <span class="text-ink-2 font-mono">{{ cur.id }}</span><span v-if="cur.at" class="text-ink-2"> · {{ fmtShort(cur.at) }}</span></div>
      <p class="annja">{{ cur.ja }}</p>
      <p class="annen">{{ cur.en }}</p>
      <button class="btn sm" :disabled="!!run.busy || !canWrite" @click="takeDown"><Trash2 :size="12" />下げる…</button>
    </div>
    <p v-else-if="st" class="text-xs text-ink-2 mb-2">今は出していません</p>

    <div class="anngrid">
      <label class="annf">
        <span class="lab">JA 日本語 <span class="text-ink-2">{{ d.ja.length }} / {{ jaMax }}</span></span>
        <textarea v-model="d.ja" class="field" :maxlength="jaMax" rows="4" placeholder="例: 18:00 から 30 分ほどメンテナンスをします。デイリーはその間止まります。" :disabled="run.busy === 'send'" />
      </label>
      <label class="annf">
        <span class="lab">EN 英語 (自動・直せる) <span class="text-ink-2">{{ d.en.length }} / {{ enMax }}</span></span>
        <textarea v-model="d.en" class="field" :class="{ dirty: enStale }" :maxlength="enMax" rows="4" placeholder="「英語を作る」で入ります (手で直せます)" :disabled="!!run.busy" />
        <span v-if="enStale" class="text-xs text-warn">日本語を変えた後です。作り直すか、手で合わせてください</span>
      </label>
    </div>
    <div v-if="run.busy" class="tprog mt-2" role="status"><Loader2 :size="16" class="spin" /><span>{{ BUSY_JA[run.busy] }} — {{ secs }} 秒</span><i class="bar" /></div>
    <div v-if="run.error && !run.busy" class="band err mt-2" role="alert">{{ run.error }}</div>
    <div class="acts mt-2">
      <button class="btn" :disabled="!d.ja.trim() || !!run.busy" @click="translate"><Languages :size="14" />{{ d.en.trim() ? "英語を作り直す" : "英語を作る" }}</button>
      <button class="btn btn-main" :disabled="!d.ja.trim() || !d.en.trim() || !!run.busy || !canWrite" @click="send"><Send :size="14" />{{ cur ? "差し替えて本番に出す…" : "本番に出す…" }}</button>
      <button v-if="dirty" class="btn" :disabled="!!run.busy" @click="reset"><Undo2 :size="14" />書きかけを消す</button>
    </div>
  </div>
</template>

<style scoped>
.ann { margin-top: 16px; }
.annnow { border: 1px solid rgba(92, 242, 224, .5); background: rgba(92, 242, 224, .05); padding: 10px 12px; margin-bottom: 12px; }
.annnow p { margin: 4px 0; font-size: 13px; white-space: pre-wrap; word-break: break-word; }
.annnow .annen { color: var(--ui-ink-2); }
.anngrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.annf { display: flex; flex-direction: column; gap: 4px; }
@media (max-width: 1100px) { .anngrid { grid-template-columns: 1fr; } }
</style>
