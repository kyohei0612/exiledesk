# Cloudflare の枠を使う仕組みの洗い出し (2026-12-09、サーバー管理人)

きっかけ: 12-09 0:52 (JST) に Cloudflare から「KV の 1 日の無料枠 50%」の知らせ。KV の日は UTC 0:00 = JST 9:00 に戻るので、12-08 9:00 からの約 16 時間で半分を使った。
読むだけ (コードは直していない)。本番の数は取っていない (手元に EXILEDESK_LIVE_KEY・CF_ANALYTICS_TOKEN が無い)。見積りはコードと手元の控え (data-cache/admin/cache・data-cache/logs/2026-12-06〜07) から。

## 無料枠 (1 日、アカウント全体)
Workers 10 万リクエスト / KV 読み 10 万・書き 1,000・削除 1,000・一覧 (list) 1,000 / D1 読み 500 万行・書き 10 万行。
- KV の読みは `cacheTtl` で端に覚えていても `get` 1 回 = 読み 1 回と見る (Cloudflare の値段のページ: 「全部の操作を数える」、bulk get は鍵の数で数える)。
- wrangler (管理画面・台本) の KV / D1 は REST API なので Worker のリクエストには入らないが、KV・D1 の枠には入る。
- 静的な置き場 (server/web の assets・server/signal = 合図の reply.txt・maint.txt・announce.json・force.txt) は Worker を起こさず、どの枠にも入らない (Y-30・Y-101)。

## 手元から見た今の量 (見積りの土台)
- 訪問者 1 日 100〜150 人 (12-06 は記録の端末 118、12-07 は 101)。/log の行は 1 日 150〜200。
- デイリー: 開いた端末 41・挑戦の開始 18 (12-07)。記事: 読んだ端末 3。
- KV: 要望 fb: 185 鍵・返事 fbr: 122 鍵 (12-09 0:52 の管理画面の控え)。D1: 箱 36 件。

## 表 (多い順。% = その枠の何 %)

