# ruff: noqa: E501
"""エンドゲームのストーリー解説 本筋 (story_endgame1) のサムネ: アクト 6 のオーナーの絵の形 (story_act6_owner.py) の 3 案.

オーナー 12-23「動画おk　サムネ候補くれ」(ブラック経由)。形と部品は story_act6_owner.py をそのまま使う (字は全部枠の前・縁は字の形を太らせて塗る)。
  P 切り札: 神性のアービター (最後の番人。魔獣も『武器』も先人の切り札だった、が芯)
  Q 炎の番人: 灰のアービター (炎の柱の番人。世界を焼く炎の種子をうばわれる)
  R テクロド: 神性のアービター (番人に踏みつけられたテクロドの生死 = 動画でコメントに聞いた所)
字は台本 (docs/org/video/notes/story-endgame1/script-ch*.md) と説明文の言葉だけ。伏せ字は ○○。

    python -I scripts/thumbs/story_endgame1.py
→ output/story_endgame1-thumb/<案>.jpg・sheet_owner.jpg
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance

sys.path.insert(0, str(Path(__file__).resolve().parent))
from story_act6_owner import NPC, ROOT, H, W, build, font, person  # noqa: E402

OUT = ROOT / "output/story_endgame1-thumb"
EG = NPC / "video-endgame"


def scene(name: str, dark: float) -> Image.Image:
    im = Image.open(EG / f"{name}.jpg").convert("RGB")
    r = max(W / im.width, H / im.height)
    im = im.resize((int(im.width * r), int(im.height * r)), Image.Resampling.LANCZOS)
    im = im.crop(((im.width - W) // 2, (im.height - H) // 2, (im.width - W) // 2 + W, (im.height - H) // 2 + H))
    return ImageEnhance.Brightness(im).enhance(dark).convert("RGBA")


def cand_p(**kw) -> Image.Image:
    who = person(EG / "bosses/eg_ArbiterDivinity_bust.png", 980, bright=1.8)
    return build(scene("divinity", 0.3), who, 1420, ("魔獣も『武器』も", "先人の切り札!?"), "神性のアービター", "実は神様の力の○○↑",
                 "キャンペーンの後も物語は続く！", "エンドゲーム本筋を解説!!", **kw)


def cand_q(**kw) -> Image.Image:
    who = person(EG / "bosses/eg_ArbiterAsh.png", 1000, bright=1.8)
    return build(scene("townfire", 0.3), who, 1420, ("炎の種子", "をうばわれる!?"), "灰のアービター", "実は○○を丸ごと焼く炎…↑",
                 "死霊の王テクロドが目覚める！", "エンドゲーム本筋を解説!!", **kw)


def cand_r(**kw) -> Image.Image:
    who = person(EG / "bosses/eg_ArbiterDivinity_bust.png", 980, bright=1.8)
    return build(scene("wellofsouls", 0.3), who, 1420, ("死霊の王", "テクロドは死んだ!?"), "踏みつけた番人", "実は○○が見つかっていない↑",
                 "先人の四つの切り札をめぐる戦い！", "エンドゲーム本筋を解説!!", **kw)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ims = {"p_kirifuda": cand_p(), "q_honoo": cand_q(), "r_tecrod": cand_r()}
    for k, im in ims.items():
        im.convert("RGB").save(OUT / f"{k}.jpg", quality=92)
    sheet = Image.new("RGB", (W // 3 * 3 + 40, H // 3 + 60 + 180 + 20), (20, 20, 20))
    d = ImageDraw.Draw(sheet)
    names = ["P 切り札 (推し)", "Q 炎の番人", "R テクロドの生死"]
    for i, im in enumerate(ims.values()):
        x = i * (W // 3 + 20)
        sheet.paste(im.convert("RGB").resize((W // 3, H // 3), Image.Resampling.LANCZOS), (x, 50))
        d.text((x + 10, 8), names[i], font=font(30), fill=(255, 210, 80))
        sheet.paste(im.convert("RGB").resize((320, 180), Image.Resampling.LANCZOS), (x, H // 3 + 70))
    sheet.save(OUT / "sheet_owner.jpg", quality=88)


def materials() -> None:
    """オーナーが自分で字を入れる素材 (12-23「字なしで背景だけもらおうかメタンなしで　ハイのあービターも単独で貰おうか」)。
    3 案の背景とボスだけ (字・めたん・名札・枠なし) を 1280x720、灰のアービターの切り抜き (元の大きさ) を PNG。"""
    OUT.mkdir(parents=True, exist_ok=True)
    for k, f in [("P", cand_p), ("Q", cand_q), ("R", cand_r)]:
        f(text=False, frame=False, use_metan=False).convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS).save(OUT / f"{k}_背景だけ_1280x720.jpg", quality=94)
    im = Image.open(EG / "bosses/eg_ArbiterAsh.png").convert("RGBA")
    im.crop(im.getbbox()).save(OUT / "透過_灰のアービター.png")


if __name__ == "__main__":
    main()
    if "--materials" in sys.argv:
        materials()
