# アクト 4 のボスの絵 — 取れた物と、外に無かった物 (12-18)

オーナー 12-18「取れなかったボスの絵も撮ってきて」(ブラック経由)。外の API (Y-52) は使わず、poe2wiki の絵の直の URL (MediaWiki の md5 の道) と poe2db の頁を見た。
絵は git の外の `data-cache/npc-portraits/video-act4/bosses/` (出どころは同じ所の `wiki-bosses-act4.json`)。

## 使っている絵
| ボス | 絵 | 出どころ |
|---|---|---|
| キンの暴君、クルトォグ | act4_Krutog.jpg | poe2wiki `Krutog,_Lord_of_Kin.jpg` |
| 空のスカージ | act4_Scourge.jpg | poe2wiki `Scourge_of_the_Skies` |
| 囚人 | act4_Prisoner.jpg | poe2wiki `The_Prisoner.jpg` |
| 救世主の片腕、トーヴィアン | act4_Torvian.jpg | poe2wiki `Torvian,_Hand_of_the_Saviour` |
| 族長、タヴァカイ | act4_TavakaiConsumed.jpg | poe2wiki `Tavakai,_the_Consumed` |
| 白猿のヤマ | png/poe2_act_4_yama.png | クライアントの肖像 |
| 盲目の獣 | bosses/The_Blind_Beast.jpg | poe2wiki (前のアクトの時に取った物) |
| ホホジロザメ | act4_GreatWhite.jpg | poe2wiki `Great_White_One.jpg` |
| ユートピアの第一の使者、ベネディクタス | act4_Benedictus_fx.png (300x169、ゲームの画面) | fextralife の PoE2 wiki https://pathofexile2.wiki.fextralife.com/Benedictus_First_Herald_of_Utopia (12-18 に取った) |
| 恐怖の顕現、オムニフォビア | act4_Omniphobia_fx.png (300x169、ゲームの画面) | fextralife の PoE2 wiki https://pathofexile2.wiki.fextralife.com/Omniphobia_Fear_Manifest (12-18 に取った) |

## 外に無かった物 (= オーナー待ち。ゲームの画面はオーナーしか撮れない)
| ボス / 人 | 今の絵 | 探した所 |
|---|---|---|
| (済み) ベネディクタス | 12-18 に fextralife の絵へ差し替え | poe2wiki `Benedictus,_First_Herald_of_Utopia` .png/.jpg・`Benedictus` = 無し。poe2db の頁 (https://poe2db.tw/us/Benedictus%2C_First_Herald_of_Utopia) は種類のアイコンだけ |
| (済み) オムニフォビア | 12-18 に fextralife の絵へ差し替え | poe2wiki `Omniphobia,_Fear_Manifest`・`Omniphobia` = 無し。poe2db の頁 (https://poe2db.tw/us/Omniphobia%2C_Fear_Manifest) は種類のアイコンだけ |
| 伯爵夫人オリアナ (人) | 「？」の札 | poe2wiki `Countess_Oriana`・`Oriana` = 無し。fextralife の `Oriana`・`Countess_Oriana`・NPCs の頁にも無し (12-18)。クライアントの肖像にも無い (アクト 1 から「？」の札) |
| 死の歌、ディアモラ | 「？」の札 | poe2wiki に絵はある (act4_Diamora.jpg) が胸を出した姿なので使わない (今の決まりどおり) |

オーナーがゲームで撮った絵を `data-cache/npc-portraits/video-act4/bosses/` に置けば、slides_3.py・slides_6.py の絵の名前を替えて撮り直せる。

## 12-18 の 2 回目の探し (オーナー「ダウンロードしてきてウィキにないの」)
- poe2wiki の頁は、chrome-devtools の Chrome でも Anubis が「アクセス拒否」(エラーコード) で止めた。確かめを抜ける細工はしない。
- fextralife の PoE2 wiki の Bosses の頁 (https://pathofexile2.wiki.fextralife.com/Bosses) から、ベネディクタスとオムニフォビアの頁の絵を取った。どちらもゲームの画面の切り抜きで小さい (300x169)。
- オリアナは外に絵が無く、「？」の札のまま (オーナーがゲームで撮れば差し替える)。
