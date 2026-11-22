# 見張りの洗い出し (初回、フック係 11-23)

オーナー 11-23 の 5「ひつようだろな」と、案 3「見張りは他の所に各所散らかってるなら見張りあってもいいけど無限すぎない？見張り系 あんまり機能してない気がせんでもないけど」への答え。
消すのはオーナーの OK の後。ここは候補を並べるだけ。

数え方: 11-09〜11-23 の 14 日に動いたセッションの会話の記録 1,242 本 (`~/.claude/projects/C--Users-kyohei-ExileDesk*`) から、フックの止め (「止めました」)・知らせ・片付け・差し込みの文を番号ごとに、見張りの台本は AI が打ったコマンドに出た回数を数えた (使い捨ての台本。同じ文が記録に 2 度載る事があるので数は目安、0 か 0 でないかだけを見る)。
これから: 見張りの働きの記録 (案 5) は作らない (オーナー 11-23「なら意味ないんだったら見張り全部消しておk」)。代わりに、回して確かめる見張りのうち不具合を捕まえた記録の無い物を消す (5 の一覧)。

## 1. フック (README ⑥ G-30〜55) の 14 日の働き

| 番号 | 働き (14 日) | 見立て |
|---|---|---|
| G-30・G-48 始まりの差し込み | 毎セッション | 働いている |
| G-31 許可の窓の自動許可 | 記録の外 (bypass では鳴らない) | 数えない (止めないので消す話の外) |
| G-32 stash・add -A | 止め 約 190 | 働いている |
| G-33 cd のつなぎ | 止め 約 1,770 (一番多い) | 働いているが、止めた後に同じ形を打ち直すのが多い。差し込みの 5 つの決まりに入れるかは別の話 |
| G-34 reset --hard・切り替え | 止め 約 110 | 働いている |
| G-35 設計図が先 | 止め 約 20 | 働いている |
| G-36 片付け (絵・Chrome・サーバー) | 片付け 約 900 | 働いている。絵 9,000 枚超えの知らせが何度も出ている (置き場の片付けが追いついていない) |
| G-37・G-54 ① 控え・終わり | 差し込み 約 9,000 | 働いている |
| G-38 本番の出し | 止め 約 20 | 働いている |
| G-39 RELEASED | 止め 2 | 少ない。11-23 に穴 (RELEASED の中の行を「RELEASED」の字なしで Edit すると通る) を見つけて直した |
| G-40 エンジンの見張り | 止め 約 110 | 働いている |
| G-41 持ち場 | 止め 約 370 | 働いている |
| G-42 golden | 止め 約 35 | 働いている |
| G-43 frontend-design | 止め 約 530 | 働いている |
| G-44 更新内容の日英 | 止め 約 35 | 働いている |
| G-45 回しの記録 | 止め・片付け 約 2,300 | 働いている |
| G-46・G-47 設計図の散らばり | 止め 約 260 | 働いている |
| **G-49 エンジンの紙が画面の番号を指す** | **0** | 消す候補。台本の止めの文は G-46 の束で出るので、番号で数えられていない可能性もある |
| **G-50 「エミュと同じ」の写し** | 知らせ 0・止め 0 (G-46 の束の中だけ) | 同上 |
| G-51 枝の突き合わせの知らせ | 知らせ 約 200 | 働いているが、知らせだけで回した跡は少ない (止めないので読み流されている) |
| G-52 空振りの監視 | 止め 35 | 働いている |
| G-53 画面全体・送る絵 | 止め 9・差し込み 約 2,700 | 働いている |
| G-54 ② ③ 監視の grep・model | 止め 約 230 | 働いている |
| G-55 足すのでなく直す | 11-23 に入れたばかり | — |

## 2. 見張りの台本 (scripts) の 14 日の回し

**0 回** (消す候補、持ち主はどれも「共通」):
- `check-htc-*.mjs` 12 本 (bridge・buy-or-craft・catalysing-mdp・mod-text・prices・rulebook・self-fracture・sim-route・start-kind・step-odds・tree-buy・tree-decide)。htc = 前の自動ツリーの道具。口は check:htc・check:htc-buy・check:htc-prices の 3 つ
- `check-gem-math.mjs` (check:gem)・`check-ja-terms.mjs`・`check-mod-values.mjs` (check:mods)
- ほかに 1〜5 回の物: check-htc-ninja-rings・tree-auto・catalysing・mod-tags・odds-vs-coe、sim-watch/fullcheck-view・sum

**よく回っている**: sim-watch (cdp・watch・build・tutorial-walk・lines・place・doc・judge)、app-watch (lib・emu・pages・static)、check-engine-entry (G-40)、check-spec-tidy (G-46)、check-monkey-engine、check-release-tidy、check-golden (G-42)。

## 3. 保存→開き直しの比べ (案 3) はあるか

