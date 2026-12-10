# Forgemark / Bloodmark: アイコンと「印を付けた後の品」の絵 (12-09、1.0 公開の 2 日前)

前の紙: 2026-12-09-forgemark-bloodmark.md (調べ)、emulator/notes/2026-12-09-e43-forge-draft.md (案、B / S の番号はここ)。
印: 画像 = 画像で見た / 文 = 文で読んだ / 推測。置き場 = `docs/org/research/notes/forge-icons/`。

## 1. アイコン (6 品とも有り、47x47 の PNG、公式の告知の画像)

見つけ方: poe2db の一覧の頁 (data-cache/poe2db-extra-2026-12-09/us_Conquerors_of_Wraeclast_items.html) の img が公式 CDN を指していた。元 = https://web.poecdn.com/protected/image/poe2/announcements/conquerors/items/<名前>.png (key 付き、scale を変えても 47x47 のまま)。

| 品 | 保存 | key |
|---|---|---|
| Crimson Iron | crimson-iron.png (赤い鉱石の塊、画像) | CrimsonIron.png?key=XN9j0pw1ATE-sYxPLA9izg |
| Scarlet Hide | scarlet-hide.png | ScarletHide.png?key=cfvoV6n4KgC7zSJhCkfjzQ |
| Vermilion Gold | vermilion-gold.png | VermilionGold.png?key=wV9wgekK0nbfTSd2MY8yyQ |
| Bloodvial of Komaki | bloodvial-of-komaki.png (赤い瓶・緑の栓、画像) | BloodvialofKomaki.png?key=KVehPC653iBkuczXCh624g |
| Bloodvial of Eldra | bloodvial-of-eldra.png | BloodvialofEldra.png?key=lQk5LLiQVc7vFDJYyy7Beg |
| Bloodvial of Rithva | bloodvial-of-rithva.png | BloodvialofRithva.png?key=-rMKHGBYC0QOqxZw1IWC2A |

大きい絵 (2DItems の webp) は poe2db にまだ無い (12-09 の写しに 0 件)。
## 2. 印を付けた後の品の絵 (Forgemark は有り 1 枚、Bloodmark は無し)

絵: scene-icyveins-reforging.jpg (1920 に縮め)、切り出し = scene-icyveins-reforging-tooltip-crop.jpg・scene-icyveins-reforging-bench-crop.jpg。
元: https://static.icy-veins.com/wp/wp-content/uploads/2026/11/poe2-conquerors-reforging.jpg (記事 https://www.poe-vault.com/poe2/news/conquerors-of-wraeclast-explained-path-of-exile-2s-1-0-league-has-you-raise-an-army の Reforging の節。元の動画・配信は不明、ゲームの画面そのもの)。

| 見えた物 | 中身 | 印 |
|---|---|---|
| 品の窓の上の札 | 「Select the modifier you wish to replace」(品の説明の窓の上に出る) | 画像 |
| 品 | Bramble Slicer / Vampiric Longsword、Item Level 15 (Forgemark の 64 以下と合う)。暗黙 1・接頭 2 (T9・T7)・接尾 2 (T8・T6)、段の札は右の列 | 画像 |
| MOD の色 | 4 行とも普通の MOD の色 (青紫)。固定 (フラクチャー) の色の行は無い = まだ置き換わっていない | 画像 |
| 印の表示 | 接尾の最後の行の下に、赤い帯に「FORGEMARKED」の字。カーソルはその帯の上。選んだ行を赤く塗るのか、選ぶ前の印の欄かは 1 枚では見分けられない | 画像 / 意味は推測 |
| 鍛え直しの台の窓 | 題「Reforging Bench」、文「Place a Forgemarked item into the slot and Reforge it to Fracture its Forgemarks.」、品を入れる枠 1 つと「REFORGE」の釦 | 画像 |
| 台が 2 つ | 「Reforging Bench」と「Forgemaster's Bench」は別の物として隣に並ぶ | 画像 |
| 持ち物 | Crimson Iron のアイコンが 3 つ重なって入っている | 画像 |

