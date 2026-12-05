# 設計図 — 人が書く記事 (P-xx)

持ち主: 記事編集長。12-05 に新しく作った紙 (G-20 の「先に設計図」)。作る前の紙なので、決まりはまだ本番に無い。
出どころ: オーナー 12-03「記事の本格実装 自分で投稿が出来る機能を実装したい。中身はノートと同じ仕様で」・12-05「ノートみたいに投稿ボタンかな んで中身はノートと同じ感じの作り方かな」・ブラック 263 の案 (5 つの決め) に「おススメで」。

## ① この紙の範囲

- 読む人がサイトの上で記事を書いて投稿し、見た後に一覧・検索に載る仕組み全部 = 入口・書く画面・自分の記事の一覧・読むページ・サーバーの口・D1 の表・機械の確かめ・Discord の流し・出す / 隠す・SEO・広告・数の制限・無料の枠。
- 範囲の外: 運営の記事 (`src/data/blog/*.md` → `build-blog-pages.mjs`、記事編集長の README)・コメント欄 (blog README 決まり 9、再申請の後)・文字の色・引用の色・背景の色 (2 段目、P-90)。
- ほかの紙との境: 名前は daily.md D-51・D-51a・D-52 を使う (写さない)。受け口の数は system.md E2 の表が正 (この紙の P-40〜49 の数は表に足す案、P-91)。広告は Y-20・Y-26、SEO は Y-81〜83、セキュリティは Y-90〜94。ページの入口は Y-12 (page.ts)。

## ② 状態・用語の表

| 言葉 | 意味 |
|---|---|
| 人の記事 | 読む人が書いた記事 1 本。D1 `blog_posts` の 1 行。id は 10 字の乱数 (URL に出る) |
| 書いた人 | デイリーの名前 (D-51) を持つ人。本人の確かめは名前の id + 12 字のコード (D-52、`authNick`) |
| 書きかけ (draft) | 保存した・まだ投稿していない。本人だけが書く画面で見る。読むページは 404 |
| 見る待ち (pending) | 投稿して機械の確かめを通った。URL を知る人は読める (noindex)。一覧・検索・サイトマップには出ない |
| 落ちた (no) | 投稿したが機械の確かめで落ちた。本人に訳を出す。直してもう一度投稿できる。読むページは 404 |
| 出した (published) | オーナーかブラックが「出す」と決めた。一覧・検索・サイトマップに載る |
| 隠した (hidden) | 出さないと決めた・出した後に隠した。本人には訳つきで見える。読むページは 404 |
| 消した (deleted) | 本人が消した。行は札だけ残し (本文・画像は消す)、読むページは 410 |
| 出した版 | 出した時の題と本文の写し (`pub_*`)。出した後に本人が直しても、もう一度出すまで読む人には出した版を見せる |
| 直し待ち | 出した記事を本人が直して投稿した状態 (`status = published` + `re_pending = 1`)。読む人には出した版、Discord に流れて見る待ち |
| 書く画面 | note と同じ感じの見たままの画面 (Tiptap、MIT)。Web のページ `?page=post` |
| 人の md | 人の記事の本文の形。運営の記事と同じ md の書き方の一部 (P-20)。描くのは `blog-md.ts` の人の記事の形 (`ugc`) |

状態の移り変わり:

```
(新規) → 書きかけ ─投稿→ [機械の確かめ] ─通る→ 見る待ち ─出す→ 出した ─隠す→ 隠した
                              └落ちる→ 落ちた ─直して投稿→ (もう一度確かめ)       │ └出す (戻す)→ 出した
         出した ─本人が直して投稿→ [機械の確かめ] → 直し待ち ─出す→ 出した (出した版を入れ替え)
         どの状態からも 本人が消す → 消した
```

## ③ 決まり

### A. 入口と画面 (作り: デザイン部長)

