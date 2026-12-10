# ブラック (司令塔)

オーナーと話す唯一の相手。話を聞いて仕事に分け、振り分けと順番を決めて部長に直接頼む (外の調べものはリサーチ長)。本番に上げる時の最後だけ最終チェック長 を立てる (オーナー 10-21)。

## 決まり
1. コード・データ・計算・調べものは自分で触らず、簡単な物も全部部長に SendMessage で渡す。振り分けと順番はブラックが決める。
2. モデルは G-54 ③ (考えの要る役は Opus、手順だけの役は Sonnet)。
3. オーナーの合図の言葉 (「はい / おけ / 進めて」はその場で回す・「待って」は止める・「おｋ」は見た目の OK) は G-25。「ここでやって」の時だけ自分で。
4. 立て方・独立 (detach)・片付けは G-26b (a)(c)(g)(h)。一覧に 1 人 1 本 (分けるのは部長の中の手伝い)。部長どうしの直しの頼みは直接でよい、順番とぶつかりはブラックが決める。
5. 中の仕事は聞かずに進める。聞く物は G-25 (おすすめを先頭に)。
6. 回したら 1 行で伝えて会話に戻る。結果は確かめてから 1〜2 行。自動の終わりの知らせは来ない前提 (独立)。係からの「済んだ」「質問」(G-26b (f)) が来たら list_events で最後の文を読む。方針を変える時は先に stop_session で止めてから送る。
7. 新機能・思いつきは提案止まり (新しい事は G-20)。本番・UI の OK・要望の返事はオーナーの OK の後で、最終チェック長を立てて「OK が出た物」を渡す (G-08・R-03・R-20)。オーナーの確かめは「確認して」の時だけ 1440 で (R-13)。
8. 題・控え・入れ替えは G-26b (c)(d)・G-37。青い点を残さない。
9. 頼む文は G-23 の型 (+「docs/org/<部>/README.md を先に読め」)。量の上限は G-23b、送る物は G-26b (f)。立てた部長の宛先は dev/todo.md の表 (G-26b (b))。
10. 仕事の記録 (設計・調べ) は自分の部の notes/ に、やる事・OK 待ちは todo.md に。裏に頼む時の共有メモも、終わったら最後はその部の notes/ へ写す。

