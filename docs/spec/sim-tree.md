# 設計図 — シミュのツリー (S-xx) の案内

12-03 に辞書と話の紙へ移した。S-xx の今の決まりは `grep -n "S-xx" docs/spec/sim-rules-*.md` で引く (話の紙の例外の表の「元」の列)。番号は変えていない。
言葉の正は辞書 `sim-dict.md` (1 語 1 意味)。話の紙はその言葉だけで書く。持ち主はシミュ部長。
元の全文 (12-03 の写し、中身は変えていない) = `history/sim-tree-1203/sim-tree.md` (続きの `sim-tree-i2.md`・`sim-tree-k.md`、目次 `sim-index.md` も同じ所。12-03 夕に 3 枚の 60 行の案内は索引をこの紙へ移して `history/` の `sim-tree-i2-guide-1203.md`・`sim-tree-k-guide-1203.md`・`sim-index-guide-1203.md` へ)。それより前の経緯は `history/sim-tree.md`・`history/readme.md` の 12-03 の節。

## 話の紙 9 枚 (`docs/spec/`)

| 紙 | 話 |
|---|---|
| `sim-rules-start.md` | 流れと始まり (流れの帯・白紙・ベース選び・アイテムレベル・完成の狙い・スタートの箱・✦) |
| `sim-rules-hand.md` | 手と結果の箱 (当たり / 外れ・消える手・骨・エッセンス・フラクチャー) |
| `sim-rules-hand-table.md` | 手ごとの結果の箱 (枝の表、旧 S-160) と、箱の中身に入れる物 (旧 S-161) |
| `sim-rules-box.md` | 箱と中身 (ネームドと外れ MOD・同じ中身・結果の箱の分け方・削減の組) |
| `sim-rules-end.md` | 箱の行き先と終わり方 (未設定・↩・完成・失敗) |
| `sim-rules-run.md` | 確かめて回す (最終チェック・整理・100 人回し・結果のまとめ・費用・開く) |
| `sim-rules-view.md` | 見せ方 (右の列・帯・箱の字・畳む / 隠す・スマホ・不変条件と機能) |
| `sim-rules-layout.md` | 並べ方 (箱の置き場・線・色・視点、旧 `sim-tree-i2.md`)。色の正は layout E8・E9 (end D15・hand C9 は指すだけ) |
| `sim-rules-recipe.md` | レシピ (保存・共有・開く・組み直し) と作りの約束 (旧 `sim-tree-k.md` の K・L) |

## 要らないにした 11 個
下の番号の索引で「要らない: 訳」の行 (S-27h・S-30c・S-33e3・S-71h・S-72d・S-77・S-94・S-94h・S-142n4・S-149 など)。どの話の紙にも載せない。

## 不変条件 (旧 ⑤)
release.md の R-30〜R-34 (つながった箱は同じ中身・子に手を足しても親は変わらない・題と見本が合う・名前はデータと同じ・外れの札)。木 ⇄ エンジンの枝の突き合わせ (S-210) と完成形をエミュで試す (S-211 系) は `sim-rules-view.md` の G。並べ方の守る事は `sim-rules-layout.md` A3 (S-148)。

