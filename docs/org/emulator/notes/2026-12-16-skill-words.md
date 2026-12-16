# MOD の文の中のスキル名の洗い出し (skillwords1216、ジン部長 12-16)

オーナー 12-16「ブラッドモッドでdbに線が引かれてないけどスキル見たいな名前の奴多いでしょ○○をトリガーするやらスキル名の表記なの洗ってそれ多分スキルあるから洗って欲しい」(ブラック 271 経由、頼みの紙 skillwords1216-brief.md)。

## やり方
- **選んだ方 = ① スキル名の一覧で MOD の文を全部当てる** (オーナー 12-16「スキル名で全部ソートするかMOD名でスキルに辞書引きさせるか効率良い方ですすめて」)。理由: MOD の文にはスキルの印が無いので、② の「文から辞書で引く」も結局は文の中から名前の場所を探すことになり、① と同じになるため。① なら長い名前を先にした 1 本の当てで済み、台本で 1 回回せば文に出た名前だけが小さな表 (words) に残る (画面は 1500KB のジェムの表を読まずに済む)。
- 台本 `scripts/build-skill-grants.mjs` (「スキルを付与」の表と同じ台本) に足した。出力は `src/i18n/skill-grants.json` の `words` = 文に出た形 → 札の鍵 (gem-hover-en.json の鍵)。手で書かない。
- 当てる文: mods-bundle (text_en / text_ja、印は外す)・mod-text-ja・mod-text-ja-100・unique-mods-ja・blood-mods-100 (ブラッドモッド)。フォージマークは印の MOD (mods-bundle の MOD がそのまま印になる) なので mods-bundle で見ている。
- 名前の元 (クライアント 1.0): gem-hover-en の `k` が skill・meta の物。日本語名は gem-hover-ja の `n` と skills-ja-client.json (クライアントの ActiveSkills の名前)。
- 外す物:
  - サポートジェム (Freeze・Fork・Daze・Shock・Maim など、キーワードと同じ言葉ばかりで、文の中ではキーワードの意味)。
  - キーワードの言葉表 mod-terms.json にある名前 (Flammability・Parry・Grenade など)。キーワードの説明が先。
  - パッシブの行 (`Allocates X`・`X を割り当てる`・`Passives in Radius of X`・`Xを中心とする範囲内`)。名前が同じノータブル・ジュエルのため。
  - 「スキルを付与」の行 (今までの表 en / ja のまま)。
  - 名前が同じでスキルでない物 (台本の DENY): Nightmare (地名)・Reflection (Shock Reflection)・Radiance (Golden Radiance)・Sacrifice・Rampage・Intimidate (状態)・Impurity (Vaal Impurity of Fire の中)・Conduit (ジュエル)・Haemorrhage (`Has Haemorrhage`、スキルか分からないので外した)。
- 当て方: 英語は語の境目。小さな語の大文字 (`Engulf In Darkness`) と複数語の名前の末の s の無い形 (`Toxic Pustule`) も同じスキル。日本語はカタカナの続きの中では当てない (「スモール」の中のモールを当てない)、「スキル」の前は切れ目 (「全てのファイヤーボールスキルのレベル」)。

## 数
英語 259 の形・日本語 259 の形 (スキルは英語 258・日本語 257。2 つの言葉で違うのは下の 3 つ)。大半は「+# to Level of all X Skills / 全てのXスキルのレベル +#」(mod-text-ja = ユニーク・腐敗など)。ブラッドモッドの「トリガー」の行は 12 行すべて引けた。

## ブラッドモッドの「トリガー」の行 (12 行、全部引けた)
| 英語の文 | 日本語の文 | 英語で引けた名前 (→ 鍵) | 日本語で引けた名前 → 鍵 |
|---|---|---|---|
| Trigger Blood Nova when you use a Life Flask | ライフフラスコを使用した時にブラッドノヴァをトリガーする | Blood Nova | ブラッドノヴァ → Blood Nova |
| Trigger Toxic Pustule when you Poison an enemy | 敵に毒を付与した時にトキシックパストゥールをトリガーする | Toxic Pustule → Toxic Pustules | トキシックパストゥール → Toxic Pustules |
| Trigger Ice Fragments when you Hit a Frozen enemy | 凍結状態の敵にヒットした時にアイスフラグメントをトリガーする | Ice Fragments | アイスフラグメント → Ice Fragments |
| Trigger Engulf In Darkness on Hit with Chaos Skills | 混沌スキルによるヒット時にエンガルフインダークネスをトリガーする | Engulf In Darkness → Engulf in Darkness | エンガルフインダークネス → Engulf in Darkness |
| Trigger Impaling Blade when you Heavy Stun an enemy | 敵をヘビースタンさせた時にインペイリングブレードをトリガーする | Impaling Blade | インペイリングブレード → Impaling Blade |
| Spend an Endurance Charge if able when you Slam to Trigger Crater | スラムした時に可能ならばエンデュランスチャージを1個消費し、埋もれた刃をトリガーする | Crater | 埋もれた刃 → Buried Blade |
| Trigger Skittering Stone on Slam | スラム時に這い回る石をトリガーする | Skittering Stone | 這い回る石 → Skittering Stone |
| Trigger Flesh Chunks on kill | キル時にフレッシュチャンクをトリガーする | Flesh Chunks | フレッシュチャンク → Flesh Chunks |
| Spend a Power Charge if able when you Hit an enemy to Trigger Moonbeams | 敵をヒットした時に可能ならばパワーチャージを1個消費し、ムーンビームをトリガーする | Moonbeams | ムーンビーム → Moonbeams |
| Trigger Elemental Discharge when you Consume Ignite | 発火を消費した時にエレメンタルディスチャージをトリガーする | Elemental Discharge | エレメンタルディスチャージ → Elemental Discharge |
| Trigger Accelerated Growth when you Drench an enemy | 敵をずぶ濡れにした時に成長の加速をトリガーする | Accelerated Growth | 成長の加速 → Accelerated Growth (skills-ja-client から。gem-hover-ja の名前は英語のまま) |
| Your Sand Disks are Vampiric / Trigger Blood Pool when your Sand Disks expire | サンドディスクは吸血になる / サンドディスクの効果が切れた時にブラッドプールをトリガーする | Blood Pool | ブラッドプール → Blood Pool (skills-ja-client から。札の名前は「血だまり」) |

