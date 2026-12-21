/**
 * sim-links.ts — クラフト台 (エミュの画面) からシミュ (クラフトの道 = ツリー) へ行く入口 (共通の差し込み口、2026-10-23 オーナー「コードが混ざらないように」)。
 * エミュの画面はここだけを読み、シミュの中 (views/simulator) は読まない。シミュの物はここで後から読む (最初の読み込みに入れない)
 */
import { ref } from "vue";
import { closeTreePage } from "../../web/page";
import type { StageItem } from "../../services/craft-stage/types";

/** エミュで持っているアイテム (ベース・アイテムレベル・MOD 全部) をシミュへ渡し、② 完成の MOD のページを開く (スイッチ emuToSim、2026-10-26 夜オーナー) */
export async function openSimWithItem(item: StageItem): Promise<void> {
  const { requestEmuItem } = await import("../../views/simulator/tree/tree-paste");
  requestEmuItem(item);
}

/**
 * 「エミュで試す」で白から開いた訳 (M-06d。エミュの画面が上に一言出す、× かベースを変えると消える)。null = 出さない
 */
export const simEmuNote = ref<string | null>(null);
/**
 * シミュの完成形をエミュで試す (S-211・M-06d、スイッチ simToEmu、オーナー 11-13「完成形の見本通りにエミュで表示させたらおk」):
 * 完成形のカードの品 (use-tree の goalItem、段・値・フラクチャー・冒涜の印ごと) を工程なしの品としてエミュに載せる (狙いには入れない)。
 * 狙いが枠 (プレ / サフィの上限) より多い時は枠に入った分だけ載せ、載らなかった分を上に一言出す (白に戻さない、view G5)。
 * エンジンがそのまま付けられないと答えた時だけ、同じベース・アイテムレベルの白で開き、上に訳を出す (M-06d)。
 * goals は数だけ見る (0 なら何もしない)。シミュの画面はここだけを呼び、エミュの中 (views/craft-stage) は読まない
 */
export async function openEmuWithGoals(base: string, itemLevel: number, goals: ReadonlyArray<{ modId: string; tier: number }>): Promise<void> {
  if (!goals.length) return;
  const [{ craftStage: s }, { useStageBase }, { useTree }, { tr }, { startSpecOf }] = await Promise.all([
    import("../craft-stage"),
    import("../../views/craft-stage/use-stage-base"),
    import("../../views/simulator/tree/use-tree"),
    import("../../i18n/lang"),
    import("../../services/craft-stage/engine"),
  ]);
  // エミュをまだ開いていない時も載せた後に init (写しの戻し・白) で上書きされないよう、先にデータを読む (済みなら何もしない)
  await s.init();
  // 「いずれかの元素耐性」の行は渡さず枠を空ける (view G6、オーナー 11-25)
  const { dropAnyEleForEmu } = await import("../../services/simulator/tree/tree-ele-any");
  const g0 = useTree().goalItem.value, g = g0 ? dropAnyEleForEmu(g0, useTree().goals.value) : null;
  closeTreePage(() => {
    s.play.value = "emu";
    s.mode.value = "hand";
    s.aims.value = [];
    const sb = useStageBase();
    sb.pickSimBase(base); // ベースを選んだ印・白に戻す (s.reset)
    s.itemLevel.value = itemLevel;
    if (!g) { s.reset(); simEmuNote.value = null; return; }
    // (view G5) 札の品を付きうるかを問わず札のとおりに置く (エンジンの startSpecOf → startFrom)。枠に入らない狙いは白に戻さず一言
    // (11-17 オーナー「このレシピ以外にもエミュにうつして成功したことないんだよね」「完成形につく奴全部エミュに対応したらいい」)
    // 完成形の品質 (TreeGoalQuality の「品質も狙う」の値・種類) も載せる。札の品 (goalItem) は品質を持たないので木の設定から足す (view G5 ④)
    const td = useTree().doc.value;
    const q = td.goalQualityOn && td.goalQuality ? { quality: td.goalQuality, ...(td.goalQualityTag ? { qualityTag: td.goalQualityTag } : {}) } : {};
    const why = s.startWithSpec(base, itemLevel, { ...startSpecOf(g.item), ...q });
    if (why) { s.reset(); simEmuNote.value = tr(`この完成形はそのままでは載せられないため (${why})、エミュレーターで初めから作り直してください`, `This build can't be loaded as is (${why}), so craft it from scratch in the emulator`); return; }
    const names = [...new Set(g.left.map((a) => useTree().aimShort(a)))];
    simEmuNote.value = names.length ? tr(`枠に入らない狙い ${names.length} 個は載せていません: ${names.join("・")}`, `${names.length} target(s) that don't fit the affix slots were left off: ${names.join(", ")}`) : null;
  });
}

/**
 * シミュの木からスパムシミュレーターを開く (オーナー 12-21「色々と教えてあげて」、要望 8afe6ed4。シミュ部長のノーマルの棚の案内のリンク):
 * 木を閉じる → エミュのベースを木と同じ白のベース・アイテムレベルにする → openRoutes (狙う MOD を選ぶ所から)。
 * シミュの画面はここだけを呼び、エミュの中 (views/craft-stage) は読まない (check-engine-entry の D)
 */
export async function openSpamFromSim(base: string, itemLevel: number): Promise<void> {
  const [{ craftStage: s }, { useStageBase }, { openRoutes }] = await Promise.all([
    import("../craft-stage"),
    import("../../views/craft-stage/use-stage-base"),
    import("../web-page"),
  ]);
  await s.init(); // エミュをまだ開いていない時も、後の init (写しの戻し・白) で上書きされないよう先に読む
  closeTreePage(() => {
    s.play.value = "emu";
    s.mode.value = "hand";
    s.aims.value = [];
    useStageBase().pickSimBase(base); // ベースを選んだ印・白に戻す (s.reset)
    s.itemLevel.value = itemLevel;
    s.reset();
    simEmuNote.value = null;
    openRoutes();
  });
}

/** レシピが読めない時の文 (レシピの URL を貼る欄と URL で開いた時で同じ言葉、recipe B9) */
export const RECIPE_UNREADABLE: [string, string] = ["このレシピは読めませんでした", "Couldn't read this recipe"];
/**
 * URL の #recipe= が読めなかった (1 字欠けた・壊れた)。黙ってベース選びに着かず、全体の帯で一言出す (WebApp.vue、× で閉じる。recipe B9、
 * 11-02 オーナー「修正、まぁこれはレシピURLだからよっぽどやと思うがな短いし」)
 */
export const recipeOpenFailed = ref(false);
/** 共有のレシピの URL (#recipe=、views/simulator/recipe-share.ts) から来た時に、そのレシピを開く */
export function openSharedRecipe(): void {
  void import("../../views/simulator/recipe-share").then((m) => m.openSharedRecipe());
}
