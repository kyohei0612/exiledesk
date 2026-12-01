## 今 (デイリー部長 12-01)
- 今: コード・設計図 (D-39k・D-50b2) 済み、型チェック 0 件。残りは画面の確かめと絵 (progress/owner-snaps/)
- 詰まり: 確認用の Chrome (devtools) を別のセッションが使っていて繋がらない。commit は出し終わるまで待ち (ブラック 240)
- 更新: 12-01

## 自動保存の出どころ
- recipe-share.ts の openRecipeCode: `addTreeRecipe(...)` + `setCurrentTreeRecipe` が、共有 URL / デイリー順位のレシピを開くたびに「自分のレシピ」へ足していた (15 個の時だけ足さない枝がある)。
- 直し: dailyPast の印のある木 (デイリー順位から開いた木) は足さずに開く枝へ (スイッチ dailyRecipePeek)。

## 前回の表示
- 順位のタブ・今週の棚のタブ・窓の選びで localStorage `exiledesk.daily.viewCourse` に書き、次の最初に使う (スイッチ dailyCourseMemo、D-39k)。
