"""絵の部品を作る道具 (P・card・ic・lock・note など)。アイコンはリポの物だけ。"""

from __future__ import annotations

import base64
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[5]
SEARCH = [
    ROOT / "video/assets/icons_hd/{k}.png",
    ROOT / "video/assets/icons/{k}.png",
    ROOT / "public/base-art/{k}.webp",
    ROOT / "public/rune-art/{k}.webp",
    ROOT / "public/skill-art/{k}.webp",
    ROOT / "public/unique-art/{k}.webp",
    ROOT / "video/output/{k}.png",
]


@lru_cache(maxsize=None)
def ic_uri(key: str) -> str:
    for pat in SEARCH:
        p = Path(str(pat).format(k=key))
        if p.exists():
            mime = "image/webp" if p.suffix == ".webp" else "image/png"
            return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()
    raise FileNotFoundError(key)


def ic(key: str, size: int, x: int, y: int, **kw) -> str:
    """アイコン 1 つ (部品)。kw は P と同じ (L・o・fx など)。"""
    return P(f'<img class=ic alt="{key}" src="{ic_uri(key)}" style="width:{size}px;height:{size}px;object-fit:contain">', x, y, **kw)


def P(inner: str, x: int, y: int, w: int | None = None, *, L: int | None = None, o: float = 0.0, t: float | None = None,
      fx: str = "pop", d: float = 0.7, out_L: int | None = None, out_o: float = 0.0, to: float | None = None,
      cls: str = "", style: str = "", pulse: bool = False, se: str | None = None, ok: str | None = None) -> str:
    """部品: 行 L の o 秒後 (または絶対 t 秒) に fx で出る。out_L/to で消える。se = 効果音の種類 (sfx.py、"none" で無音)。
    ok = わざと他の部品に重ねる物の印と訳 (光る枠・薄める幕・打ち消し線など)。重なりの見張り (check_overlap.py) が外す。"""
    at = f'data-t="{t}"' if t is not None else f'data-l="{L}" data-o="{o}"'
    outs = ""
    if out_L is not None:
        outs = f' data-ol="{out_L}" data-oo="{out_o}"'
    elif to is not None:
        outs = f' data-to="{to}"'
    ww = f"width:{w}px;" if w else ""
    pu = " data-pulse" if pulse else ""
    pu += f' data-se="{se}"' if se else ""
    pu += f' data-ok="{ok}"' if ok else ""
    return f'<div class="abs {cls}" style="left:{x}px;top:{y}px;{ww}{style}" data-fx="{fx}" data-d="{d}" {at}{outs}{pu}>{inner}</div>'


def lock(size: int = 90) -> str:
    """金属の錠 (自作の SVG)。"""
    return (
        f'<svg width="{size}" height="{size * 1.2:.0f}" viewBox="0 0 100 120">'
        '<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d98a"/><stop offset=".5" stop-color="#b8893a"/><stop offset="1" stop-color="#6a4a16"/></linearGradient>'
        '<linearGradient id="sg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa0a6"/><stop offset=".5" stop-color="#e8ecef"/><stop offset="1" stop-color="#6b7075"/></linearGradient></defs>'
        '<path d="M26 54 V36 a24 24 0 0 1 48 0 V54" fill="none" stroke="url(#sg)" stroke-width="12" stroke-linecap="round"/>'
        '<rect x="12" y="52" width="76" height="60" rx="10" fill="url(#lg)" stroke="#2a1c08" stroke-width="4"/>'
        '<rect x="18" y="58" width="64" height="48" rx="7" fill="none" stroke="#ffe9a8" stroke-opacity=".5" stroke-width="2"/>'
        '<circle cx="50" cy="78" r="9" fill="#1a1006"/><rect x="46" y="82" width="8" height="18" rx="3" fill="#1a1006"/></svg>'
    )


