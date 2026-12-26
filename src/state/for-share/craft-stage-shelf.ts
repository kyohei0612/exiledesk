/**
 * craft-stage-shelf.ts — クラフトステージの棚に並べる物と、その名前・値段・アイコン (2026-09-27、ADR-001)
 *
 * オーナー:「カレンシーっていうかクラフトに使える奴全部だねこのステージは」。
 * 並べる物: オーブ (普通 / 上級 / 完全)、神・フラクチャー・アーティファサー・ヴァール、骨 (装備で種類が決まる)、エッセンス (そのベースで使える物)、
 * カタリスト (指輪・アミュレット)、お告げ。キーは計算機と同じ price-keys.json / essence-keys.json の物。
 * 値段とアイコンは相場 (market-store) の行を英語名で引く (計算機の buildHtcPrices と同じ引き方)。
 */
import { isEmotion, ESSENCE_KEYS, ESSENCE_TABLE, OMEN_FOR, PRICE_KEYS, waystoneOnlyOmen, enOfBoneKey, isGem, parseKey, isRune, runeEffectFor, runeOf, type PatchData, type StageItem } from "../../services/craft-stage/engine";
import { isSpam, parseSpam } from "../../services/craft-stage/apply-spam";
import { isMark, markKeys, markNameOf, MARK_PREFIX } from "../../services/craft-stage/apply-mark";
import { emotionNameOf } from "../../services/craft-stage/apply-emotion";
import { baseArt } from "../../components/art/base-art";
import { CRAFT_RUNES_EN } from "../../services/htc/sockets";
import { isLegacyRune, LEGACY_SOURCE } from "../../services/market/legacy-rune";
import { desecrationBoneFor } from "../../vendor/poe2htc/engine/probability";
import { jaOfOmen } from "../../services/htc/game-names";
import { stepEn, stepJa } from "../../services/craft-stage/run-plan";
import { isFlask } from "../../services/craft-stage/stage-bases";
import { inGroup } from "../../services/mods/item-classes";
import { runeCategoryOf, runeKeys, runeNameOf } from "../../services/craft-stage/stage-runes";
import { runeEnNow } from "../../services/craft-stage/stage-runes-data";
import { runeArt } from "../../components/art/rune-art";
import { marketStore } from "../market-store";
import { lang, tr } from "../../i18n/lang";
import type { OrbKind } from "./shelf-band-table";

type Named = Record<string, { en: string; ja: string }>;
const KEYS = PRICE_KEYS as unknown as { currency: Named; bones: Named; omens: Named };
const ESS: Named = ESSENCE_KEYS;

interface ShelfGroup { kind: string; label: string; keys: string[] }

