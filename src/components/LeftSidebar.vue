<script setup lang="ts">
// 左の一覧。決まり: A-01 (docs/spec/app.md)
import { poeSession } from "../state/poe-session";
import { APP_VERSION, changelogOpen } from "../state/changelog";
import { SUPPORT_LINKS, supportOpen } from "../state/support";
import { onMounted, ref } from "vue";
import { getVersion } from "@tauri-apps/api/app";
import { isTauriRuntime } from "../utils/isTauriRuntime";

defineProps<{ active: string }>();
/**
 * 左下の版はアプリの版 (tauri.conf.json、R-40。設定の画面と同じ getVersion)。
 * 前は package.json の版 (= Web の版) を出していて、自動更新で 1.0.30 なのに「v1.0.28」と出た (2026-12-21 オーナー)。素のブラウザで開いた時だけ package.json の版
 */
const appVersion = ref(APP_VERSION);
onMounted(() => {
  if (isTauriRuntime()) getVersion().then((v) => (appVersion.value = v)).catch(() => {});
});
/** 画面ごとのアイコン (ゲームの絵、scripts/build-ui-art-from-client.mjs) */
const NAV_ART: Record<string, string> = {
  "econ-currency": "currency", "trade-history": "trade", "vaal-scales": "vaal", settings: "settings",
};
const emit = defineEmits<{ "update:active": [value: string] }>();

interface NavItem {
  id: string;
  icon: string;
  label: string;
  group: "economy" | "tools";
}

// 左の一覧はカレンシーランキング・取引履歴・ヴァールの天秤・設定の 4 つだけ
// (Ctrl+1 / 2 / 3 = 前の 3 つ、Ctrl+, = 設定。キーは composables/useKeyboardShortcuts.ts)。
// アイコンは NAV_ART のゲームの絵。文字 (☉🜨⚖⚙) は絵が無い時の控え。
// 経緯: 2026-10-03 にヴァールの天秤の画面をタブにまとめ (views/VaalScales.vue)、2026-12-21 (G-07) に 4 画面に絞った。
const items: NavItem[] = [
  { id: "econ-currency", icon: "☉", label: "カレンシーランキング", group: "economy" },
  // 2026-09-16: 公式サイトのマーチャント履歴をアプリ内ログインで取り込む
  { id: "trade-history", icon: "🜨", label: "取引履歴", group: "economy" },
  // 2026-09-12: 「ヴァールの天秤」= 賭けクラフトの期待値ツール群 (旧クラフト収支は廃止)。
  // 聖別の賭け / アルダーの航路 は同日オーナー指示で削除 (使わない)。中のタブは state/app-nav.ts の VAAL_SCALES_TABS
  { id: "vaal-scales", icon: "⚖", label: "ヴァールの天秤", group: "economy" },
  // 2026-12-21 (G-07): クラフト計算機・火力チェック・PoB を開く・スキン・クラフトステージは消した (アプリはオーナーの自分用、1.0 で使う物だけ)
  { id: "settings", icon: "⚙", label: "設定", group: "tools" },
];

const groupLabels: Record<string, string | null> = {
  economy: "経済",
  tools: "ツール",
};

const groups = (["economy", "tools"] as const)
  .map((key) => ({
    key,
    label: groupLabels[key],
    items: items.filter((i) => i.group === key),
  }))
  .filter((g) => g.items.length > 0);

// 2026-10-03: 旧「ヴァールの天秤 ▶」の折りたたみ状態を localStorage (exiledesk.sidebar.expanded) に残していたが、
// 親子の仕組みごと外したので読まない。残っていても害は無い
</script>