## 引けない・食い違う物 (作らない、並べるだけ)
1. **Crater と埋もれた刃**: 英語の文は Crater、日本語の文は「埋もれた刃」(= Buried Blade) で、2 つの言葉で違うスキルを指す。どちらもクライアントにあるジェム。今は文どおり英語は Crater、日本語は Buried Blade の札を出す。どちらが正しいかはゲームで確かめが要る (データの訳の元の食い違い)。
   - 12-16 の調べ (jin-10-data): **正しいのは Crater の見込みが高い (日本語の訳の誤り)**。① MOD の id `ConquerorsGrantsSpendEnduranceChargeToTriggerCraterOnSlamLanding1`・stat `spend_endurance_charge_to_trigger_crater_on_slam_landing` がどちらも Crater ② Crater の札の説明「スラム使用時にエンデュランスチャージを使用し、複数の亀裂を生成する」が MOD の文 (スラム・エンデュランスチャージ) と合う。埋もれた刃は「地面からブレードを出現させ…雷の連鎖」で合わない ③ 日本語の「埋もれた刃」はクライアント 1.0.0.1 の mods.ja と poe2db jp 12-16 の部位の頁 (片手メイス・タリスマン) の両方にある = ゲームの日本語そのものの誤り。「埋もれた刃」が出る MOD の文はこの 1 つだけ。
   - 直していない (オーナーの決め → **12-16 決め: A。オーナー「3つのきめはおすすめで」(ブラック 272 経由)。入れた = 台本 build-skill-grants.mjs の `JA_WORD_FIX` で words の ja「埋もれた刃」→ Crater、作り直しの差はこの 1 行だけ**): 案 A = 文はゲームのまま「埋もれた刃」、札だけ Crater (クレーター) を出す (words の ja「埋もれた刃」→ Crater。台本 build-skill-grants.mjs に名指しの 1 行) / 案 B = 今のまま (文も札もゲームの日本語どおり) / 案 C = 文を「クレーター」に自前で直す (E-01 の poe2db に合わせるから外れる。12-15「仮の日本語を作らない」とも合わない)。おすすめは A。
2. **Incendiary Shot の日本語**: mod-text-ja の訳が「インセンディアリ―ショット」(横線「―」U+2015)、ジェムの名前は「インセンディアリーショット」(長音「ー」)。字が違うので日本語の文だけ引けない (訳の表の字の誤り。直すなら訳の表の持ち主へ)。
3. **Raging Spirit**: 英語の文の `Raging Spirit` (単数) も Raging Spirits の札にしている (末の s の決まり)。
4. 「スキルを付与」の表の札の無い名前 (前から): Compose Requiem・Skeletal Warrior Minion。

## 表示 (U-12u)
文の中の名前は `[gem:鍵|名前]` の印にして、表の破線 (g-dash-word) とスキルの札 (GemHoverCard) を出す案。表示のファイル (mod-words.ts・RichText.vue) と設計図 shared-ui.md はデザインの持ち場 (G-41 でフックが止めた) なので、ジンは表と台本まで。表示の直しの案は共有メモ skillwords1216-display-patch.md。

## 12-16 jin-10-data の照らしで出たほかの決め (オーナー「3つのきめはおすすめで」)
- フラックス 4 種の日本語の説明: A = ゲームの文 (「全ての…変換する」) のまま、直さない。クライアント 1.0 も poe2db jp も古い文で、動き (1 つだけ変える・同じ属性があれば打てない、E-73 の 1.0 の行) は前から入っている。
- ルーン系の 1.0 (`runes100On`、クイポラトルのソウルコアの 1 つまで・解放のルーンの値ほか): 本番で切ったまま、直さない (オーナー 12-09「ルーン関係ソウルコアは実装まだでいいや」のまま)。
