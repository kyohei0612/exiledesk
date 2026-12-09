<!--
  StageReforgePanel.vue — 1.0 のフォージマーク・ブラッドマークの「フォージマスターベンチ」(M-18c、開発版 flag mark100)。
  冒涜の発現 (RevealPanel.vue) と同じ所・同じ格: 太い装飾の枠・上の真ん中の紋章・出るたびに走る光・枠付きの濃い札。下の「リフォージ」(鍵 REFORGE) で打つ。
  見た目はオーナー 12-09 の選んだ案 2c (見本 progress/owner-snaps/emu-forge-2/pick.html):
  - 枠の形 (太さ・四隅の飾り) は冒涜の窓の枠の絵 (ui-art/abyss-panel.webp) を銀に抜いて使い、暗い地だけを自作の黒い石積み (下の CSS の SVG) に替える
  - 中の地は 1.0 の宝物庫の絵を白く霞ませた物 (reforge-vault.webp = 公式の 1.0 の告知の絵の左の宝の部屋を切り出し、docs/org/research/notes/forge-icons/scene-official-fr-reforge-section.jpg)
  - 紋章は自作の銀の縁と鋲の黒い石のメダル (真ん中に素材の絵)。ボタンはゲームの作業台の REFORGE と同じ赤
  印を付けるのは素材をアイテムに付けた後のカードの MOD (CraftStage.vue)、状態は state/emulator/forge-pick.ts。
-->
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { modText, tr } from "../../i18n/lang";
import { forgeHeldKey, forgeKey, forgePending, forgeReforge, forgeShown, forgeWhy } from "../../state/emulator/forge-pick";
import { craftStage, iconOf, nameOf } from "../../state/craft-stage";
import { markKey } from "../../services/craft-stage/apply-mark";
import { markWord } from "./use-forge-rows";
import vaultArt from "./reforge-vault.webp";

/** 紋章の中の絵: 持っている素材、無ければ待っている印の素材 */
const emblem = computed((): string | null => {
  const k = forgeHeldKey.value ?? (forgePending.value[0]?.markBy ? markKey(forgePending.value[0].markBy) : null);
  return k ? iconOf(k) || null : null;
});
// 作業台は付けた時に初めて出る (M-18c) ので、持った時に地の絵を先に読んでおく (付けた瞬間に絵を読み込んで遅れないように)
watch(forgeHeldKey, (k) => { if (k) new Image().src = vaultArt; });
/** 印が増減するたびに光を走らせる (発現の欄と同じ) */
const wave = ref(0);
watch(() => forgePending.value.length, () => { wave.value++; });
/** 紋章の縁の鋲 (8 つ、角度) */
const RIVETS = [0, 45, 90, 135, 180, 225, 270, 315];
</script>

