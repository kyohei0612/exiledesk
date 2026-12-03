# 設計図 — シミュのツリー (続き、S-xx の I2 並べ方) の案内

**しまった案内 (12-03 夕)**: 索引の行を `docs/spec/sim-tree.md` の索引へ移したので設計図から `history/` へ移した。今の索引は `sim-tree.md`。

12-03 に辞書と話の紙へ移した。S-xx の今の決まりは `grep -n "S-xx" docs/spec/sim-rules-*.md` で引く。番号は変えていない。
並べ方 (旧 I2、S-140〜S-149 と枝番) の行き先は主に `sim-rules-layout.md` (箱の置き場・線・色・視点)。言葉の正は `sim-dict.md`。
話の紙 9 枚の一覧・要らないにした 11 個 (この紙の分は S-149)・新しい物を足す手順は `sim-tree.md` (案内の紙)。
元の全文 (12-03 の写し、中身は変えていない) = `history/sim-tree-1203/sim-tree-i2.md`。それより前の経緯は `history/sim-tree-i2.md`。

## 番号の索引 (古い番号 → 今の行き先。中身は行き先の紙が正)
| 番号 | 古い題 | 行き先 (話の紙と例外の行) |
|---|---|---|
| S-140 | 並べ方は木から 1 つに決まる | → sim-rules-layout A0・sim-rules-layout B4 |
| S-141 | 段 (縦の置き場) | → sim-rules-layout A1・sim-rules-layout A2 |
| S-142j | 横幅を詰める並べ方 = 上の段は下を理由に動かさない (案 6、11-13) | → sim-rules-layout C1・sim-rules-layout C2・sim-rules-layout C3・sim-rules-layout C4 |
| S-142d | 兄弟の順 = 完成への枝が左端、ほかは狙いどおりが左 | → sim-rules-layout B1・sim-rules-layout B2・sim-rules-layout B3・sim-rules-layout B4 ほか |
| S-142q | 理想手の道を 1 本ずつ同じ列に縦に | → sim-rules-layout C9・sim-rules-layout C10 |
| S-142k | 完成・最終チェックを押した時に見やすい木へ並べ直す | → sim-rules-layout B5・sim-rules-layout B6・sim-rules-layout B7・sim-rules-layout B8 ほか |
| S-142l | 組んでいる間に置いた消去の下は「ツリーの形が変わる見込み」 | → sim-rules-layout B9 |
| S-142r | 理想手 (当たりの道) を先に組む順は 2 段 | → sim-rules-layout B10・sim-rules-layout B11 |
| S-142p | 理想手のレーンを 1 本ずつ組み、未設定は全部組んだ後に右へ | → sim-rules-layout B10・sim-rules-layout C5・sim-rules-layout C6・sim-rules-layout C7 ほか |
| S-142w | 横の線は手の札の下の縁と次の段の箱の上の札の間の真ん中 | → sim-rules-layout E2・sim-rules-layout E4 |
| S-142v | 理想手はまっすぐ | → sim-rules-layout C5 |
| S-142m | 手の札の中身が 2 つ以上なら 1 つずつ行に | → sim-rules-layout D1・sim-rules-layout D2・sim-rules-layout D3 |
| S-144 | 線の出入り口 | → sim-rules-layout E1・sim-rules-layout E6 |
| S-145 | 線の種類ごとの通り道 | → sim-rules-layout E1・sim-rules-layout E3・sim-rules-layout E4・sim-rules-layout E5 ほか |
| S-145e | 帯の「線」と「メモ」のボタンは出さない | → sim-rules-layout J1 |
| S-145e2 | 箱の鉛筆 (メモを書く) は出さない | → sim-rules-layout J2 |
| S-145g | 押している箱を帯から読む口 | → sim-rules-layout J3 |
| S-145h | 箱から開く「MOD 一覧」 | → sim-rules-layout J5 |
| S-145i | 次に打つ手の窓の「完成」 | → sim-rules-end B4 |
| S-145f | 帯の「MOD 一覧」 | → sim-rules-layout J4 |
| S-146 | 光らせ方 | → sim-rules-layout F1・sim-rules-layout F7 |
| S-146b | 手の札 (写しの札も) に乗せた時だけ行き先へ弧を描いて照らす・箱に乗せた時は繋 | → sim-rules-layout E3・sim-rules-layout F1・sim-rules-layout F2・sim-rules-layout F3 ほか |
| S-147a | 視点の表 (どの操作で場所と大きさが変わるか) | → sim-rules-layout I0・sim-rules-layout I1・sim-rules-layout I2・sim-rules-layout I4 ほか |
| S-142h | 開いた時の寄りと送れる端 | → sim-rules-layout I1・sim-rules-layout I3・sim-rules-layout I10 |
| S-147 | 段の目印・全体表示 | → sim-rules-layout I13 |
| S-147o | 100 人回しは視点を動かさない | → sim-rules-layout I16 |
| S-147d | 縮小は木全体が入る所まで | → sim-rules-layout I14 |
| S-147b | 開いた後に視点を勝手に戻さない | → sim-rules-layout I5・sim-rules-layout I6 |
| S-147c | 寄せる時は箱の下の ＋ まで入れる | → sim-rules-layout I11・sim-rules-layout I18 |
| S-147q | 指の端末では箱の下の ＋ を押しやすく | → sim-rules-layout I19 |
| S-147e | 手を決めた後は触った箱を画面の同じ場所に | → sim-rules-layout I7・sim-rules-layout I8 |
| S-147h | 木を変えた後は視点を動かさない | → sim-rules-layout I3・sim-rules-layout I8・sim-rules-layout I9・sim-rules-layout I10 ほか |
| S-147i | ホイール 1 回は今の大きさの 1 割 | → sim-rules-layout I12 |
| S-147j | 縮めて押した箱の写しの窓は枠の中に収める | → sim-rules-layout I17・sim-rules-layout I18 |
| S-147k | 大きさを変えた後は箱を段の札の帯にかぶせない | → sim-rules-layout I15 |
| S-147m | 段の札の帯の右の線が木の左の端 | → sim-rules-layout H3 |
| S-147l | 箱へ寄せた後も箱を段の札の帯にかぶせない | → sim-rules-layout I15 |
| S-147f | 段の番号は横レーンの左に常に出す | → sim-rules-layout A2・sim-rules-layout H1・sim-rules-layout H2 |
| S-147f3 | PC の札の列は木の面の下で終わる | → sim-rules-layout H3 |
| S-147g | 倍率の道具に「手」は無い | → sim-rules-layout I20 |
| S-148 | 守る事 (不変条件、見張りで 0 を数える) | → sim-rules-layout A3 |
| S-149 | 作り | 要らない: 作りの置き場の札だけ (中身は S-140)。書いてある継ぎはぎの関数はもうコードに無い |
