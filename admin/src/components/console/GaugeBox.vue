<script setup lang="ts">
/**
 * 右上の計器 02 BOX: 抽選までの輪 (1 周 = 16:10 から次の 16:10 までの 1 日。青緑 = 過ぎた分、黄の弧 = 手が止まる 15:30〜16:10)・
 * 見る待ち (wait) の数と行・ok / no / used の数。止まっている間は黄の弧が光り、輪の字は「止め中 あと m:ss」。
 */
import { computed } from "vue";
import Gauge from "./Gauge.vue";
import CountUp from "../CountUp.vue";
import Tag from "../Tag.vue";
import { fmtShort, jstMin, LOT_FROM, LOT_TO, lotteryHold, res } from "../../stores/app";
import { con, goKind, goList, liveGauge, open, qBox } from "../../stores/console";
import { boot, easeOut } from "../../stores/boot";
import { aimText } from "../../views/labels";

const all = computed(() => res.box.data.value ?? []);
const n = (s: string) => all.value.filter((b) => b.status === s).length;
const isCur = (id: string) => con.mode === "item" && con.cur?.k === "box" && con.cur.id === id;

const R = 40;
const C = 2 * Math.PI * R;
const DAY = 1440;
const HOLD = LOT_TO - LOT_FROM;
/** 16:10 から過ぎた分 (0〜1440) */
const since = computed(() => (jstMin.value - LOT_TO + DAY) % DAY);
const grow = computed(() => (boot.on && boot.t !== Infinity ? easeOut((boot.t - 700) / 550) : 1));
const arc = computed(() => `${C * Math.min(since.value, DAY - HOLD) / DAY * grow.value} ${C}`);
const zone = { strokeDasharray: `${C * HOLD / DAY} ${C}`, strokeDashoffset: `${-C * (1 - HOLD / DAY)}` };
const mmss = (m: number) => { const s = Math.max(0, Math.round(m * 60 * grow.value)); const h = Math.floor(s / 3600); const mm = Math.floor((s % 3600) / 60); return h ? `${h}:${String(mm).padStart(2, "0")}` : `${mm}:${String(s % 60).padStart(2, "0")}`; };
const left = computed(() => (lotteryHold.value ? mmss(LOT_TO - jstMin.value) : mmss((LOT_FROM - jstMin.value + DAY) % DAY)));
</script>

<template>
  <Gauge pos="tr" tag="02 BOX // クラフト箱" :at="620" :d="60" :live="liveGauge === 'box'" :warn="lotteryHold" :rail-n="qBox.length" rail-v="BOX 箱" title="クラフト箱 (2)" @go="goKind('box')">
    <div class="lotring">
      <svg viewBox="0 0 104 104" role="img" :aria-label="lotteryHold ? `抽選の前後で止め中、あと ${left}` : `手が止まるまで ${left}`">
        <circle class="tk" cx="52" cy="52" r="47" />
        <circle class="zone" :class="{ now: lotteryHold }" cx="52" cy="52" :r="R" :style="zone" />
        <circle class="arc" cx="52" cy="52" :r="R" :style="{ strokeDasharray: arc }" />
        <text x="52" y="52" font-size="18" :style="lotteryHold ? 'fill: var(--ui-warn)' : ''">{{ left }}</text>
        <text x="52" y="69" font-size="12" style="fill: var(--ui-ink-2)">{{ lotteryHold ? "止め中" : "止めまで" }}</text>
      </svg>
      <div class="min-w-0">
        <div class="gtop" style="margin: 0">
          <span class="big" :class="{ zero: !qBox.length }"><CountUp :value="qBox.length" :pad="2" /></span>
          <span class="cap">見る待ち</span>
        </div>
        <div class="mt-1 text-xs" :class="lotteryHold ? 'text-warn' : 'text-ink-2'">{{ lotteryHold ? "抽選の前後 — 手は止まる" : "黄の弧 15:30〜16:10" }}</div>
      </div>
    </div>
    <div class="glist">
      <div v-for="b in qBox.slice(0, 8)" :key="b.id" class="gl" :class="{ cur: isCur(b.id) }" @click.stop="open({ k: 'box', id: b.id }, false)">
        <Tag tone="wait" text="wait" />
        <span class="t" :title="`${b.item.baseJa} · ${aimText(b.item.aims)}`">{{ b.item.baseJa }} · {{ b.nick || "名前なし" }}</span>
        <span class="m">{{ fmtShort(b.created) }}</span>
      </div>
      <div v-if="res.box.data.value && !qBox.length" class="gl dim"><span /><span class="t">見る待ちはありません</span><span /></div>
    </div>
    <div class="gfoot">
      <span>ok<b>{{ n("ok") }}</b></span><span>no<b>{{ n("no") }}</b></span><span>used<b>{{ n("used") }}</b></span>
      <button class="more" @click.stop="goList('box')">すべて ›</button>
    </div>
  </Gauge>
</template>
