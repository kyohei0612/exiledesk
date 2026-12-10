# 12-10 監査の直し A (ジン部長 fix-jin)

頼み: ブラック 268 (memory/progress/fix-jin-brief.md)、オーナー 12-10「おけ順番通り進めて」。監査のまとめ memory/audit-fixes-1210.md の A のうちジン・共通の持ち物。

## 済んだ物
| 監査 | 物 | 中身 | 確かめ |
|---|---|---|---|
| A2 | tests/omen-note.test.ts | 偉大なる高貴の一言は「空きが 2 つ要る」が正 (E-31、オーナー 12-06)。テストの古い「1 つしか付かない」を直した | vitest 通る |
| A2 | tests/held-odds-all (Diamond の錬金) | エンジンの誤りではない。表 (1500 回打って数える) とテスト (600 回) の両方の数え揺れ。冷気ダメージは 2 万回で 0.028〜0.031、表 0.019・テスト 0.053 と両側に外れていた (1.0 で置き場が変わり固定の種の出方が動いた)。許し幅に表の側の揺れ (打って数える表だけ) を足し、σ は 2 つの大きい方で見る | held-odds-all 506 件通る |
| A3 | scripts/daily-reset-one.mjs・D-37h4 | 1 コースだけ消す。2 コースある時は 2 つを出して止まり `--course hard\|easy` で選ぶ | 手元の D1 の写し (wrangler --local) で: 指定無し → 止まる / easy → 初心者だけ消えハードが残る / もう一度 easy → 無い / 指定無しで残り 1 つ → ハードが消える。本番の D1 には触っていない |
| A8 | scripts/check-gem-math.mjs | 既定の表示通貨が「適正」(神から段を下げる) になった後の書式に合わせ、import.meta.env の無い読み込みを通す | 全部 OK |
| A8 | scripts/check-ja-terms.mjs と src の 36 ファイル | 「触媒」→「カタリスト」(ジンのデータでアイテムはみな「〜のカタリスト」、お告げだけ「触媒の高貴のお告げ」)。検査は許す語のある行を丸ごと見逃す形から「許す語とオーナーの引用を抜いた残りを見る」形に。公式のお告げの略「触媒の高貴」「触媒のお告げ」は許す。木のコードで「触媒」がお告げの手を指していた所 (触媒の前のカタリスト・触媒の倍率など) は「触媒の高貴」に。オーナーの言葉の引用は元のまま | NG 120 → 0、vue-tsc |

## 持ち主に渡した物 (「触媒」の置き換えのうち、ほかの部のファイル)
持ち場の見張り (G-41) で commit できないので、作業中のまま残した (vue-tsc は通った状態)。持ち主が commit するまで HEAD の check-ja-terms は赤のまま。
- シミュ・チュートリアル 18: src/services/simulator/ (pattern・quiz-recipe・tree/ の 7)、src/services/tutorial/ (craft-courses・quiz-tutorials)、src/views/simulator/tree/ (SimTreePage・TreeHandShelf・tree-hand-plan・tree-junk-same・tree-mate-next・tree-names・use-tree-tune)。**SimTreePage.vue はシミュの部長の書きかけ (clearHandOf) と同じファイル**で、私の分は 73 行のコメント 1 行だけ (「(触媒・聖別の倍率」→「(触媒の高貴・聖別の倍率」)
- デザイン 2: src/components/for-share/item/StageQualityBar.vue・src/state/for-share/craft-stage-help-mods.ts
- 差分の控え (SimTreePage を除く 19) = 共有メモの side-session-notes/local_6dc82b12…/fix-jin-shokubai-others.patch

## 触っていない物
- poe2db の食い違い (audit-poe2db 13 / 27) は 1.0 の poe2db 待ち (頼みの 5)。
- 地図の紙が古い知らせ (sim-map・rule-map) は地図の部長の持ち物。
- 「触媒」の置き換えはほとんどがコメント。画面に出る文はチュートリアルの learn・source、宝石の品質の説明、MOD のヘルプの notes の 4 か所。
