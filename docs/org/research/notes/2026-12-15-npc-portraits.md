# NPC の肖像とボスの絵を物語の人物と結ぶ (PoE2 1.0 のクライアント、2026-12-15、リサーチ長)

オーナー 12-15「ストーリーの固有名詞が全く分からん … NPC の画像やボスの画像とかないの？」「同時にボスの画像どっかでとれたらとってほしい」。
物語の読み物 `2026-12-12-story-act{1..6}-read.md`・`story-epilogue-read.md` の人物に、絵を 1 枚ずつ結んだ表。**絵は git の外** (`data-cache/`、.gitignore 済み)。決まりは変えない。

## 一言で
- **NPC の肖像は 119 枚** (poe2/ の下 92 + 直下 27)。112 枚は表 (NPCPortraits → NPCs の英・日の名前) で誰の絵かが決まった。直下の 27 枚はほぼ PoE1 の人 (強盗・遠征・アトラス)。PoE2 の物語で使うのはアルヴァだけ。
- **一覧の絵**: アクトごとに肖像を並べて下に日本語名を入れた物 9 枚 (`sheet-act1〜6`・`sheet-epilogue`・`sheet-classes`・`sheet-bosses`)。動画の人物紹介にそのまま使える。
- **ボスの 2D の絵はクライアントにほぼ無い**。肖像を持つボスは 7 人 (ジオノール伯爵の鎧・バルバラ・ドリヤニ・白猿のヤマ・タヴァカイ・アサラの女神の姿・トライアルマスター)。ほかは読み込み画面 (場所の絵) が代わりになる。
- **外**: poe2db のボスの頁に絵は無い (耐性の印だけ)。poe2wiki.net にはゲーム画面の切り抜き (300×400 ほど) がある。**7 枚取れた**。残りは機械よけ (Anubis) と回数の制限 (429) で止められたので、それ以上機械では取っていない。頁の URL を表に書いたので、人が Chrome で開けば保存できる。アクト 5・6 のボスの多くは wiki に頁がまだ無い。

## 置き場 (`C:\Users\kyohei\ExileDesk\data-cache\npc-portraits\`)
| 物 | 中身 |
|---|---|
| `png/` | 肖像 119 枚 (PNG、透過、縦 520〜1120 px)。名前は道の `/` と空白を `_` にした物 (例 `poe2_act_2_zarka.png`) |
| `dds/` | 元の DDS (BC7) |
| `portraits.json` | 1 枚ごとの道・NPCPortraits の名前・それを使う NPCs (Id・英名・日本語名・Act) |
| `sheet-*.png` | 一覧の絵 9 枚 |
| `scenes/` | 読み込み画面 45 枚と世界地図 12 枚 (PNG、`worldpanelmapact1〜11`・`epilogue2`) |
| `bosses/` | poe2wiki.net から取った 7 枚と `wiki-bosses.json` (取った URL) |

