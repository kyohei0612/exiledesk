# 要望 c2f5c5fd の下調べ (ブラック 220 の手伝い、11-29 夜。シミュ部長へ渡す)
- 要望の全体: progress/.black220-fb-c2f5c5fd.json、木 (context.treeDraft): progress/.black220-c2f5-tree.json
- 再現: 今の版で組み直すと b216 は無く、フラクチャー後の当たりの箱 b29・b30・b31 (手前 b22・b23・b26) で同じ止まり。100 人 × seed 1〜3 で 7 回。台本 C:\Users\kyohei\AppData\Local\Temp\claude\9cb5d9af7eb3038b\2db95178-c7d5-409e-83c6-252dd7adca21\scratchpad\c2f5.test.ts (結果 c2f5.out)
- 原因 B (主): tree-judge.ts:118 の nextAimed が当たりの箱で eleFreeId (tree-judge.ts:102-105、S-10h2 ⑩) を呼び、フラクチャーで MOD が増えないのに「いずれか ②」の印を足す → 外れだった 2 つ目の元素耐性が ② に数えられ、tree-run.ts:307-309 routeOf が合う箱を見つけられず otherShapeText で止まる。止まった品で nextAimed(prev={ele:1}) → 7 回とも ele:1,ele:2
- 原因 A (従): フラクチャーが後から付いた方の元素耐性を ✦ にした人。eleClaimOf (tree-miss.ts:59-82) が ① に付いた順で先の物を取り、✦ を先に取らない → 「フラクチャーの付き方が違う」。carryEleNos (tree-miss.ts:108-122) も fractured の違いで同じ MOD と見ず、✦ の番号の印を消す (読んだだけ)
- 案 1 (おすすめ): B = 親の手がフラクチャーの時は eleFreeId を使わず markOf(doc, a)。A = 完成形の「いずれか」が ✦ 付きの時は eleClaimOf で ✦ の元素耐性を ① に先に取らせる。印を ① だけにすると 7 回中 4 回が消え、残り 3 回は A の分
- 案 2 (おすすめしない): 「合わない」を出さず近い箱へ = 箱の数え・確率が狂う
- 前の要望 c1fcd7c5 (gT1x6W44、フラクチャー無し) とは別の根の見込み。前の台本 progress/.anyres-prod.out は seed 1〜5 で止まり 0 (再現していない)
- 直しは未試し
