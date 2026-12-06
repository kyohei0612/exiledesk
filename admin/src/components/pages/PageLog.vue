<script setup lang="ts">
/** 記録のページ: 記録 (一覧と戻す・続きから) と デイリーの比べ (読むだけ) を上の札で切り替える */
import CoreLog from "../core/CoreLog.vue";
import CoreDaily from "../core/CoreDaily.vue";
import { res } from "../../stores/app";
import { con } from "../../stores/console";
</script>

<template>
  <div class="pgcol">
    <div class="mb-3 flex items-center gap-1.5">
      <button class="chip" :class="{ on: con.logView === 'log' }" @click="con.logView = 'log'">書いた事の記録 {{ res.log.data.value?.length ?? "" }}</button>
      <button class="chip" :class="{ on: con.logView === 'daily' }" @click="con.logView = 'daily'">デイリーの比べ (読むだけ)</button>
    </div>
    <Transition name="swap">
      <div :key="con.logView" class="cin wide">
        <CoreLog v-if="con.logView === 'log'" />
        <CoreDaily v-else />
      </div>
    </Transition>
  </div>
</template>