## 作り直し方 (台本は scratchpad。repo に入れていない)
`C:\Users\kyohei\AppData\Local\Temp\claude\s\107931654718\scratchpad\` に台本がある。消えたら下の手順で書き直す。
1. `list-paths.mjs <paths.txt>` (前のブラックの scratchpad 923766754583 にある): `Bundles2/_.index.bin` から全部の道 (504 万) を出す。
2. `portraits-dump.mjs <paths.txt>`: `npcwindow/portraits/` の DDS を `dds/` に出し、`data/balance/npcportraits.datc64` と `npcs.datc64` (英・`japanese/`) を読んで `portraits.json` を作る。読み方は `scripts/build-unique-art-from-client.mjs` と同じ (pathofexile-dat の FileLoader + `data-cache/client-export/schema.min.json` の validFor 2 の定義)。
   - 気を付ける所: 表の `PortraitFile` は `Art/2DArt/...` で、実物の道は `art/textures/interface/2d/2dart/...` (前に足す)。日本語の NPCPortraits の表は無い (名前は NPCs の日本語の表から)。
3. `python -I topng.py <dds> <png>`: Pillow で PNG に (BC7、色の入れ替えは要らない)。
4. `python -I mksheets.py sheets.json png/ <出し先>`: 一覧の絵。`sheets.json` の並びと日本語名を変えれば作り直せる。
5. `areas.mjs`: WorldAreas の場所ごとに読み込み画面とボス (MonsterVarieties の英・日名) を出す。下のボスの表はこれから作った。

## 決まらない・気を付ける絵
| 絵 | 分かった事 |
|---|---|
| `poe2_interlude_torbik` | 表ではトービック (幕間、`TrappedInCartVendor`) の肖像の道が `cedrus.dds` (無い道) になっている。この絵は道の名前からトービックとした (表では結ばれていない) |
| `poe2_endgame_timescientist` | 表の名前 `VaalTimeScientist`。でも NPC「ゾリン」(ヴァールの時の科学者) は `BloodPriestMale` = `bloodmage.dds` の絵を使っている。この絵を使う NPC はいない |
| `poe2_act_3_apus`・`apus2` | 表の名前 `Apus` (エイプス)。使う NPC がいない。日本語名は読み物の「エイプス」 |
| `poe2_act_4_doryani` (兜なし)・`ironcountarmoured`・`demigodnonips` | 表の名前だけあって NPC が使っていない。ボスの姿か、使われない絵 |
| `tujen2`・`rog`・`gwennen`・`dannig`・`wayfarerstoneglyphset` | 表に無い (PoE1 の古い絵。PoE2 は `act4tujen` などを使う) |
| `poe2_wayfarerstone01〜07` | 旅人の石 (アクト 2 の石碑)。「ケスの証」「炎の儀式」「収監令」「最後の証」の碑文で使う |
| 直下の 27 枚 | アルヴァ (アクト 3・4) と キラック・エンヴォイ (終盤) 以外は PoE1 の人 (強盗のカースト・ナイルズ、遠征のダニグ・グウェネンの古い絵など) |

## 人物の表 (読み物の「このアクトで初めて出る人」ごと)
「絵」= `png/` の名前 (`poe2_` と `act_N_` を省いた)。「—」= 肖像が無い。代わりは 読=読み込み画面 (`scenes/`)、地=世界地図、遊=オーナーの遊びの画面の切り抜き。

### アクト 1 (`sheet-act1.png`)
| 人物 | 絵 | 無い時の代わり |
|---|---|---|
| 主人公 | `character_*` (職ごと 11 枚、`sheet-classes.png`) | |
| ジオノール伯爵 | `ironcount`・`ironcountarmoured` (鎧) | |
| 処刑人 | — | wiki の切り抜き (`bosses/The_Executioner.jpg`)・読 townfire |
| サミュエル | `samueltheapprentice` (表の名は「負傷した男」) | |
| ブラノック (腐乱した粉屋) | — | wiki の頁 (下の表) |
| レンリー・ウーナ・フィン | `rendly`・`una`・`finn` | |
| フードをかぶった者 | `hoodedone`・`hoodedonenight` (夜)・`endgame_sinnohood` (フードを取った顔) | |
| エルヴィグ (腐ったドルイド) | — | wiki の頁 |
| 喪失のラクラン | `thebitterone` | |
| 法務官ドレイヴン・妃アシニア | — | wiki の頁・読 graveyard |
| 霧の王 | — | wiki に頁はあるが絵なし。遊 |
| レイティス | `leitis` | |
| 伯爵夫人オリアナ | — | 遊 (アクト 6 のボス戦)。読 baronandbeast は伯爵の邸宅の場所の絵 |
| 使用人頭ラクラン・黄昏の教団 | — | (手紙・日誌の中だけ) |
| (読み物に無いが肖像あり) | `dogtrader` モーティマー・`einhar` アイナー・`aoife` イーファ | |

### アクト 2 (`sheet-act2.png`)
| 人物 | 絵 | 無い時の代わり |
|---|---|---|
| ザーカ・セケマのアサラ・シャンブリン・リス | `zarka`・`asala`・`shambrin`・`risu` | |
| バルバラ | `balbala` (精霊の姿、表の名 BalbalaSpirit) | |
| ラスブレイカー・ルジャ・エクバブ・ザルマラス・トール・ガル・アザリアン | — | wiki の頁 (下の表)・読 caravanlandscape・desharcityofdead |
| ジャマンラ | — | wiki の頁 (2 つの姿)・読 act2dreadnaught (ドレッドノートの場所の絵) |
| オルバラ・ライルマ・水の女神 (ハラニ) | — | (話の中だけ)。地 worldpanelmapact2 |
| ヴァレク (ヴァリク)・ファロウ | `league_varek` (日本語名ヴァリック)・`league_farrow` | |
| 旅人の石 | `wayfarerstone01〜07` | |

### アクト 3 (`sheet-act3.png`)
| 人物 | 絵 | 無い時の代わり |
|---|---|---|
| アルヴァ | `alvaportrait` (直下の絵) | |
| オズワルド・セルヴィ・グウェンドリン・セバスチャン | `oswald`・`servi`・`gwendolyn`・`sebastiancarroway` | |
| エイプス | `apus`・`apus2` | |
| ドリヤニ | `doryanihelmet` (宮廷魔術師)・`doryani` (兜なし) | |
| ヨリック・ジクアニ・アッツィリ | — | (日誌・像だけ)。読 atziriloadingscreen (アッツィリの神殿の場所の絵) |
| ジコアトル・汚物の女王・ケツーリ・ナプアッツィ・イグナグドゥク | — | 汚物の女王は wiki の切り抜きあり。ほかは wiki の頁・読 act3sacrifice |

### アクト 4 (`sheet-act4.png`)
| 人物 | 絵 | 無い時の代わり |
|---|---|---|
| トゥージェン・ログ・ダニグ | `act4tujen`・`act4rog`・`act4dannig` | |
| マコル・カヌ・ロードリ | `makoru`・`kanufirstmate`・`boatcaptain` | |
| 宣教師ロランディス・従者マリウス | `preacher`・`cleric` | |
| フレイヤ・ハートリン | `lily_rose_mum` | |
| タヴァカイ・マティキ・カイマナ | `tavaki`・`karui_elder_portrait`・`medicine_lady_portrait` | |
| ナヴァリ・ヒネコラ | `navali`・`hinekora` | |
| 白猿のヤマ (ボス) | `yama` | |
| 欺く者テカル・トーヴィアン・ベネディクタス・クルトォグ・ディアモラ・囚人・空のスカージ | — | wiki の頁・読 act4trade・act4sailing ほか |
| (読み物に無いが肖像あり) | `ange` アンジェ (エピローグの読み物に名前) | |

### アクト 5 (`sheet-act5.png`)
| 人物 | 絵 | 無い時の代わり |
|---|---|---|
| セドラス・エルウィニアン・エッシー | `cedrus_portrait`・`elwallian_portrait`・`essie` | |
| イノセンス | `innocencehealthy`・`innocencefrail` (弱った姿) | |
| レイフ | `rateatercalm` (好漢)・`rateatercrazy` (狂人) | |
| オディグ・シロ・ルメリウス・ポーリアス・ネロ・マグヌス | — | wiki にまだ頁が無い物が多い。読 plaza・gatesbeast・遊 |
| ドミナス | — | (碑文・日誌だけ) |

### アクト 6・幕間 (`sheet-act6.png`)
| 人物 | 絵 | 無い時の代わり |
|---|---|---|
| 水の巫女、カラディ | `act6_waterpriestess` | |
| 神性のセケマ、アサラ (ボス) | `act_2_demigodnonips` (表の名 Asala Demigod) | |
| 奇才ドリヤニ・ナクラマコイ タヴァカイ (ボス) | 悪夢の前の姿の肖像 (`doryani`・`tavaki`) | 遊 |
| 幼いルメリウス・砕けしオリアナ | — | 遊・読 cocoon |
| 魔獣 (クライアントの名は「デーモン」) | — | wiki の頁・読 cocoon |
| 幕間の人 | `interlude_hilda` ヒルダ・`interlude_djinnordermember` ジャド・`interlude_eldermaddox` マドックス長老・`interlude_torbik` トービック・`act_3_huntress__brother_portrait` デルウィン | |

### エピローグ (`sheet-epilogue.png`)
| 人物 | 絵 | 無い時の代わり |
|---|---|---|
| ゼリナ・ゾリン | `endgame_bloodpriestess`・`endgame_bloodmage` | |
| セバスチャン・グウェネン | `sebastiancarroway`・`act4gwennen` | |
| テクロド・灰のアービター・フィックスとフィア・神性のアービター | — | wiki の頁・読 monolith |
| (肖像あり) | `endgame_aoifeliving` イーファ・`endgame_childtangmazu` 鴉 | |

## ボスの表 (73 人、WorldAreas のボスの欄の英・日名。エピローグの 3 人と霧の王は名前で足した)
「クライアント」= 肖像か読み込み画面。「読み込み」= その場所の読み込み画面 (`scenes/`)。名前が日本語の文とずれる所: The Beast はクライアントでは「デーモン」(読み物は「魔獣」)。

| アクト | 日本語名 | 英語名 | クライアント | 読み込み | poe2wiki.net | 頁 |
|---|---|---|---|---|---|---|
| ア1 | 腐乱した粉屋 | The Bloated Miller | — | OldForest | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/The_Bloated_Miller) |
| ア1 | 腐りし群れのベイラ | Beira of the Rotten Pack | — | OldForest | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Beira_of_the_Rotten_Pack) |
| ア1 | デヴァウラー | The Devourer | — | OldForest | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/The_Devourer) |
| ア1 | ブランブルガスト | The Brambleghast | — | OldForest | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/The_Brambleghast) |
| ア1 | 錆の王 | The Rust King | — | OldForest | 取った (data-cache/npc-portraits/bosses/) | [頁](https://www.poe2wiki.net/wiki/The_Rust_King) |
| ア1 | 腐ったドルイド | The Rotten Druid | — | OldForest | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/The_Rotten_Druid) |
| ア1 | 終わりなき悲嘆のラクラン | Lachlann of Endless Lament | 肖像 thebitterone (NPC の時の姿) | Graveyard | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Lachlann_of_Endless_Lament) |
| ア1 | 永遠なる法務官、ドレイヴン | Draven, the Eternal Praetor | — | Graveyard | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Draven,_the_Eternal_Praetor) |
| ア1 | 法務官の妻、アシニア | Asinia, the Praetor's Consort | — | Graveyard | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Asinia,_the_Praetor's_Consort) |
| ア1 | クロウベル | The Crowbell | — | OldForest | 取った (data-cache/npc-portraits/bosses/) | [頁](https://www.poe2wiki.net/wiki/The_Crowbell) |
| ア1 | 処刑人 | The Executioner | — | TownFire | 取った (data-cache/npc-portraits/bosses/) | [頁](https://www.poe2wiki.net/wiki/The_Executioner) |
| ア1 | 生ける儀式、キャンドルマス | Candlemass, the Living Rite | — | BaronAndBeast | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Candlemass,_the_Living_Rite) |
| ア1 | ジオノール伯爵 | Count Geonor | 肖像 ironcountarmoured (鎧の伯爵) | BaronAndBeast | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Count_Geonor) |
| ア2 | ラスブレイカー | Rathbreaker | — | CaravanLandscape | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Rathbreaker) |
| ア2 | 裏切り者、バルバラ | Balbala, the Traitor | 肖像 act_2_balbala (精霊の姿) | CaravanLandscape | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Balbala,_the_Traitor) |
| ア2 | 復活した王、ジャマンラ | Jamanra, the Risen King | — | CaravanLandscape | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Jamanra,_the_Risen_King) |
| ア2 | 大蛇の女王、カバラ | Kabala, Constrictor Queen | — | CaravanLandscape | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Kabala,_Constrictor_Queen) |
| ア2 | 見捨てられた息子、アザリアン | Azarian, the Forsaken Son | — | CaravanLandscape | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Azarian,_the_Forsaken_Son) |
| ア2 | 古代の戦象、エクバブ | Ekbab, Ancient Steed | — | CaravanLandscape | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Ekbab,_Ancient_Steed) |
| ア2 | 巨像、ザルマラス | Zalmarath, the Colossus | — | CaravanLandscape | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Zalmarath,_the_Colossus) |
| ア2 | 冒涜者、トール・ガル | Tor Gul, the Defiler | — | DesharCityofDead | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Tor_Gul,_the_Defiler) |
| ア2 | 恐怖の技師、ルジャ | Rudja, the Dread Engineer | — | CaravanLandscape | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Rudja,_the_Dread_Engineer) |
| ア2 | アボミネーション、ジャマンラ | Jamanra, the Abomination | — | Act2Dreadnaught | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Jamanra,_the_Abomination) |
| ア3 | ルートドレッジ | Rootdredge | — | Act3ForestExpedition | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Rootdredge) |
| ア3 | マイティ・シルバーフィスト | Mighty Silverfist | — | Act3ForestExpedition | 取った (data-cache/npc-portraits/bosses/) | [頁](https://www.poe2wiki.net/wiki/Mighty_Silverfist) |
| ア3 | キメラ、ザイクルシアン | Xyclucian, the Chimera | — | Act3ForestExpedition | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Xyclucian,_the_Chimera) |
| ア3 | 亡霊、黒き顎 | Blackjaw, the Remnant | — | Act3ForestExpedition | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Blackjaw,_the_Remnant) |
| ア3 | コアの番人、ジコアトル | Zicoatl, Warden of the Core | — | Act3ForestExpedition | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Zicoatl,_Warden_of_the_Core) |
| ア3 | 沼地の魔女、イグナグドゥク | Ignagduk, the Bog Witch | — | Act3ForestExpedition | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Ignagduk,_the_Bog_Witch) |
| ア3 | 鍛造場主、メクトゥル | Mektul, the Forgemaster | — | Act3ForestExpedition | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Mektul,_the_Forgemaster) |
| ア3 | ビーストロード、ウクスマル | Uxmal, the Beastlord | — | Act3ForestExpedition | 頁あり・絵なし | [頁](https://www.poe2wiki.net/wiki/Uxmal,_the_Beastlord) |
| ア3 | 羽を持つ疫病、チェツァ | Chetza, the Feathered Plague | — | Act3ForestExpedition | 頁あり・絵なし | [頁](https://www.poe2wiki.net/wiki/Chetza,_the_Feathered_Plague) |
| ア3 | 空を見る者、バーラク | Bahlak, the Sky Seer | — | Act3ForestExpedition | 頁あり・絵なし | [頁](https://www.poe2wiki.net/wiki/Bahlak,_the_Sky_Seer) |
| ア3 | トライアルマスター | The Trialmaster | 肖像 trialmaster (PoE1 から) | Act3ForestExpedition | 取った (data-cache/npc-portraits/bosses/) | [頁](https://www.poe2wiki.net/wiki/The_Trialmaster) |
| ア3 | 汚物の女王 | The Queen of Filth | — | Act3ForestExpedition | 取った (data-cache/npc-portraits/bosses/) | [頁](https://www.poe2wiki.net/wiki/The_Queen_of_Filth) |
| ア3 | 太陽の大祭司、ケツーリ | Ketzuli, High Priest of the Sun | — | Act3ForestExpedition | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Ketzuli,_High_Priest_of_the_Sun) |
| ア3 | ヴァイパー・ナプアツィ | Viper Napuatzi | — | Act3Sacrifice | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Viper_Napuatzi) |
| ア3 | 宮廷魔術師、ドリヤニ | Doryani, Royal Thaumaturge | 肖像 doryanihelmet | Act3Sacrifice | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Doryani,_Royal_Thaumaturge) |
| ア3 | ドリヤニの偉業 | Doryani's Triumph | 肖像 doryanihelmet (同じ人) | Act3Sacrifice | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Doryani's_Triumph) |
| ア4 | 盲目の獣 | The Blind Beast | — | Act4Trade | 取った (data-cache/npc-portraits/bosses/) | [頁](https://www.poe2wiki.net/wiki/The_Blind_Beast) |
| ア4 | キンの領主、クルトォグ | Krutog, Lord of Kin | — | Act4Trade | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Krutog,_Lord_of_Kin) |
| ア4 | ハートリン船長 | Captain Hartlin | — | Act4Trade | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Captain_Hartlin) |
| ア4 | ホホジロザメ | Great White One | — | Act4Whakapanu | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Great_White_One) |
| ア4 | 死の歌、ディアモラ | Diamora, the Song of Death | — | Act4Trade | 頁なし | — |
| ア4 | 白猿のヤマ | Yama The White | 肖像 act_4_yama | Act4Sailing | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Yama_The_White) |
| ア4 | 囚人 | The Prisoner | — | Act4Trade | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/The_Prisoner) |
| ア4 | 空のスカージ | Scourge of the Skies | — | Act4ShrikeIsland | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/Scourge_of_the_Skies) |
| ア4 | 救世主の片腕、トーヴィアン | Torvian, Hand of the Saviour | — | Act4Sailing | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Torvian,_Hand_of_the_Saviour) |
| ア4 | ユートピアの第一の使者、ベネディクタス | Benedictus, First Herald of Utopia | — | Act4Sailing | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Benedictus,_First_Herald_of_Utopia) |
| ア4 | 族長、タヴァカイ | Tavakai, the Chieftain | 肖像 act_4_tavaki | Act4Sailing | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Tavakai,_the_Chieftain) |
| ア5 | 見張り軍曹、オディグ | Odyg, the Watch Sergeant | — | Plaza | 頁なし | — |
| ア5 | スラム生まれの女親分、ウルシア | Ursea, Matron of the Slumborn | — | Plaza | 頁なし | — |
| ア5 | 害獣の王 | The Vermin Lord | — | Plaza | 頁なし | — |
| ア5 | 芸人、アルマンド | Armando, the Showman | — | Plaza | 頁なし | — |
| ア5 | 冒涜の巨像 | The Profane Colossus | — | Plaza | 頁なし | — |
| ア5 | トラーサスのサイクロプス、スラックス | Thrax, Cyclops of Trarthus | — | Plaza | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Thrax,_Cyclops_of_Trarthus) |
| ア5 | オーリア最後の弟子、ファノス | Phanos, Last Disciple of Auria | — | Plaza | 頁なし | — |
| ア5 | ブライトナイト、シーラス | Caelus, Blighted Knight | — | Plaza | 頁なし | — |
| ア5 | ブライトの心臓 | Heart of the Blight | — | Plaza | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Heart_of_the_Blight) |
| ア5 | 苦悶の獣、シロ | Siro, the Tortured Beast | — | Plaza | 頁なし | — |
| ア5 | 九人の守護者、パウリウス | Paulius, Protector of the Nine | — | Plaza | 頁なし | — |
| ア5 | ユートピアの教皇、ネロ | Nero, Pontifex of Utopia | — | Plaza | 頁なし | — |
| ア5 | 救世主の槌、マグヌス | Magnus, Gavel of the Saviour | — | GatesBeast | 頁なし | — |
| ア5 | 救世主、ルメリウス | Lumerius, the Saviour | — | GatesBeast | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Lumerius,_the_Saviour) |
| ア6 | 神性のセケマ、アサラ | Asala, the Divine Sekhema | 肖像 act_2_demigodnonips (表の名 Asala Demigod) | Cocoon | 頁なし | — |
| ア6 | 奇才、ドリヤニ | Doryani, the Prodigium | 肖像 doryani / doryanihelmet (悪夢の前の姿) | Cocoon | 頁なし | — |
| ア6 | ナクラマコイ、タヴァカイ | Tavakai, the Ngakuramakoi | 肖像 act_4_tavaki (悪夢の前の姿) | Cocoon | 頁なし | — |
| ア6 | 砕けしオリアナ | Oriana, the Fractured | — | Cocoon | 頁なし | — |
| ア6 | デーモン | The Beast | 読み込み画面 cocoon・gatesbeast (悪夢・救世主の広場の場所の絵) | Cocoon | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/The_Beast) |
| エピ | テクロド | Tecrod | — | — | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/Tecrod) |
| エピ | 灰のアービター | The Arbiter of Ash | — | — | 頁あり・絵あり (機械よけで未取得) | [頁](https://www.poe2wiki.net/wiki/The_Arbiter_of_Ash) |
| エピ | 神性のアービター | The Arbiter of Divinity | — | — | 頁あり・回数の制限で未確認 | [頁](https://www.poe2wiki.net/wiki/The_Arbiter_of_Divinity) |
| 終盤 | 一つの我ら、ゼシュト | Xesht, We That Are One | — | — | 頁あり・絵なし | [頁](https://www.poe2wiki.net/wiki/Xesht,_We_That_Are_One) |

- 「頁あり・絵あり (機械よけで未取得)」= wiki の頁の頭の枠にゲーム画面の切り抜きがある (ファイル名は確かめた)。台本で取ると Anubis の頁 (200 の HTML) か 429 が返る。人が Chrome で頁を開いて保存するなら取れる。
- 「回数の制限で未確認」= 頁の本文を読む途中で 429 が出て、絵があるかを見ていない。
- 公式 pathofexile2.com は見ていない (ボスの絵を 1 人ずつ並べた頁は知られていない。要るならお知らせの頁を調べる)。

## 動画に使う時の注意 (外の正解)
- GGG の利用規約 (https://www.pathofexile.com/legal/terms-of-use-and-privacy-policy、12-15 に読んだ) の clause 8 は「自分の PoE の遊びを配信し、録った動画を YouTube などに載せ、広告で稼いでよい」(Gameplay Content)。GGG に頼まれたら消す・直す、という条件つき。
- 同じ規約の Restrictions には「GGG の書面の許可なしに、Materials の一部を複製・公開・派生物にしてはいけない (Licence に沿う物を除く)」とある。**クライアントから取り出した肖像・読み込み画面をそのまま動画に載せる事は clause 8 には書かれていない**。ファンのウィキや動画では広く使われているが、規約の上ではグレー。決めるのはオーナー。
- poe2wiki.net の切り抜きはウィキの利用者が撮ったゲーム画面。載せるなら出どころを書く。

## 動画編集長へ (docs/org/video/README.md)
- 人物紹介のコマは `sheet-act<N>.png` をそのまま使うか、`png/<名前>.png` (透過) を 1 人ずつ置く。名前は sheet と上の表の日本語名 (クライアント 1.0 の NPCs の日本語の表) に合わせる。
- 肖像の無いボスは、(1) オーナーの遊びのボス戦の切り抜き、(2) その場所の読み込み画面 (`scenes/`)、(3) wiki の切り抜き (小さいので枠に入れる) の順で考える。
- 規約の注意 (上) を出す前にオーナーに見せる。

## どの部に何が効くか
| 部 | 効く事 |
|---|---|
| 動画編集長 | 人物紹介の絵 (sheet 9 枚・png 119 枚)・ボスの代わりの案 |
| ブラック | 規約のグレー (取り出した絵を動画に使う) をオーナーに聞くか |
| ジン (データ) | 無し (肖像は決まりに関わらない)。トービックの道が `cedrus.dds` になっているのはクライアント側の誤り (直す物ではない) |