- **P-01 入口は記事の一覧の上の「投稿」ボタン**: ブログの一覧 (`/blog/`・`/en/blog/`) の頭、題の右に note のような「投稿」ボタン (英語 Write)。押すと `/?page=post&new=1` (英語は `/?lang=en&page=post&new=1`、本番は web.html を index.html として出すので一覧のほかのリンクと同じ形。書く画面、新規)。一覧の静的な HTML は build-blog-pages.mjs が書く (JS 無しでもリンクとして動く)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「ノートみたいに投稿ボタンかな」
- **P-02 書く画面は Web のページ `?page=post`**: ページの入口・題・履歴は page.ts (Y-12)、移ったら広告の出し直し・記録・題の 3 つ (Y-13)。操作の画面なので広告の枠は置かない (Y-20 の noAd に足す)。`?page=post` = 自分の記事の一覧、`?page=post&id=<id>` = その記事を書く、`&new=1` = 新規。Tiptap と書く画面の塊はこのページを開いた時だけ読む (ほかの画面の重さを変えない)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-03 名前が無い時はその場で決める**: 書く画面を開いた時、この端末にデイリーの名前が無ければデイリーと同じ名前の窓 (`DailyNick` の部品を借りる、決まりは D-51・D-51a・D-52) を出し、決めたらそのまま書く画面へ。窓を閉じたら一覧へ戻す。名前とコードは今のデイリーの控えをそのまま使う (別の控えを作らない)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / 案の 1 ア「デイリーの名前をそのまま使う、ログインは作らない」
- **P-04 書く画面の形 (note と同じ感じ)**: 上に題の欄 (大きな字、1 行)、その下に本文の見たままの欄。字を選ぶとその上に小さな帯 (太字・リンク・見出し 2 / 3・引用)。空の行の頭に「＋」(画像・区切り線・箇条書き・番号の箇条書き)。書ける物は P-20 の形だけ (それ以外は帯にも出さず、貼り付けても落とす)。上の帯に「下書き保存」「プレビュー」「投稿」。紙面の幅と字は運営の記事と同じ白い紙面 (読む時と同じ見た目)。スマホでも書ける (帯は字の上、＋は行の頭)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / 案の 4・オーナー 12-05「中身はノートと同じ感じの作り方かな」
- **P-05 保存は手元に常に、サーバーへは押した時と 60 秒おき**: 書いている間は端末に控えを置き (閉じても戻る)、サーバーへは「下書き保存」を押した時・投稿の前・変わっていれば 60 秒に 1 回だけ送る (Y-73 の操作で取り物を増やさない)。サーバーに無い控えが端末にある時は開いた時に「端末の書きかけを戻す」を出す。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-06 投稿の前に確かめの窓**: 「投稿」を押すと窓 =「投稿すると運営が見てから一覧に載ります。それまでは URL を知っている人だけが読めます」+ 投稿の決まり (P-60) へのリンク + 「投稿する」。押した後は結果 (見る待ち / 落ちた訳) を出し、見る待ちなら読むページの URL を写せるようにする。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-07 自分の記事の一覧**: `?page=post` の中身 = この名前の記事を新しい順に、題・状態の札 (書きかけ / 見る待ち / 落ちた / 出した / 直し待ち / 隠した)・最後に直した日・字数・画像の数。落ちた・隠したは訳を 1 行。押すと書く画面、出した・見る待ちは「読む」も。消すはここから (確かめの窓 2 回押し、U-22 の形)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-08 読むページは運営の記事と同じ紙面**: `/blog/u/<id>/` は運営の記事と同じ CSS・同じ白い紙面で、頭に題・書いた人の名前と称号の札 (D-54、デイリーの部品 DailyName と同じ見た目。一覧も同じ)・出した日・直した日・「読者の投稿」の札、本文、終わりに「この記事は読者の投稿です。内容は運営が確かめた物ではありません」(英語も) と「投稿する」へのリンク。見る待ちのページは頭に「運営の確認待ち (一覧には載っていません)」の帯。広告は置かない (P-50)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-09 一覧に人の記事を出す所**: ブログの一覧の運営の記事の下に「みんなの記事」の欄 (新しい 10 本、`GET /post/list.json` を JS で読む) と「もっと見る」= `/blog/u/` (サーバーが描く一覧のページ、P-33)。運営の記事と混ぜない。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」

### B. 本文の形 (人の md、作り: 共通 = blog-md.ts と、デザイン部長 = 書く画面の書き出し)

- **P-20 人の md で書ける物は 9 つ**: 書く画面 (Tiptap) が書き出し、サーバーが受け、`blogHtml(md, img, lang, { ugc: true })` が描く形はこれだけ。

  | 書く画面の物 (Tiptap の node / mark) | 人の md | 描いた HTML |
  |---|---|---|
  | 段落 paragraph | 1 段落 = 1 行、段落の間は空の行 | `<p>` |
  | 段落の中の改行 hardBreak | 行の終わりに `\` を置いて次の行へ続ける | `<br>` |
  | 見出し heading (2・3 だけ) | `## ` / `### ` | `<h2>` / `<h3>` |
  | 太字 bold | `**字**` | `<strong>` |
  | リンク link | `[字](https://…)` (http・https だけ) | `<a href rel="ugc nofollow noopener" target="_blank">` |
  | 箇条書き bulletList / 番号 orderedList (入れ子なし、項目は 1 行) | `- ` / `1. ` | `<ul>` / `<ol>` |
  | 引用 blockquote (中は段落だけ) | `> ` | `<blockquote>` |
  | 画像 image (1 行に 1 つ、alt は任意) | `![alt](i/<n>)` | `<figure><img src="/blog/u/<id>/i/<n>">` (+ alt があれば figcaption) |
  | 区切り線 horizontalRule | `---` だけの行 | `<hr>` |

  斜体・取り消し線・コード・表・入れ子の箇条書き・見出し 1 / 4 は書く画面で切る。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」・案の 4 の物の並び (見出し・太字・リスト・引用・画像・リンク・区切り線)
