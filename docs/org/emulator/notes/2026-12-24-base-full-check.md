# ベースのフルチェック (2026-12-24、オーナー「ベースもフルチェクして」)

ジン部長の手伝い。エミュの全ベースを poe2db の 12-24 の写し (E-10 の正) と 1 つずつ照らした。決まりは変えていない。

## 0. 照らし方
- 台本 (読むだけ、何度回しても同じ): `scripts/_base-full-check.mjs` (部位の頁の白いベースの塊と照らす。入口 `scripts/_base-full-check-entry.ts`、読み `scripts/_base-full-parse.mjs`)・`scripts/_base-full-items.mjs` (ベース 1 つずつの頁で、部位の頁に塊の無いベースとソケットの上限)。エミュの形はアプリと同じ関数で読む (`htcBaseInfo`・`classOfBase`・`baseStatsOf`・`reqOfItem`・`runeforgedOf`・`baseArtFile`・`socketCapOf`・`DEF`)。
- 写し: `data-cache/poe2db-pages-us-2026-12-24` (57 枚) と jp (同じ 57 枚、日本語名と暗黙の日本語。同じ英語名の別ベースがあるので名前でなく頁の並びで引く)、前の写し `poe2db-pages-us-2026-12-22`。12-24 の写しに盾の頁が無かったので `poe2db-shields-2026-12-24/{us,jp}` に Tower_Shields・Targes・Crest_Shields の 3 枚ずつを足した (Shields_str などの頁は 404)。ベース 1 つずつの頁 175 枚 (us 163・jp 12) は `poe2db-items-2026-12-24/` (1.2 秒あけた。404 = Arsonist's Trap・Scholar's Raiment は名前の綴り、Crude Focus・Wooden Talisman は poe2db に無い名前で、見本に足しただけ)。パッチノートは patchbot.io の写し `data-cache/patchbot-1.0.1-2026-12-24/a.html`。
- 比べた物: 有無・部位 (頁)・レベル・要求 (レベル / 力 / 器用さ / 知性)・アーマー / 回避 / ES / ブロック / 物理 / APS / クリ・暗黙の英語 (数の範囲の向き・an と 1・複数形の s は揃える) と日本語・元から持つスキル・日本語名・絵の鍵・防御の表 (defence-data)・ルーンフォージ版 (ワード・残る防御・要求・日本語)・ソケットの上限 (ベースの頁の `Sockets.socket_info`、E-76)。
- 対象: エミュの置き場の行にあるベース 985 (選びに出る物・1.0 で外したベース・ユニーク専用を含む。ルーンフォージ版は別に 473)。

## 1. 数 (部位ごと)
「直した」= この回で直してから合った数。「残り」= 直さず一覧にした物 (2〜4 節)。「頁に無い」= 部位の頁に白いベースの塊が無く、ベース 1 つずつの頁で照らした物 (下の注)。

| 部位 | 見た | 合った | 直した | 残り | 頁に無い | 残りの中身 |
|---|---|---|---|---|---|---|
| アミュレット | 25 | 23 | 0 | 2 | 0 | 強化された深紅・血石のレベル 52 (例外、触らない) |
| ベルト | 16 | 12 | 0 | 4 | 0 | チャームスロットの行 (決め B) |
| 胴 | 151 | 148 | 0 | 2 | 1 | 日本語名 2 (トレード T2) |
| 靴 | 88 | 86 | 1 | 0 | 1 | — |
| 弓 | 29 | 29 | 0 | 0 | 0 | — |
| バックラー | 22 | 21 | 1 | 0 | 0 | — |
| クロスボウ | 31 | 29 | 2 | 0 | 0 | (トラーサスキャノンの行 Crossbows_cannon は E-10 どおり、合うに数えた) |
| ダガー | 24 | 22 | 0 | 2 | 0 | Parry (決め A)・Cinquedea の英文 (決め D) |
| フォーカス | 23 | 23 | 0 | 0 | 0 | — |
| 手袋 | 91 | 89 | 0 | 0 | 2 | — |
| 兜 | 114 | 113 | 0 | 0 | 1 | — |
| ジュエル | 8 | 0 | 0 | 0 | 8 | — |
| 片手メイス | 27 | 27 | 0 | 0 | 0 | — |
| 片手剣 | 25 | 2 | 0 | 23 | 0 | Parry 23 (決め A)、うち 2 は暗黙の日本語も (トレード T3) |
| クォータースタッフ | 29 | 29 | 0 | 0 | 0 | — |
| 矢筒 | 11 | 10 | 0 | 1 | 0 | 貫通の矢筒の暗黙の日本語 (トレード T3) |
| 指輪 | 26 | 26 | 0 | 0 | 0 | — |
| セプター | 13 | 13 | 0 | 0 | 0 | — |
| 盾 (タワー・タージ・クレスト) | 67 | 45 | 0 | 22 | 0 | タージの Raise Shield → Parry 22 (決め A) |
| スピア | 29 | 29 | 0 | 0 | 0 | — |
| スタッフ | 18 | 18 | 0 | 0 | 0 | — |
| タリスマン | 25 | 25 | 0 | 0 | 0 | — |
| トラップ | 22 | 0 | 0 | 22 | 0 | Shrapnel Trap (決め A) |
| 両手メイス | 27 | 27 | 0 | 0 | 0 | — |
| 両手剣 | 28 | 24 | 0 | 4 | 0 | Parry 2 (決め A)・暗黙の日本語 2 (トレード T3) |
| ワンド | 16 | 16 | 0 | 0 | 0 | — |
| **計** | **985** | **886** | **4** | **82** | **13** | ほかにルーンフォージ版 473 (下) |

