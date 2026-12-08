# 人の記事のコメントの知らせ (要望 d4676ce8 猫ごたつさん、オーナー 12-09「ならサイト内でいいか」「通知はポップアップでお知らせのタイトルで…強制で届いた瞬間に」)

- 今: 済み。サーバー分はコミット済み、画面の差分はブラックが main に当てる (side-session-notes/local_b226b014…/post-notify-ui.patch)
- 詰まり: なし (口・vite・見張りは止め、印の行も消した)
- 次の頼み (ブラック 266 から): ② 要望のスレッド化 ③ 要望に画面を開き直せる URL
- 更新: 12-09

## 確かめた物 (手元の D1、8795/8796/1451、台本 scratchpad/shoot-notice.mjs、13 / 14 OK)
- サーバー: A の 2 本に B・C・D のコメントで n = 3 (A 自身の返信は数えない)・記事の無い名前は has false・違うコードは 401
- 画面: 日本語 1920・1440・1280x720・スマホ、英語 1440・スマホで「お知らせ / Announcement」が出る。閉じたら既読 (n = 0)
- 開いている間に付いたコメント: 1 分たつ前の押しでは出ず、合図の拍の後の押しでその場で出た (1 件)
- 記事を押すと /blog/u/<id>/#comments へ (絵で確かめた。位置の読みの式だけ undefined で NG 1)・押したら既読・無い時は出ない・JS エラー 0
- 絵: side-session-notes/local_b226b014…/owner-snaps/post-notify/ (notice-ja-1920・ja-1440・ja-1280・ja-phone・en-1440・en-phone・live-ja-1440・jump-ja-1440)

## 形
- サーバー: 表 `blog_post_seen (nick_id PK, at)`。`POST /post/notice`・`POST /post/notice-seen { at }` (post/notice.ts、P-79b)
- 画面: スイッチ postNotify。開いた時 + 押した時の合図の読みの拍 (force-update.ts の onSignalRead、1 分) で聞く。出した記事の無い名前は 24 時間に 1 回
- 出す時: 本番の記事の D1 に 0005 を当てる (`wrangler d1 migrations apply exiledesk-posts --remote`、印が要る)
