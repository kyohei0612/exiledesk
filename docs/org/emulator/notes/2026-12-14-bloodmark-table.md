# ブラッド MOD を poe2db の部位ごとの表に替えた (2026-12-14、ジン部長 jin-bloodmark1214)

オーナー 12-14「表に替える」→「たてて」(ブラック 271 経由)。元の紙 = `2026-12-14-poe2db-diff-auto.md` の 1 の 1 行目・3 の問い 1。設計図 E-43・E-43a を言い直した。

## 1. 替えた物

| 物 | 前 | 後 |
|---|---|---|
| ブラッド MOD の中身 | 仮ブラッド MOD 1〜10 (`marks-100.json` の `bloodMods`、3 品で共通・全部位で同じ 10 個) | poe2db us 12-14 の部位の頁の bloodmark の段 (`blood-mods-100.json`、64 種・183 段、部位ごと) |
| 部位ごとの数 | どの部位も 10 | アミュレット 9・指輪 5・ベルト 8・鎧 5〜7 (ring の鎧 12)・靴 3・手袋 4・兜 3・弓 4・クロスボウ 3・ダガー 4・片手メイス 4・片手剣 3・クォータースタッフ 6・槍 4・スタッフ 3・タリスマン 7・両手メイス 4・両手剣 4・杖 3。矢筒・バックラー・フォーカス・セプター・トラップ・str_dex_int の靴 / 手袋 / 兜は 0 (一般のサフィックスだけ) |
| 重み | 1000 ずつ | 1000 ずつ (`BLOOD_WEIGHT`、**仮置き**) |
| MOD レベル | 65〜82 | 全部 65 (poe2db の Level) |
| 一般のサフィックスと混ぜるか | 混ぜる | 混ぜる (変えない) |
| 作り直し | 手で書いた | `node scripts/build-blood-mods-100.mjs [--cache …]` |

- id は `BloodVial/<クライアントの行の id>` (クライアントに無い 13 種は `BloodVial/Poe2db_<頁>_<文>`)。`isBloodMod` (BloodVial/ 始まり) はそのまま効く。
- 系統は poe2db の ModFamilyList (一般の MOD と同じ系統なら品に同じ系統があると付かない = E-11a)。系統の無い段 (Grants Skill など) は MOD ごとの系統。
- 部位の頁の対応は `pageOf` (スタッフ・杖・クロスボウの属性の行はまとめた頁)。

## 2. 決めた事と理由

1. **重みは 1000 の同じ値の仮置き**: poe2db の DropChance もクライアント 1.0.0.1 の spawn_weights も全部 1 (未公開)。一般のサフィックス (重み数百〜千) と混ぜて引くので、1 のままだと専用の MOD がほぼ出ない。12-09 の仮と同じ「一般の MOD と並ぶ値」にした。本物の重みが出たら差し替える。今の出方 (エンジンで 400 回ずつ) はリフォージの 17〜33% がブラッド MOD。
2. **混ぜ引きは変えない**: 確定で専用の MOD が付くか (表だけから引くか) は保留 ③。今の決まりのまま、一般のサフィックス (MOD レベル 65 以上) + その部位の表。
   - 参考 (決めには使っていない): クライアント 1.0.0.1 ではこの表の MOD は一般の MOD (domain 1) と別の **domain 30** にあり、spawn_weights も 1。別の置き場から引く作りにも見える (猫ごたつさん 12-14「特殊な MOD が確定っぽい」と合う)。③ を決める時の材料。
