# 人の記事のコメントの知らせ (要望 d4676ce8 猫ごたつさん、オーナー 12-09「ならサイト内でいいか」)

- 今: サーバーの口 (/post/notice・/post/notice-seen) と表 0005 を書く
- 詰まり: なし
- 更新: 12-09

## 形
- サーバー: 表 `blog_post_seen (nick_id PK, at)` (記事の D1、migrations-posts/0005)。`POST /post/notice` = 自分の出した記事 (comments > 0 の物だけ) に付いた、自分以外の見えているコメントで at > 最後に見た時刻 の数 (記事ごと)。`POST /post/notice-seen { at }` = 最後に見た時刻を at に (now まで)。
- 画面: スイッチ postNotify。名前がある人だけ、開いた時に 1 回 (前の確かめから 10 分あける。出した記事が無い名前は 24 時間あける)。人が押した時のポップ (addPressAsker) で「あなたの記事にコメントが n 件付きました」+ 記事ごとの題と件数。押すとその記事の #comments へ、閉じる・見るで既読。
