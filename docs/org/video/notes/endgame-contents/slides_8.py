"""章 8 エクスペディション (script-ch8.md、8 行、12-24 エンドゲームのコンテンツを全部ざっと)。言う事 = 爆薬で掘ってアーティファクトを集め、ログブックの先で異形と戦う。
カルグール人のお墓 (爆破して掘り起こす) → 拠点 キングスマーチの廃墟 (探検隊 = ダニグの肖像) → アーティファクトと異国のコイン (商人 = ログの肖像)
→ ログブック → ボス 異形 (隕石の跡 = fallenstar) → お話をひと言「カルグールのために！」。
アーティファクト・異国のコインのアイコンはリポに無いので札だけ (名前はジンのデータ currency-hover-ja.json の n で照らした)。横長の異形は fit="center/contain"。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, scene, slides_of, stamp

S = slides_of("8")
ROG, DANNIG = "act_4_act4rog", "act_4_act4dannig"
ABER = "video-endgame/bosses/eg_Aberration.jpg"  # 横長 713x588
DIG = "act3forestexpedition"

S8_DOOR = S("8-00-door", "", 1, 1, lambda w: chdoor("8", "エクスペディション", "Expedition", BLUE))

S8_DIG = S("8-01-dig", "エクスペディション", 2, 2, lambda w: [
    scene(DIG, dim=0.74),
    box("大昔のカルグール人のお墓", 160, 230, 1000, color=BLUE, size=54, L=0, o=1.0, se="plaque"),
    chip("爆薬をつないで", 160, 480, RED, fg="#fff", size=46, L=0, o=max(1.0, w(0, "爆薬", -0.3))),
    arrow(620, 465, L=0, o=w(0, "地面を", -0.5)),
    chip("地面を爆破して", 780, 480, RED, fg="#fff", size=46, L=0, o=w(0, "地面を", -0.3)),
    chip("宝と敵を掘り起こす", 160, 640, GOLD, size=48, L=0, o=w(0, "宝と敵", -0.3))])

S8_CAMP = S("8-02-camp", "拠点は「キングスマーチの廃墟」", 3, 3, lambda w: [
    scene(DIG, dim=0.78),
    face(DANNIG, "カルグールの探検隊", "", 160, 220, w=460, h=360, color=BLUE, L=0, o=1.0, se="plaque"),
    box("キングスマーチの廃墟", 720, 240, 820, color=GOLD, size=56, sub="拠点", L=0, o=1.0),
    chip("カルグールの探検隊と一緒に進む", 720, 520, BLUE, fg="#fff", size=44, L=0, o=max(1.0, w(0, "探検隊", -0.3)))])

S8_ART = S("8-03-artifact", "アーティファクトと異国のコイン", 4, 4, lambda w: [
    scene(DIG, dim=0.8),
    box("アーティファクト", 160, 230, 560, color=GOLD, size=52, L=0, o=1.0, se="plaque"),
    box("異国のコイン", 160, 430, 560, color=GOLD, size=52, L=0, o=max(1.0, w(0, "異国", -0.3))),
    arrow(780, 360, L=0, o=w(0, "探検隊の", -0.5)),
    face(ROG, "探検隊の商人", "", 940, 220, w=440, h=330, color=BLUE, L=0, o=w(0, "探検隊の", -0.3)),
    chip("品を取り替える", 940, 700, GREEN, size=46, L=0, o=w(0, "品を", -0.3))])

S8_LOG = S("8-04-logbook", "ログブック", 5, 5, lambda w: [
    scene(DIG, dim=0.8),
    box("ログブック", 160, 260, 480, color=BLUE, size=56, L=0, o=1.0, se="plaque"),
    arrow(690, 275, L=0, o=max(1.0, w(0, "グランド", -0.5))),
    box("グランドエクスペディション", 850, 260, 900, color=GOLD, size=56, L=0, o=max(1.0, w(0, "グランド", -0.3))),
    chip("島を巡れる", 850, 520, GREEN, size=48, L=0, o=w(0, "島を", -0.3))])

S8_BOSS = S("8-05-boss", "ボス 異形", 6, 7, lambda w: [
    scene("fallenstar", dim=0.8),
    face("", "異形", "", 160, 220, w=620, h=440, file=ABER, color=RED, fit="center/contain", L=1, o=w(1, "異形", -0.3), se="plaque"),
    chip("ログブックごとのボス四体", 860, 240, BLUE, fg="#fff", size=44, L=1, o=w(1, "ログブック", -0.3)),
    chip("鍛え直した鍵", 860, 380, GOLD, size=44, L=1, o=w(1, "鍛え直した", -0.3)),
    chip("隕石の跡", 860, 520, PINK, size=44, L=1, o=w(1, "隕石の跡", -0.3)),
    chip("ボスはだれなのだ？", 860, 660, GREEN, size=44, L=0, o=0.1)])  # ブラック 12-24 の 2: 1 行目の問いに札

S8_STORY = S("8-06-story", "お話をひと言", 8, 8, lambda w: [
    scene("fallenstar", dim=0.82),
    face("", "異形", "", 160, 220, w=460, h=380, file=ABER, color=RED, fit="center/contain", L=0, o=1.0),
    chip("空から落ちた隕石と穢れから生まれた物", 700, 260, RED, fg="#fff", size=42, L=0, o=max(1.0, w(0, "空から", -0.3)), se="plaque"),
    stamp("カルグールのために！", 760, 500, size=60, color=GREEN, L=0, o=w(0, "カルグールの", -0.1))])

SLIDES = [S8_DOOR, S8_DIG, S8_CAMP, S8_ART, S8_LOG, S8_BOSS, S8_STORY]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"8-00-door": 0.3})
