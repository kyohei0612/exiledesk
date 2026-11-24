"""アプリを操作した録画 (scripts/record_app*.py) を、動画の fps のコマに切り出す.

footage の画面は「録画の at 秒目から流し、hold 秒目で止めて出したまま」(kyohei 2026-10-08
「画面の説明絶対ほしい、垂れ流す訳やない」)。切り出したコマは録画の横に取っておき、
録画を撮り直したら (mtime が新しい) 切り出し直す。
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import structlog

from poe2tube.config.settings import REPO_ROOT

log = structlog.get_logger()

FOOTAGE_DIR = REPO_ROOT / "output" / "app_rec"
CREATE_NO_WINDOW = 0x08000000


def footage_path(clip: str, root: Path = FOOTAGE_DIR) -> Path:
    return root / f"{clip}.mp4"


def footage_frames(clip: str, fps: int, root: Path = FOOTAGE_DIR) -> list[Path]:
    """録画を fps のコマ (PNG) にして並びを返す。録画が無ければ空."""
    src = footage_path(clip, root)
    if not src.exists():
        return []
    out = root / f"_{clip}_{fps}fps"
    done = out / "done"
    if done.exists() and done.stat().st_mtime >= src.stat().st_mtime:
        return sorted(out.glob("f*.png"))
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    ff = shutil.which("ffmpeg") or "ffmpeg"
    cmd = [ff, "-v", "error", "-y", "-i", str(src), "-vf", f"fps={fps}", str(out / "f%05d.png")]
    subprocess.run(cmd, check=True, creationflags=CREATE_NO_WINDOW)
    done.write_text(src.name, encoding="utf-8")
    frames = sorted(out.glob("f*.png"))
    log.info("footage frames", clip=clip, fps=fps, frames=len(frames))
    return frames


def shot_at(
    frames: list[Path], fps: float, at: float, hold: float | None, t: float, rate: float = 1.0
) -> Path | None:
    """行の頭から t 秒の時のコマ: at 秒目から rate 倍で流し、hold 秒目 (無ければ最後) で止める."""
    if not frames:
        return None
    last = len(frames) - 1 if hold is None else min(len(frames) - 1, round(hold * fps))
    return frames[max(0, min(last, round((at + max(0.0, t) * rate) * fps)))]


Box = tuple[float, float, float, float]
FULL: Box = (0, 0, 1920, 1080)
# 寄る時に見せたい物 (録画 1920x1080 の中の位置)。枠はここから box_for で決める
CONTENT: dict[str, Box] = {
    "card": (15, 440, 580, 835),  # 左のアイテムのカード (付いた MOD・確率)
    "history": (18, 300, 575, 600),  # 工程 (戻すの録画: ページを送り、手を戻して短くなった後の位置)
    "modlist": (250, 140, 1670, 930),  # MOD 一覧の窓
    "tiers": (960, 360, 1640, 720),  # MOD 一覧の窓の右 (ティアの表)
    "aim": (590, 60, 1900, 420),  # 次の手で狙うのパネル
    "reveal": (15, 440, 580, 900),  # カードと発現の候補
    "header": (1500, 0, 1910, 45),  # 右上の帯 (要望・バグを送る)
    # カオススパム確率機 (record_web の spam、ページを送らない)。
    # 縦のショートでも数字が読めるよう狭く
    "spam_open": (15, 440, 1300, 800),  # カードと棚と「カオススパム確率機へ」
    "spam_stats": (600, 400, 1480, 620),  # 狙いの札・100 人の結果・押すボタン
    "spam_luck": (1240, 520, 1660, 800),  # 運の欄 (TOP 10%・X でシェア)
    # アプリ版とチュートリアルのリリース (record_web の release)
    "rel_app": (1300, 0, 1910, 60),  # 上の帯の「アプリ版はこちら」
    "rel_course": (15, 215, 960, 520),  # チュートリアルのコースのカード
    "rel_step1": (15, 215, 1300, 560),  # ワンドと 1 手目の案内 (白 → 青)
    "rel_step2": (590, 340, 1880, 760),  # 2 手目の案内 (変成の上級・MOD レベル 44)
    # ここから下は印 (mark) だけで使う (寄らない。kyohei「3 分以降は拡大しなくてもいい、マークで」)
    "offers": (85, 600, 505, 725),  # 発現の候補 3 つ (骨の録画はページを送っている)
    "card_rune": (18, 417, 574, 833),  # 胴のカード
    # シミュレーターのツリー (record_sim、本番 1920x1080・木は 50%)。シミュの使い方の回 (11-24)
    "sim_goal": (1475, 180, 1870, 515),  # 右の「0 完成形の設定」(完成した指輪のカード)
    "sim_start": (562, 255, 752, 378),  # スタートの箱 (MOD なし)
    "sim_tools": (50, 180, 700, 216),  # 左上の並び (最終チェック・合格・100 人回す・試走)
    "sim_result_top": (1035, 240, 1450, 565),  # 結果の上 (1 個の費用・完成 %・費用の 3 つ)
    "sim_result": (1035, 240, 1450, 975),  # 100 人回した結果の窓の全体
    # 章 1 (record_sim の sim_ch1、白紙からベースと完成の MOD)。
    # 位置は撮った回の sim_ch1.json の boxes
    "sim1_steps": (60, 298, 553, 344),  # 上の 4 つの段 (ベースの画面)
    "sim1_ilvl": (390, 385, 720, 432),  # アイテムレベルと「適正」
    "sim1_card0": (1313, 310, 1867, 570),  # 右のカード (アイテムレベル、MOD なし)
    "sim1_steps2": (60, 170, 676, 217),  # 上の 4 つの段 (完成の MOD の画面)
    "sim1_life": (52, 380, 666, 700),  # ライフのティアの段と付け方の窓
    "sim1_card1": (1313, 172, 1867, 420),  # カードに P4 以上の最大ライフ
    "sim1_mana": (50, 330, 660, 610),  # マナのティアの段と付け方の窓
    "sim1_ess": (40, 15, 1010, 400),  # エッセンスのタブとマナ % の行
    "sim1_cs": (680, 370, 1294, 680),  # キャストスピードのティアの段と付け方の窓
    "sim1_card4": (1313, 386, 1867, 678),  # カードに 4 つ並んだ所
    "sim1_go": (1312, 782, 1868, 821),  # 「決めた (ツリーへ)」
    # 章 2 (record_sim の sim_ch2、ツリーの画面のボタン。位置は撮った回の sim_ch2.json の boxes)
    "sim2_dlg_mana": (692, 424, 1228, 454),  # 始め方の窓: フラクチャーにしたマナ (チェックの行)
    "sim2_dlg_b": (684, 572, 1256, 770),  # 始め方の窓: (a)・(b) の 2 枠
    "sim2_top": (40, 140, 850, 240),  # ツリーの左上 (段・札・100 人回す〜白紙) に寄る
    "sim2_tip": (640, 150, 1060, 332),  # 青い札と説明
    "sim2_steps": (52, 147, 640, 177),  # 上の 4 つの段 (ツリーの画面)
    "sim2_run": (52, 185, 180, 215),  # 100 人回す
    "sim2_trial": (187, 185, 265, 215),  # 試走
    "sim2_tab": (279, 185, 362, 215),  # ツリー①
    "sim2_newcopy": (397, 185, 547, 215),  # 新規・コピー
    "sim2_shelf": (250, 145, 1670, 520),  # MOD 一覧の棚と上の行 (付く確率)
    "sim2_undo": (641, 185, 830, 215),  # 戻す・矢印・白紙
    "sim2_start": (40, 240, 900, 430),  # スタートの箱と 1 段目
    "sim2_goal": (1470, 140, 1870, 570),  # 右の完成形 (ティア調整・エミュで試す・保存)
    "sim2_emu": (1482, 477, 1860, 509),  # エミュで試す
    "sim2_save": (1474, 526, 1747, 563),  # 保存・レシピ・シェア
    "sim2_close": (1474, 147, 1548, 175),  # 閉じる
    "sim2_band": (655, 677, 862, 725),  # 赤い帯 (ページを上へずらした後)
    "sim2_view": (1671, 679, 1868, 728),  # 右下の見え方の道具 (ずらした後)
    "sim2_plus": (765, 383, 814, 431),  # 箱の ＋
}
# 下はテロップ (y 926〜) と左下の顔 (y 842〜) が重なる → 見せたい物は画面の上から SAFE までに収める
# (kyohei 2026-10-12「下のテロップとキャラを把握しながら画面合成」)
SAFE = 0.76
MARGIN = 0.03
MAX_ZOOM = 2.5  # これより寄らない (小さい物に寄り過ぎると何の画面か分からない)


def box_for(rect: Box, safe: float = SAFE) -> Box:
    """見せたい物が、画面の上から safe 割の中に収まる 16:9 の枠 (録画の外にははみ出さない)."""
    x0, y0, x1, y1 = rect
    h = max((y1 - y0) / (safe - 2 * MARGIN), (x1 - x0) * 9 / 16 / (1 - 2 * MARGIN))
    h = min(max(h, 1080 / MAX_ZOOM), 1080.0)
    w = h * 16 / 9
    bx = min(max((x0 + x1) / 2 - w / 2, 0.0), 1920 - w)
    by = min(max(y0 - MARGIN * h, 0.0), 1080 - h)
    return (bx, by, bx + w, by + h)


ZOOM_BOX: dict[str, Box] = {k: box_for(v) for k, v in CONTENT.items()}
ZOOM_SECONDS = 0.5


def zoom_box(prev: Box, cur: Box, t: float) -> Box:
    """前の行の枠から今の行の枠へ ZOOM_SECONDS 秒でなめらかに (smoothstep)."""
    if t >= ZOOM_SECONDS or prev == cur:
        return cur
    e = max(0.0, t) / ZOOM_SECONDS
    e = e * e * (3 - 2 * e)
    a, b, c, d = (p + (q - p) * e for p, q in zip(prev, cur, strict=True))
    return (a, b, c, d)
