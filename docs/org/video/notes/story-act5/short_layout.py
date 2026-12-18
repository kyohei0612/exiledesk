"""ショート (縦 1080x1920) の置き場 = 決まり 8。置かない枠 SHORT_SAFE だけを決め、ほかの位置はそこから出す。

置かない枠 = スマホ (iPhone) の YouTube の文字・ボタンが乗る所 (オーナー 12-09「ショート工夫しないといけないのこうなるからなんよね
スマホiPhone下の字幕と色々被ってるでしょ」)。上 = 時計・戻る・検索・…、右 = いいね・コメント・保存・共有の列、
下 = 題・本編への案内・再生数・「動画を共有する」。左は iPhone の縦長の画面で切れる幅 (約 53px)。
12-09 の iPhone の絵 (100tech のショート) で測った所: 上のボタン y 238 まで・右の列 x 921 から (y 1100〜1750)・題の行 y 1567 から。
順は 12-08 のまま: 帯 → 見出し → 絵 (主役) → 字幕 (絵の下) → 2 人 (一番下、顔だけ)。
使う所: anim_lib.py (帯・見出し)・slides_short.py (Z の箱)・compose.py (字幕・2 人)・video/scripts/check_overlap.py --short (見張り)。
"""

VW, VH = 1080, 1920
SHORT_SAFE = {"top": 192, "right": 160, "bottom": 480, "left": 60}  # 置かない枠 (px)。上 10%・右 15%・下 25%・左は切れる幅

X0, X1 = SHORT_SAFE["left"], VW - SHORT_SAFE["right"]  # 置いてよい横 60〜920
Y0, Y1 = SHORT_SAFE["top"], VH - SHORT_SAFE["bottom"]  # 置いてよい縦 192〜1440
SW = X1 - X0  # 860
CX = (X0 + X1) // 2  # 490 (置いてよい所の真ん中。字幕・見出し・帯はここにそろえる)

BANNER = (X0, Y0, X1, Y0 + 52)  # 「▶ 本編は関連動画から」の帯 (真ん中の札。角の戻る・検索の下には字を置かない)
HEAD_TOP, HEAD_H = BANNER[3] + 8, 92  # 見出し y 252〜344 (幅 SW に 1 行)

TELOP = (X0, 1140, X1, 1360)  # 字幕 (高さの 59〜71%。オーナー 12-09「字幕は高さの 55〜70% あたり」)
NAME_H = 36  # 字幕の箱の上に出る名前の札のぶん

ZW, ZH = 720, 793  # 絵の部品を組む箱
PIC_TOP = HEAD_TOP + HEAD_H + 6  # 350
ZK = round((TELOP[1] - NAME_H - PIC_TOP) / ZH, 3)  # 0.951 (箱を縮めて見出しと字幕の間に収める)
PIC = (X0 + (SW - round(ZW * ZK)) // 2, PIC_TOP, X0 + (SW + round(ZW * ZK)) // 2, PIC_TOP + round(ZH * ZK))  # 絵の箱

CHAR_H, CHAR_TOP = 560, TELOP[3] + 12  # 2 人 (話す人の高さ、上端 y 1372、足は画面の外)。顔は y 1510 あたりまで (YouTube の題の行 1567 より上)、体は下の枠 (YouTube の字の後ろ)
CHAR_X = (X0, X1)  # めたんの左端・ずんだもんの右端 (右の列にかけない)
