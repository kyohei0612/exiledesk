-- 記事の OGP の絵 (post.md P-98、オーナー 12-12「たてて」): 投稿の時に書く画面が P-27 の自動のサムネ (thumbSvg) を端末で 1200×630 の PNG にして送る 1 枚。
-- 画像の枠 (blog_post_images・P-41) とは別。NULL = まだ無い (読むページの og:image は今の形 = 最初の画像かサイトの既定の絵、P-52)
ALTER TABLE blog_posts ADD COLUMN og_png BLOB;
ALTER TABLE blog_posts ADD COLUMN og_at INTEGER;
