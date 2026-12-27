"""PoE2 1.0.0 パッチノート クラフト編: 動く絵の土台 (背景・動きの部品・書き出し)。

絵 1 枚 = Slide (台詞の行 + 部品)。部品は「どの行の何秒後に、どう出るか」を data-* で持つ。
1 コマずつ Web Animations を止めて Playwright (Chrome) で撮り、ffmpeg で mp4 (1920x1080 30fps) にする。
出どころはパッチノートだけ。アイコンはリポの物だけ (anim_kit.ic)。
"""

from __future__ import annotations

import json
import os
import re
import subprocess
from dataclasses import dataclass, field
from functools import cache
from pathlib import Path

HERE = Path(__file__).parent
LOW = os.environ.get("V683_LOW") == "1"  # 確認用 = 960x540 で撮る (オーナー 12-08。1080p は全章の OK の後にまとめて)
SHORT = os.environ.get("V683_SHORT") == "1"  # ショート (縦 1080x1920、slides_short.py)。絵・声・重ねの置き場を分ける
VW, VH = (1080, 1920) if SHORT else (1920, 1080)
OUT = HERE / (("img_short" if SHORT else "img") + ("_low" if LOW else ""))
VOICE = HERE / ("voice_short.json" if SHORT else "voice.json")
FPS = 30
GAP = 0.25  # 台詞と台詞の間 (秒)。アクト 2 v2 で 0.5 (オーナー 12-16「字が滑る」)、アクト 3 で 0.25 に戻す (オーナー 12-17「空白と点が多い」)
HEAD = 0.1  # 絵の頭から最初の台詞まで (秒)。継ぎ目の無音は HEAD + tail + 声の前後の息 (0.4 秒まで、オーナー 12-08)


@cache
def voice() -> dict[str, list[dict[str, object]]]:
    """voice.py が作った {絵の id: [{wav, sec, spoken}...]}。無ければ空。"""
    return json.loads(VOICE.read_text(encoding="utf-8")) if VOICE.exists() else {}


def at_word(sid: str, line: int, text: str, word: str, lead: float = 0.0) -> float:
    """台詞 text (行 line) の中で word が読まれる頃の秒 (行の頭から)。声の長さ × 字の位置の割合で見積もる。
    声がまだ無ければ 6.7 字/秒で見積もる。lead 秒だけ早める・遅らせる。"""
    v = voice().get(sid)
    sec = float(v[line]["sec"]) if v and line < len(v) else len(text) / 6.7 + 0.4
    i = text.find(word)
    if i < 0:
        raise ValueError(f"{sid} 行 {line}: 「{word}」が台詞に無い")
    return round(max(0.0, sec * i / len(text) + lead), 2)


@dataclass
class Slide:
    id: str
    ch: str  # 章の名前 (左上の小さい字)
    head: str  # 見出し (HTML 可)。"" なら無し
    lines: list[tuple[str, str, str]]  # (話す人, 台詞, この行で出る物・動き)
    parts: list[str] = field(default_factory=list)
    tail: float = 0.1  # 最後の台詞の後の余白 (秒)
    pre: float = 0.0  # 前の絵の最後の台詞の途中から、この絵を先に出す秒 (声の置き場は変えない。kit.fit が決める)
    cut: float = 0.0  # 次の絵が pre で先に出るぶん、この絵の終わりを切る秒 (= 次の絵の pre)
    still_at: float | None = None
    still_line: tuple[int, float] | None = None  # 止めた 1 枚 = (行, 秒後)

    def starts(self) -> list[float]:
        """行の始まりの秒。voice.json があれば声の長さ + 間、無ければ文字数 ÷ 6.7。
        部品の出切りは待たない (声より長い行は scales で部品の動きを速める)。"""
        t, out = HEAD + self.pre, []
        for i in range(len(self.lines)):
            out.append(t)
            t += self.talk(i)
        out.append(t)  # 末尾 (最後の間を含む)
        return out

    def talk(self, i: int) -> float:
        v = voice().get(self.id)
        if v and len(v) != len(self.lines):  # 台本の行が変わった後の古い声 (作り直すまで字数で見積もる)
            v = None
        text = self.lines[i][1]
        return float(v[i]["sec"]) + GAP if v else max(1.8, len(text) / 6.7 + 0.4)

    def scales(self) -> list[float]:
        """行ごとの部品の時刻の縮め率 (1 = そのまま)。部品が声の間に出切るようにする。"""
        out = []
        for i in range(len(self.lines)):
            end = self.parts_end(i)
            out.append(round(min(1.0, self.talk(i) / end), 3) if end > 0 else 1.0)
        return out

    def parts_end(self, line: int) -> float:
        """行 line の頭から、その行で出る部品が出切るまでの秒。"""
        ends = [float(o) + 0.9 for o in re.findall(rf'data-l="{line}" data-o="([-\d.]+)"', "".join(self.parts))]
        ends += [float(o) + 0.5 for o in re.findall(rf'data-ol="{line}" data-oo="([-\d.]+)"', "".join(self.parts))]
        return max(ends, default=0.0)

    def dur(self) -> float:
        return self.starts()[-1] - GAP + self.tail - self.cut