| # | 仕組み | 何で動く | 使う枠 | 1 日の見積り | 端で覚えているか | 減らし方の案と効き目 |
|---|---|---|---|---|---|---|
| 1 | **管理画面の見張り: 箱の読み直しが返事 fbr: を毎回 list + bulk get** (scripts/admin/read.mjs の `boxList` → `replies(src, refresh)`。見張りの `watch()` が箱を stale=true で呼ぶので、そのたびに `replies(src, true)` = `kv key list --prefix fbr:` 1 回 + `kv bulk get` 122 鍵) | オーナー 1 人。画面が前にある間、30 秒おき (画面の EVERY.box、サーバーの下限 20 秒) | KV list・KV 読み | 1 時間で list 120 (12%)・読み 約 14,600 (15%)。3.5 時間開いていれば list 420 (42%)・読み 5.1 万 (51%)。開きっぱなし 16 時間なら list 1,920 (192%)・読み 23 万 (234%) | 手元の控え (data-cache/admin/cache/replies.json) はあるが、見張りは refresh で控えを飛ばす | 見張りの箱は返事を読み直さない (`replies(src, refresh && !watch)`、要望の `feedbackList` と同じ形) → この分 0。返事は画面から置いた時に控えを捨てているので見張りで読む訳が無い。**直し中の fbhead の直し (b5facf16b) はここに触れていない = 今すぐ直す物** |
| 2 | 管理画面の見張り: 要望 fb: の list (read.mjs の `feedbackList`、前は 110〜120 秒おき) | オーナー 1 人。画面が前にある間 | KV list (+新しい鍵だけ bulk get) | 前: 1 時間 30 (3%)、開きっぱなし 16 時間 480 (48%) | 同上 | **直し中** (b5facf16b でコミット済み、live の deploy は未確かめ): 印 fbhead を 12〜15 秒おきに get、変わった時だけ list。後: 読み 1 時間 240〜300、16 時間 3,800〜4,800 (4〜5%)・list は要望の数だけ。**2 分放置で見張りを止める**も直し中 |
| 3 | 管理画面の見張り: 箱・お題・記事の D1 (read.mjs の boxList・topicList・postList の SELECT) | オーナー 1 人。30 秒おきに 3 本 | D1 読み行 | 1 回 約 300〜900 行 (お題の `count(*) FROM daily_tries` が全部のお題の分・箱の `LEFT JOIN daily_topics ON t.box_id` に索引が無く、お題を毎回なめる)。1 時間 3.6〜10.8 万行、16 時間 60〜170 万行 (12〜35%) | 同上 | ① 変わったかだけを安く聞く (`SELECT max(created), count(*) FROM daily_box` などの 1 行) → 変わった時だけ本の SELECT: 9 割減。② お題の tries を LIMIT 3 の後に数える (副問い合わせを外の SELECT に) と `daily_topics(box_id)` の索引: 1 回の行を半分以下に。③ 2 分放置で止める (直し中) |
| 4 | live の Worker 全部 (下の内訳) | 訪問者 | Worker | 約 2,000〜3,500 (2〜4%) | 口ごと (下) | 下の内訳 |
| 4a | POST /daily/live (挑戦中の木の控え、src/views/daily/daily-live.ts) | 挑戦する人 (1 日 18 人ほど)、変わった時 15 秒おき + 隠した時 | Worker・D1 書き・D1 読み | 500〜1,400 回 (0.5〜1.4%)。D1 書き 1,000〜3,000 行 (1〜3%) | 覚えない (書き) | 間を 15 → 60 秒にして離れる時の 1 回を残す: 回数・書きとも 1/4 |
| 4b | POST /log (記録、log-sender.ts・_pv-client.js・_blog-client.js。操作の印 __ev も同じ便) | 訪問者。1 時間に 1 回 + 離れる時 | Worker・D1 書き (logs 1 行 + 索引)・`forgottenUids` (Worker の中で 30 分覚える、切れた時だけ KV 1 + D1 nolog 全部) | 200〜300 回 (0.3%)・D1 書き 400〜600 行・KV 読み 100〜200 | Worker の中の 30 分の覚え | 今のままでよい |
| 4c | GET /boot.json (配信 + 相場 + 本日の訪問者、src/web/boot.ts) | 訪問者が開いた時 1 回 | Worker・KV 読み 3 (state・market・visitors) | 150〜250 回・KV 読み 450〜750 (0.5〜0.8%) | ブラウザが次の 0 分 + 2 分まで覚える。KV は cacheTtl 300 (速さだけ、数は減らない) | Cache API (caches.default) で全員 1 つにする: KV 読みが 1 時間に 1〜数回に (−0.7%)。Worker の回数は同じ |
| 4d | GET /post/list.json (右の列の新しい記事、SideReads.vue) | 開いた時 | Worker・D1 読み (端に無い時) | 150〜250 回・D1 数百行 | 端 5 分 (Cache API) | 今のままでよい |
| 4e | デイリーの口 (/daily.json・past・recipe・mine・start・submit・box・nick・view) | デイリーを開いた人 (40 人ほど) | Worker・D1 読み・KV 読み (/daily.json の端に無い時 = market 1 + お題の印 2、/daily/start = market 1) | 200〜400 回・D1 読み 数万行 (1% 未満)・KV 読み 150〜300 | /daily.json は端 60 秒、past は 1 時間〜1 日、recipe はブラウザ | /daily.json の端に無い時だけ回る `notifyTopics` (KV 2 読み) を 16:00 の台本の口に寄せる: KV −100〜200 |
| 4f | POST /post/notice (コメントの知らせ、post-notice.ts) | 出した記事のある名前だけ。押した時に前から 1 分以上 (合図の拍) | Worker・D1 読み数行 | 書き手 3 人ほどで 50〜150 回 | 覚えない (人ごと) | 今のままでよい。書き手が増えたら拍を 5 分に |
| 4g | GET /feedback/replies (返事を聞く、feedback-replies.ts) | 要望を送った人。開いた時と 45 分後 | Worker・KV 読み (まだ見ていない id ×、10 まで) | 30〜80 回・KV 読み 50〜300 | 覚えない | 今のままでよい (返事の合図 reply.txt で押す形が先に来る) |
| 4h | cron (wrangler.jsonc) | 毎時 0 分 (相場・訪問者・AI 評価の拾い・記事の閲覧数、8 時間おきに配信)・9:00 (画像の掃除・D1 の整理)・9:03 (Discord) | Worker・KV 書き (market 24・visitors 24・state 3・avatars 1)・KV 読み 約 50・D1 読み (閲覧数 = その日の logs を 1 時間おきに LIKE で、1 日 数千行) | 26 回 (日・月の UTC は週の取得 */5 で +288) | — | 今のままでよい |
| 5 | web の Worker (move-gate.js: /s/・/og/・/r/・/blog/u/*・消した住所の 410/301) | Bot の巡回と人 | Worker・D1 読み | 500〜1,500 回 (0.5〜1.5%)。10-25 の棚卸しで Bot が 6〜8 割 | 記事は Cache API、カードの絵は 1 年、410 は 1 日 | 410 の住所が Search Console から落ちたら run_worker_first から外す (Y-84) |
| 6 | KV の書き全部 | cron・要望・異常の控え | KV 書き | 約 60〜90 (6〜9%): cron 52・要望 1 件 5 (数え 2 + 本 1 + 札 fbid 1 + 印 fbhead 1、直し後)・異常 1 件 2・お題の印 1〜2・返事 1 件 1 (reply-put) | — | 今のままでよい。数えの KV (要望の 1 分・1 時間) を Rate Limiting の binding に替えると要望 1 件 −2 |
| 7 | 日課の台本 | daily-roll (15:00)・daily-fetch-home (週 1)・pull-logs / pull-server-notes (朝)・post-ai-review (朝) | D1 読み・書き、KV list 2 (pull-server-notes の alertlog: と fb:) | D1 書き 数百〜千行 (daily_awards を毎日 消して全部入れ直す分を含む、1% 前後)・週 1 は daily_fetch_items 数千行・KV list 2 (0.2%) | — | pull-server-notes の fb: の list を fbid / fbhead に寄せる: list −1 |

## まとめ
- KV の 50% はほぼ管理画面 (1・2)。サイトの人の分は KV 読み 1〜2%・list 0・書き 6〜9% しか使っていない。
- **1 は直し中の印 fbhead の直しでは止まらない**。箱の見張りが 30 秒おきに返事 fbr: を list + 122 鍵の bulk get しており、1 時間で list 12%・読み 15%。要望の list (2) より 4 倍多い。12-09 の 50% は、管理画面を 3〜4 時間開いていれば 1 だけで届く量。
- 次に大きいのは管理画面の D1 の見張り (3)。開きっぱなしの日は D1 の読みの 1〜3 割になりうる (行の数は推し量り。ダッシュボードの D1 の Rows read で確かめる)。
- Workers は全体で 3〜5%。人の分で一番多いのは /daily/live の 15 秒おき。

## 確かめの手
- 本番の数: live の `/kv-usage.json?days=2` (鍵 x-exiledesk-key、GraphQL の kvOperationsAdaptiveGroups を日・操作ごと) で list と read が管理画面の時間と合うか。D1 はダッシュボードの Metrics の Rows read。
- 1 を直したら、管理画面を 1 時間前に置いて KV の list が「要望が届いた数 + 取り直しの数」だけになるか。