- 頁に無い 13: Garment・Grand Visage・Grand Manchettes・Grand Cuisses (3 属性。部位の頁に塊が無い) とジュエル 8 (Ruby・Emerald・Sapphire・Diamond と時を失った 4 つ) は、ベース 1 つずつの頁でレベル (ジュエルはドロップレベル 20)・要求・防御・暗黙・絵・日本語名が **12 とも合う**。Fists of Stone (1.0 で外したベース) は poe2db に無い (選びに出ないので触らない)。
- ルーンフォージ版 473: 合う 463・直した 3 (アーケインの装束の要求、華美なバックラー・鋲付きのブーツの版の並び)・残り 10 (決め C。名前 1 つに要求 1 つの持ち方の限り)。照らしの印 **Runeforged Exquisite Vest = 回避 340・ワード 142・ES 無し・要求 Lv61・105 Dex は合う** (元の Exquisite Vest も Lv61・105 Dex で合う)。
- ソケットの上限: ベースの頁を取った 163 ベース (1.0 の新しいベース・名前の替わったベース 133 と部位ごとの見本 22、ほか) で 155 が合う、8 はジュエル (poe2db に socket_info が無い = 0、エミュも 0 で合う)。前からのベースは 11-10 に全部照らし済み (E-76) で、12-24 の部位の頁には socket_info が出ないので、この回は見本だけ。
- 前の写し (12-22) → 12-24 で poe2db のベースが変わったのは胴の 12 (Lv61 の力 / 器用さ / 知性 113 → 105・62 → 58、Lv67 の 121 → 116・67 → 65) だけで、エミュは 12 とも 12-24 に合っている (前の作業の ⑨)。ほかの差は全部 12-22 の写しにもある = **前から**。

## 2. 直した物 (E-10 の正 = poe2db 12-24 に合わせた)
| 物 | 前 | 後 | ファイル | 前から / パッチ |
|---|---|---|---|---|
| ルーンフォージのアーケインの装束 (Runeforged Arcane Raiment) の要求 | Lv67・121 Int | Lv67・116 Int | `src/services/htc/client-100-bases.json` | パッチ (poe2db 12-23 → 12-24)。⑨ は stage-bases-pob.json だけ直したが、要求は 1.0 の表を先に読むので画面は 121 のままだった (`_data-101-patch.mjs` の ⑨ は「pob に行がある時は 1.0 の表を見ない」形。台本はほかのセッションが直している最中だったので触っていない。ジン部長へ) |
| 秘術のクロスボウ・豪奢のクロスボウ (Esoteric・Extravagant Crossbow) の暗黙の日本語 | 英語のまま「(15-20)% chance to double Projectiles of Merging Skills」 | 「マージスキルは(15-20)%の確率で投射物の数が二倍になる」(poe2db jp 12-21 以降) | `client-100-bases.json` | 前から (poe2db jp は 12-14 まで英語、12-21 から日本語) |
| 防御の表の Ornate Buckler・Studded Boots (と同じ名前のルーンフォージ版) | Lv54・回避 124「装飾のバックラー」/ Lv28・102「スタッドブーツ」 | Lv65・148「華美なバックラー」/ Lv54・186「鋲付きのブーツ」(ルーンフォージ版 141・179) | `src/services/craft-stage/defence-data.json` | 前から。poe2db に同じ英語名のベースが 2 つずつあり (決め C)、エンジン (数・要求・日本語名・絵) は高い方を持つのに、防御の表 (チュートリアルの VideoBases が読む) だけ低い方だった |
| ルーンフォージ版の並び (画面の既定は 1 つ目) | Ornate Buckler は 124 / ワード 34 が先、Studded Boots は 102 / 32 が先 (低い方のベースの版) | エンジンが持つ方のベースの版 (141 / 35・179 / 36) を先に。もう 1 つは消さず後ろに | `src/services/craft-stage/stage-runeforged.json` | 前から |

