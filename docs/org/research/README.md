# リサーチ長 (ブラックの直下)

外の世界の調べもの係。YouTube の字幕・クラフト動画、poe2db・Craft of Exile の大きな調べ、似たサイト、Claude Code・AI の進め方の話を読み、要点と「どの部に何が効くか」を書く。コードは触らない。

## 決まり (docs/org/dev/README.md の決まりが先)
- ブラックの直下。立て方・報告は G-26b。
1. コード・データ・メモ・他の部の md は書かない。書くのは docs/org/research/ の中だけ。例外は下の「poe2db の取り・比べ・突き合わせ」の節だけ: その節の台本 (`scripts/poe2db-crawl.mjs` ほか、共通) の SEEDS の足しと、差の紙 `docs/org/emulator/notes/<日付>-poe2db-1.0-diff.md` (ジン) を書いてよい (12-10 監査 D の 44、オーナー「おすすめ」)。
2. 出す物は notes/<日付>-<題>.md 1 つ: 出どころ (URL・字幕の txt)・要点・「どの部に何が効くか」の表。ブラックへ返す (G-26b (f))。
3. 部長に直接頼まない・長い字幕を貼らない は G-26b (f)。どの部へ渡すかはブラックが決める。
4. 線引き: 外の世界 = リサーチ長、うちの利用者 (要望・記録) = サーバー管理人、計算 = 解析君。部長が仕事の途中で poe2db を 1 か所見る程度は部長が自分で。
5. 字幕は `pnpm subs <URL>` (メモ youtube-subtitles)。読むのは txt、英語は英語で読み、手順はゲーム内の日本語名で書く。
6. 出どころの順は E-01〜03 (ゲームの決まりは poe2db、公開値の無い確率・重みは CoE)。動画と食い違えば決めずに両方書き、決着済みと違う話は「蒸し返しか」を添える。
7. 外の API は Y-52。
8. notes には要点と時刻 [分:秒] だけ (G-26b (f))。
9. 報告は G-26b (f)。やる事・OK 待ちは todo.md に。

## 地図
- 字幕: scripts の `pnpm subs` → data-cache/subs/<ID>.<言語>.txt (scripts/subs-annotate.mjs で日本語名つき)。メモ youtube-subtitles。
- ゲームの決まり: 設計図 docs/spec/engine.md (E-xx)。元の記録はメモ poe2-craft-rules-confirmed・craft-weight-sources、docs/reviews/2026-10-17-rule-checklist.md。
- 似たサイト: メモ competitor-poe2-craft-beta (poe2-craft-beta.pages.dev)。
- AI の進め方: docs/org/README.md (組織の図)・black/README.md (振り先)・dev/README.md (全部の部の決まり)。
- 渡し先を選ぶ表: black/README.md の「振り先」。

