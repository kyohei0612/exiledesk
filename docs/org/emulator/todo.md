# ジン部長 のやる事

10-23 からジン部長 = データベース (データと打った時の決まり。部品・見た目・画面の挙動 web/・composables・utils はデザイン部長)。画面の仕事はエミュ部長 (docs/org/emu/todo.md) とシミュ部長。エンジンへの要望はブラック経由で受けて入口に足す。

## やる事
- **次のジンへ (10 本目 → 次、2026-10-26。オーナー 10-26: 整理が済んだらジンは常駐をやめて閉じる、パッチの決まりの変更・データの不具合の時だけ立てる)**:
  - 動く時の決まり: 立つのは MOD・カレンシーの決まりの変更 (パッチ) とエンジン・データの不具合の時だけ (オーナー 10-25 夜「ジンはMOD変更やカレンシールール変更等の修正でやっと動く」)。画面への指示・表示の決めはしない。画面はエンジンの関数を何でも直接呼んでよく、エンジンのファイルを書き換えない (書き換えはジンだけ、鍵の仕掛けの案は共有メモ side-session-notes/local_b4352604…/jin10-engine-lock-plan.md、オーナーに見せる前で入れていない)。
  - 持ち物の今の形 (owners.txt 53f3cfbc): データ (vendor/poe2htc/data・services/htc/*.json・craft-stage/stage-*.json・i18n の MOD の文)・カレンシーとお告げの効き方 (craft-stage/apply-*・omens・spec/・stage-core・stage-draw・boosts・defence)・確率と計算機の核 (held-odds・aim-odds・route-race・run-plan・mods/)・MOD の文から MOD を引く所 (htc/bridge・paste-parse・paste-targets)。よく使う名前の束 craft-stage/engine.ts (使われない名前は 10-26 に外した)。
  - 10-26 にエンジンから出した物 (sim-engine.ts・sim-engine/・emu-engine/ は 11-07 に持ち主をジンへ戻した = owners.txt、ほかはもうジンの物ではない): シミュの services/simulator/sim-engine.ts・sim-engine/ (完成形の判定・結果の箱の割合・requiredRunes・規格外の打ち方 applyUnbounded ほか)・services/simulator/paste/ (貼り付けの読み item-text)、エミュの services/emulator/emu-engine.ts・emu-engine/、デザインの src/components/art/ (base・skill・rune-art)。テスト・golden・データの台本は解析・エミュ、見張り check-engine-entry はデザイン。経過は共有メモ side-session-notes/local_cbd85ab5…/jin-split-plan.md。
  - 見張り check-engine-entry (B 凍結の htc・C エンジンはシミュ・エミュ・画面の置き場を読まない・D エミュ ⇄ シミュ・E 画面の中のエンジンらしき物・F ゲームの仕様の自前 (11-07、G-40)、控えから増えた時だけ落ちる)。
  - 10-25〜26 にジンが入れた物: 目録 data-catalog.md・outcomeOdds・貼り付けの読みの一般の解き方 (決め notes/2026-10-25-paste-hybrid-sum.md、見本 notes/paste-samples/)・足しの MOD の文を整える applyExtras の extraModText (b48d7f18)・完成形の規格外とルーン (93e81540・8824f3ef・403a3de7)。
  - 残り: テストの落ち 5 本はオーナーが言うまで触らない。
  - 送信の上限: ユーザーの書き込みなしで 10 通ほどで止まる。区切りだけ送り、止まったら共有メモに書く (docs/org/README.md)。
- 9 本目・10 本目への引き継ぎは git の履歴 (10-29 の md の整理で消した): 2026-10-26-todo-archive.md に移した。
- 済んだ物 (FAQ の入れ物・名前の突き合わせ・お告げの下の設定・golden の取り直し・J11) は git の履歴 (10-29 の md の整理で消した): 2026-10-23-todo-archive.md に移した (本番の OK 待ちは docs/pending-release.md)。
- 11-25 jin-fixedline: 2 行のクラフト MOD の固定の行 (合金「+1 to Level of all Spell Skills」) を段の幅に足した写しの口 `withFixedLines`・`realOfFixed`・`fixedLinesOf` (craft-stage/fixed-lines.ts、E-57) を入口に出した。使う所 (paste/item-text.ts・item-text-hybrid.ts) はシミュ部長 sim-stopwin2 が付け替える。対象はクラフト MOD だけ (冒涜の 2 行のメイス「15% reduced Attack Speed」は reduced の向きが要るので入れていない。要る時に足す)。外の正解とは照らしていない。
  - 同じ日の洗い出し (オーナー「2つのエッセンスや合金複数あるからチェックして」): 固定の行を持つ 2 行のクラフト MOD は Celestial Alloy (12 クラス) だけ。口の写しは全部正しい。ほかの 2 行のエッセンス (詠唱速度 + 冷気・命中 + 攻撃速度・物理 + 全能力値) は値の行だけなので写しは要らない。貼り文の読みでは命中 + 攻撃速度・物理 + 全能力値が読めない。訳はシミュの hybridStatsOf の能力値の借り方 (アミュレットの全体の命中から借り、武器のローカルの命中と合わない) で、シミュ (sim-stopwin3) に回った。結果の全部は共有 side-session-notes/local_41371db6…/progress/jin-fixedline-2line-check.md。
- **保留 (オーナー 12-14「これは保留で 覚えといて　今分かってる物を実装で」)**: 1.0 の印の分からない 3 点。猫ごたつさんへの問いの答えが来るか、ゲームで確かめてから決める。それまでは今の決まり (E-43・E-43a・E-70a、紙 notes/2026-12-14-marks-nekogotatsu.md) のまま。
  - ① 印を付けている間 (リフォージの前) にフラクチャーできるか。できるなら、その流れでブリーチのエッセンスも打てるか (印の MOD はまだ固定でないので「固定 1 つ」に数えない筈)
  - ② 削減 (の手) は印の付いた品に試したか・どう動くか
  - ③ ブラッドマークで指定される MOD は 1 つだけか (12-14 の答え: 専用の MOD の確定は中身が出るまで待つ) → 済み 12-18: オーナー「ブラッドモッドのなかで確定やでブラッドマークは」= 表の中だけから (E-43)
- **済み 12-14 (jin-bloodmark1214、紙 notes/2026-12-14-bloodmark-table.md)**: 64 種・183 段を blood-mods-100.json に、仮 10 個はやめた。重みは 1000 の仮置き・トラップの頁の 2 段は入れない。残り = エミュの札「中身は仮」・シミュの A1 の言葉 (紙の 4)、③ の決めの材料 (クライアントでは domain 30 = 別の置き場、紙の 2)。元の行: **ブラッドマークの MOD を部位ごとの表に替える (オーナー 12-14「表に替える」)**: poe2db us 12-14 に出た部位ごとの bloodmark の段 185 (紙 notes/2026-12-14-poe2db-diff-auto.md の 1 と 3) を取り込み、仮ブラッド MOD 10 個 (E-43) をやめる。重みは全部 1 (未公開) なので表の中は同じ重みの仮置き。確定で専用の MOD が付くか (保留 ③) は別。
- **01-01 デザイン部長から (22e0a8be3、ブラック 274 経由)**: `scripts/build-base-art-from-client.mjs` をまるごと回すと、今の `src/components/art/base-art.json` の約 300 行 (削 319・足 679) と public/base-art の絵 (今ある絵の書き換え 87 枚・頼みの外の新しい絵 193 枚) が変わり、今ある絵が消える物もある (Armoured Vest・Sword Spear・Mail Coat など絵の無いベース 18)。手元の data-cache/client-export-art/tables が前の取り出しの時と違うらしい。22e0a8be3 は相場の品 178 の足しだけを入れ、今までの物は元に戻した。次に回す前に表を取り直すか、差を見てから入れる
- 貼り付けの読み取り parseItemText (item-text.ts) の残り: 日本語の Ctrl+Alt+C の見出し・日本語の注記の形 (見本が来たら notes/paste-samples/ に足して対応)。

## OK 待ち
- サイトの体裁 (1adfb648、開発版。docs/pending-release.md に OK 待ち、【要確認】5 か所はオーナーに)。ブログの部品 (d306fea0、README 4b)。
- ブログの入れ物 (開発版だけ、notes/2026-10-22-blog.md)。本番は記事を読んでもらってから (build:web に build-blog-pages.mjs を足し、BLOG_ON を外す)。日報の行はサーバー管理人、コメント欄はこれから。
- MOD の重みを直せる の中身 (stage-tuning.ts の modWeights・defaultWeightOf・OVERRIDDEN) はエンジン、画面 StageWeightEdit と OK 待ちはエミュ部長。

## 閉じた物 (11-10 棚卸し)
- ジン 11 本目 (10-26) の調べ「MOD 5 つのジュエルで 170 回空振り」 — 直しなし (決まりどおりの形、カオスは上限を超えた側に当たると不成立 = spec/parts.ts の overLimitVoids、170 回の人はエメラルド)
- engine.md ⑦ の残り (タリスマン・段 0・ジュエル・英語の reduced・パペットマスター・⑦12 3 属性 = E-98)・⑦13 golden の控えが 10-21 のまま — 片付いた (10-28 に ⑦ で片付け、⑦13 は 11-10 棚卸しで落とした。頼まれたら洗って取り直す)
- 貼り付けのジュエルの枠 2/2 を poe2db で確かめていない — 古い (10-28 に E-24 で片付いた)
- 本番待ちのスイッチ triAttr (E-98) と英語の reduced / less を正の数で出す直し 0967dfa33 (E-92) — v0.1.637 で本番 (fc7f1578b)

## 12-10 C の紙の掃除で見つけたコードの不具合の候補 (直していない、jin-c)
- `apply-currency.ts` の `ilvl:` の欄・`apply-force.ts:140` の指名・`tier-rank.ts` の `minIlvlFor` が冒涜専用 MOD (段 65) をアイテムレベルで弾く = E-11b の例外 (冒涜専用はアイテムレベルを見ない) と食い違う疑い。3 か所まとめて確かめる。
- `scripts/data-all.mjs` の STEPS に `build-essence-families-from-client.mjs` が無い (E-06「台本を足したらこの表に 1 行」)。
- データ: `poe2db-pool-fixes.json` の `Body_Armours_str_dex_int/Desecrated_Strength` 2427・`Desecrated_Dexterity` 3846 (E-62「冒涜専用どうしの重みは全部同じ」= 2500 でない)。異界の指輪 800 / 1200 はオーナーに聞く。`patch.ts:334` のコメントも同じ。
- (12-16 済み: インフューザーの `+ 10` 直書きと使われない `INFUSER_OVER` は `htc/quality.ts` の `INFUSER_OVER_QUALITY` 1 本に) 残り: 既定の上限 `apply-act.ts` の `QUALITY_MAX` と `htc/quality.ts` の `BASE_MAX_QUALITY` の 2 つ持ち (engine.md ⑧ の数の表が見ない)。
- `stage-draw.ts` の `removeOne` はどこからも呼ばれない (stage-core の再輸出だけ)。`stage-core.ts:218` のコメントが無い「⑦8」を指す。
- 画面の文の「普通の MOD」(E-95 違反、omen-words.ts はジン・ほかはデザイン・エミュ・チュートリアル・シミュ) と、本番の mark100 を「開発版だけ」と書く説明 (`release-flags*.ts`・`craft-stage-shelf.ts`、デザイン)。ブラックへ報告済み。
- 12-10 監査 C7 (監査部長 3 代目の手伝い、不具合の候補・直していない): 消去のオーブをノーマルに打った時の文が「マジックかレアのアイテムにだけ使える」(spec/judge.ts:29) でユニークを言わない (E-36 はユニークにも打てる)・届かない分かれ parts.ts:231 / essence-specs.ts:124 の `clash` (essenceFamilyFree が先に弾く)・omen-words.ts の説明文 4 か所と types.ts のコメントが紙と食い違う。
