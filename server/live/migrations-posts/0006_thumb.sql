-- 記事のサムネの型と色 (post.md P-27、オーナー 12-09「サムネで選べるようにしてあげようか」): "<frame|band|ring|pillar|embers>-<gold|ember|frost|amethyst>"。NULL = おまかせ (記事の id から決まる、前からある記事はこのまま)
ALTER TABLE blog_posts ADD COLUMN thumb TEXT;
