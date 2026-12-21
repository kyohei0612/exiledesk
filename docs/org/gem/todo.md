# ジェム部長 のやる事

決まりの正は docs/spec/app.md の D 節 (A-30〜A-45)。部を作った時の案は notes/2026-12-21-gem-dept-setup.md。

## やる事
- U-49g が shared-ui.md に入ったら、app.md の D 節の持ち主の行の「Web の見た目はデザイン部長 (案は …)」を U-49g の番号に替える。
- 素材の id (materials.ts の MATERIAL_API、uncut-skill-gem-15〜20 など) が poe.ninja の id と同じか。取引所の写しとは一致、poe.ninja の写しが手元に無い。アプリで素材が「相場なし」ならここ。
- app.md ① の「views/gem-corrupt/*.ts は共通」が owners.txt (gem-corrupt/** = ジェム) と食い違い。紙を owners に合わせる (ブラックに判断を返した)。
- 下調べの残り (アプリ部長から): 6 原石から作れない 601 中 310 (ジンへ、Web は現物の値段の手入力が多く出る)・7 持てないスキルが混ざる (ジンへ)・8 取引所の検索の鍵が 1.0 でも同じか・9 コラプトの確率の既定 (A-32 ⑦)・31 スピリットの表示 (GLOSSARY)。27 trade-lock の TradeUser の残り・28 pob-check・29 使われない build*Query・30 pickCurrent の HC は持ち主がアプリ / 共通。
- `views/gem-watch/ja-gem-name.ts` が名前を自前で組んでいないか (G-05)。組んでいたらジンの関数に寄せる。

## OK 待ち
- (無し)

## 閉じた物
- 段 2: アプリ部長の引き継ぎ (共有メモ app-head-handover.md、足し 14・16 は済み) を受けた。案 F = 売値の口を引数に (use-gem-sale-manual.ts)・ペアのレートが無い時は相場ストア (gem-sources.ts・use-gem-exchange.ts)・D 節の持ち主の行と A-31・A-33〜A-35 の「Web は …」(P1) (13bc8cfa1)。Web の呼び方は共有メモ gem-head-f-api.md。
- 段 1: 紙は案 1 (app.md の D 節のまま)・owners.txt の「ジェム」の行・G-41 の題の読み・G-35 の範囲・手伝いの型 gem.md・組織図と CLAUDE.md (ブラック 1d209b40e、オーナー 12-21「進めて」)。