- **P-21 人の md は運営の部品を通さない**: `ugc` の形では `:::` の部品 (箱・畳む・吹き出し・グラフ)・`<svg` の行・引用の頭の `[!…]`・表を部品として描かず、ただの字として逃がす。リンクの先が http / https 以外 (`javascript:` など) なら字だけにする。画像は `i/<数>` (その記事の画像) 以外を描かない (外の画像を貼らせない)。HTML の字は全部逃がす (今の `inline` の esc のまま)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」・見張り: blog-md の試し (悪い md の並び → 出た HTML にタグが無い)
- **P-22 描くのはサーバー、保存の時に 1 回**: 画面から来た md はサーバー (live) が受けた時に `ugc` で描いて `html` に置く (読む時に描かない = web の Worker の CPU を使わない)。画面のプレビューも同じ関数を画面に入れて端末で描く (同じ見た目、サーバーへの取り物を増やさない Y-73。`/post/preview` の口は作らない)。書く画面で記事を開く時は、サーバーの `md` を同じ関数で HTML にして Tiptap に入れる (md → 書く画面の写しを別に作らない)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-23 1 記事 1 言語**: 記事は書いた時に日本語 / 英語を選ぶ (既定は画面の言語、Y-80)。日英の組み・hreflang は作らない (Y-81 の例外)。英語の一覧 (`/en/blog/`) の「みんなの記事」には英語の記事だけ、日本語の一覧には日本語の記事だけ。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」

### C. サーバーの口 (作り: サーバー管理人。要求と応答の形は ⑥ の取り決めが正)

- **P-30 書く口は live の Worker の `/post/*`**: 書く・読む (自分の物)・画像を足すは `WEB_API_BASE` (live) の `/post/*`。本人の確かめは本文の `nick` (名前の id) と `code` (12 字) を `authNick` (D-52) で見る。違えば 401 `{ error: "auth" }`。持ち主でない記事は 404 (有るか無いかを教えない)。口の一覧と形は ⑥-1。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-31 読むページ・画像・一覧は web の Worker の `/blog/u/*`**: `exiledesk.com/blog/u/*` だけ web の Worker を通す (Y-30 の道に足す、wrangler.jsonc の run_worker_first に `/blog/u/*`)。web の Worker は記事の D1 (`POSTS` = exiledesk-posts) から読み、書いた人の名前と称号だけ記録の D1 (`LOGS` の daily_nicks・daily_awards) から読んで、置いてある `html` / `pub_html` を紙面の型に入れて返すだけ (md は描かない)。運営の記事の slug に `u` を使わない (不変条件 P-101)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-32 画像は D1 の BLOB、縮めるのは端末**: 画像は D1 の BLOB (記事の D1 `exiledesk-posts`、P-95)。画像は書く画面が端末で縮めて送る (長い辺 1600px、WebP、1 枚 1MB 前後まで質を下げる。動く GIF は 1 枚目だけ)。サーバーは頭のバイトで種類 (WebP・PNG・JPEG) と大きさだけ見て、上限 (P-41) を超えたら断る。CPU 10ms のため、サーバーで縮め直さない。画像の番号 `n` は記事ごとに 1 から増やし、使い回さない (差し替え = 新しい番号)。配る時は `Cache-Control: public, max-age=31536000, immutable`。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / 案の 2「画像は D1 の BLOB (縮めて 1 枚 1MB 前後・1 記事 10 枚)。R2 は足さない」
- **P-33 人の記事の一覧のページ `/blog/u/`**: web の Worker が出した記事を新しい順に 30 本ずつ描く (`?p=2`…)。index にする (検索の入口、P-52)。日本語・英語は記事の言語で札を出し、`?lang=en` で英語だけ。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-34 出す・隠すはブラックの台本で**: 出す / 隠す / 戻すは台本 `scripts/blog-post-review.mjs <id> publish|hide|unhide ["訳"]` がオーナーの wrangler の login で `wrangler d1 execute --remote` を回す (Y-91 の形、鍵の口を増やさない)。出す = `pub_title / pub_md / pub_html ← title / md / html`・`status = published`・`re_pending = 0`・`published_at` (初回だけ)・`pub_updated`。使っていない画像 (`md` にも `pub_md` にも無い番号) はこの時に消す。本番で回すのはオーナーかブラック (オーナー 12-05 の案の 3「オーナーかブラックが『出す』」)。台本は `blog_post_log` にも 1 行残す。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」(鍵の口でなく台本)
- **P-35 消すは本人がいつでも**: 本人が消すと本文・出した版・画像をすぐ消し、行は `status = deleted` の札だけ残す (読むページは 410、サイトマップから外れる)。運営が消す時は隠す (P-34) で、本文は残す (問い合わせに答えるため)。消す・隠すの後も web の端のキャッシュ (⑥-2 の 5 分) に前のページ・一覧・サイトマップが最大 5 分残る (live の Worker から exiledesk.com のキャッシュは消せない)。急ぐ時だけ Cloudflare のダッシュボードで手で消す (オーナー 12-05「おススメで」)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-36 Discord に流す**: 投稿 (機械の確かめの後、通った・落ちたの両方) と直し待ちになった時に Discord に 1 通 =「📝 人の記事」・題・書いた人の名前・言語・字数・画像の数・外へのリンクの数・確かめの結果 (落ちた訳)・読むページの URL・記事の id・初めての投稿か直しか。IP は送らない。行き先は新しい秘密 `POST_WEBHOOK`、無ければ `DISCORD_WEBHOOK` (D-20b と同じ形)。流せなくても投稿は済んでいる。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / 案の 3「Discord に流す」

