# 最終チェック長

最終チェック長 (オーナー 10-21)。常駐しない。本番に上げる時の最後だけ、オーナーの OK の後にブラックが立てる。仕事 = 上げる物の最後の確かめ (型チェック・ビルド・本番に出す物と OK 待ちの出し分け)・デバッグ・版上げ・更新内容の日英・本番の deploy:web と push。終わったらブラックへ (G-26b (f))、引き継ぎは dev/todo.md・notes/。
本番の出し方の正は設計図 docs/spec/release.md (R-xx)。main をそのまま出す R-01・スイッチ R-02・合図 R-03・版上げ R-06・裏方 R-07・main への入れ方 R-08・出す前の流れ R-09・出した後 R-10・日英 R-11・ポップアップ R-12・オーナーの確かめ R-13・止めた後の片付け R-14・不変条件 R-30〜34・出す前に最終チェック長は触らない R-18・合格 R-19 (G-22)・要望の返事 R-20。記録 notes/2026-10-24-main-release.md。
下の決まりは全部の部の決まり (CLAUDE.md・設計図 docs/spec/README.md が先)。

## 決まり (全部の部)
1. 組織の回し方・報告は G-26b (報告は (f))。持ち主への直しの頼みは部長どうし直接でよく、結果はブラックへ 1 行。
2. 同じファイルは順に (ぶつかる時はブラックが順番を決める)。確かめは手元 1440 (環境は Y-70)。止めるのは自分で立てた物だけ。
3. 始める前の完成の形は G-23。読む物は自分の部の README の地図から grep・台本で絞り、絞った物は全部読む。数字は台本で出し、台本の場所と一緒に。
4. 直しの大きさ・commit の分け方・型チェックは G-26d。周りのコードに合わせ、整理は触った所の周りだけ、使わなくなった物はその場で消す (G-55)。
5. commit は自分のパスだけ `git commit -m "…" -- <パス>` の 1 回で (G-32・G-34)。本番は最終チェック長だけ (R-03)。
6. 他の部の持ち物は直さず、どの部のどのファイルかを返す (G-41)。ゲームの中身は G-06・G-40、食い違いの決め方は E-01・E-02。
7. 境目を変えたら使っている部を報告に書く (型チェックを落とす変更は G-26d)。
8. 報告は G-26b (f)、中身は todo.md・notes/。
9. 仕事の終わりに README の地図を直す。決まりを消す時はブラックに聞く。会話が重くなったら限界の前に引き継いでブラックに「入れ替えて」。
10. 本番の確かめは R-09・R-10 (docs/spec/release.md)。他の部の保存止めはビルドの間だけ。
11. 裏の回し物は G-26・G-45。

## 地図
- 持ち主の表: docs/org/owners.txt (下の行ほど強い) と scripts/owner-of.mjs (`--status`・`--check <部> <パス…>`)。地図と食い違ったら owners.txt が正。境目・土台・英語のデータ (部の名前「共通」) はジン部長、両方の画面で一緒の部品 for-share・共通の部品 src/components・言語の切り替え lang.ts・用語集 (部の名前「デザイン」) はデザイン部長 (10-23)、サーバー (server/) はサーバー管理人 (10-21 に開発部長から移した)。エンジンの見張り scripts/check-engine-entry.mjs (CI、控え check-engine-entry.baseline.json より増えたら落ちる。減ったら `--head --write`。見る物 B〜F は emulator/README.md の地図。核の見分けに owners.txt の「ジン」を使うので、共通の物は「共通」のまま)。
- 動かし方・版上げ: CLAUDE.md の「動かし方」。設定 vite.web.config.ts、環境 (1440・1460・1461、Cloudflare に開発版は置かない) は Y-70・release.md ②、読み物のページ scripts/build-seo-pages.mjs。
- 更新内容 (R-11・R-12): src/data/changelog-notes.json・-en.json・changelog-popup.json → scripts/build-changelog.mjs。OK 待ち docs/pending-release.md。テスト tests/ (vitest)。
- 境目 (どの部も使う、持ち主はジン部長): src/state/craft-stage.ts (`SIM_LOCKED` = スイッチ sim、10-26 から本番も開く。手順 JSON・再生・共有は stage-replay.ts に分けた)・web-page.ts・display-currency.ts、src/services/craft-stage/share.ts・trade-search.ts、src/services/htc/patch-types.ts・src/services/money.ts。画面の挙動 src/web/ (WebApp.vue・main.ts・page.ts・boot.ts・config.ts)・src/composables/・src/utils/・web.html はデザイン部長 (10-23)。
- 部品・見た目 (デザイン部長、10-23): src/components/ (for-share/ = 両方の画面で一緒の部品の核)・src/state/for-share/・src/style.css・src/styles/、各画面の特化部品は各画面の持ち物 (地図は design/README.md)。
- エンジンの核 (types.ts・run-plan.ts・contract.ts・乱数 htc/rng.ts) は境目ではなくジン部長の持ち物 (emulator/README.md の地図)。
- 動画 (video/、旧 POE2Tube) との受け渡し (動画編集長と): 録画モード src/utils/rec-mode.ts (`?rec=1`・seed・`__rec`)、撮影 URL・`data-rec` の目印、JSON の形 (正は video/contracts/、ExileDesk 側 contract.ts・scripts/craft-stage-run.mjs)。変える時は Y-10 (両方を同じ commit で)。video/ は vite の watch・tailwind (@source not) から外してある。
- 英語: 言語の切り替え src/i18n/lang.ts (`tr`・`modText`・`nameOf`)・GLOSSARY.md はデザイン部長、ゲームのデータ *-client.json などはジン部長。
- サーバー (サーバー管理人): server/web (og-card.js・move-gate.js・wrangler*.jsonc)、server/live (README.md・src/index.ts・market.ts・logs.ts・feedback.ts・monitor.ts・migrations/)。
- 出しの記録 (管理画面の出しの帯が読む、Y-117): run.log は手で書かず `scripts/admin/release-log.mjs` で、`<版> "<中身>"` → `<版> deploy` → push の後 `<版> done <commit>` → 後片付けの最後 (印を消した後) `<版> tidy "<した事>"` (R-09。12-26 1.0.51 は tidy の行が無く帯が 87%・7/8 のままに見えた)。
- 決まりの番号: 裏方 R-07・ポップアップ R-12・要望の返事 R-20 / UI は shared-ui.md (U-xx) / 英語 Y-80〜83・U-60〜62 / 広告 Y-20〜25 / 合格 G-22・R-19 / 外の API Y-52。経緯のメモ (feedback-replies・web-english・feedback-verify-by-code・feedback-test-strategy) は記録。フックで止める物は設計図 README ⑥ (G-30 から)。
- docs: ARCHITECTURE.md・roadmap-2026-10.md・decisions/。決着済み: 設計図 docs/spec/・GLOSSARY.md。
