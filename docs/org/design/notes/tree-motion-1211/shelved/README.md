# 木の動きと案 3 の見た目 (スイッチ treeFx) の保管 — 12-11 夜に封印

オーナー 12-11 夜「ツリーのデザイン関連はもどしちゃっていいよ開発でも触れないように封印しといてくれ…スイッチ切る奴邪魔だから別ファイルに保管しといて」。
コードからスイッチ treeFx ごと消し、差はここに `git show` の patch で残す。経緯・動画・モックとの違いは `../plan-mix.md` の 9・10。
0.1.903 で出した treeRoom・treeLookB とそれより前の木の見た目は残っている (消したのは treeFx の分だけ)。

## 中身 (commit の順)
| 順 | patch | 持ち主 | 中身 |
|---|---|---|---|
| 1 | design-83a2fc18c.patch | デザイン | 部品: `src/web/tree-fx.ts` (育つ・道をたどる・流れ・水・札の脈・強/弱/切)・`styles/tree-fx.css`・`styles/tree-a3.css` (`.a3-*`)・`ui/FxLevelSwitch.vue`・StageItemCard の `:flat`・card-motion の setNewBoxHook・look-mark・tree-forge-b の末尾・release-flags-list の treeFx の行・shared-ui.md |
| 2 | sim-4e29fa2a1.patch | シミュ | 木の中から呼ぶ: TreeBox・TreeCanvas・TreeHandChip ほか、`TreeA3Side.vue`・`tree-a3.ts`・`use-tree-fx.ts`・見張り `scripts/tree-fx-guard.mjs`・sim-rules-view G7〜G9・run C13・C14 |
| 3 | design-0c7decd38.patch | デザイン | ↩ の弧を普段は薄く・辿った分だけ濃く、↩ の写しの札を平らな赤い点線に、人の行き先の行揃え (tree-a3.css・tree-fx.ts) |
| 4 | sim-e5b988723.patch | シミュ | 人の行き先を寄せ引きの道具の下へ (SimTreePage) |

## 当て直し方 (拾う時)
patch には notes (`docs/org/design/notes/…`) の差も入っている。notes は消していないので外して当てる。上の順で:

```
git apply --3way --exclude="docs/org/*" docs/org/design/notes/tree-motion-1211/shelved/design-83a2fc18c.patch
git apply --3way --exclude="docs/org/*" docs/org/design/notes/tree-motion-1211/shelved/sim-4e29fa2a1.patch
git apply --3way --exclude="docs/org/*" docs/org/design/notes/tree-motion-1211/shelved/design-0c7decd38.patch
git apply --3way --exclude="docs/org/*" docs/org/design/notes/tree-motion-1211/shelved/sim-e5b988723.patch
```

- 先に `--check` で試す。12-11 より後に木や release-flags-list が変わっていれば `--3way` で食い違いが出るので手で合わせる (release-flags-list は client100 の行が後から隣に入った)。
- 当てた後: 型・見張り `node scripts/tree-fx-guard.mjs`・U-87・tree-checks (R-06b・c・d)。スイッチは開発版だけ (RELEASED に入れない) のまま始める。
