# 英語版の用語 (2026-10-10)

画面の言葉は `tr("日本語", "English")` (src/i18n/lang.ts) で並べて書く。ゲームの言葉 (アイテム・カレンシー・お告げ・状態・仕組みの名前) は **推測しない**。必ず poe2db (https://poe2db.tw/jp/ と /us/ の同じページ = 同じ物) で日本語と英語を引いて、そのまま使う (2026-10-17 からクライアントの表は参照しない。オーナー「全て db に合わせて」。1.0 (12-11) からは日本語だけクライアント、形と数は poe2db = オーナー「ゲームクライアントは日本語に使うくらいでいいな」、下の「クライアント 1.0.0.1 の言葉」)。略語 (Pre/Suf・T6・iLvl・ex/c/div) と画面の操作の言葉 (Close・Undo など) だけは界隈の呼び方で短く。

右の列の (出どころ) は確かめた表。

| 日本語 | English |
|---|---|
| プレ / プレフィックス | Prefix (狭い所は "Pre") |
| サフィ / サフィックス | Suffix (狭い所は "Suf") |
| ティア / T6 (画面の日本語は「ティア」、shared-ui U-62。設計図・コメントの「段」は中の言葉) | Tier / T6 |
| お告げ | Omen (KeywordPopups / ItemClasses) |
| 冒涜 / 冒涜された / 冒涜化 | Desecrated / Desecration (CurrencyItems) |
| 未発現 (の冒涜モッド) | Unrevealed (Desecrated Modifier) (KeywordPopups) |
| 発現 | Reveal (ClientStrings) |
| 固定 / フラクチャー | Fractured (KeywordPopups「Fractured Modifiers」) / Fracturing Orb (BaseItemTypes) |
| 高貴 (なオーブ) | Exalted Orb / Exalt (BaseItemTypes) |
| 高貴なオーブ (上級) / 偉大な高貴 | Greater Exalted Orb (BaseItemTypes) |
| 高貴なオーブ (完全) / 完全な高貴 | Perfect Exalted Orb (BaseItemTypes) |
| カオス | Chaos Orb (BaseItemTypes) |
| 神 (のオーブ) | Divine Orb (BaseItemTypes) |
| 消去 (のオーブ) | Orb of Annulment / Annul (BaseItemTypes) |
| 錬金 (術のオーブ) | Orb of Alchemy / Alchemy (BaseItemTypes) |
| 変成 / 増強 / 王者 (のオーブ) | Orb of Transmutation / Orb of Augmentation / Regal Orb (BaseItemTypes) |
| エッセンス | Essence |
| 触媒 / カタリスト | Catalyst (KeywordPopups) |
| 骨 | Bone (ゲームに総称は無い。個々は Gnawed Jawbone・Preserved Rib・Ancient Collarbone・Altered Collarbone など BaseItemTypes) |
| 品質 | Quality (ClientStrings) |
| アイテムレベル | Item Level (ClientStrings、狭い所は iLvl) |
| ファミリー (MOD の系統の正式名、ホバーの「ファミリー: Strength」) | Family (poe2db の Family / ModFamilyList。名前は英語の正式名のまま、U-12o。日本語のラベルはオーナー 12-01 の言い方) |
| 要求 Lv (装備条件) | Requires: Level (ClientStrings ItemRequirementsLabel + Level) |
| ノーマル / マジック / レア / ユニーク | Normal / Magic / Rare / Unique |
| エミュレーター | Emulator |
| シミュレーター (調整中) | Simulator (WIP) |
| 使用可能 | Usable |
| 打つ / 掛ける | Use / Apply |
| 持っている | Holding |
| 白に戻す | Reset |
| 1 手戻す | Undo |
| 取引所 | Trade site |
| 相場 | Market price |
| 最終チェック / 最終チェック中… (シミュ。前の「穴チェック」はやめた、11-29) | Final check / Final check running… (S-70、画面の操作の言葉) |
| 確率 | Chance |
| 重み | Weight |
| 狙い | Target |
| 狙い MOD (シミュの手の窓の見出し、S-22e) | Target mods |
| 冒涜で発現 MOD を追加 (シミュの骨の手の窓の 3 択、S-32d ④) | Add a mod to reveal |
| 注意 / 狙いたい MOD は全部ここで選んでください (シミュの完成の MOD の段の注意書き B、S-10e ②) | Note / Pick every mod you want to aim for here |
| 予期せぬ狙い MOD (シミュの行の札) | Unexpected target mod |
| <狙い> 低ティア MOD (シミュの箱の題、S-33g) | <mod> low-tier mod |
| 左側 (P) / 右側 (S) / 両側 (P・S) に外れ MOD が付いた (シミュの外れの箱の題、S-65d) | Miss mod added on the left (prefix) / on the right (suffix) / on both sides (prefix & suffix) |
| 予期せぬ狙い MOD で止まった ○人 (シミュの 100 人回しの止まりの欄) | ○ stopped by an unexpected target mod |
| 予測不可 / 予測不可 ○ 回 (シミュの 100 人回しの予期せぬ狙い MOD のカードの札と止まりの欄の頭の行の 3 つ目、S-33e ⑨) | unpredictable / ○ unpredictable |
| 不具合を送る (シミュの止まりのカードの押し口、S-72h) | Send bug |
| 詳細 (ボタン) | Details |
| 満杯 | Full |
| 空き | Open slot |
| MOD | Mod |
| 適正 (表示通貨) | Auto |
| 要望・バグ | Feedback |
| コスメティック (PoE2 で使える PoE1 のスキンの一覧、?page=skins) | Cosmetics (オーナー 10-25) |
| クラフトボックス (デイリーの投稿の箱、D-62) | craft box (文の中は小文字、「Craft Box」とは書かない) |

## シミュレーターのツリー (2026-10-22、?page=sim-tree。画面の英語は tr の対で揃っている、今の言い方を正にする)

| 日本語 | English |
|---|---|
| クラフトの道 (ツリー) / ツリー | Craft route tree / tree |

画面の日本語は「木」と書かず「ツリー」(今の木 → 今のツリー、木に戻る → ツリーに戻る)。設計図・コメント・変数名の「木」は中の言葉でそのまま。曜日の「木」とゲームの和訳 (フレーバー・ユニークの名前など) は別の言葉なので替えない (オーナー 11-18、Discord の要望、U-62)。
| 箱 / 結果の箱 / 始まり | Box / Result boxes / Start |
| 手 (打つ手) / 手の札 / 右の棚 | Craft / craft chip / shelf on the right |
| 当たり / 外れ | Hit / Miss |
| 外れが消えた / 狙いが消えた | Miss removed / Target lost |
| 分かれ目 (打たずに分ける) | Split (Split without crafting) |
| 戻り先 | Returns to (札は return tag) |
| 完成 / 完成にする | Done / Mark done |
| 最終チェック (前の「精査」「ルート精査」「穴チェック」は使わない。sim-dict ⑧) | Final check |
| 回す / N 人回す / 回している | Run / Run N / Running (「Play」は使わない) |
| 止まり / 打ち止め | stuck / capped |
| この箱のメモ / メモを消す (メモは文だけ。前の「欲しい MOD のメモ」の欄は外した) | Note for this box / Delete note |
| カオスオーブで振り直し続ける (前の「カオススパム」、10-27 オーナー「スパムとかっていうけどそういうのいらない」)。**スパムシミュレーターの道の名前「増強スパム / カオススパム」と、その道を指す所 (スパムシミュの中の札・吹き出し) だけは使ってよい** (監査 12-26 ⑤-5、オーナー 12-26「たてて」)。次の手で狙うなどほかの所では使わない | reroll with Chaos Orbs (「chaos spam」は使わない。スパムシミュの道の名前だけ Augment spam / Chaos spam) |
| スパムシミュレーターの人数 (N 人・N 人中・N 人ずつ) | N players (「people」「runs」にしない。監査 12-26 ⑤-8、オーナー 12-26) |
| 触媒のお告げ (= 触媒の高貴のお告げ) | Omen of Catalysing Exaltation (poe2db、items-ja-poe2db.json)。「Catalysing omen」と縮めない |
| 区切りの「・」 | 英語は ", " |
| 未設定 (回すのを止める足りない所。前の「穴」は使わない、11-08) / 未設定 N 個 / 未設定が N 個残っている / 未設定は無かった | Unset / N unset / N unset left / Nothing unset (「hole」「gap」は箱には使わない。操作の名前は「最終チェック = Final check」) |
| 要確認 (最終チェックで初めて分かる止まり・輪。未設定とは別、sim-dict ⑧) / 要確認 N | to review / N to review。古い木の読めなかった所の印は「読めなかった所」で、要確認と呼ばない |
| 止まりの訳の要約 (止まった人の 1 行。tree-run の STOP、11-08) | 文の形をそろえる: 次の手が決まっていません = No next step yet / 打てません = Can't use the craft / N 回打っても当たりません = No hit in N tries / この結果の行き先がありません = No box for this result / 行き先と中身が違います = The next box holds a different item / 戻り先と中身が違います = The return target holds a different item / 戻れる箱がありません = No box to return to / 戻りがぐるぐる回っています = The returns go round in a loop / 分かれ目のどの行にも合いません = No split row matches / 行き先の箱がありません = The next box is missing |
| 詳しく (要約の下で開く詳しい文) | Details (チュートリアルの開く所だけは More) |
| サイトの不具合 (人が組んだのに木の途中で出る未設定。要望へ促す) | site bug (「サイトの不具合です」= This is a site bug) |
| 要望・バグを送る (ボタン) | Send feedback |

## ゲームの言葉 (2026-10-10 にクライアントで確かめた物。食い違いが見つかったら poe2db に合わせて直す)

| 日本語 | English (出どころ) |
|---|---|
| 規格外 | Exceptional (KeywordPopups「Exceptional Item」) |
| アルダー (のルーン) | Aldur (BaseItemTypes「Passion of Aldur」「Breath of Aldur」など) |
| 熟練工のオーブ | Artificer's Orb (BaseItemTypes) |
| 宝飾職人のオーブ | Jeweller's Orb (BaseItemTypes) |
| サポート枠 (スキルジェム) | Support Gem Sockets (CurrencyItems、宝飾職人のオーブの説明) |
| ソケット | Sockets (ClientStrings) |
| ソケットバウンド | Socket-bound (KeywordPopups) |
| ルーン / オーグメント | Rune / Augment |
| エンチャント | Enchantment (ClientStrings) |
| コラプト | Corrupted (KeywordPopups) |
| 聖別 | Sanctified (KeywordPopups「Sanctified Items」) |
| ミラー | Mirrored (KeywordPopups「Mirrored Items」) |
| 未鑑定 | Unidentified (ClientStrings) |
| 予見 (ヒネコラの髪束) | foresee / Foreseen (CurrencyItems)、Hinekora's Lock (BaseItemTypes) |
| キル閾値 / ヴァールサイフォナー | kill threshold (CurrencyItems) / Vaal Siphoner (KeywordPopups) |
| 魂の井戸 | the Well of Souls (ClientStrings) |
| アビスの反響のお告げ | Omen of Abyssal Echoes (BaseItemTypes) |
| 異界 (の MOD、変質した鎖骨) | otherworldly modifiers (CurrencyItems、Altered Collarbone の説明) |
| ウラマン / アマナム / クルガル | Ulaman / Amanamu / Kurgal (CurrencyItems・BaseItemTypes) |
| 創生の樹 | the Genesis Tree (ClientStrings) |
| ハンドラップ | Wraps (ゲームに「hand wraps」は無い。ベース名は Gauze Wraps など BaseItemTypes) |
| 解呪 / サルベージ | Disenchant / Salvage (ClientStrings) |
| スキルジェム / フラスコ | Skill Gem / Flask (ItemClasses) |
| プレフィックス / サフィックス | Prefix / Suffix (ClientStrings) |
| ティア / 段 | Tier (ClientStrings) |
| 古びた / 変質 (骨) | Ancient / Altered (BaseItemTypes) |
| レッサー / グレーター / パーフェクト (エッセンス) | Lesser / Greater / Perfect (BaseItemTypes) |

## クライアント 1.0.0.1 の言葉 (2026-12-11。日本語の正はクライアント = オーナー 12-11「ゲームクライアントは日本語に使うくらいでいいな」。1.0 の書き出し ExileDesk-outside-keep/datamine-2026-12-11 の表と currency-hover-ja.json で照らした物)

新しい言葉:

| 日本語 | English (出どころ) |
|---|---|
| フォージマーク / フォージマーク付与 / フォージマークモッド | Forgemark / Forgemarking / Forgemark modifier (ClientStrings) |
| ヴェリシウム (希少な / 変異した / コラプト化した / 創設者の / リキッド) | Verisium (Exceptional / Mutated / Corrupted / Founders / Liquid) (BaseItemTypes・CurrencyExchangeCategories、currency-hover-ja) |
| ヴェリシウムの金床 / ヴェリシウム・ジオード / 不安定なヴェリシウム | Verisium Anvil / Verisium Geode (ClientStrings) / Unstable Verisium (ClientStrings2) |
| ルーンワード | Runic Ward (ClientStrings「[Ward\|ルーンワード]」) |
| ワードルーン (レッサー / グレーター / パーフェクト)、補強の / 保護の / 分解のワードルーン | Ward Rune、Warding Rune of … (currency-hover-ja) |
| ルーンの合金 / 適応の合金 / 保護の合金 / 王権の合金 | Runic / Adaptive / Protective / Sovereign Alloy (currency-hover-ja) |
| ルーンフォージの … / ルーンマスターの … (ベースの頭) | Runeforged … / Runemastered … (BaseItemTypes) |
| 朱色の皮 / 緋色の皮 / 深紅の皮 | Vermilion Gold / Scarlet Hide / Crimson Leather (CurrencyItems。12-09 の公式の札の「朱色の金」「深紅の皮 = Scarlet Hide」は使わない、オーナー 12-11「クライアントでおｋ合わせて」) |

名前の変わった言葉 (前 → 1.0):

| 前 | 1.0 の日本語 | English (出どころ) |
|---|---|---|
| 翡翠の (アミュレット・棍棒・ティアラ) | ヒスイの | Jade (BaseItemTypes。Jade Kiwi Feather だけは「ジェイドキーウィの羽根」) |
| キポラトル | クイポラトル (ソウルコア) | Quipolatl (BaseItemTypes「Soul Core of Quipolatl」= クイポラトルのソウルコア。ただし 1.0 でも「Quipolatl's Soul Core of Flow」= キポラトルの流れのソウルコア、「Quipolatl's Thesis」= キポラトルの命題 はキポラトルのまま。クライアントの中で揃っていない) |
| … 弾 (アーマーピアシング弾など) | … ラウンド | … Rounds (BaseItemTypes) |
| 大弓 | グレートボウ | Greatbow (BaseItemTypes) |
| チャユラの門弟 | チャユラの信奉者 | Acolyte of Chayula (Ascendancy) |
| 神秘の装束 / 覚者のローブ / 精巧なサバトン / 大いなる脛当て | アーケインの装束 / 悟りのローブ / 精巧なサンダル / 大いなる腿当て | Arcane Raiment / Enlightened Robe / Elaborate Sandals / Grand Cuisses (BaseItemTypes) |

日本語無し (1.0 のクライアントに日本語の名前が無い。訳さずに英語のまま): Toxic Pustules / Moonbeams (アクティブスキルジェム。BaseItemTypes・ActiveSkills のどちらにも日本語が無い)。ジェムの品の名前 (BaseItemTypes) だけ日本語が無く、スキルの名前 (ActiveSkills) にはある物: Lightless Stalker = ライトレスストーカー / Blood Nova = ブラッドノヴァ / Flesh Chunks = フレッシュチャンク / Impaling Blade = 串刺しの刃 / Buried Blade = 埋もれた刃 / Skittering Stone = スキッタリングストーン。フレーバーの日本語は 246 行が「WIP」(辞書には入れない)。
