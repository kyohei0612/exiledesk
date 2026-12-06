<script setup lang="ts">
/**
 * 上の帯 (44px) と、その下の帯: 出しの最中 (423、黄の縞) と読めなかった物 (state.errors と一覧の読みの失敗、赤)。
 * 一覧の読みが失敗しても前の中身は消さない (6b)。帯の「取り直し」は全部を読み直す。「最後に取った」は見張りの読みも入れる (Y-111)。
 */
import { computed } from "vue";
import { RefreshCw } from "lucide-vue-next";
import Dec from "../Dec.vue";
import { app, fmtTime, refreshAll, res, RES_JA } from "../../stores/app";
import { isFake } from "../../api/client";
import { live } from "../../stores/live";

const loading = computed(() => app.stateLoading || Object.values(res).some((r) => r.loading.value));
const usage = computed(() => app.state?.usage ?? null);
const pct = (n: number, l: number) => Math.round((n / l) * 100);
const errors = computed(() => {
  const out: string[] = [];
  if (app.stateError) out.push(app.stateError);
  for (const e of app.state?.errors ?? []) out.push(e);
  for (const [k, r] of Object.entries(res)) if (r.error.value) out.push(`${RES_JA[k as keyof typeof res]}: ${r.error.value}`);
  return [...new Set(out)];
});
const online = computed(() => !!app.state && !app.stateError);
/** 最後に本番を読んだ時刻 = 取り直し (state.fetchedAt) と見張り (live.at) の新しい方 */
const lastAt = computed(() => [app.state?.fetchedAt, live.at].filter(Boolean).map((x) => Date.parse(x!)).sort((a, b) => b - a)[0] ?? null);
const watchTip = computed(() => `見張り: 前にある間 30 秒おき (要望は 2 分おき)、裏にある間は止める · 最後に見た ${live.checkedAt ? new Date(live.checkedAt).toLocaleTimeString("ja-JP") : "—"}${live.error ? ` · 失敗: ${live.error}` : ""}`);
</script>

<template>
  <div v-if="app.state?.releasing" class="hazard" aria-hidden="true" />
  <header class="hdr frame unf" style="--d: 240">
    <span class="tagline"><Dec text="OPS.CONSOLE // LOCAL" :at="300" /></span>
    <span class="name"><small>ED</small>ExileDesk 管理</span>
    <span class="pill">この PC だけ · 127.0.0.1</span>
    <span v-if="isFake || app.state?.fake" class="pill warn">作り物の中身</span>
    <span v-else-if="app.state?.local" class="pill info">手元の D1</span>
    <span class="flex-1" />
    <span v-if="app.state?.releasing" class="pill warn" role="status">出しの最中 — 書く手は待ち</span>
    <span v-else class="pill">出し: なし</span>
    <span v-if="usage" class="pill" :class="{ warn: pct(usage.live + usage.web, usage.limit) >= 50 }">
      Workers {{ pct(usage.live + usage.web, usage.limit) }}%
    </span>
    <span class="status" :class="{ off: !online && !loading }"><Dec :text="online ? 'ONLINE' : loading ? 'LINKING' : 'OFFLINE'" :at="1250" /></span>
    <span class="pill watch" :class="{ off: !live.visible, err: !!live.error }" :title="watchTip" role="status">
      <i :class="{ blink: live.busy }" />{{ !live.on ? "見張り 待ち" : live.visible ? "見張り中" : "見張り 休み (裏)" }}
    </span>
    <span class="meta" :title="watchTip">最後に取った {{ fmtTime(lastAt) }}</span>
    <button class="btn sm" :disabled="loading" @click="refreshAll()">
      <RefreshCw :size="12" :class="{ 'animate-spin': loading }" />取り直し
    </button>
  </header>
  <div v-if="app.state?.releasing" class="band warn" role="status">
    <b>DEPLOY</b>出しの最中です — 書くボタンは止めています。読むのはそのまま。出しが済むと戻ります (取り直しで確かめる)
  </div>
  <div v-if="errors.length" class="band err" role="alert">
    <b>READ ERR</b>
    <span class="min-w-0 flex-1 truncate" :title="errors.join('\n')">読めなかった物: {{ errors.join(" / ") }} — 前に読めた中身はそのまま出しています</span>
    <button class="btn sm btn-danger" :disabled="loading" @click="refreshAll()">取り直し</button>
  </div>
</template>
