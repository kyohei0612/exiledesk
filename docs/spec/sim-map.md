<!-- node scripts/sim-rule-map.mjs --write で作る。手で書き換えない。正は紙 (sim-rules-*.md) とコードのコメントの印 -->
# 地図 — シミュの紙の行 ⇄ コード (開発用の道具)

紙 (sim-rules-*.md) の例外の表の行と、コードのコメントの印 (行の名前・古い番号) を台本で結んだ物。紙ごとの一覧は `sim-map/<紙>.md`、紙に無い印は `sim-map/code-only.md`。
見張り (scripts/sim-rule-map.mjs --check) が R-10 (コメントに古い番号・紙に無い行の名前を新しく書いた) と R-11 (紙に足した行にコードの印が無い) で止める。言葉だけの決まりは「コード」の列を 口 に。

## 数え

- 紙の行 703 (うち「コード」○ 703)。直の印のある行 179・古い印の候補だけの行 435・**紙だけ (○ なのに印が無い) 89**
- **コードだけ**: 紙に無い行の名前 0 か所・どの紙の「元」にも無い古い番号 67 種類 187 か所
- 古い番号の印 2271 か所 288 種類 (どの行か決まらない 157 種類 1982 か所)

## 紙だけの行 (「コード」○ でコードに印が無い)

box F9・box G7・box H1・end A4・end B9・end D9・end D11・end D13・end E7・hand-table A0・hand-table A1・hand-table A2・hand-table A3・hand-table A4・hand-table A5・hand-table A6・hand-table A7・hand-table A8・hand-table A9・hand-table A10・hand-table A11・hand-table A12・hand-table A13・hand-table A14・hand-table A15・hand-table A18・hand-table A19・hand-table A20・hand-table A21・hand-table A22・hand-table A23・hand-table A24・hand-table A25・hand-table A28・hand A5・hand A6・hand B9・hand C10・hand C11・hand F8・hand H12・layout A3・layout E8・layout H3・layout I21・layout J1・layout J2・recipe A8・recipe B1・recipe B5・recipe D8・recipe F1・recipe F2・recipe F3・recipe F4・run D9・run D17・run F2・start A0・start A1・start A4・start A7・start B8・start F3・start F9・start H2・start H8・view A1・view A2・view A4・view A5・view A11・view A12・view B7・view C0・view C1・view C2・view C3・view C4・view C10・view C11・view C17・view C18・view E1・view E2・view F0・view F1・view G2・view G4
