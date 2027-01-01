/**
 * release-flags.ts — 本番に出していない物を隠すスイッチ (1 か所。2026-10-24 オーナー「今本番に出てるやつそっくり出す」、段取り docs/org/dev/notes/2026-10-24-main-release.md)。 (shared-ui U-71)
 * 本番のビルドでは切れていて、開発版 (preview:prod -- --dev の VITE_DEV_PREVIEW)・手元の dev サーバー (vite) では入る。
 * オーナーの OK が出た物は RELEASED に名前を足す 1 行で本番にも入る (revert で抜かない)。名前と中身の対応・commit は下の FLAGS の説明に。
 *   import { flag } from "../web/release-flags";   if (flag("tierClose")) { … 新しい動き … } else { … 本番の動き … }
 */

/** スイッチの名前 → 中身の表は release-flags-list.ts (11-21 に分けた。名前はそこへ 1 行足す) */
import { FLAGS } from "./release-flags-list";
export { FLAGS };
export type Flag = keyof typeof FLAGS;

/** OK が出て本番にも入れた物 = 本番で開いているページの正 Y-14 (ここに 1 行足す。R-02 = 出していない UI はスイッチの下、足すのはオーナーの「出して」の後) */
const RELEASED: ReadonlySet<Flag> = new Set<Flag>([
  // 1.0.62 棚に「使えない物も表示」(shelfUnusable、7c439e311・f9a183849・a9d29fd82・3304771ab、U-13・M-07、要望 470f833d)。オーナー 01-01「出して たてて」、ブラック 274
  "shelfUnusable",
  // 1.0.46 Web のカレンシー相場にタブ「ユニーク」(uniqueWeb、c910fb944・af7427614、A-19・A-19b)。読み先は本番の /uniques.json (サーバー server/live を先に出して 8 種・559 行を確かめた)。オーナー 12-24「おけ」「おいてだして」
  "uniqueWeb",
  // 1.0.29 Web にカレンシー相場のタブ ?page=market (marketWeb、9647238a8・6e7e7a515、U-49h・A-19)。読み先は本番の /ranking.json (サーバーを先に出して 200 を確かめた後)。オーナー 12-21「天秤以外は出しておk」、ブラック 272。vaalGemWeb (ヴァールの天秤) は閉じたまま (オーナーの動作の確認待ち)
  // 1.0.34 Web にヴァールの天秤 (vaalGemWeb、U-49g・A-30〜A-36、2e7e8fbb3・5e6197d11・dd234383b)。オーナー 12-21「たてて」、ブラック 272
  // (vaalGemWeb・marketWeb は 01-01 に道を片付けて名前を消した、G-56)
  // 1.0.20 エミュの「今の MOD を取引所で検索」に今の品のベースの種類とアイテムカテゴリーを入れる (tradeBaseType、dcd2fdf84・dbb92a479)。オーナー 12-17「見た目おk」「出して たてて」
  "tradeBaseType",
  // 1.0.22 シミュの木で城塞の素材を混ぜるリフォージの手 (fortressMix、173f16bae・b4da2092f・bd2e70ed1・ba4dcaf68)・エミュの棚のカードの MOD レベルの帯を骨と城塞の素材にも (levelLine、8a31ac1e3)。オーナー 12-18「おｋ」「出して たてて」、ブラック 272
  "fortressMix", "levelLine",
  // 1.0.12 エミュの「今の MOD を取引所で検索」で入らなかった MOD の知らせ (tradeDropNote、feb03fe44・943d77e1e)・MOD の文の中のスキル名の破線と札 (skillWords、30743afc2)・スキルの札をゲームの並びに (gemCardGame、2186fa253)。オーナー 12-16「OK」「出して」、ブラック 272
  // (tradeDropNote・skillWords・gemCardGame は 12-18 に道を片付けて名前を消した、G-56)
  // 1.0.8 MOD 一覧のタブを出どころの色の石の札に・ブラッド MOD の名前と札 (modTabStone、d72b02912・17f101d50・b3cbdb97a)・言葉の破線の説明をすぐ (modWordFast)。オーナー 12-15「確認したから出しておｋ」、ブラック 271
  // (modTabStone は 01-01 に道を片付けて名前を消した、G-56)
  // (modWordFast は 12-18 に道を片付けて名前を消した、G-56)
  // 1.0.7 MOD 一覧の文の言葉の破線と説明の札・「スキルを付与」の行のスキルの絵と札 (modWords、2593e70f5)。オーナー 12-15「出して」、ブラック 271
  // (modWords は 12-18 に道を片付けて名前を消した、G-56)
  // 1.0.6 エミュの MOD 一覧のブラッド MOD の節 (bloodModList、10e52adf6・b7668e20d・071b5e56c・784d97c2e)・1.0 より前のレシピは見るだけ (pre10View、b13883ee6・698b3d63b)。オーナー 12-14「出して」、ブラック 271
  // (bloodModList・pre10View は 12-18 に道を片付けて名前を消した、G-56)
  // 1.0.1 面の枠「青銅の隅飾り」g2 をサイト全体の縁に (emuFrame、0f3491418・f54e3087f・aa7f7c321・1744108ec・459529ef8。12-18 に道を片付けて名前を消した、G-56)・投稿の後に「X にポスト」(postShareX、d86230bbf・cc8b3b254。12-18 に片付けて名前を消した、G-56)。オーナー 12-12「デザイン終わったら出そうか」「出して」、ブラック 269
  // (emuFrame・postShareX は 12-18 に道を片付けて名前を消した、G-56)
  // 1.0.0 ゲーム PoE2 1.0 のデータ (MOD・重み・ベース・新しい部位・盾の 3 区分・カレンシーの説明・印の素材 17 品、client100、dbf55f936〜0df3982bb。12-18 にジン部長が df20d96e5 で道を片付け、名前を消した、G-56)。オーナー 12-12「バージョン1.0に上げておk」「出して」、ブラック 269
  // 0.1.903 シミュの木の板を広く (treeRoom、7af5f58e0・39febd1d5)。オーナー 12-11「出して」、ブラック 269
  // 0.1.902 一新 B「夜の鍛冶場」(forgeLook)・シミュの木の帯と枠「炉の計器盤」(treeLookB)・右の列を木の横に並べる (sideGrid)・デイリーの挑戦の帯の道具 (dailyBarTools)。オーナー 12-11「完了したらそのままチェック長に渡して出して」、ブラック 269
  // (treeRoom・forgeLook・treeLookB・sideGrid・dailyBarTools は 12-17 に道を片付けて名前を消した、G-56)
  // 0.1.897 1.0 の新しい素材 6 品 (クリムゾン・アイアン・深紅の皮・朱色の金・血の小瓶 3 種) の棚とフォージマーク・リフォージの固定 (mark100、1a856db51〜526e5a5f0)。リフォージで付く MOD は仮 = カオスと同じ選び方のランダムな MOD (E-43)。オーナー 12-09「出して」、ブラック 267
  // (mark100 は 12-16 に道を片付けて名前を消した、G-56)
  // 0.1.895 人の記事の一覧の札・右の列「新しい記事」に題から作るサムネ・書く画面で背景を選べる (出した時は 20 通り、今は 66 通り = P-27) (postThumb、94c2bb51c・f08b2c4c5・d470998b9、記事の D1 に 0006_thumb)。オーナー 12-09「出しておｋ」、ブラック 266
  // (postThumb は 12-16 に道を片付けて名前を消した、G-56)
  // 0.1.894 MOD 一覧の窓の一番上に「完成形の MOD」の枠 (modGoalBox、634fe0df2・47a57c026・8792f7f20、要望 e97f5b18)・幕の上の窓は後ろを押して閉じない (popupNoBackdropClose、b896c24b8、U-15a)。1.0 のクラフトの決まりはスイッチ無し。オーナー 12-09「出せないものチュートリアルと記事以外出そうか」、ブラック 266
  // (modGoalBox・popupNoBackdropClose は 12-16 に道を片付けて名前を消した、G-56)
  // 0.1.893 自分の記事にコメントが付いたらサイトの中で「お知らせ」の窓で知らせる (postNotify、c4d8ef79d・a5c10fc19・789e3ccb0、要望 d4676ce8、記事の D1 に 0005・Worker の /post/notice)。オーナー 12-09「出して」、ブラック 266
  // (postNotify は 12-16 に道を片付けて名前を消した、G-56)
  // 0.1.892 デイリーの過去のお題 (dailyPast、046d5c11b・c2bdde4c3・5050aba34、要望 fb-6f787b59、Worker の /daily/past.json)・デイリーから開いた木の戻るで「保存せず進む」でも元の画面へ (dailyBackSave、e9041004e・3a6eb05ec)・ホームの順位の欄に「諦めて順位を見る」(dailyGiveRank、6a453b362・0133086ef)。オーナー 12-09「１だして」、ブラック 266
  // (dailyPast・dailyBackSave・dailyGiveRank は 12-16 に道を片付けて名前を消した、G-56)
  // 0.1.891 スマホで小さいボタンの押せる所を広げる (tap44、600a97e6d・7b20136f7)・スマホのデイリーで要望から戻ると行き来になる件・保存の場所が一杯で控えが消える件 (dailyPhoneFix、91e374c96・b2c23411d・888878a87、要望 fb-8921f13c)。オーナー 12-08「おｋ出して」、ブラック 266
  // (tap44・dailyPhoneFix は 12-14 に道を片付けて名前を消した、G-56)
  // 0.1.890 シミュの木の手を替える時「ほかの同じ箱も変更しますか」(mateAsk、1647da08a・d94e1c658)。オーナー 12-08「出して」、ブラック 266
  // (mateAsk は 12-14 に道を片付けて名前を消した、G-56)
  // 0.1.887 シミュの木の合流した人を合流先の箱の ☑ で数える (liftKeepTo、5f4042ee5)・デイリーの名前が古いタブで消えない (dailyNickKeep、a0ea5eb7c)・兄弟の箱の決まりの作り直し (sibNext、20e0a0a4c・ca69c8135・5a3eafb50)。オーナー 12-08「完了はだそうか」「なら出ならして」、ブラック 266
  // (liftKeepTo・dailyNickKeep・sibNext は 12-14 に道を片付けて名前を消した、G-56)
  // 0.1.886 シミュの木の手を置く速さ・組み直しの仕分け (splitByKind、a9d64f64f)・エンジンの数え上げの札まとめ (outsByCard、044ec7fde・03f940fd2)・パーフェクトエッセンス・合金の箱をプレ/サフィで分ける (swapSide、4d465ef39)。オーナー 12-07「直して出して」、ブラック 265
  // (splitByKind・outsByCard・swapSide は 12-14 に道を片付けて名前を消した、G-56)
  // 0.1.886 (続き) 打てない道の当たり・塞ぐ MOD の残り / 消えで箱を分ける (clashHit、948541a6b)・棚で打てないエッセンス・合金を灰色 + 理由で残す (shelfFamWhy、bfaeec146)。オーナー 12-07「全修正で出していこうか」「だして」、ブラック 265
  // (clashHit・shelfFamWhy は 12-14 に道を片付けて名前を消した、G-56)
  // 0.1.885 記事のカレンシーのホバー P-26 (blogCurHover)・人の記事のいいね・コメント・シェア・閲覧数 P-70〜79 (postReact)・MOD 一覧の検索欄と当たりの色・お告げの覚え U-12r4・r5・e4 (modSearchBack・modSearchHit・modWinOmenKeep)・シミュの手の札まとめ・木の横軸・ツリー内検索・100 人の結果・断熱 (handBulk・treeCols・handFind・runKeep・eleStartFree)・手の窓の重さ (holdNoCount・outsByKind)・☑ の持ち越し・畳んだ兄弟 (keepHeldMark・mirrorSameKeep)・沼った場所の数え (swampSelf)。オーナー 12-06 夜「ア」・12-07「なら出して」「ア」、ブラック 264
  // (modSearchBack・modSearchHit・modWinOmenKeep・handBulk・treeCols・handFind・runKeep・eleStartFree・holdNoCount・outsByKind・keepHeldMark・mirrorSameKeep・swampSelf は 12-16 に道を片付けて名前を消した、G-56)
  // 0.1.883シミュの木の理想手の道を 1 本に (idealOne、1075b688b)・削減・抹消・消去で餌を確定で消す手を「狙いが消えた」にしない (sureGone、2d4d1c3da・4d9b33153)・フラックス・ルーンは打つ前の ☑ を持ち越し変わった先へ引き継ぐ (fixedCarry、4d9b33153・0f666789e・957a5fd7b)。オーナー 12-06「一旦ここまで修正したもの出そうか」、ブラック 264
  // (idealOne・sureGone・fixedCarry は 12-14 に道を片付けて名前を消した、G-56)
  // 0.1.877 人が書く記事 ?page=post・ブログの一覧の「投稿」ボタン・みんなの記事の欄・/blog/u/*・/blog/post-rules/ (post.md、blogPost、dc0200ab7〜68d233a07)。オーナー 12-05「多分記事使う人あんまおらんから全部出しておけ」、ブラック 264
  // (blogPost・blogCurHover・postReact は 12-10 に道を片付けて名前を消した、G-56)
  // 0.1.873 古い ?page=base を新しく開いた時も最初の画面へ M-02・M-03 (baseFresh、4b193f87a、要望 a7fad5eb)・削減の手の下の箱のカードを親の見本の元の MOD に戻して出す box G20・E-113 (whittleShown、fc2eb9edd・f077754a4)・古いレシピの組み直しの覆いの文 recipe C7 (renewCover、9e189ed3d)。オーナー 12-04「いとこの件以外進めて」、ブラック 263
  // (baseFresh・whittleShown・renewCover は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.872 MOD 一覧の窓のルーンの ON をソケットの数まで (カトラの陰鬱 + コルの狩り) U-12n (runeMulti、f90a9937b)。オーナー 12-04「ア」、ブラック 263
  // (runeMulti は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.872 削減のお告げの比べる札を一番低い MOD レベルの残したい MOD 全部に (3 つ以上は「1/n で消える」) box G16b (whittleTieAll、1dfbadca9・5f0e00b6a・94b00ce6d)。オーナー 12-04「おｋ アで」、ブラック 263
  // (whittleTieAll は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.869 棚の札のパーフェクト系を付く側 プレ / サフィ に U-13d (shelfSide)・ルーンフォージ版のベースの絵 U-19b (runeArt、947e8e77b)・シミュの完成の MOD に「MOD 一覧」start E17 (goalModList、ca1f000b0・b11c10d55)・デイリーの木の下の段をシミュと同じ並びに・目安の吹き出しを木の前に sim-rules-view B9・B10 (barShare、e054830bb)・棚の札の値段をいつも出す U-13f (shelfPriceAll、d9fb78cc8)。オーナー 12-04「おｋ」「ルーンおｋ」「完了で」「見た目おけ」「他準備です出」、ブラック 263
  // (shelfSide・runeArt・goalModList・barShare・shelfPriceAll は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.868 MOD 一覧の合金とアビスのエッセンスの札・吹き出しの名前をパーフェクトエッセンスと同じ金の縁に U-12r3 ⑤ (alloyGold)。オーナー 12-02「合金系は金枠でおｋ」、12-04「ア」、ブラック 263
  // (alloyGold は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.868 エミュの入口を頑丈なハンマーのクラフト台に・上の細い帯・タブで作りかけへ戻る M-02・M-03 (maceHome、c47c096db)。オーナー 12-04「おｋ」「ア　たてて」、ブラック 263
  // (maceHome は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.865 シミュの大きな木で手を置く・消すたびの重さ (tidyQuick・chipOnce・lineAstar・lineWorker・flowInPlace・oldOnce、5934a742b・a79569358)。オーナー 12-04 朝「ア」、ブラック 262
  // (この行のスイッチは 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.864 シミュの木の打てない枝の題「エッセンスと同一ファミリーがついた」(simLeftSmall)・✦ の木の狙い無しのフラクチャーの題 (fracMarkTitle)・完成形の窓の OR の見本 (orAimSample)・「同じ箱」(sameBoxWord)・帯の目安の札を (i) に (runSumTight)・戻り先の手の札の高さ (copyRowAlign)・完成形の耐性フラックス (fluxOnly・eleNoFlux)。オーナー 12-04 未明「一旦出し切っておk」、ブラック 262
  // (この行のスイッチは 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.863 シミュの木の低ティアの箱 S-33g ⑤ (lowTierNet、要望 8ae7e05d)・エッセンス + フラックスの混沌耐性を完成形に S-31h ⑦ (essChaosHit)。オーナー 12-03 夜「だそうか？」、ブラック 262
  // (lowTierNet・essChaosHit は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.862 シミュの木の低い倍率 (20% より下) で箱を簡単な四角に描いてドラッグを軽く sim-rules-layout I21 (treeLod、61eed7144)。オーナー 12-03 夜「A」、ブラック
  // (treeLod は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.857 MOD 一覧のまとめた行のエッセンスの札を MOD ごとに・パーフェクトの金の縁・「確率」表記 U-12r3 (essFamilyRows)。オーナー 12-02「見た目 OK」「出しておｋ」、ブラック 247
  // (essFamilyRows は 12-05 に道を片付けて名前を消した)
  // 0.1.856 MOD 一覧の見た目 U-12r2・U-12q2 (modJumpHint2)・シミュの木の外れでも名前のままオレンジ S-33e3 (simFamily、12-03 に片付けてスイッチを外した)・「打てない」の箱をハズレを付けた手の横に S-33e2 ① (clashAtCause)。オーナー 12-02「見た目おｋ全部」「出して」、ブラック 245
  // (modJumpHint2・clashAtCause は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.855 MOD 一覧の検索欄を外して案内 U-12r (modJumpHint)・MOD 名の札を同一ファミリーに U-12q (modSameFamily)・アイテムの札の値の幅を値の直後に U-10e (modRangeInline)・シミュの木を縮めた時のスタートの箱 run F10 (startFarFit)・デイリーの順位のレシピを開いただけでは保存しない D-50b (dailyRecipePeek)・デイリーのコースを前回の方で開く D-39k (dailyCourseMemo)。オーナー 12-02「出して」、ブラック 242
  // (startFarFit・dailyRecipePeek は道が無く 12-03 に名前を消した。modJumpHint・modSameFamily・modRangeInline・dailyCourseMemo は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.852 MOD 一覧の特殊な出どころに絵と色・区切りの見出しを大きく U-12p (modSource)。オーナー 12-01「おｋ」「これだしていいｙ」
  // (modSource は 12-04 に道を片付けて名前を消した)
  // 0.1.849 シミュの木で、狙いで埋まった品にエッセンス / 合金を打って狙いが入れ替わった時、付いた MOD を狙いとして数える S-29 (essenceGot、要望 68b12174・0a4d8bf7)。オーナー 11-30「しゅうせいごだして」
  // (この行のスイッチ essenceGot は道が無く 12-03 に名前を消した)
  // 0.1.846 シミュの木の上の帯の並べ直し S-94k3 ④。オーナー 11-29「帯はB」 (この行のスイッチ runBarB は道を 12-04 に片付け (8d7a7d1c6) 名前を消した)
  // 0.1.845 デイリーの挑戦の画面の上の形 B D-40c (dailyTopB)・シミュの木の上の帯「鍛冶場の火」S-94n・U-86 (simForge)・シミュの木の箱の仕上げ S-28n ④・S-142s3 (backAll・boxHandOff)・MOD 一覧の窓のルーンの札に ON / OFF U-12n (runeMix)。オーナー 11-28「おk 入れて」・11-29「UI一旦入れようか」「おk 両方入れて」・11-29 夜「おｋ」「まぁいいだろ　出して」
  // (dailyTopB・simForge・backAll・boxHandOff・runeMix は 12-04 に道を片付けて名前を消した)
  // 0.1.842 シミュの木で骨の手の発現のさせ方が違えば別の手と見る box E9 (veilSame、要望 3f7043fc ichiha さん)。オーナー 11-29「UI系はまったく見てないから先に修正系だしておｋ」、ブラック 202
  // (veilSame は 12-04 に道を片付けて名前を消した)
  // 0.1.841 シミュの当たりの箱も外れの付き方で分ける S-60e2 ② (hitWay、やふさんの要望 7245e087)・最終チェックを未設定の間も押せない形で end A7 ③ (finalLock、シミュとデイリー)。オーナー 11-28「出して」、ブラック 201
  // (この行のスイッチ hitWay・finalLock は道が無く 12-03 に名前を消した)
  // 0.1.839 シミュの帯の 2 行目を最終チェック〜白紙の 1 列の組に S-94k3 (barOne)・上のタブでエミュ・シミュを最初から U-27・U-28・M-03 (tabFresh)・デイリーのお題の完成形のカードの下に刺すルーンの 1 行 D-37e4 (dailyRuneLine)。オーナー 11-28「修正やから終わったら出して」、ブラック 198
  // (tabFresh・dailyRuneLine は 12-04 に道を片付けて名前を消した。barOne は道が無く 12-03 に名前を消した)
  // 0.1.837 シミュの 2 周目の要確認を 1 つに・「2 周目はここから」の札 S-201g ⑥⑦ (lapTwo)・狙いが低いティアで付いた時の行き先の箱 S-33g ①④ (lowTierBranch)・予測不可のカードから不具合を送る S-72h (oddSend)・デイリーの X シェアを順位のスコアで D-38 (dailyShareScore)・消去の自動の戻りと戻る枝を分けて描く S-28n・S-201g ⑧ (annulBack)・同じ中身の完成の箱を前へまとめる end C5 (hitJoin)・1 人目無しのヨーイドン run C5 (readyGo)。オーナー 11-29「だして」、ブラック 196
  // (lowTierBranch・readyGo は道が無く 12-03 に名前を消した。lapTwo・dailyShareScore・annulBack・hitJoin は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.836 シミュの削減周り = 木を開き直しても削減の結果の箱を作り直す box G19 (whittleRefill)・発現させた置き石をほかの狙いと同じに S-27e2・hand F13 (revealKeep、要望 497b2edc)・削減の手前の枠の比べる相手に行き先の札 box G16 (whittleGone)・倍率の道具をミニマップの枠の下に・最初は閉じる view A3 (mapBelow)。オーナー 11-28 深夜「札おｋ」「出せる奴だしておｋ」、ブラック 195
  // (whittleRefill・revealKeep・whittleGone・mapBelow は 12-04 に道を片付けて名前を消した)
  // 0.1.835 貼り付けで積み上げた元素耐性の行を読み、完成の判定を狙いと MOD の 1 対 1 に start D6・E-73a (eleStack)・デイリーの 2 コースの日の順位の窓と諦めをコースごとに D-50c2 (peekCourse、要望 7691bc31)。オーナー 11-28「1おｋ」「おｋ」「出して」、ブラック 194
  // (eleStack・peekCourse は 12-04 に道を片付けて名前を消した)
  // 0.1.834 デイリーの挑戦の 50 人回し・試走も作業員で手分け (場の鍵の日のお題だけ) S-71i ⑤ (dailyWorkers)。オーナー「アで　出して」、ブラック 193
  // (この行のスイッチ dailyWorkers は道が無く 12-03 に名前を消した)
  // 0.1.832 シミュの 100 人回しと試走を作業員 (Web Worker) で手分け S-71i (runWorkers)。オーナー 11-28「ツリーの軽くなる確認まだ？　出して欲しいんだけど」、ブラック 191
  // (この行のスイッチ runWorkers は 12-01 に分かれ道ごと片付けた)
  // 0.1.831 シミュの木を狭い窓で開いた時に右の列が木を潰さない S-94hx2 (narrowTree)・元素耐性の繰り返し狙いと複数選択の一言・注意の帯を消す hand C13 (orAimNote)・要確認の箱の札を枠の右の外に end A11 ④ (confirmTagIn)・縮める時の箱の中のボタンの大きさを縮め終わってから 1 回 run F11 ㉔ (zoomSettle)。オーナー 11-28「出しておk」、ブラック 191
  // (この行のスイッチ narrowTree・orAimNote・confirmTagIn・zoomSettle は 12-01 に分かれ道ごと片付けた)
  // 0.1.830 デイリーの初心者で 1 時間何もしていない人を挑戦中に数えない D-50g2 (dailyIdle)・シミュの 100 人回しの止まりのカードを見出しと直し方だけに S-72h (stopShort)・木の拡大縮小を軽く run F11 ㉕ (treeNoHas、tree-side-has.css を消し CSS の印を :root に戻した)。オーナー 11-28「軽くする奴は見た目のやつやないから終わり次第だして」、ブラック 190
  // (この行のスイッチ dailyIdle は 12-04 に、stopShort・treeNoHas は 12-01 に分かれ道ごと片付けた)
  // 0.1.829 シミュの木の残したい MOD の「消えてもいい」の札 S-27h (goneTag)・MOD 1 つの手も S-27i (goneMiss)・消去の後の最後の 1 つで戻さない S-28m (lastOneHand)・開いた時に同じ箱を 1 つに S-51d (foldLate)・最終チェックの照らしを輪の入口 1 つに end A11 ④ (confirmOne)・触媒の後の 2 周目の止まりを要確認に S-60f (catBackQ)・見本の品の MOD を「外れ MOD」に S-82・S-22 (seedMiss)・止まる所を全部要確認に S-201g (stopConfirm)・デイリーの初心者は完成形と同じ MOD だけで完成 D-39j (dailyEasyExact)・クラフトボックスのお題を抽選で D-84b (dailyBoxDraw)・今週のお題のタブをハード → 初心者に D-39i (dailyWeekHardFirst)。オーナー 11-28「出して」、ブラック 188 (dailyBoxDraw は 11-30 に分かれ道ごと片付けた)
  // (goneTag・confirmOne・catBackQ・seedMiss・stopConfirm は道が無く 12-03 に名前を消した。goneMiss・foldLate・dailyEasyExact・dailyWeekHardFirst は 12-09 に道を片付けて名前を消した、G-56)
  // 0.1.828 シミュの木で同じ MOD 2 つの残したい MOD を ①② で hand D14・S-60 (dualMod)・MOD の 1 行の後ろに段の幅を全部の画面で U-10d (modLine)・次に打つ手の窓に「完成」 end B4 (handDone)。オーナー 11-27「だして」「一緒に」、ブラック 186 (dualMod・modLine・handDone は 11-30 に分かれ道ごと片付けた)
  // 0.1.827 シミュの最終チェックの要確認と結果のまとめの訳を沼るカードの形に end A11 ④・S-72g (checkCard)・(付け方を選んだら段の表を閉じるを全部の画面で U-12m の pickClose は 11-29 に分かれ道ごと片付けた)。オーナー 11-27「出しておｋ」、ブラック 186
  // (この行のスイッチ checkCard は道が無く 12-03 に名前を消した)
  // 0.1.825 シミュのアイテムレベルの適正を狙いの一番上のティアで S-01d (ilvlTop)・エミュの次の手で狙うにエッセンス M-31b (aimEssence)・デイリーのお題の札を 2 コースの形に D-39h (dailyCardWords)・今週のお題に初心者 / ハードのタブ D-39i (dailyWeekTabs)・木のスタートの箱を縮めても押せる S-12g (startFar)・ベースの始め方を選ぶ S-13d (startBaseWay)・取引所で探す時にレアリティも run D18 (tradeRarity)。startFar・startBaseWay の FLAGS の行は 11-27 に足した (fed24bc57)。オーナー 11-26 夜「おｋ出して」、ブラック 184 (tradeRarity は 11-29 に分かれ道ごと片付けた)
  // (dailyCardWords・dailyWeekTabs は 12-04 に道を片付けて名前を消した。ilvlTop・startFar・startBaseWay は道が無く 12-03 に名前を消した)
  // 0.1.824 デイリーの回す人数を 11-27 のお題から 50 人に D-58e (dailyFifty)。オーナー 11-26「明日から乱数一緒なら50人にしようか100人だとPCが死ぬ」、ブラック 182 (この行のスイッチは 11-30 に分かれ道ごと片付けた)
  // 0.1.822 指の端末で木の箱の下の ＋ を押しやすく layout I19 (plusTap)。オーナー 11-26「OK」、ブラック 182 (この行のスイッチは 11-30 に分かれ道ごと片付けた)
  // 0.1.821 シミュの削減の外れの差し替えで骨の段の下限を持ち回る box G6 (whittleBoneFloor)。オーナー 11-26「バグだから修正次第OKでいいよ」、ブラック 182 (この行のスイッチは 11-30 に分かれ道ごと片付けた)
  // 0.1.820 シミュの削減の外れの差し替えで置き石を替えない S-65b ③ (whittleStone)。オーナー 11-26「バグだから修正次第OKでいいよ」、ブラック 182 (この行のスイッチは 11-28 に分かれ道ごと片付けた)
  // 0.1.819 シミュの発現で選ぶ骨の手で発現した冒涜の MOD を外れの付き方に数えない S-60e2 (veilWay)。オーナー 11-26「修正分出しておけ」、ブラック 182 (この行のスイッチは 11-28 に分かれ道ごと片付けた)
  // 0.1.818 シミュの狙いが消えた結果で完成形の段より下に付き直した狙いも消えた鍵に数える S-27d (ア) (lostTierDrop)。オーナー 11-26「修正分出しておけ」、ブラック 181 (この行のスイッチは 11-29 に分かれ道ごと片付けた)
  // 0.1.817 シミュの削減の手前の枠の外れの MOD レベルの幅を高貴・フラクチャーなどの後も持ち回る S-65c ②b (whittleFrameBound)。オーナー 11-26「修正分出しておけ」、ブラック 181 (この行のスイッチは 11-29 に分かれ道ごと片付けた)
  // 0.1.816 (デイリーの 2 コース D-39e〜D-39g の dailyTwo は 11-29 に分かれ道ごと片付けた)・シミュの木のエッセンスの MOD を名前で出し ☑ したら削減の比べる相手に hand G2・S-65c ④ (essKeep)。オーナー 11-26「おけ、それ完了後見た目OKとしてリリースで」「絵の見た目OK」、ブラック 181 (この行のスイッチは 11-29 に分かれ道ごと片付けた)
  // 0.1.814 シミュの側のお告げの削減も外れの MOD レベルで分ける box G3 ① (whittleSideLv)・削減の外れに完成形の狙いを入れない S-65b ⑤ (whittleGoalJunk)・削減の外れの割合を「いずれか」の結びで S-65b ⑤ (whittleFirstLv)・完成形の耐性フラックスを「付ける ⌄」から、木のフラックスはほかの手と同じ S-31k ①③・S-31h ⑤⑥ (fluxBtn)。オーナー 11-26「たてて」、ブラック 180 (この行のスイッチは 11-29 に分かれ道ごと片付けた)
  // 0.1.813 シミュのフラックスで低ティアの MOD を続けて組む S-31h ⑤ (fluxLow)・デイリーの完成形の数値を段の下限で D-60e2 (dailyLowValue)・スマホの木を組む重さの詰め run F11・U-53d3 (sameSmpOnce・beforeOnce・sideOnce・foldPre・effectMemo・pageWOnce・rowsOnce・wayFast・outsShare) (デイリーの 100 人回しの運を品の場 × 手で D-58d の dailyField は 11-29 に片付けた)・シミュの完成形の札の数値を段の下限で S-202 ② (goalLowValue)。オーナー 11-26「削減以外出しておけ」、ブラック 179
  // (dailyLowValue は 12-04 に道を片付けて名前を消した。sameSmpOnce・beforeOnce・sideOnce・foldPre・effectMemo・rowsOnce・wayFast・outsShare・goalLowValue は道が無く、pageWOnce は分かれ道ごと片付けて 12-03 に名前を消した)
  // 0.1.812 シミュの完成形に耐性フラックス S-31k (goalFlux)・手の札の札を下の 1 行へ S-142s2 (backUnder)・スマホの縦の案内の間は組まない U-53d2b (guideBuildLater)・スマホの木の重さ U-53d2・start A5・run F4 (guideNoTree・paneHold・guideTiltStop・busySpin)・デイリーの初心者コース D-39 (dailyEasy)。オーナー 11-26「だして」、ブラック 177
  // (この行のスイッチ goalFlux・backUnder・guideBuildLater・guideNoTree・paneHold・busySpin は 12-01 に分かれ道ごと片付けた。guideTiltStop も)
  // 0.1.811 シミュの木を完成の印が無くても組んだ枝のまま描く view D14 (builtShow)・100 人回すの間は中止を動かさない S-70e ③ (runHold)・(768 の境をやめ画面の形を 1280 の 1 本に U-53e の twoOnly は 11-29 に分かれ道ごと片付けた)・帯の右の組の固定 S-94k2 (barRight)。オーナー 11-26「それ出しておk完了にしちゃおう」「あってる」、ブラック 175
  // (この行のスイッチ barRight は道が無く 12-03 に名前を消した)
  // 0.1.809 シミュの木の戻りの箱を手の札に畳む end A2・S-51g (backFold)・深淵のエッセンスの紋章の側違いを 2 枝に S-60 (markSide)。オーナー 11-25「見た目おｋ」「なら出して」、ブラック 174
  // 0.1.807 シミュの木の兄弟の重ねで後ろの枠が深い時は重ねない S-28h ④ (sibDeeper)。オーナー 11-25「ア」「見た目おｋ」「出して」、ブラック 173
  // 0.1.806 シミュの狙いの段を 1 つずつ外す hand C15 ③ (tierSkip)・スタートの格と外れ MOD start H5・start H6・S-12e (startShape)。オーナー 11-25「見た目おｋ」「5 つとも OK」「出し待ち出して」、ブラック 173
  // 0.1.805 シミュの枝不足 S-60e2・S-201f (wayBranch)・シミュのジュエルを灰色・選べない start C9・U-16 (jewelLock)・返事の合図を別サイト signal.exiledesk.com/reply.txt からも読む U-36 (replySignal)。オーナー 11-25「不足枝おｋ」「ジュエルおｋ」「返事だけの道おｋ」「出して」、ブラック 172
  // 0.1.804 シミュの予期せぬ狙いのカードを「予測不可」・茶色に S-33e ⑨ (unpredict)・止まりカード・押すとその箱へ・「不具合を送る」S-72h (stopCard)。オーナー 11-25「見た目おｋ」「止まりカード見た目おｋ」「出して」、ブラック 171
  // 0.1.789 チュートリアルを画面から隠す T-40 (tutHide、オーナー 11-24「見た目おｋ」「入ったら出して」)。ブラック 161 (この行のスイッチは 11-28 に分かれ道ごと片付けた)
  // 0.1.786 デイリーの挑戦の木を最初から 3 本・提出で木を選ぶ D-33b (dailyTrees、オーナー 11-23「出しておｋ3つ」)。ブラック 159
  // 0.1.774 シミュの木の並べ (trunkShallow〜busMidTag)・カタリストの札・消去の畳み・いずれか 2 本の番号 (eleNoMark)・倍率 50% (openHalf)・デイリーの写し (dailyPastKeep)・デイリーのいずれか (dailyEleAll・dailyEleReason)。オーナー 11-23「済んだらリリースでおｋ」、ブラック 150。fracture3 は入れない
  // 0.1.751 格の持ち替えで下を残す・お告げの引き継ぎ (S-57d2)・いずれかの元素耐性の結び (S-10h2)・完成形の冒涜 (E-60c)・止まりの 1 行 (S-72f)・当たりを側ごとの箱に (S-65e)・フラクチャー後のカオス (start E14)・削減の枝 (box G6・run E14)・兄弟枠 (S-190d)・完成見本の段の札 (view A6)・隠れた行き先の手の札 (view D15)。オーナー 11-18「だして」、ブラック 135
  // 0.1.718 デイリーの完成の判定 (値の下限・完成を押した時に比べる、11-13 のお題から)・完成の仕組みの注意書き・エミュから「デイリーに投稿 →」・投稿の中のエミュは別の品・投稿を止めるのは MOD の数が足りない時だけ・貼った品の 2 行で 1 つの MOD・無限のエッセンスの手の窓・縮めた木の写しの窓・開き直しの決めの写し・クラフト箱の知らせの品の絵と貼った文の控え (オーナー 11-12「全部実装終わったら出していいよリリース今やってるやつ」、ブラック 90 の合図)
  // 0.1.773 デイリーの忍者産のお題の火・冷気・雷耐性を「いずれかの元素耐性」で狙う・数える D-06c (オーナー 11-20 夜「おk 出して」、ブラック 143)
  // 0.1.798 デイリーの 100 人回しの運を箱の名前でなく手の道筋で決める D-58d (オーナー 11-25「デイリー出して新しいやり方で回してみて」、ブラック 166)
  // 0.1.800 デイリーの箱の投稿で「聖別あり難易度」= フラクチャーできない MOD を 1 つまで選べる D-14f・D-03g (オーナー 11-25「おｋ　その形で」「出して」、ブラック 168)
  // 0.1.802 シミュの最終チェックの刺し忘れの窓 S-201d・run B5 / 止まりの窓と要確認 S-33e ⑧・end A11 ③ / 木の同じ枠 S-51d・S-60e / 当たりの箱を畳まない end A2 / 兄弟を 1 本に S-190d・S-28h ④ (オーナー 11-25「よしだそうか」、ブラック 169)
  // 0.1.803 シミュの木の同じ中身の箱は 1 回だけ描く・同じ枠を 2 つ指す時は線 2 本 (水色・緑) S-51g (オーナー 11-25「出して　合格」、ブラック 170)
]);

/** 開発版・手元の dev サーバー (OK 待ちの物も全部入る) */
export const DEV_BUILD: boolean = import.meta.env.DEV || import.meta.env.VITE_DEV_PREVIEW === "1";

/** 開発版だけ: URL の ?off=名前,名前 のスイッチを閉じて開く (OK のスナップの前と後を撮る。本番の作りでは空) */
const OFF: ReadonlySet<string> = DEV_BUILD && typeof location !== "undefined" ? new Set((new URLSearchParams(location.search).get("off") ?? "").split(",").filter(Boolean)) : new Set();
/** そのスイッチが入っているか */
export const flag = (f: Flag): boolean => (DEV_BUILD && !OFF.has(f)) || RELEASED.has(f);

/** 入っているスイッチを <html data-flag-名前> に書く (CSS だけの直しはこの印の下に書く。main.ts が最初に 1 回)。
 *  本番に入ったスイッチの印は CSS から外す: :not([印]) の側は消し、[印] は同じ重さの :root に替える (詳細度を変えない。11-22 の中の掃除) */
export function markFlags(): void {
  for (const f of Object.keys(FLAGS) as Flag[]) if (flag(f)) document.documentElement.setAttribute(`data-flag-${f.toLowerCase()}`, "");
}