直しの台本 (一度きり、何度回しても同じ): scratchpad の `fix-bases.mjs`。build-client-100-bases.mjs で表を作り直すと ① ② は消えるので、作り直す時は同じ直しを当てる。

## 3. 決めが要る物 (直していない)
- **A. 元から持つスキル (Grants Skill)**: poe2db は 12-13 の写しから、片手剣 23・両手剣 2・パリーイングダガー 1 に「Parry」、トラップ 22 に「Shrapnel Trap」(壺・アンフォラは Release Toxins と、導管・ボルタイクは Conduit と 2 つ)、タージ 22 (タージの区分のユニーク Venerable Defender を含む) に Raise Shield でなく「Parry」を出す (タージの頁の説明にも「can Parry」)。エミュは剣・トラップに無し、タージは Raise Shield。E-10 は「盾の Raise Shield・バックラーの Parry は残す」で、剣の Parry は 12-24 の前の作業で「パッチと別件」として戻した (dbCheck の source に書いてある) ので、同じ扱いで全部を一覧にした。スキルの欄 (`grants`) は今どの画面にも出ていない (貼り付けの読みだけ)。おすすめ: poe2db に合わせる (E-10 の書き方を「タージは Parry」に直すのはジン部長の決め)。
- **B. ベルトのチャームスロット**: 新しいベルト 4 (Stalking・Invoking・Sinew・Forking Belt) は、エミュは「Has 1 Charm Slot」だけ、poe2db は「Has (1-3) Charm Slots」と「Has 1 Charm Slot」の 2 行を出す。E-15 の 1〜3 の決め (オーナー 12-18) をこの 4 つにも当てるかの決め。おすすめ: 今のまま (ベースの数が 1 と決まっている物に 1〜3 を足すと 2 行で食い違う)。
- **C. 同じ英語名の別ベース (poe2db に 2 つ以上)**: Ornate Buckler (Lv54 回避 124「装飾のバックラー」と Lv65 148「華美なバックラー」)・Studded Boots (Lv28 102「スタッドブーツ」と Lv54 186「鋲付きのブーツ」)・Ascetic Garb (Lv45 176/57「禁欲の衣」と Lv51 197/63「禁欲者の服」)。エミュは英語名 1 つに 1 ベースで、高い方だけを持つ (12-11 の決め「前も同じ名前だった行・無ければドロップレベルの高い行」)。低い方のベースはエミュに無い。同じ理由で、名前の同じルーンフォージ版が幾つもある物は要求が 1 つしか持てない: Runeforged Sacrificial Regalia (4 版。エミュは全部 72/72/72、poe2db は 3 版が 80/80 の 2 能力値)・Runeforged Grasping Mail (4 版。エミュは全部 61 Str/61 Dex、poe2db は 61/61 の組が 3 通りと 41/41/41)・Runeforged Gladiatorial Helm (Cassis Helm からの版 Lv59・46/46・150/137 と Gladiatorial Helm からの版 Lv80・63/63・86/78。要求は Lv80 の方、防御の表は Lv59 の方)・低い方の Ornate Buckler / Studded Boots の版。持ち方 (英語名の外に版ごとの鍵) を足すかはジン部長の決め。
- **D. 暗黙の英文の書き方**: Cinquedea はエミュ (クライアント 1.0.0.1)「Extracts an additional Impale on Hit」、poe2db「Extracts up to 1 additional Impale on Hit」(stat は local_extract_up_to_X_additional_impale_stacks_on_hit)。12-11 から暗黙はクライアントの文と決めてある (build-db-100-bases.mjs は暗黙を比べない) ので直していない。ラメント / ポーテント / ツイステッド / ディストーテッドのアミュレット 4 つは、エミュだけ「0 Suffix Modifier allowed」(または 0 Prefix) の行を出す (poe2db は出さない。stat の値 0 の行がクライアントの文で出た物)。直すなら文の 2 行目だけを外す (stat は残す)。

