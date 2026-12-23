"""章 6 1.0 のリーグ Conquerors of Wraeclast — 最後の砦 (script-ch6.md、20 行)。言う事は 1 つ: 最後の砦を足場に三つの城とセヴィラを倒し、
サイラスの目覚めを遅らせた。でもサイラスはまだ眠っているだけ。
ヴァリック (アクト 1 のオガムから) → 本筋のオリアナと魔獣のあと (league-read.md 3 節) → 兵の住む場所 → クエスト「サイラスの君主」・ジッグラトの東の城 ＝ 最後の砦 →
大災害のあとで三人の将軍が争う (名前は出さない) → 三つの城 → アルテアと暁の十字軍 → サングアー ＝ 血を集める闇の一族 → サイラス ＝ その王 →
家来のセヴィラ → 印章指輪 → キーのボス セヴィラ (3 段、README 13) → 集めた血は全て駄目 → 任務は終わっていない → アヴェラを探しに → クエスト完了 → まとめ。
セヴィラの絵 (724x321 の翼を広げた横長) は face の fit="center/contain" で札に全部入れ、札も横長 (w 600・h 280) にする。サイラスは絵が無いので影絵の札。"""

from kit import cast_strip, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, game, quote, recap, row, scene, slides_of, who_box

S = slides_of("6")
VAREK, ALTHEA = "league_varek", "league_althea"
SEV = "video-endgame/bosses/eg_Sevira.jpg"


def sevira(x: int, y: int, desc: str = "", **kw) -> str:
    """セヴィラの絵 (横長の翼を切らないよう contain で全部入れる)。"""
    return face("", "セヴィラ", desc, x, y, w=600, h=280, file=SEV, color=RED, fit="center/contain", **kw)


CAST6 = [(VAREK, "ヴァリック", "アクト 1 からの<br>仲間", GOLD), (f"png/poe2_{ALTHEA}.png", "アルテア", "暁の十字軍", GREEN), (SEV, "セヴィラ", "サイラスの<br>家来", RED)]
S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "最後の砦", "1.0 のリーグ Conquerors of Wraeclast", GOLD))

S6_VAREK = S("6-01-varek", "ヴァリック", 2, 4, lambda w: [*cast_strip(CAST6),
    scene("ziggarautencampment", dim=0.74),
    face(VAREK, "ヴァリック", "", 160, 220, w=300, h=200, color=GOLD, L=0, o=1.0, se="plaque"),
    quote("オリアナと魔獣の狂気を<br>終わらせてくれた君に感謝しなければな", "ヴァリック", 520, 220, 1240, size=44, L=1, o=w(1, "オリアナ", -0.4)),
    chip("本筋のあと", 160, 530, GOLD, size=40, L=1, o=w(1, "本筋のあと", -0.3)),
    quote("立て直す場所。再編成する場所。生きていく場所だ。", "ヴァリック", 520, 480, 1240, size=42, L=2, o=w(2, "立て直す", -0.4))])

S6_BASTION = S("6-02-bastion", "最後の砦", 5, 7, lambda w: [
    scene("castleloadingscreen", dim=0.74),
    game("クエスト「サイラスの君主」。町のジッグラトの東の、捨てられた城を取る", 160, 220, 1600, size=40,
         quote="最後の砦を手に入れろ。ジッグラトの東にある放棄された城だ。", L=0, o=1.0, se="plaque"),
    box("最後の砦", 160, 450, 900, color=GOLD, size=56, sub="建て直して、ヴァリックたちの新しいすみかに", L=1, o=w(1, "最後の砦", -0.3)),
    chip("めでたしめでたし？", 160, 680, PINK, size=42, L=2, o=0.2)])

S6_WAR = S("6-03-war", "三人の将軍", 8, 9, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    box("大災害のあとのレイクラストで、三人の将軍が争い始めた", 160, 220, 1600, color=RED, size=46, sub="人もさらっている", L=0, o=1.0, se="plaque"),
    chip("レイクラスト ＝ この国", 160, 410, GOLD, size=40, L=0, o=max(1.0, w(0, "レイクラスト", -0.3))),
    quote("レイクラストの民はもう充分苦しんだ。", "ヴァリック", 160, 520, 900, size=44, L=1, o=w(1, "レイクラストの民", -0.4)),
    game("三つの城を攻めて、城の主を倒す", 1100, 520, 660, size=36, L=1, o=w(1, "ゲームでは", -0.3))])