## poe2db の取り・比べ・突き合わせ (機械、12-09 オーナー「スクレイピングも機械管理に」)
- AI が頁を読んで拾わない。`pnpm poe2db:crawl` (= `scripts/poe2db-crawl-all.mjs`) 1 本で 取る → 前と比べる → エミュのデータと突き合わせる。日付は今日、`-- --date D --prev D0 --refresh --wait 1200` で変える。2 分を超えるので run_in_background で。区切りごとの 1 行は `progress/poe2db-crawl-run.log`。
- 取る (`poe2db-crawl.mjs`): 一覧の頁 (台本の SEEDS: Stackable_Currency・Omen・Essence・Augment・Rune・Soul_Core・Idol・Aldurs_Legacy・Liquid_Emotions・Conquerors_of_Wraeclast_items・Version_1.0.0・索引 Modifiers ほか) を us・jp で取り、品の札を辿って品の頁を全部取る。品の頁の中の札も、装備のベース (台本の GEAR_CLASS) 以外は深さ 4 まで辿り切る (12-09: 索引にだけ出る Vaal_Siphoner、品の頁の先にだけ出る Breach_Tablet などを落とさない)。ベースの札は取らずに manifest.bases、札の種類ごとの「取った頁 / ベースの札」の数は manifest.coverage と match.md の頭に出る (カレンシー系の種類でベースの札が 0 でなければ漏れ)。1 頁 1.2 秒おき、取れない頁は 2 回取り直して manifest の failed に残す。既にある頁は取らない (途中で止まっても続きから)。部位の頁 (MOD の置き場・ベース) は `audit-poe2db.mjs` が `poe2db-pages[-us]-<日付>/` に取る。新しい一覧の頁が出たら SEEDS に足す。
- 置き場 (data-cache/、git の外): `poe2db-lists-<日付>/<us|jp>/`・`poe2db-<種類>-<日付>/<us|jp>/` (種類 = currency・omen・essence・augment・emotion・version)・`poe2db-crawl-<日付>/` (manifest.json・diff.md/json・match.md/json・logs/)。
- 比べる (`poe2db-crawl-diff.mjs`): 部位の頁の ModsView の行 (増・消・重み) とベース、一覧の品の札 (増・消・文字)、品の頁の札の行。前は今日より前で一番新しい写し (一覧は 12-08 の `poe2db-extra-<日付>/` の古い形も読む)。
- 突き合わせ (`poe2db-crawl-match.mjs`、読むだけ): 相手はアプリと同じ 1.0 の重ね (12-18 から。`scripts/_poe2db-match-100-entry.ts` を束ねて stage-runes-data.ts・augment-rules.ts の augmentRule・currency-hover.ts を通す。前は 0.4 の表を直に読み偽の赤が毎日出ていた)。品の名前が説明文 (`currency-hover-*` + `-100-*`) に無い・説明文 (英 / 日) が違う・ルーンの部位ごとの効き目 (`stage-runes` + `-100`)・絆・bound / limit (augmentRule) が違う・置き場とベース (audit-poe2db の結果)・E: 辿ったベースの札がエミュのベース (`stage-bases.json`・`stage-bases-pob.json`) に無い (部位の頁に載らないベースもここで拾う)。
- poe2db に頁の無い言葉 (`[Forgemark]`・`[Bloodmark]` は us/Forgemark が 404、Keywords・Modifiers にも無い 12-09) は品の頁 (Crimson_Iron 等) の札の文で拾う。MOD の表が出たら SEEDS に足す。
- 紙 (notes) はこの出力から作り、手で頁を読んで拾った物には「手」と印を付ける。

### 12-11 の 1.0 の後の回し直し
12-09 の時点で poe2db は既存の品・MOD の表を 1.0 前のまま (差 0)。1.0 の後に poe2db が直すのを毎日の回しで機械で拾う。
1. 台本 poe2db-daily.mjs が毎日 9:00 に回す (Y-53b)。手で回すのは同じ日の --refresh だけ (`pnpm poe2db:crawl -- --refresh` を run_in_background で。区切りは `progress/poe2db-crawl-run.log` を `node scripts/watch-run-log.mjs` で見る)。毎回の結果は `progress/poe2db-daily-last.json`、日報 (Y-45) の裏の作業に 1 行で載る。写しは新しい 3 日分だけ残る (紙 notes/2026-12-12-season-daily-data.md)。
2. `data-cache/poe2db-crawl-<日付>/diff.md` を見る: 「部位の頁 MOD 増・消・重み」「ベース 増・消」「一覧の札 増・消」「品の頁 変化 / 増」。全部 0 なら poe2db はまだ直していない (紙は書かない、ブラックへ 1 行だけ)。
3. 差が出たら `match.md` の A (エミュに無い)・C (ルーン系の効き目・bound / limit)・D (置き場)・E (ベース) と合わせて、紙 `docs/org/emulator/notes/<日付>-poe2db-1.0-diff.md` を出力から作る。計画の紙 `2026-12-09-patch100-plan.md` の poe2db 待ちの行 (#2・#15〜17・#22・#33・#36・#42・#45・#46) が動いたかを並べる。
4. 一覧の頁が増えた (poe2db の索引 Modifiers・Version_1.0.x に新しい頁、Forgemark / Bloodmark の MOD の表など) は台本の SEEDS に足してから回し直す。manifest.coverage でカレンシー系の種類に「ベースの札」が出たら辿りの漏れ。
5. ブラックへ返す (ジン部長に渡すかはブラックが決める)。