def chest(size: int = 200) -> str:
    """宝物庫の宝箱 (自作の SVG。アイコンがリポに無いので)。"""
    return (
        f'<svg width="{size}" height="{size * 0.8:.0f}" viewBox="0 0 200 160" style="filter:drop-shadow(0 0 26px rgba(255,200,90,.55))">'
        '<defs><linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a2b"/><stop offset="1" stop-color="#4a2c12"/></linearGradient>'
        '<linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".5" stop-color="#d4a640"/><stop offset="1" stop-color="#7a5418"/></linearGradient>'
        '<radialGradient id="gl" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="#fff2b0"/><stop offset="1" stop-color="#ffcc55" stop-opacity="0"/></radialGradient></defs>'
        '<ellipse cx="100" cy="60" rx="90" ry="50" fill="url(#gl)"/>'
        '<path d="M18 70 Q100 8 182 70 Z" fill="url(#wd)" stroke="#2a1608" stroke-width="5"/>'
        '<rect x="18" y="68" width="164" height="82" rx="6" fill="url(#wd)" stroke="#2a1608" stroke-width="5"/>'
        '<rect x="40" y="30" width="16" height="120" fill="url(#gd)"/><rect x="144" y="30" width="16" height="120" fill="url(#gd)"/>'
        '<rect x="18" y="64" width="164" height="12" fill="url(#gd)"/>'
        '<rect x="84" y="70" width="32" height="40" rx="5" fill="url(#gd)" stroke="#2a1608" stroke-width="3"/>'
        '<circle cx="100" cy="86" r="6" fill="#2a1608"/></svg>'
    )


def anvil(size: int = 300) -> str:
    """鍛冶の台 (金床。リフォージングベンチの代わりの自作 SVG)。"""
    return (
        f'<svg width="{size}" height="{size * 0.7:.0f}" viewBox="0 0 200 140" style="filter:drop-shadow(0 0 24px rgba(255,140,60,.5))">'
        '<defs><linearGradient id="av" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa0a6"/><stop offset=".5" stop-color="#4b5056"/><stop offset="1" stop-color="#25282c"/></linearGradient></defs>'
        '<path d="M10 20 H150 Q190 22 196 40 Q170 44 150 48 V60 Q120 66 112 84 H88 Q80 66 50 60 V48 Q20 44 10 20 Z" fill="url(#av)" stroke="#111" stroke-width="4"/>'
        '<rect x="70" y="84" width="60" height="22" fill="url(#av)" stroke="#111" stroke-width="4"/>'
        '<path d="M40 136 L70 106 H130 L160 136 Z" fill="url(#av)" stroke="#111" stroke-width="4"/>'
        '<rect x="14" y="18" width="134" height="6" fill="#ffb060" opacity=".8"/></svg>'
    )


def mark(size: int = 56, color: str = "#e0503a", text: str = "印") -> str:
    """MOD の行に付く印 (フォージマーク・ブラッドマーク)。"""
    return (f'<div class=serif style="width:{size}px;height:{size}px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6,{color} 45%,#300 120%);'
            f'box-shadow:0 0 22px {color};display:flex;align-items:center;justify-content:center;font-size:{int(size * .55)}px;font-weight:900;color:#fff">{text}</div>')


def mystery(size: int = 200) -> str:
    """アイコンが無い物の「？」の影絵 (自作)。"""
    return (
        f'<div style="width:{size}px;height:{size}px;border:5px solid #8a7340;background:radial-gradient(#3a2f18,#120d09);'
        f'transform:rotate(45deg);box-shadow:0 0 40px rgba(224,178,91,.5);display:flex;align-items:center;justify-content:center">'
        f'<span style="transform:rotate(-45deg);font-size:{int(size * .65)}px;font-weight:900;color:#e0b25b;font-family:serif">?</span></div>'
    )


