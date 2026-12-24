"""章 12 寄り道・まとめ (script-ch12.md、12 行、12-24 エンドゲームのコンテンツを全部ざっと。12-24 に試練の章が 10 に入り 12 へずれた)。
言う事 = アトラスのマスター 3 人の頼みと、全部のまとめ。
アトラスマスター 3 人 (肖像 + 頼み) → まとめの表 (章 3〜11 のコンテンツの名前、台詞の並びどおり) → 同じ流れ → 宣伝 → またね。
宣伝は短い 1 本 (story-endgame-short の slides_7) と同じ作り。1 枚 = 3 行までなので、宣伝の札は終わりの絵 (11〜12 行) にもそのまま残す。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, scene, slides_of

S = slides_of("12")
PURP, MIST, FLAME = "#9a6ad0", "#a8b8d8", "#ff9a4a"
DORY, JADO, HILDA = "act_4_doryani", "png/poe2_interlude_djinnordermember.png", "png/poe2_interlude_hilda.png"

S12_DOOR = S("12-00-door", "", 1, 1, lambda w: chdoor("12", "アトラスマスターとまとめ", "", GOLD))

S12_MASTERS = S("12-01-masters", "アトラスマスター", 2, 4, lambda w: [
    scene("ziggarautencampment", dim=0.78),
    face(DORY, "ドリヤニ", "", 160, 220, w=480, h=230, color=PURP, L=0, o=1.0, se="plaque"),
    face("", "ジャド", "", 720, 220, w=480, h=230, file=JADO, color=GOLD, L=0, o=max(1.0, w(0, "ジャド", -0.3))),
    face("", "ヒルダ", "", 1280, 220, w=480, h=230, file=HILDA, color=GREEN, L=0, o=max(1.0, w(0, "ヒルダ", -0.3))),
    box("特別なマップで<br>危ない道具を取り戻す", 720, 600, 480, color=GOLD, size=36, L=1, o=w(1, "特別な", -0.3)),
    box("四体の大きな獣を<br>狩る", 1280, 600, 480, color=GREEN, size=36, L=1, o=w(1, "四体の", -0.3)),
    box("穢れの源を<br>倒す", 160, 600, 480, color=PURP, size=36, L=1, o=w(1, "穢れの源", -0.3))])

# まとめの表 = 章 3〜11 のコンテンツの名前 (台詞の並びどおり、左の列から 5 つずつ)
TABLE = [("マップと塔", GOLD), ("アビス", PURP), ("神殿", RED), ("ブリーチ", FLAME), ("デリリウム", MIST),
         ("リチュアル", GREEN), ("エクスペディション", BLUE), ("コンカラーズ", RED), ("試練", PINK), ("アービター", FLAME)]
S12_TABLE = S("12-02-table", "まとめ", 5, 5, lambda w: [
    scene("atlasloadingscreen", dim=0.82),
    *[chip(name, 260 + (i // 5) * 720, 210 + (i % 5) * 130, c, size=48,
           fg="#fff" if c in (PURP, RED, BLUE) else "#111", L=0, o=max(1.0, w(0, name, -0.3)), se="plaque" if i == 0 else None)
      for i, (name, c) in enumerate(TABLE)]])

FLOW = [("マップで出会う", BLUE), ("拠点で頼まれる", GREEN), ("鍵を集める", GOLD), ("最後にボス", RED)]
S12_FLOW = S("12-03-flow", "同じ流れ", 6, 8, lambda w: [
    scene("ziggarautencampment", dim=0.82),
    *[chip(name, 160 + i * 440, 240, c, size=40, fg="#fff" if c in (BLUE, RED) else "#111", L=0, o=max(1.0, w(0, name, -0.3)), fx="fade") for i, (name, c) in enumerate(FLOW)],
    *[arrow(510 + i * 440, 236, sym="→", size=56, L=0, o=max(1.0, w(0, FLOW[i + 1][0], -0.4)), fx="fade") for i in range(3)],
    box("部屋を自分で組める神殿が、一番おもしろい", 160, 440, 1400, color=PINK, size=46, L=1, o=w(1, "部屋を", -0.3), se="plaque"),
    chip("好きなコンテンツから、遊んでみるのだ！", 160, 680, GREEN, size=46, L=2, o=0.2)])


def ad(L: int, o: float, se: str | None = "plaque") -> str:
    return box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
               sub="クラフトシミュレーター", L=L, o=o, se=se)


S12_AD = S("12-04-ad", "", 9, 10, lambda w: [
    ad(0, 0.3),
    chip("装備づくりのクラフトを無料で試せる", 560, 520, GREEN, size=44, L=1, o=w(1, "無料で", -0.3)),
    chip("概要欄のリンクから", 740, 640, GREEN, size=44, L=1, o=w(1, "概要欄", -0.3))])

S12_END = S("12-05-end", "", 11, 12, lambda w: [
    ad(0, 0.0, se="none"),
    chip("それじゃあまたね", 560, 560, PINK, size=48, L=0, o=0.2),
    chip("またなのだ！", 1040, 560, GREEN, size=48, L=1, o=0.1, se="plaque")])

SLIDES = [S12_DOOR, S12_MASTERS, S12_TABLE, S12_FLOW, S12_AD, S12_END]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"12-00-door": 0.3})