S6_ALTHEA = S("6-04-althea", "暁の十字軍", 10, 11, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    face(ALTHEA, "アルテア", "暁の十字軍", 160, 220, w=300, h=220, color=GREEN, L=0, o=max(1.0, w(0, "アルテア", -0.3)), se="plaque"),
    box("十字軍 ＝ 同じ目的で戦う人の集まり", 520, 220, 1240, color=GREEN, size=44, L=0, o=w(0, "十字軍 ＝", -0.3)),
    quote("我々はサングアーを狩るためだけに存在している。", "アルテア", 520, 380, 1240, size=44, L=1, o=w(1, "我々は", -0.4)),
    chip("サングアー ＝ 血を集める闇の一族", 520, 580, RED, fg="#fff", size=42, L=1, o=w(1, "サングアー ＝", -0.3))])

S6_SILAS = S("6-05-silas", "ロード・サイラス", 12, 13, lambda w: [
    scene("castleloadingscreen", dim=0.82),
    quote("ロード・サイラスがレイクラストに<br>復活することを阻止するために。", "アルテア", 160, 220, 1100, size=46, L=0, o=max(1.0, w(0, "目的は", -0.4)), se="plaque"),
    who_box("サイラス", "サングアーの王", 1360, 220, w=380, h=220, color=RED, L=0, o=w(0, "サイラス ＝", -0.3)),
    chip("サイラス ＝ サングアーの王", 160, 490, GOLD, size=42, L=0, o=w(0, "サイラス ＝", -0.2)),
    chip("起こそうとしているのは、だれ？", 160, 620, PINK, size=42, L=1, o=0.2)])

S6_SEVIRA = S("6-06-sevira", "セヴィラ", 14, 15, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    sevira(160, 220, desc="サイラスの家来", L=0, o=1.0, se="plaque"),
    chip("血を集めて、主のサイラスを起こそうとしている", 800, 250, RED, fg="#fff", size=40, L=0, o=max(1.0, w(0, "血を集めて", -0.3))),
    chip("印章指輪 ＝ 聖域のかぎになる指輪", 800, 380, GOLD, size=40, L=1, o=w(1, "印章指輪 ＝", -0.3)),
    game("セヴィラの印章指輪を三つそろえ → 「サングアの聖域」へ", 160, 650, 1600, size=38, quote="サングアの聖域に移動しろ", L=1, o=w(1, "ゲームでは", -0.3))])

S6_BOSS = S("6-07-boss", "ボス セヴィラ", 16, 17, lambda w: [
    scene("castleloadingscreen", dim=0.82),
    sevira(160, 250, desc="ボス", L=0, o=1.0, se="plaque"),
    row("誰？", "サイラスの君主、セヴィラ<br>「我が血管には千の命が流れている！」", 250, GOLD, x=800, w=960, L=0, o=max(1.0, w(0, "ボスは", -0.3))),
    row("なぜ戦う？", "サイラスを起こさせないため", 460, RED, x=800, w=960, L=0, o=w(0, "戦うのは", -0.3)),
    row("倒すと", "集めた血は全て駄目になった<br>目覚めは最初からやり直し", 670, GREEN, x=800, w=960, L=1, o=w(1, "倒すと", -0.3))])

S6_NOTOVER = S("6-08-notover", "まだ眠っているだけ", 18, 19, lambda w: [
    scene("castleloadingscreen", dim=0.82),
    chip("サイラスはもう起きない？", 160, 220, PINK, size=42, L=0, o=1.0),
    quote("我々の任務は終わっていない。", "アルテア", 160, 330, 900, size=48, L=1, o=w(1, "我々の任務", -0.4), se="plaque"),
    face(ALTHEA, "アルテア", "", 1200, 330, w=300, h=200, color=GREEN, L=1, o=w(1, "アルテアは", -0.3)),
    box("サイラスは、まだ眠っているだけ", 160, 560, 1000, color=RED, size=46, L=1, o=w(1, "まだ眠って", -0.3))])

S6_SUM = S("6-09-sum", "", 20, 20, lambda w: [recap("セヴィラを倒して、サイラスの目覚めは遅らせた<br>でもサイラスは、まだ眠っているだけ", L=0, o=0.6)])

SLIDES = [S6_DOOR, S6_VAREK, S6_BASTION, S6_WAR, S6_ALTHEA, S6_SILAS, S6_SEVIRA, S6_BOSS, S6_NOTOVER, S6_SUM]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {"6-00-door": None})
