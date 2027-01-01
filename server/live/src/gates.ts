/**
 * 受け口の表 (段 3、12-04 決まりの機械管理。オーナー 12-03「機械的に管理しようルールを全て」)。
 * live の Worker の「数の決まり」と「道ごとの鍵・書けるか」はこの 1 か所が正 (Y-43 Y-43b Y-44 Y-46 Y-60 Y-61 Y-63 Y-66 Y-93 Y-94)。
 * 紙 docs/spec/system.md の「受け口の表」の節は server/live/scripts/gates-table.mjs が作る (--check で紙・道とのずれを止める)。
 * 数を変える = 決まりを変える。先にオーナーと揉んでから (G-20)。
 */

/** 数の決まり 1 行。v = 値、unit = 紙に出す単位、rule = 紙の行、what = 紙に出す言葉 */
export interface Num { v: number; unit: string; rule: string; what: string }

export const LIMITS = {
  // 要望・バグ (feedback.ts)
  feedbackPerMinute: { v: 1, unit: "件", rule: "Y-43b", what: "要望・後から足す画像: 同じ IP から 1 分に" },
  feedbackPerHour: { v: 10, unit: "件", rule: "Y-43b", what: "要望・後から足す画像: 同じ IP から 1 時間に" },
  treeStopBurst: { v: 3, unit: "件", rule: "Y-43b", what: "シミュの「不具合を送る」: 続けて送れる数" },
  treeStopGapMs: { v: 60e3, unit: "ms", rule: "Y-43b", what: "シミュの「不具合を送る」: 続けての数を超えた後にあける間" },
  treeStopPerHour: { v: 20, unit: "件", rule: "Y-43b", what: "シミュの「不具合を送る」: 同じ IP から 1 時間に" },
  feedbackMaxText: { v: 4000, unit: "字", rule: "Y-43", what: "要望の本文" },
  feedbackMaxContact: { v: 200, unit: "字", rule: "Y-43", what: "要望の連絡先 (超えた分は切る)" },
  feedbackMaxContext: { v: 192 * 1024, unit: "字", rule: "Y-43", what: "要望の画面の状態の添付 (JSON の字数)" },
  feedbackKeepDays: { v: 90, unit: "日", rule: "Y-43", what: "要望 (KV fb:) を残す" },
  replyKeepDays: { v: 180, unit: "日", rule: "Y-43", what: "返事 (KV fbr:) を残す (置き方は R-20)" },
  imagesPerSend: { v: 3, unit: "枚", rule: "Y-43", what: "要望の画像: 1 回に (後から足すのは合わせて 3 倍まで)" },
  imageMaxBytes: { v: 1_200_000, unit: "バイト", rule: "Y-43", what: "要望の画像: 1 枚" },
  imageKeepDays: { v: 90, unit: "日", rule: "Y-43", what: "要望の画像 (D1 fb_images) を残す" },
  // 記録 (logs.ts・events.ts・forget.ts)
  logMaxBody: { v: 512 * 1024, unit: "バイト", rule: "Y-60", what: "記録 /log の 1 便の本文" },
  eventMaxPerBatch: { v: 50, unit: "件", rule: "Y-61", what: "操作の印 /event の 1 便" },
  nologMaxUids: { v: 500, unit: "台", rule: "Y-63", what: "記録しない端末: D1 nolog から読む数" },
  // 異常の控え (monitor.ts)
  alertOnceSec: { v: 6 * 3600, unit: "秒", rule: "Y-44", what: "異常の控え: 同じ物を 1 回だけ控える間" },
  alertKeepSec: { v: 2 * 86400, unit: "秒", rule: "Y-44", what: "異常の控え (KV alertlog:) を残す" },
  // 訪問の急な減り (visit-watch.ts)。線は 10-19〜12-31 の 74 日の記録で 0 回になる所 (前日比だけだと急に伸びた日の次の日に鳴った)
  visitDropFromHours: { v: 3, unit: "時間", rule: "Y-44b", what: "訪問の急な減り: 9:00 から見始めるまで" },
  visitDropRatio: { v: 0.5, unit: "倍", rule: "Y-44b", what: "訪問の急な減り: 今日ここまでが相手 (昨日・一昨日・7 日前の同じ時刻までの真ん中) のこれ未満で控える" },
  visitDropMinBase: { v: 100, unit: "訪問", rule: "Y-44b", what: "訪問の急な減り: 相手がこれ未満の時は比べない" },
  visitZeroHours: { v: 3, unit: "時間", rule: "Y-44b", what: "訪問の途切れ: 直近のこの間が 0 件で控える" },
  visitZeroMinBase: { v: 20, unit: "訪問", rule: "Y-44b", what: "訪問の途切れ: 相手の同じ間がこれ未満の時は見ない" },
  // D1 の整理 (logs-prune.ts)
  logsLimitBytes: { v: 4e8, unit: "バイト", rule: "Y-66", what: "D1 の記録の整理: これを超えたら" },
  logsTargetBytes: { v: 3.6e8, unit: "バイト", rule: "Y-66", what: "D1 の記録の整理: ここまで下げる" },
  logsPruneBatch: { v: 5000, unit: "行", rule: "Y-66", what: "D1 の記録の整理: 1 回に消す" },
  logsOverhead: { v: 1.35, unit: "倍", rule: "Y-66", what: "D1 の記録の整理: 中身に掛ける入れ物の倍 (索引・ページの余り。12-23 の実測)" },
  // 外への問い合わせ (discord.ts)
  discordMaxCalls: { v: 45, unit: "回", rule: "Y-46", what: "Discord を読む Bot: 1 回の起動で叩く" },
  discordPullGapMs: { v: 120_000, unit: "ミリ秒", rule: "Y-46", what: "Discord を今読む口 (管理画面を開いた時・取り直し): 前の読みからあける間 (だれが叩いても全体で)" },
  // 人の記事 (post/、設計図 post.md P-37・P-40・P-41。12-05 オーナー「一旦おすすめで」の仮の数)
  postPerMinute: { v: 60, unit: "回", rule: "P-40", what: "人の記事の書く口: 同じ IP から 1 分に (POST_RL)" },
  postNewPerHour: { v: 5, unit: "本", rule: "P-40", what: "人の記事を新しく作る: 同じ IP から 1 時間に" },
  postOpenMax: { v: 20, unit: "本", rule: "P-40", what: "人の記事: 1 人の書きかけ・見る待ち・通らなかった物 (no) を合わせて" },
  postSaveGapMs: { v: 10e3, unit: "ms", rule: "P-40", what: "人の記事の保存: 同じ記事に続けて保存できる間" },
  postSubmitGapMs: { v: 60e3, unit: "ms", rule: "P-40", what: "人の記事の投稿: 1 人が続けて投稿できる間" },
  postMaxBody: { v: 192 * 1024, unit: "バイト", rule: "P-40", what: "人の記事の書く口の要求の本文 (画像の外)" }, // 12-11 に 64KB から (日本語 40,000 字 ≈ 120KB + 逃がし)
  postTitleWidth: { v: 80, unit: "幅", rule: "P-37", what: "人の記事の題 (全角 40 字 = 半角 80)" },
  postMinChars: { v: 200, unit: "字", rule: "P-37", what: "人の記事の本文 (記号を除いた字) の下限" },
  postMaxChars: { v: 40_000, unit: "字", rule: "P-37", what: "人の記事の本文の md" }, // 12-11 に 20,000 から倍に
  postMaxLinks: { v: 20, unit: "本", rule: "P-37", what: "人の記事の外へのリンク (人の記事へのリンクは数えない)" }, // 12-12 にツールの紹介で足りないので 5 から
  postLinks: { v: 20, unit: "本", rule: "P-28", what: "人の記事へのリンク (exiledesk.com/blog/u/<id>/)" },
  postImagesPerPost: { v: 20, unit: "枚", rule: "P-41", what: "人の記事の画像: 1 記事に" }, // 12-11 オーナー決め ア で 10 から
  postImagesPerDay: { v: 30, unit: "枚", rule: "P-41", what: "人の記事の画像: 1 人 24 時間に (消した物も数える)" },
  postImageMaxBytes: { v: 1_200_000, unit: "バイト", rule: "P-41", what: "人の記事の画像: 1 枚" },
  postOgMaxBytes: { v: 1_900_000, unit: "バイト", rule: "P-98", what: "人の記事の OGP の絵: 1 枚 (D1 の 1 行 2 MB の内)" },
  postImagesTotalBytes: { v: 3e8, unit: "バイト", rule: "P-41", what: "人の記事の画像の合計 (記事の D1 exiledesk-posts の 500 MB の内。超えたら新しい画像を断る、P-95)" },
  // 人の記事のいいね・コメント (post/react.ts、P-71〜P-76。12-06 案のまま)
  likePerMinute: { v: 30, unit: "回", rule: "P-76", what: "いいね: 同じ IP から 1 分に (REACT_RL。wrangler.jsonc の ratelimits とそろえる)" },
  likePerDay: { v: 200, unit: "件", rule: "P-76", what: "いいね: 1 端末が 24 時間に押して付いている数" },
  commentGapMs: { v: 60e3, unit: "ms", rule: "P-76", what: "コメント: 1 名前が続けて書ける間" },
  commentPerDay: { v: 50, unit: "件", rule: "P-76", what: "コメント: 1 名前 24 時間に (消した物も数える)" },
  commentPerHourIp: { v: 20, unit: "件", rule: "P-76", what: "コメント: 同じ IP から 1 時間に" },
  commentPerPost: { v: 500, unit: "件", rule: "P-76", what: "コメント: 1 記事に (消した物も数える)" },
  commentMaxChars: { v: 400, unit: "字", rule: "P-73", what: "コメントの本文" },
  commentMaxBreaks: { v: 5, unit: "個", rule: "P-73", what: "コメントの改行" },
  commentMaxUrls: { v: 1, unit: "個", rule: "P-73", what: "コメントの URL" },
  commentRepeatMs: { v: 600e3, unit: "ms", rule: "P-73", what: "コメント: 同じ名前の同じ本文を断る間" },
} as const satisfies Record<string, Num>;

