# 設計図 — 全体のシステム (Y-xx)

持ち主: ブラック。型は `docs/spec/README.md` の「3. 書き方の型」。大本 (G-xx) が先。経緯は `history/system.md`。
地図 (どこに何があるか) は `docs/ARCHITECTURE.md`、持ち主は `docs/org/owners.txt`。この紙は「全体がどう動くべきか・部品どうしの境目の決まり」だけを持つ。

## ① この紙の範囲

- 持つ物: 全体の形 (画面・2 つの Worker・D1・KV の役の分け方)、ページの構成と行き来の約束、広告の枠、サーバー (server/web の配信・短いリンク、server/live の /boot.json・/log・/event・/feedback・日報・Discord)、データと相場の流れ、記録と分析、環境 (本番・1460・1461・1440) とスイッチの境目、1 日 10 万リクエストの枠、英語のページと SEO、アプリの扱い、セキュリティ。
- 持たない物 (紙の名前で指す):
  - 結果が変わる物 (付き方・確率・打てるか・名前のデータ)、データの出どころの順 → `engine.md` (E-01〜04)。
  - 各画面の流れ・操作・表示 → `emu.md`・`sim-tree.md`・`tutorial.md`。
  - 共通の部品・決まった挙動 (ページの移り方 U-27・離れる時の確かめ U-28・英語の画面 U-60〜62・スイッチの書き方 U-70〜73) → `shared-ui.md`。
  - 出し方 (版上げ・更新内容・スイッチの開け方・1461 の立て方・要望の返事の置き方) → `release.md`。

## ② 状態・用語の表

