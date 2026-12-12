# 1.0 の新シーズンの毎日のデータ — poe2db の毎日の差と、相場のリーグ (2026-12-12、リサーチ長の手伝い A)

頼み: ① `pnpm poe2db:crawl` を 1 日 1 回ひとりでに回し、差が 0 なら黙り、差があれば知らせる台本と、登録・設計図の案。② シミュの値段・トレードの相場が新シーズン (1.0 のリーグ) を指しているかを全部洗う。
src/・server/・docs/spec/・メモは書いていない。予定のタスクは登録していない。commit していない。

## 出どころ
- 1.0 のリーグ名: poe-vault「Conquerors of Wraeclast in the Path of Exile 2 1.0 Patch Notes」 https://www.poe-vault.com/poe2/news/conquerors-of-wraeclast-in-the-path-of-exile-2-1-0-patch-notes-challenge-rewards-hardcore-and-ssf-leagues — リーグ名は **Conquerors of Wraeclast**、12-11 に 1.0 と一緒に開始。Standard・Hardcore・SSF の版がある。
- 開始の時刻: dotesports https://dotesports.com/path-of-exile/news/path-of-exile-2-conquerors-of-wraeclast-league ほか (12-11 11:00 PST = 12-12 04:00 JST)。公式のお知らせの頁そのものは読んでいない (検索の要約と poe-vault)。
- うちのサーバーの /boot.json (12-12 09:43 JST に 1 回だけ読んだ): `market.league = "Conquerors of Wraeclast"`、`market.at = 2026-12-12T00:00:54Z` (09:00 JST、読んだ時点で 0.7 時間前)、品 1338。poe2scout の一覧の IsCurrent は `Conquerors of Wraeclast` と `HC Conquerors of Wraeclast` だけ (古い Fate of the Vaal・Rise of the Abyssal・Dawn of the Hunt などは IsCurrent false)。
- 本番の相場の控え https://exiledesk.com/market-fallback.json (同じく 1 回): `league = "Conquerors of Wraeclast"`、`at = 2026-12-12T00:15:13Z` (v1.0.3 の出しの時に作った物)。
- poe2scout・poe.ninja・公式トレードの API は叩いていない (Y-52・Y-42b)。

## 1. poe2db の毎日の差 — 台本 `scripts/poe2db-daily.mjs` (作った)

### 動き
1. `scripts/poe2db-crawl-all.mjs` をそのまま呼ぶ (1 頁 1.2 秒おきのまま。12-11 の実績で 40 分ほど、1 日の写しは data-cache に 50MB ほど)。
2. `data-cache/poe2db-crawl-<日付>/diff.json` の tot を足す: 部位の頁 jp・us (MOD 増・消・重み・ベース 増消・今だけ / 前だけの頁)、一覧の札 (増・消・文字の変化)、品の頁 (変化・増・消)。`manifest.json` の取れなかった頁・無い頁と、`logs/5-match.log` の突き合わせの 1 行も添える。
3. 相場のリーグ: うちの `/boot.json` だけを読む (外は叩かない)。拾う物 = market.league が前の回と変わった (控え `progress/poe2db-daily-state.json`)・market.at が 3 時間より古い・IsCurrent の HC でないリーグが 1 個でない・market.league が IsCurrent でない・品 0。
4. 差の合計 0 で相場にも何も無ければ `progress/poe2db-daily.log` に 1 行だけ (黙る)。何かあれば同じ 1 行と `progress/poe2db-daily-notice-<日付>.md` (要約・diff.md と match.md の置き場・次の手 = README の「12-11 の回し直し」の 3・4)。前の写しと比べられない (noPrev)・取れなかった頁がある・diff.json が無いも「知らせ」に入れる (次の日の差が膨らむ / 黙ったまま見落とすのを避ける)。
5. `--dry` = 知らせのファイルと控え (state) を書かず、要約を画面に出すだけ。`--no-crawl --date D` = 取らずに既にある写しを読むだけ (試し用)。`--no-market` = 相場を見ない。鍵は使わない。progress/・data-cache/ は git の外。
6. **Discord へは流さない** (12-12 決まった: 知らせは 9:00 の日報の裏の作業の 1 行)。毎回 `progress/poe2db-daily-last.json` を書き、取りが exit 0 で diff.json がある回の後に古い写しを消す (下の「決まった事」)。

