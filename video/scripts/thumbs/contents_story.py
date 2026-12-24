# ruff: noqa: E501
"""エンドゲームの全コンテンツ ストーリー紹介 (contents_story) のサムネの素材: 人物 (めたん) なし・字なしの背景 3 案.

ブラック 12-24「人物なしのサムネ背景 3 枚」。字はオーナーが入れる (story_endgame1.py の materials と同じ形)。
  P 夢見人の正体: 守護者の修道院 + 一つの我ら、ゼシュト
  Q 鴉の正体: 枯れ柳 + 鴉の欺く者
  R 目覚めつつある王: 魂の井戸 + クーラマクの器

    python -I scripts/thumbs/contents_story.py
→ ../progress/owner-snaps/contents-story-1224-thumb/<案>_背景だけ_1280x720.jpg・sheet.jpg
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from story_act6_owner import NPC, ROOT, H, W, build, font, person  # noqa: E402
from story_endgame1 import scene  # noqa: E402

OUT = ROOT.parent / "progress/owner-snaps/contents-story-1224-thumb"
EG = NPC / "video-endgame"
CANDS = [("P", "breachhub", "eg_Xesht.png", 760, 1400, "P 夢見人の正体 (修道院 + ゼシュト)"),
         ("Q", "deliriumhub", "eg_RavenTrickster.png", 1000, 1420, "Q 鴉の正体 (枯れ柳 + 鴉の欺く者)"),
         ("R", "abyssalloadingscreen", "eg_VesselKulemak.png", 900, 1420, "R 目覚めつつある王 (魂の井戸 + クーラマクの器)")]


def cand(bg: str, boss: str, h: int, x: int) -> Image.Image:
    who = person(EG / "bosses" / boss, h, bright=1.6)
    return build(scene(bg, 0.75), who, x, ("", ""), "", "", "", "", text=False, frame=False, use_metan=False)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ims = []
    for k, bg, boss, h, x, _ in CANDS:
        im = cand(bg, boss, h, x).convert("RGB")
        im.save(OUT / f"{k}_背景の絵_元の大きさ_{W}x{H}.jpg", quality=94)
        im.resize((1280, 720), Image.Resampling.LANCZOS).save(OUT / f"{k}_背景だけ_1280x720.jpg", quality=94)
        ims.append(im)
    sheet = Image.new("RGB", (W // 3 * 3 + 40, H // 3 + 60), (20, 20, 20))
    d = ImageDraw.Draw(sheet)
    for i, im in enumerate(ims):
        x = i * (W // 3 + 20)
        sheet.paste(im.resize((W // 3, H // 3), Image.Resampling.LANCZOS), (x, 50))
        d.text((x + 10, 8), CANDS[i][5], font=font(26), fill=(255, 210, 80))
    sheet.save(OUT / "sheet.jpg", quality=88)


if __name__ == "__main__":
    main()