/** オーブと、MOD を足し引きしない物 (種類 kind は shelf-band-table.ts の ORB_KINDS。足すと帯の表 BAND_RULES に答えを書くまで型が通らない、U-12e) */
export const ORBS: (ShelfGroup & { kind: OrbKind })[] = [
  // label は英語の画面に切り替えた時も変わるように getter (2026-10-10 英語版)
  { kind: "transmute", get label() { return tr("変成", "Transmutation"); }, keys: ["transmute", "transmute_greater", "transmute_perfect"] },
  { kind: "augment", get label() { return tr("増強", "Augmentation"); }, keys: ["augment", "augment_greater", "augment_perfect"] },
  { kind: "regal", get label() { return tr("王者", "Regal"); }, keys: ["regal", "regal_greater", "regal_perfect"] },
  { kind: "alchemy", get label() { return tr("錬金", "Alchemy"); }, keys: ["alchemy"] },
  { kind: "exalt", get label() { return tr("高貴", "Exalted"); }, keys: ["exalt", "exalt_greater", "exalt_perfect"] },
  { kind: "chaos", get label() { return tr("カオス", "Chaos"); }, keys: ["chaos", "chaos_greater", "chaos_perfect"] },
  { kind: "annul", get label() { return tr("消去", "Annulment"); }, keys: ["annul"] },
  // 可能性のオーブ・ヴァールのオーブは 2026-10-13 に棚から外し、10-16 に打つ処理も削除 (オーナー「ヴァールはなし、可能性もなし」)
  { kind: "other", get label() { return tr("その他", "Other"); }, keys: ["divine", "fracture", "hinekora"] },
  // 熟練工のオーブは出さない: 新品は最初から規格外の最大のソケット (2026-10-10 オーナー)。打つ処理 (spec/other-specs.ts) は古い手順の再生のため残す
  // 耐性のフラックス (2026-10-04 オーナー「カレンシーフルチェック」、apply-flux.ts)
  { kind: "flux", get label() { return tr("フラックス (耐性の変換)", "Flux (resistance conversion)"); }, keys: ["flux_fire", "flux_cold", "flux_lightning", "flux_chaos"] },
  // 装備の品質 (1 個 +1〜2%。2026-10-17 オーナー「カレンシーに品質上げる奴だしちゃっていいよ」で棚に戻す。品質の欄で数字を直接決めることもできる)
  { kind: "quality", get label() { return tr("品質", "Quality"); }, keys: ["whetstone", "etcher", "scrap"] },
  // 2026-10-09 オーナー「カランドラとか抽出のオーブとか、クラフト要素ではあるけどエミュレーターに関係ないものは削除」で外した物:
  // 鏡・抽出・解呪・サルベージ / シャード 4 種 / アクトのジェム系 (ガラス玉・ジェムカッター・宝石職人・識別。砥石・彫刻針・端材は 10-17 に「品質」で戻した) /
  // ヴァールの道具 10 種 (インフューザー・生贄・アーキテクト・耕作・サイフォナー)。打つ処理 (apply-extra / apply-dispose) は古い手順の再生のため残す
];
/**
 * ルーン (ソケットにはめる。stage-runes.ts、POE2Tube 要望 ⑰-1)。2026-09-29 オーナー「ルーン関係タブでまとめてもいいかも」で棚の別のタブに。
 * アクト中に拾える下位 (レッサー) から段ごと。今のベースに効き目の無い物は出さない (runesFor)
 */
/**
 * クラフトに関わるルーン (クラフトの決まりを変える / 特別な MOD を足す)。棚は段ごとのまとまりのまま、初めはこれだけ出して他は畳む
 * (2026-10-04 オーナー「UI はさっきの方が好き。ルーンのとこでたたんでおけばおｋ、クラフトに関わる奴のみデフォで表示」)
 */
// ルーンシーカーの呼び声の遺産 (ワンド、ソケットのルーンの効果 75%。合金と合わせて 100% でセールの凱旋・アストリッドが +2。2026-10-10)
export const CRAFT_RUNE_KEYS: readonly string[] = [...CRAFT_RUNES_EN, "Legacy of Runeseeker's Call"].map((en) => `rune:${en}`).filter((k) => runeOf(k));
export const RUNE_GROUPS: ShelfGroup[] = [
  { kind: "lesser", get label() { return tr("レッサー", "Lesser"); }, keys: runeKeys("lesser") },
  { kind: "normal", get label() { return tr("普通", "Normal"); }, keys: runeKeys("normal") },
  { kind: "greater", get label() { return tr("グレーター", "Greater"); }, keys: runeKeys("greater") },
  { kind: "perfect", get label() { return tr("パーフェクト", "Perfect"); }, keys: runeKeys("perfect") },
  { kind: "special", get label() { return tr("特別なルーン (古代・ウォード・人の名前の物など)", "Special runes (Ancient, Warding, named runes etc.)"); }, keys: runeKeys("special") },
  // ソウルコア・アイドルも (POE2Tube 要望 ㉘ 2026-10-04、手で打つ画面の棚に)
  { kind: "soulcore", get label() { return tr("ソウルコア", "Soul Cores"); }, keys: runeKeys(undefined, "soulcore") },
  { kind: "idol", get label() { return tr("アイドル", "Idols"); }, keys: runeKeys(undefined, "talisman") },
];
/**
 * 今のアイテムに効き目がある (効果のデータにこの部位の行がある) ルーンだけ
 * (グループごと、空のグループは出さない)。部位が説明文から読めない物 (傑作のルーン・アルダーの遺産) は出しておき、打つと理由が出る
 */
