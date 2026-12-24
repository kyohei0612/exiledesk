"""章 9 コンカラーズ・オブ・レイクラスト (script-ch9.md、9 行、12-24 エンドゲームのコンテンツを全部ざっと)。言う事 = 1.0 のリーグ。軍を作ってお城を攻め、
フラクチャーの素材を集めてセヴィラと戦う。リーグ名は日本語のクライアントでも英語のまま (poe2db jp) なので、札に Conquerors of Wraeclast を小さく添える。
傭兵の頭ヴァリック → 最後の砦 → 部隊とミッション → 指揮官に預ける → 素材 (アイコン conq_*、名前は台詞に無いので出さない) → ボス セヴィラ → お話をひと言。
横長のセヴィラ (724x321) は fit="center/contain"。サイラスは絵が無いので影絵の札 (who_box)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, scene, slides_of, who_box
from anim_kit import ic

S = slides_of("9")
PURP = "#9a6ad0"
VAREK = "league_varek"
SEVIRA = "video-endgame/bosses/eg_Sevira.jpg"  # 横長 724x321
MATS = ["conq_CrimsonIron", "conq_ScarletHide", "conq_VermilionGold"]
EN = "<span style='font-size:40px;color:#b8a888'>Conquerors of Wraeclast</span>"

S9_DOOR = S("9-00-door", "", 1, 1, lambda w: chdoor("9", "コンカラーズ・オブ・レイクラスト", "Conquerors of Wraeclast", RED))

S9_LEAGUE = S("9-01-league", "コンカラーズ・オブ・レイクラスト", 2, 2, lambda w: [
    scene("castleloadingscreen", dim=0.74),
    face(VAREK, "傭兵の頭ヴァリック", "", 160, 220, w=460, h=360, color=GOLD, L=0, o=1.0, se="plaque"),
    box(f"コンカラーズ・オブ・レイクラスト<br>{EN}", 720, 230, 1000, color=RED, size=50, L=0, o=1.0),
    chip("軍を作って", 720, 520, GOLD, size=46, L=0, o=max(1.0, w(0, "軍を", -0.3))),
    arrow(1060, 505, L=0, o=w(0, "お城を", -0.5)),
    chip("お城を攻める", 1220, 520, RED, fg="#fff", size=46, L=0, o=w(0, "お城を", -0.3))])

S9_FORT = S("9-02-bastion", "拠点は「最後の砦」", 3, 3, lambda w: [
    scene("castleloadingscreen", dim=0.78),
    chip("アクト 1 から始まって", 160, 240, BLUE, fg="#fff", size=46, L=0, o=1.0),
    arrow(720, 240, L=0, o=max(1.0, w(0, "エンドゲーム", -0.5))),
    chip("エンドゲーム", 880, 240, GOLD, size=46, L=0, o=max(1.0, w(0, "エンドゲーム", -0.3))),
    box("最後の砦", 160, 420, 620, color=RED, size=66, sub="古いお城を拠点にする", L=0, o=w(0, "最後の砦", -0.3), se="plaque")])

S9_ARMY = S("9-03-army", "部隊とミッション", 4, 5, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    chip("ゴールドで部隊を雇って", 160, 230, GOLD, size=44, L=0, o=1.0, se="plaque"),
    arrow(750, 215, L=0, o=w(0, "戦場の", -0.5), fx="fade"),
    chip("戦場のミッションに送り出す", 880, 230, RED, fg="#fff", size=44, L=0, o=w(0, "戦場の", -0.3)),
    chip("指揮官に部隊とウェイストーンをあずける", 160, 420, BLUE, fg="#fff", size=44, L=1, o=w(1, "指揮官", -0.3)),
    ic("waystone", 130, 1180, 395, L=1, o=w(1, "ウェイストーン", -0.3)),
    chip("軍がマップを回って、報酬を集めてくれる", 160, 620, GREEN, size=44, L=1, o=w(1, "軍が", -0.3))])

S9_MATS = S("9-04-fracture", "フラクチャーモッド", 6, 7, lambda w: [
    scene("castleloadingscreen", dim=0.8),
    *[ic(k, 170, 200 + i * 230, 220, L=0, o=1.0 + i * 0.1) for i, k in enumerate(MATS)],
    chip("装備の選んだモッドを", 160, 470, GOLD, size=44, L=1, o=w(1, "装備の", -0.3)),
    arrow(680, 455, L=1, o=w(1, "変わらない", -0.5)),
    chip("変わらない「フラクチャーモッド」に", 840, 470, RED, fg="#fff", size=44, L=1, o=w(1, "変わらない", -0.3), se="plaque"),
    chip("クラフトでとても役に立つ", 160, 650, GREEN, size=48, L=1, o=w(1, "クラフトで", -0.3))])

S9_BOSS = S("9-05-boss", "ボス サイラスの君主、セヴィラ", 8, 8, lambda w: [
    scene("castleloadingscreen", dim=0.82),
    chip("三つのお城の城主と将軍たち", 160, 230, GOLD, size=44, L=0, o=1.0),
    face("", "サイラスの君主、セヴィラ", "最後は", 160, 350, w=900, h=280, file=SEVIRA, color=RED, fit="center/contain",
         L=0, o=max(1.0, w(0, "サイラスの", -0.3)), se="plaque")])

S9_STORY = S("9-06-story", "お話をひと言", 9, 9, lambda w: [
    scene("castleloadingscreen", dim=0.82),
    face("", "セヴィラ", "", 160, 220, w=560, h=260, file=SEVIRA, color=RED, fit="center/contain", L=0, o=1.0),
    who_box("闇の君主サイラス", "", 820, 220, w=420, h=260, color=PURP, L=0, o=max(1.0, w(0, "闇の君主", -0.3)), se="plaque"),
    chip("目覚めを遅らせただけ", 820, 640, PINK, size=48, L=0, o=w(0, "目覚めを", -0.3))])

SLIDES = [S9_DOOR, S9_LEAGUE, S9_FORT, S9_ARMY, S9_MATS, S9_BOSS, S9_STORY]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"9-00-door": 0.3})