| 言葉 | 意味 |
|---|---|
| 画面 | `pnpm build:web` が作る静的なファイル (dist-web)。server/web の静的な置き場から配る |
| web の Worker | server/web (`move-gate.js`)。シェアの /s/・/og/・/r/ と、人が書く記事の /blog/u・/blog/u/* (Y-30) と、消した住所 (410・301、Y-84) だけを受ける |
| live の Worker | server/live (`exiledesk-live.exiledesk.workers.dev`)。/boot.json・/log・/event・/feedback・デイリー /daily/*・人が書く記事 /post/*・cron (口の一覧は `server/live/src/gates.ts` の ROUTES) |
| D1 | `exiledesk-logs` (binding LOGS)。記録 (logs)・記録しない端末 (nolog)・要望の画像・シェア (shares・recipe_shares、列 card = レシピのカード絵の値 0013)・Discord の写し・AI の評価と見解・デイリーと週の取得の表 (daily_*・ninja_*)。大きさは 10-28 に 79 MB、400 MB を超えたら古い記録から消す (Y-66)。人が書く記事 (post.md) は別の D1 `exiledesk-posts` (binding POSTS、id bb904c10-eedb-4bed-95ee-bc7dd08af138、12-05 本番に作った。表は server/live/migrations-posts/、当てるのは `wrangler d1 migrations apply exiledesk-posts --remote`) |
| KV | `LIVE` 1 つ。配信の状態・相場・本日の訪問者・要望 fb:・要望の最後の印 fbhead (Y-43c)・数の制限 fbmin:・fbip:・fbts:・fbtsh: (Y-43b)・返事 fbr:・異常 alertlog:・前の nolog のリスト |
| AE | Analytics Engine `exiledesk_events`。操作の印・画面のエラー (3 か月) |
| 枠 (1 日) | Cloudflare Workers の無料の上限 1 日 10 万リクエスト。アカウント全体、UTC 0:00 (JST 9:00) に戻る |
| 読み物 | JS 無しで読める静的な HTML (/bases/・/blog/・/faq・/craft-basics・/cosmetics/・guide・about・contact・privacy と /en/ の同じ物) |

環境 (細かい立て方は release.md の ② と R-13):

| | 本番 exiledesk.com | 1460 本番の作り | 1461 開発版の作り (開発版のビルドを見る時だけ) | 1440 dev サーバー (作る・オーナーの確かめ R-13) |
|---|---|---|---|---|
| スイッチ | RELEASED だけ | RELEASED だけ | 全部 | 全部 |
| 広告の枠 | 出さない (審査中、Y-22) | 出さない | 場所だけ | 場所だけ |
| /boot.json | 本番の live | 手元の Worker (404 → 相場の控え)。`--live` で本番を読む | 本番の live を読むだけ | 本番の live を読むだけ |
| 記録 (/log・/event、Y-64) | 本番の D1・AE | 手元で捨てる | 送らない | 送らない |
| D1 (シェア) | 本番 | 手元の写し | 手元の写し | — |
| 要望を送る | 本番 | 手元 | 本番に届く (Y-71 の例外) | 本番に届く (Y-71 の例外) |

## ③ 決まり

### A. 全体の形

- **Y-01 計算はブラウザ、サーバーは配る・受けるだけ**: 〔口〕 打つ・確率・100 人・スパムシミュ・シミュのツリー・チュートリアルの計算は全部ブラウザの中でし、サーバーに計算させない。サーバーは静的な画面を配り、相場と配信をまとめて配り、記録・要望・シェアを受けるだけ。サーバーに置く物・送る量を増やす案は、先に手元 (ブラウザの保存・URL) で済む形を探す。自動で取る値 (相場・素材) に手入力の上書き欄は付けない (おかしければ取る側を直す)。
  - 有効。出どころ: オーナー 10-09「サーバー重くならない仕組みで」、棚卸し docs/org/analytics/notes/2026-10-25-request-inventory.md (操作で Worker への取り物が増えない)。確かめ: Y-100。
- **Y-02 置き場は D1 (記録の 1 つと人の記事の 1 つ) と KV 1 つ、新しい物は D1**: 新しく持つデータ (記録・シェア・表) は D1 `exiledesk-logs` に表を足す。人が書く記事の物だけは別の D1 `exiledesk-posts` (binding POSTS、server/live/migrations-posts/、post.md P-95、12-05) に置く。KV は今ある物のまま増やさない。
  - 有効。出どころ: オーナー (メモ analytics-logs「KV は絶対に増やさない」)、10-11 KV の一覧で無料枠の 9 割 (forget.ts)。確かめ: server/live/migrations と wrangler.jsonc の d1_databases が 2 つ (LOGS・POSTS)・kv_namespaces が 1 つ、コードを読む。
- **Y-03 Web だけ、アプリは凍結**: 〔口〕 更新するのは Web だけ (G-07)。アプリの物 (src-tauri・アプリの部品と state・`services/simulator/htc/` ほか) は消さず死蔵の洗い出しにも数えない。Web からは import しない。
  - 有効。出どころ: オーナー 10-16・10-23 (メモ feedback-web-only-for-now)。確かめ: コードを読む (Web の入口から `services/simulator/htc/` への import が無い)。
- **Y-04 持ち主は owners.txt が正**: どのファイルを誰が直すかは `docs/org/owners.txt` (`node scripts/owner-of.mjs <パス>`)。地図・README と食い違えば owners.txt。server/ はサーバー管理人、ページの入口は デザイン部長、エンジンは ジン部長 (G-06)。
  - 有効。出どころ: docs/org/dev/README.md の地図 (10-21〜23)。確かめ: `node scripts/owner-of.mjs --check <部> <パス…>`。

### B. 画面の全体 (ページ)

- **Y-10 クラフト台は `/`、ほかの画面は別のページ**: エミュのクラフト台は `/`、それ以外は `?page=<名前>` (base・routes・feedback・guide・recipes・sim-base / sim-mods / sim-tree・daily・daily-start (デイリーのフラクチャー選び)・skins・market (カレンシー相場)・vaal (ヴァールの天秤)・post (人が書く記事の書く画面、post.md))、コースは `?course=<id>`。ページごとに URL と題を変え、履歴に積む (戻るで前のページ)。daily (デイリークラフトチャレンジ) の中身は `daily.md` (D-xx)。skins (コスメティック) は広告を載せないページ (Y-27)。動画の撮影の口 (撮影 URL・`?rec=1`・受け渡しの JSON の形) を変える時は、動画とジンの両方を同じ commit で直す。
  - 有効。出どころ: オーナー 10-18 (メモ ads-page-model)、10-22〜25 (web/page.ts の頭)。確かめ: `src/web/page.ts` の表と画面。
- **Y-11 新しい機能はページを移る形で作る**: 〔口〕 新しい機能・チュートリアルは「1 つの画面の中の切り替え」でなく、ページを移る形 (URL・題が変わる) で考える。MOD 一覧は重ねる窓のまま (M-17)。
  - 有効。出どころ: オーナー 10-18「チュートリアルも今後の実装もなにかとページ変える形にする」(メモ ads-page-model)。確かめ: 画面。
- **Y-12 ページの入口は page.ts 1 か所**: ページの URL・題・履歴・離れる時の確かめは `src/web/page.ts` (デザイン部長) だけが持つ。各部 (デイリー・スキン・シミュ) はページの中身だけを持ち、入口・タブはデザイン部長に頼む。移り方の決まりは U-27・U-28。
  - 今のコードの例外 (12-10 に読んだ。page.ts へ寄せるかはデザイン部長の判断): 中身の側が `?page=` の URL・履歴を直に書く所 = シミュの木 `tree-open-first.ts` (sim-base)・`tree-save.ts` (sim-tree) の replaceState、デイリー `daily-open.ts` (?page=daily を置いてから戻る先を pushState)、`PostPage.vue` の replaceState。記事の URL の形と題の一部は `src/web/post-page.ts`。
  - 有効。出どころ: 10-23 の線引き (docs/org/daily/README.md 3・docs/org/skins/README.md)。確かめ: コードを読む。
- **Y-13 ページを移ったら 3 つ揃えて動かす**: ページを移るたびに ① 広告の枠の出し直し (`utils/ads.ts` の pageTick) ② 記録の screen (`track("page:…")`) ③ 題 を動かす。新しい `?page=` を足す時は 3 つとも足す。上のタブで開く 1 枚のページ (カレンシー相場・ヴァールの天秤・コスメティック) の ② は、表 `web/web-tabs.json` の page と screen から引く (`track("page:tab", screen)`、タブを足したら表に 1 行で記録も出る)。クラフト台へ戻ったのも 1 ページ。
  - 有効。出どころ: 10-19 の PV の点検 (craft の抜けを足した、page.ts)、メモ analytics-logs。確かめ: 窓なしで `__exiledeskLog` を横取りして screen が出るか (メモ analytics-logs の形)。
- **Y-14 本番で開いているページの正は RELEASED**: 開発版だけのページ・機能はスイッチの下 (R-02)。どれが本番で開いているかは `src/web/release-flags.ts` の RELEASED が正で、地図・コメントの「開発版だけ」は正にしない。
  - 有効。出どころ: オーナー 10-24「今本番に出てるやつそっくり出す」(release-flags.ts の頭)。確かめ: コードを読む (RELEASED と `flag()`、Y-72)。
- **Y-15 読み物は静的な HTML でビルドが作る**: 読み物はビルドの台本 (`build-seo-pages.mjs`・`build-blog-pages.mjs`・`build-cosmetics-pages.mjs`) と public/ の静的な HTML で、JS 無しで読める。生成物はリポジトリに入れない。中身のゲームのデータはエンジンと同じ関数から作り、手で写さない (G-06)。画面からは `<a href>` で行く。
  - 有効。出どころ: オーナー 10-13 (ベースのページ)・10-22 (ブログ)・10-25 (コスメ)、各台本の頭。確かめ: `pnpm build:web` 後の dist-web。
- **Y-16 外から来る URL の形は変えない**: 外に出た URL の形 (`/?base=<英語名>`・`?lang=`・`?nolog=`・`#recipe=`・`/r/<id>`・`/s/<id>`・`web.exiledesk.workers.dev`) は約束として残す。古い長い `#recipe=` もそのまま開く。`workers_dev: true` を消さない。
  - 有効。出どころ: 10-11 (workers.dev を切って 404 になった、server/web/wrangler.jsonc)、10-26 (recipe-share.js)。確かめ: 本番で古い形の URL を開く。
- **Y-17 Web のジェムコラプトは手入力のヴァールの天秤だけ** (12-21 に言い直し、経緯は history/system.md): Web に出すのは手で値段を入れるヴァールの天秤 (U-49g・A-30〜A-36、スイッチ vaalGemWeb) だけ。取引所の自動の値段・自動ジェム監視は Web に出さない。下は前の入口の扱い: 〔口〕 (外した入口は無い物なので札を付ける所が無い) Web 版からジェムコラプトの入口 (スイッチ gemCorrupt・`?page=gem-corrupt`・track の `mode:gem-corrupt`・Web 専用の `GemCorruptWebPanel.vue`・`web-materials.ts`) を外す。開発版にも出さない。アプリと共有のコード (`views/gem-corrupt/` のアプリが使う物・gem-watch) は消さずに残し、Web から読まれないだけにする (Y-03)。
  - 有効。出どころ: オーナー 10-28「ジェムコラ一旦コードからも非表示でおｋかなり先になる」(経緯は記録の紙)。確かめ: `grep -rn "gem-corrupt\|gemCorrupt" src/web src/views/craft-stage` が 0、Web の入口から `views/gem-corrupt/` への import が無い。

### C. 広告の枠

- **Y-20 広告の枠は読み物の面だけ**: 枠を置くのは読み物の面 (使い方・コース・デイリーの読み物の面 = WebApp の textPage) の両脇の縦長 (page-left / page-right)、スマホは上 (phone-top)。操作の画面 (クラフト台・ベース選び・スパムシミュ・要望・シミュの木・デイリーの木) には置かない (オーナー 12-04「ア」= コードが正。見張り = shared-ui U-87 の noAd)。コスメティックは広告なし (Y-27)。PC は両脇の 2 つ (page-left・page-right)、スマホは 1 つ (phone-top)。右の列の枠は外した。
  - 有効。出どころ: オーナー 10-12・10-18「広告ありきで今後は開発版は出すように」(メモ web-ads-domain-plan・ads-page-model)。確かめ: 1440 / 1461 で枠の場所 (AD_FRAMES)。
- **Y-21 出し直しはページを移った時だけ**: 時間で入れ替えない。ページを移った時だけ出し直し、同じ枠は 60 秒に 1 回まで。MOD 一覧の窓は広告なし・開け閉めで出し直さない。
  - 有効。出どころ: オーナー 10-12 (utils/ads.ts の頭)。確かめ: `AD_MIN_GAP_S`、開発版の枠の回数の表示。
- **Y-22 審査が通るまで道具の画面と自動の読み物に広告を出さない**: AdSense の審査中は道具の画面 (web.html) に枠を出さない (`ADS_LIVE = false`)、自動で作った読み物にも広告のコードを置かない (`ADS_ON_AUTO_PAGES = false`)。開発版だけ場所を見せる。通ったらスイッチ 1 つで出す。ブログの記事だけは本番にコードを置く (Y-26)。
  - 有効。出どころ: オーナー 10-18 (メモ ads-page-model)、10-27 模擬審査 (docs/org/analytics/notes/2026-10-27-adsense-mock-review.md)。確かめ: 1460 で枠 0。
- **Y-22b 審査の間は読み物と広告のコードを壊さない**: 〔口〕 審査の間、読み物のページ・AdSense のコード・ads.txt を壊さない。(前の「審査が通ったら隠したタブを戻す」は、タブを隠す仕組みがコードから無くなって済み = 上の切り替えタブは Web でいつも出す、`ModeTabs.vue` の EXTRA = PAGES_ON。)
  - 有効。出どころ: 部の紙 (emu・design の README) にあった決まり (11-12 に設計図へ上げた)。確かめ: 1460 で読み物と ads.txt が開く。
- **Y-23 スマホは上の帯の下に 1 つ、押す物から離す**: スマホは上の帯の下に 1 つ (読み物の面だけ、Y-20)。下の押す物から指 1 本分離す (枠の下に `mb-4`、誤タップは規約違反)。自動のアンカー広告は下の固定の帯とぶつかるので切る (AdSense の管理画面の設定で、repo には無い)。
  - 有効。出どころ: オーナーと決めた形 (メモ web-ads-domain-plan)。確かめ: 画面 (mobile preset)。
- **Y-24 ブログは本文の下に横長 1 つ**: 記事は本文の下に横長のバナー 1 つ、見出し 4 つ以上の長い記事は真ん中の見出しの前にもう 1 つ。本文の横には置かない。
  - 有効。出どころ: オーナー 10-22「記事は note 準拠」(build-blog-pages.mjs の頭)。確かめ: 開発版の見本の箱 (--drafts)。
- **Y-25 アプリには広告を出さない**: 〔口〕 AdSense は Web 専用。
  - 有効。出どころ: メモ web-ads-domain-plan。確かめ: コードを読む。
- **Y-26 広告のコードはブログの記事だけ**: AdSense のコード (adsbygoogle.js・枠) はブログの記事 (`/blog/<slug>/`・`/en/blog/<slug>/`) だけに置く。人が書く記事 (`/blog/u/*`) と書く画面 (`?page=post`) は「ブログの記事」に入れない (post.md P-50・P-103)。トップ・道具の画面 (エミュ・シミュ・デイリー = web.html)・ブログの一覧・使い方・入門・固定ページ (About・お問い合わせ・プライバシー)・自動の読み物には置かない。トップはサイトの紐付けの印 `<meta name="google-adsense-account">` だけ (広告のコードは読まない)。ads.txt は変えない。Y-20〜23 の画面の枠は本番では出さないまま (`ADS_LIVE = false`、開発版の場所だけ)。道具の画面に戻すのは、読み物を足して審査が通った後にオーナーが決める。Y-22b の「AdSense のコードを壊さない」は記事の分。
  - 有効。出どころ: AdSense 3 回目の「有用性の低いコンテンツ」(Google の「広告枠の価値」= 読み物の無い操作の画面に広告を置かない)、オーナー 11-14「そだね」「記事オンリーやな」(ブラック 106 経由)。確かめ: 手元の本番の作り (1460) でトップ・道具の画面・一覧・固定ページの adsbygoogle / pagead が 0、記事に 1。
- **Y-27 コスメティックは広告を載せない場所**: コスメティック (PoE2 で使え、店で買える PoE1 のスキンの一覧、`?page=skins` と静的な `/cosmetics/`・`/en/cosmetics/`) には Google の広告を一切置かない。画面は両脇の縦長の枠 (page-left / page-right)・スマホの上の枠 (phone-top) を置かず (Y-20 の例外、WebApp の textPage から外す)、静的なページにも adsbygoogle.js を置かない (Y-22 の `ADS_ON_AUTO_PAGES` を審査の後に戻しても入れない)。審査で問題にならないよう `/cosmetics/` は noindex のまま・サイトマップに入れない (Y-82)。広告の無いページなので、上の切り替えタブに入口を出す (ほかのページのタブと同じ、Y-22b)。ほかのページの広告はそのまま。ページの頭に「動作は保証しない」を出し、データは 1 ファイル、絵は遅れて読む。
  - 有効。出どころ: オーナー 11-23「Google広告載せない場所としてだしたいんだけどPOE1スキンのあのページ合ったじゃんあれ復活させて」(ブラック 151 経由)。確かめ: 1440 でタブから開いて AdSlot が 0・pagead / adsbygoogle の取り物が 0、ほかのページ (使い方) の枠は今どおり。
  - 一覧は店で買える物だけ (12-17 オーナー「一覧から外す」): 公式ショップの定価がある物を出し、ショップのまとめ売り (値段無し) も残す。サポーターパック・ボックス・レースの報酬・そのほか店で買えない物は出さない。一式は買える部品だけ残し、部品が 0 の一式は外す。中身が 0 のまとめは選び物にもページにも出さない。外す所は台本 `scripts/build-mtx-web.mjs` (データを手で消さない)、外した名前は progress/owner-snaps/skins-shop-only/removed.md。画面と静的なページの注の文にも「公式ショップで買える物」と書く。有効。出どころ: オーナー 12-17 (history)。確かめ: データで値段もまとめ売りの印も無い行が 0。
  - 画面 `?page=skins` の並び: 種類の隣の選び物で 登録が新しい順 (データの r、一式は中の一番新しい登録)・発売が新しい順・古い順・名前順・値段が高い順・安い順。並びを選んでいない時は「すべての種類」が登録が新しい順、種類を選んだ時は発売が新しい順、選んだ並びは種類を変えても保つ。発売の日の分からない物・値段の無い物 (一式のカードも) は後ろ。有効。出どころ: オーナー 12-16「並び替えできるように発売日順とか色々できるようにしてくれ」。確かめ: 画面で選び物を切り替え、先頭が選んだ並びになる。
  - カードの左上の出どころの札は「ショップ 値段」(公式ショップの定価。まとめ売りの物と一式のカードは値段無し)。外のページで確かめた物だけを付ける (頭で決めない、G-01・G-22)。出どころの見分けの元は poedb・poe2db の一覧・公式ショップ・poewiki・公式の告知で、一覧から取れない分の表は `scripts/mtx-origin-1216.json` (パック・ボックスなどの印も持ち、一覧から外す時の札の名前に使う)。有効。出どころ: オーナー 10-25 (札と絞り込み)・12-16 (history)。確かめ: 画面の札の文が表・データと同じ。
  - 名前か絵が同じ行は、外のページ (poedb・poe2db の個別ページ・絵) で確かめて分ける: 二重の行 (名前も絵も同じ別の状態) は出さない、別物は名前の後ろに添える (色・強化の段・プレミアム・2)。分け方の表は `scripts/mtx-same-1217.json`。同じ英語名の一式はシリーズの名前で呼び分ける。ゲームの表の絵が別の品の物で正しい絵が無い行は絵を出さない。スマホの幅では名前を切らずに全部出す。有効。出どころ: オーナー 12-17 (history)。確かめ: データで日本語も英語も同じ名前の行が 0。

### D. サーバー: 配信 (server/web)

- **Y-30 web の Worker を通るのは /s/*・/og/*・/r/*・人が書く記事 /blog/u/* と、消した住所 (Y-84) だけ**: トップ・読み物・絵・JS・CSS・ads.txt は静的な置き場から直接配る (枠に数えず、上限を越えても止まらない)。消したベース・記事の住所だけは 410 / 301 を返すために Worker を通す (Y-84、wrangler.jsonc の run_worker_first に並べる)。人が書く記事の `/blog/u`・`/blog/u/*` は D1 から読んで返すために通す (server/web/blog-u.js、post.md P-31。スイッチ BLOG_POST が無い時は静的な置き場の 404 へ)。Worker を通す道を足す時はサーバー管理人に聞き、オーナーの OK の後。
  - 有効。出どころ: オーナー OK 10-25 (docs/org/analytics/notes/2026-10-25-www-redirect-rule.md、Bot の巡回が web の Worker の 6〜8 割)、docs/org/skins/README.md 5。確かめ: server/web/wrangler.jsonc の run_worker_first、Y-101。
- **Y-31 www の Bot 向けの 301 は Redirect Rules**: www.exiledesk.com → exiledesk.com の Bot 向けの 301 は Cloudflare の Redirect Rules (オーナーのダッシュボード) が返す。人は www でも 200 のまま、web.html の script でデータごと移る。workers.dev の 301 はやめた。
  - 有効。出どころ: オーナー OK 10-25 (同上)。確かめ: `node scripts/check-www-redirect.mjs` (本番を見るだけ)。
- **Y-32 シェアの短いリンクは D1 に置き、押した時だけサーバーへ**: スパムの運試しは `/s/<id>` (カード絵 `/og/`、表 shares。デイリーの提出のシェアも同じ道と表で、中身の `kd = daily` の時だけページとカード絵を `server/web/daily-card.js` が作る = D-38)、シミュのレシピは `/r/<id>` (og:title の小さなページ、人は `/#recipe=` へ、表 recipe_shares)。同じ中身は同じ id、連打の制限は同じ表で数える (/r/ は同じ IP から 10 分に 20 本・全体 1 日 2,000 本)。KV は使わない。シミュの組み立ての共有そのものは `#recipe=` の URL でサーバーに置かない。シミュの木の短いリンク `/tree/` は無い (本番で 404)。エミュの工程の共有も無い (M-65)。
  - 有効。出どころ: 10-18 (0007_shares)・オーナー 10-26「シェア URL なっがい」(recipe-share.js)。確かめ: 本番で /r/<id>・/s/<id>・/og/ が 200。
  - **Y-32b X のシェアの文に基本のハッシュタグ**: X に出す文 (デイリーの提出・エミュの運試し・シミュのレシピ) の終わりに、日本語は `#PoE2 #パスオブエグザイル2 #PathofExile2 #PoE2クラフト #ExileDesk`、英語は `#PoE2 #PathofExile2 #PoE2Crafting #ExileDesk`。デイリーはこれに `#デイリークラフト` / `#DailyCraft` を足す (`daily-share.ts` の SHARE_TAGS_*)。URL 込みで X の字数に収まる数。有効。出どころ: オーナー 11-11「シェアに基本ハッシュタグ頼むね色々検索引っかかるように」。確かめ: 画面 (X の投稿の窓に出る文)。
- **Y-33 1 つ前の版の塊も一緒に置く**: 出す時は 1 つ前の版の /assets/ の塊も残して置く (`keep-prev-assets.mjs`)。開いたままのタブ・出した直後の古い web.html が前の塊を取っても 404 にしない。
  - 有効。出どころ: 10-25 最終チェック長 (案 docs/org/design/notes/2026-10-23-keep-prev-assets.md)。確かめ: コードを読む (scripts/keep-prev-assets.mjs が build:web の中で前の版の塊を残す)。出した後に別には見ない (R-10)。
- **Y-34 サービスワーカーは送り物とシェアに触らない**: HTML は通信を先に (つながらない時・4 秒待っても返らない時は前の物、通信は裏で続けて次の分に取っておく)、/assets/・絵・音・フォントは一度使った物を取っておく、/boot.json は通信を先に (つながらない時は最後の値)。記録・要望の送り物と /s/・/og/ には触らない。
  - 有効。出どころ: オーナー 10-17「ホーム画面に追加」「オフラインでも動く」(public/sw.js)・11-09「直して」(4 秒の待ち)。確かめ: コードを読む。
- **Y-35 レシピのシェアのカード絵**: `/r/<id>` の og:image はレシピ用のカード絵 `/og/r/<id>.png` (card のある行は `/og/r/<id>-c.png` = 後から card が足されても前の絵のキャッシュを使わない、`recipe-share.js` の picPath。1200×630、PC・スマホ共通の 1 枚、`server/web/recipe-card.js`、作り方はスパムの運試しのカード `og-card.js` と同じ workers-og)。そのレシピだけの絵に見せる: ① レシピの名前を大きな題 (1 行、長ければ「…」。保存の既定の名前の日付・時刻は出さない: 時刻付きの日付はどこでも消し、ベースの名前のすぐ後ろの日付も消す。後ろに人の付けた言葉があればその部分だけ、無ければベースの名前。名前なし・開発版の見本の木の名前「見本: …」もベースの名前 = 人が付けた名前だけ題に出す。og:title も同じ) ② 完成品をゲームのアイテムの札 (レアの見出し `ui-art/ihead-rare` を PNG にした物にベースの名前、MOD の行、フラクチャーは ◆ とその色、4 行 + 「ほか N 個」) とベースの絵 ③ 右の額にそのレシピの木の形の影絵 (code の中の箱と線、当たりは明るく外れは暗く) ④ 額の豪華さは完成の割合が高いほど上 (90% 以上 = 金の二重枠・角の飾り・強い光、50〜89% = 金の二重枠、それ未満 = 細い枠)。割合が低い・費用が高いの札 (至難・沼) は出さない。左 (題・ベースの絵・完成品の札) を大きく広く、右の額は細く木の影絵は軽く。額の下に「100 人で完成 ○%」(一番大きい字) と平均の費用 (神聖のオーブの絵)。手の数は出さない。スマホの X のタイムライン (約 340px 幅) でも題・割合・格が読める大きさ。字は日英 (`l`)。
  - 割合・費用はサーバーでは回さない (Y-01)。シェアを押した時に画面が持っている値を `POST /r/new` に一緒に送る: 本文を JSON `{ code, card }` にし、card = `{ l: "ja"|"en", bn: ベースの表示名 (40 字), a: ベースの絵のファイル名 (base-art、/og-art/<a>.png), m: [[MOD の文 (80 字), 1 ならフラクチャー]] (8 つまで), p: 完成の割合 % (0〜100), n: 回した人数, c: 平均の費用 (神), o: 神聖のオーブの絵 (画面の iconOf の道 `/base-art/<名>.webp` かアプリの画像パックの URL、古い形は web.poecdn.com の URL。サーバーは絵の名前だけ残す、下の行) }。手の数 s は送らない (送られても捨てる)` (どれも無くてよい、変な値は捨てる、JSON は 3,000 字まで)。D1 の `recipe_shares` に列 `card` (0013) で置く。id は今までどおり code だけから決まる (同じ木は同じ id)、card は最初に届いた物 (無い行に後から届けば足す)。本文がただの文字の時 (今の画面・古い形) も受ける。
  - カードのカレンシーの絵は自分の絵 (スパムの運試しのカードも同じ): スパムの運試しのカード (`og-card.js`) の主のカレンシー (o) とレシピのカード (`recipe-card.js`) の費用の神聖のオーブは、`public/og-art/<名>.png` (base-art の webp を png にした物。satori は WebP を読めない) から出す。o は絵の名前 (`base-art/<名>.webp` の <名>、アプリの画像パックの URL も) か古い web.poecdn.com の URL で受け、古い URL も同じ名前の自分の絵を先に使い、無い時だけその URL を読む。o が無い・読めない時はスパム = カオス、レシピ = 神聖のオーブの自分の絵 (レシピの費用はいつも神)。og-art に足したのはカオス・エクザルト・オーグメント・神聖の 4 枚 (スパムの道 augment / chaos / exalt の絵は段が違っても同じ)。 — 有効 / オーナー 01-01 (ブラック 274 の「外の URL の絵を自前に」、直しの OK) / 画面 (手元の試しの Worker でカードの前後を作って見比べた)
  - card の無い古いレシピは、名前・code の中のベースの英語名・木の影絵だけのカード (MOD・割合・格は出さない)。
  - 出し分けは `server/web/recipe-share.js` の `RECIPE_CARD` (閉じる時は card の列に触らず og:image は /web/og.png、JSON の本文は受けて card を捨てる)。
  - 有効。出どころ: オーナー 10-28「レシピのシェア時のカードもみたいなXに流す用のちっさい画像」(経緯は記録の紙)。画面の側 (`src/views/simulator/recipe-share.ts`・シェアのボタン) はシミュ部長。確かめ: 手元の workerd から見本の絵 (90% 以上の豪華な額・細い枠・英語・card の無い古いレシピ) とスマホ幅に縮めた物を作って見る。
- **Y-35b 短い URL の受け口の上限と大きい code の読み (11-27)**: POST /r/new (`server/web/recipe-share.js`) は code を 20 万字まで受ける (本文は code + カード絵の値 3,000 字 + 枠で 204,000 字まで)。D1 の 1 値は 2MB まで入る。Workers は無料のまま (Y-76、CPU 10ms) なので、code が 16,000 字を超える時は丸ごと展開して読まない: 展開した頭 (4,000 字まで) から名前とベースだけを読み (形が違えば 400)、/r/<id> のページの題とカード絵 (Y-35) は名前とベースだけで、木の影絵は出さない (読めない時と同じ形)。16,000 字以下は今どおり丸ごと読む。画面の側は S-101c2 (sim-rules-recipe.md・sim-tree.md)。出す順はサーバーが先 (画面の上限を先に上げると、今の受け口が断る大きさの木が増える)。 — 有効 / オーナー 11-27「ア」/ 台本 (手元の node で受け口を回した)

### E. サーバー: 受け口 (server/live)

- **Y-40 開いた時にサーバーへ聞くのは /boot.json と /ranking.json の 2 本**: 画面が開いた時に live へ聞くのは /boot.json (配信 + 本日の訪問者) と /ranking.json (相場のランキングの表、engine.md E-07) の 2 本。どちらもブラウザは次の相場の取り直し (毎時 15 分) の 7 分後まで覚える (7 分 = cron が書き終わるまで + KV の読みの cacheTtl 300 秒。`server/live/src/market.ts` の `secondsUntilNextMarket`)。45 分放置して戻った時だけ読み直す。/boot.json に相場の欄は無い (12-21 の次の出しで外した)。
  - 今のコードの例外: クラフト台の右の列の「新しい記事」(`src/web/SideReads.vue`) が GET /post/list.json を読む (端のキャッシュ 5 分、post.md P-09b)。
  - 有効。出どころ: 10-10 (前は開くたびに 3 回)、src/web/boot.ts・server/live/src/index.ts。12-15 に取り直しを 0 分 → 15 分。12-21 に相場の読み先をランキングの表 1 つにし /ranking.json を足して 2 本 (オーナー「進めて」)。確かめ: 棚卸しの数え方 (1 人 1 訪問 2〜4 回)。
- **Y-41 サーバーが取れなくても画面は動く**: /ranking.json が取れない (枠を使い切った・落ちた) 時は、ビルドで画面と一緒に置いた相場の控え `/ranking-fallback.json` で動く (`src/services/market/ranking.ts`)。手元の開発では `scripts/dev-ranking-fallback.mjs` で作った控えを読む (engine.md E-07)。/boot.json が取れない時は配信と訪問者の数が出ないだけ。
  - 有効。出どころ: 10-10 (boot.ts)、12-21 (控えをランキングの表に)。確かめ: 1460 (手元の Worker は /boot.json が 404 → 控えで開く)、Y-103。
- **Y-42 外への問い合わせはサーバーの cron だけ**: 相場 (poe.ninja の economy、取り方は engine.md E-07) は 1 時間おきの毎時 15 分 (元は GGG の取引所の 1 時間の写しなので、時間の頭より少し後に取る。12-15 オーナー「A」、調べは共有メモ ninjaprice1215-ask.md。12-21 に出どころを poe2scout から poe.ninja の 1 つにした = オーナー「アプリ版この際忍者で統一」「ウェブ版だと忍者からは1時間に1回がまるい？」、Y-51)、配信 (YouTube / Twitch) は 8 時間おき (毎時 0 分の cron の中)、アイコンは 1 日 1 回、Discord の読みは毎朝 9:03。見る人の数で外への問い合わせを増やさない。ブラウザとアプリは poe.ninja・poe2scout を直に叩かず、/boot.json と /ranking.json を読む (古い中継 `/api/poe2scout/…` は 12-21 の次の出しで止めた)。
  - 今のコードの例外: /boot.json で KV に相場が無い時だけ、その場で poe.ninja へ取りに行く (`server/live/src/index.ts` の /boot.json が `refreshMarket` を呼ぶ)。管理画面を開いた時・取り直しの `POST /discord/pull` が Discord を読む (全体で 2 分に 1 回、Y-46b)。
  - 有効。出どころ: オーナー 10-10「8 時間に 1 回でええな」「相場も 1 時間に 1 回」、10-24・10-26 (Discord)。確かめ: server/live/wrangler.jsonc の triggers、index.ts の scheduled。
- **Y-43 要望・バグは KV と D1 に期限付きで置く**: `POST /feedback` は KV `fb:` に 90 日 (同じ IP の数の制限は Y-43b、bot よけの欄、画面の状態の添付は 192 KB まで (木と置いた順の記録のため U-05e)。Discord の本文の終わりの 1 行は送った画面と PC / スマホ =「シミュレーター · PC」「デイリー 11-13 · 挑戦中 · スマホ」、context.scene の無い前の版は今まで通り。送った時の版 `v0.1.x` (context.version) は追加の報告にも出す = 返事への返事 (「↩ 返事」) は要約がある時もその行の頭に、後から足した画像の「🖼 画像が届きました」は id の横に。12-02 オーナー「追加で送ってきてくれた報告にどのバージョンで送ってきたか通知もしてくれ」)、画像は D1 `fb_images` に 90 日 (毎朝の cron が消す、後から足せるのは送った端末だけ)、返事は KV `fbr:` に 180 日 (置き方は R-20)。送った端末は id を覚え、開いた時と 45 分後に `/feedback/replies` で聞く。
  - 有効。出どころ: オーナー 10-11・10-14 (メモ feedback-replies)。確かめ: `https://exiledesk-live.exiledesk.workers.dev/feedback/replies?ids=<id>`。
- **Y-43b 要望の数の制限と、シミュの「不具合を送る」だけの別の数え (11-25)**: ふつうの要望・後から足す画像は同じ IP から 1 分に 1 件・1 時間に 10 件 (KV `fbmin:`・`fbip:`)。本文に `kind: "bug"` と `context.from: "treeStop"` の両方がある物 (シミュの止まりのカードの「不具合を送る」、S-72h) だけは別に数え、同じ IP で 3 件までは続けて送れ、4 件目からは前の送りから 60 秒あける (60 秒以上あいたら数え直し、KV `fbts:`)。乱用よけに 1 時間 20 件まで (KV `fbtsh:`、ふつうの要望の 10 件とは別)。断った時は 429 で本文 `{ error, retryAfter }` (retryAfter = あと何秒、1 以上の整数) とヘッダー `retry-after` を返し、画面はボタンに残り秒を出す。
  - 有効。出どころ: オーナー 11-25「そこのボタンはどうだろ1分間の制限にひっかからんようにしてくれ。一応3回連続までおｋとして4回目以降は1分のインターバルにしようか　表示も出してあげて」(ブラック 171 経由)。確かめ: 手元の `wrangler dev` に POST /feedback を続けて送る、`server/live/src/feedback.ts` の allowTreeStop (index.ts は呼ぶだけ)。
- **Y-43c 要望の KV は list しない (札と印)**: 要望を置く時 (新しい要望・返事への返事 `replyTo`・後から足す画像) は本の鍵 `fb:<時刻>:<id>` と一緒に、札 `fbid:<id>` (中身 = 本の鍵、同じ 90 日) と印 `fbhead` (中身 = `{ at, id }` 最後に置いた要望) を書く (書きは 1 件につき 3)。id から 1 件を引く所 (`getFeedback` = 返事への返事の元の頭・画像を足す・`/feedback/<id>.json`) は札から引き、list しない (札の無い 12-09 より前の要望だけ list に戻る)。管理画面の見張りは印だけを get し、変わった時だけ list (Y-111)。KV の 1 日の見当: 管理画面を 1 日開きっぱなしで印の読み 約 7,200 (読みの枠 10 万の 7%)・list は要望が届いた数 + 取り直しの数だけ・書きは要望 1 件につき 3。作りは `server/live/src/feedback.ts` の saveFeedback・getFeedback、`scripts/admin/read.mjs` の feedbackWatch。 — 有効 / オーナー 12-09「要望きたら即管理画面に反映が目的」(Cloudflare の KV の 1 日の枠 50% の知らせを受けて、ブラック 266 経由)
- **Y-44 異常は控えるだけ、すぐ Discord に送らない**: 相場の中継が落ちた・サーバーのエラーは KV `alertlog:` に控える (同じ物は 6 時間に 1 回、2 日残す)。毎朝の AI の評価と見解の材料にする。人が送った物 = 要望・バグと、デイリーのクラフト箱の投稿 (D-20b、11-12。行き先は秘密 `BOX_WEBHOOK`、無ければ要望と同じ `DISCORD_WEBHOOK`) は、届いた時にそのまま流す (控えるだけにしない)。サーバー係はバグ・「おかしい」を受けたら、先に D1 の記録とエラーの全文を読み、再現の手順と持ち場の部を添えてブラックへ。
  - 有効。出どころ: 10-26 (server/live/README.md)。確かめ: `scripts/pull-server-notes.mjs <日>`。
- **Y-44b 本日の訪問者が急に減ったら控える**: 1 時間おきの訪問者の数え (Y-61) で、帯に配る数そのものを、昨日・一昨日・7 日前の同じ時刻までの真ん中と比べる (D1 の 1 時間ごとの数は日が変わった時に 1 回だけ数え、見張りの材料と一緒に別の KV の鍵 `visitors-watch` に置く。/boot.json が配る `visitors` の行は 5 つの欄のまま。帯を先に置き、見張りが落ちても帯は止めない)。9:00 から 3 時間目以降に半分未満・直近 3 時間が 0 件・数えられない、のどれかで Y-44 の控えに 1 行 (同じ日は 1 回)、次の朝の #日報 に載る。新しい cron・記録・D1 の書きは足さない (KV の書きは 1 時間に 1 回増える)。線と数は受け口の表。
  - オーナー OK 済み・本番待ち (server/live の出しの後に有効)。出どころ: 12-29 の「本日 7 人」(帯の数え方の不具合、165513dca) の後、オーナー 01-01「とゆーか全部やろう」。線は 10-19〜12-31 の 74 日の記録で 0 回になる所 (前日比だけだと 11-11・12-23 の急に伸びた日の次の日に鳴った。帯が 0.45 倍になった日は 67 日中 47 日で拾う)。確かめ: 記録を node:sqlite に入れて updateVisitors を 1 時間ごとに回す。
- **Y-45 #日報・報告 は毎朝の AI の評価と見解の全文だけ**: (例外 = お題が決まった時の「今日のお題」1 通、D-85b) 毎朝 9 時に予定のタスクが D1 の記録と異常・要望・Discord を読んで `docs/org/analytics/daily/<日>-ai.md` を書き、D1 `ai_review` に置き、Worker が #日報・報告 へ流す (同じ日は 1 回)。数字だけの日報・記録の件数は流さない。md の最後に「裏の作業: 」の 1 行 (Y-45b) を置き、16:00 の切り替え (D-59 の回し方、昨日のお題の shown_by が roll か)・締め・箱の wait の残り・月曜は週の取得の state・サーバーの異常・wrangler の認証切れ・poe2db の毎日の写し (Y-53b)・その照らしと直し (Y-53c、照らした日だけ)・日に 1 回の全部の見張り (AU-11) を「・」で並べて ○ / × で書く (11-10 に節から 1 行に)。× の物だけ名前と短い訳を並べ、オーナーの手が要る時だけ「🔴 オーナーがする事」の行に書く (Y-45b)。読むだけで直さない (経緯は記録の紙)。
  - 有効。出どころ: オーナー 10-26「既定の報告はいらなくなった」。確かめ: `node scripts/post-ai-review.mjs <日> --dry`。
- **Y-45b 日報の形**: 1 通 1,150 字まで。頭 `# 日報 <月-日> (<曜>)`、次の順に節の頭の絵文字つき: 📊 数字 1 行 (人・新しい人・訪問と前の日との差。手の数は書かない) / 🚪 入口 1 行 (前の日より増えた入口を差の大きい順に 4 つまで、「<入口> <訪問> (<差>)」) と「note からの流入: 紹介記事 <本数> 本 (新しい n・同じ m)」(全部同じ日は「(全部前の日と同じ)」) の見出しと、その下に記事を毎日全部、1 本ずつ前の日との差「新しい」・「同じ」を付けて並べる (新しい物が先、題を押すと開くリンク `[題](<URL>)` で 1 本 1 行、省かない)。note は記事の住所を送らないので、記事は本文に ExileDesk の住所がある公開の記事を毎朝探して数える。どちらも台本 `scripts/report-inflow.mjs <日>` が出す) と、人の差が ±10% を超えた日だけ 🚪 のすぐ下に「↳ 増えた訳」(減った日は「↳ 減った訳」) 1 文 (同じ台本の材料の行 = 動いた入口の着いた頁・言語・時刻の寄りから書く。材料の行は流さない。Search Console は毎朝は見ず、オーナーが聞いた時だけ) / 🔴 オーナーがする事 (ある時だけ、1 件 1 行) / 👍 良い 2 (人数のまとめ = 人・新しい人・訪問・入口の伸び。手の数・何手打ったか・レアまでの割合は 👍 にも 👀 にも書かない) / 👀 気になる 2 / ➡ 次の手 2 (「<誰>: <何を>」) / 📮 要望・不具合 (ある時だけ) / 🗂 poe2db 毎日 1 行 (頭は直しが要るかどうか、括弧に訳 1 文: 差の無い日「差 0」・照らして直し 0 の日「直し 不要 (<差の数がなぜその数か・直さない訳>)」・直した日「直し 要 <n> 件 (<何を>) → 直した、次の出しに乗る」・照らさなかった日「差 <n>・照らしていない (<訳>)」。差の数だけを並べない。MOD の日本語の照らし (Y-53c) に差がある日だけ「・日本語の文 直し 要 (→ ジン部長)」を足す) / 🔧 裏の作業 1 行 (頭は 🗂 と同じく直しが要るかどうか =「直し 不要 (○ <数> / <見た数>)」か「直し 要 <n> 件 (× <何が> = <訳> → <誰へ>)」。直しの要らない × は括弧に「× <何が> = <なぜ不要か>」) / 🧪 抜け道のテスト集 (見出しに「直し 不要」か「直し 要 <n> 件 (→ 監査部長)」= 穴が開き直した × がある時だけ要、時間切れ・回っていない日は不要。見出し 1 行と箇条書き 2〜3 行: 「- 中身: <何の抜け道か> <件数> 件」と「- 結果: ○ <通った数> / <件数> (<分> 分)」、時間切れ・回っていない日はその訳。× の時だけ開き直した穴を 1 件 1 行 3 件まで。組ごとの行は書かない。出しを止めない物なので 🔴 には書かない) / 📦 ほかの部へ (poe2db の照らしの紙の「ほかの部へ」か、MOD の日本語の照らしの差がある日だけ)。全体の 1,000 字に 🧪 も入り、削る時は 🧪 以外を短くする。人の ID・ファイルの道・commit の番号・エラーの番号・大きさの数は書かない (note からの流入の URL は除く)。
  - 有効。出どころ: オーナー 11-10「日報長くね？1メッセージでいいし」、12-15「日報も最近見づらいし整理して欲しいな」→ 見本に「それで」、poe2db の行は「たして」。確かめ: `node scripts/post-ai-review.mjs <日> --dry` の字数。
- **Y-46 Discord の Bot は読むだけ**: 毎朝 9:03 (cron `3 0 * * *`、`DISCORD_CRON`) と、管理画面を開いた時・取り直しの `POST /discord/pull` (Y-46b) に、サーバー (DISCORD_GUILD_ID) の見られるチャンネルの前回より後の書き込みを D1 `discord_daily` に 1 日 1 行で足す。行の日は日本時間 9:30 で切る (`rowDay`: 9:30 より前に取った分はその日、後は次の日 = 1 行は前の朝 9:03 の後からその朝 9:03 までのまま。`pull-server-notes.mjs` が <日> の AI の評価に次の日の行を読む作りは変えない)。Discord の「返信」で指した書き込みの id を `ref` に残す (12-23 から)。Bot は何も書かない。1 回 45 回まで叩く (今はチャンネル 3 つで 1 回 5 回)。
  - 有効。出どころ: オーナー 10-24 (10-21 の「作らない」を決め直し)・10-26「全部読んで」・12-23「前みたいに管理画面開いたり更新したらとるでいいのでは」(ブラック経由)。確かめ: D1 の discord_daily、`tests/discord-admin.test.ts`。
- **Y-46b Discord に直に書かれた要望も管理画面の受け箱に出す**: 管理画面を開いた時と「取り直し」の時だけ、管理画面のサーバーが live の `POST /discord/pull` (鍵なし・体を読まない) を叩き、live が Bot のトークンで今読んでから (トークンは live の secret だけ、手元に置かない Y-90)、`discord_daily` の直近 30 日を D1 から読む。見張り (Y-111) では読み直さない。live は叩いた人にかかわらず全体で前の読みから 2 分あける (`discordPullGapMs`、見る人の数で外への問い合わせを増やさない Y-42)、管理画面のサーバーも 60 秒の内は 2 回目を頼まない。見当: 1 回 = Discord 5 回・D1 の読み 5 行・書き 4 行、開くか取り直すたびに 1 回 (一番多くて 2 分に 1 回 = 1 日 720 回・Discord 3,600 回、Discord の限り 1 秒 50 回の遠く下)。並べ方: 人の書き込み (bot・webhook = こちらが流した要望管理君・日報報告君などは外す) を札「Discord」で並べる。1 行 = 同じチャンネルで同じ人が 30 分以内に続けて書いた物 + Discord の「返信」でつながる物。行の id は会話の最後の書き込みから作る `dc-<snowflake の 36 進>` で、済み・保留はサイトの要望と同じ印 (`done.json`・`hold.json`、Y-120・本番に書かない)、続きが来ると id が替わって「返事なし」へ戻る (Y-120b と同じ)。返事は Discord で人が直に置く (管理画面の返事の欄は出さず「Discord で開く」。Bot は書かない Y-46。返事の口 write.mjs が `dc-` を断る守りは G-48 の印の後に足す)。こちらの人 (`data-cache/admin/discord-staff.json` に Discord の表示名を並べる、git の外) の書き込みは会話の中に「こちら (Discord)」で出し、行の id・題にしない。こちらの人だけの物は並べない。作りは `scripts/admin/discord-req.mjs`・live の `discord.ts` の pullDiscordNow。
  - 有効。出どころ: オーナー 12-23「たてて」(ブラック経由、経緯は history/system.md)。確かめ: `tests/discord-admin.test.ts`・作り物の管理画面 (`fake.mjs` の見本の 1 行)。
- **Y-47 24 時間見張らない**: 〔口〕 サーバーの見張りは毎朝 (使用量・異常・要望) と大きな確かめの前後だけ。常に回す見張り役は置かない。
  - 有効。出どころ: docs/org/analytics/README.md 5 (10-26)。確かめ: —。

### E2. 受け口の表 (表から作る)

サーバーの数の決まり・道ごとの鍵はコードの表が正 (段 3、12-04)。この節は台本が作り、上の行の文の数と違えば表が正。表を変える = 決まりを変える (先にオーナーと揉む)。見張り: `node server/live/scripts/gates-table.mjs --check`。

<!-- 受け口の表から作る (server/live/scripts/gates-table.mjs --write)。手で直さない -->

#### 数の決まり (live の Worker = `server/live/src/gates.ts` の LIMITS、web の Worker = `server/web/limits.js` の WEB_LIMITS)

| 中身 | 値 | 決まり | 表の名前 |
|---|---|---|---|
| 人の記事へのリンク (exiledesk.com/blog/u/<id>/) | 20 本 | P-28 | live postLinks |
| 人の記事の題 (全角 40 字 = 半角 80) | 80 幅 | P-37 | live postTitleWidth |
| 人の記事の本文 (記号を除いた字) の下限 | 200 字 | P-37 | live postMinChars |
| 人の記事の本文の md | 40,000 字 | P-37 | live postMaxChars |
| 人の記事の外へのリンク (人の記事へのリンクは数えない) | 20 本 | P-37 | live postMaxLinks |
| 人の記事の書く口: 同じ IP から 1 分に (POST_RL) | 60 回 | P-40 | live postPerMinute |
| 人の記事を新しく作る: 同じ IP から 1 時間に | 5 本 | P-40 | live postNewPerHour |
| 人の記事: 1 人の書きかけ・見る待ち・通らなかった物 (no) を合わせて | 20 本 | P-40 | live postOpenMax |
| 人の記事の保存: 同じ記事に続けて保存できる間 | 10 秒 | P-40 | live postSaveGapMs |
| 人の記事の投稿: 1 人が続けて投稿できる間 | 1 分 | P-40 | live postSubmitGapMs |
| 人の記事の書く口の要求の本文 (画像の外) | 192 KB | P-40 | live postMaxBody |
| 人の記事の画像: 1 記事に | 20 枚 | P-41 | live postImagesPerPost |
| 人の記事の画像: 1 人 24 時間に (消した物も数える) | 30 枚 | P-41 | live postImagesPerDay |
| 人の記事の画像: 1 枚 | 1,200,000 バイト | P-41 | live postImageMaxBytes |
| 人の記事の画像の合計 (記事の D1 exiledesk-posts の 500 MB の内。超えたら新しい画像を断る、P-95) | 300,000,000 バイト | P-41 | live postImagesTotalBytes |
| コメントの本文 | 400 字 | P-73 | live commentMaxChars |
| コメントの改行 | 5 個 | P-73 | live commentMaxBreaks |
| コメントの URL | 1 個 | P-73 | live commentMaxUrls |
| コメント: 同じ名前の同じ本文を断る間 | 10 分 | P-73 | live commentRepeatMs |
| いいね: 同じ IP から 1 分に (REACT_RL。wrangler.jsonc の ratelimits とそろえる) | 30 回 | P-76 | live likePerMinute |
| いいね: 1 端末が 24 時間に押して付いている数 | 200 件 | P-76 | live likePerDay |
| コメント: 1 名前が続けて書ける間 | 1 分 | P-76 | live commentGapMs |
| コメント: 1 名前 24 時間に (消した物も数える) | 50 件 | P-76 | live commentPerDay |
| コメント: 同じ IP から 1 時間に | 20 件 | P-76 | live commentPerHourIp |
| コメント: 1 記事に (消した物も数える) | 500 件 | P-76 | live commentPerPost |
| 人の記事の OGP の絵: 1 枚 (D1 の 1 行 2 MB の内) | 1,900,000 バイト | P-98 | live postOgMaxBytes |
| /r/new: 同じ IP から (下の間に) | 20 本 | Y-32 | web recipePerIp |
| /r/new: 同じ IP の数を数える間 | 10 分 | Y-32 | web recipePerIpMs |
| /r/new: 全体で (下の間に) | 2,000 本 | Y-32 | web recipePerDay |
| /r/new: 全体の数を数える間 | 24 時間 | Y-32 | web recipePerDayMs |
| /s/new: 運試しの code | 8,000 字 | Y-32 | web spamCodeMax |
| /s/new: 同じ IP から (下の間に。もうある中身は数えない) | 20 本 | Y-32 | web spamPerIp |
| /s/new: 同じ IP の数を数える間 | 10 分 | Y-32 | web spamPerIpMs |
| /r/new: カード絵の値 card の JSON (超えたら card を捨てる) | 3,000 字 | Y-35 | web recipeCardMax |
| カード絵の値: MOD の行 | 8 行 | Y-35 | web recipeCardMods |
| /r/new: code | 200,000 字 | Y-35b | web recipeCodeMax |
| /r/new: 本文の上限 = code の上限 + これ (カード絵の値と JSON の枠) | 4,000 字 | Y-35b | web recipeBodyExtra |
| /r/<id>: これより長い code は丸ごと展開せず頭だけ読む | 16,000 字 | Y-35b | web recipeFullMax |
| /r/<id>: 頭だけ読む時に展開する長さ | 4,000 字 | Y-35b | web recipeHeadMax |
| 要望の本文 | 4,000 字 | Y-43 | live feedbackMaxText |
| 要望の連絡先 (超えた分は切る) | 200 字 | Y-43 | live feedbackMaxContact |
| 要望の画面の状態の添付 (JSON の字数) | 192 K 字 | Y-43 | live feedbackMaxContext |
| 要望 (KV fb:) を残す | 90 日 | Y-43 | live feedbackKeepDays |
| 返事 (KV fbr:) を残す (置き方は R-20) | 180 日 | Y-43 | live replyKeepDays |
| 要望の画像: 1 回に (後から足すのは合わせて 3 倍まで) | 3 枚 | Y-43 | live imagesPerSend |
| 要望の画像: 1 枚 | 1,200,000 バイト | Y-43 | live imageMaxBytes |
| 要望の画像 (D1 fb_images) を残す | 90 日 | Y-43 | live imageKeepDays |
| 要望・後から足す画像: 同じ IP から 1 分に | 1 件 | Y-43b | live feedbackPerMinute |
| 要望・後から足す画像: 同じ IP から 1 時間に | 10 件 | Y-43b | live feedbackPerHour |
| シミュの「不具合を送る」: 続けて送れる数 | 3 件 | Y-43b | live treeStopBurst |
| シミュの「不具合を送る」: 続けての数を超えた後にあける間 | 1 分 | Y-43b | live treeStopGapMs |
| シミュの「不具合を送る」: 同じ IP から 1 時間に | 20 件 | Y-43b | live treeStopPerHour |
| 異常の控え: 同じ物を 1 回だけ控える間 | 6 時間 | Y-44 | live alertOnceSec |
| 異常の控え (KV alertlog:) を残す | 2 日 | Y-44 | live alertKeepSec |
| 訪問の急な減り: 9:00 から見始めるまで | 3 時間 | Y-44b | live visitDropFromHours |
| 訪問の急な減り: 今日ここまでが相手 (昨日・一昨日・7 日前の同じ時刻までの真ん中) のこれ未満で控える | 0.5 倍 | Y-44b | live visitDropRatio |
| 訪問の急な減り: 相手がこれ未満の時は比べない | 100 訪問 | Y-44b | live visitDropMinBase |
| 訪問の途切れ: 直近のこの間が 0 件で控える | 3 時間 | Y-44b | live visitZeroHours |
| 訪問の途切れ: 相手の同じ間がこれ未満の時は見ない | 20 訪問 | Y-44b | live visitZeroMinBase |
| Discord を読む Bot: 1 回の起動で叩く | 45 回 | Y-46 | live discordMaxCalls |
| Discord を今読む口 (管理画面を開いた時・取り直し): 前の読みからあける間 (だれが叩いても全体で) | 120,000 ミリ秒 | Y-46 | live discordPullGapMs |
| 記録 /log の 1 便の本文 | 512 KB | Y-60 | live logMaxBody |
| 操作の印 /event の 1 便 | 50 件 | Y-61 | live eventMaxPerBatch |
| 記録しない端末: D1 nolog から読む数 | 500 台 | Y-63 | live nologMaxUids |
| D1 の記録の整理: これを超えたら | 390625 KB | Y-66 | live logsLimitBytes |
| D1 の記録の整理: ここまで下げる | 360,000,000 バイト | Y-66 | live logsTargetBytes |
| D1 の記録の整理: 1 回に消す | 5,000 行 | Y-66 | live logsPruneBatch |
| D1 の記録の整理: 中身に掛ける入れ物の倍 (索引・ページの余り。12-23 の実測) | 1.35 倍 | Y-66 | live logsOverhead |

#### 道 (live の Worker = `server/live/src/gates.ts` の ROUTES。鍵の口 = Y-93、誰でも書ける口 = Y-94)

| 道 | 方法 | 鍵 | 誰でも書ける | 数・大きさ | 中身 | 持ち主 |
|---|---|---|---|---|---|---|
| `/boot.json` | GET | 誰でも |  | 端のキャッシュ | 配信 + 相場 + 本日の訪問者 (Y-40) | 分析 |
| `/ranking.json` | GET | 誰でも |  | 端のキャッシュ (次の取り直しの 7 分後まで、Y-40) | 相場のランキングの表 (E-07) | 分析 |
| `/ranking-history.json` | GET | 誰でも |  | 端のキャッシュ (1 品ずつ、次の取り直しの 7 分後まで、E-07) | 1 品の値段の推移 (E-07) | 分析 |
| `/uniques.json` | GET | 誰でも |  | 端のキャッシュ (次の半分の取り直し = 毎時 30 分・45 分の 7 分後まで。無い時は取らず 404) | ユニークの相場の表 (アプリのタブ「ユニーク」、A-19b) | 分析 |
| `/live.json` | GET | 誰でも |  | — | 配信の状態 | 分析 |
| `/health` | GET | 誰でも |  | — | 動いているか | 分析 |
| `/feedback/replies` | GET | 誰でも |  | — | 自分の要望の返事を聞く | 分析 |
| `/log` | POST | 誰でも | ○ | 記録 /log の 1 便の本文 512 KB | 分析の記録 (窓なしの Chrome・記録しない端末は置かない、Y-64・Y-63) | 分析 |
| `/event` | POST | 誰でも | ○ | 操作の印 /event の 1 便 50 件 | 操作の印 (同上) | 分析 |
| `/forget` | POST | 誰でも | ○ | uid の形だけ (自分の端末の記録を消すだけ) | 記録しない端末 (Y-63) | 分析 |
| `/feedback` | POST | 誰でも | ○ | 同じ IP から 1 分に 1 件・同じ IP から 1 時間に 10 件・続けて送れる数 3 件・続けての数を超えた後にあける間 1 分・同じ IP から 1 時間に 20 件・要望の本文 4,000 字・要望の画面の状態の添付 (JSON の字数) 192 K 字・1 回に (後から足すのは合わせて 3 倍まで) 3 枚・1 枚 1,200,000 バイト | 要望・バグ (bot よけの欄あり) | 分析 |
| `/feedback/<id>/images` | POST | 誰でも | ○ | 同じ IP から 1 分に 1 件・同じ IP から 1 時間に 10 件・1 回に (後から足すのは合わせて 3 倍まで) 3 枚・1 枚 1,200,000 バイト | 後から画像を足す (送った端末だけ) | 分析 |
| `/discord/pull` | POST | 誰でも |  | 前の読みからあける間 (だれが叩いても全体で) 120,000 ミリ秒 | Discord を今読む (管理画面を開いた時・取り直し、Y-46b)。体を読まない。全体で 2 分に 1 回 | 分析 |
| `/ai-review/flush` | POST | 誰でも |  | 体を読まない。同じ日は 1 回だけ流す | AI の評価と見解を #日報 へ (Y-45) | 分析 |
| `/feedback/reply` | POST | 鍵 (ヘッダー) |  | — | 要望への返事を書く (R-20) | 分析 |
| `/feedback.json` | GET | 鍵 (ヘッダー) |  | — | 要望の一覧 | 分析 |
| `/feedback/<id>.json` | GET | 鍵 (ヘッダー) |  | — | 要望 1 件 | 分析 |
| `/feedback/image/<id>` | GET | 鍵 (ヘッダー) |  | — | 要望の画像 | 分析 |
| `/logs/day` | GET | 鍵 (ヘッダー) |  | — | 1 日分の記録 | 分析 |
| `/refresh` | GET | 鍵 (ヘッダー) |  | — | 配信を今すぐ調べ直す | 分析 |
| `/errors.json` | GET | 鍵 (ヘッダー) |  | — | 画面のエラー | 分析 |
| `/kv-usage.json` | GET | 鍵 (ヘッダー) |  | — | KV の使用量 | 分析 |
| `/daily/fetch.json` | GET | 鍵 (ヘッダー) |  | — | デイリーの週の取得の結果 (Y-53) | 分析 |
| `/__sim/export` | GET | 試しの Worker + 鍵 (ほかは 404) |  | — | 試しの Worker の書き出し | 分析 |
| `/__sim/compare` | GET | 試しの Worker + 鍵 (ほかは 404) |  | — | 試しの Worker の比べ | 分析 |
| `/daily/roll.json` | GET | 鍵 (ヘッダー) |  | — | 16:00 の切り替えの材料 | デイリー |
| `/daily/topic` | POST | 鍵 (ヘッダー) |  | 本文 1MB | お題・締めを書く | デイリー |
| `/daily.json` | GET | 誰でも |  | 端のキャッシュ | 今日のお題 | デイリー |
| `/daily/recipe.json` | GET | 誰でも |  | — | 順位のレシピ | デイリー |
| `/daily/past.json` | GET | 誰でも |  | — | 過去のお題の一覧・1 日分 (D-50m、端で覚える) | デイリー |
| `/daily/box.json` | GET | 誰でも |  | — | クラフト箱の状態 | デイリー |
| `/daily/topic-ping` | POST | 誰でも |  | 体を読まない。お題 1 つに 1 通だけ流す (D-85b) | お題を #日報・報告 へ | デイリー |
| `/daily/nick` | POST | 誰でも | ○ | Y-94b (1 IP 1 時間 5 件 + 1 分 60 回) | 名前 | デイリー |
| `/daily/start` | POST | 誰でも | ○ | Y-94b (1 IP 1 分 60 回) | 挑戦を始める | デイリー |
| `/daily/mine` | POST | 誰でも | ○ | Y-94b (1 IP 1 分 60 回) | 自分の挑戦 | デイリー |
| `/daily/submit` | POST | 誰でも | ○ | Y-94b (1 IP 1 分 60 回・本文 2MB) | 提出 | デイリー |
| `/daily/note` | POST | 誰でも | ○ | Y-94b (1 IP 1 分 60 回) | ひとこと | デイリー |
| `/daily/giveup` | POST | 誰でも | ○ | Y-94b (1 IP 1 分 60 回) | あきらめる | デイリー |
| `/daily/title` | POST | 誰でも | ○ | Y-94b (1 IP 1 分 60 回) | 称号 | デイリー |
| `/daily/box` | POST | 誰でも | ○ | Y-94b (1 IP 1 時間 5 件 + 1 分 60 回) | クラフト箱の投稿 | デイリー |
| `/daily/live` | POST | 誰でも | ○ | Y-94b (1 IP 1 分 60 回) | 挑戦の間の木の控え (D-57) | デイリー |
| `/daily/view` | POST | 誰でも | ○ | Y-94b (名前なしは IP の印ごとに 1 行 + 1 分 60 回) | 順位のレシピを開いた記録 | デイリー |
| `/post/mine` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・人の記事の書く口の要求の本文 (画像の外) 192 KB | 人の記事: 自分の記事の一覧 | 分析 |
| `/post/get` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・人の記事の書く口の要求の本文 (画像の外) 192 KB | 人の記事: 自分の記事 1 本 | 分析 |
| `/post/save` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・人の記事の書く口の要求の本文 (画像の外) 192 KB・同じ IP から 1 時間に 5 本・1 人の書きかけ・見る待ち・通らなかった物 (no) を合わせて 20 本・同じ記事に続けて保存できる間 10 秒 | 人の記事: 保存 (新規・直し) | 分析 |
| `/post/submit` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・1 人が続けて投稿できる間 1 分・人の記事の題 (全角 40 字 = 半角 80) 80 幅・人の記事の本文 (記号を除いた字) の下限 200 字・人の記事の本文の md 40,000 字・人の記事の外へのリンク (人の記事へのリンクは数えない) 20 本・人の記事へのリンク (exiledesk.com/blog/u/<id>/) 20 本・1 記事に 20 枚 | 人の記事: 投稿 (機械の確かめ P-37 → Discord) | 分析 |
| `/post/image` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・1 枚 1,200,000 バイト・1 記事に 20 枚・1 人 24 時間に (消した物も数える) 30 枚・人の記事の画像の合計 (記事の D1 exiledesk-posts の 500 MB の内。超えたら新しい画像を断る、P-95) 300,000,000 バイト | 人の記事: 画像を足す (multipart) | 分析 |
| `/post/image-delete` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・人の記事の書く口の要求の本文 (画像の外) 192 KB | 人の記事: 画像を消す | 分析 |
| `/post/og` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・1 枚 (D1 の 1 行 2 MB の内) 1,900,000 バイト | 人の記事: OGP の絵 (1200×630 の PNG、出した記事に 1 枚、P-98) | 分析 |
| `/post/delete` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・人の記事の書く口の要求の本文 (画像の外) 192 KB | 人の記事: 消す (P-35) | 分析 |
| `/post/list.json` | GET | 誰でも |  | 端のキャッシュ 5 分 | 人の記事: 出した記事の新しい順 (みんなの記事 P-09) | 分析 |
| `/post/like` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・同じ IP から 1 分に (REACT_RL。wrangler.jsonc の ratelimits とそろえる) 30 回・1 端末が 24 時間に押して付いている数 200 件 | 人の記事: いいね (名前なし、1 端末 1 回、P-71) | 分析 |
| `/post/comments` | GET | 誰でも |  | 端のキャッシュ 1 分 | 人の記事: コメントの並び (P-73) | 分析 |
| `/post/comment` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・1 名前が続けて書ける間 1 分・1 名前 24 時間に (消した物も数える) 50 件・同じ IP から 1 時間に 20 件・1 記事に (消した物も数える) 500 件・コメントの本文 400 字・コメントの改行 5 個・コメントの URL 1 個・同じ名前の同じ本文を断る間 10 分 | 人の記事: コメントを書く (名前が要る、P-72〜P-74) | 分析 |
| `/post/comment-delete` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・人の記事の書く口の要求の本文 (画像の外) 192 KB | 人の記事: 自分のコメントを消す (P-75) | 分析 |
| `/post/notice` | POST | 誰でも |  | 同じ IP から 1 分に (POST_RL) 60 回・人の記事の書く口の要求の本文 (画像の外) 192 KB | 人の記事: 自分の記事に付いたコメントの数 (P-79b) | 分析 |
| `/post/notice-seen` | POST | 誰でも | ○ | 同じ IP から 1 分に (POST_RL) 60 回・人の記事の書く口の要求の本文 (画像の外) 192 KB | 人の記事: コメントの知らせを見た (P-79b) | 分析 |

web の Worker の書ける口: `/r/new` (数は上の Y-32・Y-35・Y-35b)・`/s/new` (数は上の Y-32)。

<!-- ここまで 受け口の表 -->

### F. データの流れ

- **Y-50 出どころの順は E-01、作り直しは台本で**: 〔口〕 ゲームのデータの出どころの順と食い違いの決め方は E-01〜04。同梱のデータは `scripts/` の作り直しの台本で作り (表は ARCHITECTURE.md「データの出どころ」)、手で直す値は直しのファイルに出どころ付きで置く (E-04)。データの直しの持ち主はジン部長。
  - 有効。出どころ: E-01〜04、ARCHITECTURE.md。確かめ: engine.md の確かめ方。
- **Y-51 相場はサーバーが取って全員に同じ物を配る**: poe.ninja の economy (取り方・リーグ・値段の形・出さない品は engine.md E-07〜09、持ち主はジン部長) → live の cron (毎時 15 分) → KV `ranking` (ランキングの表) → /ranking.json → 画面とアプリ (相場ストアの形は読む側が同じ関数で作る、表示の通貨は `state/display-currency.ts`)。デイリーのお題の相場の写しも同じ表から作る (`market.ts` の `marketJsonOf`)。ビルドの時に控え `ranking-fallback.json` を /ranking.json の写しで作る。KV は表の `ranking` と、同じ cron が表から貯める値段の推移 `ranking-hourly` (48 時間、毎時書き直す)・`ranking-daily` (日ごと 7 日分、1 日 1 回足す) の 3 つ (書きは 1 日 50 回ほど、外への本数は増えない。形と配り口 /ranking-history.json は engine.md E-07)。`market` は 12-21 の次の出しで止めた。
  - 有効 (本番のサーバーは次の出しから)。出どころ: 10-07・10-10 (boot.ts・market.ts)、12-17 (フォージマークの穴埋め)、12-21 オーナー「進めて」(出どころを poe.ninja の 1 つに・読み先をランキングの表 1 つに)。確かめ: /ranking.json の at が 1 時間以内。
- **Y-52 外の API を試しに叩かない**: 〔口〕 Claude・部長は調べ物で外の API (poe2scout・poe.ninja) を叩かない。公式の取引所 (トレード) は Y-42b。仕様の確かめで 1〜2 本だけなら先に断ってから。読むだけのページ (poe2db・wiki・ドキュメント) はよい。スキンの poe2db 取り直しは 1 日 1 回まで。
  - 有効。出どころ: 09-16 (メモ api-probing-policy)、docs/org/skins/README.md 2。確かめ: —。
- **Y-42b 公式トレードはオーナーが見る**: 〔口〕 AI は公式トレードを数えない・API を叩かない。検索の URL (`?q=`) を作って渡すだけ。
  - 有効。出どころ: オーナー 11-05「次から俺が調べるよ URL渡して貰ったら調べるよ」。確かめ: 渡した URL をオーナーが開く。
- **Y-53 デイリーの週の取得 (poe.ninja) は 12-16 にやめた・Y-52 の例外は今は無い**: 週 1 回、家の PC の予定のタスク (`scripts/daily-fetch-home.mjs`) が poe.ninja の上位プレイヤーの装備を取っていた形 (D-80b、11-05〜) は 12-16 にやめた。11-23 から取れず (index-state から snapshotVersions が消え、新しい口 `api/protected` は台本から 403)、予定のタスクも消した。毎日の台本の取り直し (`daily-roll.mjs` から `daily-fetch-home.mjs --more`) も外した。いま poe.ninja を叩く道は無く、Claude・部長も叩かない (Y-52)。server/live の cron の取得は 12-10 に外したまま。取るコード (`server/live/src/ninja/` の `ninjaTick`・`daily-fetch-home.mjs`) と表 (`ninja_ctl`・`ninja_job`・`ninja_memo`・`daily_fetch_items`) は戻せるように消さずに置くが、使っていない。デイリーは貯めた型で回る (D-80b・D-80e)。回し方・止め・上限・間隔の元の全文は記録の紙 history/system.md の 12-16 の節。
  - 有効。出どころ: オーナー 12-16「んで忍者にかんしては諦めよう。他の代替案考えます」・予定のタスクは「止めて 削除でおk」。確かめ: `scripts/daily-roll.mjs` に `daily-fetch-home` を呼ぶ所が無い。
- **Y-53b poe2db の毎日の写し**: 毎日 9:00 に家の PC のアプリの予定のタスク「毎朝の日報」(`~/.claude/scheduled-tasks/scheduled-task/SKILL.md`) の段 0 が裏で `scripts/poe2db-daily.mjs` を 1 回回し (Windows のタスクスケジューラの別の登録は 12-14 にやめた)、poe2db を取って前の写しと比べ・エミュのデータと突き合わせる (取り方・間隔はリサーチ長の README「poe2db の取り・比べ・突き合わせ」、1 頁 1.2 秒おき)。同じ回でうちの /ranking.json だけを読み、相場のリーグが変わった・古い (3 時間より前)・品 0・poe.ninja から取れなかった種類・404 (表が空) を拾う (12-21 に /boot.json の market の欄を外した後も台本が /boot.json を読み、12-22・23 に「相場が空」と誤って出た。12-23 に読み先を直した)。差が 0 で相場に何も無ければ黙り、あれば `progress/poe2db-daily-notice-<日>.md` を書く。毎回の結果は `progress/poe2db-daily-last.json` の 1 行 (`line`) にし、9:00 の日報 (Y-45) の「裏の作業」に載せる。日報は段 0 の終わりを待って (90 分まで) 書くので、載せるのはふつう今日の回 (待ちきれない日は済んでいる一番新しい回、日付つき)。48 時間より古い・落ちた・取れなかった頁・札 (newItemPopup) の読めない品の頁が前の回より 20 以上多いか品の頁の 5% を超える (頁の形が変わって読み手が札を拾えない。前も今も読めない日は差 0 になるので差とは別に数える、01-01) があれば ×。鍵は使わず、D1・KV・Discord に書かない。写しは data-cache に新しい日付 3 つだけ残す。Y-52 のスキンの poe2db 取り直しとは別枠。
  - 有効。出どころ: オーナー 12-12「いや、こういうのは1日ごとに差分ないかって話よ」(経緯は記録の紙)。確かめ: `node scripts/check-poe2db-daily.mjs` (⑥ = 予定のタスクに段 0 があり、タスクスケジューラに別の登録が無い)。
- **Y-53c Y-53b の差を毎朝エミュに照らし、決まった形の直しだけ自動で commit**: 同じ予定のタスクの段 B2 (段 0 の取りの後・日報 Y-45 の前、落ちても日報は回す) が、その日の poe2db の回に差があり、まだどの紙 (`docs/org/emulator/notes/*-poe2db-diff.md`) にも `poe2db-crawl-<その回の日>/` が書かれていない時だけ、ジン部長の手の照らし合わせ (12-12・12-14 の紙が手本) と同じ形で差をエミュのデータ (client100 の表) に照らし、1 物 1 行の紙 `<書いた日>-poe2db-diff.md` を書く。照らすかどうかに関わらず、段 0 がその日の回を終えた日は、ジン部長の台本 `scripts/build-mod-text-ja-100.mjs --check --cache <その日の us の写し>` (MOD の日本語の表と外の正解の照らし、書き換えない) も回し、差は直さず日報とジン部長へ渡す。
  - 直してよいのは 3 つだけ: ① poe2db の us の部位の頁から消えた 1.0 の新しい MOD の段を `scripts/_db-100-drop-gone.mjs` で外す ② `client-100-bases.json` にあるベースの数を品の頁の値に直す (クライアントの DropLevel と合う時) ③ `currency-hover-100-ja/en.json` にある品の説明の文を poe2db の文に合わせる。1 回で 3 物・MOD 150・ベース 10 品まで、段は 60 分まで、差の合計が 3000 を超える回は照らさず手へ。
  - 直さない (紙に書いて手へ・オーナーの問いへ): 新しい品・部位・ベースを足す・棚に出す、コード (.ts・.vue)・台本、設計図、見張りの控えとフック (G-48 の印は置かない)、オーナーの決めになる物、決着済み (前の紙の答え)、始めた時に作業の木で既に変わっているファイル。
  - 直した後に check-client-100 (CLIENT100=1)・check-poe2db-100・check-golden・check-engine-entry・型を回し、1 つでも落ちたら自分の直しを戻して「手へ」。commit は紙と直したファイルと出し待ちの表だけ (直し 0 でも紙は commit)、push しない。フックで止まれば直しを戻す。直した物は出し待ちの表 (`docs/pending-release.md`) に日英の更新内容つきの行を足す。オーナーの見た目の OK (R-09 ②) は待たず、最終チェック長が次の出しでこの表から拾って出す (R-09 の例外。出すのは今までどおりオーナーの「出して」の後)。
  - 日報 (Y-45) の「裏の作業」に `poe2db 照らし ○ 直し <数> (commit <hash>)` の形で 1 行 (照らさなかった日は無し)。直しの要・不要と訳・直した物の要点は日報の 🗂 の行 (Y-45b) に、問いは本文の「poe2db の問い」の 1 行。手順の正は予定のタスクの SKILL.md (`~/.claude/scheduled-tasks/scheduled-task/`)。
  - 有効。出どころ: オーナー 12-14 の B (直しまで自動) と、見た目の OK を待たない事は「最終チェック長で出す時にどのみち何直したか分かるから別にいいよな自動で」(経緯はブラック 271 の頼みの紙)。確かめ: `node scripts/check-poe2db-daily.mjs` の ⑤ (SKILL.md に段 B2 の要が残る)、次の 9:00 の日報の行と、その日の紙・commit。

### G. 記録と分析

- **Y-60 画面は logRecord を呼ぶだけ**: 記録は画面から `logRecord(kind, data)` (`src/utils/log-record.ts`) を呼ぶだけ。送るのは `src/services/telemetry/log-sender.ts` が画面を離れる時にまとめて 1 回 (1 時間に 1 回まで)。操作の印 (`src/web/track.ts`) も同じ便。新しい画面・機能には分析に使える物を残す。
  - 有効。出どころ: オーナー 10-09「分析に使えるやつは全てログに、サーバー重くならない仕組みで」「アクセス最低限に」(メモ analytics-logs)。確かめ: 窓なしで `__exiledeskLog` を横取り。
  - 1 便の上限は本文 500,000 字 (受け口 512 KB に収める、`src/services/telemetry/log-sender.ts`・`_blog-client.js`)。
- **Y-60b 足取りの記録**: どこで止まったかを分ける物は次の形で残す。どれも `logRecord` の 1 便で、D1 の行も Worker の回数も増えない。`visit` に lang (開いた時の言語)・langFrom (url = `?lang=` / saved = この端末で前に選んだ / browser = 一度も選んでいないのでブラウザの言語)・w (窓の幅)。`lang` {from, to, s} = 言語を押して替えた時に 1 件。`tree_recipe_open` {ok} = 共有のレシピを開いた・壊れていた。`tree_odd` {v, n: 回した人数, cards: [{kind: goal|ess|low, step, hand, ess?, mod: ["<modId>×n"] 3 つまで, n}] 5 枚まで, aims: ["<modId>#<段>"], base, t: 木の形の短い鍵} = 100 人回しの終わりに予測不可があった時 (S-33e ⑩、1 人 (端末) 1 回きり)。`tree_stop` {v, n: 回した人数, stuck: 止まった人数, bug: 不具合で止まった人数, cards: [{kind: shape|noOut|backDiff|noBack|split|noBox, step, hand?, omens?, n, s: 止まり方の短い訳 80 字まで}] 3 つまで, base, t: 木の形の短い鍵} = 100 人回しの終わりにサイトの不具合の止まりがあった時 (シミュの run D14b・D14c、同じ木の同じ止まりは端末から 1 回、1 端末 5 件まで)。`blog_read` {slug, lang, p: 読んだ深さ %, s} = 記事を離れる時。シミュの `sim_trail` の操作に attach-open・pick-goal-mod (詳しく = 付け方)・goal-blocked (詳しく = 断りの文の頭)・remove-goal-mod・mark-fracture・goal-need-mod (詳しく = 狙いのレア度)・goal-done (詳しく = 狙いの数)・start-ask・start-go (white-normal | white-plus | multi | fractured | four。white-* は MOD を選ばずに始めた時の白の始め方)・cancel "start-ask"・report-open。
  - 有効。出どころ: オーナー 11-02「これ作らせてくれ 他にもこういった分析の幅が広がるようなものすべてチェックして必要なら全て追加で」(経緯は記録の紙)。12-10 に `ui`・`stay`・`link` の記録を紙から消した (logRecord で作られておらず、その形の記録は無い。見ていた秒は track.ts の印の便の stay、押した数は Y-67 の ui_tally。オーナー 12-10 D の答え (おすすめ)、d47 #32)。確かめ: 窓なしで `__exiledeskLog` を横取り。
- **Y-61 記録は D1、印は AE**: 記録は D1 `logs` に 1 まとまり 1 行 (中身はサーバーで解かない)、操作の印と画面のエラーは AE (3 か月)。本日の訪問者は D1 の記録の `visit` の件数 (開くたびに 1、同じ人が 2 回来たら 2) を 1 時間に 1 回数えて KV に置き (AE からは数えない)、/boot.json に乗せる (来た人ごとに数えない)。
  - 有効。出どころ: 10-09・10-11・10-15・12-29 (index.ts の updateVisitors・logs.ts の visitsBetween)。確かめ: `scripts/pull-logs.mjs <日>`、D1 は `wrangler d1 execute exiledesk-logs --remote`。
- **Y-62 人が分かる物を記録しない**: 記録に名前・IP・ログイン情報を入れない。cookie は使わない。端末の印 (uid) は端末の乱数。
  - 有効。出どころ: メモ analytics-logs の How to apply、server/live/README.md「cookie なし、名前や IP は無い」。確かめ: コードを読む (logRecord を呼ぶ所)。
- **Y-63 記録しない端末**: 端末で「記録しない」(Web の下の行・`?nolog=1`) をオンにすると `/forget` が D1 の今までの記録を消し、以後その端末の /log・/event を捨て、AE の集計からも外す。オーナーの端末は付け済み。サーバーは記録しない端末の一覧を 30 分覚える (`forget.ts` の MEMO_MS) ので、入れた直後の便は別の起動で最大 30 分置かれうる。
  - 有効。出どころ: オーナー 10-10「完全に消したい、情報としていらん」(forget.ts)。確かめ: `?nolog=1` で開いた時の 1 行の表示。
- **Y-64 確かめの記録を本番に混ぜない**: 開発版 (1440・1461) は記録を送らず、1460 は手元の Worker で捨てる。localhost・*.localhost で開いた Web と録画モード (`?rec=1`) もいつも送らない (`src/utils/no-log.ts`)。窓なしの Chrome (UA に HeadlessChrome) の /log・/event はサーバーが置かない。数え始めは `STATS_SINCE` (2026-10-09T11:15:51Z、前の分は消さずに数えない)。
  - 有効。出どころ: 10-09 (STATS_SINCE)・10-24 (窓なしを外す、preview-prod.mjs)。確かめ: index.ts の HeadlessChrome の行、Y-102。
  - 開発の dev サーバーだけの例外は U-33 (オーナーが URL で触った操作を手元の `.dev-logs/` に足す)。U-33 に無い受け口 (`scripts/vite-dev-log.mjs`) の側: `.dev-logs/YYYY-MM-DD.jsonl` は git に入れない、本文は JSON 1 つか配列で 1 つが 1 行、サーバーへは送らない、よそのページからの POST と窓なしの Chrome は置かない。出どころ: オーナー 11-02「シミュだけやないよ触ったボタン全てな」「必ず俺がURLで触った奴」。
- **Y-65 チュートリアルの手は記録しない**: チュートリアルの手は emu_use・履歴に入れず、`tutorial` {c: コース, e: start | clear} と、どの手で止まったかの `tutorial` {c, e: step | retry, i: 手の番号} (手の中身は入れない、11-02) だけ残す。
  - 有効。出どころ: オーナー 10-18「チュートリアルの手はいらない」、step・retry は 11-02「分析の幅が広がるようなものすべて」。確かめ: 窓なしで横取り。
- **Y-66 D1 は 400 MB で古い記録から整理する**: D1 の記録 (`logs`) は期間でなく大きさで持つ。毎朝 9:00 (JST、cron `0 0 * * *`) に `server/live/src/logs-prune.ts` が ① D1 の大きさ (問い合わせの `meta.size_after`) が 400 MB 以下なら何もしない ② 超えていたら中身 (logs の body + 要望の画像) を数え、決まった倍 1.35 (索引・ページの余り、12-23 の実測 = 入れ物 349.5 MB ÷ 中身 約 258 MB) を掛けて、400 MB 以下なら消さない (SQLite は消しても入れ物が縮まないため。倍はその日の入れ物 ÷ 中身にしない = 消した後に倍が膨らみ毎朝消し続ける) ③ 倍を掛けた中身も超えていたら logs を古い日から日ごと消して、倍を掛けた中身を 360 MB まで下げる (今日の分は残す、5,000 行ずつ)。消したら異常の控え `記録の整理` に残す。シェア・記録しない端末の表は消さない。今の大きさは毎朝の材料 (`pull-server-notes.mjs` の `d1`) に出し、AI の評価と見解の終わりに 1 行。
  - 有効。出どころ: オーナー 10-28「ギガで管理だな３ＧＢ上限で設定あふっれたら古い奴から整理」。12-05 に 3 GB → 400 MB に直した: 無料は 1 つの D1 が 500 MB まで (5 GB はアカウント全体、Cloudflare の D1 の limits の紙 2026-11-30 版)。1 つの D1 の上限の 8 割で整理を始め、前と同じ 9 割まで下げる (サーバー管理人、ブラック 264 経由でオーナー 12-05「ええな」= P-95 の案ア)。人が書く記事は別の D1 にして、ここの数に入れない。確かめ: 手元の SQLite で 4 つの場合 (入れ物が以下・入れ物だけ超え・中身も超え・今日だけ残る) を回す。12-23 に倍を足した: 倍を掛けないと中身が 400 MB に着く前に入れ物が無料の上限 500 MB に着き (12 月後半は入れ物 1 日 7.5 MB、1-12 ごろの見当)、D1 への書きが全部止まる所だった。同じ日に 10 月の logs (4,535 行) を手で消して空きを作った (オーナー 12-23「B と A で」、ブラック経由)。この時 D1 は入れ物も縮んだ (349.5 → 266.5 MB。縮まないのは手元の SQLite の話で、D1 は縮む)。
- **Y-67 押した数は端末で数えて 1 便に 1 件、押せる物は 1 つずつ名前で分かる**: Web の押せる物 (ボタン・タブ・切り替え・選ぶ欄・リンク) を押した数を、端末の中で名前ごとに数え、離れる時の 1 便 (Y-60) に `ui_tally` {t: {名前: 回数}, s: 開いてから何秒目か} を 1 件だけ載せる (`src/web/ui-tally.ts`、D1 の行も問い合わせも増えない)。後から「どれが何回押されたか」が分かるよう、押せる物は 1 つずつ自分の名前を持つ。名前の付け方: ① 付け札 `data-ui` (短い英数と `- _ . : =`。その画面の頭の語 + 何をする物、例 `vaal-ledger-reset`・`lang=en`。同じ物の選び分けは `=値`。HelpTip・NumStep・CurrencyPicker など使い回しの部品は `.` で始め (`.help`・`.up`・`.currency`)、数える時に近い親の名前を前に付ける = `stage-settings.help`) ② 無ければその物の最初の `data-*` (値が 20 字までの英数なら `=値` も) ③ リンク (`<a>`) は `link:<行き先の種類>@<近い親の名前>` (行き先はよそのサイトなら名前 `poe.ninja`・`youtube.com`、このサイトなら道の頭の 1 段 `about`・`blog`・`page=guide`) ④ どれも無ければ `?<近い親の名前>` (どれか分からない)。名前に入れない物: ボタンの字・入力欄の中身・人の打った物・ジェムや品の名前・URL の残り (クエリ・記事の id) (Y-62)。記録しない端末 (Y-63) とチュートリアルの中 (Y-65、エミュのコースとシミュのチュートリアル) は数えない。1 便 150 名前・1 名前 48 字まで (12 月の 14,184 便で名前の数は上から 1% が 49・一番多い便が 93)。開発版 (1440) は送らずに同じ数えを `window.__uiTallyDev()` で見られる。見張り `scripts/check-ui-names.mjs` (check-all) が、Web の画面と共有の部品の .vue の名前の無い押せる物 (①② の無い button・select・summary・role="button" / "tab"・checkbox / radio) をファイルごとに控え (`check-ui-names.baseline.json`) と比べ、増えたら赤 (控えは下げるだけ)。集計は `analyze-logs.py` の「押した数」(少ない順と、分母 = Web の画面の .vue の付け札の一覧で 0 回の物)。
  - 有効。出どころ: オーナー 11-14「使ってないボタンとか把握したいし分析周りちょっと強化しようか色々無駄を削ごうか」「ボタンの数えも足してええよ」、12-21「前提どのクリックで押せるところ後から何回押されたとか色々分析できるようにしておいてね」「アプリ全体」→「進めて整理で」(ブラック 272 経由)。確かめ: 窓なしで `__exiledeskLog` を横取り、開発版で `__uiTallyDev()`、`node scripts/check-ui-names.mjs`。

### H. 環境・スイッチ・1 日の枠

- **Y-70 開発版は手元だけ**: 〔口〕 環境は 本番・1460・1461・1440 の 4 つ (② の表)。Cloudflare の上に開発版を置かない (web-dev は 10-24 に消した、作り直さない)。作る・確かめるは 1440 (出す前の猿は回さない = R-18)。本番の作り (1460 / 1461、1 回 5 分) を立てる時・数・見る物は R-09。オーナーが触るのは R-13。1440 は共用なので、止める前に使い手 (最終チェック長・シミュ部長など) に聞き、ブラックの交代では前の 1440 を残す。
  - 有効。出どころ: オーナー 10-23「開発版は絶対ローカル」(経緯は記録の紙)。確かめ: —。
- **Y-70b 開発版 1440 の短い URL**: 手元の開発サーバー (vite serve) だけに `/r/<id>` の口を置く。本番・server/web・D1 は触らない。オーナーに木を渡すのはいつもこの短い URL (長い `#recipe=` は貼らない = G-64 ④): 1440 が動いている時に `curl -X POST --data-binary "<#recipe= の後ろ>" http://localhost:1440/r/dev-new` → 返る `{"id":"d-…"}` を `http://localhost:1440/r/d-…` で渡す (中身は `~/.exiledesk/dev-short/`)。元の URL の控えの隣に `<名前>-short.txt` で置く。 — 開発用の道具 (本番に入らない) / オーナー 11-16「本番から開発は実装してもいいでしょ。毎回用意してもらうのめんどくさいし」(ブラック 115 経由)・11-23「てか開発版でもURL短くできんのかね」→ 案ア「アで」(ブラック 160 経由)
  - 本番の短い URL を開く: 本番 `https://exiledesk.com/r/<id>` の返す HTML から `#recipe=` の中身を抜いて `/web.html#recipe=…` へ送る (付けた ?off= などはそのまま渡す)。開発から本番へは送らない (読むのは本番の公開の URL 1 回だけ)。
  - 開発版の木の短い URL: 「URL をコピー」・X に出す の URL は `http://localhost:1440/r/d-<10 字>`。開発サーバーが中身を `~/.exiledesk/dev-short/<id>.txt` (repo の外 = git に入らない、worktree どうしで同じ所) に預かり (POST `/r/dev-new`)、開くと `/web.html#recipe=…` へ送る。開けるのはこの PC の開発版だけ。id は `d-` で始まり本番の id (8 字、`-` 無し) とぶつからない。預けられない時は長い URL。1461 などの本番の作りは今のまま長い URL (S-103b)。
  - レシピの URL を貼る欄 (レシピのページ・ベースを選ぶページ・ツリーの上の帯) に短い URL (本番・開発どちらも) を貼って「開く」/ Enter でも開く: 画面が `/r/<id>?raw=1` を読み、この口が `location.replace("/#recipe=…")` の HTML を返す (本番の画面は同じ所の `/r/<id>` を読む)。
  - 作り `scripts/vite-recipe-short.mjs` (apply: "serve")・`recipe-share` の treeShortUrl (`import.meta.env.DEV` の時だけ)・shortCodeOf。
- **Y-70c 開発版 1440 は画面に入らない所の書き込みで読み直さない**: 開発サーバー (vite.web.config.ts の server.watch.ignored) は progress/・docs/・tests/・server/・shots/・dist/・dist-web/・*.md・*.log・*.out を見張らない (ほかのセッションの書き込みで開いているページが読み直されない)。src の書き換えは読み直す。本番の作りは変わらない。 — 開発用の道具 (本番に入らない) / シミュ手伝い 93 の調べ (1440 の出力に page reload docs/…・progress/… が数十秒おき)、ブラック 134 の案 A
- **Y-71 手元の環境は本番に書かない**: 1460 / 1461 は本番の wrangler.jsonc のまま workerd で立てるが、D1 は手元の写し、記録は Y-64。dist-web (本番に出す物) を触らない。
  - 有効。出どころ: 10-24 (docs/org/analytics/notes/2026-10-24-local-prod-env.md、scripts/preview-prod.mjs)。確かめ: Y-102。
  - 例外: 開発版 (1440・1461) から要望を送ると本番に届く (preview-prod.mjs「本番の /boot.json を読むだけ。要望を送ると本番に届く」)。有効。出どころ: オーナー 10-28「おｋ」(今のまま)。
- **Y-72 本番と開発版の分け目はスイッチ 1 か所**: 本番に出していない物の出し分けは `src/web/release-flags.ts` (RELEASED・`flag()`、名前 → 中身の表 FLAGS は隣の `release-flags-list.ts`) 1 か所で、開発版の印は `DEV_BUILD` (`import.meta.env.DEV` か `VITE_DEV_PREVIEW=1`)。書き方は U-70〜73、開け方は R-02。コースの出し分けだけは別の表 `src/services/tutorial/course-release.ts` (RELEASED・REVIEW、T-07。そこの同じ名前の DEV_BUILD は `import.meta.env.DEV` だけ)。
  - 有効。出どころ: オーナー 10-24「今本番に出てるやつそっくり出す」。確かめ: コードを読む (`flag()` と RELEASED、本番のビルドでは DEV_BUILD が偽)。開発版の側は dev 1440。広告の枠 (`utils/ads.ts` の AD_FRAMES) も DEV_BUILD を使う (10-28)。
- **Y-73 1 日の枠は Worker の回数で数え、操作で増やさない**: 〔口〕 枠に数えるのは Worker が動いた回数だけ (静的なファイルは数えない)。どの画面でも操作で Worker への取り物を増やさない (Y-01・Y-30・Y-40)。普段は枠の 1 割以下に収める。
  - 有効。出どころ: 10-23 (開発版だけで 11.9 万回、docs/org/analytics/notes/2026-10-23-workers-limit.md)・10-25 棚卸し (1 人 1 訪問 2〜4 回、月 10 万 PV でも 1 日 1 万弱)。確かめ: Cloudflare の集計 (毎朝、サーバー管理人)。
- **Y-74 枠の 5 割で先に知らせる**: 〔口〕 Cloudflare の使用量 (Worker ごと・KV・D1) を毎朝と大きな確かめの前後に見て、上限の 5 割を超えそうならブラックへ先に知らせる。
  - 有効。出どころ: docs/org/analytics/README.md 2 (10-23 の 75% の知らせに誰も先に気付けなかった)。確かめ: —。
- **Y-75 本番の設定・お金の掛かる物はオーナーの OK の後**: 〔口〕 本番の Worker の設定・Cloudflare のダッシュボードの設定 (Redirect Rules など)・お金の掛かる設定は、オーナーの OK の後にだけ変える。
  - 有効。出どころ: docs/org/analytics/README.md 3。確かめ: —。
- **Y-76 Workers は無料のまま**: 〔口〕 Workers の有料プラン (月 5 ドル) にしない。枠は作り (Y-30・Y-73) で守る。
  - 有効。出どころ: オーナー 10-28「無料で頑張る」(10-23 の案 2、docs/org/analytics/notes/2026-10-23-workers-limit.md)。確かめ: —。

### I. 英語・SEO

- **Y-80 言語は ?lang= で選んで覚える**: 言語は `?lang=en` / `?lang=ja` で選んで端末に覚える (`exiledesk.lang`)。初めての時はブラウザの言語 (ja 以外は英語)。アプリは日本語だけ。画面の言葉の決まりは U-60〜62。
  - 有効。出どころ: オーナー 10-10 (メモ web-english)、10-17 (?lang=)。確かめ: `src/i18n/lang.ts`、英語の画面で日本語 0 (U-83)。
- **Y-81 読み物の英語は /en/ の同じ道**: 読み物の英語は `/en/<同じ道>` に置き、hreflang で日英を結ぶ。英語のページからツールへは `/?lang=en&…`。canonical は exiledesk.com。
  - 有効。出どころ: 10-17 (/en/bases/)、10-22 (ブログ、docs/org/blog/README.md 6)。確かめ: dist-web の head。
- **Y-82 自動で作った一覧は noindex**: データから自動で作った一覧 (/cosmetics/) は noindex (follow) にしてサイトマップから外す。ページとリンクは人が使う一覧として残す。index に戻すのはオーナーの OK の後。ベースの一覧 (/bases/) は Y-84。
  - 有効。出どころ: オーナー OK 10-22 (「有用性の低いコンテンツ」対策、build-seo-pages.mjs)。確かめ: dist-web の meta robots と sitemap.xml。
- **Y-83 検索の入口は人が書いた記事**: 検索に出すページはブログ・FAQ など人が書いて独自の数字のある物 (書き方は docs/org/blog/README.md)。巡回だけの Bot (SemrushBot) は robots.txt で止める。
  - 有効。出どころ: オーナー 10-22 (AdSense 不合格への答え)、10-25 (robots.txt)。確かめ: public/robots.txt、Search Console。
- **Y-84 ベースのページ (/bases/・/en/bases/) は消して 410 を返す**: build-seo-pages.mjs はベースのページを作らず (MAKE_BASES = false、サイトマップだけ書く)、`/bases`・`/bases/*`・`/en/bases`・`/en/bases/*` は Worker (server/web/gone.js) が 410 Gone と小さい案内 (クラフト台・ブログへ) を返す。ヘッダー・フッター (読み物の HTML・ビルドの台本・クラフト台の WebFooter.vue)・トップ (web.html の noscript)・固定ページの本文から「ベース一覧」の導線を日英いっしょに外す。robots.txt では止めない (Googlebot が 410 を見に来られるように)。Search Console の「削除」で接頭辞 `https://exiledesk.com/bases/`・`https://exiledesk.com/en/bases/` を隠すのはオーナー。`/?base=` (Y-16) はそのまま。410 の分だけ Worker を通るのは Y-101 の例外 (Bot の巡回が残る間だけ枠を食う)。
  - 有効。出どころ: オーナー 10-31「ベースが消えないんだよな これいみないんじゃないかと思うが」→ 案 A (410 + Search Console の削除)「Aで」(ブラック 20 経由、リサーチ adsense-sc-1031.md = 今は repo・メモに無い)。確かめ: `curl -I https://exiledesk.com/bases/gold-ring` が 410、dist-web に bases/ が無い、sitemap に /bases が無い、server/web/wrangler.jsonc の run_worker_first に /bases/* がある (Y-101)。
  - 記事も同じ: 整理した記事も同じ Worker で返す。消した記事 (gone.js の `BLOG_GONE`) は `/blog/<slug>`・`/en/blog/<slug>` (末尾の / あり・なし) が 410、ほかとまとめた記事 (`BLOG_MOVED`) は同じ言葉の受け皿の記事へ 301。足す時は wrangler.jsonc の run_worker_first に 4 本ずつ足す。消した住所を早く落とすため、build-seo-pages.mjs は一時サイトマップ `/sitemap-removed.xml` (消したベースのページ・整理した記事・前に消した読み物、lastmod は消した日、記事は gone.js から読む) も書く。robots.txt と sitemap.xml には書かず、オーナーが Search Console で送る。登録済みが今の頁数近くまで減ったら REMOVED_SITEMAP を false に戻す。出どころ: オーナー 11-09「レベル低いページ消したい」「出して」(ブラック 69 経由、表は docs/org/blog/notes/2026-11-09-article-review.md)。確かめ: 写しで消した記事 → 410、まとめた記事 → 受け皿へ 301、/sitemap-removed.xml → 200、記事の住所が run_worker_first にある (Y-101)。

### J. セキュリティ

- **Y-90 鍵は wrangler の secret だけに置く**: 鍵・トークン (REFRESH_KEY・YOUTUBE_API_KEY・TWITCH_*・DISCORD_WEBHOOK・DISCORD_BOT_TOKEN・REPORT_WEBHOOK・BOX_WEBHOOK・POST_WEBHOOK (人の記事の知らせ、P-36)・CF_ANALYTICS_TOKEN) は wrangler の secret だけに置き、リポジトリ・手元のファイル・ログ・報告に書かない。手元に鍵を置かない。
  - 有効。出どころ: docs/org/analytics/README.md 4、メモ feedback-replies (鍵は手元に無い)。確かめ: コードを読む (今の作業の木の鍵の形)。過去の commit は鍵を回した時に 1 回。
- **Y-91 鍵の要る作業は wrangler の login か一時の合言葉で**: 〔口〕 要望の一覧・返事・D1 の読み出しは `wrangler kv` / `wrangler d1 execute --remote` (オーナーの login) で行う。鍵の口を手元で使う時は一時の合言葉で `wrangler dev --remote` を立て、終わったら PID で止めて .dev.vars を消す。
  - 有効。出どころ: 10-12・10-17 (メモ feedback-replies)、メモ stop-processes-by-pid。確かめ: 8799 などの LISTEN が 0。
- **Y-92 CI に Cloudflare の鍵を置かない**: 〔口〕 GitHub (CI) には Cloudflare の鍵を置かない。出すのは手元の `pnpm deploy:web` と server/live の deploy。
  - 有効。出どころ: 10-10 (静的なファイルで相場を配る案を鍵の要る所でやめた、boot.ts の頭)。確かめ: .github/workflows に Cloudflare の鍵が無い。
- **Y-93 鍵の口はヘッダーだけで受ける**: 鍵の要る口 (E2 の受け口の表で「鍵」の道。一覧は表が正) は `x-exiledesk-key` のヘッダーだけで受け、URL に鍵を載せない。
  - 有効。出どころ: 10-16 (`?key=` からヘッダーへ、メモ feedback-replies)。確かめ: index.ts の keyOk。
- **Y-94 人が書ける口は数と大きさを絞る**: 誰でも書ける口 (/feedback・画像・/r/new・/s/new・人が書く記事の /post/* = post.md P-30) は IP ごとの数の制限と大きさの上限を持ち、bot よけを置く。数は E2 の受け口の表が正 (/s/new の 10 分 20 本は 12-04 に足した、オーナー「おすすめ」)。/post/* は 1 IP 1 分 60 回 (`POST_RL`)・新規 1 IP 1 時間 5 本・投稿 1 人 前の投稿から 60 秒 (`gates.ts` の postSubmitGapMs、12-06 までは 1 日 3 回) ほか (post.md P-40・P-41、12-05 オーナー「一旦おすすめで」)。
  - 数えない口と訳 (12-04 オーナー「おすすめ」= 今のまま): /log・/event = 端末が 1 時間に 1 便まとめて送る記録で、大きさ (512 KB・1 便 50 件) だけ絞る / /forget = 自分の端末の記録を消すだけ (uid の形だけ見る) / /ai-review/flush・/daily/topic-ping = 体を読まず、置いてある物を 1 回だけ流す (同じ物は 2 度流さない)。
  - 有効。出どころ: 各ファイルの頭 (feedback 10-07〜14、recipe-share.js 10-26)。確かめ: コードを読む、tests/live-worker.test.ts。
- **Y-94b デイリーの書ける口も IP ごとに数を絞る (11-22)**: `/daily/nick`・`/daily/box` は 1 IP 1 時間 5 件 (D1 で数える)、`/daily/view` は名前なしなら IP の印ごとに 1 行。これに加えて、デイリーの誰でも書ける口 (鍵つきの `/daily/topic` のほか全部) は 1 IP 1 分 60 回まで (Cloudflare の Rate Limiting の `DAILY_RL`。超えたら 429。binding の無い手元は絞らない)。大きさの上限は口ごとのまま。
  - 有効 (11-22 に server/live を本番へ出した、版 6f396ce6)。出どころ: オーナー 11-22 (spec-fix-decisions.md のその他 2)。確かめ: 手元の wrangler dev で 61 回目から 429 と普段の遊び (nick→start→live→submit) が 200、本番で /daily/mine・/daily.json が 200 (本番の 429 は叩いていない。共有 progress/server2.md)。
- **Y-95 秘密でない設定は書いてよい**: 〔口〕 アカウント id・Web Analytics のサイト・Discord のサーバー id・KV / D1 の id は秘密ではなく wrangler.jsonc に書く (アカウント id・Web Analytics・Discord は vars、KV / D1 の id は kv_namespaces・d1_databases の欄)。
  - 有効。出どころ: server/live/wrangler.jsonc の説明。確かめ: —。
- **Y-96 本番の D1・KV の書き換えは 2 段 (12-05)**: 日課 = 予定のタスクの形 (① `daily-roll.mjs --d1` のその日の分 = `--day` 無しか既定の日 (同じ回の中で金・土・日に来週の予定を前もって書く分 D-80e も入る)、`--redo`・`--redo-restore`・`--after`・`--reject-box`・`--verify` は除く ② `post-ai-review.mjs` の昨日・今日の分。前の ② `daily-fetch-home.mjs` は週の取得をやめた 12-16 に外した = 回すなら印が要る、Y-53) はそのまま通す。それ以外 (`_daily-recount-*`・`daily-roll --redo`・`daily-reset-one`・Y-53 の止めの INSERT・`wrangler d1 execute --remote` の SELECT と読む PRAGMA 以外と `--file`・`d1 migrations apply --remote`・`d1 time-travel restore`・`d1 delete / create`・`kv key put / delete`・`kv bulk put / delete`・`wrangler dev --remote` など。`--preview` は `--remote` と同じ扱い、SQL が読めない物 = SQL の注・`--command` の中の `$( )` や変数は書きに数える、G-38b) はオーナーの言葉の後にブラックが置く印 `~/.claude/exiledesk-d1-ok` が要る (中に「引用: <オーナーの言葉>」の行、置いてから 2 時間まで。引用は置く時にフックが会話の記録と照らす)。台本の中の確かめは書く口 1 か所 = `scripts/_d1-shim.mjs` の `wrangler()` (と直に書く `post-ai-review.mjs`)、見分けは `scripts/_marks.mjs`。日次のお題を鍵の道 (Worker の口 `POST /daily/topic`) で書く `daily-roll.mjs` も同じ関所 (`_marks.mjs` の `d1WriteGate`) を通る。合図のサイトの置き直し (`scripts/deploy-signal.mjs`) で `maint.txt`・`announce.json` が本番の今の中身と違う時は、管理画面の名乗り (switch / announce、Y-113) か同じ印が要る。打つコマンドはフック (`marks.cjs` の d1Block) が見る。要望の返事 `fbr:` の put (R-20) は出しの印でも通す。手元の D1 (`--local`・`EXILEDESK_D1_LOCAL`) と読みは見ない。管理画面でオーナーが押した書き込み (種類は `scripts/_marks.mjs` の ADMIN_KINDS、Y-113) は例外
  - 有効。出どころ: オーナー 12-05「作ろう」(穴の案 v3.1 の 5、経緯は history)。確かめ: `scripts/_marks.mjs` の d1Routine・isRemoteWrite、予定の道は `node scripts/daily-roll.mjs --d1 --dry`。


### K. 管理画面 (この PC だけ)

- **Y-110 管理画面はこの PC だけで開き、本番に出さない**: 〔口〕 オーナーが手元で使う管理画面は `127.0.0.1:1470` だけで聞く node のサーバー `scripts/admin/` と、画面 `admin/` (Vite + Vue、`admin/package.json` で本体と別に道具を持つ。本体の package.json・`tsconfig.json`・`vite.web.config.ts` に入れない)。サーバーは作った画面 (`admin/dist`、git の外) を配り、本番へは wrangler (オーナーのログイン) だけで行く。REST の API トークンを手元に置かない (Y-90)。本番のビルド (dist-web) に管理画面の物が入らない。
  - 有効。出どころ: オーナー 12-06「そら管理画面出すわけないだろ　開発しか使わないんだから」(ブラック 264 経由、案 docs/org/analytics/notes/2026-12-06-admin-plan.md)。確かめ: `admin/` が `tsconfig.json` の include の外、dist-web に `admin` の物が無い。
  - アイコンで立てる: デスクトップの「ExileDesk 管理」(作り直しは `node scripts/admin/shortcut.mjs`) → `launch.vbs` (黒い窓を出さない) → `launch.mjs` が ① 画面の作りが元より古ければ build ② 1470 に居なければ `server.mjs --idle` を裏で立てる (居れば立てない = 2 回押しても 1 つ) ③ Chrome (無ければ Edge) の `--app` で 1 枚の窓 (置き場は管理画面だけの `data-cache/admin/app-profile`、`app-window.mjs`)。ショートカットには窓と同じ AppUserModelID (`Chrome.127.0.0.1_/.appprofile.Default`、`shortcut.mjs` が開いた窓から読んで `aumid.cs` で書く) を付け、タスクバーに留めたアイコンの上に窓が開いて 1 つにまとまる (オーナー 12-06「２つならぶね下のバーにリンクさせたら…」)。タスクバーに留めた管理画面の物も `shortcut.mjs` が同じ形に直す。`--idle` のサーバーは、画面が開いている間 30 秒ごとの `/api/ping` が 3 分来ず、書きかけも 8 秒の待ちも無ければ自分で止まる (G-60)。オーナー 12-06「普通にアイコンクリックで立ち上げたいんだけど」(ブラック 264 経由)。確かめ: 本番を読むモードで 2 回押し → サーバー 1 つ・窓に中身、窓を閉じてサーバーが消える。
  - 古いサーバーの立て直し: サーバーは立った時の台本の指紋 (`scripts/admin/*.mjs` の中身、`fingerprint.mjs`) と pid を `/api/ping`・`/api/state` に返す。アイコンで押した時、立っているサーバーの指紋が今のファイルと違えば (pid を返さない前の版も) 古いとみて止めて立て直す (書きの 8 秒の待ち・書きかけがある時は止めない)。画面は ping の答えで、古い間は上の帯「サーバーが古いまま — 窓を閉じてアイコンから開き直す」、pid が替わったら読み直す (合言葉が替わる。直している欄がある間は帯で知らせるだけ)。ブラック 264 12-06 (古い `server.mjs --idle` が開いた窓のせいで止まらず、新しい画面の道に「その道は無い」)。確かめ: 前の版の形の偽物を立てて押す → 偽物が止まり新しいサーバー、窓なしの Chrome で pid の入れ替え → 30 秒の ping で読み直し。
  - 画面からの再起動: 古い帯に「再起動」のボタン。押すと `POST /api/restart` (合言葉つき、書く口ではない) → サーバーは書きの 8 秒の待ち・書きかけ (送っていない・送っている物だけ。送り済みは数えない) が済むまで待ち (10 分まで)、後継ぎ `launch.mjs --after <pid> --no-open` を切り離して立てて自分は止まる → 後継ぎは前の pid が消えて port が空くのを待ち、build と立ち上げ (窓は開かない)。画面は pid が替わるのを 1 秒ごとに見て (60 秒まで) 読み直す。古いと分かったら、画面を開いていなくても、直している欄があってもサーバーが自分で立て直す (30 秒ごとに台本の指紋を見る。書きかけ・裏の確かめは上の待ちで待つ。オーナー 12-06「再起動必要なら強制再起動してくれ管理画面修正後」)。再起動の口が無い前の版のサーバーは帯で「窓を閉じてアイコンから開き直す」。アイコン以外で立てたサーバー (台本の中の `startAdmin`) は 501。オーナー 12-06「ここ出るくらいなら再起動ボタンあって再起動したいわ管理画面」(ブラック 264 経由)。確かめ: 作り物のサーバーを port 15904 に立て、ping を古いと偽って自動 (1 秒で pid 入れ替え・帯が消える)・前の版のふり (404) の帯からボタン (2 秒で入れ替え)。
  - 作り物のモード (`?fake` か `--fake` のサーバー) は本物と見間違えない形: 画面全体の縁が桃色、上に太い帯「作り物 — 本番ではありません」。中身の人の名前は「見本A」、id は `fake…` で、本物の名前・id の形を使わない。止めるスイッチ (Y-116) の初めは何も止めていない (止めの見本は試しの台本の中で押して作る)。オーナーに見せる写しは本番を読むモードで撮る。ブラック 264 12-06 (作り物の「削減のお告げを止めている」を本物と見間違えた)。
- **Y-111 読むは並べて、書くは 1 つずつ・1 か所から**: 管理画面のサーバーは本番を読む時は wrangler を並べて呼び (画面を止めない)、取った物は手元 (`data-cache/admin/`、git の外) に控える。画面が開いて前にある間は見張りで読み直し、新しい物は押さずに入る (`GET /api/watch`): D1 (箱・お題・記事) は 30 秒おき、Discord に直に書かれた要望 (D1 `discord_daily`) は見張りでは読まず開いた時・取り直しだけ (Y-46b)、KV の要望は 15 秒おきに印 `fbhead` だけを get し、印が変わった時だけ `fb:` を list する (Y-43c。list は無料の枠で 1 日 1000 回、Y-76)。返事 `fbr:` は見張りでは (要望・箱のどちらの部でも) 読み直さず、画面から返事を置いた時に控えを捨てて次の読みで取る、手元の記録は 10 秒おき。窓が裏の時は読まず、前に戻った時に 1 回。2 分マウス・キー・スクロール・タッチが無い間 (放置) も本番の読み (要望の印・箱・記事・お題) を止め、手元の記録 (出しの帯) だけ見る。放置の間はヘッダーの見張りの札に「放置中 — 触ると再開」を出し、触ったらすぐ 1 回読んで再開する (オーナー 12-09「2分さわらなかったら読み込み止まるでおけかな」、作りは admin/src/stores/live.ts)。サーバーも同じ物を D1 は 20 秒・KV の印は 12 秒より短く読み直さない (画面の誤りで枠を食わない。印の無い前のサーバーでは list を 110 秒より短くしない)。「取り直し」は今までどおり全部を今読む。書く時は 1 つずつ順に、D1 は `scripts/_d1-shim.mjs` の `wrangler()`、要望・投稿への返事は台本 `scripts/reply-put.mjs`、記事は `scripts/blog-post-review.mjs` の `review()` を通す (書く道を新しく作らない)。返事は印まで (R-20) を書きの列で回して返し、残りの合図の出しと確かめは裏の列 (返事の分だけの 1 本、1 つずつ) で回す。裏の様子は `GET /api/reply/bg` (手元の `data-cache/admin/reply-bg.json`、回っている・止まった・読めた) で、画面は回っている間だけ 3 秒ごとに読む。
  - 有効。出どころ: 案の紙の 5・6d (揉み 2 回目「spawnSync で止まる」)。確かめ: コードを読む。
- **Y-112 書く守り**: 管理画面の書き込みはどれも ① 確かめの窓 (どこへ・前 → 後の差・返事は日英の全文) か、8 秒の「元に戻す」(戻しの効く物だけ。待ちはサーバーの待ち列に持ち、画面を閉じた・サーバーが止まった時は送らず捨てる) を通す ② 書く前にその行・その鍵の今の値を読み、手元の記録 (`data-cache/admin/log.jsonl`、1 行 1 件: 日時・何を・変えた欄の前と後・D1 は Time Travel の印) に書く。記録に書けなければ本番へ書かない ③ 記録の行から「戻す」(確かめの窓を通す) ④ 出しの印 (`~/.claude/exiledesk-release-ok`) がある間は書くボタンを止める ⑤ 書く口は立てた時にメモリで作る合言葉と、Host / Origin が `127.0.0.1:1470` か `localhost:1470` の時だけ受ける (画面の開発サーバーから叩く時だけ、`EXILEDESK_ADMIN_DEV_ORIGIN` の手元の Origin も受ける、`scripts/admin/server.mjs`) ⑥ 利用者の文は文字だけで出す (HTML として入れない。記事の見た目は sandbox の枠で) ⑦ 二重に立たない。記録は人の分かる物 (IP・連絡先) を入れず (Y-62)、30 日で消す。
  - 有効。出どころ: 案の紙の 5・6b (揉み 4 回)。確かめ: コードを読む、手元の写し (wrangler --local) で書いて記録と戻しを見る。
- **Y-113 画面で印なしに書ける物は 7 つ (Y-96 の例外)**: オーナーが管理画面で押した書き込みのうち、① 要望・クラフト箱の投稿への返事 (KV `fbr:<id>` と合図の 1 行、R-20。名乗りを置くのは KV に置く所まで。裏で回す合図の出しと確かめは D1・KV に書かないので名乗らない) ② クラフト箱の投稿の状態・メモ・狙い (D-20d) ③ 人の記事の出す・隠す・戻す・消す (P-34・P-35b) と、記事のタブの「コメント」の一覧から人の記事のコメントの隠す・戻す・消す (P-75、名乗りは記事と同じ post。消す前に本文を `data-cache/admin/comments-backup/` に控え、戻せるのは隠す ↔ 戻すだけ) ④ 置いた次のお題の差し替え (D-59 の直す口 `--redo` と `--pick`・`--reject-box`。出る前 = 16:00 より前で挑戦 0 の時だけ、守りは台本の中。`--after` は入らない) ⑤ 止めるスイッチ (Y-116、合図のサイトの `maint.txt` の置き直し) ⑥ 次に出るお題の細かい設定 (D-59 の直す口 `--redo --tune`: 狙いの段・聖別の印 noFrac・品質だけ。品と MOD は替えない = 品替えは ④。段は既定の T2 以上 (D-04) を出し、直した段だけ上書きの印 `tierPin` で残る = D-04 の上書き。画面の段の ▲▼ はその品・アイテムレベルで選べる段の中だけ動き、段が 1 つの MOD (完全エッセンス等) と「いずれかの元素耐性」は動かせない (段は台本と同じ aimTextsOf を `scripts/admin/tiers.mjs` が子の node で引く)。お題の出元 (投稿 / 週の予定) を同じに直して組み直し、知らせ D-85b は流さない。出る 10 分前 = 15:50 まで・挑戦 0。守りは台本 `_daily-tune.mjs` の中) と、畳みの奥の週の予定 (daily_plan の品・狙い・品質と pinned、D-80g。書く前に planCheck を通す) と、⑦ 全体アナウンス (Y-118、合図のサイトの `announce.json` の置き直し) だけは、Y-96 の印を求めない (代わりに Y-112)。ほかの本番の書き換えは画面からでも印。AI の台本・コマンドの書き込みは今までどおり印。
  - 有効。出どころ: オーナー 12-06「お勧め機能とか一旦全部実装しておｋ」(案の決め ② のア、ブラック 264 経由)、④ はオーナー 12-06「肝心のこのお題に変更ボタンと今の予定してるクラフトお題を表示した方が良い」(ブラック 264 経由)。⑥ の細かい設定の経緯は記録の紙 (history/system.md の Y-113 ⑥)。確かめ: `scripts/_marks.mjs` の例外の形 (管理画面のサーバーが種類を名指しした時だけ。④ と ⑥ の細かい設定の種類は `topic`)。
- **Y-114 AI は管理画面の書く口を叩かない**: 〔口〕 Claude・部長・係は管理画面の書く口 (`127.0.0.1:1470` の書きの道) を Bash・Chrome の道具から叩かない。押すのはオーナーだけ。フックが Bash・PowerShell からこの口への書きを止める: 通すのは読むだけと分かる形 (curl・wget・Invoke-WebRequest の GET で `/api/…` の道) とオーナーに画面を開くだけ (`start` など) で、`/api/` の外 (画面の HTML には合言葉が入っている) は読まない。例外の名乗り (`EXILEDESK_ADMIN_WRITE`・`EXILEDESK_ADMIN_NONCE`) を付けて回す・合言葉のファイル `~/.claude/exiledesk-admin-nonce` を読む (Bash・PowerShell・Read・Grep の道具) も止める。名前を字で探す・出すだけ (grep・git log・commit の文) は止めない (同じ PC なので「うっかり」の守り。本体は Y-112 の記録と戻し)。
  - 有効。出どころ: 案の紙の 5 (揉み 2 回目「AI は叩けないは弱い守り」)。確かめ: フック。
- **Y-115 Workers の回数の 5 割を先に知らせる (仮)**: Y-74 の見張りを人の目から台本へ。live の 1 時間おきの cron が既に読んでいる Cloudflare の集計で Workers の回数 (live・web) も読み、5 割を超えたら異常の控え (`alert`) に 1 行 → 毎朝の #日報 に出る。管理画面の上の帯にも今日の回数を 1 行。
  - 仮 (server/live の直しと出しが要る = オーナーの「出して」の後)。出どころ: 案の紙の 4 の「後で」(揉み 1 回目「画面は見に行かないと意味が無い」)、オーナー 12-06「お勧め機能とか一旦全部実装しておｋ」。確かめ: 手元の workerd で cron を回して alert の行。
- **Y-116 止めるスイッチ (遠隔のメンテ)**: オーナーが管理画面の「スイッチ」のタブで、ページ (Web の上のタブの数だけ 1 つずつ) とカレンシー 1 つずつを止める・開ける。ページのスイッチは手で並べない: タブの一覧の正は `src/web/web-tabs.json` の 1 枚 (1 行 = stop (スイッチの id)・tab (ModeTabs の data-mode-tab)・word (maint.txt の字)・ja・en・sub・flag、並び = タブの並び) で、管理画面 (サーバーが tabs を返す `scripts/admin/switch.mjs`)・maint.txt の読み書き (`src/web/maint.ts`・switch.mjs)・止めた時の出し分け (`WebApp.vue`・`PageMaint.vue`) はみなここから引く。タブを足したら表に 1 行 (見張り `scripts/check-web-tabs.mjs` が ModeTabs のタブ・止めた時の出し分け・手書きの残りとのずれを止める)。置き場は合図だけの別サイトの `maint.txt` (`server/signal/public/maint.txt`、D-104 の門を広げた物) で、行の形は ① 1 行目 `メンテ 1` / `メンテ 0` = デイリー (前の版の画面もこの行だけ読む) ② `止める <字,…>` = デイリーの外のページ (字は web-tabs.json の word: エミュ = エミュの画面とスパムシミュ・シミュ = シミュレーターの木・相場・天秤 = ヴァールの天秤・コスメ。チュートリアルは止めない。前の版の画面は知らない字を飛ばす = 開ける側) ③ `札 <id,…>` = カレンシー (id は `src/i18n/currency-hover-ja.json` の鍵、例 削減のお告げ = `omenofwhittling`) ④ `再開 <H:MM>` = 再開の目安 (任意、日本の時刻。例 `再開 18:00`。0:00〜23:59 の形でない時は無い扱い。管理画面の「スイッチ」のタブの再開の時刻の欄、空なら書かない)。無い行・ファイルが無い (404) 時は開ける (誤って全部を止めない)。つながらない・404 以外のエラーで読めない時は前の読みのまま (開いた直後は開けた形から始まる、`src/web/maint.ts`)。なので止めを読んだ後につながらなくなった画面は、開けた後も次に読めるまで止めたまま残りうる (開き直すか、つながって 1 分後の読みで開く。オーナー 12-10 D の答え (おすすめ) でこのまま、d47 #34)。サイトはページを開いた時・画面に戻った時・押した時に、前の読みから 1 分以上の時だけ読む (押していない間・裏のタブは読まない、U-35 と同じ。静的なファイルで Worker を通らない = Y-100 の取り物 0・Y-101)。止めた時の見え方は shared-ui.md U-37b。押すと管理画面のサーバーが maint.txt を書いて合図のサイトを置き直し (`pnpm deploy:signal`、版上げなし、数秒)、合図のサイトから読み直して効いたかを確かめる。確かめの窓 (前 → 後) と記録 (Y-112、記録から戻す) を通す。出しの最中 (出しの印) は押せない (R-08b)。
  - 有効。出どころ: オーナー 12-06「デイリー、シミュ、エミュ、それぞれのカレンシー事にバグってたら使えないようにするためのスイッチの実装」(ブラック 264 経由、経緯は案 docs/org/analytics/notes/2026-12-06-admin-settings-plan.md の ⑧)。タブの数だけ・一覧の正 1 枚は オーナー 12-21「管理画面のスイッチは機械的に管理で、タブの数だけスイッチがあるようにしてくれ」(ブラック 272 経由、経緯は history/system.md の Y-116)。確かめ: 開発版は合図を読まないので URL の見本 (`?maint=sim,emu,daily`・`?maintCards=<id,…>`・`?maintResume=18:00`) で各ページ・札の見え方、見張り (Y-100 の取り物 0)。
- **Y-117 出しの進みを管理画面に出す**: 出しの印 (`~/.claude/exiledesk-release-ok`) がある間、管理画面の上の帯が出しの進みを出す。出す物は、版、段の流れ (先の見張り → 画面の確かめ → 版上げ → D1 → Worker → 型 → 見張り → 作り → 出す前の見張り → 上げ → 版の確認 → push → 後片付け。この出しで無い段は消し線。先の見張り = R-09 の版上げ前の HEAD で裏で回す check-all で、画面の確かめ (1460/1461) と同時に回るので「今ここ」が 2 つ並ぶ事があり、「今:」は回っている段を「・」でつなぐ)。run.log の行の時刻は `HH:MM` も `HH:MM:SS` も読み、「R-10 確認」は版の確認と読む。出しが済んで印が残っている間は「出しの最中」でなく「出し済み・印が残っている (最終チェック長が消す)」と出す。段の箱は様子ごとに色と印を変えて一目で分ける: 済み = 緑で塗って ✓、今の段 = 橙で塗って太字に「今ここ」(脈打つ)、まだ = 点線の薄い箱、止まり = 赤で塗って ✕「止まり」(広い窓では横に凡例)。今の段の名前は「今: <段>」にも出す。ほかに上げのファイル数 (`Uploaded n of m`)、経った時間、止まった時の訳、記録の最後の行。書くボタンは Y-112 ④ のまま止める。材料は手元のファイルだけ (本番の取り物 0、Y-101) で、最終チェック長の共有メモ `side-session-notes/<id>/progress/` の `release-<版>.md` (今・詰まり・更新)・`release-<版>-run.log`・`release-<版>-deploy*.txt` (一番新しい物が今の回) を読む。run.log と deploy の出力 (`.txt`・`.out`・`.log`) は repo の `progress/` に置く出しもあるので、同じ名前でそこも読む (新しい方)。メモの「今・詰まり・更新」は箇条の形 (`- 今:`) でも読む。deploy が何回かに分かれた時 (2 回目が上げだけ等)、作り・出す前の見張りは全部の回を、上げのファイル数と止まりは一番新しい回を見る。止まりの文に段の名前 (「見た目の見張り」= 出す前の見張り 等) があればその段を止まりにする。済みは板の「今: 済み / 全部済み」か run.log の最後の「済み: … push」で、印が外れる前でも緑の「出し済み」に替える。版は置き場の下の `release-<数>.md` と repo の `progress/` の `release-<数>-run.log` のうち一番新しく書かれた物 (置き場の根は `scripts/admin/release.mjs` の 1 か所)。記録の行 (「HH:MM 中身」)・ファイルの名前・deploy の始まりと済みの文の形は `scripts/admin/release-format.mjs` 1 か所で、出す係が書く口 `scripts/admin/release-log.mjs` (R-09) と帯の読みが同じ所から取る。**段ごとと全体の完了の % を出す** (`scripts/admin/release-pct.mjs`、手元の記録の実際の数だけで時間の当て推量はしない): 行のある段 (見張り・作り・出す前の見張り) = 通った・飛ばした行 ÷ 行の数、上げ = `Uploaded n of m`、数えられる中身の無い段 (型・版の確認・push・D1・Worker) は % を出さず様子だけ。今・止まりの段の箱に %、吹き出しの頭に「n / m 行 · x%」、帯の上の行に全体の % と棒と「段 済み / ある段」(全体 = この出しにある段のうち済み 1・今と止まりはその段の %・まだ 0 として足した割合。無い段と分かった段は分母から抜ける)。前の出しの頭の日付 (「12-11 13:12」) は読み捨て、run.log に deploy の出力が混ざった時は時刻の無い行と秒つきの行を deploy の出力として読み、「push 待ち」は push に数えない。見張り (Y-111) の部 release として 10 秒おきに読み直し、変われば上の帯の印も読み直す。済んで印が外れた後も 15 分は緑の帯で「出し済み」を出す。**段の箱にホバー (とフォーカス・押した時) で、その段で通る物・確かめる物を 1 行ずつ吹き出しに出す**: 1 行 = 何を確かめるか (決まりの番号を括弧で) + 様子の印 (✓ 通った・↻ 回している・○ まだ・✕ 止まり・− 飛ばした) + 数字があれば数字 (秒・違いの数・上げのファイル数・止まりの訳)。行の一覧は手で持たず、出しの台本から機械で作る (`scripts/admin/release-steps.mjs` 1 か所): 見張り = `recipe-guards.mjs` の RUNNERS (各台本の出力の札 `[木を開く速さ]` 等が名前)、作り = package.json の build:web の `&&` の並び (名前は各台本の頭の注釈)、出す前の見張り = `pre-deploy-guard.mjs` の記録の札を実際に回る順に (main 全体の見張り check-all ⓪ を 1 行 → `pre-deploy-table.mjs` の COMPARES (前後の比べ、U-88 ①) → 入口の確かめ U-88 ②a → 見た目の見張り U-87。↻ 回している は出力に行が出てまだ済みの行が無い物だけで、行の出ていない物は ○ まだ)、上げ = server/web の deploy、型・版の確認・push = release.md の R-06・R-10・R-08 の文。D1・Worker は run.log のその段の行。様子と数字は deploy の出力 (その段の札が出ている一番新しい回) と run.log から読み、段が止まりで止まりの文が行の決まりの番号か札を含めばその行を ✕ にする。吹き出しは窓の外に出ない・切れない (横は窓の内に寄せ、下に入らなければ上に出す)。行には「経緯」も添える: run.log の止まり・回し直し・通過・だけ の行のうちその行の決まりの番号か名前の頭を含む物と、最後の回の札の測り直しの行 (前の回の deploy の出力は上書きされて残らない事があるため)。**済んだ後も吹き出しはそのまま残し、帯に短い済みのまとめを各 1 行で出す** (`scripts/admin/release-summary.mjs`、手で書かない): 出した中身 = `docs/pending-release.md` のその版の「済み」の行の「= 」から最初の「。」まで、スイッチ = 同じ行の頭の括弧の 1 つ目 (「RELEASED に …」「スイッチ無し」)、止まって回し直し = run.log の止まり・詰まりの行とその次の回し直し・だけの行、飛ばした所 = この出しで無い段・飛ばした行・✕ のまま先へ進めた行とその決めの run.log の行。**止まった時は帯に「コピー」を出し、押すと Claude に貼れば原因を直して出しを完了まで進められる 1 まとまりの文が入る** (`scripts/admin/release-copy.mjs`: 版・止まった段・WHY・run.log の最後の 8 行・deploy の出力の止めの行とその前・止めの行が指す見張りの記録のその回の × の行・置き場のパス・「ブラックとして原因を直して出しを完了まで進めて」の 1 行)。記録の止まりの行 (止まり・詰まり・エラー・中止・rc=1〜) は、後に回し直し・再開・済み・通過の行があれば「止まり → 直して通過」として残し、エラーの数に数えない (帯の「記録」の札は直っていない止まりだけ「エラー n」、直した物は「止まり → 通過 n」)。出しの係への頼みの文 (start_session の prompt と、そこが指す `*-brief.md`) に書く記録のファイルの名前は上の形 (`release-<版>-run.log`・`release-<版>.md`・`release-<版>-deploy*.(txt|out|log)`、版は `0.1.889` の形) でなければフックが止める (`.claude/hooks/release-names.cjs`、G-45 ①)。 **段ごとにかかった分を段の箱に出す** (`scripts/admin/release-pre.mjs` の stageTimes、手元の記録の時刻だけ): 先の見張り = repo の `progress/check-all-run.log` のこの出しの「check-all 始め」の塊 (出しの始め以後・deploy:web の開始より前で、run.log に deploy:web の前の check-all の行がある時だけ) の始め → 「済み / 止まり check-all」(秒)、画面の確かめ = `release-<版>-preview-run.log` の出来た時か run.log の 1460/1461 の行 → 通りの行、見張り+作り = deploy:web の開始 → 出す前の見張りの最初の行、出す前の見張り = 最初の行 → 「済み: 止め」(秒)、上げ = その後 → deploy の出力のファイルを最後に書いた時、ほかは run.log の行 (分まで)。済んだ段は「n 分」(1 分未満は「<1 分」)、今の段は経った時間、吹き出しの頭に「HH:MM〜HH:MM」。先の見張りの % = check-all の済んだ本数 ÷ 本数、吹き出しは × を先頭に、10 秒以上の物・前の結果を使った物・知らせは 1 行ずつ、残りの短い ○ は「ほか n 本」の 1 行。check-all の赤は、run.log にまだ止まりの行が無くても版上げから後へ進んでいなければ先の見張りの止まりにする。 「版上げ」は上げと読まない。「JS エラー 0」は止まりと読まない。「本番 v1.0.7 を確認」は版の確認、「push <commit>」は push の済み、「後片付け・印は消した・req-shipped」は後片付け。済みは run.log の最後の行でなく、どこかに「済み: … push」があれば (後に後片付けの行が来る)。後片付けの段の済みは run.log の「後片付け 済み」「印を消した」の行 (書く口 `release-log.mjs <版> tidy`、R-09) か、出しが済んで出しの印が外れた事で読む (印を消すのが後片付けの締め。行が無い・「後片付けへ」だけの出しも、印が外れれば済み = 100%・段 n/n。吹き出しに「出しの印が外れた」の 1 行。12-26 オーナー「管理画面も終わったのに87％だよ」、1.0.50・1.0.51 は印を消したのに済みの行が無く 87%・7/8 のまま)。
  - 有効。出どころ: オーナー 12-06「そのファイル上げてる途中ってのも管理画面開いたら可視化したいけど」(ブラック 264 経由)、箱の色分けと repo の progress/ の読みは 12-06「あと管理画面でいまどの箱にいるのか完了は色変えるとかしないとどの状態かわからんがこれ」(v0.1.882 の出しの最中、run.log が repo 側にあって段が全部「まだ」・版が 881・今が — だった)、段の中身の吹き出しは 12-06「ここさ現状なにを通過して何をチェックしてるか分かりやすく1行ずつでいいから複数あるなら記載して欲しいなホバーで確認できるように」(v0.1.883 の出しの最中、ブラック 264 経由)、済みのまとめと済んだ後の吹き出しは 12-06「この状態で済みですっていわれてもね　なにしてんのかわからんよね」(ブラック 264 経由)、記録の形の 1 か所と出す前の見張りの並びは 12-11「全然こことリンクしてないね」「細かい話だけどここもちゃんっと管理画面にだしてくれるの」、% は 12-11「あと管理画面のさっきの項目ごとに％で完了までの表示も欲しい」(0.1.902 の日付つきの run.log で帯が全部落ち、0.1.904 の check-all の最中に「前後の比べ」へ ↻ が付いた、ブラック 269 経由)。確かめ: 0.1.902・0.1.903・0.1.904 の記録を区切りごとに切って帯の段と出す前の見張りの行を読んだ (scratchpad の台本、手元のファイルだけ)。確かめ: 本物の v0.1.883 の記録 (repo の progress/release-883-*) を途中で切って読んだ見本 `?fake&relreal=run|stop|done` (admin/src/fake/release-883.json) を 1920・1440・1280x720 で。確かめ: 作り物の見本 (`?fake&releasing`・`&relstop`・`&reldone`) を 1920・1440・1280x720 で、本物の v0.1.880 のメモを途中で切った写しで段の読み。
  - 12-15 言い直し: 出どころ: オーナー 12-15「なら管理画面と乖離があるのでは」(R-09 の 12-15 の言い直し 3a0b31018 の後、ブラック 271 経由)。確かめ: v1.0.8・v1.0.7 の本物の記録を時刻で切った回し直しと作り物の見本 (band1215)。
- **Y-118 全体アナウンス (みんなに強制ポップのお知らせ)**: オーナーが管理画面の「スイッチ・アナウンス」のタブ (前の「スイッチ」) の下の欄で、サイトを使う人みんなへのお知らせを出す・差し替える・下げる。文はオーナーが日本語で書き、英語は「英語を作る」で自動で作る (管理画面のサーバーが手元の claude の CLI = オーナーの Claude の契約を、道具なし・この repo の外・セッションを残さない形で呼び、用語集 `src/i18n/GLOSSARY.md` と文に出るカレンシーの日本語名 = 英語名の対 (`currency-hover-ja.json`・`-en.json`) を渡し、凝った言い換えをせず直訳させる。鍵・別の費用なし)。英語は欄に入り、出す前にオーナーが見て手で直せる。日本語を変えた後の英語は黄色で知らせる。英語が空なら出せない。日本語 400 字・英語 1000 字まで。置き場は合図だけの別サイトの `announce.json` (`server/signal/public/announce.json`、中身 `{ id: 英数 8 字, ja, en, at }`、下げている時は `{}`)。出す・下げるは Y-116 と同じく、書いてその 1 ファイルだけ commit (push しない) → 合図のサイトを置き直す (`pnpm deploy:signal` が形を見る) → サイトから読み直して効いたかを確かめる。確かめの窓 (前 → 後) と記録 (Y-112、kind announce。記録から戻せる。戻した物は前と同じ id で、見た人には出ない) を通す。出しの最中 (出しの印) は押せない (R-08b)。サイトは押した時の合図の読み (U-35 の 1 回の読みに並べる、前の読みから 1 分以上・押していない間と裏のタブは読まない・Worker を通らない = Y-100 の取り物 0・Y-101) で拾い、見え方は shared-ui.md U-37c。本番に置くのはオーナーが押した時だけ (Y-113 ⑦)、AI は試しに出さない (Y-114、確かめは作り物 `--fake`・`?fake`)。
  - 有効 (管理画面は今から、サイトの側は次の出しから効く)。出どころ: オーナー 12-06「サーバーみんなに強制ポップだす奴も管理画面で欲しいな。スイッチのとこに全体アナウンス付けて欲しい。基本日本語で言うから英語に勝手に自動変換してもらったらおk」(ブラック 264 経由。タブの名前と直訳の言葉は記録の紙 history/system.md の Y-118)。
- **Y-119 記録の止まった行を片付ける**: 管理画面の「書いた事の記録」の止まった行 (× 止まった・途中) は 3 つで片付ける。① 右の詳しい所に「コピー」: 押すとブラックに貼れば止まった訳を調べて直せる 1 まとまりの文 (何を書こうとした・種類・どこへ・いつ・止まった訳・Time Travel の印・記録の場所 `data-cache/admin/log.jsonl` の id・前と後の値。押し直しはオーナー = Y-114 の 1 行) が入る ② 直して通過: 止まった行より後に同じ種類・同じ「どこへ」の通った行 (✓、「戻した:」の行は除く) があれば、行に「✓ 直した」、詳しい所に通った行へのつなぎ (押すとその行へ) を出す ③ 手で「解決済みにする」(と外す): 手元の記録に `{ id, at, resolved: { by, at, why } }` の 1 行を足し (本番へは書かない。出しの最中も押せる)、誰がいつにしたかを詳しい所に出す。② ③ の止まりは上の「止まった n」と入口の札に数えず、「片付いた n」の絞り込みで見る。見分けは画面の 1 か所 (`admin/src/components/console/logfmt.ts` の `fixedMap`・`isOpenStop`)。
  - 有効。出どころ: オーナー 12-08 夜「記録のとこだけどどこ　解決済みの奴管理画面と紐づけて欲しいんだけど」(ブラック経由。経緯は history/system.md の Y-119)。
- **Y-120 要望の済みはブラックが決めて管理画面へ反映する**: 要望は返事を置いても勝手に済みへ送らない。管理画面の返事は 2 つのボタン「返事を置く (残す)」(受け箱の「返事済み・まだ」に残る) と「返事を置いて済みに」。「返事済み・まだ」の物も「済みにする」(1 件・まとめて) で済みへ、済みを外すと「返事済み・まだ」へ戻る。ブラックは要望を直し終えた時・返事の要る要らないを決めた時に、台本で管理画面へ反映する: 返事を置いて済み = `node scripts/reply-put.mjs 要望 <id> … --done`、済みだけ (返事なしで済みも) = `node scripts/req-done.mjs <id> … [--off] [--why "<一言>"]` (本体の `data-cache/admin/` に書き、記録に kind done の 1 行 = 記録から戻せる。手元の印だけで本番へは書かない = Y-96 の印は要らない。画面は記録の見張りで拾う)。印の置き場は `done.json` (済み) と `open.json` (返事済み・まだ) で、書く口は `scripts/admin/req-state.mjs` 1 か所。この決まりの前に置いた返事 (open.json に無い) は済みのまま。済み・済みを外す・保留は手元のファイルだけで本番に触れないので、出しの印の間も押せる (Y-112 ④ の例外、Y-119 ③ と同じ。返事を置く・返事を置いて済みには KV に書くので出しの後。12-15 オーナー「管理画面だけど、済みにできない」= 出しの印の間、サーバーが手元だけの済み・保留まで 423 で止めていた)。
  - 有効。出どころ: オーナー 12-08 夜「返事なしもさ、こっちで解決したりしてそれを元に返信有り無しも決めて欲しいしなんなら　あと返信しても済みにしないで、返信して済みにするボタンとかあればね　ここもブラックの管轄で終わったらこっちも反映させてね」(ブラック 266 経由)。
  - 直して出した物の要望は記録の id から済みにする (12-15): 要望を直した・応えた物は、その要望の id を **「要望 <id>」か「fb-<id>」の形** で ① commit の文 (題か本文) ② `docs/pending-release.md` の「済み (…」の行 ③ 部の `todo.md` の「済み」の行 のどれかに書く (前置きの無い 8 字は commit の hash と見分けないので拾わない)。拾うのは台本 `scripts/admin/req-shipped.mjs` 1 か所: `--version <版>` でその版の済みの行と前の版からその版の release の commit までの文、無ければ `--since <日>` (既定 14 日前) から今までの commit と todo の済みの行から id を拾い、手元の控え (`data-cache/admin/cache/`・`done.json`・`open.json`) と照らして「返事なし・返事済み・まだ・保留・控えに無い・済み」に分けて出す (本番は読まない・書かない)。既定は一覧だけ、`--apply` で済みでない物を req-state.mjs の setDone で済みに (記録に kind done の 1 行、管理画面の記録から戻せる)。会話 (Y-120b) でその id の後に本人の返信がある物は済みにせず「続きあり」と出す (`--thread` で会話の最後を済みに)。出しの後片付け (R-03 ②) で最終チェック長が `node scripts/admin/req-shipped.mjs --version <版> --apply` を回し、済みにした id をブラックへの終わりの知らせに 1 行で添える (id を記録に書いた時点で「直した」のはブラックの決め = Y-120 の決めは書いた時に済んでいる)。出しを通らない直し (サーバー・台本だけ) はブラックが `--since` で回す。12-14 のように済んだ物を拾うのに要望を全部読み直さない。
    - 出どころ: オーナー 12-15「こっちが済みなやつは要望としても済みにできるようにしてくれ昨日みたいに全部要望拾うことになるから意味がない」(ブラック 271 経由、最終チェック長が --apply まで回す形はブラック 271 の決め)。
- **Y-120b 要望の返事のやり取りは会話の形で 1 行**: サイトの「返事を書く」(U-36) で来た返信 (`replyTo` 付き) は、元の要望を根にした 1 つの会話にまとめ、受け箱の一覧は根ごとに 1 行 (題・種類は根の物、頭に「↩<返信の数>」)。詳しいの欄は古い順に「要望 → こちらの返事 → その人の返信 → …」を並べ、返事の欄は一番下 (最後の発言への返事)。行の id・返事・済み・取り置きは最後の発言の物なので、返信が来たら根が済みでも「返事なし」へ戻る。返信に返事を置くとその人の画面にまた返事が届き、続けて返事を書ける (何往復でも)。まとめは管理画面のサーバー (`scripts/admin/read.mjs` の threads) が読んだ要望から作るだけで、KV の書き・list は増やさない (Y-111)。元の要望が期限で消えた返信は自分が根。
  - 有効。出どころ: ブラック 266 12-09「返事への返事 (サイトで返事に返事・管理画面は会話の形・返事が来たら要望を返事なしに戻す)」。
- **Y-120c 要望のその時の画面を開く**: 管理画面の要望の詳しい欄に「その時の画面」の行を置き、送った時の画面を本番 (`https://exiledesk.com/`) で開くボタンと、横に小さく「開発版」(`http://localhost:1440/web.html`) を出す。会話 (Y-120b) では行のボタンが最後の発言の画面、前の発言は各発言の頭の「この時の画面」。道は要望に前から添えてある物 (U-05g の context) だけから管理画面のサーバー (`scripts/admin/read.mjs` の openOf) が作り、送る人の手間・送る中身・KV の書きと list は増やさない。送った画面 (U-05e の scene.page) の物を先に出す:
  - エミュ・スパムシミュ: 打った手の手順 (context.hand.plan、手ごとの seed 付き) を `#stage-plan=` で開き、同じ品と工程を再生で出す (クラフト台の再生、そこから手で続けられる)。ハッシュなのはサーバーの URL の長さの上限に掛けないため (クラフト台は `?stage-plan=` と `#stage-plan=` の両方を読む)。手が無い時は `?base=` の白。版が違うとデータの違いで結果がずれることがある (行の版を見る)。
  - シミュ: 作りかけの木 (U-05b の treeDraft) を `#recipe=` で開く (写しなので触っても元は変わらない)。デイリー: その木と、お題 (`?page=daily&q=<お題の id>`)。木の無い要望 (24 時間より古い・大きすぎる) は木のボタンが出ない。
  - 有効。出どころ: ブラック 266 12-09「③ 要望にその時の画面を開く URL (管理画面に「その時の画面を開く」ボタン)」。

## ④ 表示の決まり

- 画面の見た目・言葉は shared-ui.md (U-xx)、各画面は emu.md・sim-tree.md・tutorial.md。この紙が画面に出す物は無い。
- 外に出る物の文: 更新内容は R-11・R-12、要望の返事は R-20、シェアのカード (/s/・/og/・/r/ の og:title) は名前を G-05 で。

## ⑤ 不変条件 (どんな時も成り立つ事)

- **Y-100** 画面の操作 (打つ・回す・スパムシミュ・シミュ・チュートリアル) の間、Worker への取り物は 0。除く物: 共有を押した・要望を送った・離れる時の /log (溜まりすぎ = 200 件か 20 万字の時は操作の途中でも 1 便、`log-sender.ts`)、自分の記事のコメントの知らせ `POST /post/notice` (post.md P-79b。この端末にデイリーの名前があり出した記事のある名前だけ。開いた時 1 回と、操作の間も押した時の合図の読みと同じ 1 分の拍で呼ぶ = 押し続けると 1 分に 1 回まで (`force-update.ts` の onSignalRead → `post-notice.ts`)。出した記事の無い名前は 24 時間に 1 回。オーナー 12-10 D の答え (おすすめ) で今に、d47 #31)、返事の合図 (別サイトの `signal.exiledesk.com/reply.txt`) が自分の送った要望の id を含んだ時の返事の問い合わせ 1 回 (U-36 の replyPush)、デイリーの押した時の 1 回と挑戦の間の木の控え (D-57)、人が書く記事の書く画面の保存 (押した時と 60 秒おき、post.md P-05・P-104)。
  - 有効。確かめ: 画面 (開発者ツールの通信。クラフト台・MOD 一覧・スパムシミュの間)。シミュの操作の間は棚卸し 10-25 の数え方 (シミュ部長 23 本目)。
- **Y-101** トップ (/)・読み物・ads.txt・/assets/・絵は Worker を通らない (上限を越えても止まらない。Y-84 の消した住所と人が書く記事の /blog/u・/blog/u/* (Y-30) だけ例外)。合図だけの別サイト `signal.exiledesk.com` (server/signal。返事の合図 `reply.txt` = U-36、止めるスイッチ `maint.txt` = Y-116、全体アナウンス `announce.json` = Y-118) も Worker のコードを持たない静的なファイルだけ (Worker を起こさない、KV・D1 も使わない Y-02)。
  - 有効。確かめ: server/web/wrangler.jsonc の run_worker_first、server/signal/wrangler.jsonc に main が無い、本番で叩いて Worker の回数が増えない (棚卸し 10-25 の数え方)。
- **Y-102** 1460・1461・1440 から本番の D1 (logs・shares)・AE に記録が届かない (決めは Y-64)。
  - 有効。確かめ: コードを読む (no-log.ts・preview-prod.mjs の送り先)。本番の D1 に手元の版の記録が無いかはサーバー管理人の日報。
- **Y-103** /boot.json が取れなくても画面は相場の控えで開いて動く (Y-41)。
  - 有効。確かめ: 1460 (既定は /boot.json が 404)。
- **Y-104** 出した直後の本番でも、1 つ前の版の /assets/ の塊が 200 (Y-33)。
  - 有効。確かめ: Y-33 と同じくコードを読む (出した後は R-10 の版の番号だけで、別には見ない)。
- **Y-105** 本番のページを移るたびに screen の記録が 1 つ出る (Y-13)。
  - 有効。確かめ: コードを読む (page.ts の分かれ道 → track.ts の screen の道。手元は記録しない作りなので画面では数えない)。本番の数はサーバー管理人の日報。

## ⑥ 新しい物を足す手順

- **新しいページ**: この紙と画面の紙に番号を足す (G-20) → `page.ts` に `?page=` と題・履歴 (デザイン部長) → 広告の枠・screen の記録 (`track.ts` の screen の分かれ道にも 1 行、Y-105)・題の 3 つ (Y-13) → 枠の場所 (Y-20) → 英語 (U-60) → スイッチの下 (R-02)。
- **新しいサーバーの口**: 計算をサーバーに持たせない (Y-01)。Worker を通る道を足すならサーバー管理人に聞き、1 人あたりの回数を棚卸しの表で見積もる (Y-73) → 口を `server/live/src/gates.ts` の ROUTES (E2 の受け口の表) に足す → 置き場は D1 の表 (migrations に足す、Y-02) → 誰でも書ける口なら数と大きさの制限 (Y-94)、鍵の口はヘッダー (Y-93) → tests/live-worker.test.ts → 本番の設定はオーナーの OK (Y-75)。
- **新しい記録**: 画面から `logRecord` を呼ぶだけ (Y-60)。人が分かる物を入れない (Y-62)。名前 (kind) をメモ analytics-logs と分析の台本 (`scripts/analyze-logs.py`) に足す。
- **新しい読み物**: ビルドの台本で作る (Y-15)、日英 (Y-81)、自動で作る一覧なら noindex (Y-82)、広告のコードはブログの記事だけに置き (Y-26)、自動の読み物には審査が通るまで置かない (Y-22)。
- **新しい外のデータ**: 取りに行くのはサーバーの cron か作り直しの台本だけ (Y-42・Y-50)、取りに行く回数を先に決める (Y-52)。

## ⑦ 残っている仮・未決

- Y-115 (Workers の回数の 5 割の知らせ) は server/live の直しと出しの後に「有効」へ。
