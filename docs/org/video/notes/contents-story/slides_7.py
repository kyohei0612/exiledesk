"""章 7 コンカラーズ・オブ・レイクラスト — 最後の砦 (script-ch7.md、18 行)。言う事 = セヴィラを倒して、サイラスの目覚めを遅らせた。
ヴァリックと最後の砦 → 三人の将軍 → 暁の十字軍のアルテア → サイラス → ボス セヴィラ → 倒すと → アヴェラ → まとめ。
元 = story-endgame4/slides_6.py を縮めた (ゲームでは の札は外した)。キーのボス = セヴィラ (三つの城の将軍は名前を出さない)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, row, scene, slides_of, stamp, who_box

S = slides_of("7")
PURP = "#9a6ad0"
VAREK, ALTHEA = "league_varek", "league_althea"
SEV = "video-endgame/bosses/eg_Sevira.jpg"

S7_DOOR = S("7-00-door", "", 1, 1, lambda w: chdoor("7", "コンカラーズ・オブ・レイクラスト", "最後の砦", RED))

S7_VAREK = S("7-01-varek", "ヴァリックと最後の砦", 2, 4, lambda w: [
    scene("castleloadingscreen", dim=0.74),
    face(VAREK, "ヴァリック", "", 160, 220, w=300, h=300, color=GOLD, L=0, o=0.1, se="plaque"),
    chip("アクト 1 のオガムから 一緒に戦ってきた", 520, 240, GOLD, size=40, L=0, o=w(0, "オガム", -0.3)),
    quote("オリアナと魔獣の狂気を終わらせてくれた<br>君に感謝しなければな", "ヴァリック", 520, 350, 1300, size=42, L=1, o=w(1, "オリアナ", -0.4)),
    chip("本筋のあとのお話", 520, 620, BLUE, fg="#fff", size=40, L=1, o=w(1, "本筋のあと", -0.3)),
    box("最後の砦 ＝ 捨てられた城を すみかに", 520, 720, 1000, color=GOLD, size=44, L=2, o=w(2, "最後の砦", -0.3))])

S7_WAR = S("7-02-war", "三人の将軍", 5, 7, lambda w: [
    scene("castleloadingscreen", dim=0.78),
    chip("何が起きる？", 160, 220, PINK, size=44, L=0, o=0.1),
    box("三人の将軍が 争い始めた", 160, 330, 1000, color=RED, size=48, L=1, o=w(1, "三人の将軍", -0.3), se="plaque"),
    chip("人も さらっている", 160, 480, RED, fg="#fff", size=40, L=1, o=w(1, "さらって", -0.3)),
    quote("レイクラストの民はもう充分苦しんだ。", "ヴァリック", 160, 600, 1100, size=46, L=2, o=w(2, "レイクラストの民", -0.4)),
    chip("三つの城を攻める", 1320, 630, GOLD, size=40, L=2, o=w(2, "三つの城", -0.3))])

S7_ALTHEA = S("7-03-althea", "暁の十字軍", 8, 9, lambda w: [
    scene("castleloadingscreen", dim=0.78),
    face(ALTHEA, "アルテア", "", 160, 220, w=300, h=280, color=GOLD, L=0, o=0.1, se="plaque"),
    chip("暁の十字軍", 520, 240, GOLD, size=40, L=0, o=w(0, "暁の", -0.3)),
    chip("十字軍 ＝ 同じ目的で戦う人の集まり", 520, 350, BLUE, fg="#fff", size=40, L=0, o=w(0, "十字軍 ＝", -0.3)),
    quote("我々はサングアーを狩るためだけに存在している。", "アルテア", 520, 460, 1300, size=42, L=1, o=w(1, "我々は", -0.4)),
    chip("サングアー ＝ 血を集める闇の一族", 520, 650, RED, fg="#fff", size=40, L=1, o=w(1, "サングアー ＝", -0.3))])

S7_SILAS = S("7-04-silas", "サイラス", 10, 11, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    who_box("サイラス", "サングアーの王", 160, 220, w=300, h=260, color=PURP, L=0, o=0.1),
    quote("ロード・サイラスがレイクラストに<br>復活することを阻止するために。", "アルテア", 520, 240, 1200, size=44, L=0, o=w(0, "ロード", -0.4)),
    chip("ボスは、だれ？", 520, 540, PINK, size=44, L=1, o=0.1)])

S7_BOSS = S("7-05-boss", "ボス サイラスの君主、セヴィラ", 12, 13, lambda w: [
    scene("castleloadingscreen", dim=0.84),
    face("", "サイラスの君主、セヴィラ", "ボス", 160, 240, w=600, h=280, file=SEV, color=RED, fit="center/contain", L=0, o=0.1, se="plaque"),
    row("誰？", "サイラスの家来<br>血を集めて 主を起こそうとしている", 240, GOLD, x=800, w=980, L=0, o=w(0, "家来", -0.3)),
    row("なぜ戦う？", "サイラスを起こさせない", 450, RED, x=800, w=980, L=1, o=w(1, "起こさせない", -0.3)),
    quote("我が血管には千の命が流れている！", "セヴィラ", 800, 620, 980, size=42, L=1, o=w(1, "我が血管", -0.4))])

S7_WIN = S("7-06-win", "倒すと", 14, 16, lambda w: [
    scene("castleloadingscreen", dim=0.82),
    chip("倒すと、どうなる？", 160, 220, PINK, size=44, L=0, o=0.1),
    quote("セヴィラが奴を目覚めさせるために集めた血は全て駄目になった。<br>最初からやり直しだ。", "アルテア", 160, 330, 1600, size=42, L=1, o=w(1, "セヴィラが", -0.4)),
    quote("我々の任務は終わっていない。", "アルテア", 160, 600, 900, size=46, L=2, o=w(2, "我々の", -0.4)),
    chip("サイラスは まだ眠っているだけ", 1100, 630, PURP, fg="#fff", size=40, L=2, o=w(2, "まだ眠って", -0.3))])

S7_AVERA = S("7-07-avera", "アヴェラ", 17, 17, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    chip("十字軍は 行方の分からないアヴェラを探しに", 160, 300, GOLD, size=44, L=0, o=0.1),
    stamp("クエスト完了", 1200, 470, size=60, color=GREEN, L=0, o=w(0, "完了", 0.0))])

S7_SUM = S("7-08-sum", "", 18, 18, lambda w: [recap("セヴィラを倒して<br>サイラスの目覚めを遅らせた", L=0, o=0.3)])

SLIDES = [S7_DOOR, S7_VAREK, S7_WAR, S7_ALTHEA, S7_SILAS, S7_BOSS, S7_WIN, S7_AVERA, S7_SUM]

from fit import fit  # noqa: E402

fit(SLIDES, {"7-00-door": 0.2})
