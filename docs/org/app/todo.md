# アプリ部長 のやる事

決まりの正は docs/spec/app.md (A-xx)。12-21 の洗い出しの全部は共有メモ (side-session-notes/local_9865418d…/app-head-currency.md・app-head-history.md・app-head-vaal-settings.md)。

## やる事
- 取引履歴 #5: `session_value` (src-tauri/src/trade_history.rs) を spawn_blocking にそろえる。呼ぶ所が market_flow (commands.rs・sweep/inner.rs) の async の中にもあるので一緒に。
- ⑦ の A-60〜A-65 (1.0 で確かめが要る物・オーナーの選び)。A-60・A-61 はジン部長へ。
- カレンシーランキング: B3 (共有の辞書 currencies-ja.ts が古い辞書を先に引く。表はアプリ側でカードの名前を先にしたので画面は合う、辞書の順はジン部長へ)・B13・B14・B17〜B19。
- 取引履歴: #3・#4 (A-64)・#10・#12・#13 (A-63)・#18・#20・#22。
- 天秤・設定: 下調べの 6〜9 (A-60〜A-62)・13 (アプリで使わない画像の束)・27〜31 (Web と共有のファイル)。
- 共通の持ち物で残した物: gem-base-source.ts・gem-spirit.ts (持ち主は「共通」、直すならその持ち主へ)。
- v1.0.29 を出す (poe.ninja への乗せ替え 2b183e86c の後)。出す前に、種類の名前 10 個 (Fragments・UncutGems・LineageSupportGems・Idols・Runes・Ritual・Expedition・Delirium・Breach・Verisium) が取れるかをアプリで見る (取れなければ黄色の帯)。
- 済み: 分類をコンテンツごとに (c689da147)。
- 段 3 の B (サーバーが 1 時間に 1 回 poe.ninja を取る) はサーバー管理人と。Web のランキング (タブ「相場」・スマホも)。

- poe.ninja への乗せ替え (段 3 の案 A・B) が済んだらブラックへ知らせる。デザイン部長の Web のヴァールの天秤 (src/views/vaal-web/) はそれを待って始める (12-21 の頼み)。
- 売値の口の差し替え (案 F の 2): useGemCorrupt が売値の出どころを引数で受ける形に。

- 12-21 持ち物の付け替え: 相場 (ランキングの値と分類・相場ストア・server/live の market.ts) はジン部長、ヴァールの天秤はジェム部長へ。引き継ぎは共有メモ app-head-handover.md。アプリ部長に残るのは外枠・設定・取引履歴・アプリのリリース。

## OK 待ち
- 段 3 の案 (カレンシーランキングを Web へ) = notes/2026-12-21-web-ranking-plan.md。オーナーの答えの後に設計図を書く

## 閉じた物
- 段 1 の紙と見張り 1〜10 (ブラック e7b6f2ebf)・4 画面のバグ (cff34c355)・リーグは今のリーグだけ、下調べ 16 も (01f19fa48)。
