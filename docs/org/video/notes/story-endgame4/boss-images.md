# リーグの動画 (story_endgame4) の絵 — 取れた物 (12-23)

## ボス (DaOpa の PoE2 データベースのボスの頁の hero の絵。暗い地 #0e0a08 に敷いて jpg に直した物。git の外の `data-cache/npc-portraits/video-endgame/bosses/`)
頁の URL は ../story-endgame/league-read.md の 5 節 (リサーチの係が DaOpa の一覧で照らした物)。

| ボス | 絵 | 大きさ | 形 | 頁 |
|---|---|---|---|---|
| 一つの我ら、ゼシュト (ブリーチ) | eg_Xesht.jpg | 688x569 | 横長 | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/xesht-we-that-are-one/ |
| 鴉の欺く者 (デリリウム) | eg_RavenTrickster.jpg | 414x900 | 縦長 | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/the-raven-trickster/ |
| 霧の王 (リチュアル) | eg_KingInTheMists.jpg | 624x900 | 縦長 | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/the-king-in-the-mists/ |
| ボダック (リチュアル) | eg_Bodach.jpg | 709x527 | 横長 | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/the-bodach/ |
| 破滅の元凶、オルロス (エクスペディション) | eg_Olroth.jpg | 633x900 | 縦長 | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/olroth-origin-of-the-fall/ |
| 異形 (エクスペディション) | eg_Aberration.jpg | 713x588 | 横長 | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/the-aberration/ |
| サイラスの君主、セヴィラ (Conquerors) | eg_Sevira.jpg | 724x321 | とても横長 (翼) | https://gamingwithdaopa.ellatha.com/poe2/wiki/bosses/sevira-sovereign-of-silas/ |

- 横長の絵は `face(..., fit="center/contain")` で札に全部入れる (本筋の神性のアービターで、細い札だと翼の先が切れた。オーナー 12-23「ボスの画像見切れてる」)。札も横長にする (セヴィラは w 600・h 280 くらい)。
- 絵の無いボス (アッツィリ・シポカド・ヴルーン) は影絵の札 (who_box)。

## 拠点 (クライアントの読み込み画面を 16:9 に切った物、`video-endgame/`)
breachhub.jpg (守護者の修道院)・deliriumhub.jpg (枯れ柳)・ritualhub.jpg (カイル・タルス)・fallenstar.jpg (キングスマーチの廃墟)・castleloadingscreen.jpg (城)・ziggarautencampment.jpg (ジッグラトの避難所)。`scene("breachhub")` のように使う。
