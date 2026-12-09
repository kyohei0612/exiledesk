/**
 * mark-help.ts — 1.0 の素材 6 品 (フォージマーク 3・ブラッドヴァイアル 3) の「このステージでの動き」の行 (E-43・E-43a、オーナー 12-09)。
 * 上の「効果」は公式の札の文 (currency-hover-marks.ts が marks-100.json の textJa から出す)。ここは打ち方。決まりの本体は apply-mark.ts。
 * カードへは craft-stage-help.ts の stageHelp が isMark(key) の時に呼ぶ
 */
import { markRow, markRules } from "./apply-mark";
import { tr } from "../../i18n/lang";

/** 公式の札の文から対象の部位 (「武器または矢筒」/ "Weapon or Quiver") を取る */
const targetOf = (ja: string, en: string): { ja: string; en: string } => ({
  ja: /レアの(.+?)の$/m.exec(ja)?.[1] ?? "",
  en: /on a Rare (.+?)(?:\.|$)/.exec(en)?.[1] ?? "",
});

/** 「このステージでの動き」の行 (印の素材でなければ空) */
export function markHelp(key: string): string[] {
  const r = markRow(key);
  if (!r) return [];
  const t = targetOf(r.textJa, r.text);
  const rules = markRules();
  const per = rules.markMaxPerReforge;
  const blood = r.mark === "bloodmark";
  const use = [`レアの${t.ja}`, r.maxItemLevel != null ? `アイテムレベル ${r.maxItemLevel} 以下` : "", r.minModLevel != null ? `アイテムレベル ${r.minModLevel} 以上` : "", rules.markOnFractured ? "" : "固定 (フラクチャー) の MOD が無い品"].filter(Boolean);
  const useEn = [`Rare ${t.en}`, r.maxItemLevel != null ? `Item Level ${r.maxItemLevel} or lower` : "", r.minModLevel != null ? `Item Level ${r.minModLevel}+` : "", rules.markOnFractured ? "" : "no Fractured mod yet"].filter(Boolean);
  return [
    tr(`使える時: ${use.join("・")}`, `Usable: ${useEn.join(" / ")}`),
    blood
      ? tr(`アイテムに付けて**サフィックスを選び印**を付ける (レベルは問わない)。素材 1 個で ${per} つまで付け外しできる`, `Apply to the item and **pick a suffix to mark** (any level). One material can add or remove up to ${per} marks`)
      : tr(`アイテムに付けて **MOD を選び印**を付ける (プレフィックス・サフィックスどちらでも)。素材 1 個で ${per} つまで付け外しできる`, `Apply to the item and **pick a modifier to mark** (prefix or suffix). One material can add or remove up to ${per} marks`),
    blood
      ? tr(`フォージマスターベンチで印のサフィックスが**ランダムなサフィックスに変わり、固定 (フラクチャー) になる**。付くのは一般のサフィックスと専用のブラッド MOD (今は仮 10 個) を合わせた中の**モッドレベル ${r.minModLevel} 以上**から (上の段が無い系統は一番上の段)`, `At the Reforging Bench the marked suffix **becomes a random suffix and is Fractured**, picked from normal suffixes plus the dedicated Blood mods (10 provisional ones for now) at **Modifier Level ${r.minModLevel}+** (groups without such a tier use their top tier)`)
      : tr("フォージマスターベンチで印の MOD が**普通の置き場からランダムな MOD に変わり、固定 (フラクチャー) になる** (付く側・系統の重なり・段はカオスオーブと同じ選び方)", "At the Reforging Bench the marked mod **becomes a random mod from the normal pool and is Fractured** (side, groups and tiers picked like a Chaos Orb)"),
    tr("※専用の MOD の中身は未公開のため、今はこの仮の動き", "* The dedicated modifiers are not public yet, so this is provisional"),
  ];
}
