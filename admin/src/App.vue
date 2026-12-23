<script setup lang="ts">
/**
 * 管理画面の枠 (オーナー 12-06「開いたらできる管理をまず選択させてそれ以外を今のアプリみたいに上のタブで」):
 *   上の帯 → (ページの時) 上のタブ → 入口のカード か 1 つの管理だけのページ → 下の命令の行。
 *   見た目は案 ③ 操作盤の HUD のまま (線・色・開く時の約 1.5 秒の動き boot.css)。飾りの部品は theme/decor.ts の口から。
 *   開いている間は見張り (stores/live.ts) が全部の部を見て、新しい物は押さずに入る。
 */
import { onMounted } from "vue";
import { useEventListener, useIntervalFn } from "@vueuse/core";
import ConsoleHeader from "./components/console/ConsoleHeader.vue";
import CmdBar from "./components/console/CmdBar.vue";
import ConfirmDialog from "./components/ConfirmDialog.vue";
import TabBar from "./components/shell/TabBar.vue";
import Home from "./components/shell/Home.vue";
import PageReq from "./components/pages/PageReq.vue";
import PageBox from "./components/pages/PageBox.vue";
import PagePlan from "./components/pages/PagePlan.vue";
import PagePost from "./components/pages/PagePost.vue";
import PageLog from "./components/pages/PageLog.vue";
import PageSwitch from "./components/pages/PageSwitch.vue";
import { editing, loadState, pullDiscordOnOpen, refreshAll } from "./stores/app";
import { con } from "./stores/console";
import { onGlobalKey } from "./stores/keys";
import { startWatch } from "./stores/live";
import { boot, startBoot } from "./stores/boot";
import { decor } from "./theme/decor";

const PAGE = { req: PageReq, box: PageBox, plan: PagePlan, post: PagePost, log: PageLog, switch: PageSwitch } as const;

onMounted(async () => { startBoot(); await refreshAll(false); startWatch(); void pullDiscordOnOpen(); }); // Discord は開いた時に今読む (Y-46b)
useEventListener(window, "keydown", onGlobalKey);
useEventListener(window, "beforeunload", (e: BeforeUnloadEvent) => { if (editing.value) e.preventDefault(); });
// 上の帯の時刻と出しの印は 1 分おきに読み直す (中身の一覧は見張りと「取り直し」)
useIntervalFn(() => { void loadState(); }, 60_000);
</script>

<template>
  <div class="console" :class="{ boot: boot.on }">
    <component :is="decor.backdrop" v-if="decor.backdrop" />
    <ConsoleHeader />
    <TabBar v-if="con.page !== 'home'" />
    <main class="stage">
      <Home v-if="con.page === 'home'" />
      <section v-else class="core frame" data-core>
        <Transition name="swap">
          <div :key="con.page" class="pbody">
            <component :is="PAGE[con.page]" />
          </div>
        </Transition>
      </section>
    </main>
    <CmdBar />
  </div>
  <ConfirmDialog />
</template>