CSS = """
*{box-sizing:border-box;margin:0;padding:0}
body{word-break:auto-phrase;width:1920px;height:1080px;overflow:hidden;position:relative;color:#e8dcc0;font-family:"Noto Sans JP","Yu Gothic UI",sans-serif;background:#0b0807}
.serif,.h,.ch,.nm,.tag,.big,.cap,.unk,.door .t,.plq{font-family:"Noto Serif JP","Yu Mincho",serif}
#stone{position:absolute;inset:0;
background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 35%,rgba(0,0,0,.85) 100%),
url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .35  0 0 0 .5 0'/></filter><rect width='600' height='600' filter='url(%23n)' opacity='.55'/></svg>"),
url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='1920' height='1080'><filter id='m'><feTurbulence type='fractalNoise' baseFrequency='.004 .008' numOctaves='4' seed='9' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .22  0 0 0 0 .16  0 0 0 0 .11  0 0 0 .9 -.25'/></filter><rect width='1920' height='1080' filter='url(%23m)'/></svg>"),
linear-gradient(135deg,#1b1511,#0e0a08 60%,#17100c);
background-size:auto,600px 600px,1920px 1080px,auto;background-repeat:no-repeat,repeat,no-repeat,no-repeat}
#glow{position:absolute;left:-150px;top:-50px;width:1300px;height:1300px;border-radius:50%;background:radial-gradient(circle,rgba(190,110,40,.25),rgba(190,110,40,0) 60%)}
.frame{position:absolute;inset:22px;border:3px solid #8a7340;box-shadow:inset 0 0 0 9px #0b0807,inset 0 0 0 11px #5e4e2b}
.cn{position:absolute;width:64px;height:64px;color:#c9a95a;font-size:60px;line-height:64px;text-align:center;text-shadow:0 0 12px #000}
.p{position:absolute;border-radius:50%;background:#ff7a3a;box-shadow:0 0 12px 4px rgba(255,90,30,.6)}
.abs{position:absolute}
.ch{position:absolute;z-index:3;left:100px;top:56px;font-size:32px;font-weight:700;color:#b08d45;letter-spacing:6px}
.h{position:absolute;z-index:3;left:100px;top:100px;font-size:72px;font-weight:900;line-height:1.2;color:#f0e2bd;text-shadow:0 3px 0 #000,0 0 30px rgba(200,120,40,.45)}
.h em,.big em{font-style:normal;color:#e0503a}
.item{position:absolute;border:4px solid #7a6535;background:linear-gradient(#1a1410,#0d0a08);padding:0 0 18px;box-shadow:0 0 0 3px #0b0807,0 0 0 5px #4a3d22,0 0 60px rgba(0,0,0,.9)}
.item.old{filter:saturate(.35) brightness(.8)}
.nm{font-size:40px;font-weight:900;color:#ffe27a;text-align:center;padding:16px 0 14px;letter-spacing:3px;background:linear-gradient(#3a2f18,#211a0e);border-bottom:3px solid #7a6535}
.mod{position:relative;margin:0 22px;height:88px;border-bottom:1px solid #3a3022;font-size:40px;font-weight:700;display:flex;align-items:center;padding:0 6px;color:#8f90ff}
.mod.g{color:#ffd36b}.mod.w{color:#e8dcc0}.mod.d{color:#6f675b}.mod.r{color:#ff7a6a;background:rgba(120,30,20,.35)}
.mod.fr{position:absolute;left:-6px;top:0;width:calc(100% + 12px);margin:0;background:linear-gradient(90deg,#5a3d10,#a8802a);color:#fff4cc;border:3px solid #ffd777;box-shadow:0 0 40px #d9a441;padding:0 24px}
.mod.ov{position:absolute;left:0;top:0;width:100%;margin:0;background:#14100b}
.slot{position:relative;height:88px;margin:0 22px}.slot .mod{margin:0;width:100%}
.tag{position:absolute;left:24px;top:-30px;font-size:34px;font-weight:900;padding:2px 28px;border:3px solid #0b0807;color:#fff;background:#6e665a}
.tag.now{background:#c0392b}
.big{font-size:66px;font-weight:900;line-height:1.4;text-shadow:0 3px 0 #000,0 0 24px rgba(0,0,0,.9)}
.big b{color:#ffd36b}
.cap{font-size:54px;line-height:1.45;font-weight:900;color:#f0c060;border-left:8px solid #a8261a;padding-left:26px;text-shadow:0 3px 0 #000}
.unk{text-align:center;font-size:40px;font-weight:700;color:#a9c4ea;border:3px solid #4a6a9a;outline:2px solid #1d2c44;outline-offset:5px;padding:18px 24px;background:rgba(25,40,70,.6)}
.plq{background:linear-gradient(#2a2114,#14100b);border:3px solid #8a7340;box-shadow:0 0 0 3px #0b0807,0 0 24px #000;padding:16px 26px;font-size:42px;font-weight:900;color:#f0e2bd}
.plq b{color:#e0503a;margin-right:12px}
.arrow{font-size:110px;font-weight:900;color:#e0503a;text-shadow:0 0 24px rgba(224,80,58,.7);font-family:sans-serif}
.src{position:absolute;left:110px;bottom:38px;font-size:24px;color:#7d7060}
.door{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center}
.door .n{font-size:240px;font-weight:900;color:#c9a95a;line-height:1;text-shadow:0 0 60px rgba(217,164,65,.6);font-family:"Noto Serif JP",serif}
.door .t{font-size:110px;font-weight:900;margin-top:6px;color:#f0e2bd;text-shadow:0 4px 0 #000}
.door .s{font-size:46px;color:#b08d45;margin-top:22px;font-weight:700;letter-spacing:4px}
.chain{position:absolute;width:18px;background:repeating-linear-gradient(180deg,#b8964a 0 26px,#4a3a1c 26px 34px);border-radius:8px;box-shadow:0 0 10px #000}
.ic{filter:drop-shadow(0 0 22px rgba(224,178,91,.55))}
"""

