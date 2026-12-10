# PoE2 1.0.0 パッチノート — クラフトに関わる項目の一覧

元: https://pathofexile2.com/news/683 (全 1720 項目) から抜いた 207 項目。[数字] は元の英文の行番号 (内部の控えの行)。「関係が薄いかも」は迷って入れた物。
日本語の名前はリポの src/i18n (currency-hover-ja.json ほか) で照らし、無い物はカタカナ (英語)。

| 節 | 項目 | うち関係が薄いかも |
|---|---|---|
| 新しいクラフト | 7 | 0 |
| カレンシー・お告げの動き | 25 | 6 |
| MOD の変更 | 47 | 3 |
| ベースアイテム | 83 | 0 |
| その他 | 45 | 8 |

## 新しいクラフト


### 元の節: コンカラーズ・オブ・レイクラスト リーグ

- [17] Conquer castles to uncover their treasury rooms. Alongside piles of gold and useful items, you'll often find a new type of crafting material that lets you reforge your gear, replacing unwanted modifiers with random fractured modifiers which are then locked onto the item even when doing other crafts.
  - 城を征服すると宝物庫が見つかります。山積みのゴールドや役立つアイテムに加えて、新しい種類のクラフト素材がよく見つかります。これは装備を作り直す素材で、不要なモッドをランダムなフラクチャーモッドに置き換えます。置き換わったモッドは、他のクラフトをしてもアイテムに固定されたままです。
  - 解説: 新しい作り直し (フォージマーク・ブラッドマーク) の入口。素材の名前と働きは節の終わりの「パッチノートの外の調べ」。落ちる率・1 回で付く数は不明。 (出どころ: パッチノート)

### 元の節: アイテムの変更

- [1332] Added new Socketable: Soul Core of Vizoma.
  - 新しいソケット可能アイテムを追加: ヴィゾマのソウルコア。
  - 解説: 部位: 武器 (ジンのデータ)。中身は poe2db で「1 つだけ / マーシャルウェポン 命中力 +150 / ワンド・スタッフ スペルのクリティカルヒット率 30% 増加」。出る場所・重みは不明。 (出どころ: パッチノート・ジンのデータ・poe2db)
- [1340] Added 7 new Aldur's Legacy Runes.
  - アルダーの遺産のルーンを 7 種類追加。
  - 解説: 7 種の名前と元のユニークは不明 (poe2db の一覧は 12-08 時点で 1.0 前の名前のまま)。作り方は前と同じく、コラプトしていないカルグール・エゾマイトのユニークを壊して作る (ジンのデータ)。 (出どころ: パッチノート・ジンのデータ・poe2db)
- [1438] Added 18 new Suffix Modifiers that can roll on Weapons..
  - 武器に付く新しいサフィックスのモッドを 18 個追加。
  - 解説: 18 個の名前・数値・重み・段は不明 (パッチノートに一覧なし、poe2db は 1.0 前)。武器のサフィックスの候補が増える = 狙うサフィックスが出にくくなる (推測)。 (出どころ: パッチノート・poe2db・推測あり)
- [1454] Added 16 new Jewel Modifiers relating to Duelist, Shadow and Warrior.
  - デュエリスト・シャドウ・ウォーリアーにかかわる新しいジュエルのモッドを 16 個追加。
  - 解説: 名前・数値・重みは不明。デュエリスト・シャドウ・ウォーリアー向け = 新クラスに合わせた追加と思われる (推測)。 (出どころ: パッチノート・推測あり)
- [1455] Added 14 new Time-Lost Jewel Modifiers relating to Duelist, Shadow and Warrior.
  - デュエリスト・シャドウ・ウォーリアーにかかわる新しいタイムロストジュエル (Time-Lost Jewel)のモッドを 14 個追加。
  - 解説: 名前・数値は不明。タイムロストジュエルの候補が増える = 狙う MOD は出にくくなる (推測)。 (出どころ: パッチノート・推測あり)
- [1475] Added a new set of Prefix Modifiers that can roll on Belts that grant your Flasks +0.56-0.62 Flask Charges per second at the highest Tier.
  - ベルトに付く新しいプレフィックスのモッドを追加。最高ティアで「フラスコは毎秒フラスコチャージ +0.56〜0.62」を与えます。
  - 解説: 部位: ベルト。ベルトのフラスコチャージが合金 (迅速の合金のベルト、この下の節で削除) から普通のプレフィックスへ移った形。下のティアの値・重みは不明。 (出どころ: パッチノート)

### パッチノートの外の調べ (公式の文ではない・12-08 時点)

- 中身と出どころは new-craft.md (パッチノートの項目ではないので数に入れない)

## カレンシー・お告げの動き


### 元の節: アイテムの変更

- [1333] The Celestial Alloy now grants 5-8% increased Critical Hit Chance when used on Martial Weapons (previously 5-8% increased Attack Speed).
  - 天体の合金は、マーシャルウェポンに使うとクリティカルヒット率が 5〜8% 増加するようになりました (前はアタックスピードが 5〜8% 増加)。
  - 解説: 部位: マーシャルウェポン。前: 天体の合金 = 命中力 +327〜427 と アタックスピード 5〜8% 増加 (ジンのデータ)。今: アタックスピードの所がクリティカルヒット率 5〜8% 増加に。命中力の行が残るかは書いてない (不明)。スタッフ・ワンドの「最大マナ・全スペルスキル +1」は変更なし。 (出どころ: パッチノート・ジンのデータ)
