# ruff: noqa: E501
"""サムネの土台: 100tech「今のクラフトの小ネタは 1.0 で使える？」.

解説系の型 (docs/org/video/README.md の 6 = end_craft_materials_2_panels.py の列 + 真ん中に大きなキャラ)。
列 = 小ネタ 6 つ (帯の色 = 1.0 での判定: 赤 ×・黄 △・緑 ○。✕ は太字のフォントに無いので ×)。言葉は台本 script-ch1〜5.md のまま。下の大きな題はオーナーが入れるので空ける。

    python -I scripts/thumbs/tech100.py <置き場>
→ 素材の揃え: thumb_base(_plain).jpg・bg(_plain).jpg・chars/ (立ち絵の透過 PNG)・icons/
"""

from __future__ import annotations

import random
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(ROOT.parent / "docs/org/video/notes/100tech"))

import end_craft_materials_2_panels as P  # noqa: E402
from anim_kit import SEARCH  # type: ignore[import-not-found]  # noqa: E402
from defence_mechanics import H, W, fit  # noqa: E402
from end_craft_materials_2 import bust, glow, metan_point  # noqa: E402

from poe2tube.render.tachie import render_tachie  # noqa: E402

RED, YEL, GRN = (214, 40, 40), (214, 150, 20), (30, 150, 70)
P.COLUMNS = [
    (
        "fracture",
        "× 骨の壁",
        "冒涜で 4 つ目を埋めて固定の確率が[1/3]に上がる 1.0 では冒涜が数に入らず[打てない]",
        RED,
    ),
    (
        "flux_lightning",
        "× フラックス",
        "今は耐性を[全部まとめて]変える 1.0 では[ランダムに 1 つ]だけ",
        RED,
    ),
    (
        "essence_breach",
        "× ブリーチ",
        "MOD を消して枠を空ける技 1.0 では[固定]になり[枠が空かない]",
        RED,
    ),
    (
        "rune__Astrid's Creativity",
        "△ アストリッド",
        "冒涜のやり直しは使える 1.0 では[ソケットに固定]で[外せない]",
        YEL,
    ),
    ("jawbone", "○ 置き石", "未発現の冒涜で系統を塞ぐ 1.0 でも[そのまま]使える", GRN),
    ("OmenofLight", "○ やり直しの道", "消去か光のお告げか[安い方]を選ぶ 1.0 でも[そのまま]", GRN),
]


def _icon(key: str, size: int, rot: float = 0.0) -> Image.Image:
    for pat in SEARCH:
        p = Path(str(pat).format(k=key))
        if p.exists():
            return fit(Image.open(p).convert("RGBA"), size, size)
    raise FileNotFoundError(key)


P.icon = _icon  # 列の絵は 100tech の動画と同じアイコンの置き場から


def with_char(
    canvas: Image.Image, im: Image.Image, max_w: int, max_h: int, dy: int = 30
) -> Image.Image:
    c = glow(fit(im, max_w, max_h), (255, 255, 255), 7)  # 白い縁で背景から浮かせる
    canvas.alpha_composite(c, ((W - c.width) // 2, H - c.height + dy))
    return canvas


# 素材の揃え (オーナー 12-09「サムネ作るから素材頂戴。前のでおｋ」= 683 の時と同じ: 列の土台 (帯の字あり / なし)
# + めたんを小さめ・低め (上下の枠に字が入る)。加えて、組み替え用に背景だけ・立ち絵の透過 PNG・アイコン)
KIT_ICONS = [
    "fracture",
    "jawbone",
    "rib",
    "exalt",
    "essence__greater__Amulets_Essence_IncreasedLife",
    "OmenofLight",
    "rune__Astrid's Creativity",
    "essence_breach",
    "OmenofCatalysingExaltation",
    "flux_lightning",
    "flux_cold",
]
KIT_CHARS = [
    ("zundamon", "happy", 1),
    ("zundamon", "surprised", 2),
    ("zundamon", "normal", 0),
    ("metan", "normal", 0),
    ("metan", "proud", 1),
    ("metan", "surprised", 2),
]


def main() -> None:
    kit = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "output" / "100tech-thumb-kit"
    for d in ("chars", "icons"):
        (kit / d).mkdir(parents=True, exist_ok=True)
    for labels, tail in ((True, ""), (False, "_plain")):
        P.LABELS = labels
        bg = P.panels(random.Random(20261209), W)
        bg.filter(ImageFilter.SHARPEN).convert("RGB").save(kit / f"bg{tail}.jpg", quality=92)
        th = with_char(bg.copy(), bust(metan_point(), 0.6), 640, 560, 40)  # 683 と同じ置き方
        th.filter(ImageFilter.SHARPEN).convert("RGB").save(
            kit / f"thumb_base{tail}.jpg", quality=92
        )
    metan_point().save(kit / "chars" / "metan_point.png")
    for who, emo, mouth in KIT_CHARS:
        render_tachie(who, emo, mouth, 1400).save(kit / "chars" / f"{who}_{emo}.png")  # type: ignore[arg-type]
    for k in KIT_ICONS:
        for pat in SEARCH:
            p = Path(str(pat).format(k=k))
            if p.exists():
                name = k.replace("'", "")
                (kit / "icons" / f"{name}{p.suffix}").write_bytes(p.read_bytes())
                break
    print("ok", kit)


if __name__ == "__main__":
    main()
