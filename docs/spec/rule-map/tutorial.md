<!-- node scripts/rule-map.mjs --paper tutorial --prefix T --write で作る。手で書き換えない。正は紙 (tutorial.md) とコードのコメントの印 -->
# 地図 — tutorial.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`T-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 25 (印 21・口 4・表 0)。印のある行 21・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| T-01 | 印 | src/state/tutorial/course-host.ts:courseHidesEmulator |
| T-02 | 印 | src/views/tutorial/StageTopicGuide.vue:order |
| T-03 | 口 | — |
| T-04 | 口 | — |
| T-05 | 印 | src/state/tutorial/craft-lesson.ts:prepareStep・src/state/tutorial/prep-step.ts:(頭)・src/state/tutorial/prep-step.ts:revealSeed・tests/tutorial/topic-courses.test.ts:keep |
| T-06 | 印 | src/services/tutorial/topic-courses-adv.ts:ADV_COURSES・src/services/tutorial/topic-courses.ts:ALWAYS |
| T-07 | 印 | scripts/tut-rule-table.mjs:(頭)・src/services/tutorial/course-release.ts:RELEASED |
| T-08 | 印 | scripts/check-ja-terms.mjs:PENDING・src/services/tutorial/tut-omens.ts:omenJa・src/services/tutorial/tut-omens.ts:omenEn・src/state/tutorial/craft-topic.ts:(頭) |
| T-09 | 印 | src/views/simulator/tutorial/tut-route.ts:TUT_GOALS |
| T-10 | 印 | src/views/simulator/tutorial/tut-rule-table.ts:DONE_RULES・src/views/simulator/tutorial/use-sim-tutorial.ts:(頭)・src/views/simulator/tutorial/use-sim-tutorial.ts:DONE |
| T-11 | 印 | src/views/simulator/tutorial/tut-data.ts:TUT_EDITABLE |
| T-12 | 印 | src/views/simulator/tutorial/use-sim-tutorial.ts:(頭) |
| T-13 | 印 | scripts/tut-rule-table.mjs:(頭)・scripts/tut-rule-table.mjs:lostMarks・src/views/simulator/tree/TreeAttachPick.vue:<template>・src/views/simulator/tree/use-tree-surface.ts:sf・src/views/simulator/tutorial/tut-dom.ts:handOpen |
| T-20 | 印 | src/views/simulator/tutorial/tut-rule-table.ts:TutRow |
| T-21 | 印 | scripts/tut-rule-table.mjs:(頭)・scripts/tut-rule-table.mjs:countWord・scripts/tut-rule-table.mjs:blockIn・src/views/simulator/tutorial/tut-data.ts:(頭)・src/views/simulator/tutorial/tut-data.ts:TutStepDef ほか 6 |
| T-21d | 印 | src/views/simulator/tutorial/tut-route.ts:DRAFT_WHY・src/views/simulator/tutorial/tut-rule-table.ts:TutRow |
| T-22 | 印 | src/views/simulator/tutorial/use-sim-tutorial.ts:pcNow |
| T-23 | 印 | src/views/simulator/tutorial/SimTutorialEntry.vue:<template> |
| T-24 | 口 | — |
| T-25 | 口 | — |
| T-30 | 印 | src/views/simulator/tutorial/SimTutorialGuide.vue:CHOSEN・src/views/simulator/tutorial/SimTutorialGuide.vue:GOAL・src/views/simulator/tutorial/SimTutorialGuide.vue:holes・src/views/simulator/tutorial/SimTutorialGuide.vue:<style>・src/views/simulator/tutorial/SimTutorialGuide.vue:<template> ほか 2 |
| T-35 | 印 | src/views/simulator/tutorial/SimTutorialGuide.vue:place・src/views/simulator/tutorial/SimTutorialGuide.vue:<template> |
| T-35b | 印 | src/views/simulator/tutorial/SimTutorialGuide.vue:startFrames |
| T-36 | 印 | src/state/tutorial/craft-lesson.ts:CATALYSING |
| T-40 | 印 | src/views/craft-stage/StageHomeBar.vue:toGuide・src/web/release-flags.ts:RELEASED |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 20

T-01・T-02・T-03・T-04・T-06・T-09・T-10・T-11・T-12・T-20・T-21d・T-22・T-23・T-24・T-25・T-30・T-35・T-35b・T-36・T-40

## コードだけ (紙に無い行の名前)

- 無し
