# アプリ部長 のやる事

決まりの正は docs/spec/app.md (A-xx、D 節 = ヴァールの天秤はジェム部長)。12-21 の洗い出しの全部は共有メモ (side-session-notes/local_9865418d…/app-head-currency.md・app-head-history.md・app-head-vaal-settings.md)。

## やる事
- v1.0.29 を出す (poe.ninja への乗せ替え 2b183e86c・分類 c689da147 の後)。オーナーがアプリで黄色の帯 (取れなかった分類) が出ないかを見てから (ブラック 12-21)。種類の名前 10 個 (Fragments・UncutGems・LineageSupportGems・Idols・Runes・Ritual・Expedition・Delirium・Breach・Verisium) は推測。
- 取引履歴 #5: `session_value` (src-tauri/src/trade_history.rs) を spawn_blocking にそろえる。呼ぶ所が market_flow (commands.rs・sweep/inner.rs、ジェム部長の持ち物) の async の中にもあるので、ジェム部長と組む。
- ⑦ の A-60〜A-65 のうちアプリ部長の物 (A-63・A-64 = 取引履歴)。A-60・A-61 はジン部長へ。
- カレンシーランキングの画面: B13・B14・B17〜B19 (値と分類はジン部長の持ち物、画面の外枠だけ)。
- 取引履歴: #3・#4 (A-64)・#10・#12・#13 (A-63)・#18・#20・#22。
- 設定: 下調べの 13 (アプリで使わない画像の束)・27〜31 (Web と共有のファイル)。

## 渡した物 (12-21、持ち物の付け替え 1d209b40e。引き継ぎは共有メモ app-head-handover.md)
- 相場 (ランキングの値と分類・相場ストア・段 3 の B と C = Web の土台、足し 17) → ジン部長。
- ヴァールの天秤 (D 節・F = 計算の共有・P1 に合わせた A-3x の言い直し・下調べの 6〜9) → ジェム部長。

## 閉じた物
- 段 1 の紙と見張り 1〜10 (ブラック e7b6f2ebf)・4 画面のバグ (cff34c355)・リーグは今のリーグだけ (01f19fa48)。
- 段 3 の案 (notes/2026-12-21-web-ranking-plan.md) はオーナーの「おすすめで」。A (poe.ninja、2b183e86c)・E (分類、c689da147) は作った。