読めた事 (この絵から):
- 置き換えは 2 段: 素材で印 (Forgemarked、元の MOD の値はそのまま) → Reforging Bench で「Reforge」して印の所をフラクチャーにする。台の文が根拠 (画像)。u4gm の言い分「印を付けてもすぐには変わらず、台で置き換わる」(検索の要約、頁は 403) と合う。
- 台の文は「its Forgemarks」と複数形 = 1 品に印が複数付く読みが自然 (推測、文言だけ)。
- 置き換わった後 (フラクチャーの色・付いた MOD の文) の絵は見つからない = 無し。
- Bloodmark の品の文・ブラッドライン MOD の色・札の絵は無し。

公式の告知の絵 (フランス語の頁の写し): scene-official-fr-reforge-section.jpg。元 https://kami-labs.fr/wp-content/uploads/2026/11/conquerors-of-wraeclast-poe2-ligue-1-0-officiel-fr-reforgez-objets-scaled.webp 。「Reforgez vos objets」の節に Forgemark の 3 品 (各 20)、その下の「Blood Lord's Promise」(終盤の話、Sanguar の血筋) の節に Bloodvial の 3 品 (各 20) が並ぶ (画像)。Bloodvial が終盤の話の側に置かれている = 入手が終盤の話に結び付く読み (推測)。
英語の告知の文 (poe2db の写し): 「城の宝物庫で…新しい素材」「望まない MOD をランダムなフラクチャー MOD に置き換え、他のクラフトでも固定」(文、前の紙と同じ)。公式頁 pathofexile2.com/conquerors は中身を後から読み込む形で、curl では本文が取れない。

## 3. 付く MOD の中身

- Forgemark: 未公開 (「random fractured modifiers」だけ。文、公式告知)。
- Bloodmark: 一覧は未公開。poe-vault は「Infused Blood はランダムにせず、決まった新しい MOD を足す」、例 = Shadow 向けの「Chaos のスキルの命中で Engulfed in Darkness」「Stealth の一撃で Corrupted Blood」(文、二次。Bloodmark / Bloodvial の語は記事に無く「Infused Blood」と書く)。

## 4. 案の紙 (e43-forge-draft) に効く所 (案は直さない)

| 行 | 今の案 | 分かった事 | 変わりそうな所 |
|---|---|---|---|
| B12 / S5 `markApplyAt` | 不明、既定 = 右クリックで即 | 台の文「Place a Forgemarked item … Reforge it to Fracture its Forgemarks」(画像、ゲームの画面) | B12 は不明 → 確か (Forgemark は台で置き換え)。S5 の既定は「作業台の作り直しの時」が正。エンジンに台の手が無いので、案の「台は今は選べない」の扱いを決め直す要 |
| B11 / S1 `markMaxPerItem` | 不明、既定 = 1 | 台の文が「Forgemarks」と複数形 (画像の文言) | 推測どまり。既定を「制限なし」寄りにする根拠が 1 つ増えた程度 |
| B16 | 不明 | Bloodmark 系は「ランダムでなく決まった MOD」の説 (poe-vault、二次) | 二次 1 つ。B7 の仮 (選んだ MOD と同じ物) とは別の動き。確定ではない |
| B5・B9・B10 (S4・S3・S2) | 不明 | 新しい事は無し | 変わらない |

日本語の呼び名: 見つからず (公式 jp 頁は本文が取れない。currency-hover-ja.json にも無いのは前の紙のとおり)。
eloboost24 (https://eloboost24.eu/ja/blog/poe-2-1-0-crafting-guide-crimson-iron-blood-vials-new-crafti-2): WebFetch 2 回とも 403 で読めない。
u4gm・mobalytics: 403。reddit: 試していない (前回開けず)。