export function runesFor(item: StageItem | null): ShelfGroup[] {
  if (!item) return [];
  const fits = (k: string): boolean => {
    const r = runeOf(k);
    // 部位は効果のデータ (この部位に効果の行があるか) を正にする。説明文の部位とは 5 件食い違う (augment-rules.ts の placeBlock)
    // 傑作のルーンは自分の効き目を持たない (はまっているルーンを上げる) ので出しておく
    return !!r && (runeNameOf(k) === "Masterwork Rune" || !!runeEffectFor(r, runeCategoryOf(item)));
  };
  return RUNE_GROUPS.map((g) => ({ ...g, keys: g.keys.filter(fits) })).filter((g) => g.keys.length);
}
export const BONES = ["desecrate_gnawed", "desecrate", "desecrate_ancient", "desecrate_altered"];
/**
 * 今のアイテムに出す骨。変質した鎖骨は装飾品だけ (武器・防具には「変質した」骨が無く、相場の行も絵も引けなかった。2026-09-29 オーナー「イラストエラー」)。
 * フラスコ・スキルジェムは冒涜できないので出さない
 */
export function bonesFor(item: StageItem | null): string[] {
  if (!item || isFlask(item.cls.category) || isGem(item.cls.category)) return [];
  // 専用の冒涜 MOD が無い部位 (セプター) でも骨は打てる。発現の候補は普通の MOD から (poe2wiki「Sceptres do not have exclusive desecrated prefixes or suffixes」、
  // 2026-10-11 オーナー「骨は打てるが候補は普通の 3 つ」。2026-10-13 に一度隠したのを 10-14 に戻した)
  // ジュエルは保存された頭蓋骨だけ (噛み切られた・古代の頭蓋骨は無い。2026-10-11 poe2db とクライアント)
  if (desecrationBoneFor(item.cls.category) === "cranium") return ["desecrate"];
  // ウェイストーンは保存された背骨だけ (レアのウェイストーンを冒涜する、E-63・M-16d)。噛み切られた・古代の骨はこの部位に無い (エンジンの理由「この部位に使える骨が無い」)
  if (inGroup(item.cls.category, "waystone")) return ["desecrate"];
  return desecrationBoneFor(item.cls.category) === "collarbone" ? BONES : BONES.filter((k) => k !== "desecrate_altered");
}
/** 棚のカタリスト (指輪・アミュレット用。ジュエル用の精製された物は棚に出さない) */
export const CATALYSTS = Object.keys(KEYS.currency).filter((k) => { const p = parseKey(k); return p.type === "catalyst" && !p.jewel; });
const OMEN_LABEL: Record<string, string> = {
  exalt: "高貴", regal: "王者", alchemy: "錬金", chaos: "カオス", annul: "消去", essence_perfect: "パーフェクトエッセンス",
  desecrate: "冒涜", reveal: "発現", divine: "神",
};
const OMEN_LABEL_EN: Record<string, string> = {
  exalt: "Exalted", regal: "Regal", alchemy: "Alchemy", chaos: "Chaos", annul: "Annulment", essence_perfect: "Perfect Essence",
  desecrate: "Desecration", reveal: "Reveal", divine: "Divine",
};
/** お告げ (掛かる手の種類ごと)。ウェイストーンだけのお告げ (カオスの 4 つ、E-18i) は品を見ない棚なので外す (ウェイストーンの棚はエミュの画面で) */
export const OMEN_GROUPS: ShelfGroup[] = Object.entries(OMEN_FOR).map(([kind, keys]) => ({ kind, get label() { return tr(OMEN_LABEL[kind] ?? kind, OMEN_LABEL_EN[kind] ?? kind); }, keys: keys.filter((k) => !waystoneOnlyOmen(k)) }));
/** 棚のお告げのタブに並べるお告げ (M-16d): ウェイストーンの時だけ、外したウェイストーンだけのお告げ (カオスの 4 つ) も入れる */
export const omenGroupsFor = (item: StageItem | null): ShelfGroup[] =>
  !!item && inGroup(item.cls.category, "waystone") ? Object.entries(OMEN_FOR).map(([kind, keys]) => ({ kind, get label() { return tr(OMEN_LABEL[kind] ?? kind, OMEN_LABEL_EN[kind] ?? kind); }, keys: [...keys] })) : OMEN_GROUPS;