### D. 機械の確かめ (投稿の時、live で 1 回)

- **P-37 投稿の時に見る物**: 投稿の口 (`/post/submit`) が保存済みの題と本文を見て、1 つでも外れたら `no` と訳の列を返す (画面は訳を日英で出し、直して投稿し直せる)。
  | 訳のコード | 見る物 |
  |---|---|
  | `title` | 題が 1 字以上・幅で全角 40 字 (半角 80) まで (幅の数え方は D-51a と同じ関数) |
  | `too-short` | 本文 (md から記号を除いた字) が 200 字以上 |
  | `too-long` | 本文の md が 20,000 字まで |
  | `bad-word` | 題と本文に悪口の表 (`nick.ts` の表、D-20・D-51 と同じ物) の言葉が無い |
  | `links` | 外へのリンクが 5 本まで、http / https だけ |
  | `images` | 画像が 10 枚まで、全部この記事の画像 (`i/<n>` が表にある) |
  | `markup` | P-21 で逃がした部品の書き方 (`:::`・`<svg`) が残っていない (書く画面から来れば出ない。直に口を叩いた物を落とす) |
  通った物は見る待ち、落ちた物は落ちた。どちらも Discord に流す (P-36)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / 案の 3「機械の確かめ (NG ワード・URL の数・長さ)」 (数は仮のまま作る、⑦ P-94)

### E. 数の制限 (E2 の受け口の表に足す案、表の名前は live の LIMITS)

- **P-40 書く口の数**: `/post/*` の書ける口は 1 IP 1 分 60 回 (新しい Rate Limiting の `POST_RL`、DAILY_RL と同じ形)。新しい記事を作るのは 1 IP 1 時間 5 本・1 人 書きかけと見る待ちを合わせて 20 本まで。保存は同じ記事に 10 秒に 1 回 (前の `updated` から 10 秒たっていなければ 429 + retryAfter)。投稿 (`/post/submit`) は 1 人 1 日 3 回。本文の要求は 64KB まで。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-41 画像の数**: 1 枚 1,200,000 バイトまで (要望の画像 Y-43 と同じ上限)・1 記事 10 枚・1 人 24 時間 30 枚 (消した画像も数える)。人の記事の画像の合計が 300 MB を超えたら新しい画像を断り (507 `{ error: "full" }`)、異常の控えに残す (Y-44)。置き場は記事の D1 `exiledesk-posts` (P-95)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / 案の 2 (1MB 前後・10 枚)・オーナー 12-05「一旦おすすめで作ってからだね」・12-05「ええな」(別の D1 で 300 MB)
- **P-42 断る時の形**: 数で断る時は Y-43b と同じ 429 + `{ error, retryAfter }` + ヘッダー `retry-after`。画面はボタンに残りの秒を出す。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」

