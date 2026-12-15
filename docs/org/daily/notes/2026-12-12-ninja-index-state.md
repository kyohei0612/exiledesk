# poe.ninja の index-state の形が変わった (2026-12-12、デイリー部長の手伝い)

週の取得 (ninja_job) が 週 2026-11-23・11-30・12-07 と 3 週続けて `failed・1 本・0 人・0 品`。errors = `index-state: snapshotVersions が無い、形が変わった可能性` (server/live/src/ninja/fetch.ts の readIndexState)。

## 取った物 (Y-52 の仕様の確かめ、部長が断った上で 2 本)
- 12-12 11:22 JST `GET https://poe.ninja/poe2/api/data/index-state` → 200 application/json 13308 バイト (cf-cache HIT)。
- 12-12 11:23 JST `GET https://poe.ninja/poe2/api/data/build-index-state` → 200 application/json 15227 バイト。
- 確認ページ (403・cf-mitigated・HTML) は出ていない。
- UA は連絡先なしの名乗り `ExileDesk/web-daily (POE2 craft discovery)`。今の取り込みと同じ UA (連絡先入り) は手元のプライバシーの見張りが止めたため。

## 今の形
- index-state の頭のキーは `economyLeagues`・`oldEconomyLeagues`・`buildLeagues`・`oldBuildLeagues` の 4 つだけ。**`snapshotVersions` が丸ごと無い**。各リーグの物は `{ name, url, displayName, hardcore, indexed, isPrivate }` で、version・snapshotName はどこにも無い。
- economyLeagues[0] = `{ name: "Conquerors of Wraeclast", url: "conquerorsofwraeclast", indexed: true }` (新シーズンが先頭)。buildLeagues は 18 件 (SSF・HC・私設のリーグ込み)、旧リーグは old* へ。
- build-index-state は `leagueBuilds` (83 件) の `{ leagueName, leagueUrl, total, status, category, hardcore, frozen, statistics }`。**statistics は全リーグで空の配列** (conquerorsofwraeclast も total 5828 なのに [])。

## 前との違い
- 前 (11-16 の週まで、アプリの leagues.rs の説明): `snapshotVersions: [{ url, version: "1623-...", snapshotName: "fate-of-the-vaal" }]` があり、それで `/poe2/api/builds/{version}/search?overview={snapshotName}` を組んでいた。
- 今: version・snapshotName の出どころが無い。build-index-state のアセの使用率 (statistics) も空。
- 落ち始めは週 11-23 (11-22 の取り) で、1.0 (12-12 04:00 JST 開始) より前。新シーズンではなく poe.ninja の作り替えが原因と見る。

## 直し方 (未着手)
- readIndexState を直すには、今の poe.ninja のビルドの頁が version・snapshot をどの口から得ているか (またはもう要らない口になったか)、search・character の口が今も同じ形かが要る。どちらも 2 本の中では分からない。
- 当て推量で口を試すのは Y-52 を超えるのでしていない。次の一手の案 (部長・ブラックが決める):
  1. poe.ninja のビルドの頁 (`/poe2/builds/conquerorsofwraeclast`) を確認用の Chrome で 1 回開き、頁が叩く口 (network) を読む。頁の読み込みで何本も当たるので、Y-52 の 1〜2 本の枠を超える断りが要る。
  2. 読めた口に合わせて fetch.ts の readIndexState・urls (search・character)・readBuildIndexState と job.ts を直す。古い形 (snapshotVersions) も読めるままにする。アプリ (src-tauri/src/poe_ninja_client/) も同じ口なので同じく落ちている筈 (G-07 でアプリは触らない)。
- statistics が空なのでアセの順は取れない。直す時は「空なら buildLeagues 側か search の返りからアセを拾う」などの代わりが要る (口が分かってから)。

## ビルドの頁を Chrome で開いた (12-12、オーナーの「いいよ」で Y-52 の例外 1 回)
- 確認用の Chrome で `https://poe.ninja/poe2/builds/conquerorsofwraeclast` を 1 回開いた → 題「しばらくお待ちください...」、本文「Performing security verification」の Cloudflare の確認ページ。/poe2/api/ の口は 1 本も読めていない (頁の JS まで届かず)。
- 決まりどおりそこで止め、クリックはせず about:blank に戻した。新しい口は分からないまま。

## 新しい口 (12-14、オーナーの「いいよ、読んで」でオーナーの Chrome の通信を読んだ)
- 確認ページは出なかった。ページを 2 回読み込み、アセンダンシーとキャラを 1 つずつ押した。
- 検索: `GET https://poe.ninja/api/protected/poe2/builds/{版}/search?class=Master+at+Arms&overview=conquerors-of-wraeclast`
- キャラ: `GET https://poe.ninja/api/protected/characters/poe2/builds/{版}/character?account=…&name=…&overview=conquerors-of-wraeclast&timeMachine=`
- `{版}` は 62 字の 16 進の並び (前の "1623-..." の形ではない)。**どこから配られるかは分かっていない** (読み込みの通信に版を返す口は見えなかった)。
- 道の名が `api/protected` になった。台本から叩けるか (鍵や Cookie が要るか) は確かめていない。
- **12-14 に 1 本だけ試した → 断られた** (オーナー「1 本だけ試す」)。手元の PC から検索の URL を連絡先なしの名乗り `ExileDesk/web-daily (POE2 craft discovery)` で 1 回 → **403、Cloudflare の "Sorry, you have been blocked"**。ここで終わり。Cookie を借りる・名乗りを変える・確認を解くはしない。この口を直す道 (案 A) は閉じた。次は別の材料 (案 B)。
- **12-14 に値段の口を 1 本確かめた → 通る** (オーナー「外部からのものは全部ムリかどうか確かめて」): `GET https://poe.ninja/poe2/api/economy/exchange/current/overview?league=Conquerors%20of%20Wraeclast&type=Currency` → 200 JSON 21596 字 (`core`・`lines` 52・`items` 52)。中身は値段だけで装備・MOD は無い (11-01 の調べ)。

## 次の日曜 (12-13 16:05) の予定のタスク
- 直さないままだと同じく `failed・1 本・0 人・0 品` になる (index-state の 1 本だけ当てて止まる。poe.ninja への負荷は 1 本)。予定は前の週の型で組まれる。

## 12-16 やめた
- オーナー 12-16「んで忍者にかんしては諦めよう。他の代替案考えます」。日曜の予定のタスクはブラックが消し、毎日の台本の取り直し (`daily-fetch-home.mjs --more`) も外した。設計図は D-80b・D-80e・D-80f・Y-53 を言い直した (デイリー部長 ninjaoff1216)。お題は貯めた型 (326) で回る。
