<script setup lang="ts">
/**
 * クラフト箱のページの上の帯: 抽選までの輪・次のお題 (9:00 に置かれ 16:00 に出る)・今日のお題 (出ている物)・「お題を変える」。
 * オーナー 12-06「肝心のこのお題に変更ボタンと今の予定してるクラフトお題を表示した方が良い」
 */
import { Shuffle } from "lucide-vue-next";
import LotRing from "../shell/LotRing.vue";
import { lotteryHold, res } from "../../stores/app";
import { con, goTopic } from "../../stores/console";
import { isFresh } from "../../stores/live";
import { nextEmpty, nextTopic, todayTopic, topicFrom, topicLock, topicName, topicRun, topicSecs, topicWhen } from "../../stores/topic";
import { aimText } from "../../views/labels";
</script>

<template>
  <div class="tbar">
    <div class="tring"><LotRing :size="84" /><small :class="lotteryHold ? 'text-warn' : 'text-ink-2'">{{ lotteryHold ? "切り替えの前後 — 手は止まる" : "黄の弧 15:50〜16:10" }}</small></div>
    <div class="tcard" :class="{ fresh: isFresh('topic') }">
      <div class="tl"><span class="lab">NEXT 次のお題</span><span v-if="isFresh('topic')" class="newtag">新</span>
        <span v-if="nextTopic" class="when">{{ nextTopic.day }} · {{ topicWhen(nextTopic) }} に出る</span></div>
      <template v-if="nextTopic">
        <div class="tv" :title="aimText(nextTopic.aims)">{{ topicName(nextTopic) }} <small>ilvl {{ nextTopic.ilvl }}</small></div>
        <div class="ts">{{ topicFrom(nextTopic) }}<template v-if="nextTopic.boxId"> · <span class="font-mono">{{ nextTopic.boxId }}</span></template> · 狙い {{ nextTopic.aims.length }} · 挑戦 {{ nextTopic.tries }}</div>
      </template>
      <div v-else-if="res.topics.data.value" class="tv dim">まだ無し <small>{{ nextEmpty }}</small></div>
      <div v-else class="skel mt-1 h-5 w-2/3" />
    </div>
    <div class="tcard">
      <div class="tl"><span class="lab">TODAY 今日のお題</span><span v-if="todayTopic" class="when">{{ todayTopic.day }} から出ている</span></div>
      <template v-if="todayTopic">
        <div class="tv" :title="aimText(todayTopic.aims)">{{ topicName(todayTopic) }} <small>ilvl {{ todayTopic.ilvl }}</small></div>
        <div class="ts">{{ topicFrom(todayTopic) }} · 挑戦 {{ todayTopic.tries }}</div>
      </template>
      <div v-else-if="res.topics.data.value" class="tv dim">無し</div>
      <div v-else class="skel mt-1 h-5 w-2/3" />
    </div>
    <div class="tact">
      <button class="btn btn-main" :class="{ on: con.boxView === 'topic' }" :title="topicLock || '次のお題を差し替える (箱の投稿・予定のベース・今の投稿を落とす)'" @click="goTopic()">
        <Shuffle :size="14" />お題を変える…
      </button>
      <small v-if="topicRun.busy" class="text-info">組み直し中 {{ topicSecs }} 秒…</small>
      <small v-else-if="topicLock" class="text-ink-2">{{ topicLock }}</small>
      <small v-else class="text-ink-2">16:00 より前・挑戦 0 の間だけ</small>
    </div>
  </div>
</template>