### F. 広告・SEO

- **P-50 人の記事のページに広告を出さない**: `/blog/u/*` と書く画面に AdSense のコードも枠も置かない (Y-26 の「ブログの記事」に入れない)。出す / 出さないは AdSense の審査の後に決め直す。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / 案の 5
- **P-51 出すまでは検索に載せない**: 見る待ちの読むページと、落ちた / 隠した / 書きかけの 404 は (直し待ちは出した版を見せるので index のまま) `<meta name="robots" content="noindex, nofollow">` とヘッダー `X-Robots-Tag: noindex`。一覧・サイトマップ・「みんなの記事」に出ない。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / 案の 3
- **P-52 出した記事は index、リンクは ugc**: 出した記事は index, follow・canonical は `https://exiledesk.com/blog/u/<id>/`・本文の外へのリンクは全部 `rel="ugc nofollow noopener"`。サイトマップは web の Worker が描く `/blog/u/sitemap.xml` (出した記事だけ、`lastmod` = `pub_updated`) を robots.txt の `Sitemap:` 行で知らせる。OGP は題・本文の頭 120 字・最初の画像 (無ければサイトの既定の絵)。構造化データは Article (author = 名前)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「一旦おすすめで作ってからだね」

### G. 投稿の決まり (作り: 記事編集長)

- **P-60 投稿の決まりのページ**: 書く画面と確かめの窓からリンクする静的な固定ページ (`/blog/u/` の下は Worker の道なので `/blog/post-rules/`・`/en/blog/post-rules/` に置き、記事の一覧には出さない) = 書いてよい物 (PoE2 のクラフト・ビルド・遊びの記事)、書かない物 (悪口・他人の物の写し・宣伝だけ・RMT・個人の情報・アカウントの売り買い)、運営が見てから載る事、運営が隠す事がある事、消すのは本人がいつでもできる事、画像は自分で撮った物か使ってよい物、記事の権利は書いた人・サイトは表示と紹介に使える・内容は書いた人の責任、名前はデイリーと同じ。文の元は `src/data/blog/post-rules.<ja|en>.md` (記事編集長、頭に `page: post-rules`・`ready` を付けない = 記事としては作らず一覧・記事のサイトマップに出ない)。ページに描くのは build-blog-pages.mjs (共通、FAQ と同じ形の固定ページ・広告のコードなし = P-50)。 — オーナー OK 済み・本番待ち (スイッチ blogPost) / オーナー 12-05「ア」(案の文のまま、権利と責任の節を見て)

## ④ 表示の決まり

- 状態の札の言葉 (日 / 英): 書きかけ Draft・運営の確認待ち In review・落ちた Not accepted・公開中 Published・直しの確認待ち Edit in review・非公開 Hidden。札の色はデザイン部長 (U-40 台の色の決まりの中で)。
- 落ちた訳の言葉 (P-37 のコード → 画面の文) は i18n に日英で置き、Discord の文も同じコードから作る。
- 字数は書く画面の下に「本文 n 字 / 20,000」を出し、200 字に届くまで「投稿」の横に「あと n 字」。

## ⑤ 不変条件 (どんな時も成り立つ事)

- **P-100** 見る待ち・落ちた・隠した・消した・書きかけの記事は、`/blog/u/` の一覧・`/blog/u/sitemap.xml`・`/post/list.json` に出ない。見る待ちの読むページは必ず noindex。
- **P-101** 運営の記事の slug に `u` を使わない (`/blog/u/*` は web の Worker の道。`src/data/blog/u.*.md` を置かない。build-blog-pages.mjs が見つけたら止める)。
- **P-102** 人の記事の HTML (`html`・`pub_html`) に `<script`・`<svg`・`<iframe`・`on…=` の属性・`javascript:` が入らない (`ugc` で描いた物だけを置く)。
- **P-103** `/blog/u/*` の応答に adsbygoogle の字が無い (P-50)。
- **P-104** 人の記事の口は画面の操作 (打つ・回す) の間に呼ばれない (Y-100。書く画面の保存は「押した時」と 60 秒おきだけ、P-05)。
- **P-105** 本人でない名前で記事を書く・直す・消すことはできない (コードの確かめ P-30)。

## ⑥ 口の取り決め (サーバー管理人とデザイン部長が同時に作るための形)

### ⑥-1 live の Worker `/post/*` (POST は JSON、CORS はデイリーの口と同じ)

