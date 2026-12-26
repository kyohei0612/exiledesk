<!-- node scripts/rule-map.mjs --paper audit --prefix AU --write で作る。手で書き換えない。正は紙 (audit.md) とコードのコメントの印 -->
# 地図 — audit.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`AU-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 13 (印 12・口 1・表 0)。印のある行 12・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| AU-01 | 口 | — |
| AU-02 | 印 | scripts/audit-run.mjs:(頭) |
| AU-03 | 印 | scripts/audit-run.mjs:humanRows |
| AU-04 | 印 | scripts/audit-run.mjs:(頭) |
| AU-10 | 印 | scripts/audit-run.mjs:(頭)・scripts/audit-run.mjs:DAY・scripts/audit-run.mjs:au10・scripts/push-guard.mjs:(頭)・scripts/replay-commit.cjs:fs |
| AU-11 | 印 | scripts/audit-run.mjs:(頭)・scripts/audit-run.mjs:readJson・scripts/check-all.mjs:(頭)・scripts/check-all.mjs:POE2DB_TRIGGERS・scripts/check-all.mjs:today ほか 5 |
| AU-12 | 印 | scripts/audit-run.mjs:au12 |
| AU-13 | 印 | scripts/audit-run.mjs:(頭)・scripts/audit-run.mjs:au13 |
| AU-14 | 印 | scripts/audit-log-scan.mjs:(頭)・scripts/audit-log-scan.mjs:detours・scripts/audit-run.mjs:ITEMS |
| AU-15 | 印 | scripts/audit-log-scan.mjs:(頭)・scripts/audit-log-scan.mjs:detours・scripts/audit-run.mjs:(頭)・scripts/audit-run.mjs:ITEMS |
| AU-20 | 印 | scripts/audit-run.mjs:(頭)・scripts/audit-run.mjs:humanRows |
| AU-21 | 印 | scripts/audit-run.mjs:humanRows・scripts/commit-index.cjs:HOOK_NAME |
| AU-22 | 印 | scripts/audit-run.mjs:humanRows |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 1

AU-01

## コードだけ (紙に無い行の名前)

- 無し