<template>
  <section v-if="forgeShown && !craftStage.replay.value" data-reforge-panel class="vault-panel mt-5 w-[380px] max-md:w-full px-2 pb-2 pt-4">
    <span class="vault-skin" aria-hidden="true" />
    <!-- 題の上の紋章: 銀の縁と鋲の黒い石のメダル (自作) -->
    <span class="pointer-events-none absolute -top-[40px] left-1/2 size-12 -translate-x-1/2" aria-hidden="true">
      <svg viewBox="0 0 48 48" class="vault-emblem size-full">
        <defs>
          <radialGradient id="vault-rim" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff" /><stop offset="0.45" stop-color="#cfcfca" /><stop offset="1" stop-color="#6e6e69" /></radialGradient>
          <radialGradient id="vault-core" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#4a4a4e" /><stop offset="1" stop-color="#151517" /></radialGradient>
        </defs>
        <circle cx="24" cy="24" r="23" fill="url(#vault-rim)" stroke="#1a1a1c" stroke-width="1" />
        <circle cx="24" cy="24" r="17.5" fill="url(#vault-core)" stroke="#2b2b2e" stroke-width="1" />
        <path d="M24 9.5 L26 12 L24 14.5 L22 12 Z M24 33.5 L26 36 L24 38.5 L22 36 Z" fill="#d9d9d4" opacity="0.7" />
        <circle v-for="a in RIVETS" :key="a" :cx="24 + 20.3 * Math.cos((a * Math.PI) / 180)" :cy="24 + 20.3 * Math.sin((a * Math.PI) / 180)" r="1.3" fill="#f4f4f0" stroke="#3a3a3c" stroke-width="0.5" />
      </svg>
      <img v-if="emblem" :src="emblem" alt="" class="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_0_4px_rgba(255,240,210,0.9)]" />
    </span>
    <span :key="`sweep-${wave}`" class="vault-sweep pointer-events-none absolute inset-0" aria-hidden="true" />
    <p class="vault-title mb-1.5 text-center font-display text-[12px] tracking-wider">{{ tr("フォージマスターベンチ — 印の MOD を固定する", "Reforging Bench — fracture the marked modifiers") }}</p>
    <!-- 付けた状態の時だけの案内 (持っただけでは作業台を出さないので「持っている間」の文は消した、オーナー 12-09) -->
    <p v-if="forgeKey" class="vault-sub mb-1.5 text-center text-[11px]">{{ nameOf(forgeKey) }} · {{ tr("アイテムの MOD を押して印 (もう一度で外す)", "Click a mod on the item to mark it (again to unmark)") }}</p>
    <div :key="`list-${wave}`" class="space-y-1">
      <p
        v-for="(m, i) in forgePending"
        :key="m.modId"
        :style="{ '--i': i }"
        data-reforge-picked
        class="vault-row flex w-full items-center gap-2 rounded border px-2 py-1.5 text-center text-[13px] font-bold leading-snug max-md:min-h-10"
      >
        <span class="w-8 shrink-0 text-left text-[12px] tabular-nums" :class="m.side === 'prefix' ? 'text-[#e0846a]' : 'text-[#6aa8e8]'">{{ m.side === "prefix" ? "P" : "S" }}{{ (m.tierName ?? "").replace(/^T/, "") }}</span>
        <span class="vault-text min-w-0 flex-1">{{ modText(m) }}</span>
        <span class="vault-mark shrink-0 px-1.5 text-[9px] tracking-wider">{{ markWord(m) }}</span>
      </p>
      <p v-if="!forgePending.length" class="vault-empty rounded border px-2 py-2 text-center text-[12px]">{{ tr("印の付いた MOD はまだ無い", "No marked modifiers yet") }}</p>
    </div>
    <p v-if="forgeWhy && forgePending.length" data-reforge-why class="mt-1.5 text-center text-[11px] font-bold text-[#8a1c14]">{{ forgeWhy }}</p>
    <div class="mt-1.5 flex items-center justify-center">
      <button type="button" data-reforge-confirm class="g-btn-red sm min-w-[120px] justify-center px-4 tracking-[0.08em] max-md:min-h-11" :disabled="!!forgeWhy" :title="forgeWhy ?? undefined" @click="forgeReforge">{{ tr("リフォージ", "Reforge") }}</button>
    </div>
  </section>
</template>

