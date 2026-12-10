# ruff: noqa: E501
"""サムネの土台: story_mindset「1.0 から始める人へ ストーリーで燃え尽きないための心構え」.

解説系の型 (docs/org/video/README.md の 6 = end_craft_materials_2_panels.py の列 + 真ん中に大きなキャラ)。
列 = 台本の芯 6 つ (言葉は台本 docs/org/video/notes/story-mindset/script-ch1〜4.md から)。帯の色 = 赤 訳・金 やる事・緑 目標。
真ん中 = ずんだもん (驚き顔・正面、「前は途中で挫折した子」の役。案、オーナーに聞く)。下の大きな題はオーナーが入れるので空ける。

    python -I scripts/thumbs/story_mindset.py <置き場>
→ thumb_base(_plain).jpg・bg(_plain).jpg・chars/ (立ち絵の透過 PNG)・icons/、output/story_mindset_thumb.jpg (thumb_base の写し)
"""

from __future__ import annotations

import random
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(ROOT.parent / "docs/org/video/notes/story-mindset"))

import end_craft_materials_2_panels as P  # noqa: E402
from anim_kit import SEARCH  # type: ignore[import-not-found]  # noqa: E402
from defence_mechanics import H, W, fit  # noqa: E402
from end_craft_materials_2 import bust, glow, metan_point  # noqa: E402

from poe2tube.render.tachie import render_tachie  # noqa: E402

RED, GOLD, GRN = (214, 40, 40), (214, 150, 20), (30, 150, 70)
P.COLUMNS = [
    ("emo_despair", "手ごわい作り", "レベルを上げても[ボスは楽にならない] 装備・スキル・サポートが[揃う前提]", RED),
    ("emo_fear", "案内が少ない", "チュートリアルは[短め] 次はどこへ？と[迷いやすい]", RED),
    ("gem_uncut_skill", "参考を 1 人", "カッコいいビルド動画で[最初のキャラ] 候補は[2〜3 キャラ]", GOLD),
    ("gem_uncut_support", "真似する", "スキルの[取り順]と[サポートジェム] 最初は[ビルド動画だけ]で十分", GOLD),
    ("emo_melancholy", "詰まったら", "腕のせいじゃない[準備の時間] 雑魚を狩って[ジェム・ゴールド]", GOLD),
    ("divine", "目標はエンド", "ストーリーは[前座] シーズンごとに通るから[燃え尽きない]", GRN),
]


def _icon(key: str, size: int, rot: float = 0.0) -> Image.Image:
    for pat in SEARCH:
        p = Path(str(pat).format(k=key))
        if p.exists():
            return fit(Image.open(p).convert("RGBA"), size, size)
    raise FileNotFoundError(key)


P.icon = _icon


def with_char(canvas: Image.Image, im: Image.Image, max_w: int, max_h: int, dy: int = 30) -> Image.Image:
    c = glow(fit(im, max_w, max_h), (255, 255, 255), 7)  # 白い縁で背景から浮かせる
    canvas.alpha_composite(c, ((W - c.width) // 2, H - c.height + dy))
    return canvas


KIT_CHARS = [("zundamon", "surprised", 2), ("zundamon", "happy", 1), ("zundamon", "normal", 0),
             ("metan", "normal", 0), ("metan", "proud", 1), ("metan", "surprised", 2)]


def main() -> None:
    kit = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "output" / "story_mindset-thumb-kit"
    for d in ("chars", "icons"):
        (kit / d).mkdir(parents=True, exist_ok=True)
    zun = render_tachie("zundamon", "surprised", 2, 1400)  # type: ignore[arg-type]
    for labels, tail in ((True, ""), (False, "_plain")):
        P.LABELS = labels
        bg = P.panels(random.Random(20261210), W)
        bg.filter(ImageFilter.SHARPEN).convert("RGB").save(kit / f"bg{tail}.jpg", quality=92)
        th = with_char(bg.copy(), bust(zun, 0.6), 640, 560, 40)  # 100tech と同じ置き方 (キャラだけずんだもん)
        th.filter(ImageFilter.SHARPEN).convert("RGB").save(kit / f"thumb_base{tail}.jpg", quality=92)
    (ROOT / "output" / "story_mindset_thumb.jpg").write_bytes((kit / "thumb_base.jpg").read_bytes())
    metan_point().save(kit / "chars" / "metan_point.png")
    for who, emo, mouth in KIT_CHARS:
        render_tachie(who, emo, mouth, 1400).save(kit / "chars" / f"{who}_{emo}.png")  # type: ignore[arg-type]
    for k, *_ in P.COLUMNS:
        for pat in SEARCH:
            p = Path(str(pat).format(k=k))
            if p.exists():
                (kit / "icons" / f"{k}{p.suffix}").write_bytes(p.read_bytes())
                break
    print("ok", kit)


if __name__ == "__main__":
    main()