if SHORT:  # 縦: 背景と粒の広さを 1080x1920 に、置かない枠 (short_layout、決まり 8) の内の上に「本編は関連動画から」の帯
    from short_layout import BANNER, CX  # noqa: PLC0415

    CSS = (CSS.replace("width:1920px;height:1080px", "width:1080px;height:1920px").replace("1920px 1080px", "1080px 1920px")
           .replace("width='1920' height='1080'", "width='1080' height='1920'"))
    CSS += (f".banner{{position:absolute;left:{CX}px;top:{BANNER[1]}px;transform:translateX(-50%);height:{BANNER[3] - BANNER[1]}px;"
            "padding:0 36px;border-radius:26px;background:linear-gradient(#a8261a,#6e170f);white-space:nowrap;"
            "color:#fff1d6;font-size:34px;font-weight:900;display:flex;align-items:center;justify-content:center;"
            "border:3px solid #c9a95a;z-index:5}")

BG = (
    "<div id=stone></div><div id=glow></div><div class=frame></div>"
    + "".join(f'<div class=cn style="{p}">◆</div>' for p in ("left:14px;top:14px", "right:14px;top:14px", "left:14px;bottom:14px", "right:14px;bottom:14px"))
    + ('<div class=banner>▶ 本編は関連動画から</div>' if SHORT else "")
)

