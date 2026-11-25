/**
 * release-flags.ts — 本番に出していない物を隠すスイッチ (1 か所。2026-10-24 オーナー「今本番に出てるやつそっくり出す」、段取り docs/org/dev/notes/2026-10-24-main-release.md)。
 * 本番のビルドでは切れていて、開発版 (preview:prod -- --dev の VITE_DEV_PREVIEW)・手元の dev サーバー (vite) では入る。
 * オーナーの OK が出た物は RELEASED に名前を足す 1 行で本番にも入る (revert で抜かない)。名前と中身の対応・commit は下の FLAGS の説明に。
 *   import { flag } from "../web/release-flags";   if (flag("tierClose")) { … 新しい動き … } else { … 本番の動き … }
 */

/** スイッチの名前 → 中身の表は release-flags-list.ts (11-21 に分けた。名前はそこへ 1 行足す) */
import { FLAGS } from "./release-flags-list";
export { FLAGS };
export type Flag = keyof typeof FLAGS;

/** OK が出て本番にも入れた物 (ここに 1 行足す) */
const RELEASED: ReadonlySet<Flag> = new Set<Flag>([
  // 0.1.807 シミュの木の兄弟の重ねで後ろの枠が深い時は重ねない S-28h ④ (sibDeeper)。オーナー 11-25「ア」「見た目おｋ」「出して」、ブラック 173
  "sibDeeper",
  // 0.1.806 シミュの狙いの段を 1 つずつ外す S-38c ③ (tierSkip)・スタートの格と外れ MOD S-12c・S-12d・S-12e (startShape)。オーナー 11-25「見た目おｋ」「5 つとも OK」「出し待ち出して」、ブラック 173
  "tierSkip", "startShape",
  // 0.1.805 シミュの枝不足 S-60e2・S-201f (wayBranch)・シミュのジュエルを灰色・選べない S-12f・U-16 (jewelLock)・返事の合図を別サイト signal.exiledesk.com/reply.txt からも読む U-36 (replySignal)。オーナー 11-25「不足枝おｋ」「ジュエルおｋ」「返事だけの道おｋ」「出して」、ブラック 172
  "wayBranch", "jewelLock", "replySignal",
  // 0.1.804 シミュの予期せぬ狙いのカードを「予測不可」・茶色に S-33e ⑨ (unpredict)・止まりカード・押すとその箱へ・「不具合を送る」S-72h (stopCard)。オーナー 11-25「見た目おｋ」「止まりカード見た目おｋ」「出して」、ブラック 171
  "unpredict", "stopCard",
  // 0.1.789 チュートリアルを画面から隠す T-40 (tutHide、オーナー 11-24「見た目おｋ」「入ったら出して」)。ブラック 161
  "tutHide",
  // 0.1.786 デイリーの挑戦の木を最初から 3 本・提出で木を選ぶ D-33b (dailyTrees、オーナー 11-23「出しておｋ3つ」)。ブラック 159
  "dailyTrees",
  // 0.1.779 上のタブにコスメティックを戻す・ページは広告なし Y-27 (skinsBack、オーナー 11-23「コスメOK　一緒に出して」)。ブラック 152
  "skinsBack",
  // 0.1.777 シミュの木の外枠を描く箱だけで数える S-147p (drawnBounds、オーナー 11-23「おk 出して」)・↩ だけの手の札に乗せる前から「↩ 前の段へ (n)」S-146d (backOnlyTag、オーナー 11-21「入れる」)。ブラック 151。fracture3 は入れない
  "drawnBounds", "backOnlyTag",
  // 0.1.774 シミュの木の並べ (trunkShallow〜busMidTag)・カタリストの札・消去の畳み・いずれか 2 本の番号 (eleNoMark)・倍率 50% (openHalf)・デイリーの写し (dailyPastKeep)・デイリーのいずれか (dailyEleAll・dailyEleReason)。オーナー 11-23「済んだらリリースでおｋ」、ブラック 150。fracture3 は入れない
  "trunkShallow", "laneBuild", "idealLine", "catLabel", "annulStack", "dailyEleReason", "dailyEleAll",
  "laneStraight", "laneStemThru", "laneGone", "bothPartHide", "annulStackFit", "annulHandFold", "annulBackHover", "liftReplay",
  "stackHiddenSkip", "passBox", "junkOneCol", "idealRule", "fracStack", "chaosCardOff", "busMidTag",
  "eleNoMark", "idealHideAll", "openHalf", "dailyPastKeep",
  // 0.1.769 外れ MOD の札に段の数を出さない S-82b (missNoTier)・ティア調整で上げ直し S-10f2 (tierUp)・スマホの段の表の数 U-12j2 (tierNumFit)・MOD の文を言葉の切れ目で折る U-12j3 (wordPhrase)。オーナー 11-20「出して」、ブラック 142・0.1.768 エミュの品の上の帯 U-12h2 (barOneRow、オーナー 11-19「おｋ」「だして」)・0.1.767 札の MOD の数を 1 つに E-96b (oneValue、オーナー 11-19「統一してＵＩ　んで出しておｋ」)・0.1.766 冒涜で選んだ完成形と同じ MOD の置き石を当たりに数える S-33h ② (veilStoneAim)・ルーンを刺す手の箱はその手のルーンだけ見る S-60g3 ⑦ (runeHandOwn)。オーナー 11-19「だして」、ブラック 141・0.1.765 道の光らせ S-72d (walkFast)・ルーンの手を挟んでも戻す S-60g3 ⑥ (runeBack)・0.1.764 (sharedOpenCover, oddMixSkip, joinChainFix)
  "missNoTier", "tierUp", "tierNumFit", "wordPhrase", "barOneRow", "oneValue", "veilStoneAim", "runeHandOwn", "walkFast", "runeBack", "sharedOpenCover", "oddMixSkip", "joinChainFix",
  // 0.1.760 勢力の札 U-12k・保存できない時の赤い帯 S-101c ②・保存したレシピを変えない S-100b・S-104g・ルーンの比べ S-60g3・冒涜の見本の段の下限 S-200 ③。オーナー 11-19「だして」、ブラック 140。0.1.759 (recipeRoom) レシピの保存の枠が一杯の時に黙らない・止まった移しを終える・並びを逆にしない S-101c (デイリーの記録を今日の 1 枠に D-32c と同じ版)。オーナー 11-18 夜「おｋ　出して」、ブラック 139
  "factionChips", "recipeFullNotice", "recipeFrozen", "runeFreeAll", "aimFloorVeil", "recipeRoom",
  // 0.1.758 カタリストを挟んでも品質が上限か使い切った後なら自動の ↩ S-51d B' (catBack)・0.1.757 冒涜・発現の窓で選んだ MOD は置き石 S-33h (veilStone)・0.1.756 デイリーの保存の分け方 D-36e (dailySaveSplit)
  "catBack", "veilStone", "dailySaveSplit",
  // 0.1.754 偶然付いた狙いは予期せぬで止めて作り直す (S-21b2 oddStop)。オーナー 11-18「だしって」
  "oddStop",
  // 0.1.752 見本の配置で古い枝を当てない (S-21b oddStale)・組み直しで保存の手を同じ道の箱へ付け直す (S-21b oddCarry)。オーナー 11-18「だして、直してからだすで」「骨至急だな」、ブラック 135
  "oddStale", "oddCarry",
  // 0.1.751 格の持ち替えで下を残す・お告げの引き継ぎ (S-57d2)・いずれかの元素耐性の結び (S-10h2)・完成形の冒涜 (E-60c)・止まりの 1 行 (S-72f)・当たりを側ごとの箱に (S-65e)・フラクチャー後のカオス (S-10g)・削減の枝 (S-65c6・S-190d2)・兄弟枠 (S-190d)・完成見本の段の札 (S-78h)・隠れた行き先の手の札 (S-142n2)。オーナー 11-18「だして」、ブラック 135
  "gradeKeepAll", "eleBind", "goalDesecrate", "stuckOneLine",
  "hitSide", "fracPlainMark", "whittleFloor", "whittleNoSame",
  "sameNames", "goalTierEdge", "linkHiddenSkip",
  // 0.1.750 シミュの「エミュで試す」でソケット・ルーンと完成形の札のとおりの品を載せる (S-211b・S-211c・E-29b)・右の列の頭を 1 行に (S-94hy)・右の列の幅を 1/1.3 に (S-78f2、11-23 にスイッチ sideSlim を畳んで side-like-daily.css へ)。オーナー 11-18「だしって」、ブラック 132
  "simToEmuAll", "sideHeadLine",
  // 0.1.749 シミュの木の上の帯を詰める (S-94m、案 A)・失敗の箱へ入る比べでルーンの組を見ない (S-60g)・その箱の見本はルーン付きの人を先に (S-60g2、案 B)。オーナー 11-17「出して」、ブラック 132
  "barSlim", "failRuneFree", "failRuneSample",
  // 0.1.748 出し待ちの表で見た目 OK の物 (オーナー 11-17「出す準備 完了時」「んまぁおすすめで」、ブラック 129〜132): デイリーの木をシミュの設定のまま・数を 1 行・完成形の札をシミュのまま・文の折り方、完成形の札を送り棒なしで全部・ティア調整・字の大きさ・自動ルーンの行を出さない、右の列を上まで・幅・色のプルダウンを出さない、結果の箱のルーン・偶然付いた狙いの箱、スマホの URL の案内・横持ちの PC の画面、木を描く・配置を 1 回だけ作る、古いレシピの書き直し・保存 15 個と共有で聞く、手の札のアイコンを縦に。barSlim・failRuneSample・failRuneFree は入れない
  "dailyTreeAsSim", "dailyNumLine",
  "dailySimCard", "goalCardFull",
  "sideTop", "goalTierTop",
  "sideLikeDaily", "skinHide",
  "goalCardMinText", "boxRuneLine", "goalNoAutoRune",
  "oddShapes",
  "dailyWrap",
  "phonePcView", "drawOnce",
  "saveCap15",
  "shareSaveAsk", "chipIconRows",
  "frameReuse",
  // 0.1.747 どの幅でも: MOD 一覧の目次の札を折り返す (U-53c、オーナー 11-17「見た目OK」)・デイリーの挑戦を 768 から (D-70b、11-17「デイリーおけ」)、シミュの木で理想の道の結果も同じ中身へまとめる (S-50g をやめる・S-51d を広げる)・箱の中身の狙いの組を配置の 1 回に 1 度だけ作る (S-196h、11-17「速度周りだから先出していいよ」、ブラック 129)
  "fitWidth",
  "dailyFit",
  "idealJoin",
  "aimsOnce",
  // 0.1.746 シミュの木の兄弟枠: 残っている MOD の数が同じ箱だけで組む・後からできた箱にも写す (S-190d)、上の帯を 2 行に (S-94k) (オーナー 11-16 見た目 OK「後触ってみるから準備しておｋ」「おｋ全部準備でおｋ」→ 11-17「さき修正分今の奴以外だそうか」、ブラック 126・127)。fitWidth・fracture3 などほかは入れない
  "sameModCount",
  "sameLater",
  // シミュの木のタブ: タブごとにレシピと保存の控えを持つ・替えても木を作り直さない・描く 1 回で控えの鍵を 1 回 (オーナー 11-14「出来てるやん。これ次出してね」→「1だして」、ブラック 105・106)。並べ方の実験 (hitsSide・newerHome・handSplit・buildHitsFirst・kidsUnderOwn・foldEnds) は入れない
  "tabRecipe",
  "tabKeep",
  "frameSigOnce",
  // シミュの完成形から「エミュで試す →」・消去の続きは ✦ を数えず消せる MOD 1 つで止める (オーナー 11-14「あー出していいよね」「これはもう出していい」→「おｋ」、ブラック 104)。tradeSkill は入れない
  "simToEmu",
  "annulLastOne",
  // シミュの木の上の帯 (全画面を外す・1 行左詰め・まだ回していないは乗せた時)・段の札の端 (箱が札にかぶらない)・押した数の数え (オーナー 11-14「３はツリー系だからパス出さない。以外はリリースおk」、ブラック 104)。閉じたまま = tabRecipe・frameSigOnce (タブ化と一緒)・foldEnds (外れ側を 1 行)
  "treeTrim",
  "laneEdge",
  "uiTally",
  // デイリーの順位のひとことを PC は名前の右・スマホは名前の下に 2 行まで、名前の上限を全角 10 / 半角 20 に。シミュの消去 1 段は札に畳まない・完成形のカードはティア調整だけ (オーナー 11-13 絵を見て「スマホは下の行に戻して」「おｋ」→「他は出しておk」「ティア調整も一緒に出して修正後」、ブラック 102)。+ の直し idealNoFold は入れない (「プラスはまだ」)
  "dailyNoteSide",
  "nickWidth",
  "goalTierOnly",
  // デイリーの提出のひとこと (提出の欄・後から書く / 直す / 消す) と要望の返事の URL を押せるリンクに (オーナー 11-13 絵を見て「みためおーけー」→「おーけー」、ブラック 101)
  "dailyNote",
  "replyLink",
  // シミュの木の耐性のフラックス (打った後の 1 箱、カタリストの箱に揃える) と要望の返事の強制ポップ (force.txt の 2 行目) (オーナー 11-13 絵を見て「そゆことやろな」「ええな」→「出しておけ」、ブラック 101)
  "treeFlux",
  "replyPush",
  // 0.1.725 シミュの木: 横幅を詰める並べ方 (案 6) と、完成・最終チェックを押した時に見やすい木へ並べ直す・新しく出た子は 当たり → 未設定 → 残り (オーナー 11-13 絵を見て「完成押した瞬間に見やすいツリーへ変えるのはいいね」「あ」→「出して」、ブラック 96)。灰色 (treeIdealFirst) は入れない
  "treeWideFit",
  "treeTidyOnDone",
  // 0.1.725 シミュの木: フラクチャーで固めた MOD を品の段と値のまま出す・共有の木を開いた時にスタートを左上に置き 50% から (オーナー 11-13「出して」「全部出し切っておけ」、ブラック 96)
  "treeOpenStartLeft",
  // 0.1.724 シミュの木: 削減の手をまとめてやめる入口 2 つ (S-65c5、オーナー 11-12 絵を見て「削減合格で」→「削減はあげておｋリリースで」、ブラック 95 の頼み)。閉じたままは treeFracKeepTier・treeOpenStartLeft (見た目の返事待ち)
  "treeWhittleQuit",
  // 0.1.723 シミュの木の削減の枠: 手の札を枠ごとに 1 本ずつ・削減の手を消す前の一言・開き直しの枠の見本 (S-65c、オーナー 11-12 絵を見て「削減おｋ」→「出して」、ブラック 93 の頼み)。閉じたままは無し
  "treeLaneOwnHand",
  "treeLaneAsk",
  "treeLaneExample",
  // 0.1.722 無限のエッセンスの行の字と札の字・箱の鉛筆なし・確定フラクチャーの断り・シェアの人数・順位の閲覧 (E-92・U-13e・S-145e2・S-43a・D-38・D-50e、オーナー 11-12 絵を見て「スナップオッケー」→「削減まだだからそれ以外出しておけ」、ブラック 93 の頼み)。閉じたままは treeLaneAsk・treeLaneExample (削減の手を替える時の形が決まってから)
  "infiniteOneText",
  "infiniteTagAll",
  "treeSureFracNeedMod",
  "dailyShareRanked",
  "dailyViews",
  // 0.1.721 シミュの木で新しい子は右へだけ並べる (S-142h、オーナー 11-12 対の絵を見て「おｋ出しておｋ一旦すべて」、ブラック 91 の頼み)。閉じたままは無し
  "treeGrowRight",
  // 0.1.720 シミュの木の箱から開く「MOD 一覧」(S-145h、オーナー 11-12 開発版で触って「他全て合格だから即リリース準備で」、ブラック 91 の頼み)。閉じたままは treeGrowRight
  "treeBoxModList",
  // 0.1.719 開発版だけだった 21 個を全部 (シミュの木の並べ方・線・カメラ・ホイール・消去の自動・どの箱でも失敗・棚から腐食と錬金を外す・帯の MOD 一覧、エミュの付かない MOD を出さない・持ったままボタン・棚の格の棒・<0.1%、デイリーの始め方の注意書き・挑戦中の控え。オーナー 11-12「21個全部出して」、ブラック 91 の頼み)。閉じたままは無し
  "treeNoPutrefaction", "treeOwnHeight", "noTidyBtn", "oddsUnder01", "modHide", "simNoLineMemo", "simModList", "heldKeepOnButtons",
  "treeNoAnnulAuto", "treeNoAlchemy", "treeLinesOnHover", "treeFoldMerged", "treeCalmCamera", "treeFineWheel", "dailyNoFracNote", "tierBars", "dailyLive",
  // 0.1.718 デイリーの完成の判定 (値の下限・完成を押した時に比べる、11-13 のお題から)・完成の仕組みの注意書き・エミュから「デイリーに投稿 →」・投稿の中のエミュは別の品・投稿を止めるのは MOD の数が足りない時だけ・貼った品の 2 行で 1 つの MOD・無限のエッセンスの手の窓・縮めた木の写しの窓・開き直しの決めの写し・クラフト箱の知らせの品の絵と貼った文の控え (オーナー 11-12「全部実装終わったら出していいよリリース今やってるやつ」、ブラック 90 の合図)
  "dailyDoneCheck", "dailyEssNote", "dailyRuleNote", "dailyLowHit", "emuToDaily", "dailyPostOwnItem", "dailyPostLoose", "pasteHybridPair",
  "treeInfinitePick", "treePopFit", "treeBothNoCopy", "dailyPostSrc", "dailyBoxCard",
  // シミュの木の並べで親の間を広げない (S-142c) と高貴・カオスの格だけ替えた時は木を残す (S-57d) (オーナー 11-11 見た目 OK・「一旦決まったやつ全部出してくれ」、ブラック 84 の頼み、v0.1.717)
  "gradeKeep",
  // シミュの箱の頭の札 A (S-80c) とヒネコラの予見の枠で持つ手を複数 (S-39 ⑧) (オーナー 11-11 見た目 OK・「だしておｋ」、ブラック 83 の頼み、v0.1.715)
  "headTagsA", "heldMulti",
  // デイリーの提出の後の X シェア (D-38) (オーナー 11-11 カードの見た目「おｋ」・「出して」、ブラック 82 の頼み、v0.1.713)
  "dailyShare",
  // 削減の手前の枠を 1 つの箱 + 下の帯で (S-65c ⑫) (オーナー 11-11 見た目「おｋ」・出しの「おけ」、ブラック 80 の頼み、v0.1.710)
  "whittleBands",
  // 強制更新 (U-35) と要望への返事のポップアップ (U-36) (オーナー 11-10 絵を見て「おけー」「おけ」、「ちゃう終わったらそのまま出しておけ」、ブラック 78 の頼み、v0.1.708)
  "forceUpdate", "replyPopup",
  // 初めての人の言語選び (U-37) (オーナー 11-10 開いてすぐの絵を見て「すすめて」、ブラック 78 の頼み)
  "langAsk",
  // デイリーで完成 0% でも提出 (オーナー 11-10「完成率０でも別にいい」「一緒に出せる奴は出しておk」、v0.1.704)
  // データの OK 待ちで poe2db の裏付けがある物 (オーナー 10-24「データとれてるならそのまま出してええよ」、ジン部長)
  "abyssSuffix", "talismanWeight",
  // ルーンの「明示 MOD の強さ」は書いてある効果どおり (オーナー 10-24「ルーンも書いてある効果どおりやし出してええよ」)
  "runeMagnitude",
  // コスメティックのページ (オーナー 10-25「スキン出して OK、本番」。/cosmetics/ は noindex のまま)
  "skins",
  // OK 待ちの画面の直しを全部 (オーナー 10-25「全部一緒に出して OK」「ヘッダーのブログ外しも本番出して OK」)。閉じたままは sim・daily
  "noHeaderBlog", "modeTabs", "dismiss", "fitZoom", "omenRow", "monkey1023", "baseValues", "weights", "essCard", "essTier",
  "monkeyEmu1023", "baseChosen", "tutorialUi",
  // エミュはリロードでベース選びの空から (オーナー 10-25「emuFresh も本番出して OK」)
  "emuFresh",
  // シミュレーター (ツリー)。スマホはタブを出さず「PC で開いてください」(オーナー 10-25「A でいこう」「おけ、見た目OK 出して」)
  "sim",
  // シミュのツリーの左上の完成形のアイテム枠 (オーナー 10-25 夜「出しておけ本番」)
  // シミュのスマホ版 (質問で進める形。オーナー 10-25 夜「おけ、見た目OK 本番出して」)
  // エミュのお告げを持った物ごとに覚える (オーナー 10-26 夜 OK、ブラック 13 の「出して」)
  "omenPerHeld",
  // エミュの「シミュレーターへ」= 持っているアイテムの MOD を完成の狙いにして ② へ (オーナー 10-26 夜「ツリーに行く前まではオール OK」)
  "emuToSim",
  // ベース選びの部位のタイルの絵を今日のユニークに (オーナー 10-26 夜「今日のユニークも出して」)
  "todayUnique",
  // AdSense の審査対策: トップの説明文とコスメのタブ外し (オーナー 10-27「AdSense まわりは即リリースで OK」)
  "adReview",
  // シミュのスマホの直し・結果の画面・箱の形・カオススパムの札外し・段の表の狭い列 (オーナー 10-27 夕「品質関係以外一旦リリース」「まとめて入れて、ポップアップも出して」)。閉じたままは goalQuality・heldTags
  // シミュの完成形の品質・クラフト MOD の途中で消える・消去を持った時のカード・フラクチャーを先に・ベース選びの 4 段・モンキー 2 回目の直し (オーナー 10-27 夜「修正後出しておけ、リリースじゃ」)。閉じたままは daily・simTutorial
  "rowToggle", "baseTiles",
  // ✦ の無い木のフラクチャー (要望 8a159e29)・整列の詰め直しと結果の箱を親のすぐ下に (精査の fixedFull も) (オーナー 10-27 夜 OK)
  // シミュ以外の OK 済み: 2 回押しは外・Esc で戻す・やり直し・ボタンの字を切らない・戻るで前の位置・スマホの説明を閉じる・段 → ティア (シミュの文も)・押してフラクチャー (シミュの完成形のカードも)・3 属性のベースの札 (オーナー 10-28「A」= シミュ以外だけ先に、ブラック 15 の「出して」)。シミュのスイッチは閉じたまま
  "armAll", "emuRedo", "noCut", "backPlace", "tierWord", "triAttr",
  // 1 手戻すでも持ったまま・レシピのカード絵 (オーナー 10-29「全部出して」、ブラック 17 の「出して」。カード絵は D1 0013 と RECIPE_CARD の後)
  "undoKeepHeld",
  // 段の表のエッセンス・合金のチップと、画面の形をスマホと PC の 2 つに (オーナー 10-29 夕「おすすめ」= この 2 本だけ、ブラック 17 の「出して」)。シミュのスイッチは閉じたまま (古い共有レシピの完成が落ちるため)
  "twoShapes",
  // 完成形の品質の 2 択・ルーンの後の箱にも完成 (オーナー 10-29 深夜「２おｋ」、ブラック 18 の「進めて」)。boxShape は judgeOne・recipeV1 が閉じた本番の組み合わせで共有の木がスタートだけになる・whittleRank は judgeOne 無しでは枝が出ないので閉じたまま
  // シミュの OK 待ちを全部 (オーナー 10-29「次ぎだす時は全部だすぞ」、木の確かめ「いまんところ気になるところない」→ ブラック 19 の準備)。閉じたままは daily・simTutorial (チュートリアル係 T-09 の OK 待ち)
  // 乱数のフラクチャーの外れは側だけ・発現の窓の灰色・手を足した後の寄せは ＋ まで (オーナー 10-31「A　ちょくちょくださないとぱんくするよね」、ブラック 20 の頼み)。rowNear は見張りの L3 (線が札を横切る) の直しの後、oldBone は 10-31 に読み方が変わりシミュ部長の直しの後で閉じたまま
  // 0.1.652 (オーナー 10-31「まとめてというかもう出して」、ポップの答えで keepOutside も開ける)。閉じたままは daily・simTutorial
  "spam30", "aimTable", "shelfWhy", "sanctifyHint",
  // 0.1.653 (オーナー 11-01「スマホ版先にリリースしちゃって良さそうだね」、ポップの答え「はい」)。ツリーを軽く・穴チェックはボタンだけ・目次のタブ・ベースのページの送りも一緒に。閉じたままは daily・simTutorial
  "tocJump", "baseReopen",
  // 0.1.657 (オーナー 11-03 1440 で手順 1〜4 を確かめて「おｋ」、ブラック 36 の頼み)。閉じたままは daily・simTutorial
  // 0.1.658 サイト全体の見た目と 12 か月の色 (U-48・U-49・U-49b、オーナー 11-03 1440 で見て OK「いろいいじゃん合格」、ブラック 38 の頼み)。閉じたままは daily・simTutorial
  "siteLook",
  // 0.1.665 段の表の T4 以下は「もっと見る」(U-34、オーナー 11-05「それはリリースしておｋもっと見るＵＩ」、ブラック 43 の頼み)。閉じたままは daily・simTutorial
  // 0.1.668 シミュのルーンをカードのソケットに置く・使用ルーン・エミュから枠で削らず取り込む (S-31f・S-20・S-31g・S-08d、オーナー 11-05 夜「おｋ　リリースでこれはフルチェック込みで」、猿 release-668 の後のブラック 44 の「出して」)。閉じたままは daily・simTutorial
  // 0.1.669 貼り付けの取り込みで付いている MOD を全部・ルーンは使用ルーンへ・聖別・ルーンの池の MOD (S-08e・S-08f・S-08g、オーナー 11-05「不具合系は出して」「不具合はモンキー不要ね」、ブラック 45 の頼み)。閉じたままは daily・simTutorial
  // 0.1.679 スマホの棚の長押しで説明 (U-13a、オーナー 11-07「おけスマホ」、ブラック 59 の頼み)。閉じたままは daily・simTutorial。一緒に出した shelfTierName (U-13b) は 11-08 に撤回して外した
  // 0.1.685 シミュのチュートリアルの入口 (T-09・T-23、オーナー 11-09「おけ　だして」、0.1.684 で中身だけ出て入口が出ていなかった、ブラック 66 の頼み)。閉じたままは daily
  // 0.1.688 デイリークラフトチャレンジ (告知なし・窓なし、オーナー「デイリー雑に出していい」「内密でだしていい」、ブラック 67 の頼み)。閉じたままは無し
  "daily",
  // 次の出し: 木の拡大で段の札にかぶらない・エミュの品の上の帯 2 行・取引所の付与スキル・失敗の終わりの箱を未設定に数えない (オーナー 11-13 見た目 OK「エミュ画像おｋ」ほか →「1は出した方がいいな」、ブラック 98 の頼み)
  "treeZoomLane",
  "qbarOneLine",
  "tradeSkill",
  "treeEndNoMix",
  // 次の出し: 一括ティア調整 (✦ / 普通側の 2 行・詳細ルール・決定)・発現で選ぶ MOD のタグ・理想手の結果を上の段へ戻さない・消去の下の「形が変わる見込み」の札 (オーナー 11-13 見た目「OKかな」→「11出して」、fracSplit は保留、ブラック 99)
  "tierDown",
  "fracDual",
  "veilMulti",
  "idealNoBack",
  "annulShapeTag",
  // シミュの木の大改装 (11-15〜16) とそれまでの開発版だけの物を全部 (オーナー 11-16 夕「1だす 2だす 3ジュエル出す、MOD出す、右クリックだす、クラフト箱だふ、記録出す、首飾り削除いらない 4載せる」、ブラック 124)。出さない = fracture3 (「フラクチャーは今と同じ1つまで」)・amuletCastWeight (「首飾り削除いらない」)
  "simSureFrac",
  "junkSameHand",
  "chaosSkip",
  "sureFracAll",
  "idealHide",
  "pathLeftCol",
  "sharedOpenWait",
  "dailyBoxAnyMods",
  "tierKeepHeld",
  "pasteDropOnly",
  "fracSplit",
  "aimGroups",
  "firstTry",
  "idealNoFold",
  "linkChipHover",
  "hitsSide",
  "buildHitsFirst",
  "handSplit",
  "kidsUnderOwn",
  "unsetTopJump",
  "actLog",
  "handAddAim",
  "jewelMagic",
  "eleAny",
  "noCtxMenu",
  "junkFrameOnly",
  "goalMetTag",
  "lowTierBox", "junkSideTitle", "fracSetting", "fracOneRow", "essEleHit", "veilPickKeep", "chipShrink",
  "essSameStop", "goalRetry", "aimFloor", "modOneLine", "oldRecipeView",
  // 2 完成の MOD の品質の欄を消す (オーナー 11-16 夕「そこ品質決めなくていんじゃね削除でいい気がする」、大改装の出しと一緒、ブラック 124)
  // ☑ した手で狙いが低いティアで付いた人を外れの箱へ (オーナー 11-16 夜「先低ティア扱いと未設定だけ直して即リリースしてくれるかそこ」、至急 0.1.744、ブラック 125)
  "lowTierJunk",
  // シミュの畳み・100 人回しのまとめ・削減 2 パターン・削減の下限・スマホで白紙からツリー・デイリーの並び a (オーナー 11-20 夜「出して」、ブラック 143)
  "foldFracChaos", "runSumWords", "whittleTwoWays", "aimFloorWhittle", "phoneGoalSteps", "dailyRankWide",
  // 0.1.772 白もマジックも無いベース 21 個はレアから・ユニーク専用 16 個は選びに出さない E-18c・E-18d (オーナー 11-20 夜「レア始まり見た目おk 出して」、ブラック 143)
  "rareStartBase",
  // 0.1.773 デイリーの忍者産のお題の火・冷気・雷耐性を「いずれかの元素耐性」で狙う・数える D-06c (オーナー 11-20 夜「おk 出して」、ブラック 143)
  "dailyEleAny",
  // 0.1.798 デイリーの 100 人回しの運を箱の名前でなく手の道筋で決める D-58b (オーナー 11-25「デイリー出して新しいやり方で回してみて」、ブラック 166)
  "pathRng",
  // 0.1.800 デイリーの箱の投稿で「聖別あり難易度」= フラクチャーできない MOD を 1 つまで選べる D-14f・D-03g (オーナー 11-25「おｋ　その形で」「出して」、ブラック 168)
  "dailySanctPost",
  // 0.1.802 シミュの最終チェックの刺し忘れの窓 S-201d・S-201e / 止まりの窓と要確認 S-33e ⑧・S-201 ③ / 木の同じ枠 S-51d・S-60e / 当たりの箱を畳まない S-142s / 兄弟を 1 本に S-190d・S-28h ④ (オーナー 11-25「よしだそうか」、ブラック 169)
  "checkMissOpen", "stopWin", "wayJoin", "pointShow", "sibOne",
  // 0.1.803 シミュの木の同じ中身の箱は 1 回だけ描く・同じ枠を 2 つ指す時は線 2 本 (水色・緑) S-51g (オーナー 11-25「出して　合格」、ブラック 170)
  "sameOnce",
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