### 試しの結果 (実際に回した)
- `--dry --no-crawl --date 2026-12-11` (既存の写し): 差の合計 9427 (jp MOD +2211 −1915 重み 4・us +2306 −2010・一覧の札 +219 −70 文字 15・品の頁 変化 417 増 231 消 23)、相場 = Conquerors of Wraeclast 0.8 時間前 → 「知らせ」の中身を画面に出しただけ。
- `--dry --no-crawl --date 2026-12-09 --no-market`: 差の合計 0 だが、品の頁の前の写しが無い (前無し 1396)・一覧の前無し 34 → 「比べられない」で知らせに倒れた (黙らない)。
- `--dry --no-crawl --date 2026-12-01`: diff.json が無い → 知らせに倒れた。
- 「差 0 で黙る」の道は、差 0 かつ比べられる写しが手元に無いので実物では通っていない (コードを読んだだけ)。
- 12-12 の取り (`node scripts/poe2db-daily.mjs --dry`、取りは本物、09:46 に裏で立てた): この紙を閉じた 09:50 の時点で us の品の頁 100 / 756 (40 分ほどかかる)。終わりの要約は `progress/poe2db-daily-2026-12-12-dry.out` の最後と `progress/poe2db-daily.log` に出る。途中で止まった時は同じコマンドで続きから取る (既にある頁は取らない)。**取りかけのまま放ると、明日の比べの「前」がこの半端な写しになり差が膨らむ** ので、止まっていたら続きを回すか data-cache の 12-12 の写しを消す。→ 10:27 に exit 0 で済んだ (差 74、相場 Conquerors of Wraeclast 0.4 時間前)。
- 仕上げの後 (11:23、取りも消しもしていない): `node scripts/poe2db-daily.mjs --dry --no-crawl --date 2026-12-12` → 差 74、`日報の 1 行: poe2db ○ 差 74 (12-12、progress/poe2db-daily-notice-2026-12-12.md)`、消す物 10 個 163.2MB (`poe2db-pages[-us]-` と `poe2db-audit[-us]-` の 2026-12-08・2026-11-09・2026-10-24)、残す日付 12-12・12-11・12-09。`--keep 1` では残す 12-12・守る 12-09・12-11 (消す物は同じ 10 個)。`--date 2026-12-01 --no-market` → `poe2db × (12-01 diff.json が無い、…)`・写しの消しはしない。dry なので last.json は書いていない。

### 決まった事 (12-12 オーナーの決め・リサーチ長の決め、台本に入れた)
- **回す時刻 = 毎日 9:00**。Windows のタスクスケジューラで台本だけ (下の案 1 の形、時刻は 9:00)。登録はリサーチ長がする (手伝いは登録していない)。
- **知らせ = 9:00 の日報 (Y-45、サーバー管理人の予定のタスク) の「裏の作業」の 1 行**。Discord へ直には流さない (案 A)。
- **日報の読み方** (リサーチ長): 台本も日報も 9:00 なので、日報は `progress/poe2db-daily-last.json` の「済んでいる一番新しい回」をその日付つきで載せる (ふつうは前の日 9:00 の回 = 1 日遅れ)。`finishedAt` が 48 時間より古い・`ok` が false (落ちた・取りの exit が 0 でない・diff.json が無い・取れなかった頁がある)・`running` が 3 時間より前から残っている (タスクスケジューラに止められた) 時は ×。
- **写しは 3 日分だけ残す** (`--keep 3`)。
- **last.json**: 毎回 (`--dry` 以外) 終わりに書く。始めに前の回の中身へ `running: { date, startedAt }` を足し、終わり・落ちた時に書き直す (running が消える)。形:
  ```json
  { "date": "2026-12-12", "finishedAt": "2026-12-12T00:41:00.000Z", "finishedLocal": "12-12 09:41", "ok": true,
    "crawlExit": 0, "diffTotal": 74, "failedPages": 0, "cantCompare": false,
    "market": { "league": "Conquerors of Wraeclast", "ageH": 0.4, "items": 1338, "alerts": [] },
    "notice": "progress/poe2db-daily-notice-2026-12-12.md", "line": "poe2db ○ 差 74 (12-12、progress/poe2db-daily-notice-2026-12-12.md)" }
  ```
  (crawlExit は --no-crawl の時 null、diffTotal・failedPages は diff.json が無い時 null、notice は知らせの無い日 null、落ちた時は error を足す)
