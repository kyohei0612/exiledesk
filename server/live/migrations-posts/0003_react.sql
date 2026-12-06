-- 人の記事のいいね・コメント (設計図 post.md H P-70〜76・⑥-3、12-06)。数は記事の行に持ち、読むページは 1 回読むだけ
ALTER TABLE blog_posts ADD COLUMN likes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE blog_posts ADD COLUMN comments INTEGER NOT NULL DEFAULT 0;
-- いいね: 1 記事 1 端末 1 行 (P-71)。取り消すと行を消す
CREATE TABLE blog_post_likes (
  post_id TEXT NOT NULL, uid TEXT NOT NULL, ip_hash TEXT NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (post_id, uid)
);
CREATE INDEX blog_post_likes_uid ON blog_post_likes (uid, at);
CREATE INDEX blog_post_likes_ip ON blog_post_likes (ip_hash, at);
-- コメント: parent は 1 段だけ (P-74)。消した行は札だけ残す (state = deleted・body 空、P-75)
CREATE TABLE blog_post_comments (
  id TEXT PRIMARY KEY, post_id TEXT NOT NULL, parent TEXT,
  nick_id TEXT NOT NULL, body TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'ok',
  ip_hash TEXT NOT NULL, at INTEGER NOT NULL
);
CREATE INDEX blog_post_comments_post ON blog_post_comments (post_id, at);
CREATE INDEX blog_post_comments_nick ON blog_post_comments (nick_id, at);
CREATE INDEX blog_post_comments_ip ON blog_post_comments (ip_hash, at);
CREATE INDEX blog_post_comments_at ON blog_post_comments (at);
