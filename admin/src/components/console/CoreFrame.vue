<script setup lang="ts">
/** 真ん中の枠: 上の札に「残り N 件」・左右の英字の札・前 / 次・中身 (要望・箱・記事・一覧・記録・比べ)。中身が替わる時は真ん中から開く */
import { computed, watch } from "vue";
import Dec from "../Dec.vue";
import CountUp from "../CountUp.vue";
import CoreReq from "../core/CoreReq.vue";
import CoreBox from "../core/CoreBox.vue";
import CorePost from "../core/CorePost.vue";
import CoreLog from "../core/CoreLog.vue";
import CoreDaily from "../core/CoreDaily.vue";
import CoreList from "../core/CoreList.vue";
import { res } from "../../stores/app";
import { ui } from "../../stores/keys";
import { con, goList, kindPos, KIND_EN, KIND_JA, loaded, Q, qBox, qPost, qReq, step } from "../../stores/console";

const fb = computed(() => (con.cur?.k === "req" ? (res.feedback.data.value ?? []).find((f) => f.id === con.cur!.id) ?? null : null));
const bx = computed(() => (con.cur?.k === "box" ? (res.box.data.value ?? []).find((b) => b.id === con.cur!.id) ?? null : null));
const show = computed(() => {
  if (con.mode !== "item") return con.mode;
  if (!con.cur) return "empty";
  if (con.cur.k === "req") return fb.value ? "req" : "empty";
  if (con.cur.k === "box") return bx.value ? "box" : "empty";
  return "post";
});
// 手を持たない中身 (一覧・空) の間は、前の 1 件の手 (e・h・x…) を残さない
watch(show, (v) => { if (v === "list" || v === "empty") { ui.keys = {}; ui.help = []; } }, { flush: "sync" });
const swapKey = computed(() => (con.mode === "item" ? `i:${con.cur?.k}:${con.cur?.id}` : con.mode === "list" ? `l:${con.listKind}` : con.mode));

const tagL = computed(() => {
  if (con.mode === "log") return "CORE // LOG";
  if (con.mode === "daily") return "CORE // DAILY.DIFF";
  if (con.mode === "list") return `CORE // ${KIND_EN[con.listKind]} ALL`;
  return con.cur ? `CORE // ${KIND_EN[con.cur.k]} ${con.cur.id}` : "CORE // IDLE";
});
const tagR = computed(() => {
  if (con.mode === "log") return "WRITE LOG";
  if (con.mode === "daily") return "READ ONLY";
  if (con.mode === "list") return "INDEX";
  if (fb.value) return `${fb.value.kind === "bug" ? "BUG" : "REQUEST"} / ${fb.value.reply ? "REPLIED" : fb.value.done ? "DONE" : fb.value.hold ? "HOLD" : "OPEN"}`;
  if (bx.value) return bx.value.status.toUpperCase();
  if (con.cur?.k === "post") return (res.posts.data.value ?? []).find((p) => p.id === con.cur!.id)?.status.toUpperCase() ?? "POST";
  return "—";
});
</script>

<template>
  <section class="core frame" data-core>
    <span class="remain" :class="{ clear: loaded && !Q.length }">
      <template v-if="!loaded">読んでいます…</template>
      <template v-else-if="!Q.length">✓ 全部済み</template>
      <template v-else>残り <CountUp :value="Q.length" /> 件<small>REQ {{ qReq.length }} · BOX {{ qBox.length }} · POST {{ qPost.length }}</small></template>
    </span>
    <span class="tagline"><Dec :text="tagL" :at="700" /></span>
    <span class="tagline r"><Dec :text="tagR" :at="760" /></span>
    <div class="cbody">
      <Transition name="swap">
        <div :key="swapKey" class="cin">
          <div v-if="con.mode === 'item' && con.cur" class="pager" style="--i: 0">
            <span class="kind">{{ KIND_EN[con.cur.k] }}</span>
            <button class="btn sm" :disabled="!Q.length" @click="step(-1)">‹ 前 (k)</button>
            <span v-if="con.pinned" class="out">列の外 ({{ KIND_JA[con.cur.k] }}) — j / k で列へ</span>
            <span v-else>{{ KIND_JA[con.cur.k] }} {{ kindPos.pos }} / {{ kindPos.n }}</span>
            <button class="btn sm" :disabled="!Q.length" @click="step(1)">次 (j) ›</button>
            <button class="btn sm ml-auto" @click="goList(con.cur.k)">{{ KIND_JA[con.cur.k] }}のすべて ›</button>
          </div>
          <CoreReq v-if="show === 'req' && fb" :item="fb" />
          <CoreBox v-else-if="show === 'box' && bx" :item="bx" />
          <CorePost v-else-if="show === 'post' && con.cur" :id="con.cur.id" />
          <CoreList v-else-if="show === 'list'" />
          <CoreLog v-else-if="show === 'log'" />
          <CoreDaily v-else-if="show === 'daily'" />
          <div v-else-if="!loaded" class="flex flex-col gap-3"><div class="skel h-6 w-2/3" /><div class="skel h-3 w-1/3" /><div class="skel h-[200px] w-full" /></div>
          <div v-else class="empty">
            <span class="big">✓</span>
            見る物はもうありません。新しく届いた物は「取り直し」で読みます<br />
            <span class="mt-3 inline-flex gap-2">
              <button class="btn sm" @click="goList('req')">要望のすべて</button>
              <button class="btn sm" @click="goList('box')">箱のすべて</button>
              <button class="btn sm" @click="goList('post')">記事のすべて</button>
            </span>
          </div>
        </div>
      </Transition>
    </div>
  </section>
</template>
