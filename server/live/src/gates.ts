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
  // D1 の整理 (logs-prune.ts)
  logsLimitBytes: { v: 3e9, unit: "バイト", rule: "Y-66", what: "D1 の記録の整理: これを超えたら" },
  logsTargetBytes: { v: 2.7e9, unit: "バイト", rule: "Y-66", what: "D1 の記録の整理: ここまで下げる" },
  logsPruneBatch: { v: 5000, unit: "行", rule: "Y-66", what: "D1 の記録の整理: 1 回に消す" },
  // 外への問い合わせ (discord.ts)
  discordMaxCalls: { v: 45, unit: "回", rule: "Y-46", what: "Discord を読む Bot: 1 回の起動で叩く" },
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
  "/live.json": { method: "GET", access: "open", write: false, owner: "分析", limit: "—", what: "配信の状態" },
  "/health": { method: "GET", access: "open", write: false, owner: "分析", limit: "—", what: "動いているか" },
  "/api/poe2scout/*": { method: "GET", access: "open", write: false, owner: "分析", limit: "端のキャッシュ 10 分 (Y-42)", what: "相場の中継" },
  "/feedback/replies": { method: "GET", access: "open", write: false, owner: "分析", limit: "—", what: "自分の要望の返事を聞く" },
  "/log": { method: "POST", access: "open", write: true, owner: "分析", limit: ["logMaxBody"], what: "分析の記録 (窓なしの Chrome・記録しない端末は置かない、Y-64・Y-63)" },
  "/event": { method: "POST", access: "open", write: true, owner: "分析", limit: ["eventMaxPerBatch"], what: "操作の印 (同上)" },
  "/forget": { method: "POST", access: "open", write: true, owner: "分析", limit: "uid の形だけ (自分の端末の記録を消すだけ)", what: "記録しない端末 (Y-63)" },
  "/feedback": { method: "POST", access: "open", write: true, owner: "分析", limit: ["feedbackPerMinute", "feedbackPerHour", "treeStopBurst", "treeStopGapMs", "treeStopPerHour", "feedbackMaxText", "feedbackMaxContext", "imagesPerSend", "imageMaxBytes"], what: "要望・バグ (bot よけの欄あり)" },
  "/feedback/<id>/images": { method: "POST", access: "open", write: true, owner: "分析", limit: ["feedbackPerMinute", "feedbackPerHour", "imagesPerSend", "imageMaxBytes"], what: "後から画像を足す (送った端末だけ)" },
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
} as const satisfies Record<string, Route>;
