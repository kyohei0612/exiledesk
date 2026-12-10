# 12-10 機械管理の監査の直し A (サーバー管理人 fix-analytics)

オーナー 12-10「おけ順番通り進めて」、ブラック 268 の頼み。監査の読みは直す前に自分で食い違いを確かめた。

| 番号 | 食い違い | 直し |
|---|---|---|
| A2 | `tests/log-sender-throttle.test.ts` が落ちる。no-log.ts が手元の dev (import.meta.env.DEV)・手元の住所では送らない作りなので、テストの中で 1 つも送られていなかった | テストの環境を本番の Web の形に (DEV=false・VITE_DEV_PREVIEW 空・hostname exiledesk.com)。作りの側は正しいので触らない |
| A6 D-57b | 30 日より前の動作の列を空にする `pruneDailyLive` は Worker の POST /daily/topic のついでだけ。予定のタスクは全部 `daily-roll.mjs --d1` で Worker を通らず、1 度も走っていなかった | `daily-roll.mjs` の --d1 (週だけ・直しの時を除く) で同じ関数を回す。落ちてもお題の書き込みは止めない。live.ts の説明の「毎朝の cron」も実態に |
| A6 Y-66 | 上限は 12-05 に 400 MB (gates.ts の logsLimitBytes) なのに、毎朝の材料 `pull-server-notes.mjs` の `d1.limit` が 3e9 のまま → 日報の % が違う | gates.ts の LIMITS から読む (1 か所)。README・daily-report-task.md・server/live/README.md の 3 GB の文も 400 MB に |
| A6 Y-105 | page.ts は記事のページで `track("page:post", list/new/edit)` を呼ぶが、track.ts の分かれ道に無く screen が出ていなかった | track.ts に `page:post` → `screen("post:<list/new/edit>")`。track.ts の持ち主はデザイン部長 (頼みで直接直してよい)。使っているのは page.ts (デザイン) と日報 (分析) |

- 本番の出し: D-57b は手元の台本だけ (出し不要、次の予定のタスクの回から効く)。Y-66 は手元の台本だけ。Y-105 は Web の次のリリースで出る (出し待ち)。Worker の出しは要らない。
- 確かめ: 型 (vue-tsc) と A2 のテスト。D-57b は本番の D1 を書くので回していない (コードを読んで、_d1-shim の run() で動く形を確かめただけ)。Y-105 は手元は記録しない作りなので画面では数えない (Y-105 の確かめ方どおりコードを読む)。