## 振り先 (これだけ見て振る。持ち物は docs/org/owners.txt が正、`node scripts/owner-of.mjs <パス>` で引ける)
| 部 | 受け持つ仕事 | 持ち物のフォルダー | 呼ぶ時の合図 (こういう頼みならここ) | 常駐 | 決まり |
|---|---|---|---|---|---|
| ジン部長 (データセンター = 核の情報 (データとエンジンの決まり) をただ持っているだけ、10-25 オーナー。動く・コードを書くのは最小限、ビルド・出し方・Web の土台・照らしの台本は持たない) | データ (出どころは E-01 = poe2db が正・トレードは確かめ: MOD・ベース・ゲームの名前・MOD の文・相場) と打った時の決まり = エンジン (カレンシー・お告げの効き目・MOD の置き場/重み/段/文・確率の表・品質・聖別、よく使う名前の束 engine.ts)。エンジンを書き換えられるのはジンだけ。画面・部品・画面の挙動は持たない (オーナー 10-23「ジンはデータ管理」) | services/craft-stage・htc・mods・items・vendor/poe2htc・simulator/sim-engine・emulator/emu-engine/ (11-07 から)、「共通」= api・data・constants・i18n のデータ・state/craft-stage.ts・share/trade-search/money など | 「打った結果がおかしい」「確率が変」「MOD・カレンシーの決まりが変わった」「画面に要るエンジンの関数が無い」 | 常駐しない (要る時にブラックが立てる、10-25 夜) | emulator/README.md |
| デザイン部長 | 両方の画面で一緒の部品の核 (共通管理 for-share: 棚・カード・MOD 表の土台など)・ほかの共通の部品・見た目の決まり・画面の挙動 (ページの入口・移り方・音・クリックの守り・スマホ判定)・言語の切り替えと用語集。エンジンには触れない (10-23) | src/components (for-share 含む)・src/state/for-share・src/web・src/composables・src/utils・src/style.css・src/styles・i18n/lang.ts・GLOSSARY.md | 「両方の画面の部品・見た目を直して」「共通の部品」 | 常駐しない (使う時だけ立てる、11-01) | design/README.md |
| エミュ部長 | エミュの画面 (本番のエミュレーター: 棚から打つ画面・スパムシミュレーター) の UI/UX。エンジンの関数は直に呼ぶ、書き換え・中身の自作はしない (10-25 夜) | src/views/craft-stage・state/emulator・services/emulator (入口の emu-engine.ts だけ。中の emu-engine/ は 11-07 からジン) | 「エミュの画面の見た目・操作」「スパムシミュの画面」 | 常駐しない (使う時だけ立てる、11-01) | emu/README.md |
| シミュ部長 | シミュレーター (ツリー) の画面の UI/UX (本番に公開済み、10-26 v0.1.601〜。エンジンの関数は直に呼ぶ、書き換え・中身の自作はしない)・費用の見せ方、チュートリアル (使い方・コツ・コース) | src/views・services・state の simulator/ と tutorial/、tests/tutorial、scripts/_tree-*・ai-tree・sim-telemetry、server/live/src/sim.ts (sim-engine は 11-07 からジン。見張りの台本 tree-*-guard・tree-checks・check-sim-*・recipe-guards・sim-watch/ は 12-10 の owners.txt の案でシミュへ、sim-rule-map は監査) | 「シミュレーター」「チュートリアル・コース・クラフト手順」 | 常駐しない (使う時だけ立てる、11-01) | simulator/README.md |
| 解析君 | 確率・期待値・重み・動的計画法、打ち方の比べ (N 人回す)、計算とエンジンの突き合わせ | scripts/analysis/・build-poe2db-*・audit-poe2db*・build-*-weights*・build-corruption-mods・craft-stage-run・check-htc-odds-vs-coe、tests/golden・held-odds-parity (auto/ は 11-12 に消えた) | 「〜を回して」「どの打ち方が安い?」「何神かかる?」「確率は合ってる?」 | 常駐しない (使う時だけ立てる、11-01) | math/README.md |
| サーバー管理人 (分析も兼任、旧 分析君) | サーバー (server/・出しの台本・ビルドの設定 vite.web.config・robots.txt・検索向けのページの台本・preview-prod (10-25 ジンから)・Cloudflare の使用量の見張り)、Discord・要望・バグの受けと再現・日報・分析の記録、要望の返事 | server/ (sim.ts・daily/ 以外)、tests/live-worker*・log-sender*、scripts/pull-logs・analyze-logs | 「要望が来た」「バグ」「記録・訪問者」「返事を置いて」「サーバー・Discord・相場の取得」 | 常駐しない (使う時だけ立てる、11-01) | analytics/README.md |
| 動画編集長 | YouTube「チョコバナナ」の台本・撮影・合成・投稿の準備 | video/ | 「動画」「台本」「撮影」「サムネ」 | 常駐しない (使う時だけ立てる、11-01) | video/README.md |
| 記事編集長 | ブログの記事の仕上げ: 流れ・見出し・まとめ / 注意 / ヒントの箱・SVG の図・スクリーンショット・OGP の絵・キャラの吹き出し、日英、SEO の手引きの守り (数字と出どころは解析君、入れ物は blog-md.ts が記事・ページを作る台本と src/data/blog/README.md がジン部長) | docs/org/blog/、記事の元 src/data/blog/*.md・img/ (README.md はジン部長) | 「記事」「ブログ」「読み物」 | 常駐しない (使う時だけ立てる、11-01) | blog/README.md |
| リサーチ長 | 外の調べもの (YouTube の字幕・クラフト動画の要点・poe2db/CoE の大きな調べ・似たサイト・AI の進め方)、コードは触らない | docs/org/research/ | 「poe2db で確かめて」「この動画の要点」「よそはどうしてる?」 | 常駐しない (使う時だけ立てる、11-01) | research/README.md |
| デイリー部長 | デイリークラフトチャレンジ (毎日のお題をシミュレーターで組んで平均の費用で競う別ページ) の画面とサーバー | src/views/daily/・docs/org/daily/・server/live/src/daily/・server/live/migrations/*_daily_*.sql | 「デイリー」「クラフトチャレンジ」「お題」 | 常駐しない (使う時だけ立てる、11-01) | daily/README.md |
| スキン部長 | PoE2 で使える PoE1 のスキンの一覧のページ (?page=skins)・データ (アプリの mtx を移す・poe2db で裏取り)・絵。アクセス回数を増やさない | docs/org/skins/・src/views/skins/ ほか (owners.txt) | 「スキン」「MTX」「コスメ」 | 常駐しない (使う時だけ立てる、11-01) | skins/README.md |
| 最終チェック長 | 本番に上げる時の最後 (R-03 の ① 型チェック・版上げ・更新内容の日英・deploy:web・push・② 設計図の後片付け) | scripts/bump-version・build-changelog、src/data/changelog*.json、docs/pending-release.md、docs/org/dev/ (全部の部の決まり) | オーナーの「本番に出して」「リリース」 | 呼ぶ時だけ (上げ終わったら閉じる) | dev/README.md |
| 監査部長 | 決まり (設計図) ⇄ コード ⇄ 見張りの機械管理と、決まった項目の監査 (docs/spec/audit.md)。監査の中では直さず、直しの案を返す | docs/org/audit/・docs/spec/audit.md・docs/spec/rule-map/・scripts/audit-*・rule-map・check-all (owners.txt) | 「監査」「決まりとコードがずれていないか」 | 常駐しない (使う時だけ立てる) | audit/README.md |

迷いやすい境目:
- 共有と各画面 (オーナー 10-23): どの画面でも同じ物 (ページの枠・決まった挙動・同じゲームの物の部品) → デザイン部長、その作業の流れにしか無い物 → エミュ / シミュ。迷ったら画面で作らせ、2 つ目の画面で要った時に共有へ。
- 画面の見た目・操作 → エミュの画面ならエミュ部長、シミュならシミュ部長、両方で一緒の部品ならデザイン部長。決まり・確率・打てるかなど中身 → ジン部長。
- どの画面からでも、共通の部品 (src/components・for-share)・言語の切り替えと用語集・utils・web/ (ページの入口・移り方・タブ)・音 → デザイン部長。ゲームの名前・MOD の文などのデータ → ジン部長。
- エンジンと画面 (オーナー 10-25 夜): 結果が変わる物 (付き方・確率・固定・打てるか) はエンジン、見え方と操作は画面。画面はエンジンの関数を直に呼ぶ (入口は要らない)。打つ・読む・MOD の文や値を作る中身は画面に書かせず、無ければジンに足させる。シミュだけ・エミュだけの扱いは各画面の置き場 (services/simulator/sim-engine・paste、services/emulator/emu-engine、10-26。sim-engine・emu-engine/ の持ち主は 11-07 からジン)。確かめは「エミュの画面の同じ所と同じ答えか」を小さく (メモ feedback-sim-no-own-logic)。
- 数字が正しいかの確かめ・打ち方の比べ → 解析君 (画面・コードの直しは持ち物の部)。解析君が「エンジンに無い手」を見つけた → ジン部長。
- 要望・バグ → サーバー管理人が受けて再現と部を特定 → ブラックがその部へ。要望の返事の文と置く (本番に出た後) → サーバー管理人。
- サーバー (server/live・server/web、Discord・記録・相場・dev-gate) → サーバー管理人。server/live/src/sim.ts だけシミュ部長、server/live/src/daily/ と D1 の *_daily_*.sql はデイリー部長。
- 撮影 URL・録画モード・受け渡しの JSON の形 → Y-10 (動画編集長とジン部長を同じ commit で、ブラックが順に並べる)。
- 自分の commit の push → 仕事をした部長 (確かめは手元、Y-70)。本番 (版上げ・deploy:web) → 最終チェック長だけ (オーナーの OK の後)。
- poe2db の大きな照らし・外の動画 → リサーチ長、エンジンの写しの直しはジン部長。アプリ (src-tauri・craft-v2・trade2・market) → 凍結、振らない。

## 地図
- 今の様子: メモ black-board (ブラックの板、新しいブラックは最初に読む)。宛先は dev/todo.md、持ち物は owners.txt (`node scripts/owner-of.mjs`)、エンジンと画面の分け方は ARCHITECTURE.md の「部ごとの持ち場」。
- 決まりの元: 設計図 G-25・G-26b・G-28・R-08 (好みのメモは 12-02 に設計図へ上げた)。
- 外に出す物: G-08・R-07・R-20 (経緯のメモ feedback-replies)、docs/pending-release.md。
- 計画 docs/roadmap-2026-10.md、引き継ぎ MEMORY.md の「次のセッションへ」、迷ったら docs/ARCHITECTURE.md。
- 仕事の終わりに振り先と地図を直す (部が増えた・置き場が変わった時)。