<template>
  <aside class="g-sidebar flex flex-col py-3 select-none">
    <!-- 名前: アプリのアイコン + 彫った金の字 (src/styles/game-ui.css の .g-brand-*) -->
    <div class="flex items-center gap-2 px-3 pb-2">
      <img src="/favicon.png" alt="" class="g-brand-icon size-11 shrink-0" draggable="false" />
      <div class="min-w-0">
        <h1 class="g-brand-word text-[20px] leading-none">EXILEDESK</h1>
        <p class="g-brand-sub mt-1 uppercase">PoE2 Secretary</p>
        <!-- ログイン状態を小さく (オーナー 2026-09-26「ExileDesk の横にちっちゃくログイン済みって出そうか」) -->
        <span v-if="poeSession.loggedIn.value === true" class="mt-0.5 block whitespace-nowrap text-[10px] text-emerald-300" title="pathofexile.com にログインしています">● ログイン済み</span>
        <span v-else-if="poeSession.loggedIn.value === false" class="mt-0.5 block whitespace-nowrap text-[10px] text-amber-300" title="pathofexile.com にログインしていません">● 未ログイン</span>
      </div>
    </div>
    <div class="g-divider mx-3 mb-1"></div>

    <!-- 右の縦の区切り (12px、.g-sidebar::after) の手前で行を止める: 選んだ行の帯が区切りの下まで伸びて、線が帯を横切っていた。左右の空きはそろえる (左 6px = 帯の右端から線まで 6px。2026-10-09 オーナー「左の枠の幅と右の縦枠との幅均等」) -->
    <nav class="flex-1 overflow-y-auto overflow-x-hidden pl-1.5 pr-3">
      <div v-for="group in groups" :key="group.key" class="mt-1">
        <div
          v-if="group.label"
          class="g-brush px-4 mt-3 mb-1 text-[13px] tracking-[0.2em] text-[var(--exile-color-text-tertiary)]"
        >
          {{ group.label }}
        </div>
        <button
          v-for="item in group.items"
          :key="item.id"
          type="button"
          @click="emit('update:active', item.id)"
          :class="[
            'w-full text-left px-3 py-1.5 flex items-center gap-2 transition g-antique text-[14px] tracking-[0.06em]',
            active === item.id
              ? 'g-nav-on' /* 選択の角 (g-sel) は付けない: 右下の角がメニューの縦の枠に重なって飛び出して見えた (2026-10-09 オーナー) */
              : 'text-[var(--exile-color-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--exile-color-text-primary)]',
          ]"
        >
          <!--
            アイコン (☉🜔) は Cinzel の unicode-range 外なので、
            font-display 指定の影響を受けず Yu Gothic UI / 絵文字フォントに落ちる。
            ラベル日本語も同様に自動フォールバック (visual-concept §9.6)。
          -->
          <!-- ゲームのキャラ画面の上の金のアイコン (public/ui-art/nav-*。選んでいる時は明るい方)。2026-10-09 オーナー「左のアイコンださい」 -->
          <img v-if="NAV_ART[item.id]" :src="`/ui-art/nav-${NAV_ART[item.id]}${active === item.id ? '-on' : ''}.webp`" alt="" class="size-7 shrink-0 object-contain drop-shadow-[0_1px_2px_#000]" aria-hidden="true" draggable="false" />
          <span v-else class="w-7 inline-block text-center" aria-hidden="true">{{ item.icon }}</span>
          <span class="whitespace-nowrap">{{ item.label }}</span>
        </button>
      </div>
    </nav>
    <!-- 版。押すと更新履歴 (2026-10-10 オーナー「バージョン押したら更新履歴見れるように」) -->
    <!-- 支援 (投げ銭)。リンクが 1 つも無ければ出さない (2026-10-10) -->
    <div class="mt-auto flex flex-col items-start">
    <button v-if="SUPPORT_LINKS.length" type="button" class="g-btn sm mx-4" title="ExileDesk を支援する" @click="supportOpen = true">支援する</button>
    <button type="button" class="g-plain self-start px-4 pb-3 pt-2 text-[11px] text-[var(--exile-color-text-tertiary)] hover:text-[var(--exile-color-accent-focus)]" title="更新履歴を見る" @click="changelogOpen = 'all'">v{{ appVersion }} · 更新履歴</button>
    </div>
  </aside>
</template>
