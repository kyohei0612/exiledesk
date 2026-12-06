-- 記事のタグ (post.md P-24、記事編集長 12-06): beginner | advanced | farming。古い記事は NULL (投稿の確かめ P-37 で "tag" として落ちるので、直す時に付ける)
ALTER TABLE blog_posts ADD COLUMN tag TEXT;
