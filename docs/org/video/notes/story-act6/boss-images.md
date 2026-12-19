# アクト 6 のボスの絵 — 取れた物と、使わない物 (12-20)

アクト 5 と同じく、DaOpa の PoE2 データベース (gamingwithdaopa.ellatha.com) のボスの頁を 1 つずつ読み、頁にある絵 (ゲームの 3D の型を描き出した物) を取った。外の API (Y-52) は使っていない。取り方は 1 回ごとに 4 秒あけた。
絵は git の外の `data-cache/npc-portraits/video-act6/bosses/` (hero の webp を jpg に直した物を使う。透過の portrait の webp も同じ所)。

## 使っている絵
| ボス | 絵 | 型の名前 | 出どころ |
|---|---|---|---|
| 奇才、ドリヤニ | act6_Doryani.jpg | doryanidreamversion | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/doryani-the-prodigium/ |
| ナクラマコイ、タヴァカイ | act6_Tavakai.jpg | karuijadepalaceboss | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/tavakai-the-ngakuramakoi/ |
| 砕けしオリアナ | act6_Oriana.jpg | twilightcountessorder | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/oriana-the-fractured/ |
| 魔獣 | act6_Beast.jpg | beastsphinx | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/the-beast/ |

## 使わない物
| ボス / 人 | 訳 | 代わり |
|---|---|---|
| 神性のセケマ、アサラ | 同じサイトに絵はあるが、胸を出した姿なので使わない (取った絵も消した) | アクト 2 のアサラの肖像 (クライアント、png/poe2_act_2_asala.png) |

人物の肖像はクライアントの物 (シン・アサラ・ドリヤニ・タヴァカイ・マコル・水の巫女カラディ)。オリアナの肖像はクライアントに無いので、アクト 6 では砕けしオリアナのボスの絵を人の札にも使う。幼いルメリウスは絵が無いので、アクト 5 のルメリウスのボスの絵 (video-act5/bosses/act5_Lumerius.jpg) で代える。

場所の絵はクライアントの読み込み画面 (scenes/ を 16:9 に切った物): cocoon・crumblingcity・monolith・gatesbeast・ziggarautencampment・baronandbeast・worldpanelmapact6 と、アクト 2〜4 の marakethloadingscreen・atziriloadingscreen・act3sacrifice・karuiloadingscreen。
