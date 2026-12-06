<script setup lang="ts">
/** 左上の計器 01 REQ: 返事なしの数・列の並び (今の 1 件が光る)・次の 4 件・保留と済みの数 */
import { computed } from "vue";
import Gauge from "./Gauge.vue";
import CountUp from "../CountUp.vue";
import Tag from "../Tag.vue";
import { fmtShort, res } from "../../stores/app";
import { con, goKind, goList, liveGauge, open, qReq } from "../../stores/console";

const all = computed(() => res.feedback.data.value ?? []);
const hold = computed(() => all.value.filter((f) => f.hold && !f.reply && !f.done).length);
const done = computed(() => all.value.filter((f) => f.reply || f.done).length);
const isCur = (id: string) => con.mode === "item" && con.cur?.k === "req" && con.cur.id === id;
const segs = computed(() => [...qReq.value.slice(0, 12).map((f) => (isCur(f.id) ? "c" : "a")), ...Array(Math.min(hold.value, 4)).fill("h")]);
</script>

<template>
  <Gauge pos="tl" tag="01 REQ // 要望" :at="560" :d="0" :live="liveGauge === 'req'" :rail-n="qReq.length" rail-v="REQ 要望" title="要望 (1)" @go="goKind('req')">
    <div class="gtop">
      <span class="big" :class="{ zero: !qReq.length }"><CountUp :value="qReq.length" :pad="2" /></span>
      <span class="cap">返事なし<small>押すと真ん中へ</small></span>
    </div>
    <div class="segs" aria-hidden="true"><i v-for="(s, i) in segs" :key="i" :class="s" /><i v-if="!segs.length" /></div>
    <div class="glist">
      <div v-for="f in qReq.slice(0, 10)" :key="f.id" class="gl" :class="{ cur: isCur(f.id) }" @click.stop="open({ k: 'req', id: f.id }, false)">
        <Tag :tone="f.kind === 'bug' ? 'bug' : 'info'" :text="f.kind === 'bug' ? 'バグ' : '要望'" />
        <span class="t" :title="f.title">{{ f.title }}</span>
        <span class="m">{{ fmtShort(f.at) }}</span>
      </div>
      <div v-if="res.feedback.data.value && !qReq.length" class="gl dim"><span /><span class="t">返事なしはありません</span><span /></div>
    </div>
    <div class="gfoot">
      <span>保留<b>{{ hold }}</b></span><span>済み<b>{{ done }}</b></span>
      <button class="more" @click.stop="goList('req')">すべて ›</button>
    </div>
  </Gauge>
</template>
