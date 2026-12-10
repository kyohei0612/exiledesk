<script setup lang="ts">
/**
 * 上の帯 (44px) と、その下の帯: 出しの最中 (423、黄の縞。進み具合は ReleaseBand、Y-117) と読めなかった物 (state.errors と一覧の読みの失敗、赤)。
 * 一覧の読みが失敗しても前の中身は消さない (6b)。帯の「取り直し」は全部を読み直す。「最後に取った」は見張りの読みも入れる (Y-111)。
 */
import { computed, watchEffect } from "vue";
import { RefreshCw } from "lucide-vue-next";
import Dec from "../Dec.vue";
import ReleaseBand from "./ReleaseBand.vue";
import { app, editing, fmtTime, refreshAll, res, RES_JA, restartServer, server } from "../../stores/app";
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
const reload = () => location.reload();
/** 作り物のモード (?fake か作り物のサーバー)。見間違えないよう画面全体の縁を桃色に、上に太い帯 (ブラック 12-06: 作り物の例を本物と見間違えた) */
const fakeMode = computed(() => isFake || !!app.state?.fake);
watchEffect(() => document.documentElement.classList.toggle("is-fake", fakeMode.value));
const online = computed(() => !!app.state && !app.stateError);
/** 最後に本番を読んだ時刻 = 取り直し (state.fetchedAt) と見張り (live.at) の新しい方 */
const lastAt = computed(() => [app.state?.fetchedAt, live.at].filter(Boolean).map((x) => Date.parse(x!)).sort((a, b) => b - a)[0] ?? null);
const watchTip = computed(() => `見張り: 前にある間 30 秒おき (要望は印だけ 15 秒おき)、裏にある間と 2 分触らない間 (放置) は本番を読まない · 最後に見た ${live.checkedAt ? new Date(live.checkedAt).toLocaleTimeString("ja-JP") : "—"}${live.error ? ` · 失敗: ${live.error}` : ""}`);
</script>

<template>
  <div v-if="app.state?.releasing" class="hazard" aria-hidden="true" />
  <div v-if="fakeMode" class="fakeband" role="status"><b>FAKE</b>作り物 — 本番ではありません。ここの中身 (要望・箱・止め・記録) は全部見本で、本番とは関係ありません</div>
  <header class="hdr frame unf" style="--d: 240">
    <span class="tagline"><Dec text="OPS.CONSOLE // LOCAL" :at="300" /></span>
    <span class="name"><small>ED</small>ExileDesk 管理</span>
    <span class="pill">この PC だけ · 127.0.0.1</span>
    <span v-if="isFake || app.state?.fake" class="pill warn">作り物の中身</span>
    <span v-else-if="app.state?.local" class="pill info">手元の D1</span>
    <span class="flex-1" />
    <span v-if="app.state?.releasing" class="pill warn" role="status">{{ res.release.data.value?.done ? "出し済み・印が残っている (最終チェック長が消す)" : "出しの最中 — 書く手は待ち" }}</span>
    <span v-else class="pill">出し: なし</span>
    <span v-if="usage" class="pill" :class="{ warn: pct(usage.live + usage.web, usage.limit) >= 50 }">
      Workers {{ pct(usage.live + usage.web, usage.limit) }}%
    </span>
    <span class="status" :class="{ off: !online && !loading }"><Dec :text="online ? 'ONLINE' : loading ? 'LINKING' : 'OFFLINE'" :at="1250" /></span>
    <span class="pill watch" :class="{ off: !live.visible || live.idle, err: !!live.error }" :title="watchTip" role="status" data-watch-pill>
      <i :class="{ blink: live.busy }" />{{ !live.on ? "見張り 待ち" : !live.visible ? "見張り 休み (裏)" : live.idle ? "放置中 — 触ると再開" : "見張り中" }}
    </span>
    <span class="meta" :title="watchTip">最後に取った {{ fmtTime(lastAt) }}</span>
    <button class="btn sm" :disabled="loading" @click="refreshAll()">
      <RefreshCw :size="12" :class="{ 'animate-spin': loading }" />取り直し
    </button>
  </header>
  <ReleaseBand />
  <div v-if="server.moved" class="band warn" role="status">
    <b>SERVER</b>管理画面のサーバーが立て直されました — 直している欄を済ませてから読み直してください (合言葉が替わったので、書くのは読み直しの後)
    <button class="btn sm" @click="reload()">今すぐ読み直す</button>
  </div>
  <div v-else-if="server.restarting || server.restartErr || server.stale || app.state?.server?.stale" class="band warn" role="status">
    <b>SERVER</b>
    <span v-if="server.restarting" class="min-w-0 flex-1">管理画面のサーバーを立て直しています — 書きの待ちがあれば済んでから。立ったら読み直します</span>
    <span v-else-if="server.restartErr" class="min-w-0 flex-1">{{ server.restartErr }}</span>
    <span v-else class="min-w-0 flex-1">管理画面のサーバーが古いままです (台本が変わった後も立っている) — 「その道は無い」が出ます。再起動で立て直します{{ editing ? " (直している欄は消えます)" : "" }}</span>
    <button class="btn sm" :disabled="server.restarting" @click="restartServer()"><RefreshCw :size="12" :class="{ 'animate-spin': server.restarting }" />再起動</button>
  </div>
  <div v-if="errors.length" class="band err" role="alert">
    <b>READ ERR</b>
    <span class="min-w-0 flex-1 truncate" :title="errors.join('\n')">読めなかった物: {{ errors.join(" / ") }} — 前に読めた中身はそのまま出しています</span>
    <button class="btn sm btn-danger" :disabled="loading" @click="refreshAll()">取り直し</button>
  </div>
</template>
