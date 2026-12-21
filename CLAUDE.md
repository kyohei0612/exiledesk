# ExileDesk — 作業ごとに読む物 (地図)

PoE2 のクラフトのエミュレーター (Web が本番、アプリはオーナーの自分用で直して配る = G-07)。毎回読み込まれるので地図だけ・60 行まで。
紙の役目分けは G-28 (ここは地図だけ)。
メモ = `~/.claude/projects/C--Users-kyohei-ExileDesk/memory/` の <名前>.md (古い物は隣の `../memory-archive-1029/`、一覧はその INDEX.md)。

## いつも
- フックは repo の `.claude/hooks/` (登録は `.claude/settings.json`)。セッションの最初に「【フック】ExileDesk の見張りが入っている」が出なければ、その PC はフックが入っていない (ブラックへ)。フックと登録の書き換えは印が要る (G-48)。
- カレンシー・お告げの名前と動きは頭で書かず、ジンのデータ `src/i18n/currency-hover-ja.json` を読むだけで照らしてから書く (ブラック・部長・係みな。オーナー 12-01)。
- 1 ファイル 500 行まで (G-26d)。全体の地図は docs/ARCHITECTURE.md、計画は docs/roadmap-2026-10.md。
- AI の組織 (ブラック・部長・係) = docs/org/。部長・係は自分の部の docs/org/<部>/README.md を先に読む (記録は notes/、やる事は todo.md)。

## 決まりの正 = 設計図 `docs/spec/`
紙と番号の一覧は README ②、経緯は `docs/spec/history/`。新しい事の流れは G-20。メモ・docs/org は経緯、食い違ったら設計図が正。

## 作業 → 先に読む物
| 作業 | 読む物 |
|---|---|
| データ・エンジン: カレンシー・お告げの動き (spec/・parts.ts・入口 engine.ts) | engine.md (E-xx)、docs/org/emulator/README.md (ジン部長)、docs/decisions/004-currency-as-description.md、docs/reviews/2026-10-17-rule-checklist.md、メモ craft-pointers |
| MOD の置き場・重み・段・部位・ベースの有無 | E-01〜19、メモ craft-pointers・craft-weight-sources |
| 確率の表・次の手で狙う | E-80〜88・M-30〜34、メモ craft-pointers・screen-pointers |
| スパムシミュレーター・音・X シェア | M-60〜65・音は M-22、メモ screen-pointers |
| エミュの画面 (UI、views/craft-stage) | emu.md (M-xx)、docs/org/emu/README.md、docs/decisions/001-craft-stage.md、メモ screen-pointers |
| チュートリアル・コース | tutorial.md (T-xx) |
| デイリー (クラフトチャレンジ) | daily.md (D-xx)、docs/org/daily/README.md、docs/craft-challenge.md、メモ screen-pointers |
| シミュレーター (ツリー) | sim-dict.md (言葉)・sim-rules-*.md (話ごと、行の名前は `hand A1` の形)、docs/org/simulator/README.md |
| 両方の画面で一緒の部品 (for-share)・画面の挙動 (web/・composables・utils)・見た目 | shared-ui.md (U-xx)、docs/org/design/README.md、メモ screen-pointers |
| 出す前の確かめ (作った部長とオーナー、猿は回さない) | R-09・R-18 |
| 英語の画面・用語 | U-60〜62・Y-80〜83、src/i18n/GLOSSARY.md、メモ screen-pointers |
| リリース・更新内容・要望の返事 | release.md (R-xx)、docs/pending-release.md、メモ feedback-replies |
| サーバー (server/live・server/web)・分析の記録 | system.md (Y-xx)、server/live/README.md、メモ analytics-logs |
| 広告・ドメイン・SEO のページ | Y-10〜27・Y-31・Y-82〜84、メモ web-ads-domain-plan、scripts/build-seo-pages.mjs |
| テストを足す・直す | G-01・G-22・R-19・G-26d |
| YouTube の字幕・外の調べもの | docs/org/research/、メモ youtube-subtitles |
| 人が書く記事 (スイッチ blogPost) | post.md (P-xx)、docs/org/blog/README.md |
| 管理画面 (admin/、この PC だけ) | system.md K 節 (Y-110〜)、docs/org/analytics/README.md |
| 監査・見張りの機械管理 | audit.md (AU-xx)、docs/org/audit/README.md |
| デスクトップアプリ (Tauri の 4 画面・src-tauri)・アプリのリリース | app.md (A-xx)、R-40〜R-44、docs/org/app/README.md |
| ヴァールの天秤 (ジェムコラプトの賭け・自動ジェム監視、アプリと Web の計算) | app.md D 節 (A-30〜A-45)、docs/org/gem/README.md |

## 動かし方
- 開発: `pnpm dev:web` (port 1440) はサーバー係が Bash の裏で立てる (アプリ内ブラウザは切ってある、G-54 ⑦ (e))。Web 版は http://localhost:1440/web.html (`/` はアプリの入口)。
- 型: `pnpm -s exec vue-tsc --noEmit -p tsconfig.json`。テストはオーナーが言った時だけ (G-26d)。
- 環境は Y-70、出す前の確かめは R-18、オーナーの確かめは R-13。
- 版上げと出し方は R-06・R-08。本番の出しは印が無ければフックが止める (G-38)。
- 手元の本番の作り: `pnpm preview:prod -- --dev` → http://dev.exiledesk.localhost:1461/、`pnpm preview:prod` → http://exiledesk.localhost:1460/。使い方は R-09。
- Bash では `\` が 1 段消える。正規表現や `\` の入る物は Write / Edit で書く。
- scratchpad の台本は絶対パスで呼び、書き換えは Edit / Write で。
- sleep で待つ Bash の繰り返しをしない (cmd の窓がちらつく)。待つ物は run_in_background で 1 回立てて知らせを待つか、台本の中で待つ。