def card(name: str, rows: list, x: int, y: int, w: int = 700, *, old: bool = False, tag: str | None = None, **kw) -> str:
    """装備の札。rows の 1 つ = (文, 色 m/g/w/d/r) か dict(swap=...)。
    swap: {'old': (文, 色), 'new': (文, 色), 'L': 行, 'o': 秒, 'lock': bool}"""
    body = ""
    for r in rows:
        if isinstance(r, dict):
            L, o = r["L"], r.get("o", 0.0)
            ot, oc = r["old"]
            nt, nc = r["new"]
            lk = ""
            fr = "fr" if r.get("lock", True) or r.get("fr") else "ov"
            if r.get("lock"):
                lk = f'<span class=abs data-fx="down" data-l="{L}" data-o="{o + 0.9}" style="right:18px;top:-6px">{lock(64)}</span>'
            body += (
                f'<div class=slot><div class="mod {oc}" data-fx="break" data-l="{L}" data-o="{o}">{ot}</div>'
                f'<div class="mod {nc} {fr}" data-fx="pop" data-l="{L}" data-o="{o + 0.75}">{nt}{lk}</div></div>'
            )
        else:
            txt, c = r[0], r[1]
            extra = ""
            if len(r) > 2:  # (文, 色, L, o) 行ごとに出す
                extra = f' data-fx="left" data-d="0.5" data-l="{r[2]}" data-o="{r[3] if len(r) > 3 else 0}"'
            body += f'<div class="mod {c}"{extra}>{txt}</div>'
    tg = f'<span class="tag{" now" if tag == "今" else ""}">{tag}</span>' if tag else ""
    return P(f'<div class="item{" old" if old else ""}" style="position:relative;width:{w}px">{tg}<div class=nm>{name}</div>{body}</div>', x, y, **kw)


def note(text: str, **kw) -> str:
    """青い点線の枠 (分からない所)。"""
    return P(f'<div class=unk>{text}</div>', 120, kw.pop("y", 905), 1680, **kw)


def cap(text: str, x: int, y: int, w: int = 800, **kw) -> str:
    return P(f'<div class=cap>{text}</div>', x, y, w, **kw)


def big(text: str, x: int, y: int, w: int = 800, **kw) -> str:
    return P(f'<div class=big>{text}</div>', x, y, w, **kw)


def src(n: str) -> str:
    return f'<div class=src>出どころ: パッチノート {n}</div>'


def arrow(x: int, y: int, **kw) -> str:
    return P('<div class=arrow>→</div>', x, y, **kw)


def plq(text: str, x: int, y: int, w: int | None = None, num: str = "", **kw) -> str:
    n = f"<b>{num}</b>" if num else ""
    return P(f'<div class=plq>{n}{text}</div>', x, y, w, **kw)


def struck(text: str, pad: int = 14, **kw) -> str:
    """字に打ち消し線を引く (札・行の中に入れる。線は字の箱の高さの真ん中、オーナー 12-08「ズレてる」)。"""
    line = P("", -pad, 0, style=f"top:50%;margin-top:-1px;width:calc(100% + {pad * 2}px);height:8px;"
             "background:#e0503a;box-shadow:0 0 14px #e0503a", **{"fx": "wipe", "se": "miss", **kw})
    return f'<span style="position:relative;display:inline-block;line-height:1">{text}{line}</span>'


def door(n: str, title: str, sub: str, icons: list[str] | None = None) -> list[str]:
    """章の扉の部品 (head 無しの Slide に入れる)。"""
    parts = [
        P(f'<div class=door><div class=n>{n}</div><div class=t>{title}</div><div class=s>{sub}</div></div>', 0, 0, 1920,
          t=0.2, fx="zoom", d=0.9, style="height:860px", se="chapter")
    ]
    for i, k in enumerate(icons or []):
        n = len(icons or [])
        parts.append(ic(k, 150, 960 - 75 - (n - 1) * 135 + i * 270, 690, t=1.0 + i * 0.12, fx="pop", d=0.5))  # 100tech: spin は題字の上を通るので pop (重なりの見張り)  # 字幕に隠れない高さ。短い台詞 (1 秒ほど) の扉でも出切る
    return parts


def xmark(x: int, y: int, w: int, h: int, **kw) -> str:
    """前の動きの最後に打つ大きな赤い × (打たれて止まる)。"""
    kw.setdefault("fx", "zoom")
    kw.setdefault("d", 0.45)
    kw.setdefault("se", "miss")
    size = int(min(w, h) * 0.95)
    return P(f'<div style="width:{w}px;height:{h}px;display:flex;align-items:center;justify-content:center;font-size:{size}px;'
             f'font-weight:900;color:#e03a2a;line-height:1;text-shadow:0 0 40px #8a1a10,0 6px 0 #000;font-family:sans-serif">✕</div>', x, y, **kw)