/** 道の鍵: key = ヘッダー x-exiledesk-key が要る (Y-93) / open = 誰でも / sim = 試しの Worker (SIM=1) で鍵がある時だけ、ほかは 404 */
export type Access = "key" | "open" | "sim";
/** 道 1 行。write = 誰でも書ける口 (Y-94 の数と大きさの制限の的)。limit = この口の数の決まり (LIMITS の名前、無ければ訳) */
export interface Route { method: "GET" | "POST"; access: Access; write: boolean; owner: "分析" | "デイリー"; limit: readonly (keyof typeof LIMITS)[] | string; what: string }

/**
 * live の Worker の道の一覧 (index.ts と daily/routes.ts)。鍵の口・誰でも書ける口を足す時はここに足す。
 * デイリーの誰でも書ける口 (/daily/nick ほか) の数は Y-94b (daily/routes.ts・nick.ts、デイリー部長) で、ここは鍵の口だけ持つ。
 */
export const ROUTES = {
  "/boot.json": { method: "GET", access: "open", write: false, owner: "分析", limit: "端のキャッシュ", what: "配信 + 相場 + 本日の訪問者 (Y-40)" },
  "/ranking.json": { method: "GET", access: "open", write: false, owner: "分析", limit: "端のキャッシュ (次の取り直しの 7 分後まで、Y-40)", what: "相場のランキングの表 (E-07)" },
  "/ranking-history.json": { method: "GET", access: "open", write: false, owner: "分析", limit: "端のキャッシュ (1 品ずつ、次の取り直しの 7 分後まで、E-07)", what: "1 品の値段の推移 (E-07)" },
  "/uniques.json": { method: "GET", access: "open", write: false, owner: "分析", limit: "端のキャッシュ (次の半分の取り直し = 毎時 30 分・45 分の 7 分後まで。無い時は取らず 404)", what: "ユニークの相場の表 (アプリのタブ「ユニーク」、A-19b)" },
  "/live.json": { method: "GET", access: "open", write: false, owner: "分析", limit: "—", what: "配信の状態" },
  "/health": { method: "GET", access: "open", write: false, owner: "分析", limit: "—", what: "動いているか" },
  "/feedback/replies": { method: "GET", access: "open", write: false, owner: "分析", limit: "—", what: "自分の要望の返事を聞く" },
  "/log": { method: "POST", access: "open", write: true, owner: "分析", limit: ["logMaxBody"], what: "分析の記録 (窓なしの Chrome・記録しない端末は置かない、Y-64・Y-63)" },
  "/event": { method: "POST", access: "open", write: true, owner: "分析", limit: ["eventMaxPerBatch"], what: "操作の印 (同上)" },
  "/forget": { method: "POST", access: "open", write: true, owner: "分析", limit: "uid の形だけ (自分の端末の記録を消すだけ)", what: "記録しない端末 (Y-63)" },
  "/feedback": { method: "POST", access: "open", write: true, owner: "分析", limit: ["feedbackPerMinute", "feedbackPerHour", "treeStopBurst", "treeStopGapMs", "treeStopPerHour", "feedbackMaxText", "feedbackMaxContext", "imagesPerSend", "imageMaxBytes"], what: "要望・バグ (bot よけの欄あり)" },
  "/feedback/<id>/images": { method: "POST", access: "open", write: true, owner: "分析", limit: ["feedbackPerMinute", "feedbackPerHour", "imagesPerSend", "imageMaxBytes"], what: "後から画像を足す (送った端末だけ)" },
  "/discord/pull": { method: "POST", access: "open", write: false, owner: "分析", limit: ["discordPullGapMs"], what: "Discord を今読む (管理画面を開いた時・取り直し、Y-46b)。体を読まない。全体で 2 分に 1 回" },
  "/ai-review/flush": { method: "POST", access: "open", write: false, owner: "分析", limit: "体を読まない。同じ日は 1 回だけ流す", what: "AI の評価と見解を #日報 へ (Y-45)" },
  "/feedback/reply": { method: "POST", access: "key", write: false, owner: "分析", limit: "—", what: "要望への返事を書く (R-20)" },
  "/feedback.json": { method: "GET", access: "key", write: false, owner: "分析", limit: "—", what: "要望の一覧" },
  "/feedback/<id>.json": { method: "GET", access: "key", write: false, owner: "分析", limit: "—", what: "要望 1 件" },
  "/feedback/image/<id>": { method: "GET", access: "key", write: false, owner: "分析", limit: "—", what: "要望の画像" },
  "/logs/day": { method: "GET", access: "key", write: false, owner: "分析", limit: "—", what: "1 日分の記録" },
  "/refresh": { method: "GET", access: "key", write: false, owner: "分析", limit: "—", what: "配信を今すぐ調べ直す" },
  "/errors.json": { method: "GET", access: "key", write: false, owner: "分析", limit: "—", what: "画面のエラー" },
  "/kv-usage.json": { method: "GET", access: "key", write: false, owner: "分析", limit: "—", what: "KV の使用量" },
  "/daily/fetch.json": { method: "GET", access: "key", write: false, owner: "分析", limit: "—", what: "デイリーの週の取得の結果 (Y-53)" },
  "/__sim/export": { method: "GET", access: "sim", write: false, owner: "分析", limit: "—", what: "試しの Worker の書き出し" },
  "/__sim/compare": { method: "GET", access: "sim", write: false, owner: "分析", limit: "—", what: "試しの Worker の比べ" },
  "/daily/roll.json": { method: "GET", access: "key", write: false, owner: "デイリー", limit: "—", what: "16:00 の切り替えの材料" },
  "/daily/topic": { method: "POST", access: "key", write: false, owner: "デイリー", limit: "本文 1MB", what: "お題・締めを書く" },
  "/daily.json": { method: "GET", access: "open", write: false, owner: "デイリー", limit: "端のキャッシュ", what: "今日のお題" },
  "/daily/recipe.json": { method: "GET", access: "open", write: false, owner: "デイリー", limit: "—", what: "順位のレシピ" },
  "/daily/past.json": { method: "GET", access: "open", write: false, owner: "デイリー", limit: "—", what: "過去のお題の一覧・1 日分 (D-50m、端で覚える)" },
  "/daily/box.json": { method: "GET", access: "open", write: false, owner: "デイリー", limit: "—", what: "クラフト箱の状態" },
  "/daily/topic-ping": { method: "POST", access: "open", write: false, owner: "デイリー", limit: "体を読まない。お題 1 つに 1 通だけ流す (D-85b)", what: "お題を #日報・報告 へ" },
  "/daily/nick": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 時間 5 件 + 1 分 60 回)", what: "名前" },
  "/daily/start": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 分 60 回)", what: "挑戦を始める" },
  "/daily/mine": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 分 60 回)", what: "自分の挑戦" },
  "/daily/submit": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 分 60 回・本文 2MB)", what: "提出" },
  "/daily/note": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 分 60 回)", what: "ひとこと" },
  "/daily/giveup": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 分 60 回)", what: "あきらめる" },
  "/daily/title": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 分 60 回)", what: "称号" },
  "/daily/box": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 時間 5 件 + 1 分 60 回)", what: "クラフト箱の投稿" },
  "/daily/live": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (1 IP 1 分 60 回)", what: "挑戦の間の木の控え (D-57)" },
  "/daily/view": { method: "POST", access: "open", write: true, owner: "デイリー", limit: "Y-94b (名前なしは IP の印ごとに 1 行 + 1 分 60 回)", what: "順位のレシピを開いた記録" },
  // 人の記事 (post/、設計図 post.md ⑥-1)。live の BLOG_POST=1 の時だけ開く (スイッチ blogPost)。本人の確かめは nick + code (P-30)
  "/post/mine": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postMaxBody"], what: "人の記事: 自分の記事の一覧" },
  "/post/get": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postMaxBody"], what: "人の記事: 自分の記事 1 本" },
  "/post/save": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postMaxBody", "postNewPerHour", "postOpenMax", "postSaveGapMs"], what: "人の記事: 保存 (新規・直し)" },
  "/post/submit": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postSubmitGapMs", "postTitleWidth", "postMinChars", "postMaxChars", "postMaxLinks", "postLinks", "postImagesPerPost"], what: "人の記事: 投稿 (機械の確かめ P-37 → Discord)" },
  "/post/image": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postImageMaxBytes", "postImagesPerPost", "postImagesPerDay", "postImagesTotalBytes"], what: "人の記事: 画像を足す (multipart)" },
  "/post/image-delete": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postMaxBody"], what: "人の記事: 画像を消す" },
  "/post/og": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postOgMaxBytes"], what: "人の記事: OGP の絵 (1200×630 の PNG、出した記事に 1 枚、P-98)" },
  "/post/delete": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postMaxBody"], what: "人の記事: 消す (P-35)" },
  "/post/list.json": { method: "GET", access: "open", write: false, owner: "分析", limit: "端のキャッシュ 5 分", what: "人の記事: 出した記事の新しい順 (みんなの記事 P-09)" },
  // いいね・コメント (P-70〜P-76)。BLOG_POST=1 と POST_REACT=1 の両方の時だけ開く (P-78)
  "/post/like": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "likePerMinute", "likePerDay"], what: "人の記事: いいね (名前なし、1 端末 1 回、P-71)" },
  "/post/comments": { method: "GET", access: "open", write: false, owner: "分析", limit: "端のキャッシュ 1 分", what: "人の記事: コメントの並び (P-73)" },
  "/post/comment": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "commentGapMs", "commentPerDay", "commentPerHourIp", "commentPerPost", "commentMaxChars", "commentMaxBreaks", "commentMaxUrls", "commentRepeatMs"], what: "人の記事: コメントを書く (名前が要る、P-72〜P-74)" },
  "/post/comment-delete": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postMaxBody"], what: "人の記事: 自分のコメントを消す (P-75)" },
  // コメントの知らせ (P-79b、post/notice.ts)。画面は名前があり出した記事のある人だけ、開いた時と押した時の合図の読みの拍 (1 分) で聞く (出した記事の無い名前は 24 時間に 1 回)
  "/post/notice": { method: "POST", access: "open", write: false, owner: "分析", limit: ["postPerMinute", "postMaxBody"], what: "人の記事: 自分の記事に付いたコメントの数 (P-79b)" },
  "/post/notice-seen": { method: "POST", access: "open", write: true, owner: "分析", limit: ["postPerMinute", "postMaxBody"], what: "人の記事: コメントの知らせを見た (P-79b)" },
} as const satisfies Record<string, Route>;
