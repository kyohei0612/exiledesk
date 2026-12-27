"""天秤の撮影を「話している所だけ」大きく見せる部品 (ブラック 12-28 ②「幅 480px に縮めても話している行が読める事」)。

撮影 (shoot_vaal.py、2 倍の画素) の 1 つの表から、要る列 (名前・数の欄など) と要る行だけを切り出し、
間を詰めて大きく並べる。座標はどれも 1 倍の画面の画素 (kit.shot_uri が 2 倍の撮影に合わせる)。
撮影の上下の帯や間の列は捨てるので、1 行の字が 2〜2.6 倍になる。

使い方:
    g = Grid(cols=[(270, 560), (1405, 1520)], rows=[(2822, 2868), (2870, 2915)], x=100, y=200, scale=2.2)
    g.html(L=0, o=...)            # 表の絵
    g.glow(c=1, color=GREEN, ...)  # 1 列目 (0 から) を光る枠で囲む。r= で行も絞れる
"""

from __future__ import annotations

from dataclasses import dataclass, field

from kit import P, shot_uri

OPEN = "vaal-full-open"  # 道の欄・「他の結果も見る」「収支をつける」を開いた全体 (本番 v1.0.58、見本の値、2 倍)
NOTE = "この値段は例 (相場は毎日動く)"


@dataclass
class Grid:
    cols: list[tuple[int, int]]
    rows: list[tuple[int, int]]
    x: int
    y: int
    scale: float
    gap: int = 28  # 列の間 (画面の px)
    vgap: int = 6  # 行の間
    name: str = OPEN
    pad: int = 10  # 枠の内側の余白
    row_cols: dict[int, list[tuple[int, int]]] = field(default_factory=dict)  # 行ごとに列を替える時 (名前の長さが違う時など)

    def _cols(self, r: int) -> list[tuple[int, int]]:
        return self.row_cols.get(r, self.cols)

    def _w(self, c: tuple[int, int]) -> int:
        return round((c[1] - c[0]) * self.scale)

    def _h(self, r: int) -> int:
        return round((self.rows[r][1] - self.rows[r][0]) * self.scale)

    def col_x(self, c: int) -> int:
        """c 列目の左 (行ごとの列の替えが無い時の位置)"""
        return self.x + self.pad + sum(self._w(k) for k in self.cols[:c]) + self.gap * c

    def row_y(self, r: int) -> int:
        return self.y + self.pad + sum(self._h(k) for k in range(r)) + self.vgap * r

    @property
    def width(self) -> int:
        return max(sum(self._w(k) for k in self._cols(r)) + self.gap * (len(self._cols(r)) - 1) for r in range(len(self.rows))) + self.pad * 2

    @property
    def height(self) -> int:
        return sum(self._h(r) for r in range(len(self.rows))) + self.vgap * (len(self.rows) - 1) + self.pad * 2

    def html(self, **kw) -> str:
        rows = []
        for r, (y1, y2) in enumerate(self.rows):
            cells = "".join(f'<img src="{shot_uri(self.name, (c[0], y1, c[1], y2))}" style="display:block;width:{self._w(c)}px;height:{self._h(r)}px">'
                            for c in self._cols(r))
            rows.append(f'<div style="display:flex;gap:{self.gap}px;background:#1a1512">{cells}</div>')
        body = f'<div style="display:flex;flex-direction:column;gap:{self.vgap}px">{"".join(rows)}</div>'
        kw = {"fx": "up", "se": "none", **kw}
        return P(f'<div style="padding:{self.pad}px;border:3px solid #8a3a30;border-radius:12px;background:#120e0b;box-shadow:0 0 30px #000">{body}</div>',
                 self.x, self.y, **kw)

    def glow(self, c: int | None = None, r: tuple[int, int] | None = None, color: str = "#ffd65a", pulse: bool = False, **kw) -> str:
        """c 列目 (None = 行の全体) の、r = (始め, 終わり) 行 (None = 全部) を光る枠で囲む"""
        r0, r1 = r if r else (0, len(self.rows) - 1)
        if c is None:
            x1, x2 = self.x + self.pad, self.x + self.width - self.pad
        else:
            x1 = self.col_x(c)
            x2 = x1 + self._w(self.cols[c])
        y1, y2 = self.row_y(r0), self.row_y(r1) + self._h(r1)
        anim = "animation:gpulse 1s ease-in-out infinite alternate;" if pulse else ""
        kw = {"fx": "pop", "d": 0.3, "se": "none", "ok": "撮影の欄を光らせる枠", **kw}
        return P(f'<style>@keyframes gpulse{{from{{opacity:.55}}to{{opacity:1}}}}</style>'
                 f'<div style="width:{x2 - x1 + 16}px;height:{y2 - y1 + 16}px;border:5px solid {color};border-radius:10px;'
                 f'box-shadow:0 0 22px {color},inset 0 0 12px {color}88;{anim}"></div>', x1 - 8, y1 - 8, **kw)