- [1334] The Swift Allow no longer grants Flasks Gain 0.75-1 Charges per Second when used on a Belt.
  - 迅速の合金 (Swift Alloy)は、ベルトに使ったとき「フラスコは毎秒 0.75〜1 チャージを得る」を与えなくなりました。(元の記事の綴りは「Swift Allow」)
  - 解説: 部位: ベルト。迅速の合金がベルトに付ける MOD が無くなる (前: フラスコは毎秒 0.75〜1 チャージ)。ベルトに使えなくなるのか、別の MOD になるのかは不明。代わりにベルトの普通のプレフィックスにフラスコチャージが追加 (新しいクラフトの節)。 (出どころ: パッチノート)
- [1335] Chilling, Blazing, Crackling and Void Fluxes now transform a single random modifier to their corresponding type, and can no longer create multiple modifiers of the same type.
  - 冷却フラックス (Chilling Flux)・火炎フラックス (Blazing Flux)・雷撃フラックス (Crackling Flux)・虚無フラックス (Void Flux)は、ランダムなモッド 1 つを対応する種類に変えるようになり、同じ種類のモッドを複数作れなくなりました。
  - 解説: 前: 付いている火・冷気・雷の耐性 MOD を全部、同じ強さのその属性の耐性へ変えた。今: ランダムな MOD 1 つだけを変える。同じ種類の MOD を 2 つ作れなくなった = 狙いの属性の耐性が既にある品では、その属性へは増やせない。候補が耐性 MOD だけか・選ばれ方の重み・変えられる物が無い時に打てるかは不明。 (出どころ: パッチノート)
  - 解説: 前の変わり方 (poe2db の対応表、1.0 前): 火・冷気・雷 +6〜10% ↔ 混沌 +4〜7% / +11〜15 ↔ +8〜11 / +16〜20 ↔ +12〜15 / +21〜25 ↔ +16〜19 / +26〜30 ↔ +16〜19 / +31〜35 ↔ +20〜23 (火・冷気・雷どうしは同じ数値)。1.0 でこの表が変わるかは不明。新しいフラックスの追加はパッチノートに無い。ジンのデータ・poe2db の説明文は 12-08 時点で「全ての耐性モッドを変換」のまま。 — 出どころ: poe2db・ジンのデータ
- [1336] Fracturing Orbs can now only be used on a Rare item with at least 4 Fracturable Modifiers (previously 4 Modifiers).
  - フラクチャーオーブは、フラクチャーできるモッドを 4 つ以上持つレアアイテムにだけ使えるようになりました (前はモッド 4 つ)。
  - 解説: 前: MOD が 4 つ以上のレアに使えた (冒涜 MOD も数に入った)。今: フラクチャーできる MOD が 4 つ以上要る = 冒涜 MOD などは数えない。固定するのは今まで通りランダムな 1 つ。 (出どころ: パッチノート)
- [1337] Desecrated Modifiers now state that they cannot be Fractured.
  - 冒涜モッドに「フラクチャーできない」と書かれるようになりました。
  - 解説: 説明の追加。冒涜 MOD は前からフラクチャーの候補にならない (フラクチャーオーブは他の MOD を選ぶ)。この下のフラクチャーオーブの条件と合わせて読む。 (出どころ: パッチノート)
- [1338] Essence of the Breach now applies +20% to Maximum Quality as a Fractured Modifier.
  - ブリーチのエッセンスは「品質の最大値 +20%」をフラクチャーモッドとして付けるようになりました。
  - 解説: 部位: 宝飾品 (ジンのデータ)。前: 品質の最大値 +20% が普通の MOD として付いた。今: フラクチャー MOD として付く = 消せない・後のフラクチャーオーブが使えない (フラクチャー MOD は 1 品に 1 つ)。この MOD を外して他を作るクラフトはできなくなる。 (出どころ: パッチノート・ジンのデータ)
- [1355] Omen of Sinistral Crystallisation and Omen of Dextral Crystallisation now state that they also work with Alloys, this is purely a descriptive change.
  - 左側の結晶化のお告げと右側の結晶化のお告げに、合金にも効くことが書かれるようになりました。説明だけの変更です。
  - 解説: 説明だけの変更。合金も「プレフィックスだけ / サフィックスだけを取り除く」の対象になる事が文に書かれた (前から効いていた)。 (出どころ: パッチノート)
- [1373] The Ancient Potent Liquid Melancholy Emotion now grants the Upgrades Radius to Large crafted Modifier (previously Very Large).
  - 古代の強力な液化した憂鬱のエモーションは、クラフトモッド「半径を大に引き上げる」を与えるようになりました (前は特大)。
  - 解説: 部位: タイムロストジュエル。クラフト MOD の半径が特大 → 大に下がる。 (出どころ: パッチノート)
- [1459] Ancient Liquid Despair now grants increased Ailment Magnitude on Emeralds (previously Critical Hit Chance for Attacks).
  - 古代の液化した絶望は、エメラルドに使うと状態異常の大きさの増加を与えるようになりました (前はアタックのクリティカルヒット率)。
  - 解説: 部位: エメラルドのタイムロストジュエル。付くクラフト MOD が アタックのクリティカルヒット率 → 状態異常の大きさの増加 に。数値は不明。 (出どころ: パッチノート)
- [1460] Ancient Liquid Despair now grants Increased Skill Effect Duration when applied to Sapphires (previously Critical Hit Chance for Spells).
  - 古代の液化した絶望は、サファイアに使うとスキル効果持続時間の増加を与えるようになりました (前はスペルのクリティカルヒット率)。
  - 解説: 部位: サファイアのタイムロストジュエル。スペルのクリティカルヒット率 → スキル効果持続時間の増加。数値は不明。 (出どころ: パッチノート)
