# 2026-12-10 tests/jewel-video-flow を 1.0 の置き場で回した (fix-emu、ブラック 268 の頼み)

- 頼み: 1.0 でジュエルの毒・クリ率が置き場から消えた (f63666882・6eef4529e) ので、このテストも落ちる筈と言われた。
- 回した: `pnpm -s exec vitest run tests/jewel-video-flow.test.ts` → 2 本とも通る (1.42 秒)。直しは要らなかった。
- 落ちない訳: 今のテスト本体は「1.0 (E-73): 古代の軽蔑の MOD だけフラクチャー扱い」の 2 本だけ。錬金 + 高貴でプレ 2 個のサファイア / 時を失ったサファイアを作り、軽蔑を打つだけで、クリ率・毒の MOD を使わない。
- 残っている物: 動画の流れを回す `jpFlow` (JewelAttackCriticalChance・JewelAttackCriticalDamage を使う) と `enFlow` (JewelCriticalChance・JewelCriticalDamage を使う) は 12-09 に流れのテストを消した後、どこからも呼ばれない関数として残っている。1.0 ではこの MOD が置き場に無いので、呼べば土台が作れず回り続ける。今は害が無いので触っていない (消すかはエミュ部長の次の片付けで)。
- 確かめた物: テストを回しただけ (見張り・外の正解・画面は無し)。
- 追記 (同日、ブラックの頼み・G-55): 呼び元が定義の 2 行だけなのを grep で確かめ、`jpFlow`・`enFlow` と、それだけが使っていた `runner`・`Run`・`revealOffers`・`overLimit` の import を消した (166 → 42 行)。テスト 2 本通る・型 0 件。
