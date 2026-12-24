"""絵 (img/<id>.mp4) に字幕と話す人の顔を重ね、声と合わせて 1 本にする。

見た目は前の動画の footage の形 (poe2tube.render.frame の _telop(compact) と _busts) をそのまま使う。
絵は縮めずに 1920x1080 の全面 (オーナー 12-08「1920，1080ででかく表示しておk」)。
字幕の帯 (y 約 930 より下) と左下の顔 (x 340 まで・y 840 より下) には、絵の側で大事な部品を置かない。
左下に話す人の顔、下に字幕。口は声の大きさで 3 段 (poe2tube.video.timeline.mouth_levels)。
音 = 声 + 前の動画と同じ BGM (poe2tube.audio.mix.mix、-34 dB) + 見出しの効果音 (sfx.py。大きさをそろえて -28 dB)。

使い方: video/.venv/Scripts/python.exe -I compose.py [絵の id の頭...] [--jobs N] [--join-only] [--low]
--low = 確認用 (build_all.py --low で撮った img_low/ の 960x540 から <stem>-check.mp4 を 1 本)。
出る物: video/output/683-craft.mp4 と 683-craft_phone.mp4 (480p)。頭を指すと 683-craft-ch<頭>.mp4 (章の確かめ用)。途中の物は video/output/work/683-craft/。
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
from types import SimpleNamespace

import numpy as np

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
ROOT = HERE.parents[4]
LOG = Path("C:/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_fd79ad7d-db07-4f88-aec2-ec63c77667fe/progress/video-contents-story-run.log")
OUTDIR = ROOT / "video" / "output"
LOW = os.environ.get("V683_LOW") == "1" or "--low" in sys.argv  # 確認用 = 960x540、出すのは <stem>-check.mp4 の 1 本だけ
if LOW:
    os.environ["V683_LOW"] = "1"
SHORT = os.environ.get("V683_SHORT") == "1" or "--short" in sys.argv  # ショート (縦 1080x1920、置き場は short_layout.py)
if SHORT:
    os.environ["V683_SHORT"] = "1"
STEM = "contents_story-short" if SHORT else "contents_story"
WORK = OUTDIR / "work" / (STEM + ("-low" if LOW else ""))
FULL = (1080, 1920) if SHORT else (1920, 1080)  # 字幕と顔の層を描く大きさ
W, H = (FULL[0] // 2, FULL[1] // 2) if LOW else FULL
FPS, SR = 30, 24000
SPEAKER = {"z": "zundamon", "m": "metan"}
NOWIN = 0x08000000
SE_DB = -28.0  # 効果音。大きさをそろえた上で -28 dB (BGM -34 より少し聞こえる位。オーナー 12-08)
SE_MAX = 2.5  # 長い SE (オーラ 9 秒など) はここで切る


def seamless_loop(samples, length: int, fade: int):  # noqa: ANN001, ANN201
    """BGM を length まで繰り返す。曲の頭と終わりの無音 (bgm_bright_1 は 0.5 秒 + 0.7 秒) を切り、つなぎ目は 1 秒重ねて混ぜる。
    共有の loop_to はそのまま並べるので、つなぎ目 (165 秒ごと) で音が途切れていた (オーナー 12-18「なんか、無音期間ない？」、2:48)。"""
    a = np.abs(samples)
    loud = np.nonzero(a > 10 ** (-40 / 20))[0]
    if len(loud) == 0:
        return np.zeros(length, dtype=np.float32)
    s = samples[loud[0]: loud[-1] + 1].astype(np.float32)
    x = min(SR_BGM_XFADE, len(s) // 4)
    out = np.zeros(length + len(s), dtype=np.float32)
    up, down = np.linspace(0.0, 1.0, x, dtype=np.float32), np.linspace(1.0, 0.0, x, dtype=np.float32)
    pos = 0
    while pos < length:
        seg = s.copy()
        if pos > 0:
            seg[:x] *= up
        seg[-x:] *= down
        out[pos: pos + len(seg)] += seg[: len(out) - pos]
        pos += len(s) - x
    out = out[:length]
    fade = min(fade, length)
    if fade > 0:
        out[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
        out[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
    return out


SR_BGM_XFADE = 24000  # つなぎ目を重ねる長さ (サンプル、mix の sr 24000 で 1 秒)
SE_REF_DB = -18.0  # そろえる大きさ = 鳴っている所の RMS (元の差 約 10 dB を消す)


def log(msg: str) -> None:
    with LOG.open("a", encoding="utf-8") as f:
        f.write(f"{time.strftime('%H:%M')} {msg}\n")


def overlay(speaker: str, text: str, mouth: int) -> tuple[np.ndarray, np.ndarray, int]:
    """字幕 + 顔の層 → (色 float32, 不透明さ float32, 層の上端 y)。下の方だけ切り出して持つ。"""
    from PIL import Image  # noqa: PLC0415
    from poe2tube.render.frame import _busts, _telop  # noqa: PLC0415

    ln = SimpleNamespace(speaker=speaker, text=text, emotion="normal")
    img = Image.new("RGBA", FULL, (0, 0, 0, 0))
    if SHORT:  # 絵 (上) → 字幕 (絵の下) → 2 人 (一番下、顔だけ)。オーナー 12-08「優先は動画のほうで…二人はマジでめっちゃ↓に」
        short_characters(img, ln, mouth)
        short_telop(img, ln)
    else:
        _telop(img, ln, compact=True)  # type: ignore[arg-type]
        _busts(img, ln, mouth)  # type: ignore[arg-type]
    if LOW:
        img = img.resize((W, H), Image.LANCZOS)
    a = np.asarray(img, dtype=np.float32)
    top = int(np.argmax(a[:, :, 3].max(axis=1) > 0))
    a = a[top:]
    return a[:, :, :3], a[:, :, 3:4] / 255.0, top


# ショートの置き場 = short_layout.py (決まり 8。12-09 の置かない枠 SHORT_SAFE から出す): 字幕 = TELOP (左右は置いてよい所の真ん中にそろえる。
# オーナー 12-08「左寄りさえ直ればな」「字幕の話ね」)・2 人 = 字幕の下で顔と肩だけ (体は下の枠、YouTube の字の後ろ)。絵に字幕と 2 人を重ねない。


def short_characters(img, ln, mouth: int) -> None:  # noqa: ANN001
    """めたん (左) とずんだもん (右) を字幕の下に。右の列 (いいね・共有など) にかけないよう CHAR_X の内に置く。"""
    from poe2tube.render.tachie import render_tachie  # noqa: PLC0415
    from short_layout import CHAR_H, CHAR_TOP, CHAR_X  # noqa: PLC0415

    for speaker in ("metan", "zundamon"):
        speaking = speaker == ln.speaker
        im = render_tachie(speaker, ln.emotion if speaking else "normal", mouth if speaking else 0, CHAR_H if speaking else int(CHAR_H * 0.9))
        if not speaking:
            im = im.copy()
            im.putalpha(im.getchannel("A").point(lambda a: int(a * 0.75)))
        x = CHAR_X[0] if speaker == "metan" else CHAR_X[1] - im.width
        img.alpha_composite(im, (x, CHAR_TOP))  # 上 (顔) をそろえる。足は画面の下の枠


def short_telop(img, ln) -> None:  # noqa: ANN001
    from PIL import ImageDraw  # noqa: PLC0415
    from poe2tube.render.draw import pill  # noqa: PLC0415
    from poe2tube.render.overlay_fx import draw_emphasis_text, tight_spaces  # noqa: PLC0415
    from poe2tube.render.short_frame import wrap_text  # noqa: PLC0415

    from short_layout import TELOP  # noqa: PLC0415

    x0, y0, x1, y1 = TELOP
    d = ImageDraw.Draw(img)
    color = (46, 160, 67) if ln.speaker == "zundamon" else (214, 90, 160)
    d.rounded_rectangle((x0, y0, x1, y1), 32, fill=(255, 255, 255, 255), outline=color, width=6)
    pill(img, (x0 + 30, y0 - 28), "ずんだもん" if ln.speaker == "zundamon" else "四国めたん", color, size=30)
    rows = wrap_text(tight_spaces(ln.text), 13)
    step = 74
    top = (y0 + y1) // 2 - step * (len(rows) - 1) // 2
    for i, row in enumerate(rows):
        draw_emphasis_text(img, row, ((x0 + x1) // 2, top + i * step), x1 - x0 - 70, 52)


LONG = 26 if SHORT else 48  # これより長い台詞は字幕を分け、声の進みに合わせて出す。ショートは 13 字 x 2 行の箱に収まる 26 字まで (3 行だと箱からはみ出す)


def telop_parts(text: str) -> list[str]:
    """長い台詞を、真ん中に近い「。！？」(無ければ「、」) で分ける。LONG 字以下になるまで繰り返す。
    句読点のすぐ後が閉じかっこ (」』) の所では切らない (次の字幕が「」」で始まらないように)。"""
    if len(text) <= LONG:
        return [text]
    # 引用の中で文が終わる台詞 (「…いる。」サングアー ＝ …) は 」 の後、句読点の無い前置き (ログという人も「…) は 「 の前でも切る。
    # 無いと「て」の後で言葉の途中 (初めて | かもしれない) が分かれる (12-24 ブラック、contents_story 6:56)
    def ok(k: int) -> bool:
        return 4 <= k <= len(text) - 4 and text[k] not in "」』、。！？"

    for tier in range(4):  # 句読点が無い長い台詞 (読点を減らした流して読む声、決まり 7) は「て」→「に・を・が」の後で
        if tier == 0:  # 文の終わり (引用の中で終わる文は閉じかっこの後)
            cuts = [i + 1 for i, c in enumerate(text[:-1]) if c in "。！？" or (c in "」』" and i > 0 and text[i - 1] in "。！？")]
        elif tier == 1:  # 読点の後と、引用の始まりの前
            cuts = [i + 1 for i, c in enumerate(text[:-1]) if c == "、"] + [i for i, c in enumerate(text) if c == "「"]
        else:
            cuts = [i + 1 for i, c in enumerate(text[:-1]) if c in ("て", "にをが")[tier - 2]]
        cuts = [k for k in cuts if ok(k)]
        if cuts:
            k = min(cuts, key=lambda i: abs(i - len(text) / 2))
            return telop_parts(text[:k].strip()) + telop_parts(text[k:].strip())
    return [text]


def slide_audio(rows: list[tuple[str, float]], n: int) -> tuple[np.ndarray, list[tuple[int, ...]]]:
    """絵 1 枚ぶんの声 (rows = [(wav, 置く秒)]。秒が負 = 前の絵から続く台詞の残り) と、行ごとの口の段。"""
    from poe2tube.video.timeline import mouth_levels, read_wav  # noqa: PLC0415

    buf = np.zeros(int(round(n / FPS * SR)), dtype=np.float32)
    mouths = []
    for wav, sec in rows:
        s, sr = read_wav(ROOT / "video" / wav)
        assert sr == SR, f"{wav} の sample rate {sr}"
        at = int(round(sec * SR))
        seg = s[max(0, -at):][: max(0, len(buf) - max(0, at))]
        buf[max(0, at) : max(0, at) + len(seg)] += seg
        mouths.append(mouth_levels(s, sr, FPS, 0))
    return buf, mouths


def work(sid: str) -> str:
    from build_all import load  # noqa: PLC0415
    from poe2tube.video.timeline import write_wav  # noqa: PLC0415

    t0 = time.time()
    slides = load()
    k = next(i for i, s in enumerate(slides) if s.id == sid)
    sl = slides[k]
    starts = sl.starts()
    from anim_lib import OUT, voice  # noqa: PLC0415

    src = OUT / f"{sid}.mp4"
    n = int(FPS * sl.dur())
    # 台詞の行 = (話す人, 字, 始まりの秒)。先出しの絵 (pre) は、頭に前の絵の最後の台詞の残りを持つ (声と字幕と口を続ける)
    lines = [(who, text, starts[i]) for i, (who, text, _) in enumerate(sl.lines)]
    rows = [(str(r["wav"]), starts[i]) for i, r in enumerate(voice()[sid])]
    if sl.pre > 0 and k > 0:
        pv = slides[k - 1]
        back = pv.starts()[-2] - int(FPS * pv.dur()) / FPS  # 前の絵の最後の台詞の始まり (この絵の頭から、負の秒。前の絵のコマ数で切った所から)
        lines.insert(0, (pv.lines[-1][0], pv.lines[-1][1], back))
        rows.insert(0, (str(voice()[pv.id][-1]["wav"]), back))
    audio, mouths = slide_audio(rows, n)
    write_wav(WORK / f"{sid}.wav", audio, SR)
    from sfx import events  # noqa: PLC0415

    se = events("".join(sl.parts), starts, bool(sl.head), sl.scales())
    (WORK / f"{sid}.se.json").write_text(json.dumps(se), encoding="utf-8")
    dec = subprocess.Popen(
        ["ffmpeg", "-loglevel", "error", "-i", str(src), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE, creationflags=NOWIN)
    enc = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-c:v", "h264_nvenc", "-preset", "p5", "-cq", "19", "-pix_fmt", "yuv420p",
         str(WORK / f"{sid}.mp4")],
        stdin=subprocess.PIPE, creationflags=NOWIN)
    assert dec.stdout is not None and enc.stdin is not None
    cache: dict[tuple[int, int, int], tuple[np.ndarray, np.ndarray, int]] = {}
    frame_bytes = W * H * 3
    last = None
    for k in range(n):
        raw = dec.stdout.read(frame_bytes)
        if len(raw) == frame_bytes:
            last = raw
        if last is None:
            raise RuntimeError(f"{sid}: 絵が読めない")
        t = k / FPS
        li = max(0, sum(1 for ln in lines if ln[2] <= t) - 1)
        who, text, t_li = lines[li]
        mk = int(round((t - t_li) * FPS))
        mouth = mouths[li][mk] if 0 <= mk < len(mouths[li]) else 0
        tp = telop_parts(text)
        prog = (t - t_li) / max(0.1, len(mouths[li]) / FPS)  # 声の進み (0〜1)
        pi, done = 0, len(tp[0])  # 声の進みで何番目の字幕か
        while pi < len(tp) - 1 and prog * len(text) >= done:
            pi += 1
            done += len(tp[pi])
        key = (li, pi, mouth)
        if key not in cache:
            cache[key] = overlay(SPEAKER[who], tp[pi], mouth)
        rgb, al, top = cache[key]
        fr = np.frombuffer(last, dtype=np.uint8).reshape(H, W, 3).copy()
        part = fr[top:].astype(np.float32)
        fr[top:] = (part * (1 - al) + rgb * al).astype(np.uint8)
        enc.stdin.write(fr.tobytes())
    enc.stdin.close()
    enc.wait()
    dec.kill()
    if enc.returncode:
        raise RuntimeError(f"{sid}: 書き出しが {enc.returncode} で止まった")
    return f"重ね {sid} 済み ({time.time() - t0:.0f} 秒、{n / FPS:.1f} 秒の絵)"


def se_clip(name: str) -> np.ndarray:
    """効果音 1 つ (video/assets/se/se_<name>.mp3) を、鳴っている所の RMS が SE_REF_DB になるようそろえ、
    SE_DB をかけた物。長い物は SE_MAX 秒で切り、終わりをフェードアウト。"""
    from poe2tube.audio.mix import decode  # noqa: PLC0415

    a = decode(ROOT / "video" / "assets" / "se" / f"se_{name}.mp3", SR)[: int(SE_MAX * SR)].copy()
    fade = min(len(a), int(0.4 * SR))
    if len(a) >= int(SE_MAX * SR):
        a[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    act = a[np.abs(a) > 0.01]
    rms = float(np.sqrt(np.mean(act**2))) if len(act) else 1.0
    return a * (10 ** (SE_REF_DB / 20) / rms) * 10 ** (SE_DB / 20)


def join(ids: list[str], stem: str = STEM) -> Path:
    from poe2tube.video.timeline import read_wav, write_wav  # noqa: PLC0415

    lst = WORK / "list.txt"
    lst.write_text("".join(f"file '{(WORK / f'{i}.mp4').as_posix()}'\n" for i in ids), encoding="utf-8")
    import poe2tube.audio.mix as mixmod  # noqa: PLC0415
    from poe2tube.audio.mix import SoundEvent, mix  # noqa: PLC0415

    mixmod.loop_to = seamless_loop  # この作品だけ: BGM のつなぎ目の無音を消す (共有の mix.py は変えない)
    from poe2tube.config.settings import get_settings  # noqa: PLC0415

    voices, evs, t = [], [], 0.0
    for i in ids:
        v = read_wav(WORK / f"{i}.wav")[0]
        evs += [SoundEvent(at=t + at, kind=k) for at, k in json.loads((WORK / f"{i}.se.json").read_text(encoding="utf-8"))]
        voices.append(v)
        t += len(v) / SR
    write_wav(WORK / "voice.wav", np.concatenate(voices), SR)
    s = get_settings()  # BGM と SE の音量は前の動画と同じ (bgm -34 dB、声の間は下げる)
    mix(WORK / "voice.wav", WORK / "all.wav", s.bgm, [], s.bgm_gain_db, SE_DB)
    track = read_wav(WORK / "all.wav")[0].copy()
    from sfx import pick, thin  # noqa: PLC0415

    kept = pick(thin([(e.at, e.kind) for e in evs]))
    log(f"SE: 候補 {len(evs)} → {len(kept)} 回 (見出しだけ・3 秒に 1 回): " + " ".join(f"{a:.0f}s {n[4:]}" for a, n in kept))
    for ev_at, ev_name in kept:
        clip = se_clip(ev_name)
        at = int(ev_at * SR)
        n = max(0, min(len(clip), len(track) - at))
        track[at : at + n] += clip[:n]
    track *= min(1.0, 0.98 / max(1e-9, float(np.abs(track).max())))
    write_wav(WORK / "all.wav", track, SR)
    out = OUTDIR / (f"{stem}-check.mp4" if LOW else f"{stem}.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-i", str(WORK / "all.wav"), "-c:v", "copy", "-c:a", "aac", "-b:a", "128k" if LOW else "192k",
                    "-shortest", str(out)], check=True, creationflags=NOWIN)
    if LOW or SHORT:
        return out
    phone = OUTDIR / f"{stem}_phone.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-hwaccel", "cuda", "-i", str(out), "-vf", "scale=-2:480",
                    "-c:v", "h264_nvenc", "-preset", "p5", "-cq", "32", "-c:a", "aac", "-b:a", "64k", str(phone)],
                   check=True, creationflags=NOWIN)
    return out


def main() -> None:
    from build_all import load  # noqa: PLC0415

    args = sys.argv[1:]
    jobs = int(args[args.index("--jobs") + 1]) if "--jobs" in args else 4
    pre = [a for a in args if not a.startswith("--") and not a.isdigit()]
    WORK.mkdir(parents=True, exist_ok=True)
    all_ids = [s.id for s in load()]
    ids = [i for i in all_ids if not pre or any(i.startswith(p) for p in pre)]
    if "--join-only" not in args:
        log(f"重ね始め: {len(ids)} 枚 ({jobs} 並列)")
        with ProcessPoolExecutor(jobs) as ex:
            futs = {ex.submit(work, i): i for i in ids}
            for f in as_completed(futs):
                try:
                    log(f.result())
                except Exception as e:  # noqa: BLE001
                    log(f"エラー {futs[f]}: {type(e).__name__} {str(e)[:150]}")
    stem = STEM if not pre else STEM + "-ch" + "_".join(p.rstrip("-") for p in pre)
    out = join(ids, stem)
    log(f"済み: 1 本にした {out}")


if __name__ == "__main__":
    main()
