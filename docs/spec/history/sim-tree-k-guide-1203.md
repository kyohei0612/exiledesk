# 設計図 — シミュのツリー (続き、S-xx の K〜N) の案内

**しまった案内 (12-03 夕)**: 索引の行を `docs/spec/sim-tree.md` の索引へ移したので設計図から `history/` へ移した。今の索引は `sim-tree.md`。

12-03 に辞書と話の紙へ移した。S-xx の今の決まりは `grep -n "S-xx" docs/spec/sim-rules-*.md` で引く。番号は変えていない。
行き先は主に: K・K2 レシピと L 作り → `sim-rules-recipe.md`、N のカレンシーごとの枝の表 (S-160) と箱の中身の一覧 (S-161) → `sim-rules-hand-table.md`。言葉の正は `sim-dict.md`。
話の紙 9 枚の一覧・要らないにした 11 個 (この紙の分は S-113)・新しい物を足す手順は `sim-tree.md` (案内の紙)。
元の全文 (12-03 の写し、中身は変えていない) = `history/sim-tree-1203/sim-tree-k.md`。それより前の経緯は `history/sim-tree-k.md`。

## 番号の索引 (古い番号 → 今の行き先。中身は行き先の紙が正)
| 番号 | 古い題 | 行き先 (話の紙と例外の行) |
|---|---|---|
| S-100 | レシピは消さない | → sim-rules-recipe A0・sim-rules-recipe E10・sim-rules-recipe E11 |
| S-100b | 保存したレシピは人が保存し直すまで変わらない (11-18 夜) | → sim-rules-recipe A1・sim-rules-recipe A2・sim-rules-recipe A3 |
| S-100c | レシピへ書くのは人が押した保存だけ (12-02) | → sim-rules-recipe A0・sim-rules-recipe A4・sim-rules-recipe A5・sim-rules-recipe A6 ほか |
| S-101 | 共有は短い URL (/r/) | → sim-rules-recipe A8・sim-rules-recipe B1 |
| S-101b | 保存は 15 個まで・保存していない木の共有は聞く (11-17) | → sim-rules-recipe A9・sim-rules-recipe A10・sim-rules-recipe A11・sim-rules-recipe B2 ほか |
| S-101c | 保存の枠が一杯の時に黙らない (11-18) | → sim-rules-recipe A11・sim-rules-recipe A12・sim-rules-recipe A13 |
| S-101c2 | 大きな木の共有で黙らない (11-27) | → sim-rules-recipe B4 |
| S-102 | シェアのカード絵の値 | → sim-rules-recipe B5 |
| S-103 | 共有の URL はタップ 1 回で木へ | → sim-rules-recipe B6 |
| S-103b | 開発版の共有は開発版へ・本番で読めない手は知らせる | → sim-rules-recipe B7・sim-rules-recipe B8 |
| S-103c | 読めないレシピの URL は一言出す | → sim-rules-recipe B9 |
| S-104 | 保存の正は打ち方 | → sim-rules-recipe D1・sim-rules-recipe D3 |
| S-104b | 組み上がった木の写しも持つ (開く速さ、11-10) | → sim-rules-recipe C2・sim-rules-recipe C3・sim-rules-recipe C4・sim-rules-recipe C10 ほか |
| S-104c | 置いた順の記録 (11-14) | → sim-rules-recipe D6 |
| S-104d | デイリーの順位から開く木は提出した時の写しで (11-16、D-50h) | → sim-rules-recipe C1 |
| S-104e | 古いレシピは写しのまま見るだけ (11-16) | → sim-rules-recipe C5・sim-rules-recipe C7・sim-rules-recipe C8 |
| S-104g | 古いレシピは保存したまま開き、組み直しは人が選ぶ (11-18 夜) | → sim-rules-recipe C2・sim-rules-recipe C5・sim-rules-recipe C6・sim-rules-recipe C7 ほか |
| S-104h | 新しい箱の種類・数え方を足す時の確かめの表 (11-30) | → sim-rules-recipe D8 |
| S-105 | 写しが使えない時は開く時に組み直す | → sim-rules-recipe C2・sim-rules-recipe E1・sim-rules-recipe E2・sim-rules-recipe E3 |
| S-106 | 決めは道の札で箱に結ぶ | → sim-rules-recipe E4・sim-rules-recipe E5 |
| S-106b | 決めの無い箱は隣の札の決めを読まない (11-12、11-23 に広げた) | → sim-rules-recipe E6 |
| S-107 | 組み直しで増えた枝・消えた枝 | → sim-rules-recipe E7・sim-rules-recipe E8・sim-rules-recipe E9・sim-rules-recipe E11 ほか |
| S-107b | 今の木に札の無い前の版の決めは外して開く | → sim-rules-recipe E10 |
| S-107c | 開いた木に残った打てない手は箱に出す (11-07) | → sim-rules-recipe E15 |
| S-107c2 | アストリッドの創造性を先に差せば打てる手には、そう添える (11-23) | → sim-rules-recipe E16 |
| S-107d | 前の版の余った印は開いた時に黙って外す (11-14) | → sim-rules-recipe E13 |
| S-108 | 保存の形は v1 から 1 段ずつ | → sim-rules-recipe D4 |
| S-109 | 保存の持ち物の分け (17 項目) | → sim-rules-recipe D2 |
| S-110 | シミュに自我はいらない | → sim-rules-recipe F1 |
| S-111 | 1 つの判定は 1 か所 | → sim-rules-recipe F2 |
| S-112 | 新しい状態は先に形・表示・名前へ | → sim-rules-recipe F3 |
| S-113 | 決まりの直しは Web 側だけ | 要らない: G-07 (アプリは凍結、Web だけ直す) と同じ |
| S-114 | 自分の木を持ち込む帯の印 `data-tree-own` | → sim-rules-recipe F4 |
| S-114b | 開発版で木の置き場の部品が変わったらページごと読み直す (11-29) | → sim-rules-recipe C11 |
| S-28h2 | 重ねて隠した兄弟の枠の中の箱へ戻る ↩ (11-29) | → sim-rules-recipe G1 |
| S-197x | ツリーの手の記録 (開発版だけ) | → sim-rules-recipe D7 |
| S-160 | カレンシーの手の枝は下の表が正 | → sim-rules-hand-table A0・sim-rules-hand-table A1・sim-rules-hand-table A2・sim-rules-hand-table A3 ほか |
| S-161 | 箱の比べに入れる物・入れない物 | → sim-rules-hand-table B0・sim-rules-hand-table B1・sim-rules-hand-table B2・sim-rules-hand-table B3 ほか |
