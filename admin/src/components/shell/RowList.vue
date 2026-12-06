<script setup lang="ts">
/**
 * ページの左の一覧 (要望・箱・記事で同じ形): 区切り (見出し + 行)。畳む区切り (済み・落とした など) は最初は閉じ、見出しを押すと開く。
 * 行 = [チェック (要望だけ)] 札 · 題 · 右の小さな字。今の 1 件は青緑の線、新着は桃の「新」と入る動き (控える設定では動きなし)、8 秒の待ちは「置く待ち」。
 */
import Tag from "../Tag.vue";
import type { Tone } from "../tone";

export interface Row { id: string; title: string; m: string; tone: Tone; tag: string; quiet?: boolean; pend?: boolean; fresh?: boolean; arrive?: boolean; canCheck?: boolean }
export interface Group { key: string; name: string; rows: Row[]; fold?: boolean; open?: boolean; hint?: string }

defineProps<{ groups: Group[]; cur: string | null; checkable?: boolean; checked?: Set<string> }>();
const emit = defineEmits<{ pick: [id: string]; check: [id: string, shift: boolean]; fold: [key: string] }>();
</script>

<template>
  <div class="rlist">
    <section v-for="g in groups" :key="g.key" class="rsec">
      <button v-if="g.fold" class="rhead fold" :aria-expanded="!!g.open" @click="emit('fold', g.key)">
        <span class="car" :class="{ open: g.open }">▸</span>{{ g.name }}<b>{{ g.rows.length }}</b>
        <small v-if="g.hint">{{ g.hint }}</small><small v-else>{{ g.open ? "押すと畳む" : "押すと開く" }}</small>
      </button>
      <div v-else class="rhead">{{ g.name }}<b>{{ g.rows.length }}</b><small v-if="g.hint">{{ g.hint }}</small></div>
      <div v-if="!g.fold || g.open" class="rrows">
        <div
          v-for="r in g.rows"
          :key="r.id"
          class="rrow"
          :class="{ cur: r.id === cur, chk: checked?.has(r.id), pend: r.pend, arrive: r.arrive, 'with-chk': checkable }"
          :data-id="r.id"
          @click="emit('pick', r.id)"
        >
          <span v-if="checkable" class="ck" @click.stop="r.canCheck !== false && emit('check', r.id, ($event as MouseEvent).shiftKey)">
            <input type="checkbox" :checked="checked?.has(r.id)" :disabled="r.canCheck === false" :aria-label="`${r.title} を選ぶ`" tabindex="-1" @click.prevent />
          </span>
          <Tag :tone="r.tone" :text="r.tag" />
          <span class="t" :title="r.title">
            <span v-if="r.fresh" class="newtag">新</span>{{ r.title }}
            <Tag v-if="r.quiet" tone="hold" text="静か" class="ml-2" />
            <Tag v-if="r.pend" tone="pend" text="置く待ち" class="ml-2" />
          </span>
          <span class="m">{{ r.m }}</span>
        </div>
        <div v-if="!g.rows.length" class="rrow dim"><span class="t">なし</span></div>
      </div>
    </section>
  </div>
</template>