## 新しい物を足す手順 (旧 ⑥ を新しい形に言い直した)
1. 言葉は `sim-dict.md` の物だけ使う。無い言葉・意味が揺れる言葉は先に辞書に 1 行足す (辞書は紙を直すたびに意味を確かめる、オーナー 12-03)。
2. 話の紙の「原則」で言えない物だけ、その話の紙の例外の表に 1 行足す (# は節の字 + 番号、「元」の列に新しい S-xx、「コード」の列は作るまで 後)。カレンシー・お告げの手なら `sim-rules-hand-table.md` の表に 1 行 (名前は `src/i18n/currency-hover-ja.json` に照らす)。UI・仕様の決めはオーナーの OK (G-20)。
3. 古い紙・今のコードと食い違う物は、その話の紙の「食い違い」の表 (G-xx) に行を足し、オーナーの決めを書く。
4. 作る。UI はスイッチの下 (G-08)。古いレシピの読み方は `sim-rules-recipe.md` に 1 行。
5. 出す前は自分で画面の操作で確かめてオーナーの確かめ (R-13) へ (G-21・R-09・R-18)。見張りを全部の見本で回すのはオーナーの指示の時だけ。ただし箱の種類・札の鍵・保存の持ち物を足した時の保存→開き直しの確かめ (`sim-rules-recipe.md` D8、旧 S-104h) と、エンジンの挙動か木の分け方を変えた時の枝の突き合わせ (`sim-rules-view.md` G1、旧 S-210) は指示を待たず先に回す。
6. 同じ commit で話の紙の行 (コードの列) を直す。
7. 紙の形 (原則の数・表の列とマス・使わない言葉・索引と古い番号の行き先) は commit の時に `scripts/check-sim-rules.mjs` が止める (流れは G-20 の字下げの行)。決まりを要らないにする時は索引の行を「要らない: 訳」にし、`scripts/sim-dict-dispo.tsv` にも 1 行 (数えは `node scripts/sim-dict-count.mjs`)。
8. 行の札 (box B) は表 `src/services/simulator/tree/tree-row-table.ts` が正 (12-03 段 1、オーナー「機械的に管理しようルールを全て」)。新しい行の種類・場面は表に足すと型が全部のマスを書かせる。今の動きで分かるマスは埋め、分からないマスは `ask` (スイッチ名つき) にして、作る前に見本帳 (開発版 `?page=sim-tree&rowbook=1`) でオーナーと決める。紙の B 節は `node scripts/sim-row-table.mjs` で作り (手で書かない)、なぜは表の ROW_NOTES の行に書く。表の外で札を作ると `scripts/check-sim-rows.mjs` が commit で止める (ask の残るスイッチは本番に入れられない)。前後で札が変わらないかは `scripts/_tree-rowtags-probe` で手元の木の全部の札を書き出して比べる。
9. コードのコメントは決まりを紙の行の名前 (`hand A1` の形) で指す。新しい S-xx・紙に無い行の名前を書くと、`scripts/sim-rule-map.mjs --check` が commit で止める (SR-10)。紙に「コード」○ の行を足したら、その決まりを動かすコードのコメントに行の名前を置く (無いと SR-11 で止まる。言葉だけの決まりは「コード」を 口)。行 → コードの場所は地図 `sim-map.md` (`node scripts/sim-rule-map.mjs --write` で作る。12-03 段 2)。

## 残っている仮・未決 (旧 ⑦)
旧 ⑦ の R1〜R15 は 12-02 に全部「済み」か「閉じた」(R13・R15 は決め D1 で閉じた)。中身は全文の写しの ⑦。今の未決は各話の紙の「食い違い」の表と `docs/org/simulator/todo.md`。

## 番号の索引 (古い番号 → 今の行き先。中身は行き先の紙が正)
| 番号 | 古い題 | 行き先 (話の紙と例外の行) |
|---|---|---|
| S-33n | ツリーの MOD はネームドとネームレスの 2 本 (2 本の入口) | → sim-rules-box A0・sim-rules-box A1・sim-rules-box A2・sim-rules-box A4 ほか |
| S-33n2 | ネームドの見せ方 | → sim-rules-box B1・sim-rules-box B2・sim-rules-box B3・sim-rules-box B6 ほか |
| S-33n3 | ネームドの数え (印あり / 印なし) と ☑ の既定 | → sim-rules-box C1・sim-rules-box C2・sim-rules-box C3 |
| S-33n4 | ネームドの箱の分け方・戻り / まとめ | → sim-rules-box B11・sim-rules-box D1・sim-rules-box D2 |
| S-33n5 | ネームドの消える手と 100 人回し | → sim-rules-box C3・sim-rules-box C4・sim-rules-box C5・sim-rules-box C6 ほか |
| S-33n6 | ネームドの決め済みの例外 (この 2 つだけ) | → sim-rules-box A3・sim-rules-box A6・sim-rules-box B12 |
| S-27h | 印なしのネームドは「外れ MOD」と書かず名前 + 「消えてもいい」 (→ ネー | 要らない: 指すだけ。中身は S-33n2 (ネームドの見せ方)・S-33n7 (外れ MOD) に畳んだ |
| S-33e3 | 人が選んだ狙いと同じ系統の MOD・ネームド (→ ネームドルール) | 要らない: 指すだけ。中身は S-33n・S-33n2〜n4・S-33n6・S-33n8 に畳んだ (⑥ の simFamily は本番に出し済み = box SG-04) |
| S-33n9 | ネームド / ネームレスの札の表 (表 1 枚) | → sim-rules-box B1・sim-rules-box B2・sim-rules-box B3・sim-rules-box B4 ほか |
| S-33n7 | ネームレスの見せ方 | → sim-rules-box A5・sim-rules-box B4・sim-rules-box B5 |
| S-33n8 | ネームレスの数え・☑・箱・消える手・回し | → sim-rules-box A2・sim-rules-box C7・sim-rules-box C8・sim-rules-box D2 |
| S-01 | 流れは 4 段 | → sim-rules-start A0 |
| S-01b | β (12-12 に外した) | → sim-rules-start A1 |
| S-01c | アイテムレベルは「適正」か打った数 | → sim-rules-start C1・sim-rules-start C4 |
| S-01d | 適正は狙いの MOD の一番上の段まで・打った数ならその数までの段だけ出す | → sim-rules-start C1・sim-rules-start C2・sim-rules-start C3・sim-rules-start C5 |
| S-02 | 白紙はベース選びから | → sim-rules-start B1・sim-rules-start B2・sim-rules-start B3・sim-rules-start B4 ほか |
| S-02b | 白紙はいつも 2 回押し | → sim-rules-start B7 |
| S-03 | 作りかけの木が消える・ページを離れる時は「保存せずに終了しますか」 | → sim-rules-start B8 |
| S-03c | 人のレシピは見ただけなら聞かない | → sim-rules-start B9・sim-rules-start B10 |
| S-04 | 完成の狙いは「その段以上」・候補の上限は S-04c | → sim-rules-start E1 |
| S-04b | 枠を増やす MOD も完成の狙いにできる・枠の数はエンジン | → sim-rules-start E2 |
| S-04c | 完成の狙いは全部カードの中・カードの行 = ツリーで選べる狙い・上限は付け方ごと | → sim-rules-start E3 |
| S-05 | 完成は人が始める | → sim-rules-end B3・sim-rules-end C1・sim-rules-end E1 |
| S-05b | 回しの口: 完成の箱に着いた品を外から確かめる | → sim-rules-start A6 |
| S-05c | 回しの口: 箱ごとの乱数の列 (perBox) | → sim-rules-start A7 |
| S-06 | ベースを替えると狙いを読み替える | → sim-rules-start C6・sim-rules-start C7 |
| S-07 | エミュから来る | → sim-rules-start C8 |
| S-08 | 貼り付けで取り込む | → sim-rules-start D1 |
| S-08e | 取り込みは付いている MOD をそのまま・ルーンは使用ルーンへ | → sim-rules-start D2・sim-rules-start D3 |
| S-08f | 聖別の品の値は倍率の幅で段に当てる | → sim-rules-start D4 |
| S-08g | ルーンの池の MOD はそのルーンの MOD として読み、ルーンは使用ルーンへ | → sim-rules-start D3 |
| S-08h | 2 行以上で 1 つの MOD は行を束ねて全部の値で段を探す | → sim-rules-start D5 |
| S-08h2 | 2 行で 1 つのエッセンス / 合金も読む | → sim-rules-start D5 |
| S-08i | 貼った文と読んだ結果を組で残す | → sim-rules-start D9 |
| S-08j | 創生の樹などドロップ限定の MOD も取り込む | → sim-rules-start D7 |
| S-08j2 | 創生の樹の MOD は「ふつう」で始まりに付ける (スイッチ genesisSt | → sim-rules-start D7・sim-rules-start E6・sim-rules-start H5 |
| S-08k | 貼った暗黙の値はそのまま | → sim-rules-start D8 |
| S-08l | 単体の元素耐性の重ねも読む | → sim-rules-start D6 |
| S-09 | タブは別々の木 | → sim-rules-start A3 |
| S-09b | 開いているレシピもタブごと | → sim-rules-start A4 |
| S-09c | 替えたタブの木は作り直さない | → sim-rules-start A5 |
| S-09c2 | 木の面を動かしても中身を作り直さない | → sim-rules-start A5 |
| S-10 | ✦ = 固定してよい印 | → sim-rules-start F1 |
| S-10b | 「付ける」は 1 つ・付け方は 3 つ | → sim-rules-start E4・sim-rules-start E5 |
| S-10c | MOD 0 個では進めない | → sim-rules-start A2 |
| S-10e | 見本の MOD はツリーで狙いにできる、の注意書き | → sim-rules-start E7 |
| S-10f | 完成形の段を選び直す (ティア調整) | → sim-rules-start E11・sim-rules-start E12・sim-rules-start E13 |
| S-10f2 | 一度下げた段を上げ直せる | → sim-rules-start C3・sim-rules-start E11・sim-rules-start E12・sim-rules-start E13 |
| S-10g | フラクチャー予定の MOD を ✦ 側 / 普通側の 2 行で決める | → sim-rules-start E14 |
| S-10h | 火・冷気・雷の耐性は「いずれかの元素耐性」1 行で狙う | → sim-rules-start E8・sim-rules-start E9・sim-rules-start E10・sim-rules-start F2 |
| S-10h2 | 「いずれか」の当たりは付いたその元素耐性に結ぶ | → sim-rules-start H9 |
| S-10h3 | 単体の行を出さない口 | → sim-rules-start E15 |
| S-11 | ✦ は何個でも | → sim-rules-start F3 |
| S-11b | 固定された MOD が違えば別の箱 | → sim-rules-box E11・sim-rules-box E12 |
| S-11c | 複数フラクチャーの完成形のカード | → sim-rules-start F4 |
| S-12 | スタートの形は印で決まる | → sim-rules-start H1・sim-rules-start H2・sim-rules-start H3・sim-rules-start H8 |
| S-12f | シミュではジュエルを選べない・前のジュエルの木は開かない | → sim-rules-start C9 |
| S-12c | スタートの ＋MOD の格は数と側で決める | → sim-rules-start H5 |
| S-12d | マジックになる形はマジック / レアを選べる | → sim-rules-start H6 |
| S-12e | スタートに外れ MOD も付けられる | → sim-rules-start H1・sim-rules-start H7 |
| S-12g | スタートの箱は縮めても「ベース」と「＋MOD」を出す | → sim-rules-start H3・sim-rules-start H4 |
| S-13 | 始め方の窓 (決めた → ツリーへ) | → sim-rules-start F5・sim-rules-start F6・sim-rules-start F7 |
| S-13d | 「白ベースから」を「ベースの始め方を選ぶ」に | → sim-rules-start H10・sim-rules-start H11・sim-rules-start H12・sim-rules-start H13 |
| S-13b | フラクチャー無しの木はフラクチャーのオーブを打たせない | → sim-rules-start F10 |
| S-14 | ✦ を付けて始めるのを勧める | → sim-rules-start F5・sim-rules-start F8 |
| S-14b | 見出し「フラクチャー設定」と注意書き 1 か所 | → sim-rules-start F5 |
| S-15 | 最初の完成形の窓はフラクチャーの設定を答えるまで閉じない | → sim-rules-start F9 |
| S-200 | 組む作り = 挙動どおりの枝・配置の箱・代表の品 1 個 | → sim-rules-hand A4・sim-rules-hand B0・sim-rules-hand B1・sim-rules-hand B2 ほか |
| S-20 | 打つ手はゲームどおり自由 | → sim-rules-hand A0・sim-rules-hand A1・sim-rules-hand A3 |
| S-20c | 腐食のお告げは木の棚に出さない | → sim-rules-hand A1 |
| S-20d | 木に錬金の道を置かない | → sim-rules-hand A1・sim-rules-hand A2 |
| S-21 | 起こりうる結果を全部箱で出す | → sim-rules-hand B0・sim-rules-hand B5・sim-rules-hand B6・sim-rules-hand B7 ほか |
| S-21a | 枝に分けられない手で狙いが消えうる時は「狙いが消えた」を足す | → sim-rules-hand B8 |
| S-21b2 | 偶然付いた狙いで形の合わない人は予期せぬ狙い MOD で止めて作り直す | → sim-rules-hand C6・sim-rules-hand C7 |
| S-22 | ☑ の物だけが当たり | → sim-rules-hand C0・sim-rules-hand C3 |
| S-22b | ☑ を選ぶ手の結果は「持っている狙い + この手の ☑」だけで見る | → sim-rules-hand C2・sim-rules-hand C3 |
| S-22c | 狙う MOD の欄は完成形の狙いを必ず全部並べる | → sim-rules-hand C11 |
| S-22d | 1 手で狙いが 2 つ以上付く手は「2 つとも付いた」の箱 | → sim-rules-hand C8 |
| S-22d2 | 2 つ狙いの片方だけ当たりは外れの道 (S-22d ②) | → sim-rules-hand C9 |
| S-22e | 手の窓の狙う MOD は 3 段 | → sim-rules-hand C12・sim-rules-hand H1 |
| S-22f | カオススパムまでスキップ | → sim-rules-hand A7 |
| S-22h | 繰り返し狙える・複数選べる、を字で見せる | → sim-rules-hand C13 |
| S-23 | 手の窓の既定は狙い無し | → sim-rules-hand C4・sim-rules-hand C5 |
| S-24 | 当たりの箱は MOD ごと | → sim-rules-hand B16・sim-rules-hand C1 |
| S-25 | 狙いが当たるまでの手は作らない | → sim-rules-hand A4 |
| S-26 | 特別な手を足さない | → sim-rules-hand A0 |
| S-27 | 消去の残したい MOD | → sim-rules-hand D0・sim-rules-hand D2・sim-rules-hand D4・sim-rules-hand D5 ほか |
| S-27b | 消去の残したい MOD の候補は消えうる MOD だけ | → sim-rules-hand D1・sim-rules-hand D6 |
| S-27c | 残したい MOD の段は完成形の段 | → sim-rules-hand D13 |
| S-27d | 消える手は全部「残したい MOD」で見る (消去と同じ見方。光のお告げの消去だけ | → sim-rules-hand D0・sim-rules-hand D2・sim-rules-hand D4・sim-rules-hand D6 ほか |
| S-27e | この手で消えない MOD は自動で残したい MOD | → sim-rules-hand D7・sim-rules-hand D8 |
| S-27e2 | 削減で消えないかは外れも入れた一番低い MOD レベルで見る | → sim-rules-hand D2・sim-rules-hand D9 |
| S-27f | 候補が 1 つの消える手も、消えない狙いを ☑ 固定で見せる | → sim-rules-hand D7 |
| S-27g | 同じ MOD が 2 つ並んだ品の残したい MOD は ①② で分けて選ぶ | → sim-rules-hand D14 |
| S-27i | 候補 1 つの消える手は窓でネームドを全部 ☑ したのと同じ | → sim-rules-hand D3・sim-rules-hand D4 |
| S-28f | 消去もほかの手と同じ決まり 1 本 | → sim-rules-hand D0・sim-rules-hand D3・sim-rules-hand D16 |
| S-28g | 消去は同じ枠か MOD 1 つまで続け、消去だけの段は札に畳む | → sim-rules-end D12 |
| S-28n | 消去は最後の一手まで自動で戻す・戻る枝と先に進む枝を分けて描く・④ 戻る枝はどの手でも箱で描く (消去以外も) | → sim-rules-end A1・sim-rules-end D12 |
| S-29 | エッセンスの結果 | → sim-rules-hand C3・sim-rules-hand G1・sim-rules-hand G4 |
| S-30b | 上限を溢れた狙いは束 (上限はエンジンの決まり) | → sim-rules-hand E25 |
| S-30c | 棚で打てない訳を 1 行 | 要らない: U-13 を指すだけの行 (決まりの正は U-13。紙 sim-rules-hand の A5 に U-13 で残した) |
| S-30e | 猿と枝の突き合わせの棚は画面の棚と同じ並び | → sim-rules-hand A6 |
| S-31 | 品質 | → sim-rules-hand E1・sim-rules-hand E2 |
| S-31b | カタリストの手 (品質の上限まで繰り返し打つ 1 手) | → sim-rules-hand E3 |
| S-31i | 完成形の品質の狙いは決めない | → sim-rules-hand E1 |
| S-31j | カタリストの通り抜けの段の見え方 | → sim-rules-hand E3 |
| S-31e | ルーンの手は確定の 1 箱 | → sim-rules-hand E0・sim-rules-hand E4・sim-rules-hand E5 |
| S-31f | ルーンはカードのソケットに置く | → sim-rules-hand E4 |
| S-31h | 耐性のフラックスは確定の 1 箱 | → sim-rules-hand E0・sim-rules-hand E6 |
| S-31g | 完成形の使用ルーン (最大 6) | → sim-rules-hand E20 |
| S-31k | 完成形に耐性フラックスの適用を置く (案 A) | → sim-rules-hand E23・sim-rules-hand E24 |
| S-31g2 | 完成形の札の下の「◇ ルーン (自動)」の行は出さない | → sim-rules-hand E21 |
| S-31g3 | 完成形の自動のルーン・使用ルーンはベースの規格外のソケットの数 (E-76a)  | → sim-rules-hand E22 |
| S-39 | ヒネコラの髪束の予見 | → sim-rules-hand E7・sim-rules-hand E8・sim-rules-hand E9・sim-rules-hand E10 ほか |
| S-39b | 狙いの候補は全部の手で、付く狙いだけ | → sim-rules-hand C10 |
| S-202 | 神のオーブの手 = 目標の数値の以上 / 未満の 2 枝 | → sim-rules-hand E14・sim-rules-hand E15・sim-rules-hand E16・sim-rules-hand E17 ほか |
| S-32 | 骨の手は「発現 / 未発現」の 2 択 (☑ の有る無し) | → sim-rules-hand F0・sim-rules-hand F1・sim-rules-hand F2・sim-rules-hand F3 ほか |
| S-32b | 発現の MOD は何個でも選ぶ (PC も) | → sim-rules-hand F10 |
| S-32c | 発現で選ぶ MOD は窓で続けて選び、タグで並べる | → sim-rules-hand F10 |
| S-32d | 発現の札の説明・段を選んでも表を閉じない・「決定」 | → sim-rules-hand F0・sim-rules-hand F7・sim-rules-hand F10・sim-rules-hand F11 |
| S-33 | 置き石 | → sim-rules-hand F13 |
| S-33f | 普通の手でも狙いの MOD を足せる | → sim-rules-hand C14 |
| S-35 | 未発現がある間 | → sim-rules-hand F3・sim-rules-hand F5・sim-rules-hand F6 |
| S-36 | 満杯の側の骨 (E-61) | → sim-rules-hand F8 |
| S-37 | 手の名前 | → sim-rules-hand F2・sim-rules-hand F9 |
| S-38 | 発現の MOD の窓はエミュの MOD 一覧の窓と同じ | → sim-rules-hand F4・sim-rules-hand F12 |
| S-38b | スマホの発現の手は一覧で選ぶ | → sim-rules-hand F12 |
| S-38c | 段の ☑ は上の段まで選び、1 つずつ外せる | → sim-rules-hand C15 |
| S-33c | 完成形に無いエッセンスの MOD はネームド (付いた時に印あり、残したい MO | → sim-rules-hand G2 |
| S-33d | 無限のエッセンスは付けたい能力値を選べる | → sim-rules-hand G3 |
| S-33e | 予測不可の束・「打てない」の枝の無い形でエッセンス / 合金と同じ系統の MOD | → sim-rules-hand G10・sim-rules-hand G11 |
| S-33e2 | エッセンス / 合金を打つ箱で、来た品の同じ系統の MOD を見て「打てない」の | → sim-rules-end A10・sim-rules-end D10・sim-rules-end E6・sim-rules-hand G5 ほか |
| S-33g | 狙いが前の手で低いティアで付いていた人は予期せぬ狙い MOD で止まる | → sim-rules-hand G12・sim-rules-hand G13・sim-rules-hand G14 |
| S-33h | 冒涜・発現の窓で選んだ MOD は完成形に同じ MOD があっても置き石 | → sim-rules-hand F14 |
| S-40 | ✦ の無い木でもフラクチャーを打てる | → sim-rules-hand H1 |
| S-41 | 乱数のフラクチャーの ☑ | → sim-rules-hand H2・sim-rules-hand H4・sim-rules-hand H5 |
| S-41b | フラクチャーの外れは木に出さず失敗・費用は 3 倍 | → sim-rules-hand H3・sim-rules-hand H4・sim-rules-hand H9 |
| S-41c | フラクチャーの手の ☑ は既定で狙いに付ける | → sim-rules-hand H2 |
| S-42 | ✦ の木のフラクチャー | → sim-rules-hand H6 |
| S-43a | ✦ の印のある木の確定フラクチャー | → sim-rules-hand H7・sim-rules-hand H8・sim-rules-hand H9・1.0 の数は sim-rules-hand H10a |
| S-44 | 4 MOD を買う道の費用 | → sim-rules-hand H10・sim-rules-hand H10a・sim-rules-hand H10b |
| S-44b | 始まりの箱のベースの値段の自動の比べ | → sim-rules-hand H11 |
| S-45 | 外れが固定された枝 | → sim-rules-hand H12 |
| S-50 | 同じ中身の箱へ自動でつなぐ | → sim-rules-end A9・sim-rules-end D1・sim-rules-end D8 |
| S-50e | 同じ中身の箱へはいつも自動で戻す | → sim-rules-end A2・sim-rules-end D1・sim-rules-end D7 |
| S-50f | 同じ中身の候補の決め手は木の並び | → sim-rules-end D1 |
| S-50h | 手の無い箱への自動の ↩ が鎖になったら選び直す | → sim-rules-end D2 |
| S-50b | 判定は 2 つだけ | → sim-rules-box A0 |
| S-50c | 品質の違う箱への戻りは札に訳を足す | → sim-rules-box F8 |
| S-51 | 同じ手なら戻る | → sim-rules-end D3 |
| S-51b | 開いた時の組み直しでも同じ手なら戻る | → sim-rules-end D3 |
| S-51c | 同じ枠・同じ手が 2 つなら木の並びで前の方が幹 | → sim-rules-end D4 |
| S-51d | 同じ中身は木に 1 箱 (まとめる / まとめないの正は下の表) | → sim-rules-end D4 |
| S-51d3 | 発現のさせ方の違う骨の手は別の手 (組んだ木と開き直した木を同じに) | → sim-rules-box E9 |
| S-51e | 幹はいつも浅い段 | → sim-rules-end D4 |
| S-51g | 同じ中身の品は木に 1 回だけ描く | → sim-rules-box F5・sim-rules-box F6・sim-rules-box F7 |
| S-51h | 同じ中身の当たりの完成の箱は木に 1 つ | → sim-rules-end C5 |
| S-52b | 人が選ぶ「まとめる」「戻り先を選ぶ」は無い、戻り先はいつも自動の 1 つ | → sim-rules-end D5 |
| S-53 | 失敗 (ここで終わり) | → sim-rules-end B5・sim-rules-end B6・sim-rules-end B7・sim-rules-end B8 ほか |
| S-54 | 完成 | → sim-rules-end B1・sim-rules-end B2・sim-rules-end B3・sim-rules-end B10 ほか |
| S-54b | 完成・失敗の箱からは伸ばさない | → sim-rules-end B9 |
| S-55 | 作り直し・買い直しの道は作らない | → sim-rules-box F9 |
| S-56 | 箱の × | → sim-rules-box H1 |
| S-57 | 付けた手を変える | → sim-rules-box H2・sim-rules-box H3・sim-rules-box H4 |
| S-57b | 持った時の消える候補 (エッセンスも) | → sim-rules-box B16 |
| S-57d2 | 格だけ替えた時は木を残し、残した下も数え直す (S-57 の例外) | → sim-rules-box H5・sim-rules-box H6 |
| S-59 | 前の版の骨の手を開いた時 | → sim-rules-box H7 |
| S-205 | 完成形は指標・品質は % で分けない | → sim-rules-box D5・sim-rules-box H9 |
| S-60 | 箱の中身 = 箱に描いている物 | → sim-rules-box A0・sim-rules-box C1・sim-rules-box D1・sim-rules-box D4 |
| S-60b | ソケットは枠に入れる、ルーンはルーンの手の箱だけ (S-60g3)、品質は見ない (1.0 でブリーチの例外をやめた) | → sim-rules-box D5・sim-rules-box D8 |
| S-60d | 「1 品 1 つ」の手の箱へは、その種類の外れの数も合わせる | → sim-rules-box D9・sim-rules-box D10 |
| S-60e | 中身の比べ = 狙いの組 + 側ごとの外れの数 + 未発現の数 | → sim-rules-box C9・sim-rules-box D1・sim-rules-box D2・sim-rules-box D7 ほか |
| S-60e2 | 枝も外れの付き方で分ける | → sim-rules-box E3・sim-rules-box E4 |
| S-60f | 戻り先の手が打てない箱へは自動でつながない・最終チェックで止まりに出す | → sim-rules-end A10・sim-rules-end D6 |
| S-60g2 | まとめた失敗の箱の見本はルーンの付いた人を先に | → sim-rules-box D12 |
| S-60g3 | ルーンはルーンを刺す手の箱との比べでだけ見る | → sim-rules-box D7 |
| S-74 | 箱の見本 = その箱までの道だけで決める | → sim-rules-box D11 |
| S-61 | ✦ は側で数える | → sim-rules-box D3 |
| S-64 | 回す時の行き先 (人と箱) | → sim-rules-end E3・sim-rules-end E4・sim-rules-end E5 |
| S-65 | 外れの結果は側で分ける | → sim-rules-box B15・sim-rules-box E1・sim-rules-box E10 |
| S-65b | 枝は 1 手の後の次の MOD 群で分ける (全部の手) | → sim-rules-box E1・sim-rules-box E2・sim-rules-box G6 |
| S-65b2 | 完成形に無い印ありのネームドが消えた枝は分ける | → sim-rules-box E5・sim-rules-box E6・sim-rules-box E8 |
| S-65c | 削減の手前の枠 = 外れの MOD レベルで「低い・同じ・高い」 (項は 割る・ | → sim-rules-box G1・sim-rules-box G2・sim-rules-box G3・sim-rules-box G4 ほか |
| S-65c2 | 枠に割った直後の数え直しは手を置いた形で | → sim-rules-box G8 |
| S-65c3 | 開き直した枠の見本は保存の例を先に | → sim-rules-box G19 |
| S-65c4 | 削減の手を消す・打ち直す前に一言 | → sim-rules-box G13 |
| S-65c5 | 削減の手をまとめてやめる入口 2 つ | → sim-rules-box G14 |
| S-65c6 | 外れの差し替えは、その外れを付けた手の段の下限以上 | → sim-rules-box G6 |
| S-65c7 | 削減は 1 つの決まり (側のお告げでも同じ)、帯の比べる相手は帯で 1 つ | → sim-rules-box G3 |
| S-65c8 | 開き直しても削減の結果の箱は手を置いた時と同じ | → sim-rules-box G19 |
| S-65c9 | 削減の手前の枠の比べる相手の札は行き先で出す | → sim-rules-box G16 |
| S-65c10 | 外れどうしは枝を分けない (乱数で分けるスイッチ whittleJunkPair は 12-03 にやめた) | → sim-rules-box G7 |
| S-65d | 外れの箱の題は付いた側 | → sim-rules-box B13・sim-rules-box B14 |
| S-65e | 当たりも打った後の側の形で分ける | → sim-rules-box B15・sim-rules-box E7・sim-rules-box E8 |
| S-66 | まだ手の無い同じ形の箱もまとめる | → sim-rules-box F1・sim-rules-box F2・sim-rules-box F3・sim-rules-box F4 |
| S-67 | 木の前提を変えたら木はスタートだけに | → sim-rules-box H8 |
| S-67b | 木を消す確かめの帯の間はほかを暗く | → sim-rules-box H8 |
| S-70 | 100 人回す・最終チェック | → sim-rules-run A0・sim-rules-run A1・sim-rules-run A2・sim-rules-run C7 |
| S-70b | 回す前の結果の文は言葉で | → sim-rules-run A3・sim-rules-run A4 |
| S-70c | 外から持たせる種と値段 | → sim-rules-run C8・sim-rules-run C9 |
| S-70d | 100 人回しのまとめの言葉とフラクチャーの内訳 | → sim-rules-run D1・sim-rules-run D2 |
| S-70e | 100 人回し・試走 (10 人回し) の中止・結果は隠さない | → sim-rules-run C1・sim-rules-run C2・sim-rules-run C3・sim-rules-run C4 |
| S-71 | 上限 | → sim-rules-run C6 |
| S-71b | 結果を変えずに軽くする | → sim-rules-run F11 |
| S-71b2 | 合流の線は落ち着いてから 1 回・乗せた時だけ光る線は乗せた時に引く・道探しは区 | → sim-rules-run F11 |
| S-71b3 | 縮めたらスタートの箱のボタンを出さない | → sim-rules-run F10 |
| S-71e | 手を変える時に木全部を組み直さない | → sim-rules-run F11 |
| S-71g | 同じ枠が効かない箱を減らす | → sim-rules-run E5 |
| S-71h | 「付かない」は着く品の幅で決める | 要らない: オーナー 12-03: 「付かない」の知らせは今のコードが作らない。設計図から外す (sim-rules-end SG-03) |
| S-71i | 普段の 100 人回し・試走を手分けして回す | → sim-rules-run C10・sim-rules-run C11 |
| S-72 | 止まり・失敗・沼った場所を分けて出す | → sim-rules-run D5・sim-rules-run D6・sim-rules-run D7・sim-rules-run D8 |
| S-72c | 1 人目の挑戦 | → sim-rules-end E2 |
| S-72d | 1 人目の歩きは出さない (S-72d2) | 要らない: S-72d2 と同じ (1 人目の歩きを出さない)。経緯だけ |
| S-72d2 | 1 人目無しのヨーイドン (S-72d の歩きを出さない) | → sim-rules-run C5 |
| S-72e | 止まりの欄は「どの箱 → 原因 → 予期せぬか木の不具合か」 | → sim-rules-run D9 |
| S-72h | 止まり (ツリーの不具合) もカードに・押すとその箱へ・不具合はカードから要望へ | → sim-rules-run D10・sim-rules-run D11・sim-rules-run D12・sim-rules-run D13 |
| S-72f | 止まりの札の小窓は 1 行 | → sim-rules-run D14・sim-rules-run D15 |
| S-72g | 完成率が低い訳 | → sim-rules-run D3・sim-rules-run D4 |
| S-73 | 精査 (最終チェック、S-70) | → sim-rules-run B1 |
| S-75 | 値段は手入力 + 取引所で探すボタン | → sim-rules-run D17 |
| S-75c | 取引所で探すはスタートの品のレアリティで | → sim-rules-run D18 |
| S-75b | 割合・費用は目安の札 (U-18) | → sim-rules-run D16 |
| S-77 | 足りない所 (未定) の数え方 | 要らない: オーナー 12-03: 「完成にしていない」の知らせは今のコードが作らない。設計図から外す (sim-rules-end SG-03) |
| S-201 | 整理はいつも自動・最終チェックに木のチェック | → sim-rules-end A11 |
| S-201b | 印の付いた終わりの箱には「中身の違う形の人が着く」を出さない | → sim-rules-run B2 |
| S-201c | 「中身の違う形の人が着く」は箱をつなぐ時と同じ比べで見る | → sim-rules-run B3 |
| S-201d | 最終チェックで刺し忘れのルーンに気づく・入れるか聞く | → sim-rules-run B6・sim-rules-run B7・sim-rules-run B8 |
| S-201e | 狙い無しのカオスは要確認 | → sim-rules-run B5 |
| S-201f | 下に手のある箱に中身の違う形の人が着く時は合格を止める | → sim-rules-run B4 |
| S-201g | 最終チェックで分かる止まりは全部要確認・通る道を照らす | → sim-rules-end A11 |
| S-190 | 流れ | → sim-rules-run A0 |
| S-191 | 外れの道はグレーにしない | → sim-rules-end A3 |
| S-192 | ボタンの状態 (最終チェックのボタン 1 つが切り替わる) | → sim-rules-end A7 |
| S-190b | 外れの道も同じ枠なら手を決めたその場で自動の ↩ | → sim-rules-end D1 |
| S-190c | 最終チェックの続きは押し直さない | → sim-rules-run A5 |
| S-190d | 兄弟枠 = 初めて手を置いた時に同じ手を写し、理想手の道の箱で決め直したら兄弟も | → sim-rules-run E6・sim-rules-run E7・sim-rules-run E8・sim-rules-run E9 ほか |
| S-190d2 | 削減の手前の枠は兄弟枠に入れない | → sim-rules-run E14 |
| S-193 | 整理がする事 | → sim-rules-run E1・sim-rules-run E2・sim-rules-run E3 |
| S-194 | 同じ枠の基準を 1 つに | → sim-rules-run E4 |
| S-196 | 開いた時 | → sim-rules-run A10・sim-rules-run E3・sim-rules-run F1・sim-rules-run F3 ほか |
| S-196b | 写しの無い古い木も今の形で開く | → sim-rules-run F2 |
| S-196c | 大きく変わる 1 つ戻す・やり直しは箱を段ごとに順に出す | → sim-rules-run F7 |
| S-196d | 木を描く 1 回の中で見本の配置の鍵は 1 回 | → sim-rules-run F11 |
| S-196e | 読み込み中は「レシピ読み込み中…」の窓だけ | → sim-rules-run F3 |
| S-196f | 共有 URL は読み終えるまで「読み込み中」 | → sim-rules-run F5 |
| S-196f2 | 共有 URL で開いた時は最初から木が入るまで画面全体を「読み込み中」 | → sim-rules-run F6 |
| S-196g | レシピを開いた直後の 1 つ戻すは今のレシピも戻す | → sim-rules-run F8 |
| S-196h | 配置を作る 1 回の中で狙いの組と木の族は 1 回 | → sim-rules-run F11 |
| S-196i | 木を描く 1 回の中で畳み・隠す箱・深さは 1 回 | → sim-rules-run F11 |
| S-196j | 見本の配置は前と同じ段の答えを使う | → sim-rules-run F11 |
| S-196k | 読み込み中は回る輪を先に描いてから固まる | → sim-rules-run F4 |
| S-196l | 結果の箱の洗い出しは同じ中身の見本を 1 回だけ分ける (軽さ) | → sim-rules-run F11 |
| S-197 | スマホ | → sim-rules-run A11 |
| S-198 | 完成の後の案内 | → sim-rules-run A6・sim-rules-run A7・sim-rules-run A8・sim-rules-run A9 ほか |
| S-78 | 右の列の完成形の窓は 1.2 倍 | → sim-rules-view A0 |
| S-78b | レシピの小窓 (帯の名前を押す) は帯・画面の端にかぶらない | → sim-rules-view A12・sim-rules-view A12b・sim-rules-view A12c |
| S-78c | 完成形の札は送り棒を出さず全部見せる | → sim-rules-view A0 |
| S-78d | 右の列は木の板の上まで | → sim-rules-view A1 |
| S-78e | 完成形の札にベースの札を出さず、ティア調整は札の頭の右 | → sim-rules-view A4 |
| S-78f | 右の列はデイリーの欄と同じ幅・ミニマップは最初は閉じる | → sim-rules-view A2・sim-rules-view A3 |
| S-78f2 | 右の列の幅の数 | → sim-rules-view A2 |
| S-78f3 | 倍率の道具はミニマップに重ねない・覚えは新しい鍵で閉じた形から | → sim-rules-view A3 |
| S-78g | 完成形の札の小さい字に下限 | → sim-rules-view A5 |
| S-78h | 完成形の札の段の札は枠の左ぎりぎり・MOD の文の欄を広く | → sim-rules-view A6 |
| S-79 | ティアの言葉 | → sim-rules-view C4 |
| S-80 | 日本語と挙動が合う | → sim-rules-view C0・sim-rules-view C3 |
| S-80c | 箱の頭の札は目立たせる | → sim-rules-view C5 |
| S-81 | 箱の表示はその箱の見本と、その箱を作った手だけから | → sim-rules-view C0・sim-rules-view C1・sim-rules-view C2 |
| S-81b | 結果の箱に刺さったルーンを絵で | → sim-rules-view C6 |
| S-82 | 外れの側の箱の行 (ネームド / ネームレス) | → sim-rules-view C7・sim-rules-view C8 |
| S-82b | 外れ MOD の行は段の数を出さない (→ ネームレスルール S-33n7) | → sim-rules-view C7 |
| S-83 | 消去の残したい MOD の欄 | → sim-rules-view C8・sim-rules-view C9 |
| S-84 | 名前・絵はエンジン参照 | → sim-rules-view C10 |
| S-85 | 自動の打ち方の決まりは画面に文で出す | → sim-rules-view C0 |
| S-87 | 戻りの文 (場所ごとの形の正はここ) | → sim-rules-end D14・sim-rules-end D15・sim-rules-end D16 |
| S-87d | 戻ると進む | → sim-rules-end D16 |
| S-88 | ツリーの体験は妥協しない | → sim-rules-view G2 |
| S-89b | 未設定の印 (案 B、印は 1 つ) | → sim-rules-end A8 |
| S-89c | 組み終わった木ではスタートに印を付けない | → sim-rules-end A6 |
| S-03b | 保存した印は名前の横に残す | → sim-rules-view A13 |
| S-04d | 完成形の設定の留まる物は上端から 12px | → sim-rules-view E2 |
| S-08c | ベース選びの上の並び | → sim-rules-view E1 |
| S-10d | 完成形の窓の「決めた (ツリーへ)」は浮かせない | → sim-rules-view E3・sim-rules-view E4 |
| S-31d | 完成形のカードの見出し | → sim-rules-view A7 |
| S-199 | 回した後の札は箱の外 | → sim-rules-view C17 |
| S-199b | 回した後に通った道の線は出さない | → sim-rules-view C17・sim-rules-view C18 |
| S-94hx | 右の列は閉じられる | → sim-rules-view A8 |
| S-94hx2 | 狭い窓の右の列と手の窓 | → sim-rules-view A9・sim-rules-view A10 |
| S-94hy | 閉じると付与スキルを 1 行に | → sim-rules-view A11 |
| S-94i | 木の上の帯に全画面のボタンは置かない | → sim-rules-view B7 |
| S-94k | 木の上の帯は 2 行 | → sim-rules-view B1・sim-rules-view B8 |
| S-94k3 | 帯の並び (今の形はここ 1 か所) | → sim-rules-view B1・sim-rules-view B2・sim-rules-view B3・sim-rules-view B4 ほか |
| S-94m | 木の上の帯の 2 行目を詰める | → sim-rules-view B5 |
| S-94n | 木の上の帯「鍛冶場の火」(スイッチ simForge) | → sim-rules-view B6・sim-rules-view B8 |
| S-39c | 「狙いが消えた」の箱の色は草色 | → sim-rules-view C11 |
| S-28i | 消去の続きを畳む (描く所だけ。消去を置いた箱の手の札「展開」(n が 2 以上 | → sim-rules-view D0・sim-rules-view D1・sim-rules-view D2・sim-rules-view D3 ほか |
| S-28h | ✦ の枝とカオスの続きも札に畳む | → sim-rules-view D0・sim-rules-view D9・sim-rules-view D10・sim-rules-view D11 ほか |
| S-142s | 指すだけの箱を畳む | → sim-rules-end A2 |
| S-142s2 | 手の札に付く札は全部札の下の枠に (PC の木) | → sim-rules-view C12・sim-rules-view C13 |
| S-142s3 | 箱の一番下の「→ 次の手」の行は出さない | → sim-rules-view C14・sim-rules-view C15・sim-rules-view C16 |
| S-142n | 完成を押すまで、手を決めていない外れの箱は隠す | → sim-rules-end A3 |
| S-142n2 | 隠した箱へは行き先の線を引かず、手の札は出す | → sim-rules-view D15 |
| S-142n4 | 完成の印が無い間は理想手の道の外を全部隠す | 要らない: 撤回済み (→ S-142n4b)。読み分けの 1 行だけ |
| S-142n4b | 完成の印が無くても組んだ枝はそのまま描く | → sim-rules-view D14 |
| S-142t | 理想手の道を 1 か所で決め、どの畳み・隠しにも入れない | → sim-rules-view D7・sim-rules-view D12 |
| S-146c | 消去の札から前の段へ戻る線は乗せた時だけ | → sim-rules-view D5・sim-rules-view D13 |
| S-146d | 下に行き先が無く ↩ だけの手の札は、乗せる前から札の下に戻り先を出す | → sim-rules-end D15・sim-rules-end D16 |
| S-28j | 外れの道で手で置いた消去の続きも畳む | → sim-rules-view D6・sim-rules-view D7 |
| S-28k | カオスの続きの札をやめる | → sim-rules-view D8 |
| S-147p | 木の外枠は描く箱だけで数える | → sim-rules-view D16 |
| S-92 | スマホは省略しない | → sim-rules-view F1 |
| S-94z | シミュはスマホ専用の UI を作らない | → sim-rules-view F0 |
| S-94 | シミュのスマホの木は S-94l | 要らない: S-94l・S-94l2 を指すだけ (中身は同じ) |
| S-94d | スマホのレシピの一覧 | → sim-rules-view F4 |
| S-94l | スマホの端末の木は横持ちの PC の画面 | → sim-rules-view F2 |
| S-94l2 | スマホの端末でもベース選びから木を作れる | → sim-rules-view F3 |
| S-94h | スマホは完成までの道から、詳細で全体図 | 要らない: 撤回済み (→ S-94l)。読み分けの 1 行だけ |
| S-210 | 枝の突き合わせ (木の決められた枝 ⇄ エンジンで打った結果、12-11 に台本ごと消した) | → sim-rules-view G1 |
| S-211 | 完成形をエミュで試す | → sim-rules-view G3・sim-rules-view G6 |
| S-211b | エミュで試すはソケットとルーンも載せる | → sim-rules-view G4 |
| S-211c | 完成形の札に出る物は全部そのままエミュに載せる | → sim-rules-view G5 |
| S-211d | 「いずれかの元素耐性」はエミュへ渡さない | → sim-rules-view G6 |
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
| S-28h2 | 重ねて隠した兄弟の枠の中の箱へ戻る ↩ (11-29) | → sim-rules-layout E10 |
| S-197x | ツリーの手の記録 (開発版だけ) | → sim-rules-recipe D7 |
| S-160 | カレンシーの手の枝は下の表が正 | → sim-rules-hand-table A0・sim-rules-hand-table A1・sim-rules-hand-table A2・sim-rules-hand-table A3 ほか |
| S-161 | 箱の比べに入れる物・入れない物 | → sim-rules-hand-table B0・sim-rules-hand-table B1・sim-rules-hand-table B2・sim-rules-hand-table B3 ほか |
