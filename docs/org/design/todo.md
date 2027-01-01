# デザイン部長 のやる事

済んだ節・引き継ぎは git の履歴 (10-29 の md の整理で消した): 2026-10-23-todo-archive.md・2026-10-24-todo-archive.md と notes/2026-10-26-design7-handover.md (決め: スマホは省略しない・タップで別のページへ飛ばさない、U-51)。10-23〜28 の記録は 11-10 の棚卸しで下の「閉じた物」に 1 行ずつ (全文は git の履歴)。

## やる事
- **見送り (01-01 ブラック 274)**: 20 版以上前に本番のスイッチのうち tradeBaseType・levelLine (エミュの道)・fortressMix (シミュの道) の片付けは今回やらない。modTabStone のジンの 1 か所 (services/craft-stage/mod-list.ts) はブラックがジン部長へ。modTabStone・marketWeb・vaalGemWeb の名前 (release-flags.ts・release-flags-list.ts) は次の出しで最終チェック長が消す
- **G-56 の古いスイッチの名前の片付け (12-16 design-switch-genesis の続き)**: デザインの道は 1cb720919 で外し済み。他の部 (デイリー 3 個・シミュ 2 か所・記事 3 か所・ジン mark100) の道が消えたら、popupNoBackdropClose・postThumb ほかの名前を release-flags-list.ts → RELEASED の順で消し、check-flag-age で 0 を見る。直し方の一覧は side-session-notes local_7829fea0…/design-switch-report.md
- **URL のカード (OGP) を案 C「光の柱」に — 本番待ち** (12-10、オーナー「C案」): public/web/og.png を差し替え (真ん中の正方形に印と EXILEDESK、左右は棚のカレンシー・お告げの絵、減色すると紫・青が灰に落ちるので減色なし 555KB)・web.html の og:description と twitter:description を短く・og:image と SideReads.vue の予備の絵を `?v=2`。og.png を指すブログの台本 (記事部)・server/web (分析) は同じ置き場なので絵はそのまま替わる (URL の ?v= は持ち主に任せる)。出した後に X・Discord に貼って確かめる。案と見本の作り = side-session-notes の design-og/ (make.mjs)、良い所の紙 notes/2026-12-10-solvedexile-look.md
- **MOD の特殊な出どころに絵と色 (U-12p、スイッチ modSource) — 本番待ち** (12-01、オーナー「おｋ」): 済み = 目次の札と区切りの見出しのアイコン (冒涜・創生の樹など・異界・エッセンス / デリリウム・ルーン 6 つ、`public/ui-art/mod-src/`、冒涜・創生の樹・エッセンス・異界はオーナーの絵 `orig/`)・見出しを大きく・枠と余白・エッセンス `#38b4f2`・創生の樹 `#e09cff`・札と行の色を同じ変数から (5eb463c92・95f93b5b6)。pending-release.md に行あり、「出して」の後に RELEASED へ。足さなかった物 (オーナーの答え): PC の区切りの開け閉めの丸・行の中の「⚗ エッセンス名」の札の色・シミュの狙いの窓 (TreeModPick) の「エッセンス」札の色。見出しの上が目次に隠れる件は直さない。一覧の紙 docs/org/design/notes/2026-12-01-mod-source-icons.md
- **poe2db の系統名の表をジンへ移す (見張りで置けなかった)** (12-01 ブラック): 今は src/components/for-share/mod-list/family-names.json (ec75ef121)。ジン部長へ回す時は family-names.ts の読み込み 1 行を付け替える。記録 notes/2026-12-01-mod-family-hover.md
- ~~**MOD 系統のホバーのスナップ (U-12o)**~~ 済み 12-01: エミュ・シミュは画面で title を読んだ (f76ec749c)。ホバーの文はブラウザの物でスナップに写らない。デイリーは読み込み中で開かずコードだけ
- ~~**スイッチ modLine の片付け (R-03 ②・G-56、11-30 ブラック 228)**~~ 済み 11-30: カード・注釈・U-10d (ea086d801)、シミュの use-tree-labels はシミュ部長 (c06d5d905)、表から modLine・dailyBoxDraw・dailyFifty を消した (下の commit)。check-flag-age に出ない・vue-tsc 通った
- ~~**重ね窓の共通の印 1 つ (U-15・shared-ui.md ⑦6)**~~ 済み 11-10: シミュの重ね窓 5 か所に data-overlay (e28d9f0a4、シミュ部長 3)・ToTop の OVERLAY を `[data-overlay]` 1 つに (ブラック 72)。role=dialog の窓 4 つはどれも data-overlay 付き

