# poe2db 2026-12-13 → 2026-12-14 の差をエミュに照らした決め (2026-12-14、毎朝の予定のタスク、Y-53c)

差の置き場 = `data-cache/poe2db-crawl-2026-12-14/diff.md` (突き合わせ = 同じ所の `match.md`、前の回 = `poe2db-crawl-2026-12-13/`)。
同じ日の手の紙 `2026-12-14-poe2db-diff.md` (ジン部長) は 12-13 の回の物。これは 12-14 の回。差 448 = 部位の頁 us 増 309・消 6、jp 増 120・消 9、品の頁の変化 4、一覧の札 0。
本番はスイッチ client100 が有効 (E-10) なので、MOD は `htc/db-100.json`、ベースは `htc/client-100-bases.json` (無い物は 0.4 の `craft-stage/stage-bases.json`)、説明は `currency-hover-100-ja/en.json` で照らした。us と jp が食い違う時は us を正 (12-14 の決め)。

## 1. 決め (1 物 1 行、出どころの頁)

| 物 | 決め | 理由 (照らした物) | 出どころの頁 |
|---|---|---|---|
| us の部位の頁 42 枚 (アミュレット・ベルト・鎧・靴・手袋・兜・指輪・槍・スタッフ・タリスマン・両手メイス・両手剣・杖ほか) に、ブラッドマークの MOD (系統 `bloodmark`・サフィックス・Lv65・名前 of Blood・重み 1) が 185 段増えた (例: アミュレット「Grants Skill: Unleash」、ベルト「+1 Charm Slots」、指輪「(5—10)% increased Reservation Efficiency of Skills」、トラップに 2) | 直さない (オーナーの決め、3 の問い 1) | 12-14 の答え「ブラッドマークの専用の MOD の確定は中身が出るまで待つ」(emulator/todo.md の ③、紙 `2026-12-14-marks-nekogotatsu.md` の 4) の「中身」が今日 us に出た。エミュは今、一般のサフィックス + 仮ブラッド MOD 10 個 (重み 1000 ずつ) の混ぜ引き (E-43)。部位ごとの専用の表に替えるのは新しい MOD を足す事で、自動の直しの外 (Y-53c)。重みは全部 1 (未公開) | us/Amulets ほか 42 枚 |
| us/Traps の頁に 120 段増えた (両手武器の形の normal 94・desecrated 6・corrupted 9・corruption_upgrade 9・bloodmark 2、重み全部 1)。jp/Traps も normal の 120 段が増え、IgniteChanceIncrease・FreezeDamageIncrease・ShockChanceIncrease の Lv15・30・45 (9 段) が消えた | 直さない (待つ) | 増えた物は物理ダメージ・命中・アタックスピード・リーチなど両手武器の頁と同じ並びで、重み 1 (未公開)。猫ごたつさんの要望 (12-12「トラップの MOD は DB 側が間違っているので参照しないで」) と合い、poe2db の表示の誤りの見立て。jp の消えた 9 段は 12-14 にエミュから外し済みの 3 系統 (手の紙 `2026-12-14-poe2db-diff.md`)で、jp が us に追いついただけ (直す物無し) | us・jp/Traps |
| us の手袋の頁 6 枚の marksman「of the Hunt」(IncreaseSocketedGemLevel Lv65) の文が空になった (消 6 + 増 6 = 同じ段) | 直さない (一覧の作りの変化) | 段・レベル・重みは同じで、poe2db の文だけ抜けた。エミュの文は変えない | us/Gloves_dex ほか 5 枚 |
| (a) 消えた 1.0 の新しい MOD の段 | 直さない (無い) | `_db-100-drop-gone.mjs --cache data-cache/poe2db-pages-us-2026-12-14 --dry` = 外す MOD 0・段 0。match.md の置き場 us「こちらだけ」は 134 → 2 (12-14 の手の直しが効いた) | us の部位の頁 57 枚 |
| 品の頁: Pelage Targe・Mammoth Targe (と Runeforged の 2 品) に「Requires: Level 8 / Level 65」が出た | 直さない (既に合う) | 2 品は `client-100-bases.json` に無く、0.4 の `stage-bases.json` が Lv8・Lv65 で同じ。能力値の要求も前から同じ | us/Pelage_Targe・Mammoth_Targe・Runeforged_* |
| match.md のほかの節 | 直さない (12-13 と同じ) | 12-13 の match.md との差は、上のタージ 4 行と置き場の数 (jp の無い系統 56 → 206 = トラップの増えた物、us 53 → 74・こちらだけ 134 → 2) だけ。一覧の頁・説明の文 (c) の変化は 0 | match.md |

まとめ: 直したデータは 0。オーナーへの問い 1 (ブラッドマーク)。

## 2. 直した物

無し (直してよい 3 つ (a) 消えた段・(b) ベースの数・(c) 説明の文 に当たる物が無かった)。

## 3. オーナーへの問い

1. **ブラッドマークの MOD を poe2db us の部位ごとの表 (185 段) に替えるか**: 12-14 に「中身が出るまで待つ」とした中身が出た。案 (a) ジン部長が部位ごとの専用の表に替え、仮ブラッド MOD 10 個をやめる (重みは全部 1 = 未公開なので、表の中は同じ重みの仮置き。確定で専用の MOD が付くか (猫ごたつさんの 4) は別に決める) (b) 重みが出るまで待つ。
   - **答え (オーナー 12-14「表に替える」)**: (a)。ジン部長が取り込む (emulator/todo.md)。

## 4. ほかの部へ (渡し先はブラック)

- **ジン部長**: 3 の問いの答えが (a) なら、185 段の取り込み (新しい MOD を足すので手の作業)。
- **リサーチ長 (台本の持ち主)**: us・jp/Traps の頁が両手武器の MOD を重み 1 で出している。poe2db の表示の誤りの見立てで、戻るまで毎日の差に出続けるかもしれない。

## 確かめた物

- 外の正解との照らし: poe2db の差 (`diff.md`・`match.md` の 12-13 と 12-14)、`_db-100-drop-gone.mjs --dry` (us 12-14 の写し)、エミュの `client-100-bases.json`・`stage-bases.json`・`db-100.json` を node で読んだ。
- 見張り: 直した物が無いので回していない。
- 画面: 見ていない。テストは回していない (G-26d)。
