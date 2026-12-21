# エンドゲーム 後半のボスの絵 — 取れた物と、使わない物 (12-21)

アクト 6 と同じく、DaOpa の PoE2 データベース (gamingwithdaopa.ellatha.com) のボスの頁を 1 つずつ読み、頁にある絵 (ゲームの 3D の型を描き出した物) を取った。外の API (Y-52) は使っていない。取り方は 1 回ごとに 4 秒あけた。
頁の URL はリサーチの係が DaOpa の一覧で照らした物 (ブラック経由 12-21)。初めに推した URL (`arbiter-of-ash/`・`arbiter-of-divinity/`) は 404 だった。
絵は git の外の `data-cache/npc-portraits/video-endgame/bosses/` (hero の png を暗い地に敷いて jpg に直した物を使う。透過の png も同じ所)。

## 使っている絵 (キーのボス = README 13)
| ボス | 章 | 絵 | 型の名前 | 出どころ |
|---|---|---|---|---|
| 灰のアービター | 2 | eg_ArbiterAsh.jpg (312x900) | demonclawboss | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/the-arbiter-of-ash/ |
| 神性のアービター | 5 | eg_ArbiterDivinity.jpg (691x449) | arbiterofdivinityboss | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/the-arbiter-of-divinity/ |

## 使わない物 (省いたボス・絵の無い人)
| ボス / 人 | 訳 | 代わり |
|---|---|---|
| エニグマの間のジオノール伯爵・ドリヤニ (章 1) | 文に「倒せ」しか無い (README 13 で 3 段を付けない) | 「謎」の札。顔はクライアントの肖像 (png/poe2_act_1_ironcount.png・poe2_act_4_doryani.png) |
| 火花の番人フィックス・揺りかごの番人フィア (章 4) | 物を取るだけのボス | 名前だけ (札の字と、人物の並びの影絵) |
| テクロド | 戦うボスではない (声だけ)・肖像が無い | 影絵の札 (who_box) |

人物の肖像はクライアントの物 (ドリヤニ・アルヴァ・セバスチャン・シン・ジオノール伯爵)。
場所の絵はクライアントの読み込み画面 (scenes/ を 16:9 に切った物、`video-endgame/`): divinity (起源の塔・城塞)・monolith (燃えるモノリス)・abyssalloadingscreen (アビサル)・castleloadingscreen (城塞の入口)・townfire (灰の時代の炎)・fallenstar (母なる魂)・ziggarautencampment (ジッグラトの避難所)。城塞・起源の塔そのものの読み込み画面は無いので divinity と castleloadingscreen で代えた。