## 12-10 C 紙の掃除で見つけたコードの側の候補 (直していない。紙 shared-ui.md は今のコードに合わせた、ブラック 268)
- U-21: 積みの外で Esc を受け defaultPrevented を見ない所 — `CraftStage.vue:105` (段の表が開いていても Esc 1 回で持ちも離す = 2 つ閉じる、エミュ)・`ModAddPicker.vue:77`・`StageBasePage.vue:39`・`StageRoutesPage.vue:291`・`DailyTreeTabs.vue:34`。SimTreePage.vue:316 と同じく defaultPrevented を見るか、持ち主 (エミュ・デイリー) と決める
- U-23: `SimTreePage.vue:162` の `useDismiss(() => clearArm.is(), …)` が use-armed の中の useDismiss と二重で、こちらは外の押下を飲む (swallow の既定)。消せば紙どおり (シミュ部長の持ち物)
- U-53・U-53g: 1280 の 1 本の外の幅 — `CraftStage.vue:442` 767px (エミュ)・`DailyPast.vue:75` 640px (デイリー)・`PostEditor.vue:117` innerWidth < 768 と `post-paper.css` 767px × 4 (記事、オーナーに聞く)・`PageMaint.vue:29` の `max-md:` (共有の部品、vo: へ)
- U-62: 画面の日本語の「木」14 か所 (tr の日本語) — デイリー DailyBandTip・DailyPlayBar・DailySubmitAsk、シミュ TreeEleAnyPick・TreeGoalPage・TreeHandFind・TreeHandShelf・TreeLoadingCover・TreeOldRecipe・TreeRunReport・tree-stop-words.ts。「ツリー」へ (各部長)
- U-72: `release-flags-list.ts` の FLAGS に道の無い `whittleFrameBound`・`tradeRarity` が残る (RELEASED からは 11-29 に消した)。2 行消す (デザイン、check-flag-age は RELEASED しか見ない)
- U-12o: ModNameTip の「ファミリー:」の枝・rowFamilyNames・family-names.json (56 件) は same をいつも渡すので画面に出ない死んだ道。消すか残すか決める
- U-26: 「ページを替えた直後の押しは捨てる」の作りが見つからない (窓を閉じた直後は ModalShell の guardClicks 350ms)。在りかを探して印を置くか紙を直す
- 古い注釈 (スイッチの名前が残る): ModTable.vue:104・371・397、mod-source.css:35、tier-mark-table.ts:38-40、ModListWin.vue:40、rune-on.ts:30、level-rows.ts:2 (ilvlTop)、feedback-scene.ts:2 (actLog)、feedback-tree.ts:9 (96 KB → 192 KB)、page.ts:99・LeaveConfirm.vue:3、tier-word.ts:3、page-memo.ts:6 (1 分 → 90 秒)、SimTreePage.vue:234 の消えた `[data-tree-memo-float]`
- U-87: 形の控え `scripts/visual-guard.shape.json` は 1 度も書いていない (書くのは G-48 の印、オーナーに聞く)。commit のフック commit-more.cjs:53 の --check を回すファイルの形が表に追い付かない (G-65・G-48)

