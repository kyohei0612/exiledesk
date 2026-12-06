<script setup lang="ts">
/**
 * 管理画面の枠 = 案 ③ 操作盤 (オーナー 12-06「んー、、3かな」): 上の帯・四隅の計器 (要望・箱・記事・記録)・真ん中の今の 1 件・
 * 下の命令の行。開く時は毎回同じ約 1.5 秒の動き (boot.css)。飾りの部品は theme/decor.ts の口から差す。
 */
import { onMounted } from "vue";
import { useEventListener, useIntervalFn } from "@vueuse/core";
import ConsoleHeader from "./components/console/ConsoleHeader.vue";
import GaugeReq from "./components/console/GaugeReq.vue";
import GaugeBox from "./components/console/GaugeBox.vue";
import GaugePost from "./components/console/GaugePost.vue";
import GaugeLog from "./components/console/GaugeLog.vue";
import CoreFrame from "./components/console/CoreFrame.vue";
import CmdBar from "./components/console/CmdBar.vue";
import ConfirmDialog from "./components/ConfirmDialog.vue";
import { editing, loadState, refreshAll } from "./stores/app";
import { con } from "./stores/console";
import { onGlobalKey } from "./stores/keys";
import { boot, startBoot } from "./stores/boot";
import { decor } from "./theme/decor";

onMounted(() => { void refreshAll(false); startBoot(); });
useEventListener(window, "keydown", onGlobalKey);
useEventListener(window, "beforeunload", (e: BeforeUnloadEvent) => { if (editing.value) e.preventDefault(); });
// 上の帯の時刻と出しの印は 1 分おきに読み直す (中身の一覧は「取り直し」の時だけ)
useIntervalFn(() => { void loadState(); }, 60_000);
</script>

<template>
  <div class="console" :class="{ boot: boot.on }">
    <component :is="decor.backdrop" v-if="decor.backdrop" />
    <component :is="decor.wires" v-if="decor.wires" />
    <ConsoleHeader />
    <main class="deck" :class="{ wide: con.wide }">
      <GaugeReq />
      <CoreFrame />
      <GaugeBox />
      <GaugePost />
      <GaugeLog />
    </main>
    <CmdBar />
  </div>
  <ConfirmDialog />
</template>
