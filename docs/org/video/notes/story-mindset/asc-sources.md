# サムネ用のアセンダンシーの絵の出どころ (12-10、動画編集長)

決まり 11 の例外 (サムネだけ公式の絵 OK) の範囲。オーナー 12-10「アサシン、インフィルトレーター、ナイト、武具マスターの背景抜いた奴がほしい」。

## 見つけた物
- 今までのアセンダンシー (20 枚): poe2db の `https://cdn.poe2db.tw/image/Art/2DArt/BaseClassIllustrations/<名前>Ascendancy.webp` (1500x1500)。
  - 丸い絵で、外は透けている。丸の中には背景が描き込まれている。
  - 名前の例: Infernalist・Titan・SmithOfKitava・Primalist (= Ritualist)・Stormcaller (= Stormweaver)・DiscipleoftheDjinn (= Disciple of Varashta)・Gemling。
- 職の絵: `.../BaseClassIllustrations/DuelistBaseIllustration.webp`・`ShadowBaseIllustration.webp` (1500x1500)。これも丸い絵で、中に背景がある。
- 1.0 の 4 つ (アサシン・インフィルトレーター・ナイト・武具マスター = Master-at-Arms): 12-08 の公式の告知の写しが vaal.tools にある (3840x2160)。
  - `https://vaal.tools/images/release-1-0/dec8-ascendancies/reveals/{assassin,infiltrator,knight}-{1,2}.webp`
  - `https://vaal.tools/images/release-1-0/master-at-arms/reveals/master-{1..4}.webp`
  - 真ん中の丸にアセンダンシーの絵があるが、木の線・点・説明の枠が上に重なっていて、絵だけの版は無い。
- poe2db・cdn には、4 つの絵 (`AssassinAscendancy.webp` など) はまだ無い (12-10)。1.0 (12-11) のゲームのデータが出れば、上の形で載る見込み。
- 公式サイト (pathofexile2.com) の portraits は、今までの職とアセンダンシーだけ。pathofexile.com は curl を断る (403)。

## 使った物 (ブラックが見つけた扉絵、線の重なり無し)
- 出どころ = Fextralife の wiki (`https://pathofexile2.wiki.fextralife.com/file/pathofexile2/<c/c5|1/1f|3/35|7/73>/<名前>-ascendancy-poe2-wiki-guide.jpg`)。
- 置き場は `video/output/story_mindset-thumb-asc/src/art-{Assassin,Infiltrator,Knight,Master-at-Arms}.jpg`。
- 大きさ: Assassin 1280x720、Infiltrator 864x680、Knight と Master-at-Arms 1084x610。
- 切り抜き = rembg。scratchpad の 64 bit の Python 3.12 の venv に入れた (32 bit の 3.11 では onnxruntime 1.23 が入らない)。
- 出る物は `video/output/story_mindset-thumb-asc/<英名>.png`。
  - 1 回目の版 = 4 つとも birefnet-general (`cut_asc_try.py` → `cut_asc_first.py`)。オーナーの決めたサムネ (12-10「これでいこう」) はこの版を使った。
- 直した版は `story_mindset-thumb-asc/fix/` にある (`cut_asc.py`)。オーナーが差し替えるかは任せる。
  - アサシン = bria-rmbg に替えて、煙のマントの裾を残した。
  - ナイト = 掲げた剣の刃が、どの型 (isnet・birefnet-general / massive・bria) でも抜けた。そこで、元の絵の刃の所 (多角形 `KNIGHT_BLADE`) を足した。
- 回し方: scratchpad に 64 bit の Python 3.12 の venv を作り、`pip install --only-binary=:all: "rembg[cpu]"` で入れる。台本の中のパスは、作った時の物のまま。