## AdSense の審査の間だけコスメの入口を隠す (10-27、スイッチ adReview) — 戻す段取り
- 隠したのは上の切り替えタブの「コスメティック」だけ (ModeTabs.vue の SKINS_TAB_HIDDEN)。静的なページ (build-seo・build-blog・public) にコスメへのリンクは元から無く、コスメのページは noindex・sitemap 外。?page=skins と /cosmetics/ は直に開ける。
- 審査が通ったら: ModeTabs.vue の `const SKINS_TAB_HIDDEN = flag("adReview");` を `false` に (説明の 2〜3 行はそのまま残す)。オーナーの OK の後で。
- 11-22 (オーナー 11-23「Google広告載せない場所としてだしたい」): 審査を待たず、広告なしのページとして戻した (スイッチ skinsBack・Y-27、開発版だけ)。OK が出たら RELEASED に skinsBack を 1 行。静的な /cosmetics/ の台本 (スキン部の持ち物) の `ADS_ON_AUTO_PAGES` を外して空にするのはスキン部へ (今も false なので広告のコードは 0)

## 本番で隠すスイッチ (オーナー 10-24「今本番に出てるやつそっくり出す」) — 3d616bd1・338c1c25
- src/web/release-flags.ts。使い方・入れた物・確かめは docs/org/dev/notes/2026-10-24-main-release.md の「スイッチの使い方」と「進み」。OK が出たら RELEASED に 1 行。

## 覚え (10-23)
- for-share はジン部長から受け取った (e7c697ef・9f46ef0b)。地図は README と notes/2026-10-23-components-map.md に書いた。

## 閉じた物 (11-10 棚卸し)
- 11-30 出した後の片付け (R-03 ②・G-56 ②): シミュの分かれ道 4 つ (f862ff502) の後、表の whittleBoneFloor・plusTap・dualMod・handDone の名前を FLAGS・RELEASED から消した (版のコメント行は「片付けた」の印付きで残す)。check-flag-age に出ず・型は通る。ブラック 228
- 10 本目 (10-28) の本番待ち armAll・emuRedo・noCut・backPlace・phoneHelp・tierWord — v0.1.637 で本番 (fc7f1578b)
- shared-ui.md ⑦2 ホットキーの見せ方 (案 A / A + B をオーナーが選ぶ、U-31) — オーナー 11-10「一旦完了でおｋ無視」
- shared-ui.md ⑦3 品質の帯を共有へ (シミュ部長と分担) — 済み (11-10 棚卸しで spec ⑦3 は片付いた)
- 9 本目 (10-26 夜) の済み (箱の中の MOD の表・withTitle・tightTier・fit-text・シミュの記録・スマホの上へ戻る) と今日のユニーク (todayUnique、OK 待ち) — 本番 (todayUnique は RELEASED に入っている)
- 8 → 9 本目の引き継ぎ (320 幅のスマホでヘッダーの右がはみ出す件、WebApp.vue) — v0.1.611 で本番
- 相場のエラーの文の折り返しを画面で見ていない・開く畳むの揃えはオーナーの言葉待ち (7 本目から) — 古い (開く畳むは済み)
- 見えない裏の直し (履歴・音・?lang=) を隠すか (ブラックの判断、10-24) — 古い
- 開く・畳むの揃え (オーナー 10-23、スイッチ dismiss・monkey1023) — 10-25 に本番 (notes/2026-10-23-expand-collapse.md)
- ModTable の見立て (シミュ = % 無しの問い) — 閉じた (ブラック 8 代目 10-23、ModTable は今のまま)
- MOD の表の列の見出し (出やすさ・段・Lv) に差し込み口が無い (要望待ち) — 古い
- 共通の部品がエンジンの入口 engine.ts を通さず核の中 (apply-*・stage-runes ほか 20 本ほど) を直に読む所 — 古い (11-07「全ての画面・機能はエンジンを参照する」作り直し、v0.1.679 で本番)

## 12-02 ベース選び 2 回押し・デイリーの木のエラー (ブラック 251) — 引き継ぎ
- デザインでは直さず (commit 無し)。エミュは dev 1440 の控えの割れ → サーバー長が立て直し (.vite を消す)、16:41 にエミュ・シミュ・デイリー (投稿) のベース選びが 1 回で進み割れ 0・エラー 0 を画面で確かめた。デイリーは DailyPlay.vue の Teleport の空振り → デイリー部長へ。記録は共有メモ local_370243e6…/design-base-click-2026-12-02.md
