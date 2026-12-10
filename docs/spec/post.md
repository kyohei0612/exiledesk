# 設計図 — 人が書く記事 (P-xx)

持ち主: 記事編集長。12-05 に新しく作った紙 (G-20 の「先に設計図」)。12-05〜09 に作って本番に出した (blogPost 0.1.877・postReact 0.1.885・postNotify 0.1.893・postThumb 0.1.895、`src/web/release-flags.ts`。blogPost・postReact・blogCurHover は 12-10 に道を片付けて名前を消す = G-56、オーナー 12-10 D の答え (おすすめ))。作る前の形の経緯は history/post.md。
出どころ: オーナー 12-03「記事の本格実装 自分で投稿が出来る機能を実装したい。中身はノートと同じ仕様で」・12-05「ノートみたいに投稿ボタンかな んで中身はノートと同じ感じの作り方かな」・ブラック 263 の案 (5 つの決め) に「おススメで」。

## ① この紙の範囲

- 読む人がサイトの上で記事を書いて投稿し、見た後に一覧・検索に載る仕組み全部と、人の記事へのいいね・コメント・シェア (H、P-70〜79) = 入口・書く画面・自分の記事の一覧・読むページ・サーバーの口・D1 の表・機械の確かめ・Discord の流し・出す / 隠す・SEO・広告・数の制限・無料の枠。
- 範囲の外: 運営の記事 (`src/data/blog/*.md` → `build-blog-pages.mjs`、記事編集長の README)・運営の記事のいいね・コメント (P-70、人の記事だけに付ける)・文字の色・引用の色・背景の色 (2 段目、P-90)。
- ほかの紙との境: 名前は daily.md D-51・D-51a・D-52 を使う (写さない)。受け口の数は system.md E2 の表が正 (この紙の P-40〜49 の数は表に足す案、P-91)。広告は Y-20・Y-26、SEO は Y-81〜83、セキュリティは Y-90〜94。ページの入口は Y-12 (page.ts)。

## ② 状態・用語の表

| 言葉 | 意味 |
|---|---|
| 人の記事 | 読む人が書いた記事 1 本。D1 `blog_posts` の 1 行。id は 10 字の乱数 (URL に出る) |
| 書いた人 | デイリーの名前 (D-51) を持つ人。本人の確かめは名前の id + 12 字のコード (D-52、`authNick`) |
| 書きかけ (draft) | 保存した・まだ投稿していない。本人だけが書く画面で見る。読むページは 404 |
| 見る待ち (pending) | 前の形 (12-06 まで、P-34 の前) の残り: 投稿して機械の確かめを通った。今は通ったらすぐ出すので新しくは作らない。URL を知る人は読める (noindex)。一覧・検索・サイトマップには出ない |
| 落ちた (no) | 投稿したが機械の確かめで落ちた。本人に訳を出す。直してもう一度投稿できる。読むページは 404 |
| 出した (published) | 投稿して機械の確かめを通った (その場で出す、P-34。運営は後から隠すだけ)。一覧・検索・サイトマップに載る |
| 隠した (hidden) | 出さないと決めた・出した後に隠した。本人には訳つきで見える。読むページは 404 |
| 消した (deleted) | 本人が消した。行は札だけ残し (本文・画像は消す)、読むページは 410 |
| 出した版 | 出した時の題と本文の写し (`pub_*`)。出した後に本人が直しても、もう一度出すまで読む人には出した版を見せる |
| 直し待ち | 前の形の残り: 出した記事を本人が直して投稿した状態 (`status = published` + `re_pending = 1`)。今は通ったらすぐ出し直すので新しくは作らない |
| 書く画面 | note と同じ感じの見たままの画面 (Tiptap、MIT)。Web のページ `?page=post` |
| 人の md | 人の記事の本文の形。運営の記事と同じ md の書き方の一部 (P-20)。描くのは `blog-md.ts` の人の記事の形 (`ugc`) |

状態の移り変わり:

```
(新規) → 書きかけ ─投稿→ [機械の確かめ] ─通る→ 出した (P-34、その場で) ─隠す→ 隠した
                              └落ちる→ 落ちた ─直して投稿→ (もう一度確かめ)       │ └出す (戻す)→ 出した
         出した ─本人が直して投稿→ [機械の確かめ] ─通る→ 出した (出した版をその場で入れ替え) / 落ちる→ 出した版のまま
         どの状態からも 本人が消す → 消した
```

## ③ 決まり

### A. 入口と画面 (作り: 記事編集長 = src/views/post・src/services/blog、入口の道 page.ts・post-page.ts と色の決まり U-40 はデザイン部長。12-10 に持ち主を記事に)