共通: 要求に `nick` (名前の id)・`code` (12 字) を入れる。失敗は `{ error: "<コード>", retryAfter? }` と下の状態の番号。`error` のコード: `auth` 401・`not-found` 404・`bad` 400 (形が違う)・`limit` 429・`too-big` 413・`full` 507・`state` 409 (その状態ではできない、例: 消した記事を保存)。

記事の形 `Post` (自分の物を返す時):
```ts
type PostStatus = "draft" | "pending" | "no" | "published" | "hidden" | "deleted";
interface Post {
  id: string;            // 10 字
  lang: "ja" | "en";
  title: string;
  md: string;            // 最新 (書きかけを含む)
  status: PostStatus;
  rePending: boolean;    // 出した記事の直しが見る待ち
  why: string[];         // 落ちた・隠した訳 (P-37 のコード、隠すは "hidden:<文>")
  images: { n: number; w: number; h: number; bytes: number }[];
  created: number; updated: number;          // ミリ秒
  submittedAt: number | null; publishedAt: number | null; pubUpdated: number | null;
  url: string;           // "/blog/u/<id>/"
}
type PostSummary = Omit<Post, "md" | "images"> & { chars: number; imageCount: number };
```

| 道 | 要求 (nick・code の外) | 応答 (200) | 数 |
|---|---|---|---|
| `POST /post/mine` | — | `{ posts: PostSummary[] }` (新しい順、消した物は出さない) | P-40 の 1 分 60 回 |
| `POST /post/get` | `id` | `{ post: Post }` | 同上 |
| `POST /post/save` | `id?` (無ければ新規)・`lang`・`title`・`md` | `{ post: PostSummary }`。新規は 1 IP 1 時間 5 本・1 人 20 本。出した記事を直した時は `status` は published のまま (出した版は変わらない) | 10 秒に 1 回・本文 64KB |
| `POST /post/submit` | `id` | `{ status: "pending" \| "no" \| "published", rePending, why: string[] }`。保存済みの中身を P-37 で見る。出した記事なら通った時に `rePending = true` | 1 人 1 日 3 回 |
| `POST /post/image` | multipart: `nick`・`code`・`id`・`file` (WebP / PNG / JPEG)・`w`・`h` | `{ n, src: "i/<n>", w, h, bytes }` | P-41 |
| `POST /post/image-delete` | `id`・`n` | `{ ok: true }` (出した版が使っている番号は消さず `state`) | 1 分 60 回 |
| `POST /post/delete` | `id` | `{ ok: true }` (P-35) | 同上 |
| `GET /post/list.json?lang=ja\|en&n=10` | (誰でも、nick・code 無し) | `{ posts: { id, lang, title, author, title_pick, publishedAt, pubUpdated, excerpt, cover }[] }` (出した物だけ、端のキャッシュ 5 分) | 端のキャッシュ |

### ⑥-2 web の Worker `/blog/u/*` (GET、HTML・画像)

| 道 | 返す物 |
|---|---|
| `/blog/u/` (`?p=`・`?lang=`) | 人の記事の一覧のページ (P-33)。index |
| `/blog/u/<id>/` | 読むページ (P-08)。出した = `pub_html` で index・見る待ち = `html` で noindex・直し待ち = `pub_html`・書きかけ / 落ちた / 隠した = 404 (noindex)・消した = 410。端のキャッシュ 5 分 (出した物だけ) |
| `/blog/u/<id>/i/<n>` | 画像 (P-32)。消した記事・無い番号は 404 |
| `/blog/u/sitemap.xml` | 出した記事のサイトマップ (P-52) |

紙面の型: 運営の記事と同じ CSS を build-blog-pages.mjs が `/blog/u.css` にも書き出し (中身は記事の `CSS` と同じ)、web の Worker はそれを `<link>` で読む。紙面の頭と終わり (P-08) の字は web の Worker が持つ (日英)。

### ⑥-3 D1 の表 (記事の D1 `exiledesk-posts`、`server/live/migrations-posts/0001_blog_posts.sql`)

名前の表 (daily_nicks) は記録の D1 にあるので JOIN しない。blog_post_log の act に image (画像を足した、why = 番号) を足した。

