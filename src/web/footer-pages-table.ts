/**
 * footer-pages-table.ts — ページごとに一番下の決まり事 (WebFooter) を出すかの表 (shared-ui U-39。12-04 決まりの機械管理を強くする、デザイン部長。オーナー 12-04「あ、い」)。
 * 正はこの表 1 枚。フッターは各ページが自分で置く (持ち場ごと) ので、台本 scripts/shared-ui-table.mjs が行ごとの at (ファイルと、有るはず / 無いはずの字) を照らす
 * (ページの側でフッターの出し方を変えると止まる。変える時はこの表と一緒に)。紙 shared-ui.md の U-39 の表もここから作る (手で書き換えない)。
 * 新しいページを足す時は、どちらの組か (読むページ = 出す / 作業の画面 = 出さない) をここに書く。import を持たない (台本が node で直に読むため)。
 */

export interface FooterAt {
  /** 置き場のファイル (repo の根から) */
  file: string;
  /** そのファイルに有るはずの字 (出す・条件で出す時) */
  has?: string;
  /** そのファイルに無いはずの字 (出さない時) */
  not?: string;
}

export interface FooterRule {
  /** 紙に出すページ */
  ja: string;
  /** 出すか */
  footer: boolean;
  /** 紙に出す訳・条件 */
  why: string;
  at: FooterAt;
}

/** オーナー 11-28 夜 (スイッチ pageFooter、デザイン部長 design-footer)。並びは紙の並び */
export const FOOTER_PAGES: readonly FooterRule[] = [
  { ja: "エミュ (ベース選び・クラフトの台・使い方)", footer: true, why: "読んで選ぶページ (CraftStage の footer の差し込み口)", at: { file: "src/web/WebApp.vue", has: `<WebFooter class="-mx-4" />` } },
  { ja: "要望・バグを送る", footer: true, why: "読むページ", at: { file: "src/web/WebApp.vue", has: `<WebFooter class="mt-10" />` } },
  { ja: "コスメティック", footer: true, why: "読むページ", at: { file: "src/views/skins/SkinsPage.vue", has: `<WebFooter class="mt-10" />` } },
  { ja: "シミュのベース選び", footer: true, why: "読んで選ぶページ (木のページのベース選びの段だけ)", at: { file: "src/views/simulator/tree/SimTreePage.vue", has: `<WebFooter v-if="flag('pageFooter' as Flag) && t.goalInline.value && t.goalPage.value === 1" class="mt-10" />` } },
  { ja: "シミュのレシピの一覧", footer: true, why: "読むページ", at: { file: "src/views/simulator/StageRecipesPage.vue", has: `<WebFooter v-if="flag('pageFooter' as Flag)" class="mt-10" />` } },
  { ja: "デイリー (一覧・過去のお題・お題を投稿・今日の色)", footer: true, why: "読むページ (挑戦は木のページで組むので出ない)", at: { file: "src/views/daily/DailyPage.vue", has: `<WebFooter v-if="flag('pageFooter' as Flag)" class="mt-10" />` } },
  { ja: "シミュのツリー・完成形の MOD", footer: false, why: "木を組む作業の画面 (上のベース選びの段の条件の外)", at: { file: "src/views/simulator/tree/SimTreePage.vue", has: `t.goalPage.value === 1" class="mt-10" />` } },
  { ja: "デイリーの挑戦", footer: false, why: "木を組む作業の画面 (シミュの木のページで組む)", at: { file: "src/views/simulator/tree/SimTreePage.vue", has: `t.goalPage.value === 1" class="mt-10" />` } },
  { ja: "スパムシミュレーター", footer: false, why: "MOD を選んで回す作業の画面", at: { file: "src/views/craft-stage/StageRoutesPage.vue", not: "WebFooter" } },
];