- **日報に載せる 1 行 `line`** の形:
  - 差 0 で何も無い: `poe2db ○ (12-12 差 0)`
  - 差がある・比べられない所がある・相場に ⚠: `poe2db ○ 差 74 (12-12、progress/poe2db-daily-notice-2026-12-12.md)` (相場に ⚠ があれば `差 74・相場 ⚠ 1`)
  - 取れなかった頁・取りの exit が 0 でない・diff.json が無い・台本が落ちた: `poe2db × (12-12 取れなかった頁 3、progress/poe2db-daily-notice-2026-12-12.md)`
- **写しの消し**: 取りが exit 0 で diff.json がある回の後だけ。消す名前は crawl-all が作る物だけ = `poe2db-lists-<日>`・`poe2db-<種類>-<日>` (種類は poe2db-crawl.mjs の SEEDS から毎回読む: currency・omen・essence・augment・emotion・version)・`poe2db-crawl-<日>`・`poe2db-pages-<日>`・`poe2db-pages-us-<日>` (audit-poe2db)・`poe2db-audit-<日>.json`・`poe2db-audit-us-<日>.json`。新しい日付 3 つと、守る日付は消さない。log に「写しの消し: N 個 ○MB・残す日付・守る日付」の 1 行。
  - 守る日付 (台本の PROTECT_DATES、毎回 scripts/ の .mjs・.json の名指しも足す): **2026-12-09** (data-all.mjs の build-db-100 `--prev poe2db-pages-us-2026-12-09` = 1.0 前の控え)・**2026-12-11** (check-all.mjs・check-poe2db-100・check-currency-db-100・build-db-100・build-db-100-bases・build-marks-db-100 の `poe2db-pages-us-2026-12-11`・`poe2db-currency-2026-12-11`。src の db-100.json・client-100-bases.json・marks-db-100.json の出どころ)。今回の比べの「前」の日付 (diff.json の prev) と今日も消さない。
  - 見ない (消さない) 物: `poe2db-sources-*`・`poe2db-mechanism-*`・`poe2db-extra-*` (crawl-diff が古い形の一覧として読む)・`poe2db-marks-*`・`poe2db-weapons-*`・`poe2db-runeforged-*`・`poe2db-recheck-*`・日付の無い `poe2db-pages`・`poe2db-pages-us` ほか、名前の終わりに日付の後ろが続く物 (`-night`・`.out`・`.log`)。tidy-local.mjs は data-cache を見ていない (12-12 grep)。

### 予定のタスクの登録の案 (経緯。決まりは上、時刻は 9:00 に決まった)
今の ExileDesk の予定のタスクは Claude の予定のタスク (`~/.claude/scheduled-tasks/exiledesk-morning-report`・`exiledesk-daily-weekly-items` の SKILL.md) で、Windows のタスクスケジューラには無い。2 つの案:
- 案 1 (おすすめ): Windows のタスクスケジューラで台本だけ回す (AI が要らない・40 分待つだけなので)。毎日 ~~07:30~~ → **9:00 に決まった** (12-12 オーナー。PC が点いていなければ点いた時に回る)。下の登録の形は時刻を 9:00 にした物 (登録はリサーチ長)。
  ```powershell
  $a = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -WindowStyle Hidden -Command "node C:\Users\kyohei\ExileDesk\scripts\poe2db-daily.mjs"' -WorkingDirectory 'C:\Users\kyohei\ExileDesk'
  $t = New-ScheduledTaskTrigger -Daily -At 09:00
  $s = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 2) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  Register-ScheduledTask -TaskName 'ExileDesk poe2db-daily' -Action $a -Trigger $t -Settings $s
  ```
  (窓がちらつくのが嫌なら -WindowStyle Hidden でも一瞬出る。気になれば wscript の包みにする)
- 案 2: 前例と同じ Claude の予定のタスク `exiledesk-poe2db-daily` (07:30、SKILL.md は「台本を run_in_background で 1 回・直さない・poe2db を手で読まない・終わったら progress/poe2db-daily.log の最後の 1 行を報告」)。AI の枠を毎日 1 本使う。
- どちらでも、9:00 の日報 (`exiledesk-morning-report` の段 C) が `progress/poe2db-daily-notice-<今日>.md` を読み、在れば「裏の作業」の行に「poe2db ○ / × 差 N」を載せる (下の行き先の案 A)。

