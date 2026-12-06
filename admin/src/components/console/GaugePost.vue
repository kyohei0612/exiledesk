<script setup lang="ts">
/** 左下の計器 03 POST: 見る待ち (新しい記事と、出した後の直し) の数と行・出た / 隠した の数 */
import { computed } from "vue";
import Gauge from "./Gauge.vue";
import CountUp from "../CountUp.vue";
import Tag from "../Tag.vue";
import { res } from "../../stores/app";
import { con, goKind, goList, liveGauge, open, qPost } from "../../stores/console";

const all = computed(() => res.posts.data.value ?? []);
const n = (s: string) => all.value.filter((p) => p.status === s).length;
const re = computed(() => qPost.value.filter((p) => p.re_pending).length);
const isCur = (id: string) => con.mode === "item" && con.cur?.k === "post" && con.cur.id === id;
</script>

<template>
  <Gauge pos="bl" tag="03 POST // 人の記事" :at="680" :d="120" :live="liveGauge === 'post'" :rail-n="qPost.length" rail-v="POST 記事" title="人の記事 (3)" @go="goKind('post')">
    <div class="gtop">
      <span class="big" :class="{ zero: !qPost.length }"><CountUp :value="qPost.length" :pad="2" /></span>
      <span class="cap">見る待ち<small v-if="re">うち直し {{ re }}</small></span>
    </div>
    <div class="glist">
      <div v-for="p in qPost.slice(0, 10)" :key="p.id" class="gl" :class="{ cur: isCur(p.id) }" @click.stop="open({ k: 'post', id: p.id }, false)">
        <Tag :tone="p.re_pending ? 'bug' : 'info'" :text="p.re_pending ? '直し' : '新'" />
        <span class="t" :title="p.title">{{ p.title }}</span>
        <span class="m">{{ p.nick }}</span>
      </div>
      <div v-if="res.posts.data.value && !qPost.length" class="gl dim"><span /><span class="t">見る待ちはありません</span><span /></div>
    </div>
    <div class="gfoot">
      <span>出た<b>{{ n("published") }}</b></span><span>隠した<b>{{ n("hidden") }}</b></span>
      <button class="more" @click.stop="goList('post')">すべて ›</button>
    </div>
  </Gauge>
</template>
