<script setup lang="ts">
/** 要望・バグのページ: 左にメール型の一覧 (ReqList)、右に選んだ 1 件の詳しい所と返事の欄 (CoreReq) */
import { computed } from "vue";
import ReqList from "./ReqList.vue";
import CoreReq from "../core/CoreReq.vue";
import { res } from "../../stores/app";
import { con } from "../../stores/console";

// 選んだ id が会話の途中の発言 (新しい返信が届いて最後の発言が替わった) でも同じ会話を出す (Y-120b)
const fb = computed(() => (res.feedback.data.value ?? []).find((f) => f.id === con.sel.req || !!f.thread?.some((m) => m.id === con.sel.req)) ?? null);
</script>

<template>
  <div class="pg">
    <aside class="pane"><ReqList /></aside>
    <section class="detail">
      <Transition name="swap">
        <div :key="fb?.root ?? fb?.id ?? 'none'" class="cin">
          <CoreReq v-if="fb" :item="fb" />
          <div v-else-if="!res.feedback.data.value" class="flex flex-col gap-3"><div class="skel h-6 w-2/3" /><div class="skel h-3 w-1/3" /><div class="skel h-[200px] w-full" /></div>
          <div v-else class="empty"><span class="big">✓</span>返事なしの要望はありません。新しく届いた物は自動で入ります</div>
        </div>
      </Transition>
    </section>
  </div>
</template>
