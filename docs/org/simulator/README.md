# シミュ部長

シミュレーター = クラフトの道 (ツリー。ベース選び ?page=sim-base → 完成の MOD ?page=sim-mods → ツリー ?page=sim-tree、レシピ ?page=recipes)・費用・チュートリアル / コースの画面の持ち主。作る・確かめるは手元 1440 (Y-70)。

## 決まり (正は設計図 docs/spec/sim-dict.md (言葉の辞書)・sim-rules-*.md (話の紙 9 枚、S-xx は `grep -n "S-xx" docs/spec/sim-rules-*.md`)、一覧は案内の紙 sim-tree.md、チュートリアルは docs/spec/tutorial.md の T-xx。ここは番号を指すだけ)
- 新しい事は G-20。出す前の確かめは R-09・R-18 (作った部長の画面の操作とオーナー、猿は回さない)、確かめの量は G-23b、フルチェックはオーナーの指示の時だけ (足す手順は案内の紙 sim-tree.md)。
- よく指す番号: G-03・S-20・S-22・S-21・S-60〜S-64・S-81・G-05・S-84・S-110・S-94l・S-02・S-100・S-88 (中身は sim-rules-*.md を番号で grep)。
- ゲームの中身 (打てるか・結果・当たり外れ・確率・MOD の文) はエンジンの関数を呼ぶだけで自前で作らない (G-06・G-40)。共有の部品にするかの線は U-01。
- 直しは品ごと・場面ごとの専用の決まりや文を足さず、エンジンの決まりに合わせて汎用に直す (例 hand H10c = 打てない訳はエンジンの理由の札をそのまま。オーナー 12-09「無駄なルール作りじゃなくて汎用性高いルール作りで」)。
- 組織の回し方・報告は G-26b。

## 地図 (ファイルの並びは書かない。持ち主は `node scripts/owner-of.mjs <パス>`、今のスイッチは src/web/release-flags.ts の RELEASED)
- データとエンジンの答えの呼び方: docs/org/emulator/data-catalog.md。JSON を直に読まずエンジンの関数で。
- 画面 src/views/simulator/
  - tree/ = ツリーの画面 (入口 SimTreePage.vue、状態の入口 use-tree.ts、箱 TreeBox.vue、打つ手の棚 TreeHandShelf.vue、重ね窓 TreeOverlays.vue)。設計図 sim-rules-*.md (並べ方は sim-rules-layout.md、見せ方は sim-rules-view.md)。
  - phone/ = スマホの端末で使う小物 (共有 URL の印 map-fold・ベース選びを組める phone-goal-steps・破砕の指 use-tap-fracture)。見るだけの画面は 11-29 に消した。
  - tutorial/ = ツリーのチュートリアル (画面の目印は T-13。目印を変える時はチュートリアル係に一言)。
  - 直下 = レシピの一覧 StageRecipesPage.vue・共有 URL recipe-share.ts・カード絵の値 recipe-card.ts。
  - ページの入口 (treePage・page.ts・WebApp.vue)・棚・カード・MOD 一覧 (src/components/for-share・src/state/for-share) はデザイン部長。エミュの画面 (src/views/craft-stage・src/state/emulator) は import しない (見張り check-engine-entry の D)。
- 仕組み src/services/simulator/
  - tree/ = 木の形と辿り方 (tree-model.ts = 箱と枝・整列、tree-sample.ts = 箱の見本、tree-run.ts = 100 人回し、tree-check.ts = ルート精査、tree-hands.ts = 打つ手と名前)。
  - sim-engine.ts・sim-engine/ = シミュだけが使う計算。持ち主はジン (owners.txt)、ここは呼ぶだけ。
  - paste/ = 貼り付けの読み (順番だけ自動の auto/・auto-order*.ts は 11-12 に消えた)。
  - htc/ と src/views/htc-craft/ = アプリの旧計算機専用・凍結。Web から import しない、決まりの直しは Web 側だけ (G-07)。
- 状態 src/state/simulator/ (木のレシピ tree-recipes)。サーバー server/live/src/sim.ts。
- チュートリアル・コース: 画面 src/views/tutorial/ (差し込み口 CourseHost.vue)・仕組み src/services/tutorial/・状態 src/state/tutorial/ (判定は course-host.ts 1 か所)・テスト tests/tutorial/。設計図 tutorial.md。
- 台本: scripts/_tree-*-probe (回し方は各 .config.ts を `pnpm exec vitest run -c`。_sim-formula-probe は 11-23 に消えた)、scripts/sim-telemetry.mjs。見張りの台本 (持ち主は owner-of で引く。sim-rule-map は監査、ほかは 12-10 の owners.txt の案でシミュへ): scripts/tree-*-guard (drift・reopen・shown)・tree-checks・sim-rule-map・sim-row-table・sim-box-table・check-sim-rows・check-sim-rules・recipe-guards・scripts/sim-watch/。AI 自動ツリー (設計図の本体には無い、記録は scripts/ai-tree/README.md)。
- 設計の記録 (notes/): 2026-10-22-manual-sim-design.md (ツリーの元の設計)・2026-10-22-tree-memo-window.md・2026-10-22-tree-look-remake.md・2026-10-23-tree-vueflow.md (Vue Flow の見え方)・2026-10-22-sim-own-logic.md (エンジンへ寄せた物の一覧)。いつ何を消したかは git の履歴。