3. **トラップの頁の 2 段は入れない**: 12-14 にトラップの頁に両手武器の形の MOD が重み 1 で 120 段増え、poe2db の表示の誤りの見立て (猫ごたつさん 12-12「トラップの MOD は DB 側が間違っているので参照しないで」)。2 段のうち AdditionalFreezeConsumption はクォータースタッフの MOD (クライアントの札 warstaff)、ImpaleSurpassingChanceExtraction はクライアント 1.0.0.1 に無い。ただし E-10 の履歴 (12-11) に poe2db 1.0「トラップは両手の武器」の記述があるので、トラップが本当に両手武器の表を引くと分かったら入れ直す (台本の `SKIP_PAGES` から外すだけ)。
4. **セプターは poe2db に段が無い**: クライアント 1.0.0.1 には scepter の札の bloodmark の MOD が 2 つあるが、poe2db の Sceptres の頁には出ていない。オーナーの決め (poe2db の表) どおり入れていない。

## 3. 日本語の文

- jp の頁 (poe2db-pages-2026-12-14) には bloodmark の段はトラップの 2 段だけ。部位の頁の日本語は無い。
- 日本語はクライアント 1.0.0.1 の mods.ja.json から当てた: 64 種のうち **42 種**。
- 当たらない 22 種は英語の文のまま (画面の日本語でも英語):
  - クライアントに無い 13 種: Grants Skill の 10 種 (Unleash・Impurity・Spellslinger・Sigil of Power・Purity of Fire / Ice / Lightning・Withering Presence・Heart of Ice・Decompose)、Bows の Always Poison on Hit with Attacks・Repeatable Attacks …・Crossbows の … double Projectiles of Merging Skills
  - クライアントの日本語が英語のまま 6 種 (Crossbow の final bolt・Spear の Corrupted Blood・Staves の Physical Spell Hits・Talisman 2 種・Haunted)
  - 値の形が合わない 3 種 (Mage's Legacy = クライアントは「Legacy of (1-14)」、Curse の持続時間 = poe2db (-50—30) とクライアント (30--50)、Impales = クライアントは英語のまま)
  - 12-14 夜 (jin-impales1214): Impales の 1 種は台本の `OUR_JA` に自前の訳を足した (「スラムスキルによるヒットは串刺しを#回付与する」。クライアントの mods.ja・stat_descriptions・poe2db jp のどれにも日本語が無い)。残り 21 種は英語のまま
  - 12-14 夜 (jin-bloodja1214、オーナー「たてて」): 残り 21 種に日本語を付けた。**英語のままの行は 0**。公式 11 種は台本の `OFFICIAL_JA`、自前 10 種は `OUR_JA` (下の表)。用語は `src/i18n/keywords-ja.json` (クライアントのキーワード) とスキルの名前 `skills-ja-client.json`・`unique-mods-ja.json`

| 英語 (poe2db) | 日本語 | 出どころ |
|---|---|---|
| Grants Skill: Impurity / Sigil of Power / Purity of Fire / Purity of Ice / Purity of Lightning / Heart of Ice / Decompose | スキルを付与: インピュリティ / シギルオブパワー / ピュリティオブファイヤー / ピュリティオブアイス / ピュリティオブライトニング / ハートオブアイス / デコンポーズ | 公式 (`unique-mods-ja.json` に同じ英文の行) |
| Grants Skill: Unleash / Spellslinger / Withering Presence | スキルを付与: アンリーシュ / スペルスリンガー / ウィザリングプレゼンス | 公式 (形は上の行、名前は `skills-ja-client.json`) |
| Curse Skills have #% reduced Skill Effect Duration | 呪いスキルのスキル効果持続時間が#%減少する | 公式 (クライアントの日本語の文。値の幅が poe2db と違って当たらなかっただけ) |
| Legacy of Mage's Legacy | メイジの遺産 | **自前** (クライアントは「(1-14)の遺産」で番号の所に遺産の名前が入る。poe2db は番号の所に「Mage's Legacy」と入れた形なので、キーワードの「メイジの遺産」だけにした) |
| Always Poison on Hit with Attacks | アタックによるヒット時に常に毒を付与する | **自前** (「[Attack] によるヒット時に…毒を付与する」「…常に毒を付与する」の公式の行を組んだ) |
| Repeatable Attacks have #% chance to Repeat an additional time | 繰り返し可能アタックは#%の確率で追加で1回繰り返す | **自前** (「繰り返し可能アタック」「繰り返す」は公式の行) |
| #% chance to double Projectiles of Merging Skills | #%の確率でマージスキルの投射物が2倍になる | **自前** (キーワード Merging = マージ・Projectile = 投射物) |
| The final bolt of Crossbow Attacks inflicts Bleeding on Hit | クロスボウアタックの最後のボルトはヒット時に出血を付与する | **自前** |
| Inflict Haunted for # seconds on Blinding an enemy | 敵を盲目にした時にホーンテッドを#秒間付与する | **自前** (Haunted は用語の日本語もどこにも無い。「ホーンテッド」はカナの仮。Blind = 盲目) |
| Inflicts Corrupted Blood equal to #% of Physical Hit Damage | 物理ヒットダメージの#%に等しい穢れた血を付与する | **自前** (Corrupted Blood = 穢れた血) |
| Physical Spell Hits inflict Bleeding | 物理スペルによるヒットは出血を付与する | **自前** |
| Lunar Blessing remains active in Bear and Wyvern Forms | ルナーブレッシングはクマ形態およびワイバーン形態でも有効なままになる | **自前** (スキル名は `skills-ja-client.json`、形態はキーワード) |
| Walking Calamity remains active in Werewolf and Wyvern Forms | ウォーキングカラミティはウェアウルフ形態およびワイバーン形態でも有効なままになる | **自前** (同上) |

  - Purity of Fire は MOD の行 (`unique-mods-ja`)・ジェムの名前 (`items-ja-client`) が「ファイヤー」、`skills-ja-client` だけ「ファイア」。MOD の行に合わせた。
  - クライアントやパッチで公式の日本語が出たら、台本の作り直しでクライアントの文が先に当たる (`OFFICIAL_JA`・`OUR_JA` は当たらない行だけに効く)。
- 片手メイスの「Spend an Endurance Charge … Trigger Crater」の日本語はクライアントの文のまま「…埋もれた刃をトリガーする」(英語と技の名前が違う。クライアントの訳)。

## 4. ほかの部へ (渡し先はブラック)

- **エミュ部長**: `src/views/craft-stage/use-forge-rows.ts` の札「ブラッド MOD (血の小瓶の専用 MOD、中身は仮)」は、中身は poe2db の表になったので「重みは仮」などに (持ち場の外なのでジン部長は触っていない)。
- **シミュ部長**: 設計図 `sim-rules-hand.md` の A1 の「仮ブラッド MOD」を「ブラッド MOD」に (言葉だけ。木に出さない決まりは同じ = 部位の置き場 pools に入れていないので一般の抽選・候補には出ない)。

## 確かめた物

- 外の正解との照らし: poe2db us 12-14 の写し 57 枚の bloodmark の段を台本で全部抜いた (185 段 = 42 枚。紙の数と合う)。クライアント 1.0.0.1 (datamine-2026-12-11 の mods100) の domain 30 の行と名前・系統・文の形で当てた。
- エンジンで回した (scratchpad の台本、CLIENT100=1、組み立て = applyExtras): 表 64 種はデータの MOD の表に全部あり、組み立ての後段で変わった物 0。22 部位でリフォージを 400 回ずつ: 表のある部位はその部位の表の MOD だけが出た (表の外 0、MOD レベル 65・サフィックス・固定)、表の無い部位 (矢筒・フォーカス・バックラー・セプター・トラップ) は 0。
- 見張り: vue-tsc 誤り 0・check-engine-entry「増えた所なし」・check:htc「全部 OK」。check-spec-guards の ① (E-43a) ② (E-43) は前からある紙の書き方の指摘 (この直しで見張りの所は変えていない)。
- テスト: 回していない (G-26d)。`tests/marks-100.test.ts` の 1 行 (仮ブラッド MOD の名前を見ていた所) を「槍の表の MOD か」に書き直した。
- 画面: 見ていない (札の文はエミュ部長の持ち場)。