```sql
CREATE TABLE blog_posts (
  id TEXT PRIMARY KEY,            -- 10 字の乱数 (URL)
  nick_id TEXT NOT NULL,          -- daily_nicks.id (D-52、名前でなく id で持つ)
  lang TEXT NOT NULL DEFAULT 'ja',
  title TEXT NOT NULL DEFAULT '',
  md TEXT NOT NULL DEFAULT '',    -- 最新
  html TEXT NOT NULL DEFAULT '',  -- md を ugc で描いた物 (保存の時、P-22)
  pub_title TEXT, pub_md TEXT, pub_html TEXT,  -- 出した版 (P-34)
  status TEXT NOT NULL DEFAULT 'draft',        -- draft|pending|no|published|hidden|deleted
  re_pending INTEGER NOT NULL DEFAULT 0,
  why TEXT,                       -- JSON の列 (P-37 のコード・隠した訳)
  created INTEGER NOT NULL, updated INTEGER NOT NULL,
  submitted_at INTEGER, published_at INTEGER, pub_updated INTEGER,
  ip_hash TEXT                    -- 作る数の制限だけ (D-55 の daily_nicks と同じ形)
);
CREATE INDEX blog_posts_nick ON blog_posts (nick_id, updated);
CREATE INDEX blog_posts_pub ON blog_posts (status, published_at);
CREATE TABLE blog_post_images (
  post_id TEXT NOT NULL, n INTEGER NOT NULL,
  nick_id TEXT NOT NULL, mime TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL,
  bytes INTEGER NOT NULL, data BLOB NOT NULL, created INTEGER NOT NULL,
  PRIMARY KEY (post_id, n)
);
CREATE INDEX blog_post_images_nick ON blog_post_images (nick_id, created);
-- 出来事の控え: 1 人 1 日 3 回の投稿 (P-40) を数える・出す / 隠すの跡を残す。消さない (小さい)
CREATE TABLE blog_post_log (
  post_id TEXT NOT NULL, nick_id TEXT NOT NULL,
  act TEXT NOT NULL,              -- create|submit|no|publish|hide|unhide|delete
  why TEXT, at INTEGER NOT NULL
);
CREATE INDEX blog_post_log_nick ON blog_post_log (nick_id, act, at);
```

### ⑥-4 作りの分け方 (同時に作れる線)

