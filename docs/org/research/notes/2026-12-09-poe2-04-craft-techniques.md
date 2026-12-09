# PoE2 の 1.0 前のクラフトの小技 (外の世界の集め、2026-12-09)

頼み: YouTube「0.4 のクラフト技が 1.0 で使えるか」の素材。途中で絞り込み (コーディネーター): 基本の使い方は外し、決まりの穴・組み合わせを突いた「小技」(trick / hack / cheap way) だけ。1.0 での判定はしない。

## 先に: 版のずれ
- 頼みは「0.4 = 今のパッチ」だが、うちの記録 (notes/2026-10-22-poe2-current-version.md) では今は **0.5 系 (Return of the Ancients 0.5 / Forbidden Rites 0.5.5)**。0.4 は 2025-12 の The Last of the Druids (リーグ Fate of the Vaal)。外の小技の記事は 0.5〜0.5.5 の物が多いので、下は版を書き分けた。動画の題で「0.4」と言うなら確かめが要る (ブラックへ)。
- 合金・アストリッドの創造性・アルダーの遺産は 0.5 (Runes of Aldur) の品。

## 名前の照らし
`src/i18n/currency-hover-ja.json` の n で照らした (削減のお告げ・左側 / 右側の抹消のお告げ・左側 / 右側の結晶化のお告げ・左側 / 右側の消去のお告げ・光のお告げ・アビスの反響のお告げ・左手 / 右手のネクロマンシーのお告げ・アビスのエッセンス・強化のパーフェクトエッセンス・ブリーチのエッセンス・フラクチャーオーブ・ヒネコラの髪束・保存された鎖骨・保存された頭蓋骨・アストリッドの創造性・ルーンの合金・王権の合金・迅速の合金・触媒の高貴のお告げ・左側 / 右側の高貴なお告げ)。ベースの Absent Amulet・Portent Amulet・Dusk Ring はデータに無いので英語のまま。

**食い違い (決めない)**: データの結晶化のお告げの e は「次回使用するパーフェクトまたはコラプトエッセンスは…だけを取り除く」。外の記事 (iggm・poe2fun) は結晶化を **ブリーチのエッセンス・アビスのエッセンス** と組ませている。ezg は「アビスのエッセンスは側を選べないので結晶化が要る」とだけ書く。どちらが正しいかは engine.md の E-xx・poe2db で照らす事 (ジン部長の持ち物)。

