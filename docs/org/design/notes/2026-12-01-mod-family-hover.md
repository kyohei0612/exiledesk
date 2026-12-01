# MOD 名のホバーに系統の正式名 (U-12o、2026-12-01)

オーナー 12-01「今MOD一覧でホバーするとMOD名が出るけど加えてファミリーの正式名も表示して欲しい」「ジンの中になければpoe2dbから取得するように大事です」「これはMOD一覧ページ全部ね」。

## 系統の出どころの洗い (MOD 一覧の行は全部 modListFor = PatchData.mods)
| データ | MOD | family の無い物 | 正式名でない物 |
|---|---|---|---|
| vendor/poe2htc/data/mods.json | 2917 (families あり 122) | 0 | 0 |
| services/htc/extra-bases.json (クライアント) | 2342 | 0 | 471 (ルーンの特殊 MOD、鍵 `Rune_<タグ>_<系統>` 56 種) |
| services/htc/jewel-bases.json | 964 | 0 | 0 |
| services/htc/poe2db-pool-fixes(-hand).json | 186 + 35 | 0 | 0 |
| services/mods/corruption-mods.json | (MOD 一覧には出ない。family は配列で持っている) | - | - |

ルーンの特殊 MOD の鍵は build-htc-bases-from-client.mjs が普通の MOD と塞ぎ合わないように作った物。poe2db の部位のページ (ModsView の ModFamilyList) を、タグ (spawn_no)・文・段の名前・MOD レベル・プレ / サフィで引き当てて正式名を取った: 56 / 56 取れた (取れない 0)。全部、鍵の後ろの部分と同じ名前 (例 `Rune_soul_MaximumLifeIncreasePercent` → MaximumLifeIncreasePercent)。

## 置き場 (ジン部長へ)
- 足しの表: `src/components/for-share/mod-list/family-names.json` (台本 `scripts/build-family-names.mjs`、`node scripts/build-family-names.mjs [ページの控え]`)。
- 本当はデータの持ち場 (services/htc) に置き、入口 (data-catalog) に載せる物。手伝いの持ち場では見張り (G-41) が services/htc と docs/org/emulator を止めたので、今はデザインの置き場。ジン部長が services/htc へ移す・目録に載せる時は、family-names.ts の import 1 行を付け替えるだけ。
- 系統の鍵・塞ぐ決まり (E-11) は変えていない。画面は `for-share/mod-list/family-names.ts` の rowFamilyNames (familiesOf + 足しの表) を ModTable の行と畳む行の title で使う。

## 吹き出しにした (12-01 の続き)
- 最初はブラウザの title (ec75ef121)。オーナー「案あるならスナップもらいたい」で自前の吹き出しの案をスイッチ modNameTip の下に作り (4bddf5d61)、オーナー「ファミリーの出し方神」でスイッチを外していつも出す形にした。