<style scoped>
/* 窓: 枠の形は冒涜の窓と同じ絵 (太さ 16px・四隅の飾り) を銀に抜いて後ろの層 (::before) に。字は抜かない */
.vault-panel { position: relative; isolation: isolate; border: 16px solid transparent; box-shadow: 0 18px 40px rgba(0, 0, 0, 0.6), 0 0 28px rgba(240, 232, 210, 0.16); }
.vault-panel::before {
  content: ""; position: absolute; inset: -16px; z-index: -1; pointer-events: none;
  border: 16px solid transparent;
  border-image: url("/ui-art/abyss-panel.webp") 110 / 40px / 6px stretch;
  background: #121110;
  filter: grayscale(1) sepia(0.15) brightness(1.35) contrast(1.15);
}
/* 枠の暗い地を自作の黒い石積みに替える層 (枠の幅と外の張り出しだけ。飾りの明るい線は lighten で残る) */
.vault-skin {
  position: absolute; inset: -22px; z-index: -1; pointer-events: none; padding: 22px; mix-blend-mode: lighten;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='28'%3E%3Crect width='40' height='28' fill='%232a2a2c'/%3E%3Crect x='1' y='1' width='18' height='12' fill='%233d3d40'/%3E%3Crect x='21' y='1' width='18' height='12' fill='%23353538'/%3E%3Crect x='-9' y='15' width='18' height='12' fill='%2337373a'/%3E%3Crect x='11' y='15' width='18' height='12' fill='%23414145'/%3E%3Crect x='31' y='15' width='18' height='12' fill='%23333336'/%3E%3Crect x='1' y='1' width='18' height='1' fill='%2355555a'/%3E%3Crect x='11' y='15' width='18' height='1' fill='%235a5a5f'/%3E%3C/svg%3E") 0 0 / 40px 28px, #2a2a2c;
  -webkit-mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
}
/* 中の地: 1.0 の宝物庫を白く霞ませる (字の後ろは濃く、下は薄く) */
.vault-panel::after {
  content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background: linear-gradient(rgba(246, 242, 233, 0.8) 0, rgba(246, 242, 233, 0.8) 30px, rgba(246, 242, 233, 0.5) 46px, rgba(246, 242, 233, 0.55)), url("./reforge-vault.webp") 0 0 / cover no-repeat, #eee9de;
  filter: grayscale(0.45) sepia(0.3) brightness(1.15) blur(0.5px);
  box-shadow: inset 0 0 18px rgba(40, 36, 28, 0.55);
}
.vault-emblem { filter: drop-shadow(0 0 8px rgba(245, 238, 215, 0.55)); }
.vault-title { font-weight: 700; color: #2b261c; text-shadow: 0 1px 0 rgba(255, 255, 255, 0.85), 0 0 8px rgba(214, 186, 120, 0.55); }
.vault-sub { font-weight: 700; color: #3a3428; text-shadow: 0 1px 0 rgba(255, 255, 255, 0.7); }
/* 印の MOD の札: 冒涜の候補と同じ濃い箱、縁は銀 */
.vault-row { border-color: #5e5a4e; background: rgba(0, 0, 0, 0.8); color: #e6e0cf; }
.vault-text { animation: vault-in 0.45s ease-out both; animation-delay: calc(0.1s + var(--i, 0) * 0.08s); }
/* 札の小さな赤い帯 (品の中の Forgemarked の行と同じ色) */
.vault-mark { border-radius: 2px; color: #ece2f6; font-variant: small-caps; background: linear-gradient(90deg, #4a0a0a, #a8161c 50%, #4a0a0a); }
.vault-empty { border-style: dashed; border-color: #6f6858; color: #3a3428; font-weight: 700; background: rgba(255, 255, 255, 0.35); }
@keyframes vault-in {
  0% { opacity: 0; color: #fffbe8; text-shadow: 0 0 10px rgba(255, 248, 220, 0.95); }
  20% { opacity: 1; color: #fffbe8; text-shadow: 0 0 10px rgba(255, 248, 220, 0.95); }
  100% { opacity: 1; color: inherit; text-shadow: none; }
}
/* 下から上へ走る白い光 (発現の欄の黄緑の光と同じ動き) */
.vault-sweep { overflow: hidden; border-radius: inherit; }
.vault-sweep::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(0deg, rgba(255, 252, 240, 0) 0%, rgba(255, 252, 240, 0.35) 50%, rgba(255, 252, 240, 0) 100%);
  transform: translateY(100%); animation: vault-sweep 0.4s ease-out both;
}
@keyframes vault-sweep { from { transform: translateY(100%); } to { transform: translateY(-100%); } }
@media (prefers-reduced-motion: reduce) { .vault-text, .vault-sweep::after { animation: none; } }
</style>
