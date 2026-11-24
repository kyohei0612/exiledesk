"""サムネの土台: sim_howto (シミュレーターの使い方: 指輪のクラフトの道を白紙から組む).

解説系の基本の形 (exiledesk_promo.py と同じ): 大きいアイコンの列 + 色の帯の名前 + びっしりの解説文
(強調は赤) + めたん。列はシミュでできること (台本の章の順)。言葉は台本の台詞の範囲だけ。
題は kyohei が入れる。

    python scripts/thumbs/sim_howto.py
"""

from __future__ import annotations

import random
import sys
from pathlib import Path

import structlog
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))

import end_craft_materials_2_panels as base  # noqa: E402
import exiledesk_promo as promo  # noqa: E402

# (アイコンのファイル名, 帯の名前, 解説文, 帯の色)。言葉は台本 sim_howto の章 1〜7 の台詞から
base.COLUMNS = [
    (
        "chaos",
        "木で組む",
        "打つ手を[箱]でつなぎ当たりと外れの[行き先]を決める",
        (214, 40, 40),
    ),
    (
        "collarbone",
        "骨とお告げ",
        "[発現の3択]もアビスの反響の[引き直し]も木に置ける",
        (140, 50, 200),
    ),
    (
        "OmenofDextralExaltation",
        "枠を選ぶ",
        "右側の高貴で[サフィックス]だけに足す[お告げ]も使える",
        (40, 90, 214),
    ),
    (
        "OmenofLight",
        "外れを消す",
        "光のお告げと消去で[冒涜のMODだけ]消して[前の段へ]戻る",
        (214, 150, 20),
    ),
    (
        "divine",
        "100人回す",
        "木のとおりに[100人]打って[1個あたりの費用]を数える",
        (30, 150, 90),
    ),
    (
        "exalt",
        "運の幅",
        "運の良い10%と悪い10%の[費用の差]と[一番高いカレンシー]が分かる",
        (120, 120, 130),
    ),
]


def variant_left(rng: random.Random) -> Image.Image:
    """案 2 から ExileDesk のアイコンと名前を外した物 (めたんは左)。

    オーナー 11-25「サムネは２でアイコン外した普通のサムネくれ
    エグザイルデスクのアイコンは別で貰いたい」
    """
    canvas = base.panels(rng, base.W)
    m = base.fit(base.bust(base.metan_point(), 0.6), 720, 720)
    m = base.glow(m, (255, 255, 255), 7)
    canvas.alpha_composite(m, (-40, canvas.height - m.height + 30))
    return canvas


def main() -> None:
    left = base.ROOT / "output" / "sim_howto_thumb_left.jpg"
    img = variant_left(random.Random(20261125)).filter(ImageFilter.SHARPEN)
    img.convert("RGB").save(left, quality=92)
    icon = base.ROOT / "output" / "exiledesk_icon_512.png"  # 別の 1 枚 (後ろ透過)
    Image.open(promo.ICON).convert("RGBA").save(icon)
    out = base.ROOT / "output" / "sim_howto_thumb_base.jpg"
    img = base.variant_g(random.Random(20261125)).filter(ImageFilter.SHARPEN)
    img.convert("RGB").save(out, quality=92)
    logo = base.ROOT / "output" / "sim_howto_thumb_logo.jpg"
    img = promo.variant_logo(random.Random(20261125)).filter(ImageFilter.SHARPEN)
    img.convert("RGB").save(logo, quality=92)
    structlog.get_logger().info("thumbnail base written", path=str(out), logo=str(logo))


if __name__ == "__main__":
    main()
