-- 人が書く記事 (設計図 docs/spec/post.md ⑥-3、2026-12-05 オーナー「一旦おすすめで作ってからだね」)。全部スイッチ blogPost の後ろ (live の BLOG_POST=1 の時だけ口が開く)
-- 置き場は記録の D1 (exiledesk-logs) と別の D1 exiledesk-posts (binding POSTS)。無料は 1 つの D1 が 500 MB までなので記録と分ける (P-95、オーナー 12-05「ええな」= 案ア)
-- 名前と称号 (daily_nicks・daily_awards) は記録の D1 にあるので、ここから JOIN しない (口が 2 つの D1 を別に読む)
-- 書く口は live の /post/* (server/live/src/post/)、読むページ・画像は web の /blog/u/* (server/web/blog-u.js)。出す・隠すは台本 scripts/blog-post-review.mjs (P-34)
CREATE TABLE IF NOT EXISTS blog_posts (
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
CREATE INDEX IF NOT EXISTS blog_posts_nick ON blog_posts (nick_id, updated);
CREATE INDEX IF NOT EXISTS blog_posts_pub ON blog_posts (status, published_at);
CREATE TABLE IF NOT EXISTS blog_post_images (
  post_id TEXT NOT NULL, n INTEGER NOT NULL,
  nick_id TEXT NOT NULL, mime TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL,
  bytes INTEGER NOT NULL, data BLOB NOT NULL, created INTEGER NOT NULL,
  PRIMARY KEY (post_id, n)
);
CREATE INDEX IF NOT EXISTS blog_post_images_nick ON blog_post_images (nick_id, created);
-- 出来事の控え: 投稿の間 (P-40、今は 1 人 前の投稿から 60 秒。12-06 までは 1 日 3 回) を数える・出す / 隠すの跡を残す。消さない (小さい)
-- act = create|submit|no|publish|hide|unhide|delete|image (image = 画像を足した。why に番号。番号を使い回さない (P-32) と 1 人 1 日 30 枚 (P-41) を消した画像も含めて数える)
CREATE TABLE IF NOT EXISTS blog_post_log (
  post_id TEXT NOT NULL, nick_id TEXT NOT NULL,
  act TEXT NOT NULL,
  why TEXT, at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS blog_post_log_nick ON blog_post_log (nick_id, act, at);
CREATE INDEX IF NOT EXISTS blog_post_log_post ON blog_post_log (post_id, act);
