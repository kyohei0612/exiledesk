/**
 * mark-help.ts — 1.0 の素材 6 品 (フォージマーク 3・ブラッドヴァイアル 3) の「このステージでの動き」の行 (E-43・E-43a、オーナー 12-09)。
 * 上の「効果」は公式の札の文 (currency-hover-marks.ts が marks-100.json の textJa から出す)。ここは打ち方。決まりの本体は apply-mark.ts。
 * カードへは craft-stage-help.ts の stageHelp が isMark(key) の時に呼ぶ
 */
import { markRow, markRules, type MarkRow } from "./apply-mark";
import { client100On } from "../htc/client-100-on";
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
  if (client100On()) return markHelp100(r);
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
      ? tr(`フォージマスターベンチで印のサフィックスが**ランダムなサフィックスに変わり、固定 (フラクチャー) になる**。付くのは一般のサフィックスとその部位の専用のブラッド MOD を合わせた中の**モッドレベル ${r.minModLevel} 以上**から (上の段が無い系統は一番上の段)`, `At the Reforging Bench the marked suffix **becomes a random suffix and is Fractured**, picked from normal suffixes plus this item class's dedicated Blood mods at **Modifier Level ${r.minModLevel}+** (groups without such a tier use their top tier)`)
      : tr("フォージマスターベンチで印の MOD が**普通の置き場からランダムな MOD に変わり、固定 (フラクチャー) になる** (付く側・系統の重なり・段はカオスオーブと同じ選び方)", "At the Reforging Bench the marked mod **becomes a random mod from the normal pool and is Fractured** (side, groups and tiers picked like a Chaos Orb)"),
    blood
      ? tr("※ブラッド MOD は poe2db の部位ごとの表。重みは未公開なので仮。ブラッド MOD が確定で付くかは未確認", "* Blood mods follow poe2db's per-item-class tables. Their weights are not public, so they are provisional. Whether a Blood mod is guaranteed is unconfirmed")
      : tr("※専用の MOD の中身は未公開のため、今はこの仮の動き", "* The dedicated modifiers are not public yet, so this is provisional"),
  ];
}

/**
 * client100 の間 (poe2db 1.0 の表、E-43 の client100 の行): 印の数の上限無し・グレーターは MOD レベル 35 以上・パーフェクトは 50 以上・
 * アップグレードは段を 1 つ上げて固定にする。対象はクライアントの説明の 1 行目 (「武器または矢筒の」)
 */
function markHelp100(r: MarkRow): string[] {
  const rules = markRules();
  const where = (r.textJa.split("\n")[0] ?? "").replace(/の$/, "").replace(/^レアの/, "");
  // 英語も部位 (右クリックの文) から。説明の行は小瓶 3 品で部位と食い違う (差の紙の 0 節)
  const whereEn = (/left click (?:an? )?(.+?) to apply/i.exec(r.text)?.[1] ?? "").replace(/^rare /i, "");
  const per = rules.markMaxPerReforge;
  const lim = per == null ? tr("印の数に上限は無い", "No limit on the number of marks") : tr(`印は ${per} つまで`, `Up to ${per} marks`);
  const use = tr(`使える時: レアの${where}${rules.markOnFractured ? "" : "・固定 (フラクチャー) の MOD が無い品"}${r.mark === "bloodmark" && r.minModLevel != null ? `・アイテムレベル ${r.minModLevel} 以上` : ""}`,
    `Usable: Rare ${whereEn}${rules.markOnFractured ? "" : " / no Fractured mod yet"}${r.mark === "bloodmark" && r.minModLevel != null ? ` / Item Level ${r.minModLevel}+` : ""}`);
  if (r.mark === "upgrade") return [use, tr(`MOD を選び印を付ける (エッセンス・クラフトで付いた MOD は除く)。${lim}`, `Pick a modifier to mark (not essence / crafted ones). ${lim}`),
    tr("リフォージベンチで印の MOD の**段が 1 つ上がり、固定 (フラクチャー) になる** (アイテムレベルまで)", "At the Reforging Bench the marked mod's **tier goes up by one and it becomes Fractured** (up to the item level)")];
  const floor = r.minModLevel != null ? tr(`**MOD レベル ${r.minModLevel} 以上**の段から`, `from tiers of **Modifier Level ${r.minModLevel}+**`) : "";
  return [use,
    r.mark === "bloodmark" ? tr(`サフィックスを選び印を付ける。${lim}`, `Pick a suffix to mark. ${lim}`) : tr(`MOD を選び印を付ける (プレフィックス・サフィックスどちらでも)。${lim}`, `Pick a modifier to mark (prefix or suffix). ${lim}`),
    r.mark === "bloodmark"
      ? tr(`リフォージベンチで印のサフィックスが一般のサフィックスとその部位のブラッド MOD の中から${floor}ランダムに変わり、**固定 (フラクチャー)** になる`, `At the Reforging Bench the marked suffix becomes a random suffix (normal suffixes plus this item class's Blood mods) ${floor} and is **Fractured**`)
      : tr(`リフォージベンチで印の MOD がこの品に普通に付く MOD の中から${floor}ランダムに変わり、**固定 (フラクチャー)** になる`, `At the Reforging Bench the marked mod becomes a random mod that can normally appear on the item ${floor} and is **Fractured**`),
    ...(r.mark === "bloodmark" ? [tr("※ブラッド MOD は poe2db の部位ごとの表。重みは未公開なので仮。ブラッド MOD が確定で付くかは未確認", "* Blood mods follow poe2db's per-item-class tables. Their weights are not public, so they are provisional. Whether a Blood mod is guaranteed is unconfirmed")] : []),
  ];
}