JS = r"""
// 改行の整え (オーナー 12-09「改行足りなかったら文字小さくしたりね」)。動きを作る前の素の配置で測る。
// 文字の塊 (字を持つ一番近いブロック) ごとに、折り返しが <br> の数 + 1 行を超えるか、1〜2 字だけの行 (泣き別れ) があれば、
// 字を 2px ずつ小さくする (下限 = 元の 70%・22px)。折る所は body の word-break:auto-phrase (言葉の切れ目) に任せる。
const FIT_MIN=0.7;
const _blk=n=>{let b=n.parentElement;while(b&&getComputedStyle(b).display==='inline')b=b.parentElement;return b};
const _lines=b=>{const out=[];let bot=null,cur='';
 const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){if(_blk(n)!==b)continue;const t=n.textContent;
  for(let i=0;i<t.length;i++){if(!t[i].trim())continue;const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const q=r.getBoundingClientRect();
   if(!q.width&&!q.height)continue;
   const mid=(q.top+q.bottom)/2; // 字の真ん中が今の行の下より下なら次の行 (半角の括弧は箱が低いので上端では比べない)
   if(bot===null||mid>bot){if(bot!==null)out.push(cur);cur='';bot=q.bottom}else bot=Math.max(bot,q.bottom);
   cur+=t[i]}}
 if(cur)out.push(cur);return out};
const _bad=(b,ls)=>{const br=b.querySelectorAll('br').length;
 if(ls.length<=br+1)return ''; // <br> どおりの行は、短くてもわざと (「道 1」など)
 return ls.some(l=>l.length<=2)?'1〜2 字だけの行':'意図しない折り返し'};
const _blocks=()=>{const s=new Set();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){if(!n.textContent.trim()||n.parentElement.tagName==='SCRIPT')continue;const b=_blk(n);if(b&&b!==document.body)s.add(b)}return [...s]};
const _flat=f=>{const tf=[];document.querySelectorAll('[style*="transform"]').forEach(e=>{tf.push([e,e.style.transform]);e.style.transform='none'});
 const r=f();tf.forEach(([e,t])=>e.style.transform=t);return r};
_flat(()=>{for(const b of _blocks()){let fs=parseFloat(getComputedStyle(b).fontSize);const min=Math.max(22,fs*FIT_MIN);let ls=_lines(b);
 while(_bad(b,ls)&&fs-2>=min){fs-=2;b.style.fontSize=fs+'px';ls=_lines(b)}}});
// 見張り (check_overlap.py) が読む: 直し切れなかった塊
window.__fitReport=()=>_flat(()=>_blocks().map(b=>{const ls=_lines(b);const why=_bad(b,ls);if(!why)return null;
 const p=b.closest('[data-fx]');return {why,lines:ls,L:p&&p.dataset.l!==undefined?p.dataset.l:(p&&p.dataset.t!==undefined?'t'+p.dataset.t:'')}}).filter(Boolean));
const POP='cubic-bezier(.34,1.56,.64,1)',OUT='cubic-bezier(.16,1,.3,1)';
const FX={
 none:[{opacity:1},{opacity:1}], // 前の絵の続き: 出たまま (kit.still)
 pop:[{opacity:0,transform:'scale(.35)'},{opacity:1,transform:'none'}],
 left:[{opacity:0,transform:'translateX(-800px) rotate(-7deg)'},{opacity:1,transform:'none'}],
 right:[{opacity:0,transform:'translateX(800px) rotate(7deg)'},{opacity:1,transform:'none'}],
 up:[{opacity:0,transform:'translateY(90px)'},{opacity:1,transform:'none'}],
 down:[{opacity:0,transform:'translateY(-320px) scale(1.8)'},{opacity:1,transform:'none'}],
 fade:[{opacity:0},{opacity:1}],
 zoom:[{opacity:0,transform:'scale(2.2)'},{opacity:1,transform:'none'}],
 spin:[{opacity:0,transform:'translate(300px,-420px) scale(.2) rotate(220deg)'},{opacity:1,transform:'none'}],
 wipe:[{opacity:1,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0 0 0 0)'}],
 sweep:[{opacity:1,transform:'translateX(2000px)'},{opacity:1,transform:'translateX(-2000px)'}], // 章の色の帯が横切る (100tech の章の切り替わり)
 press:[{transform:'none'},{transform:'scale(.82)',offset:.35},{transform:'scale(1.1)',offset:.7},{transform:'none'}], // ボタンを押す (外の部品の中に入れる)
};
const A=(el,kf,t,d,ease,fill='both')=>{const a=el.animate(kf,{delay:t*1000,duration:d*1000,easing:ease,fill});a.pause();return a};
for(let i=0;i<46;i++){const d=document.createElement('div');d.className='p';const s=2+Math.random()*6;
 d.style.cssText+=`width:${s}px;height:${s}px;left:${Math.random()*innerWidth}px;top:0;opacity:0`;document.body.appendChild(d);
 const dur=6+Math.random()*6,off=Math.random()*dur;
 d.animate([{transform:`translateY(${innerHeight+20}px)`,opacity:0},{opacity:.9,offset:.2},{opacity:.7,offset:.8},{transform:'translateY(-60px)',opacity:0}],{duration:dur*1000,delay:-off*1000,iterations:Infinity}).pause();}
A(document.getElementById('glow'),[{transform:'scale(1)',opacity:.7},{transform:'scale(1.15)',opacity:1},{transform:'scale(1)',opacity:.7}],0,24,'ease-in-out');
const T=(e,k)=>e.dataset['t'+k]!==undefined?+e.dataset['t'+k]:(STARTS[+e.dataset['l'+k]]+(+e.dataset['o'+k]||0)*SC[+e.dataset['l'+k]]);
document.querySelectorAll('[data-fx]').forEach(e=>{
 const fx=e.dataset.fx,t=T(e,''),d=Math.max(0.3,+(e.dataset.d||0.7)*(e.dataset.l!==undefined&&e.dataset.l!=='None'?SC[+e.dataset.l]:1));
 if(fx==='move'){ // (gem-money) カーソルがオーブを持って (--dx,--dy) の所から今の所へ動いて来る。出てすぐ動き出す
  const cs=getComputedStyle(e),dx=parseFloat(cs.getPropertyValue('--dx'))||0,dy=parseFloat(cs.getPropertyValue('--dy'))||0;
  A(e,[{opacity:0,transform:`translate(${dx}px,${dy}px)`},{opacity:1,transform:`translate(${dx}px,${dy}px)`,offset:.12},{opacity:1,transform:'none'}],t,d,'cubic-bezier(.45,0,.25,1)');
 } else if(fx==='break'){ // 震えて薄く消える (赤い破片は出さない。オーナー 12-08「変な赤矢印」)
  A(e,[{transform:'translateX(0)',opacity:1},{transform:'translateX(-12px)',offset:.15},{transform:'translateX(12px)',offset:.3},{transform:'translateX(-8px)',offset:.45},
   {transform:'translateX(8px)',opacity:1,offset:.6},{transform:'translateX(0)',opacity:0,offset:1}],t,0.9,'linear','forwards');
 } else if(fx==='shake'){ // 揺れて出る (揺れだけだと出る前から見えてしまう → 先に薄く出す)
  A(e,[{opacity:0},{opacity:1}],t,0.2,'ease-out');
  A(e,[{transform:'translateX(0)'},{transform:'translateX(-12px)',offset:.2},{transform:'translateX(12px)',offset:.4},{transform:'translateX(-8px)',offset:.6},{transform:'translateX(0)'}],t,0.5,'linear','none');
 } else {
  A(e,FX[fx],t,d,fx==='fade'||fx==='wipe'?'ease-out':(['pop','down','zoom','spin'].includes(fx)?POP:OUT));
 }
 if(e.dataset.pulse!==undefined)A(e,[{filter:'brightness(1)'},{filter:'brightness(1.5)'},{filter:'brightness(1)'}],t+d,1.4,'ease-in-out','none').effect.updateTiming({iterations:Infinity});
 if(e.dataset.ol!==undefined||e.dataset.to!==undefined){const to=e.dataset.to!==undefined?+e.dataset.to:(STARTS[+e.dataset.ol]+(+e.dataset.oo||0)*SC[+e.dataset.ol]);
  A(e,e.closest('.slot')||e.classList.contains('fadeout')?[{opacity:1},{opacity:0}]:[{opacity:1},{opacity:0,transform:'translateX(-70px)'}],to,0.4,OUT,'forwards');} // 行の入れ替え (.slot) は横に滑らせない (カードの外に字の影が出る)
});
window.seek=(t)=>document.getAnimations().forEach(a=>{a.currentTime=t*1000});
"""