### 知らせの行き先の案 (経緯。案 A に決まった 12-12)
頼みの案は #日報・報告 (REPORT_WEBHOOK) だったが、今の決まりと 3 つ当たる:
- Y-45: #日報・報告 は「毎朝の AI の評価と見解の全文だけ」(例外はお題の 1 通だけ)。poe2db の差の通を足すと例外が増える。
- Y-90: 鍵は wrangler の secret だけ、手元に置かない → 手元の台本が webhook を直に叩けない。前例 (post-ai-review.mjs) は D1 `ai_review` に置いて Worker の `/ai-review/flush` が流す形。
- Y-96: 本番の D1 の書き換えは日課の一覧 (daily-roll・daily-fetch-home・post-ai-review) の外は印が要る → 新しい台本が D1 に置くなら一覧に足す要。
- 案 A (おすすめ、決まりの足しが一番小さい): 台本はファイルだけ。9:00 の日報が読んで Y-45 の「裏の作業」の 1 行に「poe2db」を足す (差がある日は × で「⚠ 裏の作業」に diff.md の置き場)。設計図は Y-45 の並びに 1 語足すだけ。server/ は触らない。
- 案 B: D1 に新しい置き場 (例 `notice` の表) と Worker の flush を足し、REPORT_WEBHOOK で 1 通 (Y-45 の例外に足す・Y-96 の日課に足す・server/live の直し = サーバー係)。
- 案 C: 別のチャンネル・別の webhook の secret (例 `RESEARCH_WEBHOOK`、Y-90 の一覧に足す) で B と同じ道。#日報 を汚さない。

### 設計図の行の案 (書き換えていない、G-20)
- `docs/spec/system.md` の Y-53 の下に **Y-53b** (Y-52 の 2 つ目の例外): 「poe2db の毎日の写し: 家の PC の Windows のタスクスケジューラ (`scripts/poe2db-daily.mjs`、毎日 9:00) だけが 1 日 1 回 poe2db を取る (1 頁 1.2 秒おき・2 回の取り直しまで)。前の写しとの差 (diff.json) が 0 で相場 (/boot.json) に何も無ければ黙り、あれば `progress/poe2db-daily-notice-<日>.md` を書く。毎回 `progress/poe2db-daily-last.json` を書き、9:00 の日報の裏の作業 (Y-45) がその line を載せる (済んでいる一番新しい回、48 時間より古い・落ちた・取れなかった頁は ×)。鍵は使わない、D1・KV に書かない。写しは data-cache に新しい 3 日分まで (台本・src が名指しで読む日付は残す)」。
- 同じ紙の Y-45 の「裏の作業」の並びに「poe2db の毎日の差 (Y-53b、progress/poe2db-daily-last.json の line)」を足す。
- Y-52 の「スキンの poe2db 取り直しは 1 日 1 回まで」に「毎日の写し (Y-53b) は別枠」を足すか、合わせて 1 日 1 回にするかを決める。
- docs/org/research/README.md の「12-11 の 1.0 の後の回し直し」の 1 は直した (12-12、「台本 poe2db-daily.mjs が毎日 9:00 に回す (Y-53b)。手で回すのは同じ日の --refresh だけ」)。

### 気をつける所
- 写しは 1 日 50MB ほど増える → 新しい 3 日分 + 守る日付だけ残す (上の「決まった事」)。tidy-local.mjs は data-cache を見ていないので当たらない。
- 守る日付は名指しの台本が次の日付へ移ったら外れる (PROTECT_DATES は手で書いた一覧なので、12-09・12-11 を読む台本が無くなったら一覧から消す)。scripts/ の名指しは毎回 grep で足すが、src の JSON は見ていない (src の JSON は出どころの文に日付を書くだけで、写しを読まない)。
- 1 日取れなかった頁があると、次の日の比べで「消 / 増」に化ける。取れなかった頁 > 0 は知らせに入れた。
- 3-mods-check は控えに無い食い違いで exit 1 を返すが、crawl-all は exit を見ない (今のまま)。毎日の台本は diff.json の有無と crawl-all の exit だけ見る。

## 2. シミュの値段・トレードの相場のリーグ — 新シーズンを指すか