- [1461] Concentrated Liquid Fear now grants Critical Hit Damage on all Jewels (previously Warcry Speed, Critical Hit Damage for Attacks and Critical Hit Damage for Spells).
  - 濃縮された液化した恐怖は、すべてのジュエルでクリティカルヒットダメージを与えるようになりました (前はウォークライスピード、アタックのクリティカルヒットダメージ、スペルのクリティカルヒットダメージ)。
  - 解説: 部位: 基本ジュエル (ジンのデータ)。前は宝石ごとにウォークライスピード・アタック/スペルのクリティカルダメージ。今はどのジュエルでもクリティカルヒットダメージ。数値は不明。 (出どころ: パッチノート・ジンのデータ)
- [1462] Ancient Concentrated Liquid Fear now grants Critical Hit Damage on all Jewels (previously Warcry Speed, Critical Hit Damage for Attacks and Critical Hit Damage for Spells).
  - 古代の濃縮された液化した恐怖は、すべてのジュエルでクリティカルヒットダメージを与えるようになりました (前はウォークライスピード、アタックのクリティカルヒットダメージ、スペルのクリティカルヒットダメージ)。
  - 解説: 部位: タイムロストジュエル。1461 と同じ変更の古代版。数値は不明。 (出どころ: パッチノート)
- [1463] The Ancient Potent Liquid Melancholy now grants Any Time-lost Jewel: Upgrades Radius to Large and 25% reduced effect of Small Passive Skills in Radius (previously no reduced effect).
  - 古代の強力な液化した憂鬱は「どのタイムロストジュエルでも: 半径を大に引き上げ、範囲内の小さなパッシブスキルの効果が 25% 減少」を与えるようになりました (前は効果の減少なし)。
  - 解説: 部位: タイムロストジュエル。半径が大に上がるのは同じだが、半径内の小さなパッシブの効果が 25% 下がる欠点が付いた。 (出どころ: パッチノート)
- [1464] The +1 Prefix Modifiers Allowed and +1 Suffix Modifier Allowed Jewel Modifiers granted by the Ancient Potent Liquid Contempt and Ancient Liquid Contempt are now considered Fractured Modifiers.
  - 古代の強力な液化した軽蔑と古代の液化した軽蔑が与えるジュエルのモッド「プレフィックスのモッドを +1 付けられる」「サフィックスのモッドを +1 付けられる」は、フラクチャーモッドとみなされるようになりました。
  - 解説: 部位: ジュエル。+1 プレフィックス / +1 サフィックスの MOD がフラクチャー MOD 扱いに = 消せない・フラクチャーオーブは使えなくなる (フラクチャー MOD が既にあるため、推測)。 (出どころ: パッチノート・推測あり)
- [1493] Lament, Portent, Absent and Corona Amulets no longer always generate as Normal Rarity when created from The Genesis Tree.
  - 嘆き・前兆・不在・コロナのアミュレットは、創世の木 (The Genesis Tree)から作られたとき、常にノーマルのレアリティで作られることはなくなりました。
  - 解説: 部位: アミュレット (創世の木から作る物)。前は必ずノーマル。今はマジック・レアで出る事もある = 最初から MOD 付きで出る (レアリティの確率は不明)。 (出どころ: パッチノート)

### 元の節: エンドゲームの変更

- [1509] Doryani's Archaic Corruption Atlas Master Option now additionally has 13% chance when Corrupting Essences to Corrupt them an additional time. Updated the description of Essence Corruption source to clarify you're Corrupting the Essence, rather than Corrupting the Essence Monster, to differentiate Corrupted Monster bonus from Archaic Corruption.
  - ドリヤニのアトラスマスターの選択肢「古のコラプト (Archaic Corruption)」に「エッセンスをコラプトしたとき 13% の確率でもう 1 回コラプトする」も付きました。エッセンスのコラプトの出どころの説明を直し、エッセンスのモンスターではなくエッセンスをコラプトすることをはっきりさせ、コラプトしたモンスターのボーナスと古のコラプトを区別しました。
  - 解説: エッセンスのコラプトが 13% でもう 1 回かかる = コラプトしたエッセンスが手に入りやすい。アトラスの選択肢を取った時だけ。 (出どころ: パッチノート)

### 元の節: リーグの変更