def note(x: int, y: int, **kw) -> str:
    """「この値段は例」の小さい字 (天秤の画面ごとに 1 つ、ブラック 12-27)"""
    kw = {"fx": "fade", "d": 0.3, "se": "none", **kw}
    return P(f'<div style="font-size:24px;font-weight:700;color:#d8c8a4;background:rgba(0,0,0,.72);padding:4px 14px;border-radius:8px;white-space:nowrap">{NOTE}</div>', x, y, **kw)


# --- 撮影の中の場所 (1 倍の画素、vaal-full-open) ------------------------------------------------
GEM_CARD = [(262, 560)], [(280, 330)]  # スパークの札 (名前と「Spark・スキルジェム・必要レベル 1」)
PRICE_COLS = [(270, 720), (1145, 1400)]  # ジェムの値段: 名前と説明 / 値の欄と単位
PRICE_ROWS = [(455, 520), (533, 618), (632, 697)]  # レベル 21 / 品質 23% (境目の行つき) / 完成品
BUDGET = [(262, 725)], [(1108, 1155)]  # 予算で計算・42 神 (1.0.58 は答えの下に 1 行増えて 30 下がった)
ANSWER = [(262, 760)], [(776, 900)]  # 選んだ道の名前と +25.1 神
ROUTE_COLS = [(290, 650), (1455, 1540), (1590, 1695)]  # 道の名前 / 「最も得」 / 収支
ROUTE_ROWS = [(972, 1007), (1009, 1044), (1046, 1081)]  # 道 3 行 (1.0.58・42 神: 1 行目 = 今日の道 +25.1)
LEDGER_HEAD = [(270, 870)], [(2319, 2356)]  # 「収支をつける」の見出し
HISTORY_BTN = [(1508, 1690)], [(2363, 2400)]  # 「この収支を履歴に残す」
USED_COLS = [(270, 470), (1405, 1520), (1590, 1695)]  # 使った物: 名前 / 使った数 / 費用
USED_ROWS = [(2480, 2524), (2528, 2572), (2576, 2620), (2625, 2669), (2674, 2718), (2723, 2767)]
USED_ROW0 = [(270, 410), (1405, 1520), (1590, 1695)]  # 1 行目は名前を「低レベルのジェム本体」まで (原石のレベルは日で替わるので出さない)
SOLD_COLS = [(270, 560), (1140, 1300), (1405, 1520), (1600, 1695)]  # 売れた物: 名前 / 売値 / 売れた数 / 売上
SOLD_ROWS = [(2844, 2888), (2893, 2937), (2941, 2985), (2996, 3040)]  # レベル 21 / 品質 23% / 完成品 / その他 (失敗品)

# 6-3・6-4a (予算 42 神の撮影、Web 1.0.58)。仮の値: 撮り直した後に絵で見て合わせる
BUDGET_IN = (478, 1112, 592, 1148)  # 予算の欄 (数を入れる所)
BUDGET_RUNS = (270, 903, 424, 933)  # 「予算 42 神 で 最大 40 回」の字
SPLIT = ([(262, 560)], [(930, 965)])  # 答えの下の「先に買う 20.3 神 · 当たり用に残す 21.7 神」の行