コードを読んだ物。古いリーグの名前を手で書いた所は src・server/live に無い (Fate of the Vaal 等は src-tauri の説明の例と i18n のユニークの名前だけ)。

| 取り先 | 置き場 | リーグの決め方 | 新シーズンを指すか |
|---|---|---|---|
| サーバーの相場 (毎時) | server/live/src/market.ts:18・22-32 | poe2scout `/poe2/Leagues` の IsCurrent かつ "HC" で始まらない最初の物 (`pickCurrent`) | 指す。/boot.json で Conquerors of Wraeclast を確かめた (09:00 JST の取り) |
| 画面の相場の店 | src/state/market-store.ts:25-27・40-55・148 | /boot.json の leagues に同じ pickCurrent。取れなければ poe2scout の中継。取引所のリーグ `tradeLeague` = 同じ物、無ければ "Standard" | 指す (/boot.json に従う) |
| ビルドの時の控え | scripts/build-market-fallback.mjs:12-16 → src/web/boot.ts:24 | ビルドの時に同じ選び方で 1 回 | 指す。本番の market-fallback.json は Conquerors of Wraeclast (v1.0.3 の出し、12-12 09:15 JST)。**1.0 の開始より前に出した版の控えは古いリーグ** だった (今は上書き済み) |
| シミュ・HTC の値段 | src/services/htc/prices.ts:136・148 | marketStore.league をそのまま | 指す |
| ビルドコピーのユニークの値段 | src/services/build-copy/prices.ts:30 | marketStore.league → poe.ninja (ninja-economy.ts:69 で "Hardcore X" → "HC X") | 指す (league は相場の店に従う)。poe.ninja 側の名前の合い方は叩いていないので未確認 |
| 取引所の URL・自動の値付け | src/services/trade2/league.ts・auto-price.ts:137・pricing.ts:31、呼び手は pob-check/trade-links.ts:45 ほか | 呼び手が tradeLeague を渡す。ninja の snapshot 名からは snapshotNameToTradeLeague ("conquerors-of-wraeclast" → "Conquerors of Wraeclast") | 指す (手書きの名前無し) |
| craft-v2 (アプリ) | src/services/craft-v2/types/options.ts:32・runner.ts:43、src/state/craft-v2/fetch.ts:85-89 | poe.ninja の economyLeagues[0] (Tauri) | アプリだけ (G-07)。poe.ninja の並び次第、未確認 |
| market-flow (アプリ) | src/services/market-flow.ts:45 | 呼び手が渡す。Tauri の時だけ | アプリだけ |
| デイリーの週の取得 | server/live/src/ninja/fetch.ts:80-88・job.ts:141、scripts/daily-fetch-home.mjs | env NINJA_LEAGUE (wrangler.jsonc に無し) → economyLeagues[0] | 決め方は自動。ただし下の「気づいた事」 |
| 再生の控え | src/state/stage-replay.ts:67 | league は marketStore から。`patch: "0.5.0"` が手書き | league は指す。patch の札が古い (値段には効かない) |

### 直す案
- 値段・相場の所に「古いリーグを手で書いた」直しは要らない。
- 小さな案 (持ち主の部へ、自分では直していない):
  1. src/state/stage-replay.ts:67 の `patch: "0.5.0"` — 1.0 の後の再生の控えに古い版の札が付く。持ち主 (エミュ / 画面) が 1.0.0 にするか、版の札を 1 か所から引くか決める。
  2. pickCurrent が 3 か所に同じ式で書かれている (server/live/src/market.ts:18・src/state/market-store.ts:25・scripts/build-market-fallback.mjs:13)。次のリーグの切り替えで poe2scout が新旧の 2 つを IsCurrent にした時、一覧の順の先頭が選ばれる。今は 1 個だけなので問題無し。毎日の台本で「IsCurrent が 1 個でない」を拾うようにした。
  3. 1.0 の開始 (12-12 04:00 JST) から poe2scout が IsCurrent を切り替えるまでの間、値段は前のリーグの物だった筈 (今は確かめようが無い。/boot.json の at・league の記録が無いので)。次のリーグからは毎日の台本の state で切り替わった日が残る。

### 相場の差の見張り (作った、1 の台本に同居)
- 毎日の台本が /boot.json の market.league を `progress/poe2db-daily-state.json` と比べ、変わったら知らせ。market.at が 3 時間より古い・IsCurrent が 1 個でない・品 0 も知らせ。外は叩かない。
- 1 日 1 回なので、毎時の cron が数時間止まった程度は拾えないことがある (毎朝 9:00 の 1 点)。サーバーの異常は 9:00 の日報の段 C が別に見ている。