def slide_html(sl: Slide) -> str:
    """絵 1 枚の HTML (撮る時と重なりの見張り video/scripts/check_overlap.py で同じ物を使う)。"""
    starts = sl.starts()
    head = f'<div class=ch data-fx="fade" data-t="0.1">{sl.ch}</div>' if sl.ch else ""
    if sl.head:
        import re  # noqa: PLC0415

        n = len(re.sub(r"<[^>]+>", "", sl.head))
        fs = 72 if n <= 22 else (60 if n <= 27 else 50)
        pos = "width:1720px"
        if SHORT:  # 縦: 見出しは置かない枠の内の幅いっぱいに大きく (オーナー 12-08「動画のフォント優先」・12-09 の枠)
            from short_layout import HEAD_TOP, SW, X0  # noqa: PLC0415

            fs = 70 if n <= 11 else (64 if n <= 12 else 54)
            pos = f"left:{X0}px;top:{HEAD_TOP}px;width:{SW}px;text-align:center;white-space:nowrap"
        head += f'<div class=h style="font-size:{fs}px;{pos}" data-fx="down" data-t="0.2" data-d="0.8">{sl.head}</div>'
    return f"<html lang=ja><meta charset=utf-8><style>{CSS}</style><body>{BG}{head}{''.join(sl.parts)}<script>const STARTS={starts},SC={sl.scales()};{JS}</script></body></html>"


