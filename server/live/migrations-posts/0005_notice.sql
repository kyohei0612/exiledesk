-- 人の記事のコメントの知らせ (設計図 post.md P-79b、要望 d4676ce8 猫ごたつさん 12-09・オーナー 12-09「ならサイト内でいいか」)。
-- 名前ごとに「知らせを最後に見た時刻」だけを持つ。数はこの時刻より後に自分の出した記事へ付いた、自分以外の見えているコメント (post/notice.ts)。
-- 行が無い名前は 0 (= 今までのコメントを 1 回だけ知らせる)
CREATE TABLE blog_post_seen (
  nick_id TEXT PRIMARY KEY,
  at INTEGER NOT NULL
);
