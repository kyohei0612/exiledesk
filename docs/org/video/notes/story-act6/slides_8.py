"""章 8 魔獣とシンの最期・まとめ (script-ch8.md、34 行)。悪夢の中枢 → ボス 魔獣 → 「自由だ」→ シンの最期 → 浜の言い合い → ジッグラト → まとめ → 宣伝。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, stamp

S = slides_of("8")
PURP = "#9a6ad0"
B = "video-act6/bosses/"

CAST8 = [('act_1_hoodedone', 'シン', 'フードの神', BLUE), ('act_2_asala', 'アサラ', 'マラケスの長', GOLD),
         ('act_4_doryanihelmet', 'ドリヤニ', 'ヴァールの<br>魔術師', PURP), ('act_4_tavaki', 'タヴァカイ', 'カルイの<br>族長', RED)]
S8_DOOR = S("8-00-door", "", 1, 1, lambda w: chdoor("8", "魔獣とシンの最期", "キャンペーンの終わり", RED))

S8_CORE = S("8-01-core", "悪夢の中枢", 2, 2, lambda w: [*cast_strip(CAST8),
    scene("gatesbeast"),
    box("魔獣の領域 → 悪夢の中枢", 160, 220, 1000, color=RED, size=52, L=0, o=1.0, se="plaque"),
    quote("備えよ。全力で抵抗してくるぞ！", "シン", 160, 420, 1000, size=46, L=0, o=w(0, "備えよ", -0.4))])

S8_B1 = S("8-02-beast", "ボス 魔獣", 3, 9, lambda w: boss(
    B + "act6_Beast.jpg", "魔獣",
    "シンの種子から育った<br>全ての魔術の源", "倒さないと穢れも<br>悪夢も終わらない", "シン「力が……<br>抜けていく」",
    ((2, 0.3), (4, 0.3), (6, 0.3)), color=RED))

S8_FREE = S("8-03-free", "「自由だ」", 10, 12, lambda w: [
    face("act_1_hoodedone", "シン", "", 160, 220, w=300, h=160, color=BLUE, L=0, o=1.0),
    quote("影から影へと漂って……<br>あれを封じるのに失敗することを常に恐れながら", "シン", 540, 220, 1240, size=38, L=0, o=w(0, "影から影", -0.4)),
    chip("主人公「俺があんたに何をやったってんだ？」", 160, 490, GOLD, size=38, L=1, o=w(1, "俺があんたに", -0.4)),
    stamp("自由だ", 1440, 470, size=64, color=BLUE, L=1, o=w(1, "自由だ", -0.3)),
    quote("私はもう千年を未知のものから隠れて過ごすつもりはない！<br>これは私の責務だ！これしか……方法はないのだ！", "シン", 400, 660, 1400, size=34, L=2, o=w(2, "千年", -0.4))])

S8_DEATH = S("8-04-death", "シンの最期", 13, 17, lambda w: [
    face("act_1_hoodedone", "シン", "", 160, 220, w=300, h=160, color=BLUE, L=0, o=1.0),
    quote("フードをかぶったものは魔獣を種へと戻し、破壊したが、<br>その代償として命を落とした", "クエストの文", 540, 220, 1240, size=36, L=1, o=w(1, "フードをかぶった", -0.4)),
    quote("レイクラストはついに魔獣の脅威から永遠に解放された", "クエストの文", 540, 460, 1240, size=36, L=2, o=w(2, "レイクラストは", -0.4)),
    chip("レイクラスト ＝ この世界の名前", 540, 640, GOLD, size=38, L=2, o=w(2, "世界の名前", -0.3)),
    box("シンの「自由」＝ 千年の役目から解き放たれた (読み)", 400, 740, 1400, color=BLUE, size=40, L=4, o=w(4, "千年", -0.3))])

S8_BEACH = S("8-05-beach", "浜で", 18, 20, lambda w: [
    quote("彼は……もういない。だが彼の犠牲により、我々に勝ち目が出てきた", "ドリヤニ", 160, 220, 1600, size=40, L=0, o=1.0),
    face("act_2_asala", "アサラ", "", 160, 420, w=260, h=150, color=GOLD, L=1, o=w(1, "アサラ", -0.3)),
    face("act_4_doryanihelmet", "ドリヤニ", "", 460, 420, w=260, h=150, color=PURP, L=1, o=w(1, "ドリヤニ", -0.3)),
    face("act_4_tavaki", "タヴァカイ", "", 760, 420, w=260, h=150, color=RED, L=1, o=w(1, "タヴァカイ", -0.3)),
    quote("そして誰がその同盟を率いるのだ？<br>お前か、魔術師？", "アサラ", 1080, 420, 700, size=34, L=2, o=w(2, "同盟", -0.4)),
    quote("何が起こったとしても……これ以上の対立を起こしてはならない", "ドリヤニ", 400, 680, 1400, size=36, L=2, o=w(2, "対立", -0.4))])

S8_ZIG = S("8-06-zig", "ジッグラトへ", 21, 22, lambda w: [
    scene("ziggarautencampment"),
    quote("私と共にウトザールのジッグラトへ来てくれ。そこで解決策を探そう", "ドリヤニ", 160, 220, 1600, size=40, L=0, o=1.0),
    box("ウェイゲート", 160, 440, 600, color=GREEN, size=56, sub="古い装置で世界のあちこちへ", L=1, o=w(1, "ウェイゲート", -0.3), se="plaque"),
    chip("ここからエンドゲーム", 900, 480, GOLD, size=44, L=1, o=w(1, "エンドゲーム", -0.3))])

S8_SUM1 = S("8-07-sum1", "", 23, 23, lambda w: [recap("シンは命と引きかえに魔獣を種へもどして壊した<br>長たちはジッグラトから世界の立て直しへ", L=0, o=0.6)])

S8_ALL = S("8-08-sum", "アクト 6 のまとめ", 24, 29, lambda w: [
    box("① オリアナが魔獣を解き放ち、三度目の大災害<br>② 悪夢に囚われたアサラ・ドリヤニ・タヴァカイを助けた<br>"
        "③ まぼろしの息子にすがるオリアナと、魔獣を倒した<br>④ シンは「自由だ」と言い残し、命と引きかえに魔獣を壊した",
        160, 220, 1600, color=GOLD, size=38, L=0, o=1.0, fx="up", se="plaque")])

S8_AD = S("8-09-ad", "", 30, 34, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S8_DOOR, S8_CORE, S8_B1, S8_FREE, S8_DEATH, S8_BEACH, S8_ZIG, S8_SUM1, S8_ALL, S8_AD]
