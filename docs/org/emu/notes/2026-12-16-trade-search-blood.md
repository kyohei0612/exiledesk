# 「今の MOD を取引所で検索」(M-05) に MOD が入らない (tradesearch1216、12-16)

## オーナーの言葉
「あと今のMOD取引所検索が機能してない　確認してくれ」。品は三日月の短剣 (アイテムレベル 82)、S1 にブラッドの MOD「敵をヘビースタンさせた時にインペイリングブレードをトリガーする」、その下に打ち消し線の「クリティカルダメージボーナス +15%」。開いた取引所はスタットフィルターが空。

## 原因
- 打ち消し線の行は、直前の手で消えた MOD (StageItemCard の removed、品にはもう無い)。品の MOD はブラッドの 1 つだけ。
- ブラッドの MOD (BloodVial/…、blood-mods-100.json) の stat (display_trigger_impaling_blade_on_heavy_stun など) は、手元の取引所の stat の表 (i18n/trade2-stat-mapping.json、元は data-cache/trade2-stats-*.json = 6 月の 1.0 前) に無い。tradeFiltersFor が unmatched にして、searchModGroups は stats が空のまま検索を開いていた (どの MOD が落ちたかは画面に出ない)。
- 全部の品が壊れているのではない: ふつうのレアの短剣 (6 MOD) は 6 つとも入る (node で問いを作って確かめた。下の URL 4)。短剣の部位のブラッド MOD 4 つはどれも stat が無い。

## 直し (スイッチ tradeDropNote の下、閉じている間は今のまま)
- services/craft-stage/trade-search.ts: 問いを作る所を modGroupsQuery に分け、入らなかった MOD (dropped) と絞りが無いか (empty) を返す。searchModGroups は skipEmpty の時、空の問いを開かない。
- views/craft-stage/StageSettings.vue: 入らなかった MOD をボタンの横に「検索に入らなかった MOD (取引所に条件が無い): …」。全部入らない時は開かずに「取引所に条件の無い MOD だけなので開きませんでした: …」。品が変わったら消す。ベース検索含めの時はベースだけの検索で開く。

## 確かめの URL (問いは node で作った。取引所の API は叩いていない、Y-42b)
1. ブラッドだけ (直した後は開かない。前に開いていた物): ## ブラッドだけ
2. ブラッドだけ + ベース検索含め: https://jp.pathofexile.com/trade2/search/poe2/Standard?q=%7B%22query%22%3A%7B%22status%22%3A%7B%22option%22%3A%22securable%22%7D%2C%22stats%22%3A%5B%5D%2C%22filters%22%3A%7B%22type_filters%22%3A%7B%22filters%22%3A%7B%22rarity%22%3A%7B%22option%22%3A%22rare%22%7D%7D%7D%2C%22equipment_filters%22%3A%7B%22filters%22%3A%7B%7D%7D%2C%22misc_filters%22%3A%7B%22filters%22%3A%7B%22corrupted%22%3A%7B%22option%22%3A%22false%22%7D%7D%7D%7D%7D%2C%22sort%22%3A%7B%22price%22%3A%22asc%22%7D%7D
3. ブラッド + クリティカルダメージボーナス (ブラッドは落ち、クリダメが入る): ## ブラッドだけ + ベース
4. ふつうのレアの短剣 6 MOD: https://jp.pathofexile.com/trade2/search/poe2/Standard?q=%7B%22query%22%3A%7B%22status%22%3A%7B%22option%22%3A%22securable%22%7D%2C%22type%22%3A%22%E4%B8%89%E6%97%A5%E6%9C%88%E3%81%AE%E7%9F%AD%E5%89%A3%22%2C%22stats%22%3A%5B%5D%2C%22filters%22%3A%7B%22type_filters%22%3A%7B%22filters%22%3A%7B%22rarity%22%3A%7B%22option%22%3A%22rare%22%7D%2C%22ilvl%22%3A%7B%22min%22%3A82%7D%7D%7D%2C%22equipment_filters%22%3A%7B%22filters%22%3A%7B%7D%7D%2C%22misc_filters%22%3A%7B%22filters%22%3A%7B%22corrupted%22%3A%7B%22option%22%3A%22false%22%7D%2C%22sanctified%22%3A%7B%22option%22%3A%22false%22%7D%7D%7D%7D%7D%2C%22sort%22%3A%7B%22price%22%3A%22asc%22%7D%7D

## 残り
- 取引所の stat の表が 1.0 前のまま。1.0 で取引所にブラッドの MOD の stat ができていれば、表の取り直しで入る (取り直しは取引所の data の口を読むので、オーナーの OK が要る = Y-42b・Y-52)。
