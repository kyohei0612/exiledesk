<script setup lang="ts">
/** 右下の計器 04 LOG: 書いた事の新しい行 (入るだけ) (止まった行は赤)・Workers の回数・デイリーの比べ・D1 のダッシュボード */
import { computed } from "vue";
import Gauge from "./Gauge.vue";
import Tag from "../Tag.vue";
import { app, fmtShort, res } from "../../stores/app";
import { goDaily, goKind, goLog, liveGauge } from "../../stores/console";
import { logLabel, quietReply } from "./logfmt";

const rows = computed(() => (res.log.data.value ?? []).slice(0, 8));
const stopped = computed(() => (res.log.data.value ?? []).filter((l) => l.state !== "ok").length);
const daily = computed(() => res.daily.data.value?.[0] ?? null);
const usage = computed(() => app.state?.usage ?? null);
const pct = computed(() => (usage.value ? Math.round(((usage.value.live + usage.value.web) / usage.value.limit) * 100) : 0));
</script>

<template>
  <Gauge pos="br" tag="04 LOG // 記録と回数" :at="740" :d="180" :live="liveGauge === 'log'" :warn="stopped > 0" :rail-n="stopped || undefined" rail-v="LOG 記録" title="記録 (4)" @go="goKind('log')">
    <div class="ghead">LOG 書いた事<span v-if="stopped" class="text-err"> · 止まった {{ stopped }}</span></div>
    <div class="glist">
      <div v-for="l in rows" :key="l.id" class="logl" @click.stop="goLog(l.id)">
        <span class="m">{{ fmtShort(l.at) }}</span>
        <span :class="l.state === 'ok' ? 'text-ok' : 'text-err'">{{ l.state === "ok" ? "✓" : "×" }}</span>
        <span class="t" :title="logLabel(l)">{{ logLabel(l) }}</span>
        <Tag v-if="l.state !== 'ok'" tone="err" :text="l.state === 'fail' ? '止まった' : '途中'" />
        <Tag v-else-if="quietReply(l)" tone="hold" text="静か" />
        <span v-else />
      </div>
      <div v-if="res.log.data.value && !rows.length" class="logl"><span /><span /><span class="t text-ink-2">まだありません</span><span /></div>
    </div>
    <div class="kvg">
      <b>WORKERS</b>
      <span v-if="usage" class="v" :class="{ 'text-warn': pct >= 50 }">{{ pct }}% · live {{ usage.live.toLocaleString() }}</span>
      <span v-else class="v text-ink-2">回数 — まだ</span>
      <span />
      <b>DAILY</b>
      <span class="v" :title="daily?.what || daily?.name">{{ daily ? daily.what || daily.name : "控えなし" }}</span>
      <button class="btn sm" :disabled="!daily" @click.stop="goDaily(daily?.name)">比べる</button>
      <b>D1</b>
      <span class="v text-ink-2">ダッシュボード</span>
      <a :href="app.state?.links.d1Dashboard ?? 'https://dash.cloudflare.com/'" target="_blank" rel="noopener noreferrer" @click.stop>開く ↗</a>
    </div>
  </Gauge>
</template>
