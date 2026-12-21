# ヴァールの天秤 (Web) の覚える所の形 — U1T のため (12-21 案、作るのはオーナーが U1T を選んでから)

頼み: デザイン部長 (U1T = U1 の手順 + タブ「計算 / お気に入り / 履歴」、docs/org/design/notes/vaal-gem-1221/README.md の 67〜80 行)。オーナー 12-21「繰り返し使ってもらえるように UX も強化」「タブでお気に入りを表示させたらええんやない履歴とか」(ブラック 272)。
置き場は全部 `src/views/gem-corrupt/` (ジェムの持ち物)。画面 (src/web/vaal) は下の関数だけを呼び、localStorage を直に読まない。

## 共通
- 鍵の頭は `exiledesk.gem.`。ジェムは英名 (`GemInfo.en`) で引く (日英どちらの画面でも同じ鍵)。
- 版の鍵 `exiledesk.gem.web.v` = "1"。読めない JSON・形の違う物は黙って空として読み、投げない (今の ledger-book.ts と同じ)。
- 時刻は `Date.now()` のミリ秒。リーグ名も一緒に覚え、今のリーグと違う物は消さず「古い」扱い (値段は琥珀、計算は今の相場で)。
- 書く関数は 1 か所 (`vaal-memory.ts`)、読みは Vue の ref (同じタブの別の画面がすぐ替わる) + `storage` の知らせ (ほかのタブ)。

## ① お気に入り `exiledesk.gem.fav`
- 形: `string[]` (英名、足した順。上限 30、超えたら足せないと知らせる)。
- 口: `favs` (ref)・`toggleFav(en)`・`isFav(en)`。並べ替え (100 あたりの損益 / 最近) は画面の側で、下の ⑥ と ② の時刻を使う。

## ② 最近見たジェム `exiledesk.gem.recent`
- 形: `{ en: string; at: number }[]` (新しい順、同じジェムは前へ寄せる、上限 10)。
- 口: `recent` (ref)・`touchRecent(en)` (ジェムを選んだ時に呼ぶ)・`clearRecent()`。

## ③ ジェムごとの設定 `exiledesk.gem.setup`
- 形: `Record<en, { attempts: number; mode: "count" | "budget"; budget?: number; params?: Partial<CorruptParams>; route?: RouteId; at: number }>`。前提は既定 (DEFAULT_PARAMS) と違う値だけ持つ。上限 50 ジェム、超えたら at の古い物から捨てる。
- 口: `loadSetup(en)`・`saveSetup(en, s)` (選び直し・回数・前提を変えた時、間を置いて書く)・`forgetGem(en)` (③④ と ② のそのジェムを消す)。

## ④ 売値を打った時刻 (今の `exiledesk.gem.manualSale` を広げる)
- 今の形 (ジェムごとの level21・quality23・finished) に `at` (最後にどれかを打った時刻) と `league` を足す。at の無い前の物は「いつか分からない」= 古い扱い。
- 口: `saleAge(en)` → `{ at: number | null; stale: boolean }`。古いの線は `SALE_STALE_MS = 3 日` (定数 1 つ、画面はこれを読む)。

## ⑤ 残した収支 `exiledesk.gem.history`
- 形: `{ id: string; at: number; league: string; en: string; route: RouteId; attempts: number; profit: number }[]` (収支は高貴、新しい順、上限 500 で古い物から捨てる)。道の名前と日英は画面が出す (デザイン部長 12-21)。
- 口: `history` (ref)・`pushHistory(row)` (④ の「この収支を履歴に残す」)・`removeHistory(id)`・`clearHistory()`。ジェムごとのまとめ・合計は画面か `summarizeHistory(rows)` (純な関数)。

## ⑥ お気に入りの札の口 (純な関数、useGemCorrupt を開かない)
- `quickBest(gem: GemInfo, opts?: { attempts?: number }): { route: RouteId; per100: number } | null`。値段の古さは ④ の saleAge(en) 1 つで出す (札の「値段 12/17」の字と琥珀が同じ時刻から、デザイン部長 12-21)。覚えた売値 (④) と前提 (③) と今の相場ストアの素材の値で、evaluateRoutes / bestRoute を 1 回回す。売値か素材の値が欠けていれば null (札は「値段を入れる」)。置き場 `gem-corrupt/quick-best.ts`。

## 決まり (紙)
作る時に app.md の D 節に 1 行 (A-3x の枝番か新しい番号、「新規: 似た決まりは無い (探した言葉: お気に入り・履歴・覚える)」)。見た目の決まりは U-49g の側 (デザイン)。
