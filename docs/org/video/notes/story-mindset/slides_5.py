"""章 5 締め (script-ch5.md、11 行)。めたんの気持ち (前置きつき)・ExileDesk の宣伝・記事は「準備中」の一言だけ (URL なし)。"""

from kit import GOLD, GREEN, PINK, RED, P, big, chip, core, slides_of

S = slides_of("5")
GREY = "#8a7a66"

# --- 1〜3 行: まとめ → 芯の一言 ---
S5_SUM = S("5-01-sum", "今日のまとめ", 1, 3, lambda w: [
    chip("ストーリーは手ごわい", 330, 250, RED, fg="#fff", size=46, L=0, o=w(0, "ストーリー", -0.2)),
    chip("本番はエンドゲーム", 1080, 250, GREEN, size=46, L=0, o=w(0, "本番", -0.2)),
    core(310, 390, 1300, size=60, L=1, o=w(1, "参考", -0.4), fx="zoom", se="plaque")])

# --- 4〜5 行: めたんの気持ち ---
S5_HEART = S("5-02-heart", "", 4, 5, lambda w: [
    chip("ここからは私の気持ち", 720, 230, GREY, fg="#fff", size=44, L=0, o=0.3),
    big("遊ぶ人が多いほど、もっと楽しくなる", 210, 380, 1500, size=64, L=0, o=w(0, "遊ぶ人", -0.2), fx="fade"),
    big("<span style='color:#ff8fc8'>長く遊んでほしい</span>", 360, 530, 1200, size=110, L=0, o=w(0, "長く遊んで", -0.3), fx="up", se="plaque")])

AD = ('<div style="width:1100px;text-align:center;border:6px solid #ffd36b;border-radius:26px;background:rgba(24,18,10,.94);'
      'box-shadow:0 0 0 4px #0b0807,0 0 60px #ffd36b88;padding:30px 20px">'
      '<div class=serif style="font-size:100px;font-weight:900;color:#ffe27a;letter-spacing:4px;line-height:1.1">ExileDesk</div>'
      '<div class=serif style="font-size:50px;font-weight:900;color:#f0e2bd;margin-top:14px">無料のクラフトシミュレーター (自作)</div>'
      '<div style="font-size:44px;font-weight:700;color:#7fb2ff;margin-top:14px">exiledesk.com</div></div>')

# --- 6〜9 行: 宣伝・記事は準備中 ---
S5_AD = S("5-03-ad", "宣伝を少しだけ", 6, 9, lambda w: [
    P(AD, 410, 240, L=0, o=1.1, fx="fade", d=0.6, se="treasure"),
    chip("本番の前に、試し打ち", 1180, 600, GREEN, size=42, L=0, o=w(0, "試し打ち", -0.3)),
    chip("概要欄のリンクから", 330, 600, GOLD, size=42, L=1, o=0.2),
    chip("初心者向けの記事も 準備中", 700, 740, PINK, size=44, L=2, o=w(2, "記事", -0.3))])

# --- 10〜11 行: また 1.0 の世界で ---
S5_BYE = S("5-04-bye", "", 10, 11, lambda w: [
    big("また <span style='color:#e0503a'>1.0</span> の世界で", 160, 330, 1600, size=120, L=0, o=0.3, fx="down", se="title")])

SLIDES = [S5_SUM, S5_HEART, S5_AD, S5_BYE]