自動で回る物は無い。散らばっているのは次の 3 つで、どれも 1 回きりか合否なし:
- `scripts/sim-watch/v1-check.mjs` — オーナーの木 2 本を URL で開き、v1 の形で開き直して同じ物を測る (10-29、1 回だけの道具、窓あり Chrome)
- `scripts/_recipe-reopen-probe.test.ts` — 共有 URL のレシピを開き直した時に外れる決め・要確認を並べる (11-21、合否なし)
- `scripts/sim-watch/archive/v1-dry.mjs` — しまった物
新しく作らない (オーナーの決め)。シミュとデイリーの回し比べ (案 2) もオーナー 11-23「おすすめでおk」で外した。v1-check と _recipe-reopen-probe は 14 日の回しが 18 回・0 回で、5 の一覧で消すかを決める。

## 4. 重なり

- count-growth の「読まれていないスイッチ」と G-56 (check-flag-age) の名前だけの数え → count-growth が check-flag-age を呼ぶ形に 1 つにした (11-23)
- G-49・G-50 は G-46 と同じ台本 (check-spec-tidy) の中の枝。番号ごとの働きが分からない形 (消すかはブラックへ)

## 5. 回して確かめる見張りの一覧と消した物 (11-23、オーナー「なら意味ないんだったら見張り全部消しておk」)

基準: 10-25 からの git の文で、その台本が本物の不具合を見つけた・その直しと分かる記録が無く、フック・設計図の決まり・出しの流れ (R-xx) から呼ばれていない物を消す。台本の名前が文に出ない直しは拾えていない。

**消した (記録なし・どこからも呼ばれていない)**
| 台本 | 見ていた物 |
|---|---|
| `sim-watch/guard-b.mjs` | 見張り B (同じ中身の箱・当たりの見本の狙い・行き先) |
| `sim-watch/fullcheck.mjs`・`-one`・`-sum`・`-view`・`-page.js` | S-160 の表 × 親の形をエンジンと木の枝で突き合わせる (枝の突き合わせ `branch/` = S-210 と重なる) |
| `sim-watch/flow.mjs` | 流れ (S-10c・S-107・S-57c・S-70) を本物の押しで |
| `sim-watch/catback-4.mjs` | S-51d の触る道 (R-18 で触る道の台本はやめた) |
| `sim-watch/v1-check.mjs` | recipeV1 の終わりの条件を木 2 本で 1 回 |
| `sim-watch/rebuild.mjs`・`rebuild-tree.js` | 見本の木の打ち直し (組み直しは build.mjs) |
| `monkey-random.mjs` | でたらめに触る猿 (R-18 で回さない) |

**2 回目に消した (オーナー 11-23「ア」= branch と cdp だけ残す)。下の表は消す前の呼ばれ方と記録。名前を指していた設計図の行は撤回か道具の言い方を消した (R-15〜R-17・R-35〜R-38 は撤回)**
| 台本 | 呼ばれ方 | 記録 |
|---|---|---|
| `sim-watch/branch/` (S-210) | フック G-51 | あり (11-22 91c7e23df、誰も来ない箱 120 件) |
| `sim-watch/watch.mjs` + `rules`・`lines`・`doc`・`trees.json` | R-15〜R-17・S-144・S-145 | lines だけあり (10-28 9e70e1812) |
| `sim-watch/build.mjs` + `kit.js`・`build/` | R-16 | あり (6f1f7bd0d、組み直しで作りの穴) |
| `sim-watch/judge.mjs` + `judge-rules`・`judge-page.js` | S-160・R-15・R-30 | 無し |
| `sim-watch/place.mjs` | S-94h・S-148 | 無し |
| `sim-watch/tutorial-walk.mjs` | T-35・T-36・U-17 | 無し |
| `sim-watch/act-replay.mjs` | S-104c・D-57b (再生の道具) | 無し |
| `app-watch/static`・`emu`・`pages` + `lib` | R-35〜R-38・M-90〜M-94・U-80〜U-85・Y-90〜Y-105 | pages だけあり (10-29 2be6d3296) |
| `sim-watch/archive/light.mjs`・`light-edit.mjs` | S-71b | 無し |
| `sim-watch/archive/v1-dry.mjs` | S-106 | あり (10-29 8b2344874) |
| `daily-watch/slim-store.mjs` | D-32c | 無し |
| `check-monkey-engine.mjs` (+ `_monkey-engine-entry.ts` は check-tree-pool が使う) | 持ち物の表・src のコメント | 無し |
| `compare-snaps.mjs` | 出し待ちの紙・analytics の手順 | 無し |
| `sim-watch/cdp.mjs` | 部品 (ほぼ全部が使う) | — |

**残した物**: `sim-watch/branch/` (S-210、フック G-51 が使う)・`sim-watch/cdp.mjs` (部品)・`_monkey-engine-entry.ts` と `_monkey-tree-walk.ts` (check-tree-pool が使う)。画面の口 `src/views/simulator/tree/sim-monkey.ts` (`__simMonkey`) は消した台本が使っていた物で、使い道が残るかはシミュ部長へ。