- [1524] Amanamu's Void Omens now only have a chance to drop, rather than being 100% chance. All Abyssal Omens now scale with quantity modifiers but have a lower base chance to drop.
  - アマナムの虚無のお告げ (Amanamu's Void Omens)は 100% ではなく、一定の確率でだけ落ちるようになりました。すべてのアビサルのお告げは数量のモッドで伸びるようになりましたが、基礎のドロップ率は下がりました。
  - 解説: アマナムの虚無のお告げは確定ドロップでなくなった。アビスのお告げは数量の MOD で増えるが、元の率は下がった = 量の多いマップほど得。率の数値は不明。 (出どころ: パッチノート)
- [1527] (関係が薄いかも) The following Ritual Omens are no longer obtainable: Omen of Chaotic Rarity, Omen of Chaotic Quantity, Omen of Chaotic Monsters, and Omen of Chaotic Effectiveness.
  - 次のリチュアルのお告げは手に入らなくなりました: カオスのレアリティのお告げ、カオスの数量のお告げ、カオスのモンスターのお告げ、カオスのエフェクティブのお告げ。
  - 解説: 4 種はウェイストーンのカオスオーブ用 (ジンのデータ)。もう手に入らない = ウェイストーンの作り直しで特定の MOD を避ける手段が無くなる。手持ちが使えるかは不明。 (出どころ: パッチノート・ジンのデータ)

### 元の節: ユニークアイテム

- [457] (関係が薄いかも) A Vaal Cultivation Orb can no longer remove the modifier that causes you to lose all power charges on reaching maximum power charges.
  - ヴァール培養のオーブで「パワーチャージが最大数に達するとすべて失う」モッドを消せなくなりました。
  - 解説: ヴァール培養のオーブの置き換えで、この欠点の MOD は消えなくなった = この欠点は残る前提で作る。 (出どころ: パッチノート)
- [466] (関係が薄いかも) The following modifiers have been added to the Vaal Cultivation Orb pool: Lose 4% of maximum Life per second, 7% increased Damage over Time per 100 maximum Life, 3% increased Decay inflicted per 100 maximum Life. Lose 4% of maximum Life per second, Minions have 2% increased Critical Hit Chance per 100 of your maximum Life, Minions deal 7% increased Damage per 100 of your maximum Life.
  - ヴァール培養のオーブの抽選に次のモッドを追加: 「毎秒最大ライフの 4% を失う、最大ライフ 100 につき継続ダメージが 7% 増加、最大ライフ 100 につき与えるディケイ (Decay)が 3% 増加」「毎秒最大ライフの 4% を失う、自分の最大ライフ 100 につきミニオンのクリティカルヒット率が 2% 増加、自分の最大ライフ 100 につきミニオンのダメージが 7% 増加」。
  - 解説: ヴァール培養のオーブで出る MOD に、最大ライフ比例の MOD が増えた。重みは不明。 (出どころ: パッチノート)
- [467] (関係が薄いかも) The following modifiers have been removed from the Vaal Cultivation Orb Pool: Non-Channelling Spells have 3% increased Spell Critical Hit Chance per 100 maximum Mana, and Non-Channelling Spells deal 6% increased Damage per 100 maximum Mana.
  - ヴァール培養のオーブの抽選から次のモッドを削除: 「チャネリングでないスペルは最大マナ 100 につきスペルのクリティカルヒット率が 3% 増加」「チャネリングでないスペルは最大マナ 100 につきダメージが 6% 増加」。
  - 解説: 最大マナ比例のスペルの MOD 2 つが候補から外れた = 狙えなくなった。 (出どころ: パッチノート)
- [411] (関係が薄いかも) Corrupting a Headhunter Unique Belt now has a chance to grant a special Corruption Enchantment that causes a specific stolen Modifier to be replaced with a different specific Modifier instead.
  - ユニークベルトのヘッドハンターをコラプトすると、特別なコラプトのエンチャントが付くことがあり、盗んだ特定のモッドが別の特定のモッドに置き換わるようになります。
  - 解説: ヘッドハンターをコラプトすると、盗む MOD の 1 つを別の決まった MOD に置き換える特別なエンチャントが付く事がある。確率と中身の一覧は不明。 (出どころ: パッチノート)
- [520] (関係が薄いかも) The Strugglescream Unique Amulet now has a chance to be Corrupted into a Rare.
  - ユニークアミュレット「ストラグルスクリーム」がコラプトでレアになることがあります。
  - 解説: ストラグルスクリームをコラプトするとレアになる事がある (= ユニークの効果は消える)。確率は不明。 (出どころ: パッチノート)

### 関係するバグ修正

- [1701] Fixed a bug where Sanctification was modifying item values to between 80% and 120% of the value of each modifier instead of the intended 78%–122%.
  - 聖別 (Sanctification)で、アイテムの値が意図した各モッドの値の 78%〜122% ではなく 80%〜120% の間に変わっていたバグを直しました。
  - 解説: 聖別の倍率は 0.78〜1.22 倍が正しく、前は 0.80〜1.20 倍になっていた不具合。上と下に少し広がる。 (出どころ: パッチノート)
- [1704] Fixed a bug where corrupting an item could reroll the values of unscalable stats.
  - アイテムをコラプトすると、伸ばせないステータスの値が振り直されることがあったバグを直しました。
  - 解説: コラプトで、変わらないはずの数値まで振り直されていた不具合の修正。 (出どころ: パッチノート)

## MOD の変更


### 元の節: アイテムの変更

- [1324] A number of changes have been made to reduce the amount to which gem level modifiers outcompete all other sources of damage for spellcaster builds:
  - スペルキャスターのビルドで、ジェムレベルのモッドが他のすべてのダメージの出どころを圧倒してしまう度合いを減らすため、多くの変更をしました:
  - 解説: スペルの宝石レベル MOD が強すぎるのを抑える変更のまとめ。下の 7 行がその中身。 (出どころ: パッチノート)
- [1325] Staff modifiers can now grant up to +4 levels to all Spell Gems (previously +6), and these modifiers are now prefixes instead of suffixes.
  - スタッフのモッドが与えるすべてのスペルジェムのレベルは最大 +4 (前は +6) になり、これらのモッドはサフィックスではなくプレフィックスになりました。
  - 解説: 部位: スタッフ。全スペルスキル +6 → +4 が上限。サフィックス → プレフィックスに移る = プレフィックスの枠 (3 つ) を取り合う。下の段の値は不明。 (出どころ: パッチノート)
- [1326] Staff modifiers can now grant up to +5 levels to specific Spell Gem tags (previously +7), and these modifiers are now prefixes instead of suffixes.
  - スタッフのモッドが与える特定のスペルジェムのタグのレベルは最大 +5 (前は +7) になり、これらのモッドはサフィックスではなくプレフィックスになりました。
  - 解説: 部位: スタッフ。属性などの種類ごとのスペル +7 → +5。プレフィックスへ。 (出どころ: パッチノート)
- [1327] Wand modifiers can now grant up to +3 levels to all Spell Gems (previously +4), and these modifiers are now prefixes instead of suffixes.
  - ワンドのモッドが与えるすべてのスペルジェムのレベルは最大 +3 (前は +4) になり、これらのモッドはサフィックスではなくプレフィックスになりました。
  - 解説: 部位: ワンド。全スペル +4 → +3。プレフィックスへ。 (出どころ: パッチノート)
- [1328] Wand modifiers can now grant up to +4 levels to specific Spell Gem tags (previously +5), and these modifiers are now prefixes instead of suffixes.
  - ワンドのモッドが与える特定のスペルジェムのタグのレベルは最大 +4 (前は +5) になり、これらのモッドはサフィックスではなくプレフィックスになりました。
  - 解説: 部位: ワンド。種類ごとのスペル +5 → +4。プレフィックスへ。 (出どころ: パッチノート)
- [1329] Focus modifiers can now grant +1 levels to all Spell Gems (previously up to +2), and this modifier is now a prefix instead of a suffix.
  - フォーカスのモッドが与えるすべてのスペルジェムのレベルは +1 (前は最大 +2) になり、このモッドはサフィックスではなくプレフィックスになりました。
  - 解説: 部位: フォーカス。全スペル 最大 +2 → +1。プレフィックスへ。 (出どころ: パッチノート)
- [1330] Prefixes on Staves, Wands and Foci that grant increased Spell damage or increased Damage of a specific type have been changed to grant more damage of the appropriate type instead. The values of these modifiers have not been finalised, though they will generally be lower than the modifiers they replaced, particularly at higher tiers.
  - スタッフ・ワンド・フォーカスの、スペルダメージの増加や特定の種類のダメージの増加を与えるプレフィックスは、代わりに該当する種類のダメージの more を与えるように変えました。これらのモッドの値はまだ確定していませんが、おおむね置き換え前のモッドより低く、特に高いティアで低くなります。
  - 解説: 部位: スタッフ・ワンド・フォーカスのプレフィックス。「増加 (increased)」が「(more) の乗算」に変わる。数値は未確定で、高い段ほど前より低くなる (パッチノート)。段ごとの値は不明。 (出どころ: パッチノート)
- [1331] Additional Suffix modifiers will be added to Staves, Wands and Foci. The details of these modifiers have not been finalised, please check back soon.
  - スタッフ・ワンド・フォーカスに追加のサフィックスのモッドが加わります。これらのモッドの詳細はまだ確定していません。近いうちにまた確認してください。
  - 解説: 部位: スタッフ・ワンド・フォーカス。サフィックスが増える予定。中身は未確定 (パッチノート)。サフィックスから宝石レベルが抜けた分の埋め合わせと思われる (推測)。 (出どころ: パッチノート・推測あり)
- [1378] The Physical and Elemental Added Damage Explicit Modifiers on Two-hand Weapons have also been reduced by roughly 9%.
  - 両手武器の物理と元素の追加ダメージの明示モッドもおよそ 9% 下げました。
  - 解説: 部位: 両手武器。物理・元素の追加ダメージの MOD が約 9% 下がる。段ごとの値は不明。 (出どころ: パッチノート)
- [1446] Critical Hit Chance Modifiers on Martial Weapons now provide Increased Local Critical Hit Chance, with values of 57-66% at Tier 1 (previously plus percent to Critical Hit Chance, with values of +4.41-5% at Tier 1). Lower Tier Modifiers have been adjusted accordingly. Existing items are not affected by this change.
  - マーシャルウェポンのクリティカルヒット率のモッドは、ローカルのクリティカルヒット率の増加になり、ティア 1 で 57〜66% です (前はクリティカルヒット率への +%、ティア 1 で +4.41〜5%)。下のティアのモッドもそれに合わせて調整しました。既存のアイテムは影響を受けません。
  - 解説: 部位: マーシャルウェポン。「クリティカルヒット率 +X%」(足し算) から「ローカルのクリティカルヒット率 X% 増加」(ベースへの掛け算) に。ベースのクリティカルが高い武器ほど得。既存の品は変わらない。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv73 +(4.41—5)% / T2 Lv59 +(3.81—4.4)% / T3 Lv44 +(3.11—3.8)% / T4 Lv30 +(2.11—2.7)% / T5 Lv20 +(1.51—2.1)% / T6 Lv1 +(1.01—1.5)%。1.0 の T1 以外の段は不明。
- [1447] The "of Unmaking" Modifier now grants 35-40% increased Critical Hit Chance (previously 35-38%). Existing items have the possibility of becoming better with a Divine Orb.
  - 「オブアンメイキング (of Unmaking)」のモッドは「クリティカルヒット率が 35〜40% 増加」(前は 35〜38%) になりました。既存のアイテムは神のオーブで良くなる可能性があります。
  - 解説: 「of Unmaking」の上限 38 → 40%。神のオーブで既存の品も上がる。 (出どころ: パッチノート)
- [1448] Critical Damage Bonus Modifiers can no longer roll on Gloves.
  - クリティカルダメージボーナスのモッドは手袋に付かなくなりました。
  - 解説: 部位: 手袋。クリティカルダメージボーナスが付かなくなる (既存の品の扱いは不明)。 (出どころ: パッチノート)
- [1449] Critical Hit Chance Modifiers can now roll on Gloves.
  - クリティカルヒット率のモッドが手袋に付くようになりました。
  - 解説: 部位: 手袋。代わりにクリティカルヒット率が付くようになる。段・重みは不明。 (出どころ: パッチノート)
- [1450] Maximum Life Modifiers on Armour now have values of +225-250 at Tier 1 for Body Armour (previously +200-214), with lower Tiers being adjusted accordingly.
  - 防具の最大ライフのモッドは、ボディアーマーのティア 1 で +225〜250 になりました (前は +200〜214)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: 胴の防具。最大ライフの T1 が 200〜214 → 225〜250。下の段も合わせて調整 (新しい段の値は不明)。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv80 +(200—214) / T2 Lv75 +(190—199) / T3 Lv70 +(175—189) / T4 Lv65 +(150—174) / T5 Lv60 +(120—149) / T6 Lv54 +(100—119) / T7 Lv46 +(85—99) / T8 Lv38 +(70—84) / T9 Lv33 +(60—69) / T10 Lv24 +(40—59) / T11 Lv16 +(30—39) / T12 Lv6 +(20—29) / T13 Lv1 +(10—19)。1.0 の T1 以外の段は不明。
- [1451] Most jewel modifiers now have a smaller range of possible values.
  - ほとんどのジュエルのモッドで、取りうる値の幅を狭めました。
  - 解説: 部位: ジュエル。ほとんどの MOD の数値の幅が狭くなる = 神のオーブの振れが小さい。どの MOD がどう変わったかは不明。 (出どころ: パッチノート)
- [1452] Weapon- and skill-type-specific critical damage bonus modifiers are no longer obtainable on jewels.
  - 武器の種類やスキルの種類を限定したクリティカルダメージボーナスのモッドは、ジュエルで手に入らなくなりました。
  - 解説: 部位: ジュエル。武器・スキルの種類ごとのクリティカルダメージボーナスが無くなる。 (出どころ: パッチノート)
- [1453] Increased Critical Damage Bonus and increased effect of Ailments from Critical hits can now roll on all jewel types.
  - 「クリティカルダメージボーナスの増加」と「クリティカルヒットによる状態異常の効果の増加」が、すべての種類のジュエルに付くようになりました。
  - 解説: 部位: すべてのジュエル。クリティカルダメージボーナスの増加・クリティカルからの状態異常の効果の増加がどのジュエルにも付く。 (出どころ: パッチノート)
- [1456] Poison Chance is no longer obtainable from Corruption Implicit Modifiers or Jewels.
  - 毒付与確率は、コラプトの固有モッドやジュエルで手に入らなくなりました。
  - 解説: コラプトの暗黙 MOD とジュエルから「毒の確率」が無くなる。 (出どころ: パッチノート)
- [1457] The effect Radius of all Jewels that modify Passives in a radius has been lowered by 30%. This includes Unique items, and existing items will be affected by this change.
  - 範囲内のパッシブを変えるすべてのジュエルの効果半径を 30% 小さくしました。ユニークアイテムも含み、既存のアイテムにもこの変更がかかります。
  - 解説: 部位: 半径ジュエル (ユニークも)。半径が 30% 小さくなる。既存の品も変わる。 (出どころ: パッチノート)
- [1458] The Against the Darkness Unique Jewel Modifier now grants Notable Passive Skills in Radius also grant +6-8 to Spirit (previously +8-12).
  - ユニークジュエル「闇との対立」のモッドは「範囲内のノータブルパッシブスキルはスピリット +6〜8 も与える」(前は +8〜12) になりました。
  - 解説: ユニークジュエル。スピリット +8〜12 → +6〜8。 (出どころ: パッチノート)
- [1465] The Bolting Timelost Jewel Modifier now grant 1-2% increased damage with Crossbow attacks (previously 2-3%).
  - タイムロストジュエルのモッド「ボルティング (Bolting)」は「クロスボウのアタックのダメージが 1〜2% 増加」(前は 2〜3%) になりました。
  - 解説: 部位: タイムロストジュエル。クロスボウのダメージ 2〜3% → 1〜2%。 (出どころ: パッチノート)
- [1466] The Perforating Timelost Jewel Modifier now grant 1-2% increased damage with Bow attacks (previously 2-3%).
  - タイムロストジュエルのモッド「パーフォレイティング (Perforating)」は「弓のアタックのダメージが 1〜2% 増加」(前は 2〜3%) になりました。
  - 解説: 部位: タイムロストジュエル。弓のダメージ 2〜3% → 1〜2%。 (出どころ: パッチノート)
- [1467] The Time-Lost Jewel Modifier that grants Notable Passive Skills in Radius also grant Regenerate a percentage of maximum Life per second now has values of 0.1-0.15% (previously 0.03-0.07%).
  - 「範囲内のノータブルパッシブスキルは毎秒最大ライフの一定割合を自動回復も与える」のタイムロストジュエルのモッドは、値が 0.1〜0.15% になりました (前は 0.03〜0.07%)。
  - 解説: 部位: タイムロストジュエル。半径内のノータブルのライフ再生 0.03〜0.07% → 0.1〜0.15%。 (出どころ: パッチノート)
- [1468] Chance to inflict Bleeding on Hit Modifiers can no longer roll on Jewels, Radius Jewels, Mace Corruption Outcomes and Desecration Outcomes.
  - 「ヒット時に出血させる確率」のモッドは、ジュエル・範囲のジュエル・メイスのコラプトの結果・冒涜の結果に付かなくなりました。
  - 解説: 出血の確率の MOD が、ジュエル・半径ジュエル・メイスのコラプト・冒涜から無くなる。 (出どころ: パッチノート)
- [1469] Chance to Blind on Hit, Daze on Hit, and inflict Incision on Hit Modifiers can no longer roll on Jewels.
  - 「ヒット時に盲目にする確率」「ヒット時に眩暈させる確率」「ヒット時に切開を与える確率」のモッドはジュエルに付かなくなりました。
  - 解説: 部位: ジュエル。ブラインド・眩暈・切開の確率の MOD が無くなる。 (出どころ: パッチノート)
- [1470] You can no longer roll Attack Speed with specific Weapon types on Jewels, instead you can only roll increased Attack Speed that applies to all Weapon types.
  - ジュエルに特定の武器の種類のアタックスピードは付かなくなり、すべての武器の種類にかかるアタックスピードの増加だけが付きます。
  - 解説: 部位: ジュエル。武器ごとのアタックスピードが無くなり、全武器のアタックスピードだけ。 (出どころ: パッチノート)
- [1471] Critical Hit Chance Modifiers can no longer roll on Jewels.
  - クリティカルヒット率のモッドはジュエルに付かなくなりました。
  - 解説: 部位: ジュエル。クリティカルヒット率の MOD が無くなる (クリティカルダメージボーナスは残る)。 (出どころ: パッチノート)
- [1472] The Desecrated Wand Prefix Modifier providing 27-38% increased Magnitude of Bleeding you inflict has been replaced with a Modifier that provides 74-89% increased Damage Over Time.
  - ワンドの冒涜されたプレフィックスのモッド「自分が与える出血の大きさが 27〜38% 増加」を、「継続ダメージが 74〜89% 増加」のモッドに置き換えました。
  - 解説: 部位: ワンドの冒涜プレフィックス。出血の大きさ 27〜38% 増加 → 継続ダメージ 74〜89% 増加。 (出どころ: パッチノート)
- [1474] The chance to inflict Incision on Hit with Attacks Desecrated Modifier can no longer roll.
  - アタックのヒット時に切開を与える確率の冒涜モッドは付かなくなりました。
  - 解説: 冒涜 MOD「アタックのヒットで切開」が出なくなる。 (出どころ: パッチノート)
- [1478] Increased Spell Damage Modifiers on Amulets now have values of 39-45% at Tier 1 (previously 27-30%), with lower Tiers being adjusted accordingly.
  - アミュレットのスペルダメージ増加のモッドはティア 1 で 39〜45% (前は 27〜30%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: アミュレット。スペルダメージの T1 が 27〜30% → 39〜45%。大きく強化。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv75 (27—30)% / T2 Lv60 (23—26)% / T3 Lv46 (18—22)% / T4 Lv33 (13—17)% / T5 Lv16 (8—12)% / T6 Lv1 (3—7)%。1.0 の T1 以外の段は不明。
- [1479] Increased Fire Damage Modifiers on Rings now have values of 35-40% at Tier 1 (previously 27-30%), with lower Tiers being adjusted accordingly.
  - リングの火ダメージ増加のモッドはティア 1 で 35〜40% (前は 27〜30%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: 指輪。火ダメージ T1 27〜30% → 35〜40%。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv75 (27—30)% / T2 Lv65 (23—26)% / T3 Lv46 (18—22)% / T4 Lv33 (13—17)% / T5 Lv16 (8—12)% / T6 Lv8 (3—7)%。1.0 の T1 以外の段は不明。
- [1480] Increased Cold Damage Modifiers on Rings now have values of 35-40% at Tier 1 (previously 27-30%), with lower Tiers being adjusted accordingly.
  - リングの冷気ダメージ増加のモッドはティア 1 で 35〜40% (前は 27〜30%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: 指輪。冷気ダメージ T1 27〜30% → 35〜40%。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv75 (27—30)% / T2 Lv65 (23—26)% / T3 Lv46 (18—22)% / T4 Lv33 (13—17)% / T5 Lv16 (8—12)% / T6 Lv8 (3—7)%。1.0 の T1 以外の段は不明。
- [1481] Increased Lightning Damage Modifiers on Rings now have values of 35-40% at Tier 1 (previously 27-30%), with lower Tiers being adjusted accordingly.
  - リングの雷ダメージ増加のモッドはティア 1 で 35〜40% (前は 27〜30%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: 指輪。雷ダメージ T1 27〜30% → 35〜40%。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv75 (27—30)% / T2 Lv65 (23—26)% / T3 Lv46 (18—22)% / T4 Lv33 (13—17)% / T5 Lv16 (8—12)% / T6 Lv8 (3—7)%。1.0 の T1 以外の段は不明。
- [1482] Increased Chaos Damage Modifiers on Rings now have values of 35-40% at Tier 1 (previously 27-30%), with lower Tiers being adjusted accordingly.
  - リングの混沌ダメージ増加のモッドはティア 1 で 35〜40% (前は 27〜30%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: 指輪。混沌ダメージ T1 27〜30% → 35〜40%。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv75 (27—30)% / T2 Lv65 (23—26)% / T3 Lv46 (18—22)% / T4 Lv33 (13—17)% / T5 Lv16 (8—12)% / T6 Lv8 (3—7)%。1.0 の T1 以外の段は不明。
- [1483] Increased Cast Speed Modifiers on Jewellery now have values of 21-24% at Tier 1 (previously 25-28%), with lower Tiers being adjusted accordingly.
  - 宝飾品のキャストスピード増加のモッドはティア 1 で 21〜24% (前は 25〜28%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: 宝飾品。キャストスピード T1 25〜28% → 21〜24%。poe2db の 1.0 前の指輪の T1 は 22〜24% で、パッチノートの「前」と合わない (アミュレットの値か、不明)。 (出どころ: パッチノート・poe2db)
  - 前の段 (poe2db、1.0 前の値): T1 Lv60 (22—24)% / T2 Lv51 (19—21)% / T3 Lv35 (16—18)% / T4 Lv18 (13—15)% / T5 Lv1 (9—12)%。1.0 の T1 以外の段は不明。
- [1484] Increased Cast Speed Modifiers on Wands and Foci now have values of 28-30% at Tier 1 (previously 33-35%), with lower Tiers being adjusted accordingly.
  - ワンドとフォーカスのキャストスピード増加のモッドはティア 1 で 28〜30% (前は 33〜35%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: ワンド・フォーカス。キャストスピード T1 33〜35% → 28〜30%。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv80 (33—35)% / T2 Lv70 (29—32)% / T3 Lv60 (25—28)% / T4 Lv45 (21—24)% / T5 Lv30 (17—20)% / T6 Lv15 (13—16)% / T7 Lv1 (9—12)%。1.0 の T1 以外の段は不明。
- [1485] Increased Cast Speed Modifiers on Staves now have values of 43-48% at Tier 1 (previously 50-52%), with lower Tiers being adjusted accordingly.
  - スタッフのキャストスピード増加のモッドはティア 1 で 43〜48% (前は 50〜52%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: スタッフ。キャストスピード T1 50〜52% → 43〜48%。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv80 (50—52)% / T2 Lv70 (44—49)% / T3 Lv60 (38—43)% / T4 Lv45 (32—37)% / T5 Lv30 (26—31)% / T6 Lv15 (20—25)% / T7 Lv1 (14—19)%。1.0 の T1 以外の段は不明。
- [1486] The Cremating added Fire Damage to Attacks Modifier can no longer roll on Quivers.
  - 「アタックに火ダメージを追加」の「クリメイティング (Cremating)」のモッドは矢筒に付かなくなりました。
  - 解説: 部位: 矢筒。「Cremating」(アタックに火の追加ダメージ) が付かなくなる。 (出どころ: パッチノート)
- [1487] The Entombing added Cold Damage to Attacks Modifier can no longer roll on Quivers.
  - 「アタックに冷気ダメージを追加」の「エントゥーミング (Entombing)」のモッドは矢筒に付かなくなりました。
  - 解説: 部位: 矢筒。「Entombing」(冷気) が付かなくなる。 (出どころ: パッチノート)
- [1488] The Electrocuting added Lightning Damage to Attacks Modifier can no longer roll on Quivers.
  - 「アタックに雷ダメージを追加」の「エレクトロキューティング (Electrocuting)」のモッドは矢筒に付かなくなりました。
  - 解説: 部位: 矢筒。「Electrocuting」(雷) が付かなくなる。 (出どころ: パッチノート)
- [1489] Increased Projectile Speed modifiers on Quivers now have values of 36-40% at Tier 1 (previously 42-46%), with lower Tiers being adjusted accordingly.
  - 矢筒の投射物スピード増加のモッドはティア 1 で 36〜40% (前は 42〜46%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: 矢筒。投射物スピード T1 42〜46% → 36〜40%。 (出どころ: パッチノート)
  - 前の段 (poe2db、1.0 前の値): T1 Lv82 (42—46)% / T2 Lv55 (34—41)% / T3 Lv41 (26—33)% / T4 Lv27 (18—25)% / T5 Lv14 (10—17)%。1.0 の T1 以外の段は不明。
- [1490] Increased Damage with Bow Skills modifiers on Quivers now have values of 41-45% at Tier 1 (previously 51-58%), with lower Tiers being adjusted accordingly.
  - 矢筒の弓スキルのダメージ増加のモッドはティア 1 で 41〜45% (前は 51〜58%)。下のティアもそれに合わせて調整しました。
  - 解説: 部位: 矢筒。弓スキルのダメージ T1 51〜58% → 41〜45%。poe2db の 1.0 前の T1 は 51〜59%。 (出どころ: パッチノート・poe2db)
  - 前の段 (poe2db、1.0 前の値): T1 Lv81 (51—59)% / T2 Lv60 (43—50)% / T3 Lv46 (37—42)% / T4 Lv33 (31—36)% / T5 Lv16 (21—30)% / T6 Lv1 (11—20)%。1.0 の T1 以外の段は不明。
- [1492] The of Amanamu Gloves Modifier which granted chance to Daze on Hit can no longer roll.
  - 手袋の「オブアマナム (of Amanamu)」のモッドのうち、ヒット時に眩暈させる確率を与える物は付かなくなりました。
  - 解説: 部位: 手袋。アマナムの眩暈の MOD が出なくなる。 (出どころ: パッチノート)

### 元の節: エンドゲームの変更

- [1519] (関係が薄いかも) Added Swords, Daggers and Traps as reward options for the Corrupted Precursor Beacon. Additionally all Weapon types have access to "of Unmaking" guaranteed modifier.
  - コラプトした先駆者のビーコンの報酬の選択肢に剣・短剣・トラップを追加。さらにすべての武器の種類で「オブアンメイキング」の保証モッドを得られます。
  - 解説: コラプトした先駆者のビーコンの報酬に剣・ダガー・罠が入り、全武器で「of Unmaking」が確定の MOD になる。 (出どころ: パッチノート)

### 関係するバグ修正

- [1702] Fixed a bug where the Belt modifier that granted increased Lightning Damage if you've collected a Lightning Infusion in the past 8 seconds did not function.
  - ベルトのモッド「過去 8 秒に雷のインフュージョンを集めていれば雷ダメージが増加」が働かなかったバグを直しました。
  - 解説: 部位: ベルト。雷のインフュージョンの MOD が効いていなかった不具合の修正。 (出どころ: パッチノート)
- [1708] (関係が薄いかも) Fixed a bug where increased reload speed modifiers on crossbows were applying twice the intended benefit.
  - クロスボウのリロードスピード増加のモッドが、意図の 2 倍の恩恵を与えていたバグを直しました。
  - 解説: 部位: クロスボウ。リロードスピードの MOD が 2 倍効いていた不具合の修正 = 実質の弱体化。 (出どころ: パッチノート)

### 元の節: ユニークアイテム

- [504] (関係が薄いかも) The Prefix Desecrated Modifier no longer grants 20-30% chance to inflict Bleeding on Hit now, instead now providing 40-50% increased Pin Buildup.
  - 冒涜されたプレフィックスのモッドが「ヒット時に 20〜30% の確率で出血させる」ではなく「足止め蓄積が 40〜50% 増加」になりました。
  - 解説: 部位: 冒涜のプレフィックス (このユニークの)。出血の確率 → ピンの蓄積 40〜50% 増加。 (出どころ: パッチノート)


(続き: ベースアイテム・その他は list-2.md)
