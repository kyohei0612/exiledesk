-- 人の記事の閲覧数 (設計図 post.md P-79、12-06 オーナー「あと記事には閲覧数カウントもくれ」)。読むたびには書かない:
-- live の 1 時間おきの cron (post/views.ts) が記録の D1 の screen "blog:u:<id>:<言語>" を受けた日ごとに 1 端末 1 回で数え、変わった記事の行だけ書く
ALTER TABLE blog_posts ADD COLUMN views INTEGER NOT NULL DEFAULT 0;
-- 日ごとの数 (day = 日本時間の受けた日 = 記録の D1 の logs.day)。views は n の合計
CREATE TABLE blog_post_views (
  post_id TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (post_id, day)
);
