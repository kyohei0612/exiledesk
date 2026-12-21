# アプリ部長 のやる事

決まりの正は docs/spec/app.md (A-xx)。12-21 の洗い出しの全部は共有メモ (side-session-notes/local_9865418d…/app-head-currency.md・app-head-history.md・app-head-vaal-settings.md)。

## やる事
- 取引履歴 #5: `session_value` (src-tauri/src/trade_history.rs) を spawn_blocking にそろえる。呼ぶ所が market_flow (commands.rs・sweep/inner.rs) の async の中にもあるので一緒に。
- ⑦ の A-60〜A-65 (1.0 で確かめが要る物・オーナーの選び)。A-60・A-61 はジン部長へ。
- カレンシーランキング: B3 (共有の辞書 currencies-ja.ts が古い辞書を先に引く。表はアプリ側でカードの名前を先にしたので画面は合う、辞書の順はジン部長へ)・B13・B14・B17〜B19。
- 取引履歴: #3・#4 (A-64)・#10・#12・#13 (A-63)・#18・#20・#22。
- 天秤・設定: 下調べの 6〜9 (A-60〜A-62)・13 (アプリで使わない画像の束)・16 (リーグをまたぐ覚え)・27〜31 (Web と共有のファイル)。

## OK 待ち
- 見張り・登録の書き換え (G-48 の印が要る物) と段 1 の紙の commit はブラックへ = notes/2026-12-21-guard-ask.md
- 段 3 の案 (カレンシーランキングを Web へ) = notes/2026-12-21-web-ranking-plan.md。オーナーの答えの後に設計図を書く

## 閉じた物