def render_slide(sl: Slide, fps: int = FPS) -> None:
    from playwright.sync_api import sync_playwright  # noqa: PLC0415

    OUT.mkdir(exist_ok=True)
    frames = OUT / f"_f_{sl.id}"
    frames.mkdir(exist_ok=True)
    starts = sl.starts()
    dur = sl.dur()
    html = slide_html(sl)
    n = int(fps * dur)
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome")
        pg = br.new_page(viewport={"width": VW, "height": VH}, device_scale_factor=0.5 if LOW else 1)
        pg.set_content(html)
        pg.wait_for_timeout(300)
        for i in range(n):
            pg.evaluate(f"seek({i / fps})")
            pg.screenshot(path=str(frames / f"f{i:04d}.jpg"), type="jpeg", quality=93)
        st = sl.still_at if sl.still_at is not None else (starts[sl.still_line[0]] + sl.still_line[1] if sl.still_line else dur - 0.4)
        pg.evaluate(f"seek({st})")
        pg.screenshot(path=str(OUT / f"{sl.id}-still.png"))
        br.close()
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", str(frames / "f%04d.jpg"),
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", str(OUT / f"{sl.id}.mp4")],
        check=True,
    )
    for f in frames.glob("*.jpg"):
        f.unlink()
    frames.rmdir()
