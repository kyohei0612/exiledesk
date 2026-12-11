"""サムネの土台: PoE2 1.0.0 パッチノート クラフト編 (683).

いつもの解説系の形 (docs/org/video/README.md 6、end_craft_materials_2_panels の variant g) の列を
この回の変更に替え、めたんを真ん中に置く。オーナー 12-08「メタン真ん中で↑枠に文字と下枠に文字予定だから
上に頭が寄り過ぎないように作ってくれ」= 上の枠と下の枠に後から字を入れるので、めたんは小さめ・低めに置く。

    python scripts/thumbs/patch_683_craft.py            # 帯の名前と説明あり / なしの 2 枚
"""

from __future__ import annotations

import random
import sys
from pathlib import Path

import structlog
from PIL import ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))

import end_craft_materials_2_panels as base  # noqa: E402
from defence_mechanics import H, W, fit  # noqa: E402
from end_craft_materials_2 import bust, glow, metan_point  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]

# (アイコン, 帯の名前, 説明, 帯の色)。中身は台本 script-v2.md (パッチノートと poe2db) の範囲だけ
base.COLUMNS = [
    ("conq_CrimsonIron", "新しい素材", "城の宝物庫で見つかる 選んだ MOD を[フラクチャー MOD]に置き換える", (214, 150, 20)),
    ("flux_cold", "フラックス", "耐性を[全部]変えていたのが[1 つだけ]に 同じ種類は複数作れない", (40, 110, 214)),
    ("fracture", "フラクチャー", "フラクチャーできる MOD が[4 つ]要る 冒涜 MOD は[数えない]", (140, 50, 200)),
    ("alloy_celestial", "合金", "天体の合金は[クリティカル]に 迅速の合金は[ベルト]に付かない", (200, 120, 40)),
    ("emo_despair", "エモーション", "ジュエルに付く MOD が[7 つ]変わる 半径は[大]まで", (30, 150, 90)),
    ("rune__Astrid's Creativity", "アストリッド", "[ソケット固定]に 外すことも[置き換えも]できない", (214, 40, 40)),
]


def thumb(rng: random.Random) -> object:
    canvas = base.panels(rng, W)
    # 上の枠・下の枠に字が入るので、めたんは小さめにして頭を下げる (頭の上端が高さの 3 割より下)
    m = fit(bust(metan_point(), 0.6), 640, 560)
    m = glow(m, (255, 255, 255), 7)
    canvas.alpha_composite(m, ((W - m.width) // 2, H - m.height + 40))
    return canvas


def main() -> None:
    for labels, tail in ((True, ""), (False, "_plain")):
        base.LABELS = labels
        out = ROOT / "output" / f"683_craft_thumb_base{tail}.jpg"
        thumb(random.Random(20261208)).filter(ImageFilter.SHARPEN).convert("RGB").save(out, quality=92)
        structlog.get_logger().info("thumbnail base written", path=str(out))


if __name__ == "__main__":
    main()