## 4. トレードで見る物 (poe2db とエミュが食い違い、どちらが正か決められない)
| # | 英名 | 見る項目 | エミュ | poe2db 12-24 |
|---|---|---|---|---|
| T1 | Strider Vest・Layered Vest・Clandestine Jacket・Itinerant Jacket・Imperial Robe・River Raiment・Colosseum Plate・Elegant Plate・Lamellar Mail・Mantled Mail・Gilded Vestments・Occultist Mantle (Lv54 の胴 12) | 必要能力値 | 86 か 48/48 (poe2db どおり) | 86・48/48 (12-13 から変わらず) |
| T2 | Overclad Armour・Reckoner Jacket | 日本語名 (jp のトレード) | オーバークラッドアーマー・清算者のジャケット (クライアント 1.0.0.1) | 重装のアーマー・審判者のジャケット |
| T3 | Commander Sword・Imperial Sword / Chieftain Sword・Ancestral Sword / Penetrating Quiver | 暗黙の日本語 | 「…のラリィを行う」/「埋もれし刃は…」/「100%の確率で敵を貫通する」 | 「…の鼓舞を行う」/「埋もれた刃は…」/「+100%の超過可能確率で対象を貫通する」 |
| T4 | Ornate Buckler・Studded Boots・Ascetic Garb | 同じ英語名で 2 つあるか (レベルと防御の違う 2 品が出るか) | 1 つ (高い方) | 2 つずつ |

- T1 の Lv54 について: パッチノート (公式の投稿の文、patchbot.io の写し) は「Lowered the attribute requirements of level 54 Body Armours by roughly 8%.」。poe2db 12-24 は Lv54 の胴を変えておらず、Lv61 (113 → 105 = 約 7%・62 → 58) と Lv67 (121 → 116 = 約 4%・67 → 65) を下げた。poe2db 12-24 はルーンフォージの精巧なベストの回避 340 (同じパッチノートの「now grants 340 Evasion (from 187)」) まで入っていて 1.0.1 の取り込みが済んでいる = **写しの遅れではない**。数で約 8% に近いのは Lv61 の方なので、ノートの「level 54」は書き違いと見て poe2db を正のままにした (E-02)。トレードで Lv54 の胴の要求が 86 / 48 のままなら確定。
- T2・T3 は poe2db jp が 12-14 と 12-21 の写しの間に変えた (同じ時に Esoteric Crossbow の暗黙も英語 → 日本語になった)。ゲームの日本語の更新らしいが、E-10 は日本語の正をクライアント 1.0.0.1 にしている。jp のトレードで今の名前・文を見て、poe2db の側ならクライアントの表を当て直す (MOD の文の「ラリィ」「鼓舞」は用語の表 GLOSSARY.md も揃える)。
- 写しの遅れと見た物: 強化された深紅・血石のアミュレットのレベル (poe2db 65、トレードの実物 52。例外として残す)。ほかには無い。

## 5. 見られなかった項目
- ワード以外の防具の数 (移動速度の罰 Base Movement Speed)・クロスボウの装填 (Reload Time)・セプターのスピリット (Spirit)・トラップの投げる時間と起爆の型・武器の届く長さ (Weapon Range): エミュがベースの数として持たないので比べ方が無い。
- 火 / 冷気 / 雷の付いた武器 21 (Smithing Hammer・Blackfire Crossbow など) の物理: poe2db は変換の後の物理と属性に分けて出すので、E-10 どおり比べていない (属性の数は紙だけ)。
- ソケットの上限: 前からのベースは 12-24 の写しに socket_info が無い (部位の頁に出ない) ので、ベースの頁を取った 163 だけ。
- 強化された深紅・血石のアミュレットのスキル・ソケット: 例外の品なので見ていない (レベルだけ)。セヴィラの血石・RARE_START_BASES (spec/judge.ts) は触っていない。
- ユニーク専用の poe2db の [DNT-UNUSED] Venerable Defender・[DNT-UNUSED] Unused Staff・Energy Blade・ルーン / ソウルコアの塊 (部位の頁に白い塊で出る物) はエミュに入れない物なので「poe2db にだけ」に数えていない。

## 6. 毎朝の照らしでベースの数の変化も拾う案 (台本の書き換えは G-48 の印が要るので案だけ)
Y-53c の段 B2 (その日の poe2db の回に差がある時の照らし) の最後に、`node scripts/_base-full-check.mjs --us <その日の us の写し> --jp <その日の jp の写し> --prev <前の回の us の写し>` を 1 行足す。台本は読むだけで、出力の「poe2db 12-22 → 12-24 で変わった」の節 (前の回 → その日の回でベースのレベル・要求・防御・武器の数・暗黙・スキル・絵が変わった物) と、部位ごとの「差あり」の数が前の日の控えより増えた時だけを、その日の `<日>-poe2db-diff.md` に 1 物 1 行で書き足してジン部長へ渡す (直しは自動にしない)。決めの済んだ差 (この紙の 3・4 節) は控えの json に入れて数えない。盾の頁 (Tower_Shields・Targes・Crest_Shields) が段 0 の取りに無いので、取りの一覧に 3 枚を足すのも同じ印で。