## 小技 (要点と出どころ)
1. **枠の少ないベースで冒涜をやり直す (光のお告げ無し)**: Absent Amulet・Portent Amulet・Dusk Ring で、狙う側を「フラクチャー 1 + 冒涜 1」にしておき、外れた冒涜をその側に効くエッセンス / 合金 (ルーンの合金・王権の合金・ブリーチのエッセンス・強化のパーフェクトエッセンス、Dusk Ring は迅速の合金) で上書き → 保存された鎖骨でもう一度。ネクロマンシーのお告げで側を決める。出どころ: ezg 0.5.5 (https://www.ezg.com/blog/poe-2-0-5-5-desecration-guide-omen-of-light-bad-mods)、iggm 0.5.5 (https://www.iggm.com/news/poe-2-patch-0-5-5-absent-amulet-crafting-guide-how-to-get-spirit-skill-level)、mobalytics の abyss crafting (検索の抜き書き「光のお告げよりずっと安く冒涜の接頭を釣る」、本文は 403 で読めず https://mobalytics.gg/poe-2/guides/abyss-crafting)、動画 SaVeQ「Low Risk High reward Amulet craft | PoE2 0.5.5」(https://www.youtube.com/watch?v=mjaMYCYl-PI、字幕は取れていない = 時刻なし)。オーナーの例と同じ形。
2. **アビスのエッセンスの印を骨で未発現の冒涜にしてからフラクチャー (1/4 → 1/3)**: 4 MOD のレアにアビスのエッセンス (印が付く) → 骨で印を未発現の冒涜に → フラクチャーオーブ。印が見えたままフラクチャーしない (固定された印は変えられない)。出どころ: poe2fun (https://poe2fun.com/guides/secret-in-essence-of-the-abyssal)、mobalytics SSF の抜き書き「アビスのエッセンスで 1/3」(https://mobalytics.gg/poe-2/guides/ssf-crafting)、mobalytics のタリスマンの組みの抜き書き。リポの既知「骨で未発現の冒涜を 4 つ目に」の派生 (満杯の品から入る道)。
3. **アストリッドの創造性 + アビスのエッセンスの冒涜ループ**: 創造性を先に挿し、接頭の枠を空けて印を冒涜 → 外れたら左側の結晶化のお告げ + 接頭のパーフェクトエッセンスで消し → アビスのエッセンスで印を付け直し → 骨 …。印からの冒涜は段が高め (Lv33 以上と観測、版で変わり得ると本人)。出どころ: poe2fun (同上) のみ。ameblo の日本語の写しに「創造性 2 つ + 天上の合金 + 冒涜」の杖 (https://ameblo.jp/mvptkfjb/、日付なし)。
4. **削減のお告げは未発現の冒涜を Lv1 と数える**: 未発現の冒涜があると削減 + カオスはまずそれを消す。冒涜を「削減の的」にして他を守る / 光のお告げの代わりに冒涜を外す。出どころ: poe2wiki Whittling の抜き書き (https://www.poe2wiki.net/wiki/Whittling、本文は Anubis で読めず)。手順として書いた記事は見つからず = 1 つだけ。
5. **隔離 (isolation)**: 良い MOD をフラクチャーし、その側に残る 1 つを左側 / 右側の消去のお告げ + 消去のオーブで確定で消す。sirgog は「一番大事な上級の小技」と題す (https://mobalytics.gg/poe-2/profile/sirgog/guides/isolation-crafting-the-most-important-advanced-crafting-trick-to-learn、2025-09、本文 403)。switchblade 0.5 (https://www.switchbladegaming.com/path-of-exile-2/crafting-guide-4/)、domistae codex (https://domistae.github.io/poe2-leveling/poe2_crafting_codex.html)。
6. **パーフェクトエッセンスの消える MOD を 1 つに絞る**: 結晶化のお告げで側を決め、その側を「フラクチャー + 消したい 1 つ」にすれば消える MOD が確定。エッセンスの MOD は決まった側に乗るので、その側に空きを 1 つ残す。出どころ: domistae #4、vulkk 抜き書き。リポの既知「パーフェクトエッセンス + 結晶化」の派生。
7. **満杯の側でエッセンスの消える側を決める**: 6 MOD のレアでは、エッセンスの MOD の側から必ず 1 つ消える (例 コラプトのヒステリーのエッセンスで移動速度 → 接尾が消える)。出どころ: maxroll (https://maxroll.gg/poe2/resources/how-to-craft-in-path-of-exile-2、0.5.2、2026-06-17)。
8. **骨は 5 MOD 以下で使う**: 6 MOD に骨を使うとランダムに 1 つ消えて冒涜に替わる。空きを 1 つ残してから骨。出どころ: maxroll (同上)、domistae #3。
9. **アビスのエッセンスの側の失敗は付け直し**: 印は接頭か接尾かを使う時に選び、満杯の側を選ぶと失敗する → 空きのある側を引くまで付け直す。印は骨が最初に消す。出どころ: poe2wiki Essence_of_the_Abyss / Mark_of_the_Abyssal_Lord の抜き書き (本文は Anubis)。1 つだけ。
10. **触媒の高貴は左右の高貴と重ね、偉大なる高貴とは重ねない**: 品質の効きは最初の 1 つだけ。出どころ: maxroll (同上)、domistae #9、switchblade。リポの既知「触媒の高貴」の注意書き。
11. **ブリーチのエッセンスで品質 MOD → 品質を上げてから MOD を消す**: 品質 34% 超でスキル +3 → +4、その後 品質 MOD を削減のお告げ / 左側の抹消のお告げで消す。出どころ: iggm 0.5.5 のみ。リポの既知「ブリーチで品質を上げてからカオス」と同じ筋、出どころが 1 つ増えた。
12. **ヒネコラの髪束 1 つで何種類も見比べる**: 予見は見るだけでは減らず、アイテムを変えるまで残る → 高貴・カオス・神などを順にかざして良い物だけ使う。出どころ: timesaver 0.5.4 (https://timesaver.gg/blog/poe2-hinekoras-lock-guide)。「使ったら減る」と書く売り場の頁 (epiccarry) と食い違い。
13. **安く済ませる順番**: 戻せる安い手 (エッセンス・高貴・冒涜・消去) を先、フラクチャーは要らない MOD を消してから、神・コラプトは最後。出どころ: switchblade、domistae #8、timesaver の annulment の頁 (https://timesaver.gg/blog/poe2-orb-of-annulment-guide)。
14. **ジュエルに頭蓋骨を 4 回**: タイムレスジュエル (0.3) を神で振り直さず、保存された頭蓋骨を上限の 4 回使って 4 MOD に。出どころ: Mattjestic (https://mobalytics.gg/poe-2/profile/mattjestic-multiGaming/guides/new-0-3-timeless-jewel-4-mod-crafting-divine-printing-guide、0.3、2025-09-11)。0.5 の「冒涜は 1 つだけ」(domistae・パッチノート 0.5 の写し) で今も効くかは不明。

## 外した物 (基本の使い方・消えた物)
- 左右の高貴 / 消去 / ネクロマンシーのお告げ単体、アビスの反響のお告げ、光のお告げ + 消去、聖別 + 神 は基本の使い方なので表から外した。
- 均質化の高貴のお告げ: 0.4 で落ちなくなった (vulkk・domistae)。リコンビネーター: 0.5 で消えた (mobalytics 2026-05-29 の抜き書き)。腐敗のお告げで 6 冒涜: 0.5 の冒涜 1 つの決まりで死んだ (domistae)。

## 読めなかった所
- reddit は WebSearch に出ず、検索の JSON も止められた。mobalytics・vulkk・poe2wiki は 403 / Anubis で本文が読めず、検索の抜き書きだけ。字幕 (`pnpm subs`) はフックの裏回しの決まり (G-45) で今回は回していない。

## どの部に何が効くか
| 部 | 効く事 |
|---|---|
| ジン部長 (エミュ) | 小技 1・4・9 の決まり (合金 / エッセンスの消す MOD の選び方・削減が未発現の冒涜を Lv1 と数えるか・アビスのエッセンスの側の失敗) がエンジンで再現できるか。結晶化のお告げがパーフェクト以外のエッセンスに効くか (データ e と外の記事の食い違い) |
| 動画 | 上位 5 つの台本の素材。版のずれ (0.4 と 0.5) の言い方 |
| チュートリアル | 小技 1・5・6 は「消える MOD を 1 つに絞る」で 1 本のコースになる |
