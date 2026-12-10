# 12-10 地図の機械管理 (監査 B10・B14〜B16、ブラック 268・オーナー 12-10「ぶちょうにわたしていいよたてて」)

commit a6e5a3aa3 (push しない・出さない)。

## 済み
- B10: `scripts/sim-rule-map.mjs` の印の式が「sim-rules-hand A9e」の長い形を弾いていた → 数える。直の印のある行 364 → 386。
- B14: 地図は台本が作る物。`rule-map.mjs` と `sim-rule-map.mjs` に地図の字だけ作る関数 (mapText・mapTexts) を分け、`--check --fresh` は作り直すと変わる地図の紙を止める (--fresh 無しは知らせだけ。作業場には他のセッションの書きかけが混じるため)。8 枚の rule-map とシミュの地図 11 枚を HEAD の写しの上で作り直した (書きかけを混ぜない)。
- B16: 控えに noWatch / noWatchRows (口・テストや見張りの台本 = `WATCH` に行の名前の無い行)。増えたら止め・減れば書き直す。今の数: daily 154・shared-ui 122・emu 64・system 91・release 19・engine 96・post 50・tutorial 21・シミュ 713。
- B15: `scripts/rule-paper-touch.mjs` (印のある関数の中の行を変えた commit に、その行の紙が無ければ止める。commit の文に「決まりは変えない」で通す)。試し: 作業場の `src/web/track.ts` (Y-105) で止まり、文ありで通るのを確かめた。
- README G-46 に ⑥。

## 残り (つなぎ待ち・ほか)
- **pre-commit へのつなぎはまだ**: フックの係 (fix-hooks) の B2 (index で回す) が入ってから、`precommit-guard.mjs` で rule-map / sim-rule-map に `--fresh` を付け、`.githooks/commit-msg` から `rule-paper-touch.mjs --msg "$1"` を回す (commit の文は pre-commit では読めない)。`commit-more.cjs` の ruleGuards (作業場で回す方) は --fresh 無しのまま。
- README の G 行を地図に入れる (B10 の後半): `rule-map --paper README --prefix G` は紙だけ 16・コードだけ 15 (シミュの「hand-table G-01」などの G が混ざる)。シミュの G の印を弾く手が要るので今回は入れていない。
- `WATCH` (見張りのファイルの形) は `sim-rule-map.mjs` に 1 つ。見張りの台本の名前の型が増えたらそこを足す。