/** ウェイストーンの時だけ棚に足す物: ヴァールオーブ (ウェイストーンのコラプトの 4 通り、E-18j。装備には棚に出さないまま。棚に出すかはオーナーの決め待ち) */
export const waystoneShelf = (item: StageItem | null): ShelfGroup[] => (item && inGroup(item.cls.category, "waystone") ? [{ kind: "waystone", get label() { return tr("ウェイストーン", "Waystones"); }, keys: ["vaal"] }] : []);
/** ウェイストーンの時に棚に出さない物 (M-16d): 品質 (ウェイストーンの品質を上げるカレンシーは 1.0 に無い)・耐性のフラックス (耐性の MOD が無い) */
const WAYSTONE_HIDDEN = new Set(["whetstone", "etcher", "scrap", "flux_fire", "flux_cold", "flux_lightning", "flux_chaos"]);
export const waystoneHidden = (item: StageItem | null, key: string): boolean => !!item && inGroup(item.cls.category, "waystone") && WAYSTONE_HIDDEN.has(key);

/** そのベースで使えるエッセンス (名前ごとに レッサー / 普通 / グレーター / パーフェクト) */
export function essenceShelf(data: PatchData | null, item: StageItem | null): ShelfGroup[] {
  if (!data || !item) return [];
  const pool = new Set([...item.cls.pools.essence.prefixes, ...item.cls.pools.essence.suffixes]);
  const out: ShelfGroup[] = [];
  for (const e of (ESSENCE_TABLE as { essences: Array<{ name: string; tiers: Record<string, string[]> }> }).essences) {
    const keys: string[] = [];
    for (const [lvl, ids] of Object.entries(e.tiers)) {
      // 写した MOD (poe2db に合わせて足した物、essence-key-table) は essences.json に無いので、同じ名前の鍵を持つ置き場の MOD も見る
      const en = ids.map((x) => ESS[`essence:${lvl.toLowerCase()}:${x}`]?.en).find(Boolean);
      const id = ids.find((x) => pool.has(x)) ?? (en ? [...pool].find((x) => ESS[`essence:${lvl.toLowerCase()}:${x}`]?.en === en) : undefined);
      const key = id ? `essence:${lvl.toLowerCase()}:${id}` : null;
      if (key && ESS[key]) keys.push(key);
    }
    if (keys.length) out.push({ kind: e.name, label: e.name, keys });
  }
  // ブリーチのエッセンスは essences.json の "the Breach" (essence:perfect:…LocalMaximumQuality) で並ぶ。essence:breach は手順 JSON 用の別名
  return out;
}

/**
 * フォージマーク 3・ブラッドヴァイアル 3 (E-43・E-43a。client100 の間は 17 品)。
 * 名前は markNameOf (apply-mark.ts) が marks-100.json・marks-db-100.json の ja (公式の日本語名) から引く。
 * 鍵は `mark:<英語名>` (apply-mark.ts の markKey)。置き換える MOD は手のキーに持たせず、カオスの指名と同じ ApplyHint.remove (MOD の id か系統) で渡す
 * (選ぶ操作はエミュの画面)。絵は base-art (Crimson Iron など 6 つ、public/base-art/Currency_Forge_*.webp)
 */
export const markShelf = (): ShelfGroup[] => { const keys = markKeys(); return keys.length ? [{ kind: "marks", get label() { return tr("フォージマーク・ブラッドヴァイアル", "Forgemarks & Bloodvials"); }, keys }] : []; };
/**
 * 石板の時だけ棚に出す物 (古代のインフューザー = 石板専用のコラプト、ジンの鍵 ancient_infuser。E-18f・M-16c)。
 * 石板でない品には出さない (打てる / 打てないの理由はエンジンの useReason のまま)
 */