## 気づいた事 (頼みの外、読んだだけ)
- 本番 D1 の `ninja_job` (SELECT で読んだだけ) の最新 2 行 = 週 2026-12-07・2026-11-30 がどちらも `state = failed`・league null・`errors = index-state: snapshotVersions が無い、形が変わった可能性` (server/live/src/ninja/fetch.ts:85)。poe.ninja の index-state の形が変わったか、Workers 時代の失敗の行かは分からない。次の日曜 (12-13 16:05) の家の PC の取りで同じなら、デイリーの週の取得が新リーグで動かない。デイリー部長へ。

## どの部に何が効くか
| 部 | 効く事 |
|---|---|
| ジン部長 (エミュ) | poe2db の差が毎日 diff.md・match.md で出る (12-11 の差 9427 はまだ紙になっていない筈、README の手順 3)。 |
| サーバー係 | 知らせの行き先の案 B・C を選んだ時の server/live の足し。/boot.json の market.at の見張り。 |
| デイリー部長 | ninja_job の failed 2 週 (上)。 |
| エミュ / 画面 | stage-replay の `patch: "0.5.0"`。 |
| ブラック | 設計図 Y-53b・Y-45 の足しの案 (上)。登録 (9:00、タスクスケジューラ) はリサーチ長。 |
| サーバー管理人 | 日報の裏の作業に poe2db の 1 行 (下の「サーバー管理人へ渡す文の案」)。 |

## 決まった (12-12、元は質問)
1. 予定のタスク → Windows のタスクスケジューラで台本だけ (案 1)、毎日 9:00。登録はリサーチ長。
2. 知らせの行き先 → 9:00 の日報の裏の作業の 1 行 (案 A)。Discord へ直に流さない。日報は済んでいる一番新しい回 (ふつう前の日の回) を日付つきで載せ、48 時間より古い・落ちた・取れなかった頁は ×。
3. 写し → 新しい 3 日分 (`--keep 3`)。台本・src が名指しで読む日付 (12-09・12-11) は残す。
4. Y-52 の「取り直しは 1 日 1 回まで」と毎日の写しの枠 → まだ決まっていない (設計図の Y-53b の案と一緒にブラックへ)。

## サーバー管理人へ渡す文の案 (日報の予定のタスクの中身 ~/.claude/scheduled-tasks/ は書き換えていない)
> 9:00 の日報 (Y-45) の「裏の作業」の並びに poe2db の 1 行を足してください。
> 1. 読む物: `C:\Users\kyohei\ExileDesk\progress\poe2db-daily-last.json` (台本 scripts/poe2db-daily.mjs が毎日 9:00 に回り、終わりに書く。日報と同じ 9:00 に始まるので、日報が読むのは「済んでいる一番新しい回」= ふつう前の日の 9:00 の回)。
> 2. 載せる文: その `line` をそのまま (例 `poe2db ○ (12-12 差 0)`・`poe2db ○ 差 74 (12-12、progress/poe2db-daily-notice-2026-12-12.md)`・`poe2db × (12-12 取れなかった頁 3)`)。日付は line の中にある。
> 3. ○ / × の決め: 次のどれかなら × にする (line が ○ でも)。
>    - ファイルが無い・読めない → `poe2db × (控えが無い)`
>    - `finishedAt` (ISO) が今から 48 時間より古い → `poe2db × (<date の月-日> から回っていない)`
>    - `ok` が false (line が × で始まる。落ちた・取りの exit が 0 でない・diff.json が無い・取れなかった頁がある)
>    - `running.startedAt` が 3 時間より古いのに残っている (タスクスケジューラに止められた) → `poe2db × (<running.date> 止まった)`。3 時間より新しい running は「今回っている最中」なので見ない (前の回の line を載せる)
> 4. × と、`notice` が null でない日 (差がある・相場に ⚠) は「⚠ 裏の作業」にも notice の置き場を 1 行。中身 (diff.md) は読まなくてよい (読むのはリサーチ長)。
> 5. 書かない物: progress/ と data-cache/ は消さない・直さない (写しの消しは台本がする)。poe2db・poe2scout は叩かない。