| 持ち場 | 作る物 | 待たずに作れる理由 |
|---|---|---|
| サーバー管理人 (server/live・server/web) | 0025 の表・`server/live/src/post/*.ts` (⑥-1 の口・P-37 の確かめ・P-36 の流し・数の制限)・`server/web` の `/blog/u/*` (⑥-2)・wrangler.jsonc (run_worker_first・POST_RL・秘密 POST_WEBHOOK は Y-75 のオーナーの OK の後)・gates.ts の表 (E2)・台本 `scripts/blog-post-review.mjs` (P-34) | ⑥-1〜⑥-3 の形だけで作れる。描く関数は blog-md.ts の `ugc` (共通の作り) が来るまで今の `blogHtml` で仮に動かす |
| デザイン部長 (src/web・書く画面) | `?page=post` (page.ts)・Tiptap の書く画面 (P-04、P-20 の 9 つだけ)・Tiptap の JSON → 人の md の書き出し・画像を縮める (P-32)・自分の記事の一覧 (P-07)・確かめの窓 (P-06)・名前の窓 (P-03)・状態の札と訳の字 (④)・スイッチ `blogPost` | ⑥-1 の形の偽の口 (手元の固定の応答) で作れる。手元の wrangler dev (local D1) ができたら `VITE_WEB_API` で繋ぐ |
| 共通 (ジン部長: blog-md.ts・build-blog-pages.mjs) | `blogHtml` の `{ ugc: true }` (P-20・P-21: hr・行末 `\` の br・リンクの絞りと rel・部品を通さない・`i/<n>` の画像) と試し・一覧の「投稿」ボタン (P-01)・「みんなの記事」の欄 (P-09)・`/blog/u.css` の書き出し (⑥-2)・P-101 の止め | P-20 の表が取り決め。サーバーと画面はこの表に合わせて書く |
| 記事編集長 | この紙・投稿の決まりのページ (P-60)・Discord の文の形 (P-36) の確かめ・出す前の読み | — |

組み合わせの確かめ (全部そろった後): 手元の wrangler dev (local D1) + 1440 で、新規 → 画像 2 枚 → 保存 → 投稿 (通る・落ちる) → 読むページ (noindex) → 台本で出す → 一覧・サイトマップ → 直して投稿 (直し待ち・出した版のまま) → 消す (410)。CPU の時間は 20,000 字の md の保存と読むページで wrangler の CPU の数を見る (10ms の内か)。

### ⑥-5 無料の枠の見積もり

- Worker の回数: 読む 1 回 = ページ 1 + 見える画像 (lazy) 平均 3 → 4 回。1 日 500 回読まれても 2,000 回 (web の Worker 1 日 10 万の 2%)。書く人は 1 人 1 日 保存 60 回程度。Y-73 の 1 割の内。
- CPU: 描くのは保存の時だけ (P-22)。20,000 字の md で数 ms の見込み (⑥-4 の確かめで測る)。画像は頭のバイトを見るだけ。web の Worker は D1 を 1 回読んで字をつなぐだけ。
- D1 の大きさ: 記事の D1 は無料で 500 MB まで (Cloudflare の limits 2026-11-30 版、アカウント全体は 5 GB・10 個)。本文は 1 本 最大 約 120KB → 1,000 本で 120MB。画像は 1 枚 平均 300KB × 1 本 4 枚 = 1.2MB → 300 MB の上限 (P-41) で 約 250 本。記録の D1 とは別なので記録の整理 (Y-66) には数えない。
- D1 の読み書き: 一覧は端のキャッシュ 5 分、読むページも出した物は 5 分。

## ⑦ 残っている仮・未決

- **P-90** 〔口〕 文字の色・引用の色・背景の色は 2 段目 (オーナー 12-05)。今回は作らない。
- **P-91** 持ち場の外の紙の直し: README ② の表に `post.md` の行・system.md の Y-26 (人の記事は「ブログの記事」に入れない、P-50)・Y-30 (web の Worker の道に `/blog/u/*`、P-31)・Y-94 (人が書ける口に `/post/*`、P-30・P-40・P-41)・E2 の表 (P-40・P-41 の数と ⑥-1 の道)・Y-100 の例外 (書く画面の保存、P-05・P-104)・shared-ui の noAd (U-87) に `?page=post`。 — 済み (b362bae50・d72ff79ed・U-87)
- **P-94** 機械の確かめの数 (200 字・20,000 字・リンク 5 本・題 40 字) と数の制限 (P-40・P-41) は仮の数のまま作る (オーナー 12-05「一旦おすすめで作ってからだね」)。使ってみて直す。
- **P-95** 済み (12-05 オーナー「ええな」= 案ア): 無料は 1 つの D1 が 500 MB なので、人の記事は別の D1 `exiledesk-posts` に置き、画像の合計は 300 MB まで (P-41)。記録の D1 の整理 (Y-66) は 3 GB → 400 MB に直した (system.md)。本番の D1 を作るのは出す時 (オーナーの OK の後、Y-75)。
- 12-05 に決まって本文へ移した物: P-92 (称号の札は出す → P-08)・P-93 (出す / 隠すは台本 → P-34)・P-96 (投稿の決まりの文はオーナー「ア」→ P-60)・P-97 (プレビューは画面で描く → P-22、`/post/preview` は作らない)。

## ⑧ 数の表 (gates.ts から作る)

<!-- 人の記事の数の表 から作る (node scripts/post-num-table.mjs --write)。手で書き換えない。正は server/live/src/gates.ts の LIMITS -->

| 数の名前 (gates.ts) | 値 | 決まり | 何の数 |
|---|---|---|---|
| `postPerMinute` | 60 回 | P-40 | 人の記事の書く口: 同じ IP から 1 分に (POST_RL) |
| `postNewPerHour` | 5 本 | P-40 | 人の記事を新しく作る: 同じ IP から 1 時間に |
| `postOpenMax` | 20 本 | P-40 | 人の記事: 1 人の書きかけと見る待ちを合わせて |
| `postSaveGapMs` | 10,000 ms | P-40 | 人の記事の保存: 同じ記事に続けて保存できる間 |
| `postSubmitPerDay` | 3 回 | P-40 | 人の記事の投稿: 1 人 24 時間に |
| `postMaxBody` | 65,536 バイト | P-40 | 人の記事の書く口の要求の本文 (画像の外) |
| `postTitleWidth` | 80 幅 | P-37 | 人の記事の題 (全角 40 字 = 半角 80) |
| `postMinChars` | 200 字 | P-37 | 人の記事の本文 (記号を除いた字) の下限 |
| `postMaxChars` | 20,000 字 | P-37 | 人の記事の本文の md |
| `postMaxLinks` | 5 本 | P-37 | 人の記事の外へのリンク |
| `postImagesPerPost` | 10 枚 | P-41 | 人の記事の画像: 1 記事に |
| `postImagesPerDay` | 30 枚 | P-41 | 人の記事の画像: 1 人 24 時間に (消した物も数える) |
| `postImageMaxBytes` | 1,200,000 バイト | P-41 | 人の記事の画像: 1 枚 |
| `postImagesTotalBytes` | 300,000,000 バイト | P-41 | 人の記事の画像の合計 (記事の D1 exiledesk-posts の 500 MB の内。超えたら新しい画像を断る、P-95) |

<!-- ここまで 人の記事の数の表 -->
