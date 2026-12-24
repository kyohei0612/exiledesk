"""章 8 まとめ (script-ch8.md、8 行)。言う事 = 七つのお話はどれもボスを倒したが、まだ終わっていないお話も多い。
七つの表 → 終わっていない 3 つ → 感想 → 宣伝 (エグザイルデスク・概要欄・記事は準備中) → またね。
宣伝の作りは endgame-contents/slides_12.py の写し。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chip, scene, slides_of

S = slides_of("8")
PURP, MIST, FLAME = "#9a6ad0", "#a8b8d8", "#ff9a4a"

TABLE = [("アビス", PURP), ("ブリーチ", FLAME), ("デリリウム", MIST), ("リチュアル", GREEN),
         ("エクスペディション", BLUE), ("アッツィリの神殿", RED), ("コンカラーズ", GOLD)]
LEFT = [("クーラマク 目覚めつつある", PURP), ("チャユラ 人を支配しようとしている", FLAME), ("サイラス まだ眠っているだけ", RED)]


def light(c: str) -> str:
    return "#fff" if c in (PURP, RED, BLUE) else "#111"


S8_TABLE = S("8-01-table", "まとめ", 1, 2, lambda w: [
    scene("ziggarautencampment", dim=0.82),
    *[chip(name, 160 + (i // 4) * 520, 220 + (i % 4) * 120, c, size=44, fg=light(c), L=0, o=0.1 + i * 0.25, se="plaque" if i == 0 else None)
      for i, (name, c) in enumerate(TABLE)],
    *[chip(name, 1160, 260 + i * 130, c, size=38, fg=light(c), L=1, o=w(1, name.split()[0], -0.3)) for i, (name, c) in enumerate(LEFT)]])

S8_THINK = S("8-02-think", "感想", 3, 3, lambda w: [
    scene("ziggarautencampment", dim=0.82),
    chip("続きが楽しみ！", 160, 260, GREEN, size=48, L=0, o=0.1),
    box("鴉の欺く者が 元は男の子だった所に<br>一番びっくり", 160, 420, 1300, color=PINK, size=48, L=0, o=w(0, "鴉の", -0.3), se="plaque")])


def ad(L: int, o: float, se: str | None = "plaque") -> str:
    return box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
               sub="クラフトシミュレーター", L=L, o=o, se=se)


S8_AD = S("8-03-ad", "", 4, 6, lambda w: [
    ad(0, 0.3),
    chip("装備づくりのクラフトを無料で試せる", 560, 520, GREEN, size=44, L=1, o=w(1, "無料で", -0.3)),
    chip("概要欄のリンクから", 740, 640, GREEN, size=44, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事 準備中", 640, 760, PINK, size=40, L=2, o=0.1)])

S8_END = S("8-04-end", "", 7, 8, lambda w: [
    ad(0, 0.0, se="none"),
    chip("それじゃあまたね", 560, 560, PINK, size=48, L=0, o=0.2),
    chip("またなのだ！", 1040, 560, GREEN, size=48, L=1, o=0.1, se="plaque")])

SLIDES = [S8_TABLE, S8_THINK, S8_AD, S8_END]

from fit import fit  # noqa: E402

fit(SLIDES, {})
