# エミュの面の枠と仕切り — 4 つの型 (12-12 デザイン部長、選んでもらう見本・2 版目)

今の開発版のエミュ (シンプルの見た目のまま) に、**ゲームの 1.0 のクライアントの UI の枠の絵** で枠と仕切りだけを足した見本。1440×900。
並び・大きさ・余白は今のまま (撮りの台本で面と列の位置と大きさを型ごとに測り、5 つとも同じ)。地はオーナーの「暗い青とか？」に合わせて a・b・d を暗い青 / 青灰に、c だけゲームの石の色のまま。
各型 2 枚: `*-1-stage-1440.png` = 上の段・アイテムのカード・カレンシーの棚・工程、`*-2-modlist-1440.png` = このベースに付く MOD (一般のプレフィックス | サフィックス)。`now-*` は今 (枠なし)。

- **a 城の額縁** (InventoryPanel/InventoryAreaFrame): 黒鉄に金の筋の額、上の隅にガーゴイル。仕切りは同じ額の柱 (12x5_InventoryBorderLeft)。地は暗い青。
- **b 鋼の帯** (CraftingWindow/WindowTitlebarThin): 面の上の縁に青灰の鋼の帯、細い鋼の線の枠。列の見出しはクラフトの窓の MOD の種類の帯 (ModTypeBG)。仕切りは鋼の細い柱。地は青灰。いちばん控えめ。
- **c 石の板** (Common/PopUpFrame): 面そのものが石の板 (ゲームの色のまま、やや茶)。仕切りは区切りの飾り (InGame/Separator を縦に)。
- **d 隅飾りの額** (Common/LoadingScreenBorder の隅): 青銅の細い額と四隅の渦の飾り。仕切りは区切りの飾り。地は暗い青。

選ばれた型をスイッチの下で入れる (MOD 一覧の他の区画 (冒涜専用・エッセンス など) にも同じ枠が付く)。地の色・仕切りは型をまたいで組み替えも可 (例: a の額 + b の青灰)。
作り: docs/org/design/notes/emu-frame-1212/emu-frames.css (型の CSS)・art/ (切り出した絵)・shoot.mjs (撮り直し: `node docs/org/design/notes/emu-frame-1212/shoot.mjs`)。

## 絵の出どころ (art/)
手元の 1.0 のクライアント (Steam) の Art/UIImages1.txt の sprite を切り出した物 (BC7 の DDS → Pillow で切り抜き → webp)。
castle = InGame/InventoryPanel/InventoryAreaFrame (970x450、9 分割 46 56 14 56)・bar-v = Common/12x5_InventoryBorderLeft・
steelbar = InGame/CraftingWindow/WindowTitlebarThin・modtype = InGame/CraftingWindow/ModTypeBG・stone = Common/PopUpFrame (9 分割 18 fill)・
sep / sep-v = InGame/Separator (縦は 90° 回し)・corners = Common/LoadingScreenBorderTopLeft を鏡で 4 隅に組んだ 132 四方 (9 分割 60、縁は隅の棒を伸ばす。元の縁の絵は隅とずれるので使わない)。
1 版目 (CSS だけの線と鋲・面取り・L 字の金具・溝) は余白を変えていたので捨てた (オーナー「配置は今と変わらず」「1.0 の枠の画像っぽいもの」)。