export const tabletShelf = (item: StageItem | null): ShelfGroup[] => (item && inGroup(item.cls.category, "tablet") ? [{ kind: "tablet", get label() { return tr("石板", "Tablets"); }, keys: ["ancient_infuser"] }] : []);
/** キーの英語名 (相場の行を引く鍵)。骨は装備で種類が決まる */
export function enOf(key: string, item: StageItem | null): string {
  if (parseKey(key).type === "essence" && ESS[key]) return ESS[key].en;
  if (isEmotion(key)) return emotionNameOf(key);
  if (isRune(key)) return runeEnNow(runeNameOf(key)); // いつも 1.0 の英語名 (1.0 で名前が替わった 2 つの相場の行と画面の名前をそろえる、U-13f)
  if (isMark(key)) return key.slice(MARK_PREFIX.length);
  // 部位 → 骨はエンジンの boneKindOf 1 か所 (ウェイストーン = 背骨、12-26 ジン)
  if (BONES.includes(key) && item) return enOfBoneKey(key, item.cls.category) ?? key;
  return KEYS.currency[key]?.en ?? KEYS.omens[key]?.en ?? KEYS.bones[key]?.en ?? key;
}
const row = (key: string, item: StageItem | null) => marketStore.items.value.find((x) => x.Text === enOf(key, item));
/** 1 個の値段 (高貴建て、相場。無ければ 0。発現は 0) */
export function priceOfKey(key: string, item: StageItem | null): number {
  // スパムシミュの 1 行は鍵に入れた費用 (100 人の平均 / 運試しの 1 人、高貴建て。apply-spam.ts)
  const sp = parseSpam(key);
  if (sp) return sp.cost;
  const it = row(key, item);
  const p = it && typeof it.CurrentPrice === "number" ? it.CurrentPrice : 0;
  // 遺産のルーンは相場に値段が無い → アルダーの遺産の値段 (legacy-rune.ts)
  if (p <= 0 && isRune(key) && isLegacyRune(runeEnNow(runeNameOf(key)))) return marketStore.items.value.find((x) => x.Text === LEGACY_SOURCE)?.CurrentPrice ?? 0;
  return p;
}
/** アイコン: 相場の行の絵。ルーンは相場に無い物もあるのでクライアントから書き出した絵 (rune-art) を先に */
/** アイコン: ルーンはルーンの絵、クライアントから取り出した 128px の絵があればそれ (頭蓋骨・液化した感情、2026-10-11)、無ければ相場の 64px */
export const iconOfKey = (key: string, item: StageItem | null): string => (isSpam(key) ? iconOfKey(spamIconKey(key), item) : null) ?? (isRune(key) ? runeArt(runeNameOf(key)) : null) ?? baseArt(enOf(key, item)) ?? row(key, item)?.IconUrl ?? "";
/** 英語名から絵 (iconOfKey と同じ順: クライアントの絵 → 相場の絵)。MOD 名の札の同一ファミリーのエッセンスの行 (U-12q2) */
export const iconOfEn = (en: string): string => baseArt(en) ?? marketStore.items.value.find((x) => x.Text === en)?.IconUrl ?? "";
/** スパムの 1 行の絵 = その道の主のカレンシー (等級つき) */
const spamIconKey = (key: string): string => { const sp = parseSpam(key); return sp ? `${sp.route}${sp.grade === "base" ? "" : `_${sp.grade}`}` : key; };
/** 日本語名 (お告げ・発現も) */
export function nameOfKey(key: string, item: StageItem | null): string {
  // 発現は棚に無い手 (チュートリアルの選択肢のカードの見出し。2026-10-16)
  if (key === "reveal") return tr("発現", "Reveal");
  // 印の素材は marks-100.json・marks-db-100.json の ja (公式の日本語名。英語の画面は英語名、markNameOf)
  if (isMark(key)) return markNameOf(key);
  // 英語の画面ではゲームの英語名 (無い物 = 発現などは日本語のまま。2026-10-10 英語版)
  if (lang.value === "en") { const st = stepEn(key); if (st) return st; const en = enOf(key, item); if (en !== key) return en; }
  if (KEYS.omens[key]) return jaOfOmen(key) ?? key;
  if (!item) return KEYS.currency[key]?.ja ?? key;
  return stepJa(key, item);
}
