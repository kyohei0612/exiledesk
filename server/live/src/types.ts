/** channels.json の 1 行 */
export interface ChannelDef {
  /** 画面で使う短い id (英数字) */
  id: string;
  name: string;
  platform: "youtube" | "twitch";
  /** UC で始まる 24 文字 */
  youtubeChannelId?: string;
  /** twitch.tv/<これ> */
  twitchLogin?: string;
  /** チャンネルページ (配信していない時のリンク先) */
  url: string;
  /** 協賛 (画面に PR と出す) */
  pr?: boolean;
  note?: string;
}

export type LiveStatus = "live" | "upcoming" | "off";

/** 配信 1 本 (ライブ中か予定) */
export interface LiveEntry {
  id: string;
  name: string;
  platform: "youtube" | "twitch";
  url: string;
  pr: boolean;
  status: "live" | "upcoming";
  title: string;
  /** サムネ (320×180 くらい)。無ければ null */
  thumb: string | null;
  /** 配信ページ */
  watchUrl: string;
  /** ISO 8601 */
  startedAt: string | null;
  scheduledAt: string | null;
  viewers: number | null;
}

/** 配っている JSON (GET /live.json) */
export interface LiveState {
  updatedAt: string;
  live: LiveEntry[];
  upcoming: LiveEntry[];
  /** 全チャンネル (配信していなくても出す。並びは channels.json のまま) */
  channels: Array<{ id: string; name: string; platform: "youtube" | "twitch"; url: string; pr: boolean; status: LiveStatus; avatar: string | null; latest?: { title: string; thumb: string; watchUrl: string; publishedAt: string | null } | null }>;
  /** 調べられなかった時の理由 (画面には出さない。wrangler tail で見る) */
  errors: string[];
}

export interface Env {
  /** Y-02 KV は LIVE 1 つだけ (増やさない。新しい物は D1 の LOGS に表を足す) */
  LIVE: KVNamespace;
  /** 操作の印の置き場 (Workers Analytics Engine。無ければ印は捨てる) */
  EVENTS?: AnalyticsEngineDataset;
  /** 分析用の記録の置き場 (D1。POST /log のまとまりを 1 行ずつ。logs.ts) */
  LOGS?: D1Database;
  /** デイリーの書ける口の IP ごとの回数の制限 (Cloudflare の Rate Limiting。wrangler.jsonc の ratelimits。無ければ制限なし = 手元・試し)。daily/routes.ts */
  DAILY_RL?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** 人の記事の書く口 (/post/*) の IP ごとの回数 (1 分 60 回、P-40。DAILY_RL と同じ形。無ければ制限なし = 手元・試し)。post/routes.ts */
  POST_RL?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** 人の記事の置き場 (別の D1 exiledesk-posts、P-95。無料は 1 つの D1 が 500 MB なので記録の LOGS と分ける)。本番の wrangler.jsonc にはまだ無い (出す時にオーナーの OK の後で作って足す)。手元は scripts/dev-post-servers.mjs が足す */
  POSTS?: D1Database;
  /** 人の記事の口を開くスイッチ (スイッチ blogPost の server 側)。"1" の時だけ /post/* が動く。本番は wrangler.jsonc の vars に "1" (12-05 開けた。手元は --var BLOG_POST:1) */
  BLOG_POST?: string;
  /** 人の記事のいいね・コメントの口を開くスイッチ (スイッチ postReact の server 側、P-78)。BLOG_POST と両方 "1" の時だけ /post/like・comments・comment・comment-delete が動く。手元は --var POST_REACT:1 */
  POST_REACT?: string;
  /** いいねの IP ごとの回数 (1 分 30 回、P-76。POST_RL と同じ形。無ければ制限なし = 手元・試し)。post/react.ts */
  REACT_RL?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** 人の記事の Discord の送り先 (秘密、P-36。オーナーの OK の後に `wrangler secret put POST_WEBHOOK`)。無ければ DISCORD_WEBHOOK */
  POST_WEBHOOK?: string;
  YOUTUBE_API_KEY?: string;
  TWITCH_CLIENT_ID?: string;
  TWITCH_CLIENT_SECRET?: string;
  REFRESH_KEY?: string;
  /** 要望・バグ・異常・日報を流す Discord のウェブフック URL (無ければ保存だけ) */
  DISCORD_WEBHOOK?: string;
  /** #日報 の送り先 (日報報告君、2026-10-12)。今は AI の評価と見解の全文だけ (ai-review.ts、10-26)。無ければ DISCORD_WEBHOOK */
  REPORT_WEBHOOK?: string;
  /** 日報の集計に使う Cloudflare の API トークン (Account Analytics: Read)。無ければ訪問数などは出ない */
  CF_ANALYTICS_TOKEN?: string;
  /** wrangler.jsonc の vars */
  CF_ACCOUNT_ID?: string;
  WEB_ANALYTICS_SITE?: string;
  /**
   * 数え始め (UTC ISO)。これより前の訪問・操作の印・分析用の記録は日報と取り出しで数えない (消さない)。
   * 2026-10-09 オーナー「俺の PC からの訪問もおかしいことになる、一旦リセットでいいからサーバーの」: Analytics Engine と Web Analytics は消せないので線を引く
   */
  STATS_SINCE?: string;
  /** 操作の印を集計する Analytics Engine の dataset 名 (無ければ exiledesk_events)。再現の確かめ (sim.ts) で別の置き場を数える時だけ */
  EVENTS_DATASET?: string;
  /** "1" の時だけ再現の確かめの入口 (/__sim/…) を開ける (wrangler.sim.jsonc。本番には無い) */
  SIM?: string;
  /** Discord を読むだけの Bot のトークン (secret。オーナーが `wrangler secret put DISCORD_BOT_TOKEN` で入れる、discord.ts) */
  DISCORD_BOT_TOKEN?: string;
  /** Bot が読むチャンネルの id (カンマで並べる、vars。秘密ではない) */
  DISCORD_CHANNELS?: string;
  /** 読む Discord のサーバー (guild) の id (vars、秘密ではない)。毎回このサーバーの文字のチャンネルを全部拾って読む (DISCORD_CHANNELS が無い時。オーナー 10-26「全部読んで」) */
  DISCORD_GUILD_ID?: string;
  /** デイリーの週の取得 (src/ninja/、Y-53) のリーグ (poe.ninja の url。無ければアプリと同じく economyLeagues[0]) */
  NINJA_LEAGUE?: string;
  /** 週の取得の 1 回の起動で取る本数 (無ければ 3、1〜10) */
  NINJA_PER_RUN?: string;
}

export type Fetch = typeof fetch;
