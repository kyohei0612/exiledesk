"""章 7 まとめ・本筋とのつながり・感想 (script-ch7.md、18 行)。言う事は 1 つ: 六つのリーグのお話は、どれもボスを倒して終わったが、
チャユラの次の手・鴉を変えた化け物・アヴェラの行方のなぞが残っている。
六つのお話の表 → 本筋とのつながり (大災害・神々・アビサルと先人) → 残ったなぞ → 感想 → 宣伝 (エグザイルデスク・概要欄・記事は準備中) → あいさつ。次回予告はしない。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chip, face, quote, row, scene, slides_of

S = slides_of("7")
PURP = "#9a6ad0"
DORY, RAVEN = "act_4_doryani", "endgame_childtangmazu"
SIX = [("ブリーチ", "ゼシュトを倒したが、夢見人の正体はチャユラ", PURP), ("デリリウム", "鴉の欺く者は、元は兎を追う男の子", BLUE),
       ("リチュアル", "霧の王とボダックを倒し、イーファの魂を休ませた", GREEN), ("エクスペディション", "オルロスと異形を倒し、トリスケリオンの炎を取り戻した", GOLD),
       ("アッツィリの神殿", "赤き女王を倒したが、大災害は止められなかった", RED), ("最後の砦", "セヴィラを倒し、サイラスの目覚めを遅らせた", PINK)]

S7_SIX1 = S("7-01-six1", "全体のまとめ (1〜3)", 1, 3, lambda w: [  # 1 枚は 3 行まで。六つの表は 3 つずつ 2 枚に分ける
    scene("ziggarautencampment", dim=0.82),
    chip("エンドゲームの、六つのリーグのお話", 160, 220, GOLD, size=38, L=0, o=1.0, se="plaque"),
    *[row(label, text, 340 + i * 150, c, x=160, w=1600, L=i, o=1.0 if i == 0 else 0.3) for i, (label, text, c) in enumerate(SIX[:3])]])

S7_SIX2 = S("7-02-six2", "全体のまとめ (4〜6)", 4, 6, lambda w: [
    scene("ziggarautencampment", dim=0.82),
    *[row(label, text, 340 + i * 150, c, x=160, w=1600, L=i, o=1.0 if i == 0 else 0.3) for i, (label, text, c) in enumerate(SIX[3:])]])

S7_CATA = S("7-03-cataclysm", "本筋とのつながり ① 大災害", 7, 8, lambda w: [
    scene("act3sacrifice", dim=0.8),
    chip("本筋とつながる所は？", 160, 220, PINK, size=42, L=0, o=1.0),
    box("大災害", 160, 340, 600, color=RED, size=56, sub="どちらも、大災害でこわれた", L=1, o=w(1, "大災害よ", -0.3), se="plaque"),
    chip("昔のヴァール帝国", 820, 360, RED, fg="#fff", size=42, L=1, o=w(1, "昔の", -0.3)),
    chip("本筋のあとのレイクラスト", 820, 480, GOLD, size=42, L=1, o=w(1, "本筋のあと", -0.3))])

S7_GODS = S("7-04-gods", "本筋とのつながり ② 神々とアビサル", 9, 10, lambda w: [
    scene("ziggarautencampment", dim=0.82),
    face(RAVEN, "鴉", "人の子から<br>神のような者に", 160, 220, w=300, h=200, color=BLUE, L=0, o=1.0, se="plaque"),
    chip("リチュアルには、女神の三姉妹", 520, 240, GREEN, size=42, L=0, o=max(1.0, w(0, "女神の三姉妹", -0.3))),
    quote("先人たちと匹敵していた", "ドリヤニ (前の動画のアビサルについて)", 520, 400, 860, size=46, L=1, o=w(1, "先人たちと", -0.4)),
    chip("先人 ＝ 本筋の大昔の人たち", 520, 640, GOLD, size=42, L=1, o=w(1, "先人 ＝", -0.3)),
    face(DORY, "ドリヤニ", "", 1440, 400, w=300, h=180, color=PURP, L=1, o=w(1, "ドリヤニ", -0.3))])

S7_LEFT = S("7-05-left", "残ったなぞと感想", 11, 13, lambda w: [
    scene("ziggarautencampment", dim=0.82),
    chip("チャユラの次の手", 160, 220, PURP, fg="#fff", size=38, L=0, o=max(1.0, w(0, "チャユラ", -0.3)), se="plaque"),
    chip("鴉を変えた化け物", 560, 220, BLUE, size=38, L=0, o=max(1.0, w(0, "鴉を", -0.3))),
    chip("アヴェラの行方", 960, 220, PINK, size=38, L=0, o=max(1.0, w(0, "アヴェラ", -0.3))),
    chip("文には、まだ答えが無い", 1320, 220, GOLD, size=38, L=0, o=w(0, "文には", -0.3)),
    face(RAVEN, "鴉", "", 160, 360, w=240, h=120, color=BLUE, L=1, o=w(1, "鴉の欺く者", -0.3)),
    chip("ずんだもん: 鴉の欺く者が元は男の子で、一番びっくり", 440, 390, GREEN, size=40, L=1, o=w(1, "鴉の欺く者", -0.3)),
    face(DORY, "ドリヤニ", "", 160, 560, w=240, h=120, color=PURP, L=2, o=w(2, "ドリヤニ", -0.3)),
    chip("めたん: 大災害の日に挑み続けるドリヤニに、ぐっときた", 440, 590, PURP, fg="#fff", size=40, L=2, o=w(2, "大災害の日", -0.3))])

S7_AD = S("7-06-ad", "", 14, 18, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S7_SIX1, S7_SIX2, S7_CATA, S7_GODS, S7_LEFT, S7_AD]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
from fit import fit  # noqa: E402

fit(SLIDES, {})
