<script setup lang="ts">
/** 真ん中の 1 つの種類の全部 (計器の「すべて ›」・列が空の時): 状態で区切った行。押すとその 1 件を真ん中へ (保留・済み・お題に出た物も) */
import { computed } from "vue";
import Tag from "../Tag.vue";
import type { Tone } from "../tone";
import { fmtShort, res } from "../../stores/app";
import { con, KIND_JA, open, Q, type Kind } from "../../stores/console";
import { aimText, POST_JA } from "../../views/labels";

interface Row { id: string; title: string; m: string; tone: Tone; tag: string; quiet?: boolean }
const groups = computed<[string, Row[]][]>(() => {
  const k: Kind = con.listKind;
  if (k === "req") {
    const all = res.feedback.data.value ?? [];
    const row = (f: (typeof all)[number]): Row => ({ id: f.id, title: f.title, m: fmtShort(f.at), tone: f.kind === "bug" ? "bug" : "info", tag: f.kind === "bug" ? "バグ" : "要望", quiet: f.reply?.pop === false });
    return [
      ["返事なし", all.filter((f) => !f.reply && !f.done && !f.hold).map(row)],
      ["保留", all.filter((f) => f.hold && !f.reply && !f.done).map(row)],
      ["済み (返事済み・返事なしで済み)", all.filter((f) => f.reply || f.done).map(row)],
    ];
  }
  if (k === "box") {
    const all = res.box.data.value ?? [];
    const T: Record<string, Tone> = { wait: "wait", ok: "ok", no: "drop", used: "used" };
    const row = (b: (typeof all)[number]): Row => ({ id: b.id, title: `${b.item.baseJa} · ${aimText(b.item.aims)}`, m: `${b.nick || "—"} · ${fmtShort(b.created)}`, tone: T[b.status], tag: b.status, quiet: b.reply?.pop === false });
    return (["wait", "ok", "no", "used"] as const).map((s) => [s, all.filter((b) => b.status === s).map(row)] as [string, Row[]]);
  }
  const all = res.posts.data.value ?? [];
  const T: Record<string, Tone> = { pending: "wait", published: "ok", hidden: "hold", deleted: "drop" };
  const row = (p: (typeof all)[number]): Row => ({ id: p.id, title: p.title, m: p.nick, tone: p.re_pending ? "bug" : T[p.status], tag: p.re_pending ? "直し" : POST_JA[p.status] });
  return [
    ["見る待ち", all.filter((p) => p.status !== "deleted" && (p.status === "pending" || p.re_pending)).map(row)],
    ...(["published", "hidden", "deleted"] as const).map((s) => [POST_JA[s], all.filter((p) => p.status === s && !(s !== "deleted" && p.re_pending)).map(row)] as [string, Row[]]),
  ];
});
const total = computed(() => groups.value.reduce((n, [, r]) => n + r.length, 0));
const inQ = (id: string) => Q.value.some((x) => x.k === con.listKind && x.id === id);
</script>

<template>
  <h2 style="--i: 1">{{ KIND_JA[con.listKind] }} — すべて {{ total }} 件</h2>
  <p class="sub" style="--i: 2">押すとその 1 件を真ん中に出します。並びは新しい順。j / k は手の要る列 (残り) を回ります</p>
  <div class="min-h-0 flex-1 overflow-auto" style="--i: 3">
    <section v-for="[name, rows] in groups" :key="name" class="mb-4">
      <div class="ghead">{{ name }} {{ rows.length }}</div>
      <div class="glist">
        <div v-for="r in rows" :key="r.id" class="gl" @click="open({ k: con.listKind, id: r.id }, !inQ(r.id))">
          <Tag :tone="r.tone" :text="r.tag" />
          <span class="t">{{ r.title }}<Tag v-if="r.quiet" tone="hold" text="静か" class="ml-2" /></span>
          <span class="m">{{ r.m }}</span>
        </div>
        <div v-if="!rows.length" class="gl dim"><span /><span class="t">なし</span><span /></div>
      </div>
    </section>
  </div>
</template>