- **P-01 入口は記事の一覧の上の「投稿」ボタン**: ブログの一覧 (`/blog/`・`/en/blog/`) の頭、題の右に note のような「投稿」ボタン (英語 Write)。押すと `/?page=post&new=1` (英語は `/?lang=en&page=post&new=1`、本番は web.html を index.html として出すので一覧のほかのリンクと同じ形。書く画面、新規)。一覧の静的な HTML は build-blog-pages.mjs が書く (JS 無しでもリンクとして動く)。 — 有効 / オーナー 12-05「ノートみたいに投稿ボタンかな」
- **P-02 書く画面は Web のページ `?page=post`**: ページの入口・題・履歴は page.ts (Y-12)、移ったら広告の出し直し・記録・題の 3 つ (Y-13)。操作の画面なので広告の枠は置かない (Y-20 の noAd に足す)。`?page=post` = 自分の記事の一覧、`?page=post&id=<id>` = その記事を書く、`&new=1` = 新規。Tiptap と書く画面の塊はこのページを開いた時だけ読む (ほかの画面の重さを変えない)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-03 名前が無い時はその場で決める**: 書く画面を開いた時、この端末にデイリーの名前が無ければデイリーと同じ形の名前の窓 (記事の窓 `src/views/post/PostNick.vue`。作る口 `createNick` と幅の数えはデイリーの物を使い、頭の文だけ記事用。決まりは D-51・D-51a・D-52) を出し、決めたらそのまま書く画面へ (自分の記事の一覧 `?page=post` を開いた時も同じ)。窓を閉じたら一覧へ戻す。名前とコードは今のデイリーの控えをそのまま使う (別の控えを作らない)。 — 有効 / 案の 1 ア「デイリーの名前をそのまま使う、ログインは作らない」
- **P-04 書く画面の形 (note と同じ感じ)**: 上に題の欄 (大きな字、1 行)、その下に本文の見たままの欄。字を選ぶとその上に小さな帯 (太字・リンク・見出し 2 / 3・引用)。空の行の頭に「＋」(画像・区切り線・箇条書き・番号の箇条書き)。書ける物は P-20 の形だけ (それ以外は帯にも出さず、貼り付けても落とす)。上の帯に「下書き保存」「プレビュー」「投稿」。紙面の幅と字は運営の記事と同じ白い紙面 (読む時と同じ見た目)。スマホでも書ける (帯は字の上、＋は行の頭)。 — 有効 / 案の 4・オーナー 12-05「中身はノートと同じ感じの作り方かな」
- **P-05 保存は手元に常に、サーバーへは押した時と 60 秒おき**: 書いている間は端末に控えを置き (閉じても戻る)、サーバーへは「下書き保存」を押した時・投稿の前・「← 自分の記事」で戻る時 (変わっていれば)・新規の記事に画像を足す前 (id を作るため)・変わっていれば 60 秒に 1 回だけ送る (60 秒おきはタグを選んであり題か本文が空でない時だけ。Y-73 の操作で取り物を増やさない)。サーバーに無い控えが端末にある時は開いた時に「端末の書きかけを戻す」を出す。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-06 投稿の前に確かめの窓**: 「投稿」を押すと窓 =「投稿すると、機械の確かめを通ればすぐ公開され、一覧に載ります。決まりに合わない記事は運営が後から非公開にしたり消したりします」+ 投稿の決まり (P-60) へのリンク + 「投稿する」。押した後は結果 (公開した / 落ちた訳。出した記事の直しが落ちた時は「今の公開版を見せたまま」) を出し、公開したら読むページの URL を写せるようにする (P-34、オーナー 12-06「自由にやらせよ」)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-07 自分の記事の一覧**: `?page=post` の中身 = この名前の記事を新しい順に、題・状態の札 (書きかけ / 見る待ち / 落ちた / 出した / 直し待ち / 隠した)・最後に直した日・字数・画像の数。落ちた・隠したは訳を 1 行。押すと書く画面、出した・見る待ちは「読む」も。消すはここから (2 回押し、U-23 の形。窓は出さずボタンの字が替わる)。一覧は新しい 200 本まで (`/post/mine`)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-08 読むページは運営の記事と同じ紙面**: `/blog/u/<id>/` は運営の記事と同じ CSS・同じ白い紙面で、頭に題・書いた人の名前と称号の札 (D-54、デイリーの部品 DailyName と同じ見た目。一覧も同じ)・出した日・直した日・「読者の投稿」の札、本文、終わりに「この記事は読者の投稿です。内容は運営が確かめた物ではありません」(英語も) と「投稿する」へのリンク。見る待ちのページは頭に「運営の確認待ち (一覧には載っていません)」の帯。広告は置かない (P-50)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-09 ブログの一覧は人の記事だけ**: `/blog/`・`/en/blog/` の一覧は人の記事のカード (題から作るサムネ P-27・題・書いた人の名前・出した日・タグの札、P-24) を新しい順に並べる。中身は `GET /post/list.json?lang=<言語>&n=30` を JS で読む (一覧の静的な HTML は頭・投稿ボタン・絞り込みの札・入れ物だけ、JS 無しは `<noscript>` の `/blog/u/` へのリンク、0 本・読めない時は「まだ記事はありません」と投稿ボタン)。上の絞り込みの札は「すべて・初心者向け・上級者向け・稼ぎ紹介」(P-24、押すとそのタグのカードだけ)。前の「みんなの記事」の欄・「もっと見る」・下の「タグごと」の節は無い。**運営の記事は一覧に出さない** が、ページ・URL・サイトマップ・運営の記事の下の「ほかの記事」はそのまま残す (検索と AdSense の審査のため)。クラフト台の右の列も人の記事だけ (P-09b)。 — 有効 / オーナー 12-06「今のブログ全部消して投稿記事オンリーで行こうか」「ここのみんなの記事以降の下は消してくれ邪魔だから」・運営の記事のページは「ア」(一覧から外すだけ)
- **P-09b クラフト台の右の列の「新しい記事」もブログの一覧と同じ人の記事**: Web のクラフト台の右の列 (`src/web/SideReads.vue`) の「新しい記事」は、P-09 と同じ `GET /post/list.json?lang=<言語>&n=3` を読み、新しい順に 3 本 (P-27 のサムネの小さい札・題・1 行 (excerpt)・タグの札・書いた人の名前・出した日)。押すと `/blog/u/<id>/`、「すべて見る」は `/blog/` (英 `/en/blog/`)。その言語の記事が 0 本・読めない時は欄ごと出さない。運営の記事 (`/blog/index.json`) はここに出さない。開発 (vite) でも本物の口を読み、絵とリンクは exiledesk.com へ (書く画面の `BLOG_BASE` と同じ)。 手元の本番の作り (1461) は web の Worker の `/blog/u/*` が無いので絵だけ出ない (一覧 u-list.js と同じ、本番では出る)。 — 有効 / オーナー 12-06「こことここがあわない　合わせてくれブログの方に」(右の列が運営の記事 3 本・一覧が人の記事 1 本の写しを並べて)。前は P-09 で右の列は運営の記事のまま残すとしていた
- **P-24 タグは 3 つから 1 つ**: 人の記事は必ずタグを 1 つ持つ = `beginner` 初心者向け (Beginner)・`advanced` 上級者向け (Advanced)・`farming` 稼ぎ紹介 (Farming)。書く画面は新規でもタグの無い記事でも、開いたら最初にタグを選ぶ窓を出し、選ぶまで題と本文の欄を出さない (上の帯で後から変えられる)。サーバーは保存でタグを受け (3 つの外の値は無視して前の値のまま)、投稿の確かめで無ければ `tag` で落とす (P-37)。タグはこの 3 つだけで、前の一覧の絞り込みの札 (運営の記事のタグ #カオスオーブ・#高貴なオーブ・#期待値 など) は一覧から消した。12-06 より前の記事 (タグ無し) には台本 `scripts/blog-post-tag-fill.mjs` で全部「初心者向け」を付ける (既定は数えるだけ、`--write` で付ける。本番は出しの時に印の下で回す)。付く前・列が無い間は一覧の「すべて」にだけ出し、本人が開けばタグを選ばせる。 — 有効 / オーナー 12-06「そこで最初にタグを絶対選ばせたい。種類は初心者向け、上級者向け、稼ぎ紹介」「タグは整理したいから既存のタグ削除で全部初心者タグつけといて」
- **P-25 自分の記事に「編集」**: 一覧のカードと読むページ (`/blog/u/<id>/`) に、この端末の名前で書いた記事なら「編集」(英 Edit) を出し、押すと `/?page=post&id=<id>` (英語は `/?lang=en&page=post&id=<id>`)。自分の物かは、端末のデイリーの名前とコード (`exiledesk.daily.v4` の nick) で live の `POST /post/mine` を 1 回呼び、返った id と合わせて見る (名前の id は `list.json` に出さない)。返った id は 5 分 sessionStorage に置き、その間は呼ばない (`_blog-ugc-mine.js`)。名前の無い端末は呼ばない。ボタンは目印だけで、直せるかはサーバーが P-30 で見る。 — 有効 / オーナー 12-06「あと自分で投稿した記事は編集押せるようにしてあげて」
- **P-26 記事の中のカレンシー名に名前と動きの札**: 運営の記事 (`/blog/<slug>/`) と人の記事の読むページ (`/blog/u/<id>/`) の本文に出てくるカレンシー名 (相場の表 price-keys.json の currency・bones・omens と、エッセンス) を点線の下線にして名前の前に字の高さの小さな絵、マウスを乗せる・押す (スマホ)・Tab で札 = 頭に絵 (36px) と名前 + ゲームの説明 (ジンのデータ `currency-hover-{ja,en}.json` の `n`・`e`、エッセンスは付く所と MOD の `g` も)。絵はエミュの棚と同じ相場の絵 (IconUrl、web.poecdn.com) で、組み立ての時に本番の /boot.json (読めなければ repo の見本 scripts/visual-guard-samples/boot.json) から名前で引く。外を押す・Esc で閉じる。ツールへのリンクは置かない (README 決まり 4「ツールへは本文の一番下だけ」、オーナー 12-06 夜「①ア」)。拾わない所 = 題 (h1)・リンクの中・コード・頭の日付とタグ・シェア・「自分で試す」・作者の欄。日本語は「高貴なオーブ (上級)」を「上級の高貴なオーブ」「高貴なオーブ（上級）」でも拾い、左右の組 (左側の / 右側の抹消のお告げ) は「抹消のお告げ」で両方の説明を出す。英語は語の切れ目と複数形 (Orbs)。作り: `scripts/_blog-cur-data.mjs` → `/blog/cur-{ja,en}.json`、`scripts/_blog-cur.js` → `/blog/cur.js` (build-blog-pages.mjs)。運営の記事は頭の `<script>`、人の記事は `/blog/u-mine.js` の後ろから読み込む (web の Worker は変えない)。JS 無しでは本文のまま。いつも作る (スイッチ blogCurHover は 0.1.885 で本番に入れ、12-10 に片付けた)。 — 有効 / オーナー 12-06 夜「記事に出てくるカレンシーホバーでリンクさせたい」「①ア」(リンクは無し)「アイコンも付けてくれ分かりづらい」(札の頭と本文の両方、見た目で決めた)
- **P-27 一覧の札の絵は題から作る自動のサムネ**: 人の記事のカードの絵 (ブログの一覧 P-09 の `u-list.js`・クラフト台の右の列 P-09b の `SideReads.vue`) は、本文の最初の画像でなく、記事の題から画面で描く自動のサムネ (1200×630 の比の SVG) を出す。**型は 5 つ** (金の額縁・斜めの帯・ルーンの輪・左の柱・火の粉) × **色は 4 つ** (金・残り火・冷気・紫水晶) を記事の id から決める (同じ記事はいつも同じ絵、記事ごとにばらける)。地はサイトの暗い地、字はサイトの金に合わせた明るい字。折り返しは日本語が字ごと (行頭の句読点はぶら下げ)・英語が語ごとで、字の大きさは題の長さで段を選ぶ: ふつうの札 = 4 段・3 行まで・下にタグの札 (P-24、日英) と「ExileDesk」の小さな印、小さい札 (クラフト台の右の列の 88px) = 3 段・2 行まで・下の札と印なし。入りきらない分は「…」。題の字は全部逃がして SVG に入れる。作りは `src/views/post/post-thumb.ts` の 1 つの関数 (`thumbSvg`、import 無し) で、Vue の画面はそれを読み、`u-list.js` の分は build-blog-pages.mjs が同じファイルを JS にして `/blog/u-thumb.js` に書き出す (同じ絵)。サーバーの負荷・画像の置き場は増えず、前からある記事 (猫ごたつさんの記事など) にもその場で効く。最初の画像を札に使うのはやめる (最初の画像は本文の画面写しが多く、札の大きさでは見えない)。**書いた人は 66 通りから選べる** (12-09 の 2 回目で暗いだけの 20 通りから広げた): 見出しの 4 組 = **暗い** 20 (上の 5 型 × 4 色、地は暗く字は明るい)・**明るい** 20 (5 型 × 水色・桃・若草・山吹、淡い地に濃い字)・**白** 15 (5 型 × 白・生成り・薄灰、字は濃い墨の色)・**無地** 11 (型「無地」= 飾り・陰りの無い単色の地 × 上の 11 色)。字の色は地の明るさで自動 (明るい地は濃い字・暗い地は明るい字、縁取りも地に合わせる)。おまかせで出るのは暗い 20 通りだけ (前からの記事の絵は変わらない)。書く画面の上の帯の文字のボタン「サムネ背景設定」(英 Thumbnail background、小さな見本は出さない) で窓を開き (投稿の確かめの窓では絵の横の「背景を変える」(英 Change background) で同じ窓の中に選ぶ欄を開く)、「おまかせ」(id から決まる今の形) と 4 組の見出しの下に今の題で描いた小さな見本を並べて押して選ぶ。選んだ物は記事の列 `thumb` (`"<型>-<色>"`、おまかせは null。サーバーの受ける値の確かめ `isThumbChoice` は同じ post-thumb.ts の表を import するので、表を広げたら live の Worker を出し直す) に保存し、書いた後の直しでも選び直せる。前からある記事は null = おまかせのまま。一覧の札は今の `thumb` で描く (出した版でなく保存した時に替わる。題は出した版)。読むページの本文・OGP は今のまま (P-52。OGP の絵は ⑦ P-98)。投稿の確かめの窓 (P-06) に「一覧ではこの絵が出ます」とその記事のサムネを小さく出す。スイッチ `postThumb` (U-70、ブログの一覧は開発版の作り `--drafts` か RELEASED)。 — 有効 / オーナー 12-09「この記事だけどあまりにも可哀そうだから例のタイトル決めたらそれおしゃれにサムネに自動でしてあげようよサムネの種類はランダムでさ」(猫ごたつさんの記事の右の列の札を見て)・12-09「例えばサムネで選べるようにしてあげようかどっかでサムネの背景ボタン押して記事作る時」・12-09「サムネのUIキモすぎるけど、ここサムネ背景設定でおｋ　あと色が暗い奴しかないから結構種類追加して明るい色とか無地とかシンプル背景白系も追加しといて」

### B. 本文の形 (人の md、作り: 共通 = blog-md.ts と、記事編集長 = 書く画面の書き出し)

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

  斜体・取り消し線・コード・表・入れ子の箇条書き・見出し 1 / 4 は書く画面で切る。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」・案の 4 の物の並び (見出し・太字・リスト・引用・画像・リンク・区切り線)
- **P-21 人の md は運営の部品を通さない**: `ugc` の形では `:::` の部品 (箱・畳む・吹き出し・グラフ)・`<svg` の行・引用の頭の `[!…]`・表を部品として描かず、ただの字として逃がす。リンクの先が http / https 以外 (`javascript:` など) なら字だけにする。画像は `i/<数>` (その記事の画像) 以外を描かない (外の画像を貼らせない)。HTML の字は全部逃がす (今の `inline` の esc のまま)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」・見張り: blog-md の試し (悪い md の並び → 出た HTML にタグが無い)
- **P-22 描くのはサーバー、保存の時に 1 回**: 画面から来た md はサーバー (live) が受けた時に `ugc` で描いて `html` に置く (読む時に描かない = web の Worker の CPU を使わない)。画面のプレビューも同じ関数を画面に入れて端末で描く (同じ見た目、サーバーへの取り物を増やさない Y-73。`/post/preview` の口は作らない)。書く画面で記事を開く時は、サーバーの `md` を同じ関数で HTML にして Tiptap に入れる (md → 書く画面の写しを別に作らない)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-23 1 記事 1 言語**: 記事は書いた時に日本語 / 英語を選ぶ (既定は画面の言語、Y-80)。日英の組み・hreflang は作らない (Y-81 の例外)。英語の一覧 (`/en/blog/`、P-09) には英語の記事だけ、日本語の一覧には日本語の記事だけ。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」

### C. サーバーの口 (作り: サーバー管理人。要求と応答の形は ⑥ の取り決めが正)

- **P-30 書く口は live の Worker の `/post/*`**: 書く・読む (自分の物)・画像を足すは `WEB_API_BASE` (live) の `/post/*`。本人の確かめは本文の `nick` (名前の id) と `code` (12 字) を `authNick` (D-52) で見る。違えば 401 `{ error: "auth" }`。持ち主でない記事は 404 (有るか無いかを教えない)。口の一覧と形は ⑥-1。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-31 読むページ・画像・一覧は web の Worker の `/blog/u/*`**: `exiledesk.com/blog/u/*` だけ web の Worker を通す (Y-30 の道に足す、wrangler.jsonc の run_worker_first に `/blog/u/*`)。web の Worker は記事の D1 (`POSTS` = exiledesk-posts) から読み、書いた人の名前と称号だけ記録の D1 (`LOGS` の daily_nicks・daily_awards) から読んで、置いてある `html` / `pub_html` を紙面の型に入れて返すだけ (md は描かない)。運営の記事の slug に `u` を使わない (不変条件 P-101)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-32 画像は D1 の BLOB、縮めるのは端末**: 画像は D1 の BLOB (記事の D1 `exiledesk-posts`、P-95)。画像は書く画面が端末で縮めて送る (長い辺 1600px、WebP、1 枚 1MB 前後まで質を下げる。動く GIF は 1 枚目だけ)。サーバーは頭のバイトで種類 (WebP・PNG・JPEG) と大きさだけ見て、上限 (P-41) を超えたら断る。CPU 10ms のため、サーバーで縮め直さない。画像の番号 `n` は記事ごとに 1 から増やし、使い回さない (差し替え = 新しい番号)。配る時は `Cache-Control: public, max-age=31536000, immutable`。 — 有効 / 案の 2「画像は D1 の BLOB (縮めて 1 枚 1MB 前後・1 記事 10 枚)。R2 は足さない」
- **P-33 人の記事の一覧のページ `/blog/u/`**: web の Worker が出した記事を新しい順に 30 本ずつ描く (`?p=2`…)。index にする (検索の入口、P-52)。日本語・英語は記事の言語で札を出し、`?lang=en` で英語だけ。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-34 出すは自動、運営は隠す・戻す・消すだけ**: 投稿の口 (`/post/submit`) で機械の確かめ (P-37) を通った記事は、運営を待たずにその場で出す = `pub_title / pub_md / pub_html ← title / md / html`・`status = published`・`re_pending = 0`・`why = NULL`・`published_at` (初回だけ)・`pub_updated`。出した記事の直しも同じで、通ったらすぐ出し直す (`re_pending` の直し待ちは作らない)。使っていない画像 (`md` に無い番号) はこの時に消す。`blog_post_log` には `submit` (通った) と `publish` の 2 行。落ちた物 (P-37 の訳) は今までどおり断る (出した記事の直しが落ちた時は出した版のまま)。隠した・消した記事は投稿できない (`state` 409)。運営は後から隠す・戻す・消す (P-35b) だけ: 台本 `scripts/blog-post-review.mjs <id> hide|unhide ["訳"]` か管理画面 (Y-113)。台本の `publish` は前の形 (見る待ち `pending`・直し待ち) の行を出す時と、隠した記事をそのまま出し直す時に残す。戻す (`unhide`) は出した版のある記事を公開 (`published`) に、出した版の無い記事を書きかけ (`draft`、本人が投稿し直せば P-37 を通ってその場で出る) に戻す。見る待ちには戻さない (オーナー 12-10 D の答え (おすすめ))。 — 有効 / オーナー 12-06「あと許可いらない。消すとかの時に管理画面で扱うから投稿の許可切っていいよ　自由にやらせよ」(ブラック 264 経由)。前の形 (運営の「出す」を待つ、12-05「一旦おすすめで作ってからだね」) はここで終わり
- **P-35 消すは本人がいつでも**: 本人が消すと本文・出した版・画像をすぐ消し、行は `status = deleted` の札だけ残す (題 `title` は行に残る。読むページは 410、サイトマップから外れる)。運営が消す時は隠す (P-34) で、本文は残す (問い合わせに答えるため)。消す・隠すの後も web の端のキャッシュ (⑥-2 の 5 分) に前のページ・一覧・サイトマップが最大 5 分残る (live の Worker から exiledesk.com のキャッシュは消せない)。急ぐ時だけ Cloudflare のダッシュボードで手で消す (オーナー 12-05「おススメで」)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」
- **P-35b 運営も消せる (管理画面)**: 運営は管理画面 (Y-113) から記事を消せる。消す前に本文・出した版・画像の中身を手元 (`data-cache/admin/`、git の外) に控え (問い合わせに答えるため。P-35 の「運営は隠す」の訳をこの控えで満たす)、確かめの窓を通してから、本人が消した時と同じに本文・出した版・画像を消し `status = deleted` を残す。本人の画面の訳には「運営が消しました」(自分の記事の一覧 P-07 に札「消した」と訳を残す。書く・消すのボタンは出さない。行の `why` = `["deleted:運営が消しました"]`、本人の消しは `why = NULL` で一覧に出さない)。隠す (P-34) は今までどおり使える。 — 有効 / オーナー 12-06「記事も管理したいな権限で消したりしたいし」(ブラック 264 経由) / 管理画面のサーバーを手元の D1 で回して見る
- **P-36 Discord に流す**: 投稿 (機械の確かめの後、通った = 出した・落ちたの両方。出した記事の直しも) の時に Discord に 1 通 =「📝 人の記事」・題・書いた人の名前・言語・字数・画像の数・外へのリンクの数・確かめの結果 (通った =「出した」(P-34)・落ちた訳)・読むページの URL・記事の id・初めての投稿か直しか。IP は送らない。行き先は新しい秘密 `POST_WEBHOOK`、無ければ `DISCORD_WEBHOOK` (D-20b と同じ形)。流せなくても投稿は済んでいる。 — 有効 / 案の 3「Discord に流す」

### D. 機械の確かめ (投稿の時、live で 1 回)

- **P-37 投稿の時に見る物**: 投稿の口 (`/post/submit`) が保存済みの題と本文を見て、1 つでも外れたら `no` と訳の列を返す (画面は訳を日英で出し、直して投稿し直せる)。
  | 訳のコード | 見る物 |
  |---|---|
  | `tag` | タグが 3 つ (P-24) のどれか |
  | `title` | 題が 1 字以上・幅で全角 40 字 (半角 80) まで (幅の数え方は D-51a と同じ関数)・改行が無い |
  | `too-short` | 本文 (md から記号を除いた字) が 200 字以上 |
  | `too-long` | 本文の md が 20,000 字まで |
  | `bad-word` | 題と本文に悪口の表 (`nick.ts` の表、D-20・D-51 と同じ物) の言葉が無い |
  | `links` | 外へのリンクが 5 本まで、http / https だけ |
  | `images` | 画像が 10 枚まで、全部この記事の画像 (`i/<n>` が表にある) |
  | `markup` | P-21 で逃がした部品の書き方 (`:::`・`<svg`・引用の頭の `[!英字]`) が残っていない (書く画面から来れば出ない。直に口を叩いた物を落とす)。保存の時に描いた `html` が空・P-102 の物が入っている時も `markup` |
  通った物はその場で出す (P-34)、落ちた物は落ちた。どちらも Discord に流す (P-36)。 — 有効 / 案の 3「機械の確かめ (NG ワード・URL の数・長さ)」 (数は仮のまま作る、⑦ P-94)

### E. 数の制限 (E2 の受け口の表に足す案、表の名前は live の LIMITS)

- **P-40 書く口の数**: `/post/*` の書ける口は 1 IP 1 分 60 回 (新しい Rate Limiting の `POST_RL`、DAILY_RL と同じ形)。新しい記事を作るのは 1 IP 1 時間 5 本・1 人 書きかけ (`draft`)・落ちた (`no`)・前の形の見る待ち (`pending`) を合わせて 20 本まで (出した・隠した・消した物は数えない。数えは `api.ts` の `status IN ('draft', 'pending', 'no')`、オーナー 12-10 D の答え (おすすめ))。保存は同じ記事に 10 秒に 1 回 (前の `updated` から 10 秒たっていなければ 429 + retryAfter)。投稿 (`/post/submit`) は 1 人 前の投稿から 60 秒たって (続けて押した時だけ止める。12-06 までの 1 人 1 日 3 回はやめた)。本文の要求は 64KB まで (保存は題 400 字・md 40,000 字を超えたら `too-big` 413)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」・12-06「記事の連続投稿ができないから切ってほしいな　スパムっ対策だと思うけど投稿後1分とかでいいと思う制限」
- **P-41 画像の数**: 1 枚 1,200,000 バイトまで (要望の画像 Y-43 と同じ上限)・1 記事 10 枚・1 人 24 時間 30 枚 (消した画像も数える)。人の記事の画像の合計が 300 MB を超えたら新しい画像を断り (507 `{ error: "full" }`)、異常の控えに残す (Y-44)。置き場は記事の D1 `exiledesk-posts` (P-95)。 — 有効 / 案の 2 (1MB 前後・10 枚)・オーナー 12-05「一旦おすすめで作ってからだね」・12-05「ええな」(別の D1 で 300 MB)
- **P-42 断る時の形**: 数で断る時は Y-43b と同じ 429 + `{ error, retryAfter }` + ヘッダー `retry-after`。待っても解けない上限 (1 人 20 本 `postOpenMax`・1 記事 10 枚 `postImagesPerPost`) は retryAfter とヘッダー無しの 429。画面は保存のボタンに残りの秒を出し、投稿の断りは窓の文に出す。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」

### F. 広告・SEO

- **P-50 人の記事のページに広告を出さない**: `/blog/u/*` と書く画面に AdSense のコードも枠も置かない (Y-26 の「ブログの記事」に入れない)。出す / 出さないは AdSense の審査の後に決め直す。 — 有効 / 案の 5
- **P-51 出すまでは検索に載せない**: 見る待ちの読むページと、落ちた / 隠した / 書きかけの 404 は (直し待ちは出した版を見せるので index のまま) `<meta name="robots" content="noindex, nofollow">` とヘッダー `X-Robots-Tag: noindex`。一覧 (P-09・P-33)・サイトマップに出ない。 — 有効 / 案の 3
- **P-52 出した記事は index、リンクは ugc**: 出した記事は index, follow・canonical は `https://exiledesk.com/blog/u/<id>/`・本文の外へのリンクは全部 `rel="ugc nofollow noopener"`。サイトマップは web の Worker が描く `/blog/u/sitemap.xml` (出した記事だけ、`lastmod` = `pub_updated`) を robots.txt の `Sitemap:` 行で知らせる。OGP は題・本文の頭 120 字・最初の画像 (無ければサイトの既定の絵)。構造化データは Article (author = 名前)。 — 有効 / オーナー 12-05「一旦おすすめで作ってからだね」

### G. 投稿の決まり (作り: 記事編集長)

- **P-60 投稿の決まりのページ**: 書く画面と確かめの窓からリンクする静的な固定ページ (`/blog/u/` の下は Worker の道なので `/blog/post-rules/`・`/en/blog/post-rules/` に置き、記事の一覧には出さない) = 書いてよい物 (PoE2 のクラフト・ビルド・遊びの記事)、書かない物 (悪口・他人の物の写し・宣伝だけ・RMT・個人の情報・アカウントの売り買い)、機械の確かめ (P-37) を通ればその場で公開され一覧に載る事 (運営は読む前に載せる = P-34、直しも通ればすぐ入れ替わる)、運営が後から隠す・消す事がある事 (P-35b)、消すのは本人がいつでもできる事、画像は自分で撮った物か使ってよい物、記事の権利は書いた人・サイトは表示と紹介に使える・内容は書いた人の責任、名前はデイリーと同じ。文の元は `src/data/blog/post-rules.<ja|en>.md` (記事編集長、頭に `page: post-rules`・`ready` を付けない = 記事としては作らず一覧・記事のサイトマップに出ない)。ページに描くのは build-blog-pages.mjs (共通、FAQ と同じ形の固定ページ・広告のコードなし = P-50)。 — 有効 / オーナー 12-05「ア」(案の文のまま、権利と責任の節を見て)・12-10 D の答え「自由でおk」(載るまでの節をその場で公開の形に)

### H. いいね・コメント・シェア (人の記事だけ。オーナー 12-06 夜「記事にたいしていいねきのうとコメント機能、シェア機能もかな基本的な奴実装したいね」「基本おすすめで コメントだけはいつものニックネーム設定必須で」、案 progress/blog-react-plan.md の 5 つとも ア)

- **P-70 付けるのは人の記事の読むページ `/blog/u/<id>/` だけ**: 出した記事 (published・直し待ちの公開版) に、いいね・コメント・シェアを付ける。運営の記事 (`/blog/<slug>/`) には付けない (一覧は人の記事だけ = P-09、AdSense の審査中の紙に人の書き込みを載せない)。運営の記事の今のシェアの帯はそのまま。広告は置かないまま (P-50)。前の決まり「コメント欄は AdSense の再申請の後」(記事部 README 決まり 9) と ① の範囲の外はこの節で言い直した (オーナー 12-06 夜「書き直しおk」)。 — 有効 / オーナー 12-06 夜「記事にたいしていいねきのうとコメント機能、シェア機能もかな基本的な奴実装したいね」「基本おすすめで コメントだけはいつものニックネーム設定必須で」
- **P-71 いいねは名前なしで誰でも、1 端末 1 回**: 読むページの本文の下に「いいね」と数。押すと 1 足し、もう一度押すと取り消す。1 回は端末の印 (`exiledesk.web.uid`、無ければ作る) で数え、サーバーは (記事・印) を 1 行にする。同じ IP からの数の止め (P-76)。数は記事の行の `likes` を読むページが描く時に出す (JS 無しでも数は見える、押すのは JS)。自分の記事にも押せる。押した記事の端末の控え `exiledesk.blog.liked` は新しい 500 本まで。 — 有効 / 案 ② ア
- **P-72 コメントはデイリーの名前が必須**: 書くにはこの端末のデイリーの名前とコード (D-51・D-52) が要る。無ければ名前の窓を出し、決めたらそのまま書く。読むページは静的 (web の Worker が描く) で Vue の `DailyNick` を載せられないので、窓は読むページの JS (`scripts/_blog-ugc-react.js`) で作り、題・1 行目・欄・ボタン・断りの字と幅は `DailyNick` と同じ (2 行目だけ「デイリーと記事のコメントで同じ名前を使う。」、DailyNick の 2 行目の dailyNickKeep の文は写さない)・口も同じ `/daily/nick`・決めた名前は同じ控え (`exiledesk.daily.v4` の nick) に置く (書く画面の P-03 は `PostNick.vue`。デザイン部長 12-06 夜)。名前の横に称号の札 (D-54、P-08 と同じ見た目)。名前なしでは書けない (読むのは誰でも)。 — 有効 / オーナー「コメントだけはいつものニックネーム設定必須で」
- **P-73 コメントは機械の確かめを通ればすぐ出す**: 本文は 1〜400 字・改行は 5 つまで・URL は 1 つまで (リンクは `rel="ugc nofollow noopener"`、http / https だけ。`www.` で始まる字も URL に数え、http / https で始まらないので `url` で断る)・HTML は全部逃がす。悪口の表 (D-51・D-20 と同じ表 = live の `daily/nick.ts` の `hasBadWord`、確かめは `post/react.ts` の `checkComment`) に当たる物と、同じ名前の同じ本文の 10 分以内の繰り返しは断り、訳を窓に赤字で出す (出さない)。通ればその場で出す (P-34 と同じ形、運営は後から隠す・消す = P-75)。並びは古い順。 — 有効 / 案 ④ ア
- **P-74 返信は 1 段だけ**: コメントに「返信」を付け、返信は親の下に字下げして並べる。返信への返信は付けない (返信の返信ボタンは親への返信になる)。親を消した時は「消されたコメント」の札だけ残し、返信はそのまま見せる (見えている返信の無い消した親は札も出さない。隠した親の返信は出さない)。 — 有効 / 案 ④ ア
- **P-75 消すは本人と運営、隠すは運営**: 本人は自分のコメントをいつでも消せる (読むページの自分のコメントに「消す」、3 秒の内に 2 回押し。本人の確かめは P-30 と同じ nick・code)。運営は管理画面の記事のタブ (Y-113 に 1 つ足す) から、新しい順のコメントの一覧で隠す・戻す・消す。記事を消した (P-35・P-35b) 時は、その記事のいいね・コメントと閲覧数 (P-79 の `blog_post_views`・`views`) も消す。 — 有効 / 案 ④ ア・記事部 README 決まり 9「先に管理」
- **P-76 数の止め**: いいね = 1 IP 1 分 30 回・1 端末 1 日 200 回 (その日に押して、今も付いている数で数える。取り消した分は数えない)。コメント = 1 名前 1 分 1 回・1 日 50 回、1 IP 1 時間 20 回、1 記事 500 件まで。読む口は開いた時の 1 回だけ (Y-100・P-104、操作で取り物を増やさない)。数は E2 の受け口の表に足す (P-91 と同じ扱い)。 — 有効 / 案
- **P-77 シェアは運営の記事と同じ帯**: 読むページの頭 (題と札の下) と本文の下 (いいねの横) に、X・Reddit・リンクのコピー・Discord 用のコピーの帯。字と形は build-blog-pages.mjs の shareBar と同じ (web の Worker が同じ HTML を描く。JS が無い時はコピーのボタンを出さず、X・Reddit はただのリンク)。押した数は /blog/blog.js と同じ `blog_share` (slug は `u:<id>`) で記録。 — 有効 / 案 ⑤ ア
- **P-78 出すまではスイッチの下**: 画面 (いいね・コメント欄・シェアの帯) はスイッチ `postReact` (U-70、本番に入れた後 12-10 に片付けて今は無い)、web の Worker は env `POST_REACT` = "1" の時だけ描き、live の口も同じ値の時だけ受ける (P-31 の `BLOG_POST` と同じ形)。管理 (P-75) がそろうまで開けない (そろって 12-07 に本番で開けた = postReact 0.1.885・live と web の wrangler.jsonc の vars `POST_REACT`)。 — 有効 / 記事部 README 決まり 9「付けるなら先に管理」
- **P-79 閲覧数は人の記事だけ、1 端末 1 日 1 回**: 人の記事の読むページを開いた記録 (screen `blog:u:<id>:<言語>`、運営の記事の `blog:<slug>:<言語>` と同じ送り方 = 端末が 1 時間に 1 回まとめて送る。溜めたまま閉じた分は次にサイトを開いた時に届く) を、live の 1 時間おきの cron (毎時 0 分、UTC 0 時は無い) の `countViews` (`server/live/src/post/views.ts`) が、記録の D1 から受けた日 (日本時間) ごとに 1 端末 1 回で数え、記事の D1 の `blog_post_views` (記事・日・n、`migrations-posts/0004_views.sql`) と合計の `blog_posts.views` に置く (書くのは数が変わった記事だけ。日本時間 3 時までは前の日も数え直す)。数はふつう最大 2 時間ほど遅れる。出した人の記事の読むページの題の下の札の行に「閲覧 N」(英 Views N) を出す (web の Worker が描く時に `views` を読むだけ、読む口は増やさない = Y-73)。記録しない端末 (exiledesk.noLog)・開発版・ロボットは数えない。スイッチは P-78 と同じ `POST_REACT` = "1" の時だけ。運営の記事には出さない (P-70 と同じ線。運営の記事の閲覧は今の記録 screen `blog:<slug>:<言語>` を管理画面で読む)。 — 有効 / オーナー 12-06 夜「あと記事には閲覧数カウントもくれ」「ア」(サーバー管理人の案)
- **P-79b 自分の記事にコメントが付いたらサイトの中で知らせる (強制ポップ、題「お知らせ」)**: 書いた人 (この端末のデイリーの名前 D-52) に、要望の返事 (U-36)・全体アナウンス (U-37c) と同じ飛び出す窓で「お知らせ」を出す = 「あなたの記事にコメントが n 件付きました。」(英 “Your posts got n new comments.” / 1 件は “Your post got a new comment.”) と記事ごとの題と件数 (新しい順に 5 本まで)。数えるのは最後に見た後に自分の出した記事へ付いた自分以外の見えているコメント (隠した・消した・自分の返信は数えない)。新しいコメントが無ければ出さない。**届く時**: サイトを開いている間に付いた物は、今の合図の読み (押した時・前から 1 分以上 = `web/force-update.ts` の readSignal、U-35・U-36) と同じ拍で `POST /post/notice` を聞き、あればその押しで飛び出す (強制更新が先・同時に 2 つは出さない、`addPressAsker`)。開いていない時は次に開いた時 (開いた時に 1 回聞く)。聞くのは名前のある端末で、出した記事がある名前だけ 1 分の拍 (書き手は少ない)。出した記事の無い名前・名前が通らない・口が閉じている時は 24 時間に 1 回。裏のタブ・押していない間は聞かない (Y-100・P-104)。新しい合図のファイルは足さない (reply.txt は管理画面の台本が置き直す静的なファイルで、人のコメントでは書けないため)。**押すと**その記事の読むページのコメント (`/blog/u/<id>/#comments`) へ、閉じる・×・Esc でも見た事にする (`POST /post/notice-seen` = 最後に見た時刻を見せた一番新しいコメントの時刻へ。後から付いた物は次に出る)。サーバーの読みは名前ごとの見た時刻 1 行 (`blog_post_seen`、migrations-posts/0005) と、自分の出した記事のうちコメントの数が 1 以上の物のコメントを (post_id, at) の索引で見た時刻より後だけ数える (`server/live/src/post/notice.ts`)。行の無い名前は見た時刻 0 = 今までのコメントを 1 回だけ知らせる。Discord・メールの知らせは作らない (ログインを作らない)。口は POST_REACT=1 の時だけ (P-78)、画面はスイッチ `postNotify` (`web/post-notice.ts`・`PostNoticeAsk.vue`・`force-update.ts` の onSignalRead)。 — 有効 (0.1.893、オーナー 12-09「出して」) / 要望 d4676ce8 猫ごたつさん 12-09「何かコメントが付いた際に、筆者に通知が届くような設定はできないでしょうか」・オーナー 12-09「ならサイト内でいいか　大変そうだ」「通知はポップアップでお知らせのタイトルで表示させようか強制で届いた瞬間にお知らせできるように」(ブラック 266 経由)

## ④ 表示の決まり

- 状態の札の言葉 (日 / 英): 書きかけ Draft・運営の確認待ち In review・落ちた Not accepted・公開中 Published・直しの確認待ち Edit in review・非公開 Hidden。札の色はデザイン部長 (U-40 台の色の決まりの中で)。
- 落ちた訳の言葉 (P-37 のコード → 画面の文) は i18n に日英で置き、Discord の文も同じコードから作る。
- 字数は書く画面の下に「本文 n 字 / 20,000」を出し、200 字に届くまで「投稿」の横に「あと n 字」。

## ⑤ 不変条件 (どんな時も成り立つ事)

- **P-100** 見る待ち・落ちた・隠した・消した・書きかけの記事は、`/blog/u/` の一覧・`/blog/u/sitemap.xml`・`/post/list.json` に出ない。見る待ちの読むページは必ず noindex。
- **P-101** 運営の記事の slug に `u` を使わない (`/blog/u/*` は web の Worker の道。`src/data/blog/u.*.md` を置かない。build-blog-pages.mjs が見つけたら止める)。
- **P-102** 人の記事の HTML (`html`・`pub_html`) に `<script`・`<svg`・`<iframe`・`<object`・`<embed`・`on…=` の属性・`javascript:` が入らない (`model.ts` の `unsafeHtml`) (`ugc` で描いた物だけを置く)。
- **P-103** `/blog/u/*` の応答に adsbygoogle の字が無い (P-50)。
- **P-104** 画面の操作 (打つ・回す) の間に呼ぶ人の記事の口はコメントの知らせ (P-79b) の `POST /post/notice` 1 つだけ: 合図の読み (`force-update.ts` の readSignal = 押した時、前から 1 分以上) の拍に乗り、デイリーの名前 (D-52) のある端末が 1 分ごと (55 秒より短くは聞かない、`post-notice.ts` の GAP_MS) に聞く。出した記事の無い名前・名前が通らない・口が閉じている時は 24 時間あける。裏のタブは聞かない。開いた時にも 1 回。ほかの口は操作では呼ばない (書く画面の保存は「押した時」と 60 秒おきだけ、P-05)。Y-100 の例外の行は system.md 側 (サーバー管理人)。 — オーナー 12-10 D の答え (おすすめ、紙を今の作りに)
- **P-105** 本人でない名前で記事を書く・直す・消すことはできない (コードの確かめ P-30)。

## ⑥ 口の取り決め (サーバー管理人とデザイン部長が同時に作るための形)

### ⑥-1 live の Worker `/post/*` (POST は JSON、CORS はデイリーの口と同じ)

共通: 要求に `nick` (名前の id)・`code` (12 字) を入れる。失敗は `{ error: "<コード>", retryAfter? }` と下の状態の番号。`error` のコード: `auth` 401・`not-found` 404・`bad` 400 (形が違う)・`limit` 429・`too-big` 413・`full` 507・`state` 409 (その状態ではできない、例: 消した記事を保存)・`why` 422 (コメントを中身で断った、P-73)。口が閉じている (`BLOG_POST`・H の道は `POST_REACT` が "1" でない) 時・無い道は 404 `{ error: "無い道" }`、D1 の置き場が無い時は 500。

記事の形 `Post` (自分の物を返す時):
```ts
type PostStatus = "draft" | "pending" | "no" | "published" | "hidden" | "deleted";
interface Post {
  id: string;            // 10 字
  lang: "ja" | "en";
  tag: "beginner" | "advanced" | "farming" | null;  // P-24 (12-06 より前の記事は null → blog-post-tag-fill.mjs で beginner)
  thumb: string | null;  // P-27 サムネの型と色 "<frame|band|ring|pillar|embers|plain>-<gold|ember|frost|amethyst|sky|sakura|leaf|yamabuki|white|kinari|mist>" (66 通り、表は post-thumb.ts の THUMB_CHOICES)、null = おまかせ (id から決まる)
  title: string;
  md: string;            // 最新 (書きかけを含む)
  status: PostStatus;
  rePending: boolean;    // 前の形の直し待ち (P-34 の後は作らない。新しい物は false)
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
| `POST /post/mine` | — | `{ posts: PostSummary[] }` (新しい順に 200 本まで。本人が消した物は出さない。運営が消した物は札「消した」と訳「運営が消しました」を付けて出す = P-35b) | P-40 の 1 分 60 回 |
| `POST /post/get` | `id` | `{ post: Post }` | 同上 |
| `POST /post/save` | `id?` (無ければ新規)・`lang`・`tag?` (P-24、3 つの外は無視)・`thumb?` (P-27、66 通りの名前は置く・"" はおまかせに戻す・無い / ほかの値は前のまま)・`title`・`md` | `{ post: PostSummary }`。新規は 1 IP 1 時間 5 本・1 人 20 本。出した記事を直した時は `status` は published のまま (出した版は変わらない) | 10 秒に 1 回・本文 64KB |
| `POST /post/submit` | `id` | `{ status: "no" \| "published", rePending: false, why: string[] }`。保存済みの中身を P-37 で見る。通ればその場で出す (P-34)。出した記事の直しが落ちた時は `status: "published"` (出した版のまま) と訳。隠した・消した記事は `state` | 1 人 前の投稿から 60 秒 |
| `POST /post/image` | multipart: `nick`・`code`・`id`・`file` (WebP / PNG / JPEG)・`w`・`h` | `{ n, src: "i/<n>", w, h, bytes }` | P-41 |
| `POST /post/image-delete` | `id`・`n` | `{ ok: true }` (出した版が使っている番号は消さず `state`) | 1 分 60 回 |
| `POST /post/delete` | `id` | `{ ok: true }` (P-35) | 同上 |
| `POST /post/like` | (nick・code 無し) `id`・`uid`・`on` (true / false) | `{ likes: number, on: boolean }` (P-71) | P-76 |
| `GET /post/comments?id=` | (誰でも) | `{ comments: { id, parent, author, title_pick, body, at, state: "ok" \| "gone" }[] }` (古い順に 600 行まで、隠した物は出さない、消した親は gone、端のキャッシュ 1 分) | 開いた時 1 回 |
| `POST /post/comment` | `id`・`parent?`・`body` | `{ comment }` か `{ error: "why", why: string[] }` (P-73 の訳のコード: bad_word・url・long・repeat・rate。状態の番号は 422、`rate` (数の止め) だけ 429 + retryAfter = P-42) | P-76 |
| `POST /post/comment-delete` | `cid` | `{ ok: true }` (本人だけ、P-75) | 1 分 60 回 |
| `POST /post/notice` | — | `{ has, n, posts: { id, title, n, last }[], seen }` (has = 出した記事があるか・n = 最後に見た後の自分以外のコメントの数・posts は新しい順に 5 本、P-79b) | 開いた時 1 回と押した時の合図の読みの拍 (1 分、出した記事がある名前だけ。無い名前は 24 時間) |
| `POST /post/notice-seen` | `at` (見せた一番新しいコメントの時刻) | `{ ok: true }` (最後に見た時刻を at へ。今より先・前より前には動かさない) | 押した時 |
| `GET /post/list.json?lang=ja\|en&n=10` | (誰でも、nick・code 無し) | `{ posts: { id, lang, tag, thumb, title, author, title_pick, publishedAt, pubUpdated, excerpt, cover }[] }` (出した物だけ、`n` は 30 まで、端のキャッシュ 5 分。一覧の P-09 と右の列の P-09b が読む) | 端のキャッシュ |

### ⑥-2 web の Worker `/blog/u/*` (GET、HTML・画像)

| 道 | 返す物 |
|---|---|
| `/blog/u/` (`?p=`・`?lang=`) | 人の記事の一覧のページ (P-33)。index |
| `/blog/u/<id>/` | 読むページ (P-08)。出した = `pub_html` で index・見る待ち = `html` で noindex・直し待ち = `pub_html`・書きかけ / 落ちた / 隠した = 404 (noindex)・消した = 410。端のキャッシュ 5 分 (出した物だけ) |
| `/blog/u/<id>/i/<n>` | 画像 (P-32)。消した記事・隠した記事・無い番号は 404 |
| `/blog/u/sitemap.xml` | 出した記事のサイトマップ (P-52) |

紙面の型: 運営の記事と同じ CSS を build-blog-pages.mjs が `/blog/u.css` にも書き出し (中身は記事の `CSS` と同じ。後ろに `scripts/_blog-ugc-react.css` を足す)、web の Worker はそれを `<link>` で読む。紙面の頭と終わり (P-08) の字は web の Worker が持つ (日英)。`/blog/u` と末尾の `/` の無い記事の道は 301 で `/` 付きへ、GET・HEAD の外は 405。

### ⑥-3 D1 の表 (記事の D1 `exiledesk-posts`、`server/live/migrations-posts/0001〜0006`)

名前の表 (daily_nicks) は記録の D1 にあるので JOIN しない。blog_post_log の act に image (画像を足した、why = 番号) を足した。

```sql
CREATE TABLE blog_posts (
  id TEXT PRIMARY KEY,            -- 10 字の乱数 (URL)
  nick_id TEXT NOT NULL,          -- daily_nicks.id (D-52、名前でなく id で持つ)
  lang TEXT NOT NULL DEFAULT 'ja',
  tag TEXT,                       -- beginner|advanced|farming (P-24、migrations-posts/0002_tag.sql で足した)
  thumb TEXT,                     -- サムネの型と色 (P-27、migrations-posts/0006_thumb.sql で足す)。NULL = おまかせ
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
-- 出来事の控え: 前の投稿から 60 秒 (P-40、submit・no の at) と画像の 1 人 24 時間 (P-41、image) を数える・出す / 隠すの跡を残す。消さない (小さい)
CREATE TABLE blog_post_log (
  post_id TEXT NOT NULL, nick_id TEXT NOT NULL,
  act TEXT NOT NULL,              -- create|submit|no|publish|hide|unhide|delete|tag (tag = blog-post-tag-fill.mjs が付けた、P-24)
  why TEXT, at INTEGER NOT NULL
);
CREATE INDEX blog_post_log_nick ON blog_post_log (nick_id, act, at);
CREATE INDEX blog_post_log_post ON blog_post_log (post_id, act);
-- いいね・コメント (P-70〜76、migrations-posts/0003_react.sql)。blog_posts に likes INTEGER NOT NULL DEFAULT 0・comments INTEGER NOT NULL DEFAULT 0 を足す
CREATE TABLE blog_post_likes (
  post_id TEXT NOT NULL, uid TEXT NOT NULL, ip_hash TEXT NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (post_id, uid)
);
CREATE INDEX blog_post_likes_uid ON blog_post_likes (uid, at);
CREATE INDEX blog_post_likes_ip ON blog_post_likes (ip_hash, at);
CREATE TABLE blog_post_comments (
  id TEXT PRIMARY KEY, post_id TEXT NOT NULL, parent TEXT,   -- parent は 1 段だけ (P-74)
  nick_id TEXT NOT NULL, body TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'ok', -- ok|hidden|deleted (P-75)
  ip_hash TEXT NOT NULL, at INTEGER NOT NULL
);
CREATE INDEX blog_post_comments_post ON blog_post_comments (post_id, at);
CREATE INDEX blog_post_comments_nick ON blog_post_comments (nick_id, at);
CREATE INDEX blog_post_comments_ip ON blog_post_comments (ip_hash, at);
CREATE INDEX blog_post_comments_at ON blog_post_comments (at);
-- 閲覧数 (P-79、migrations-posts/0004_views.sql)。blog_posts に views INTEGER NOT NULL DEFAULT 0 (n の合計) を足す
CREATE TABLE blog_post_views (
  post_id TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL,  -- day = 日本時間の受けた日 (記録の D1 の logs.day)
  PRIMARY KEY (post_id, day)
);
-- コメントの知らせ (P-79b、migrations-posts/0005_notice.sql)。名前ごとに知らせを最後に見た時刻だけ
CREATE TABLE blog_post_seen (nick_id TEXT PRIMARY KEY, at INTEGER NOT NULL);
```

### ⑥-4 作りの分け方 (同時に作れる線)

| 持ち場 | 作る物 | 待たずに作れる理由 |
|---|---|---|
| サーバー管理人 (server/live・server/web) | 記事の D1 の表 (`migrations-posts/0001_blog_posts.sql`)・`server/live/src/post/*.ts` (⑥-1 の口・P-37 の確かめ・P-36 の流し・数の制限)・`server/web` の `/blog/u/*` (⑥-2)・wrangler.jsonc (run_worker_first・POST_RL・秘密 POST_WEBHOOK は Y-75 のオーナーの OK の後)・gates.ts の表 (E2)・台本 `scripts/blog-post-review.mjs` (P-34) | ⑥-1〜⑥-3 の形だけで作れる。描く関数は blog-md.ts の `ugc` (共通の作り) が来るまで今の `blogHtml` で仮に動かす |
| 記事編集長 (src/views/post・src/services/blog、12-10 にデザイン部長から。src/web の `?page=post` の道 page.ts・post-page.ts と色の決まり U-40 はデザイン部長) | Tiptap の書く画面 (P-04、P-20 の 9 つだけ)・Tiptap の JSON → 人の md の書き出し・画像を縮める (P-32)・自分の記事の一覧 (P-07)・確かめの窓 (P-06)・名前の窓 (P-03)・状態の札と訳の字 (④) | ⑥-1 の形の偽の口 (手元の固定の応答) で作れる。手元の wrangler dev (local D1) ができたら `VITE_WEB_API` で繋ぐ |
| 共通 (ジン部長: blog-md.ts・build-blog-pages.mjs) | `blogHtml` の `{ ugc: true }` (P-20・P-21: hr・行末 `\` の br・リンクの絞りと rel・部品を通さない・`i/<n>` の画像) と試し・一覧の「投稿」ボタン (P-01)・人の記事だけの一覧 (P-09、`_blog-ugc-list.js`)・「編集」の目印 (P-25、`_blog-ugc-mine.js`)・`/blog/u.css` の書き出し (⑥-2)・P-101 の止め | P-20 の表が取り決め。サーバーと画面はこの表に合わせて書く |
| 記事編集長 | この紙・投稿の決まりのページ (P-60)・Discord の文の形 (P-36) の確かめ・出す前の読み | — |
| H (P-70〜79) の分け方 | サーバー管理人 = live の口 6 つ (like・comments・comment・comment-delete と P-79b の notice・notice-seen、`routes.ts` の REACT_PATHS)・0003〜0005 の表・数の止め・悪口の確かめ・web の Worker の読むページにいいねの数・コメントの並び・シェアの帯を描く (帯の HTML は記事編集長が出す) / 記事編集長 = いいねのボタンとコメント欄の見た目と動き (読むページの小さな JS `scripts/_blog-ugc-react.*`、名前の窓も JS で DailyNick と同じ字・口、P-72。12-10 にデザイン部長から、色の決まりは U-40) / 管理画面の持ち主 = 記事のタブのコメントの一覧と隠す・戻す・消す (Y-113) / 記事編集長 = この節・帯の字と形・投稿の決まりのページ (P-60) にコメントの決まりを足す | ⑥-1・⑥-3 の形が取り決め |

組み合わせの確かめ (全部そろった後): 手元の wrangler dev (local D1) + 1440 で、新規 → 画像 2 枚 → 保存 → 投稿 (通る = その場で出る・落ちる) → 読むページ (index) → 一覧・サイトマップ → 直して投稿 (通れば出し直し・落ちれば出した版のまま) → 台本で隠す・戻す → 消す (410)。CPU の時間は 20,000 字の md の保存と読むページで wrangler の CPU の数を見る (10ms の内か)。

### ⑥-5 無料の枠の見積もり

- Worker の回数: 読む 1 回 = ページ 1 + 見える画像 (lazy) 平均 3 → web の Worker 4 回、ほかに live の Worker へ `GET /post/comments` 1 回 (H、端のキャッシュ 1 分) と名前のある端末は `/post/mine` 1 回 (P-25、5 分は端末に控える)。1 日 500 回読まれても web 2,000 回 (web の Worker 1 日 10 万の 2%)・live 最大 1,000 回。書く人は 1 人 1 日 保存 60 回程度。Y-73 の 1 割の内。
- CPU: 描くのは保存の時だけ (P-22)。20,000 字の md で数 ms の見込み (⑥-4 の確かめで測る)。画像は頭のバイトを見るだけ。web の Worker は D1 を読んで字をつなぐだけ (読むページ 1 回で最大 7 回 = 記事 1・名前と称号 2 (記録の D1)・いいねとコメントの数 1・コメントの並び 1・コメントの名前と称号 2)。
- D1 の大きさ: 記事の D1 は無料で 500 MB まで (Cloudflare の limits 2026-11-30 版、アカウント全体は 5 GB・10 個)。本文は 1 本 最大 約 120KB → 1,000 本で 120MB。画像は 1 枚 平均 300KB × 1 本 4 枚 = 1.2MB → 300 MB の上限 (P-41) で 約 250 本。記録の D1 とは別なので記録の整理 (Y-66) には数えない。
- D1 の読み書き: 一覧は端のキャッシュ 5 分、読むページも出した物は 5 分。

## ⑦ 残っている仮・未決


- **P-90** 〔口〕 文字の色・引用の色・背景の色は 2 段目 (オーナー 12-05)。今回は作らない。
- **P-91** 持ち場の外の紙の直し: README ② の表に `post.md` の行・system.md の Y-26 (人の記事は「ブログの記事」に入れない、P-50)・Y-30 (web の Worker の道に `/blog/u/*`、P-31)・Y-94 (人が書ける口に `/post/*`、P-30・P-40・P-41)・E2 の表 (P-40・P-41 の数と ⑥-1 の道)・Y-100 の例外 (書く画面の保存、P-05・P-104)・shared-ui の noAd (U-87) に `?page=post`。 — 済み (b362bae50・d72ff79ed・U-87)
- **P-98** 〔口〕 OGP (X・Discord に貼った時の絵) に P-27 の自動のサムネを使う案 (オーナーの OK 待ち、作りはサーバー管理人): X・Discord は SVG を読まないので PNG が要る。web の Worker で PNG を描くのは重い (CPU の枠・字の形の読み込み) ので、投稿の時に書く画面が同じ `thumbSvg` を端末で 1200×630 の PNG にして送り、記事の行に置く (画像の枠 P-41 とは別の 1 枚、`og:image` はそれ → 無ければ今の P-52)。前からある記事は台本で一度だけ作る。P-27 を出した後に決める。
- **P-94** 機械の確かめの数 (200 字・20,000 字・リンク 5 本・題 40 字) と数の制限 (P-40・P-41) は仮の数のまま作る (オーナー 12-05「一旦おすすめで作ってからだね」)。使ってみて直す。
- **P-95** 済み (12-05 オーナー「ええな」= 案ア): 無料は 1 つの D1 が 500 MB なので、人の記事は別の D1 `exiledesk-posts` に置き、画像の合計は 300 MB まで (P-41)。記録の D1 の整理 (Y-66) は 3 GB → 400 MB に直した (system.md)。本番の D1 は 12-05 に作った (`server/live/wrangler.jsonc`・`server/web/wrangler.jsonc` の POSTS)。

## ⑧ 数の表 (gates.ts から作る)

<!-- 人の記事の数の表 から作る (node scripts/post-num-table.mjs --write)。手で書き換えない。正は server/live/src/gates.ts の LIMITS -->

| 数の名前 (gates.ts) | 値 | 決まり | 何の数 |
|---|---|---|---|
| `postPerMinute` | 60 回 | P-40 | 人の記事の書く口: 同じ IP から 1 分に (POST_RL) |
| `postNewPerHour` | 5 本 | P-40 | 人の記事を新しく作る: 同じ IP から 1 時間に |
| `postOpenMax` | 20 本 | P-40 | 人の記事: 1 人の書きかけ・見る待ち・通らなかった物 (no) を合わせて |
| `postSaveGapMs` | 10,000 ms | P-40 | 人の記事の保存: 同じ記事に続けて保存できる間 |
| `postSubmitGapMs` | 60,000 ms | P-40 | 人の記事の投稿: 1 人が続けて投稿できる間 |
| `postMaxBody` | 65,536 バイト | P-40 | 人の記事の書く口の要求の本文 (画像の外) |
| `postTitleWidth` | 80 幅 | P-37 | 人の記事の題 (全角 40 字 = 半角 80) |
| `postMinChars` | 200 字 | P-37 | 人の記事の本文 (記号を除いた字) の下限 |
| `postMaxChars` | 20,000 字 | P-37 | 人の記事の本文の md |
| `postMaxLinks` | 5 本 | P-37 | 人の記事の外へのリンク |
| `postImagesPerPost` | 10 枚 | P-41 | 人の記事の画像: 1 記事に |
| `postImagesPerDay` | 30 枚 | P-41 | 人の記事の画像: 1 人 24 時間に (消した物も数える) |
| `postImageMaxBytes` | 1,200,000 バイト | P-41 | 人の記事の画像: 1 枚 |
| `postImagesTotalBytes` | 300,000,000 バイト | P-41 | 人の記事の画像の合計 (記事の D1 exiledesk-posts の 500 MB の内。超えたら新しい画像を断る、P-95) |
| `likePerMinute` | 30 回 | P-76 | いいね: 同じ IP から 1 分に (REACT_RL。wrangler.jsonc の ratelimits とそろえる) |
| `likePerDay` | 200 件 | P-76 | いいね: 1 端末が 24 時間に押して付いている数 |
| `commentGapMs` | 60,000 ms | P-76 | コメント: 1 名前が続けて書ける間 |
| `commentPerDay` | 50 件 | P-76 | コメント: 1 名前 24 時間に (消した物も数える) |
| `commentPerHourIp` | 20 件 | P-76 | コメント: 同じ IP から 1 時間に |
| `commentPerPost` | 500 件 | P-76 | コメント: 1 記事に (消した物も数える) |
| `commentMaxChars` | 400 字 | P-73 | コメントの本文 |
| `commentMaxBreaks` | 5 個 | P-73 | コメントの改行 |
| `commentMaxUrls` | 1 個 | P-73 | コメントの URL |
| `commentRepeatMs` | 600,000 ms | P-73 | コメント: 同じ名前の同じ本文を断る間 |

<!-- ここまで 人の記事の数の表 -->
