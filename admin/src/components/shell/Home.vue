<script setup lang="ts">
/**
 * 入口 (オーナー 12-06「開いたらできる管理をまず選択させて…アプリ開いたら記事 クラフト箱 要望・バグ みたいな選択させる」):
 * 大きなカードで 1 つを選ぶ (押すか 1〜6)。カードには待ちの数と新着の数を大きく、中身の頭を数行。数は見張りで動く。
 */
import { computed } from "vue";
import Dec from "../Dec.vue";
import CountUp from "../CountUp.vue";
import Tag from "../Tag.vue";
import LotRing from "./LotRing.vue";
import NextTopic from "../pages/NextTopic.vue";
import { fmtShort, res } from "../../stores/app";
import { goPage, PAGE_EN, PAGE_JA, PAGES, qPost, qReq } from "../../stores/console";
import { counts, swStop } from "../../stores/counts";
import { isFresh } from "../../stores/live";
import { nextEmpty, nextTopic, todayTopic, topicFrom, topicName, topicWhen } from "../../stores/topic";
import { logLabel } from "../console/logfmt";

const fb = computed(() => res.feedback.data.value ?? []);
const hold = computed(() => fb.value.filter((f) => f.hold && !f.reply && !f.done).length);
const done = computed(() => fb.value.filter((f) => f.reply || f.done).length);
const box = computed(() => res.box.data.value ?? []);
const nOk = computed(() => box.value.filter((b) => b.status === "ok").length);
const plans = computed(() => (res.plan.data.value?.rows ?? []).filter((r) => r.editable).slice(0, 3));
const logs = computed(() => (res.log.data.value ?? []).slice(0, 7));
const sw = computed(() => res.sw.data.value);
const names = computed(() => new Map((sw.value?.currencies ?? []).map((c) => [c.id, c.ja])));
const swPages = computed(() => { const s = sw.value?.local; return s ? [...(s.daily ? ["デイリー"] : []), ...s.pages.map((p) => (p === "sim" ? "シミュ" : "エミュ"))] : []; });
</script>

<template>
  <div class="home" data-core>
    <section v-for="(p, i) in PAGES" :key="p" class="card frame" :class="[`c-${p}`, { warn: counts[p].warn }]" :style="{ '--d': 420 + i * 70 }"
      role="button" tabindex="0" :aria-label="`${PAGE_JA[p]} (${i + 1})`" @click="goPage(p)" @keydown.enter.self="goPage(p)">
      <span class="tagline"><Dec :text="`0${i + 1} ${PAGE_EN[p]} // ${PAGE_JA[p]}`" :at="560 + i * 50" /></span>
      <span class="key kbd">{{ i + 1 }}</span>
      <span v-if="counts[p].fresh" class="newb big-new">新着 {{ counts[p].fresh }}</span>
      <div class="ctop">
        <span class="big" :class="{ zero: !counts[p].n, warnc: counts[p].warn }"><CountUp :value="counts[p].n ?? 0" :pad="2" /></span>
        <span class="cap">{{ counts[p].label }}<small>{{ PAGE_JA[p] }}</small></span>
      </div>

      <div v-if="p === 'req'" class="cbody2">
        <div class="cmeta">保留 <b>{{ hold }}</b> · 済み <b>{{ done }}</b></div>
        <div v-for="f in qReq.slice(0, 7)" :key="f.id" class="cl"><Tag :tone="f.kind === 'bug' ? 'bug' : 'info'" :text="f.kind === 'bug' ? 'バグ' : '要望'" /><span class="t"><span v-if="isFresh(`fb:${f.id}`)" class="newtag">新</span>{{ f.title }}</span><span class="m">{{ fmtShort(f.at) }}</span></div>
      </div>
      <div v-else-if="p === 'box'" class="cbody2 cbox">
        <LotRing :size="76" />
        <div class="min-w-0 flex-1">
          <div class="cmeta">ok <b>{{ nOk }}</b> · 済み・落とした <b>{{ box.length - nOk - (counts.box.n ?? 0) }}</b></div>
          <div class="ctopic"><span class="lab">次のお題</span><span v-if="isFresh('topic')" class="newtag">新</span>
            <template v-if="nextTopic"><b>{{ topicName(nextTopic) }}</b><small>{{ topicFrom(nextTopic) }} · {{ topicWhen(nextTopic) }} に出る</small></template>
            <small v-else>{{ nextEmpty }}</small></div>
          <div v-if="todayTopic" class="ctopic"><span class="lab">今日</span><b>{{ topicName(todayTopic) }}</b><small>挑戦 {{ todayTopic.tries }}</small></div>
        </div>
      </div>
      <div v-else-if="p === 'plan'" class="cbody2">
        <NextTopic :t="nextTopic" small />
        <div v-if="res.plan.data.value?.cols === false" class="cmeta text-warn">品質の列は次の出しの後</div>
        <div v-for="r in plans" :key="r.day" class="cl"><span class="m">{{ r.day.slice(5) }}</span><span class="t">{{ r.baseJa || r.base }}</span><Tag v-if="r.pinned" tone="hold" text="手" /><span v-else /></div>
      </div>
      <div v-else-if="p === 'post'" class="cbody2">
        <div class="cmeta">うち直し <b>{{ qPost.filter((x) => x.re_pending).length }}</b></div>
        <div v-for="x in qPost.slice(0, 7)" :key="x.id" class="cl"><Tag :tone="x.re_pending ? 'bug' : 'info'" :text="x.re_pending ? '直し' : '新'" /><span class="t">{{ x.title }}</span><span class="m">{{ x.nick }}</span></div>
      </div>
      <div v-else-if="p === 'log'" class="cbody2">
        <div v-for="l in logs" :key="l.id" class="cl"><span :class="l.state === 'ok' ? 'text-ok' : 'text-err'">{{ l.state === "ok" ? "✓" : "×" }}</span><span class="t">{{ logLabel(l) }}</span><span class="m">{{ fmtShort(l.at) }}</span></div>
      </div>
      <div v-else class="cbody2">
        <div class="cmeta">ページ <b>{{ swStop?.pages ?? "—" }}</b> · カレンシー <b>{{ swStop?.cards ?? "—" }}</b>
          <span v-if="sw?.inSync === false || sw?.liveError" class="text-warn"> · サイトと揃っていない</span></div>
        <div class="flex flex-wrap gap-1">
          <Tag v-for="x in swPages" :key="x" tone="err" :text="`${x} メンテ中`" />
          <Tag v-for="c in sw?.local.cards ?? []" :key="c" tone="hold" :text="names.get(c) ?? c" />
          <span v-if="sw && !swPages.length && !sw.local.cards.length" class="text-xs text-ink-2">全部開いています</span>
        </div>
      </div>
    </section>
  </div>
</template>
