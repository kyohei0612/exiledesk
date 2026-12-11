<!-- node scripts/rule-map.mjs --paper post --prefix P --write で作る。手で書き換えない。正は紙 (post.md) とコードのコメントの印 -->
# 地図 — post.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`P-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 59 (印 58・口 1・表 0)。印のある行 58・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| P-01 | 印 | scripts/build-blog-pages.mjs:RELEASED・scripts/build-blog-pages.mjs:POST_CSS |
| P-02 | 印 | src/views/post/PostPage.vue:<template>・src/web/post-page.ts:(頭)・src/web/visual-scene-table.ts:VG_SCENES |
| P-03 | 印 | scripts/_blog-ugc-react.js:WIDTH・src/views/post/PostNick.vue:<template>・src/views/post/PostPage.vue:<template> |
| P-04 | 印 | src/views/post/PostEditor.vue:unzoomed・src/views/post/PostEditor.vue:<template>・src/views/post/PostPage.vue:<template>・src/views/post/post-editor.ts:(頭)・src/views/post/post-paper.css:<style> |
| P-05 | 印 | src/views/post/PostEditor.vue:<template>・src/views/post/PostSubmitDialog.vue:<template>・src/views/post/post-draft.ts:(頭) |
| P-06 | 印 | src/views/post/PostSubmitDialog.vue:<template> |
| P-07 | 印 | src/views/post/PostList.vue:<template>・src/views/post/PostPage.vue:<template>・src/web/post-page.ts:(頭) |
| P-08 | 印 | server/live/src/post/api.ts:TitleTag・server/web/blog-u.js:(頭)・server/web/blog-u.js:authorsOf・server/web/blog-u.js:postPage |
| P-09 | 印 | scripts/_blog-ugc-list.js:(頭)・scripts/build-blog-pages.mjs:RELEASED・scripts/build-blog-pages.mjs:POST_CSS・scripts/build-blog-pages.mjs:ugcHead・scripts/build-blog-pages.mjs:body ほか 2 |
| P-09b | 印 | src/views/post/post-api.ts:publishedPosts・src/web/SideReads.vue:<template>・src/web/WebApp.vue:SideReads |
| P-28 | 印 | scripts/_blog-ugc-react.css:<style>・scripts/check-post-plus.mjs:(頭)・scripts/check-post-plus.mjs:check・server/live/src/post/check.ts:linkTargetsOf・server/live/src/post/check.ts:splitLinks ほか 10 |
| P-29 | 印 | scripts/check-post-plus.mjs:(頭)・scripts/check-post-plus.mjs:store・src/views/craft-stage/StageHomeBar.vue:freshPost・src/views/post/PostNewMark.vue:<template>・src/views/post/post-new.ts:(頭) ほか 2 |
| P-24 | 印 | scripts/_blog-ugc-list.js:(頭)・scripts/blog-post-tag-fill.mjs:(頭)・scripts/build-blog-pages.mjs:ugcHead・server/live/src/post/api.ts:tag・server/live/src/post/model.ts:PostTag ほか 5 |
| P-25 | 印 | scripts/_blog-ugc-list.js:(頭)・scripts/_blog-ugc-mine.js:(頭)・scripts/build-blog-pages.mjs:POST_CSS・scripts/build-blog-pages.mjs:RULES・server/web/blog-u.js:editHref |
| P-26 | 印 | scripts/_blog-cur-data.mjs:(頭)・scripts/_blog-cur.js:(頭)・scripts/build-blog-pages.mjs:RELEASED・scripts/build-blog-pages.mjs:RULES・src/web/release-flags.ts:RELEASED |
| P-27 | 印 | scripts/_blog-thumb-build.mjs:(頭)・scripts/_blog-ugc-list.js:(頭)・scripts/_blog-ugc-list.js:fetch・scripts/build-blog-pages.mjs:THUMB・scripts/post-og-fill.mjs:(頭) ほか 17 |
| P-20 | 印 | src/services/blog/blog-md.ts:ugcInline・src/services/blog/blog-md.ts:ugcLines・src/services/blog/blog-md.ts:ugcHtml・src/services/blog/blog-md.ts:blogHtml・src/views/post/PostEditor.vue:<template> ほか 9 |
| P-21 | 印 | src/services/blog/blog-md.ts:ugcInline・src/services/blog/blog-md.ts:ugcHtml・src/services/blog/blog-md.ts:blogHtml・src/views/post/post-md.ts:postHtml・tests/blog-md-ugc.test.ts:(頭) |
| P-22 | 印 | server/live/src/post/api.ts:postSave・server/live/src/post/model.ts:renderUgc・server/web/blog-u.js:(頭)・src/views/post/post-md.ts:(頭)・src/views/post/post-md.ts:postHtml |
| P-23 | 印 | scripts/_blog-ugc-list.js:(頭) |
| P-30 | 印 | scripts/_blog-ugc-mine.js:(頭)・server/live/src/gates.ts:ROUTES・server/live/src/post/api.ts:(頭)・server/live/src/post/images.ts:nick・server/live/src/post/routes.ts:(頭) ほか 1 |
| P-31 | 印 | scripts/post-og-fill.mjs:png・server/web/blog-u.js:(頭) |
| P-32 | 印 | server/live/src/post/images.ts:(頭)・server/web/blog-u.js:postImage・src/views/post/PostEditor.vue:altText・src/views/post/post-api.ts:addImage・src/views/post/post-image.ts:LONG |
| P-33 | 印 | server/web/blog-u.js:(頭)・server/web/blog-u.js:listPage |
| P-34 | 印 | scripts/admin/read.mjs:(頭)・scripts/admin/server.mjs:(頭)・scripts/admin/write.mjs:(頭)・scripts/admin/write.mjs:postRow・scripts/blog-post-review.mjs:(頭) ほか 6 |
| P-35 | 印 | scripts/blog-post-review.mjs:(頭)・server/live/src/post/api.ts:postDelete・server/live/src/post/react.ts:dropReactions |
| P-35b | 印 | scripts/admin/comments.mjs:reactionsOf・scripts/admin/read.mjs:(頭)・scripts/admin/server.mjs:(頭)・scripts/admin/write.mjs:(頭)・scripts/admin/write.mjs:postRow ほか 4 |
| P-36 | 印 | server/live/src/post/notify.ts:(頭)・server/live/src/post/routes.ts:nick・server/live/src/types.ts:Env |
| P-37 | 印 | scripts/post-num-table.mjs:(頭)・scripts/post-num-table.mjs:rowText・server/live/src/gates.ts:LIMITS・server/live/src/post/api.ts:(頭)・server/live/src/post/api.ts:postSubmit ほか 17 |
| P-40 | 印 | scripts/post-num-table.mjs:(頭)・server/live/src/gates.ts:LIMITS・server/live/src/post/api.ts:(頭)・server/live/src/post/api.ts:postSubmit・server/live/src/post/routes.ts:(頭) ほか 4 |
| P-41 | 印 | scripts/post-num-table.mjs:(頭)・server/live/src/gates.ts:LIMITS・server/live/src/post/check.ts:(頭)・server/live/src/post/images.ts:(頭)・server/live/src/post/og.ts:(頭) ほか 3 |
| P-42 | 印 | server/live/src/post/routes.ts:(頭)・server/live/src/post/routes.ts:out・src/views/post/post-api.ts:answer・src/views/post/post-draft.ts:wait |
| P-50 | 印 | scripts/build-blog-pages.mjs:RULES・server/web/blog-u.js:(頭) |
| P-51 | 印 | server/web/blog-u.js:NOINDEX |
| P-52 | 印 | server/web/blog-u.js:(頭)・server/web/blog-u.js:ogAt・server/web/blog-u.js:sitemap |
| P-60 | 印 | scripts/build-blog-pages.mjs:RELEASED・scripts/build-blog-pages.mjs:RULES・src/views/post/PostSubmitDialog.vue:<template> |
| P-70 | 印 | server/live/src/gates.ts:ROUTES・server/live/src/index.ts:(頭)・server/live/src/post/react.ts:(頭)・server/web/blog-u-react.js:esc・server/web/blog-u.js:api ほか 1 |
| P-71 | 印 | scripts/_blog-ugc-react.css:<style>・scripts/_blog-ugc-react.js:(頭)・scripts/_blog-ugc-react.js:likeBtn・server/live/src/gates.ts:LIMITS・server/live/src/post/react.ts:postLike ほか 2 |
| P-72 | 印 | scripts/_blog-ugc-react.js:(頭)・scripts/_blog-ugc-react.js:form・scripts/_blog-ugc-react.js:WIDTH・server/live/src/post/react.ts:postComment |
| P-73 | 印 | scripts/_blog-ugc-react.js:me・scripts/_blog-ugc-react.js:form・scripts/admin/fake.mjs:cm・server/live/src/post/react.ts:CommentWhy・server/live/src/post/react.ts:checkComment ほか 1 |
| P-74 | 印 | scripts/_blog-ugc-react.js:(頭)・scripts/_blog-ugc-react.js:me・server/live/src/post/react.ts:visibleRows・server/live/src/post/react.ts:postComment・server/live/src/post/react.ts:parent |
| P-75 | 印 | scripts/_blog-ugc-react.css:<style>・scripts/_blog-ugc-react.js:(頭)・scripts/_blog-ugc-react.js:delBtn・scripts/admin/comments.mjs:(頭)・scripts/admin/comments.mjs:commentAct ほか 10 |
| P-76 | 印 | scripts/_blog-ugc-react.js:(頭)・server/live/src/gates.ts:LIMITS・server/live/src/gates.ts:ROUTES・server/live/src/index.ts:(頭)・server/live/src/post/react.ts:(頭) ほか 4 |
| P-77 | 印 | scripts/build-blog-pages.mjs:shareBar・scripts/check-post-plus.mjs:(頭)・server/web/blog-u-react.js:shareBar・server/web/blog-u.js:L・src/views/post/PostSubmitDialog.vue:xUrl |
| P-77b | 印 | scripts/check-post-plus.mjs:(頭)・scripts/check-post-plus.mjs:posts・src/views/post/PostSubmitDialog.vue:xUrl・src/views/post/PostSubmitDialog.vue:<template> |
| P-78 | 印 | server/live/src/gates.ts:ROUTES・server/live/src/post/routes.ts:REACT_PATHS・server/live/src/post/routes.ts:react・server/live/src/post/views.ts:(頭)・server/live/src/types.ts:Env ほか 2 |
| P-79 | 印 | scripts/admin/comments.mjs:dropReactions・server/live/src/index.ts:scheduled・server/live/src/post/react.ts:dropReactions・server/live/src/post/views.ts:(頭)・server/web/blog-u-react.js:reactBlock |
| P-79b | 印 | server/live/src/gates.ts:ROUTES・server/live/src/index.ts:(頭)・server/live/src/post/notice.ts:(頭)・server/live/src/post/routes.ts:REACT_PATHS・src/views/post/post-api.ts:PostNotice ほか 4 |
| P-100 | 印 | server/live/src/post/api.ts:postList・server/web/blog-u.js:listPage |
| P-101 | 印 | scripts/build-blog-pages.mjs:THUMB |
| P-102 | 印 | scripts/blog-post-review.mjs:unsafeHtml・server/live/src/post/model.ts:unsafeHtml・tests/blog-md-ugc.test.ts:(頭)・tests/blog-md-ugc.test.ts:BAD |
| P-103 | 印 | server/web/blog-u.js:(頭) |
| P-104 | 印 | src/views/post/post-draft.ts:(頭) |
| P-105 | 印 | server/live/src/post/images.ts:nick・server/live/src/post/routes.ts:nick |
| P-90 | 口 | — |
| P-91 | 印 | src/web/visual-scene-table.ts:VG_SCENES |
| P-98 | 印 | scripts/post-og-fill.mjs:(頭)・server/live/src/post/og.ts:(頭)・server/live/src/post/routes.ts:postRoute・server/web/blog-u.js:RE_OG・server/web/blog-u.js:ogAt ほか 4 |
| P-94 | 印 | server/live/src/post/check.ts:(頭) |
| P-95 | 印 | scripts/blog-post-review.mjs:(頭)・scripts/dev-post-servers.mjs:(頭)・server/live/src/post/routes.ts:db・server/live/src/types.ts:Env・server/web/blog-u.js:(頭) |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 49

P-01・P-02・P-03・P-04・P-05・P-06・P-07・P-08・P-09・P-09b・P-24・P-25・P-26・P-27・P-22・P-23・P-30・P-31・P-32・P-33・P-34・P-35・P-35b・P-36・P-42・P-50・P-51・P-52・P-60・P-70・P-71・P-72・P-73・P-74・P-75・P-76・P-78・P-79・P-79b・P-100・P-101・P-103・P-104・P-105・P-90・P-91・P-98・P-94・P-95

## コードだけ (紙に無い行の名前)

- 無し
