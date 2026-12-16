# 監査部長のやる事

## やる事
- 第 2 回の監査 (月 1 回、2027-01 の頭か大きな版の前。AU-01)。起点は notes/audit-2026-12-10.json の HEAD。
- フックの差分の当て待ち (ブラック): 持ち場の見張り (G-41) の題の頭「監査」・手伝いの型 `.claude/agents/audit.md`・地図の一覧 (commit-more の MAP_PAPERS) に audit (AU)。差分は共有ノートの audit-lead-hooks.patch・audit-agent.md。
- 次の監査で見る (AU-10・AU-12): node_modules の無い worktree から commit すると、commit-msg の見張りの写しに node_modules が繋がらず、地図の台本が typescript を読めず「回らなかった」で止まる (12-10 に当て直しで見つけた。止める向きなので安全側、ブラック 12-10「次の監査の項目で見る形でよい」)。本当に起きているか (AU-15 の記録) と、繋ぐ直し (precommit-guard の node_modules の探し先に main の作業場) が要るかを見る。
- 荒れの数え (前の org-lint) を AU の項目に作り直すかをブラックに聞く (消えた台本、1e0c17ef7)。
- 出しの中の vitest の直し (木の 2 本を vitest と同時に回さない、共有ノート audit-b13-slow-report.md の 5) はブラックの振り待ち。

- 12-16 audit-left で済んだ物: △ 219 の読み直し (221 行 = ○ 10・△ 210・× 0・— 1、表は共有ノート local_9865418d…/audit-left-tri-1.md・tri-2.md。直しの案は各部へブラックが振る)・止めすぎ 2 (F-9-9 は件が古い、R3-2-21 は keep.cjs が空白で切る = 同じ根の穴 AU-21 と一緒に ead5caba5)・B-21 の場に依る赤 6 (d3309db3b)・G-68 の先回り (3f909c144)。新しい × 6 は各部へ渡し済み (ブラック 272)。
- 監査の持ち物の直し (G-48 の印が要る): 地図の台本 `scripts/sim-rule-map.mjs:2` の頭の注の見本の字 `box B4` が box B4 の直の印に数えられている (`docs/spec/sim-map/box.md:19`)。見本を印と読まない形にして地図を作り直す。
- 写しで見張りを試す時の注意: 写しを Temp の下に置くと、見張りが置き場を一時の物と読み、テスト集の dry 全件が直す前から赤 485 になる (12-16)。見張りの直しの全件の確かめは本線に当ててから回す。

## OK 待ち
- 無し
